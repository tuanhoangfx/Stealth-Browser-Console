const fs = require("node:fs");
const path = require("node:path");
const { readJson, writeJson } = require("./profile-chrome-json.cjs");

/**
 * Chromium shows "Restore pages?" when exit_type is Crashed / unclean shutdown.
 * Patch prefs before launch and after force-kill so the next open is clean.
 * When `startupUrl` is a valid HTTP(S) URL, also pre-seeds `session.restore_on_startup = 4`
 * and `session.startup_urls = [startupUrl]` so Chromium opens the startup URL directly at t=0ms
 * without pausing on a white `about:blank` or `New Tab` screen.
 */
const _cleanExitCache = new Map();
const CLEAN_EXIT_CACHE_TTL_MS = 10_000;

function isSavedOnPrimaryMonitor(wp) {
  if (!wp || typeof wp !== "object") return false;
  const waLeft = Number(wp.work_area_left);
  const waRight = Number(wp.work_area_right);
  if (Number.isFinite(waLeft) && Number.isFinite(waRight) && waRight > waLeft) {
    return waLeft >= -32 && waLeft < 1920 && waRight <= 1952;
  }
  const left = Number(wp.left);
  const right = Number(wp.right);
  if (Number.isFinite(left) && Number.isFinite(right) && right > left) {
    const cx = (left + right) / 2;
    return cx >= 0 && cx < 1920;
  }
  return false;
}

function hasAnyPrimaryAppWindowPlacement(appWp) {
  if (!appWp || typeof appWp !== "object") return false;
  for (const [k, v] of Object.entries(appWp)) {
    if (k === "DevToolsApp") continue;
    if (isSavedOnPrimaryMonitor(v)) return true;
  }
  return false;
}

function markProfileChromeCleanExit(userDataDir, options = {}) {
  if (!userDataDir) return { ok: false };
  const base = path.resolve(String(userDataDir));
  // Never fabricate a fallback targetWorkArea when omitted: session close, headless agent runs,
  // and orphan cleanup call markProfileChromeCleanExit(userDataDir) without targetWorkArea and
  // must NEVER overwrite a Monitor 1 placement saved by Chromium with Monitor 2 (1920..3840).
  const wa = options?.targetWorkArea || null;
  const forceTargetMonitor = Boolean(options?.forceTargetMonitor === true || options?.explicitProfileMonitor === true);
  let protectedOrPinned = false;
  try {
    const { isProtectedTaskbarPwaOrCustomerWindow } = require("./taskbar-apply-worker.cjs");
    protectedOrPinned = Boolean(
      isProtectedTaskbarPwaOrCustomerWindow(0, String(options?.profileCode || ""), base),
    );
  } catch {
    protectedOrPinned = false;
  }
  const isMaximized = options?.windowMode !== "preset-viewport" && options?.windowMode !== "engine-default";
  const waKey =
    wa && Number.isFinite(wa.x) && Number.isFinite(wa.y)
      ? `${wa.x},${wa.y},${wa.width},${wa.height},${isMaximized ? 1 : 0},${forceTargetMonitor ? 1 : 0},${protectedOrPinned ? 1 : 0}`
      : `none,${protectedOrPinned ? 1 : 0}`;
  const prefsFile = path.join(base, "Default", "Preferences");
  const nowMs = Date.now();
  const cached = _cleanExitCache.get(base);
  if (cached && nowMs - cached.at < CLEAN_EXIT_CACHE_TTL_MS && cached.waKey === waKey) {
    try {
      const st = fs.statSync(prefsFile);
      if (st.size > 4096 && st.mtimeMs === cached.prefsMtime && st.size === cached.prefsSize) {
        return {
          ok: true,
          changed: 0,
          preservedPrimaryMonitor: Boolean(cached.preservedPrimaryMonitor),
          protectedOrPinned,
        };
      }
    } catch {
      /* fall through */
    }
  }

  let changed = 0;
  let prefsDirty = false;
  let preservedPrimaryMonitor = false;
  const prefsExisted = fs.existsSync(prefsFile);
  const prefs = readJson(prefsFile) || {};
  if (!prefsExisted) prefsDirty = true;
  prefs.profile = prefs.profile || {};
  if (prefs.profile.exit_type !== "Normal") {
    prefs.profile.exit_type = "Normal";
    prefsDirty = true;
  }
  if (prefs.exited_cleanly !== true) {
    prefs.exited_cleanly = true;
    prefsDirty = true;
  }
  if (prefs.sessions && typeof prefs.sessions === "object" && prefs.sessions.session_data_status !== 0) {
    prefs.sessions.session_data_status = 0;
    prefsDirty = true;
  }
  if (prefs.session && typeof prefs.session === "object" && prefs.session.restore_on_startup === 4) {
    delete prefs.session.restore_on_startup;
    delete prefs.session.startup_urls;
    prefsDirty = true;
  }

  const prevWp =
    prefs?.browser?.window_placement && typeof prefs.browser.window_placement === "object"
      ? prefs.browser.window_placement
      : null;
  const appWp =
    prefs?.browser?.app_window_placement && typeof prefs.browser.app_window_placement === "object"
      ? prefs.browser.app_window_placement
      : null;

  // If this profile is pinned on the Windows Taskbar (e.g. `0001 — Grok.lnk`) and its browser.window_placement
  // was previously poisoned to Monitor 2 while its PWA app_window_placement lives on Monitor 1, heal wp to Monitor 1.
  if (
    protectedOrPinned &&
    prevWp &&
    Number(prevWp.work_area_left) >= 1920 &&
    hasAnyPrimaryAppWindowPlacement(appWp)
  ) {
    prefs.browser.window_placement = {
      ...prevWp,
      left: 0,
      top: 0,
      right: 1920,
      bottom: Number(prevWp.work_area_bottom) || 1050,
      maximized: true,
      work_area_left: 0,
      work_area_top: 0,
      work_area_right: 1920,
      work_area_bottom: Number(prevWp.work_area_bottom) || 1050,
    };
    prefsDirty = true;
    preservedPrimaryMonitor = true;
  }

  if (protectedOrPinned) {
    preservedPrimaryMonitor = true;
  } else if (prevWp && isSavedOnPrimaryMonitor(prevWp) && !forceTargetMonitor && wa && Number(wa.x) >= 1920) {
    // Respect Monitor 1 when the user already placed/pinned this browser on Monitor 1.
    preservedPrimaryMonitor = true;
  } else if (
    wa &&
    Number.isFinite(wa.x) &&
    Number.isFinite(wa.y) &&
    Number.isFinite(wa.width) &&
    Number.isFinite(wa.height) &&
    wa.width > 200 &&
    wa.height > 200
  ) {
    prefs.browser = prefs.browser && typeof prefs.browser === "object" ? prefs.browser : {};
    const curWp = prevWp || {};
    const wantRight = wa.x + wa.width;
    const wantBottom = wa.y + wa.height;
    if (
      curWp.left !== wa.x ||
      curWp.top !== wa.y ||
      curWp.right !== wantRight ||
      curWp.bottom !== wantBottom ||
      curWp.maximized !== isMaximized ||
      curWp.work_area_left !== wa.x ||
      curWp.work_area_top !== wa.y ||
      curWp.work_area_right !== wantRight ||
      curWp.work_area_bottom !== wantBottom
    ) {
      prefs.browser.window_placement = {
        ...curWp,
        left: wa.x,
        top: wa.y,
        right: wantRight,
        bottom: wantBottom,
        maximized: isMaximized,
        work_area_left: wa.x,
        work_area_top: wa.y,
        work_area_right: wantRight,
        work_area_bottom: wantBottom,
      };
      prefsDirty = true;
    }
  }
  if (prefsDirty) {
    try {
      writeJson(prefsFile, prefs);
      changed += 1;
    } catch {
      /* ignore */
    }
  }

  const localStateFile = path.join(base, "Local State");
  const localState = readJson(localStateFile);
  if (localState?.profile?.info_cache?.Default && localState.profile.info_cache.Default.exit_type !== "Normal") {
    localState.profile.info_cache.Default.exit_type = "Normal";
    writeJson(localStateFile, localState);
    changed += 1;
  }

  try {
    const st = fs.statSync(prefsFile);
    if (st.size > 4096) {
      _cleanExitCache.set(base, {
        at: Date.now(),
        waKey,
        prefsMtime: st.mtimeMs,
        prefsSize: st.size,
        preservedPrimaryMonitor,
      });
    }
  } catch {
    /* ignore */
  }

  return { ok: changed > 0 || prefsExisted, changed, preservedPrimaryMonitor, protectedOrPinned };
}

function chromeSessionRestoreSuppressionArgs() {
  return ["--disable-session-crashed-bubble", "--disable-features=InfiniteSessionRestore"];
}

module.exports = {
  markProfileChromeCleanExit,
  chromeSessionRestoreSuppressionArgs,
};
