"use strict";
/**
 * Unified SessionManager hot-patch bridge & headless concurrency/shield runtime.
 *
 * Preserves bound methods of any boot-time User Headed (`headless: false`) sessions
 * while routing new launches through `UnifiedSessionManager` (`../engine/session-manager.cjs`)
 * with per-caller headless caps, `8xxx` / user-headed protection, and deferred retry queues.
 */
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

const { extractProfileCode } = require("../lib/profile-code.cjs");
const { isAgentSmokeLaunch } = require("../lib/agent-smoke-mode.cjs");
const {
  getAgentCallerId,
  normalizeAgentCallerId,
} = require("../lib/agent-smoke-context.cjs");
const {
  createLockGuardState,
  createDeferredAgentQueueHelpers,
} = require("./http-helpers-and-guards.cjs");

/**
 * Installs the UnifiedSessionManager bridge onto `sessionManager` when `sessionManager.launch`
 * is present, and returns the active `lockGuards` instance.
 */
function installUnifiedSessionManagerRuntime({ sessionManager, profileService, userDataRoot }) {
  if (!sessionManager || typeof sessionManager.launch !== "function") {
    return createLockGuardState({ enabled: false });
  }

  const lockGuards = createLockGuardState({ enabled: true });
  const {
    removeCallerActiveLocks,
    isCodePriorityLocked,
    isCodeLockedByActiveAgent,
  } = lockGuards;

  const activityMap = sessionManager._liveActivityMap || new Map();
  sessionManager._liveActivityMap = activityMap;
  const deferredMap = sessionManager._deferredAgentTasksMap || new Map();
  sessionManager._deferredAgentTasksMap = deferredMap;
  const waitingHeadlessIds = sessionManager._waitingHeadlessIds || new Set();
  sessionManager._waitingHeadlessIds = waitingHeadlessIds;
  const waitingHeadlessSince = sessionManager._waitingHeadlessSince || new Map();
  sessionManager._waitingHeadlessSince = waitingHeadlessSince;
  // Prune any leaked/stale `_waitingHeadlessIds` entries older than 25s on hot-reload
  const nowInitWait = Date.now();
  for (const wid of [...waitingHeadlessIds]) {
    const since = Number(waitingHeadlessSince.get(wid) || 0);
    if (!since || nowInitWait - since > 25_000) {
      waitingHeadlessIds.delete(wid);
      waitingHeadlessSince.delete(wid);
    }
  }
  const recentHeadlessMap = globalThis.__STEALTH_RECENT_HEADLESS_PROFILE_IDS__ || new Map();
  globalThis.__STEALTH_RECENT_HEADLESS_PROFILE_IDS__ = recentHeadlessMap;

  let headlessLaunchTail = Promise.resolve();
  let lastHeadlessLaunchAt = 0;
  let hotPatchGroupSeq = 0;

  const {
    drainReadyDeferredQueue,
  } = require("../lib/deferred-queue-drainer.cjs");
  const {
    persistDeferredFile,
    triggerDeferredExpiredOrderDrain,
    triggerDeferredAntigravityDrain,
    scheduleDeferredAgentAutoDrain,
  } = createDeferredAgentQueueHelpers({ sessionManager, profileService, deferredMap });

  // Preserve bound methods of the original boot-time SessionManager so any currently open
  // User Headed windows (`headless: false`) remain untouched, while delegating all new
  // launches to a freshly instantiated UnifiedSessionManager from `../engine/session-manager.cjs`
  // where `#shouldUseAgentShadowLane` returns `false` (Single-Directory Unified Cookie Store).
  const safeBind = (fn, fallback = () => undefined) =>
    typeof fn === "function" ? fn.bind(sessionManager) : fallback;
  const legacySm = sessionManager._legacySm || {
    launch: safeBind(sessionManager._origLaunch || sessionManager.launch),
    close: safeBind(sessionManager._origClose || sessionManager.close),
    listRunning: safeBind(sessionManager._origListRunning || sessionManager.listRunning, () => []),
    isRunning: safeBind(sessionManager._origIsRunning || sessionManager.isRunning, () => false),
    getCdpInfo: safeBind(sessionManager._origGetCdpInfo || sessionManager.getCdpInfo),
    getDebugPort: safeBind(sessionManager._origGetDebugPort || sessionManager.getDebugPort, () => 0),
    getContext: safeBind(sessionManager._origGetContext || sessionManager.getContext, () => null),
    ensureAutomationContext: safeBind(
      sessionManager._origEnsureAutomationContext || sessionManager.ensureAutomationContext,
    ),
    awaitLaunchNavigation: safeBind(
      sessionManager._origAwaitLaunchNavigation || sessionManager.awaitLaunchNavigation,
    ),
    isUserInteractiveSession: safeBind(
      sessionManager._origIsUserInteractiveSession || sessionManager.isUserInteractiveSession,
      () => false,
    ),
    isAgentShadowRunning: safeBind(
      sessionManager._origIsAgentShadowRunning || sessionManager.isAgentShadowRunning,
      () => false,
    ),
    minimizeProfile: safeBind(sessionManager._origMinimizeProfile || sessionManager.minimizeProfile),
    focusProfile: safeBind(sessionManager._origFocusProfile || sessionManager.focusProfile),
    getActiveVpnCountry: safeBind(
      sessionManager._origGetActiveVpnCountry || sessionManager.getActiveVpnCountry,
      () => "",
    ),
  };
  sessionManager._legacySm = legacySm;

  for (const ck of Object.keys(require.cache || {})) {
    if (
      ck.endsWith("session-manager.cjs") ||
      ck.endsWith("cloak-browser-engine.cjs") ||
      ck.endsWith("profile-chrome-preferences.cjs") ||
      ck.endsWith("native-extension-load.cjs") ||
      ck.endsWith("operator-extension-stage.cjs") ||
      ck.endsWith("cloakbrowser-extension-stage.cjs") ||
      ck.endsWith("profile-extension-pins.cjs") ||
      ck.endsWith("profile-chrome-cleanup.cjs") ||
      ck.endsWith("cookie-bridge-store.cjs") ||
      ck.endsWith("cookie-bridge-status.cjs") ||
      ck.endsWith("extensions-status.cjs") ||
      ck.endsWith("extension-sw-health.cjs") ||
      ck.endsWith("agent-shadow-profile.cjs") ||
      ck.endsWith("profile-browser-orphan.cjs") ||
      ck.endsWith("agent-worker-memory-guard.cjs")
    ) {
      delete require.cache[ck];
    }
  }

  const { SessionManager: UnifiedSessionManager } = require("../engine/session-manager.cjs");
  const resolvedRoot =
    typeof userDataRoot === "function"
      ? userDataRoot()
      : String(userDataRoot || process.env.STEALTH_USER_DATA || "D:\\StealthBrowser");
  const prevSm = sessionManager._unifiedSmV14 || sessionManager._unifiedSmV13 || sessionManager._unifiedSmV12 || null;
  const unifiedSm = new UnifiedSessionManager();
  unifiedSm.setUserDataRoot(resolvedRoot);
  if (prevSm && typeof unifiedSm.adoptLiveSessionsFrom === "function") {
    unifiedSm.adoptLiveSessionsFrom(prevSm);
  }
  sessionManager._untrackedSweepSuperseded = true;
  if (prevSm) prevSm._untrackedSweepSuperseded = true;
  sessionManager._unifiedSmV14 = unifiedSm;
  sessionManager._unifiedSmV12 = unifiedSm;

  try {
    for (const r of unifiedSm.listRunning() || []) {
      const rid = String(r.id || r.profileId || "");
      if (!rid) continue;
      const ctx = unifiedSm.getContext(rid);
      if (ctx) {
        ctx.__stealthProfileId = rid;
        ctx.__stealthProfileCode = extractProfileCode(r.name || "", rid) || "";
        ctx.__stealthUserDataDir = String(r.userDataDir || "");
      }
    }
  } catch {
    /* ignore */
  }

  // Ensure 10001-10020 headless mirror profiles for 0001-0020 exist & have cloned cookies on init and periodically (every 10m)
  if (!sessionManager._personalMirrors100xxSyncedV1 && !process.env.NODE_TEST_CONTEXT) {
    sessionManager._personalMirrors100xxSyncedV1 = true;
    const runMirrorSync = () => {
      try {
        const { syncAllPersonalMirrors10001To10020 } = require("../lib/agent-personal-mirror-100xx.cjs");
        syncAllPersonalMirrors10001To10020({ profileService, userDataRoot: resolvedRoot });
      } catch {
        /* ignore mirror sync error */
      }
    };
    setImmediate(runMirrorSync);
    if (globalThis.__STEALTH_MIRROR_100XX_SYNC_TIMER__) {
      try {
        clearInterval(globalThis.__STEALTH_MIRROR_100XX_SYNC_TIMER__);
      } catch {
        /* ignore */
      }
    }
    const mirrorSyncTimer = setInterval(runMirrorSync, 10 * 60_000);
    mirrorSyncTimer.unref?.();
    globalThis.__STEALTH_MIRROR_100XX_SYNC_TIMER__ = mirrorSyncTimer;
  }

  // Periodic Worker-Thread Cookie Backup & Auto-Heal Sweeper (runs 20s after boot & every 15m off main thread)
  if (!sessionManager._cookieBackupSweepStartedV1 && !process.env.NODE_TEST_CONTEXT) {
    sessionManager._cookieBackupSweepStartedV1 = true;
    const runCookieBackupSweep = () => {
      try {
        const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
        const { runCookieBackupSweepInWorker } = require("../lib/profile-cookie-guard.cjs");
        void runCookieBackupSweepInWorker({
          profilesRoot: resolveProfilesRoot(resolvedRoot),
          profileService,
          includeNativeSlot: true,
          maxHealOrSnap: 250,
        }).catch(() => undefined);
      } catch {
        /* non-fatal periodic cookie backup sweep */
      }
    };
    const bootSweepTimer = setTimeout(runCookieBackupSweep, 20_000);
    bootSweepTimer.unref?.();
    if (globalThis.__STEALTH_COOKIE_BACKUP_SWEEP_TIMER__) {
      try {
        clearInterval(globalThis.__STEALTH_COOKIE_BACKUP_SWEEP_TIMER__);
      } catch {
        /* ignore */
      }
    }
    const cookieSweepTimer = setInterval(runCookieBackupSweep, 15 * 60_000);
    cookieSweepTimer.unref?.();
    globalThis.__STEALTH_COOKIE_BACKUP_SWEEP_TIMER__ = cookieSweepTimer;
  }

  // Immediately drain & close any legacy `%TEMP%\p0003-agent-shadow` (`shadowLane: true`) sessions
  // still sitting in the boot-time SessionManager (syncing their cookies back to `D:\StealthBrowser\profiles\<id>`).
  if (!sessionManager._legacyShadowDrainedV1) {
    sessionManager._legacyShadowDrainedV1 = true;
    setImmediate(async () => {
      try {
        const legacyRows = legacySm.listRunning() || [];
        for (const r of legacyRows) {
          const rid = String(r.id || r.profileId || "");
          if (!rid) continue;
          if (r.shadowLane === true || (r.headless === true && String(r.userDataDir || "").includes("p0003-agent-shadow"))) {
            await legacySm.close(rid, { agentOnly: true, force: true }).catch(() => undefined);
          }
        }
      } catch {
        /* ignore */
      }
    });
  }

  let _legacyHeadedCache = { at: 0, set: new Set() };
  const hasLegacyHeadedSession = (id) => {
    try {
      const sid = String(id || "");
      if (!sid) return false;
      const now = Date.now();
      if (now - _legacyHeadedCache.at > 250) {
        const rows = legacySm.listRunning() || [];
        const next = new Set();
        for (const r of rows) {
          if (r.headless !== true && r.shadowLane !== true) {
            const rid = String(r.id || r.profileId || "");
            if (rid) next.add(rid);
          }
        }
        _legacyHeadedCache = { at: now, set: next };
      }
      return _legacyHeadedCache.set.has(sid);
    } catch {
      return false;
    }
  };

  const waitHeadlessSlot = async () => {
    const prev = headlessLaunchTail;
    let release;
    headlessLaunchTail = new Promise((r) => {
      release = r;
    });
    try {
      await prev;
      const elapsed = Date.now() - lastHeadlessLaunchAt;
      if (elapsed < 350) {
        await new Promise((r) => setTimeout(r, 350 - elapsed));
      }
      lastHeadlessLaunchAt = Date.now();
    } finally {
      release();
    }
  };

  sessionManager.enqueueDeferredAgentTask = function hotPatchedEnqueueDeferred(
    profileId,
    { reason = "user_interactive_session" } = {},
  ) {
    const id = String(profileId || "").trim();
    if (!id) return null;
    const prof = profileService?.getProfile?.(id);
    const code = extractProfileCode(prof?.name || "", id);
    if (/^8\d{3}$/.test(String(code || "").replace(/^#/, "").trim().padStart(4, "0"))) {
      return null;
    }
    const prev = deferredMap.get(id);
    const entry = {
      profileId: id,
      code: code || id,
      firstDeferredAt: prev?.firstDeferredAt || Date.now(),
      lastDeferredAt: Date.now(),
      count: (prev?.count || 0) + 1,
      reason: String(reason || "user_interactive_session"),
    };
    deferredMap.set(id, entry);
    persistDeferredFile();
    return entry;
  };

  sessionManager.listDeferredAgentTasks = function hotPatchedListDeferred() {
    return [...deferredMap.values()];
  };

  const origUnifiedClose = unifiedSm._origClose || unifiedSm.close.bind(unifiedSm);
  unifiedSm._origClose = origUnifiedClose;
  unifiedSm.close = async function hotPatchedUnifiedClose(profileId, opts = {}) {
    const pid = String(profileId || "");
    try {
      const prof = profileService?.getProfile?.(pid);
      const code = extractProfileCode(prof?.name || "", pid) || "";
      if (!opts?.forcePriority && isCodePriorityLocked(code, opts?.callerPid, pid)) {
        return { ok: true, skipped: "priority_agent_locked", status: "running", code };
      }
    } catch {
      /* ignore */
    }
    return origUnifiedClose(pid, opts);
  };

  sessionManager.isUserInteractiveSession = function hotPatchedIsUserInteractive(profileId) {
    const id = String(profileId || "");
    return Boolean(hasLegacyHeadedSession(id) || unifiedSm.isUserInteractiveSession(id));
  };

  sessionManager.isRunning = function hotPatchedIsRunning(profileId) {
    const id = String(profileId || "");
    if (!id) return false;
    if (hasLegacyHeadedSession(id) || unifiedSm.isRunning(id)) return true;
    try {
      for (const r of legacySm.listRunning() || []) {
        const rid = String(r?.id || r?.profileId || "");
        if (rid !== id) continue;
        if (r.shadowLane === true || (r.headless === true && String(r.userDataDir || "").includes("p0003-agent-shadow"))) {
          continue;
        }
        return true;
      }
    } catch {
      /* ignore */
    }
    return false;
  };

  sessionManager.isAgentShadowRunning = function hotPatchedIsAgentShadowRunning(profileId) {
    const id = String(profileId || "");
    return Boolean(unifiedSm.isAgentShadowRunning(id));
  };

  sessionManager.getDebugPort = function hotPatchedGetDebugPort(profileId) {
    const id = String(profileId || "");
    if (hasLegacyHeadedSession(id) && !isAgentSmokeLaunch()) {
      return legacySm.getDebugPort(id);
    }
    return unifiedSm.getDebugPort(id);
  };

  sessionManager.getContext = function hotPatchedGetContext(profileId, opts = {}) {
    const id = String(profileId || "");
    if (hasLegacyHeadedSession(id) && !isAgentSmokeLaunch() && !opts?.preferAgent) {
      return legacySm.getContext(id, opts);
    }
    return unifiedSm.getContext(id, opts);
  };

  sessionManager.getActiveVpnCountry = function hotPatchedGetActiveVpnCountry(profileId) {
    const id = String(profileId || "");
    if (hasLegacyHeadedSession(id)) {
      return legacySm.getActiveVpnCountry(id);
    }
    return unifiedSm.getActiveVpnCountry(id);
  };

  sessionManager.minimizeProfile = async function hotPatchedMinimizeProfile(profileId) {
    const id = String(profileId || "");
    if (hasLegacyHeadedSession(id)) {
      return legacySm.minimizeProfile(id);
    }
    return unifiedSm.minimizeProfile(id);
  };

  sessionManager.focusProfile = async function hotPatchedFocusProfile(profileId) {
    const id = String(profileId || "");
    if (hasLegacyHeadedSession(id)) {
      return legacySm.focusProfile(id);
    }
    return unifiedSm.focusProfile(id);
  };

  sessionManager.awaitLaunchNavigation = async function hotPatchedAwaitLaunchNavigation(profileId, opts = {}) {
    const id = String(profileId || "");
    if (hasLegacyHeadedSession(id) && !isAgentSmokeLaunch() && !opts?.preferAgent) {
      return legacySm.awaitLaunchNavigation(id, opts);
    }
    return unifiedSm.awaitLaunchNavigation(id, opts);
  };

  sessionManager.getCdpInfo = async function hotPatchedGetCdpInfo(profileId, opts = {}) {
    let id = String(profileId || "");
    const isAgentCaller = Boolean(opts?.preferAgent || isAgentSmokeLaunch());
    if (isAgentCaller && process.env.STEALTH_ALLOW_AGENT_ON_USER_HEADED !== "1") {
      try {
        const { resolveAgentPersonalMirrorProfile } = require("../lib/agent-personal-mirror-100xx.cjs");
        const mirror = resolveAgentPersonalMirrorProfile({
          profileService,
          userDataRoot: resolvedRoot,
          id,
          name: id,
          isAgentOrHeadless: true,
        });
        if (mirror?.redirected && mirror?.profile?.id) {
          id = String(mirror.profile.id);
        }
      } catch {
        /* ignore */
      }
    }
    if (hasLegacyHeadedSession(id)) {
      if (isAgentCaller && process.env.STEALTH_ALLOW_AGENT_ON_USER_HEADED !== "1") {
        sessionManager.enqueueDeferredAgentTask(id, { reason: "agent_cdp_while_user_headed" });
        return {
          ok: false,
          reason: "user_interactive_session",
          skipped: "user_interactive_session",
          headless: false,
        };
      }
      return legacySm.getCdpInfo(id, opts);
    }
    const primaryInfo = await unifiedSm.getCdpInfo(id, opts).catch(() => ({ ok: false, reason: "not-running" }));
    if (primaryInfo?.ok || primaryInfo?.reason !== "not-running") {
      return primaryInfo;
    }
    if (legacySm.isRunning?.(id)) {
      const legInfo = await legacySm.getCdpInfo(id, opts).catch(() => null);
      if (legInfo?.ok || (legInfo && legInfo.reason && legInfo.reason !== "not-running")) {
        return legInfo;
      }
    }
    try {
      const running = (typeof sessionManager.listRunning === "function" ? sessionManager.listRunning() : []) || [];
      const hit = running.find((r) => String(r?.id || r?.profileId || "") === id && Number(r?.debugPort) > 0);
      if (hit) {
        if (
          isAgentCaller &&
          hit.headless !== true &&
          hit.shadowLane !== true &&
          process.env.STEALTH_ALLOW_AGENT_ON_USER_HEADED !== "1"
        ) {
          sessionManager.enqueueDeferredAgentTask(id, { reason: "agent_cdp_while_user_headed" });
          return {
            ok: false,
            reason: "user_interactive_session",
            skipped: "user_interactive_session",
            headless: false,
          };
        }
        const port = Number(hit.debugPort);
        const { waitForCdp } = require("../lib/net-port.cjs");
        const cdpVer = await waitForCdp(port, { attempts: 3, intervalMs: 50 }).catch(() => null);
        if (cdpVer?.webSocketDebuggerUrl) {
          return {
            ok: true,
            port,
            endpoint: `http://127.0.0.1:${port}`,
            webSocketDebuggerUrl: cdpVer.webSocketDebuggerUrl,
            browser: cdpVer.Browser,
            shadowLane: Boolean(hit.shadowLane),
            headless: Boolean(hit.headless),
          };
        }
      }
    } catch {
      /* ignore listRunning fallback error */
    }
    return primaryInfo;
  };

  const enforceHotPatchHeadlessCap = async (keepId, callerIdInput = "") => {
    let MAX_HEADLESS_CAP = 40;
    try {
      const { getMaxHeadlessSessions } = require("../lib/app-settings.cjs");
      MAX_HEADLESS_CAP = getMaxHeadlessSessions();
    } catch {
      /* fallback */
    }
    const MAX_PER_CALLER = Math.max(
      1,
      Math.min(20, Number(process.env.STEALTH_MAX_HEADLESS_PER_CALLER || 8) || 8),
    );
    const callerId = normalizeAgentCallerId(callerIdInput || getAgentCallerId() || "agent:inline");
    try {
      const rows = sessionManager.listRunning() || [];
      const now = Date.now();
      const candidates = [];
      const callerCandidates = [];
      for (const r of Array.isArray(rows) ? rows : []) {
        const rid = String(r.id || r.profileId || "");
        if (!rid || rid === keepId) continue;
        if (r.headless !== true && r.shadowLane !== true) continue;
        const code = extractProfileCode(r.name || "", rid) || "";
        const num = Number(code);
        const isCustomer8xxx = Boolean(Number.isInteger(num) && num >= 8000 && num < 9000);
        const isReservedNonCustomerCode = Boolean(
          Number.isInteger(num) &&
            ((num >= 1 && num <= 21) || num === 59 || num === 69 || num === 120 || num === 4220),
        );
        let hasLiveHeaded = sessionManager.isUserInteractiveSession(rid);
        if (!hasLiveHeaded && isReservedNonCustomerCode && r.userDataDir) {
          try {
            const { findLiveHeadedBrowserPidNative } = require("../lib/profile-browser-orphan.cjs");
            if (typeof findLiveHeadedBrowserPidNative === "function" && findLiveHeadedBrowserPidNative(r.userDataDir) > 0) {
              hasLiveHeaded = true;
            }
          } catch {
            /* ignore */
          }
        }
        if (isCustomer8xxx || hasLiveHeaded) {
          continue;
        }
        const rec = activityMap.get(rid);
        const launchedAt = Number(r.launchedAt || rec?.launchedAt || 0);
        const lastActive = Number(r.lastActivityAt || rec?.lastActivityAt || launchedAt || 0);
        const rowCallerId = normalizeAgentCallerId(r.callerId || rec?.callerId || "agent:inline");
        const priorityLocked = Boolean(
          isCodePriorityLocked(code, 0, rid) || globalThis.__stealthActiveOpenUrlProfiles?.has(rid),
        );
        const supportChatProtected = Boolean(r.supportChatProtected);
        const locked = isCodeLockedByActiveAgent(code, rid);
        const cand = {
          id: rid,
          code,
          lastActive,
          launchedAt,
          locked,
          priorityLocked,
          supportChatProtected,
          shadowLane: Boolean(r.shadowLane),
          callerId: rowCallerId,
        };
        if (rowCallerId === callerId && !supportChatProtected && !priorityLocked && !locked) {
          callerCandidates.push(cand);
        }
        if (launchedAt > 0 && now - launchedAt < 6_000) continue;
        if (Number.isInteger(num) && num >= 9000 && num <= 9999 && now - lastActive < 180_000) continue;
        if (priorityLocked || supportChatProtected || locked) continue;
        candidates.push(cand);
      }
      const evictedIds = new Set();
      if (callerCandidates.length >= MAX_PER_CALLER) {
        callerCandidates.sort((a, b) => a.lastActive - b.lastActive);
        const oldest = callerCandidates[0];
        const shouldThrottle = Boolean(oldest && now - oldest.lastActive < 20_000);
        const callerToEvict = callerCandidates.slice(0, callerCandidates.length - MAX_PER_CALLER + 1);
        for (const item of callerToEvict) {
          evictedIds.add(item.id);
          removeCallerActiveLocks(item);
          await unifiedSm
            .close(item.id, {
              force: true,
              forcePriority: false,
              agentOnly: item.shadowLane,
              ignoreIfUserInteractive: true,
            })
            .catch(() => undefined);
        }
        // Anti-thrash backoff AFTER closing the oldest profile so caller count never exceeds 3:
        if (shouldThrottle) {
          await new Promise((r) => setTimeout(r, 4500));
        }
      }
      const remaining = candidates.filter((c) => !evictedIds.has(c.id));
      if (remaining.length < MAX_HEADLESS_CAP) return;
      remaining.sort((a, b) => {
        if (a.locked !== b.locked) return a.locked ? 1 : -1;
        return a.lastActive - b.lastActive;
      });
      const toEvict = remaining.slice(0, remaining.length - MAX_HEADLESS_CAP + 1);
      for (const item of toEvict) {
        await unifiedSm
          .close(item.id, {
            force: true,
            agentOnly: item.shadowLane,
            ignoreIfUserInteractive: true,
          })
          .catch(() => undefined);
      }
    } catch {
      /* ignore */
    }
  };

  sessionManager.launch = async function hotPatchedLaunch(profileInput, opts = {}) {
    let profile = profileInput;
    const isAgentOrHeadless = Boolean(isAgentSmokeLaunch() || profile?.headless === true);
    if (isAgentOrHeadless && profile) {
      try {
        const { resolveAgentPersonalMirrorProfile } = require("../lib/agent-personal-mirror-100xx.cjs");
        const mirror = resolveAgentPersonalMirrorProfile({
          profileService,
          userDataRoot: resolvedRoot,
          profile,
          isAgentOrHeadless: true,
        });
        if (mirror?.redirected && mirror?.profile) {
          profile = mirror.profile;
        }
      } catch {
        /* ignore mirror redirect error */
      }
    }
    const id = String(profile?.id || "");
    const callerId = isAgentOrHeadless
      ? normalizeAgentCallerId(profile?.callerId || opts?.callerId || getAgentCallerId() || "agent:inline")
      : "";
    if (id) {
      if (isAgentOrHeadless) {
        recentHeadlessMap.set(id, Date.now());
      } else {
        recentHeadlessMap.delete(id);
      }
    }
    if (
      isAgentOrHeadless &&
      sessionManager.isUserInteractiveSession(id) === true &&
      process.env.STEALTH_ALLOW_AGENT_ON_USER_HEADED !== "1" &&
      process.env.STEALTH_FORCE_TEMP_SHADOW_DIR !== "1"
    ) {
      sessionManager.enqueueDeferredAgentTask(id, { reason: "agent_launch_while_user_headed" });
      const currentProfile = profileService?.getProfile?.(id) || profile;
      return {
        ok: false,
        skipped: "user_interactive_session",
        error: "user_interactive_session_active",
        status: "running",
        profile: currentProfile,
        debugPort: 0,
        focused: false,
        headless: false,
        visibilityMode: "headed",
      };
    }
    let targetWorkArea = null;
    if (!isAgentOrHeadless) {
      try {
        const { resolveTargetDisplayWorkArea } = require("../lib/app-settings.cjs");
        targetWorkArea = resolveTargetDisplayWorkArea(profile?.targetMonitor)?.workArea || null;
      } catch {
        /* ignore */
      }
    }
    if (!isAgentOrHeadless && hasLegacyHeadedSession(id)) {
      return legacySm.launch(profile, opts);
    }
    if (!isAgentOrHeadless && id) {
      // Preempt :6004 background headless worker holding this profile so User clicking Run
      // always promotes cleanly to a visible Headed window instead of attaching CDP to headless.
      if (process.env.STEALTH_AGENT_WORKER !== "1" && !process.env.NODE_TEST_CONTEXT) {
        try {
          const { DEFAULT_WORKER_PORT, getCachedWorkerSessions } = require("../lib/worker-sessions-bridge.cjs");
          let workerMatch = getCachedWorkerSessions({ triggerRefresh: false }).find(
            (s) => String(s?.id || s?.profileId || "") === id,
          );
          if (!workerMatch) {
            const wResp = await fetch(
              `http://127.0.0.1:${DEFAULT_WORKER_PORT}/api/sessions/running?localOnly=1`,
              { signal: AbortSignal.timeout(700) },
            ).catch(() => null);
            if (wResp?.ok) {
              const wJson = await wResp.json().catch(() => null);
              const wRows = Array.isArray(wJson?.sessions) ? wJson.sessions : Array.isArray(wJson) ? wJson : [];
              workerMatch = wRows.find((s) => String(s?.id || s?.profileId || "") === id) || null;
            }
          }
          if (workerMatch && workerMatch.headless !== false) {
            await fetch(
              `http://127.0.0.1:${DEFAULT_WORKER_PORT}/api/profiles/${encodeURIComponent(id)}/close`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-Stealth-Agent-Smoke": "1" },
                body: JSON.stringify({ forcePriority: true, agentOnly: true }),
                signal: AbortSignal.timeout(3000),
              },
            ).catch(() => null);
            if (resolvedRoot) {
              try {
                const { resolveProfileUserDataDir } = require("../lib/profiles-location.cjs");
                const { waitForProfileUnlock } = require("../lib/profile-user-data-repair.cjs");
                const wDir = resolveProfileUserDataDir(resolvedRoot, id);
                await waitForProfileUnlock(wDir, { timeoutMs: 1800 }).catch(() => false);
              } catch {
                /* ignore */
              }
            }
          }
        } catch {
          /* non-fatal */
        }
      }
      if (unifiedSm.isRunning(id) && resolvedRoot) {
        try {
          const { resolveProfileUserDataDir } = require("../lib/profiles-location.cjs");
          const { findLiveHeadedBrowserPidNative } = require("../lib/profile-browser-orphan.cjs");
          const { readSidecarPid } = require("../lib/profile-user-data-repair.cjs");
          const uDir = resolveProfileUserDataDir(resolvedRoot, id);
          const sc = readSidecarPid(uDir);
          if (sc?.headless === true && findLiveHeadedBrowserPidNative(uDir, { forceFresh: true }) === 0) {
            await unifiedSm.close(id, { force: true, forcePriority: true }).catch(() => undefined);
          }
        } catch {
          /* ignore */
        }
      }
    }
    const alreadyRunning = Boolean(id && unifiedSm.isRunning(id));
    if (alreadyRunning) {
      const now = Date.now();
      const prev = activityMap.get(id);
      activityMap.set(id, {
        launchedAt: prev?.launchedAt || now,
        lastActivityAt: now,
        callerId: callerId || normalizeAgentCallerId(prev?.callerId || "agent:inline"),
      });
    } else if (isAgentOrHeadless) {
      if (id) {
        waitingHeadlessIds.add(id);
        waitingHeadlessSince.set(id, Date.now());
      }
      try {
        const upSec = typeof os.uptime === "function" ? os.uptime() : 999;
        if (upSec < 90 && process.env.STEALTH_SKIP_BOOT_COOLDOWN !== "1") {
          const bootWaitMs = Math.min(45_000, Math.max(2_000, Math.round((90 - upSec) * 1000)));
          await new Promise((r) => setTimeout(r, bootWaitMs));
        }
        await waitHeadlessSlot();
        await enforceHotPatchHeadlessCap(id, callerId);
      } catch (err) {
        if (id) {
          waitingHeadlessIds.delete(id);
          waitingHeadlessSince.delete(id);
        }
        throw err;
      }
    }
    const cleanedProfile =
      process.env.STEALTH_FORCE_TEMP_SHADOW_DIR === "1"
        ? { ...profile, ...(isAgentOrHeadless ? { headless: true, callerId } : {}) }
        : { ...profile, shadowLane: false, ...(isAgentOrHeadless ? { headless: true, callerId } : {}) };
    let preserveExistingMonitor = alreadyRunning;
    let launchProfileDir = "";
    if (
      !isAgentOrHeadless &&
      !alreadyRunning &&
      targetWorkArea &&
      Number.isFinite(targetWorkArea.x) &&
      Number.isFinite(targetWorkArea.y)
    ) {
      const codeForPrefs = extractProfileCode(cleanedProfile.name || "", id);
      if (id && resolvedRoot) {
        try {
          const { resolveProfileUserDataDir } = require("../lib/profiles-location.cjs");
          const { markProfileChromeCleanExit } = require("../lib/profile-chrome-session.cjs");
          launchProfileDir = resolveProfileUserDataDir(resolvedRoot, id);
          const cleanRes = markProfileChromeCleanExit(launchProfileDir, {
            targetWorkArea,
            windowMode: cleanedProfile.windowMode || "host-maximized",
            profileCode: codeForPrefs,
            explicitProfileMonitor: Boolean(cleanedProfile.targetMonitor),
          });
          if (cleanRes?.preservedPrimaryMonitor || cleanRes?.protectedOrPinned) {
            preserveExistingMonitor = true;
          }
        } catch {
          /* ignore */
        }
      }
      if (!preserveExistingMonitor) {
        const winMode = String(cleanedProfile.windowMode || "host-maximized").toLowerCase();
        const extraArgs = Array.isArray(cleanedProfile.extraChromeArgs)
          ? cleanedProfile.extraChromeArgs.filter((a) => !String(a).startsWith("--window-position="))
          : [];
        if (winMode !== "host-maximized") {
          extraArgs.push(`--window-position=${targetWorkArea.x + 32},${targetWorkArea.y + 24}`);
        }
        cleanedProfile.extraChromeArgs = extraArgs;
      }
    }
    let res;
    try {
      if (!isAgentOrHeadless && !alreadyRunning && id && resolvedRoot) {
        try {
          const { resolveProfileUserDataDir } = require("../lib/profiles-location.cjs");
          const { findLiveHeadedBrowserPidNative, focusProfileBrowserWindow } = require("../lib/profile-browser-orphan.cjs");
          const uDir = resolveProfileUserDataDir(resolvedRoot, id);
          const liveHeadedPid = findLiveHeadedBrowserPidNative(uDir);
          if (liveHeadedPid > 0) {
            const launchUrl =
              !opts?.skipStartupUrl && profileService?.resolveProfileLaunchUrl
                ? profileService.resolveProfileLaunchUrl(cleanedProfile.startupUrl)
                : "";
            const chromeBin = "C:\\Users\\CzP\\.cloakbrowser\\chromium-146.0.7680.177.5\\chrome.exe";
            if (fs.existsSync(chromeBin)) {
              const { spawn } = require("node:child_process");
              const args = [
                `--user-data-dir=${uDir}`,
                "--profile-directory=Default",
                "--disable-extensions-except=kaaadageakdandpobcofplmfbjfjabdk,ckalnmjdalpecadefcppeohmdgocgjlj",
                "--load-extension=C:/Users/CzP/.cloakbrowser/chromium-146.0.7680.177.5/kaaadageakdandpobcofplmfbjfjabdk,C:/Users/CzP/.cloakbrowser/chromium-146.0.7680.177.5/ckalnmjdalpecadefcppeohmdgocgjlj",
                "--new-window",
              ];
              if (launchUrl) args.push(launchUrl);
              const child = spawn(chromeBin, args, { detached: true, stdio: "ignore", windowsHide: false });
              child.unref?.();
            } else {
              await focusProfileBrowserWindow(uDir).catch(() => undefined);
            }
            const runningProf = profileService?.setProfileStatus?.(id, "running") || cleanedProfile;
            return {
              ok: true,
              status: "running",
              profile: runningProf,
              userDataDir: uDir,
              debugPort: 0,
              focused: true,
              headless: false,
              visibilityMode: "headed",
            };
          }
        } catch {
          /* fallback to unifiedSm.launch */
        }
      }
      res = await unifiedSm.launch(cleanedProfile, opts);
      if (id) {
        const now = Date.now();
        const prev = activityMap.get(id);
        activityMap.set(id, {
          launchedAt: prev?.launchedAt || now,
          lastActivityAt: now,
          callerId:
            callerId ||
            (isAgentOrHeadless ? normalizeAgentCallerId(prev?.callerId || "agent:inline") : "user-headed"),
        });
      }
      if (isAgentOrHeadless && id) {
        await enforceHotPatchHeadlessCap(id, callerId).catch(() => undefined);
      }
    } finally {
      if (id) {
        waitingHeadlessIds.delete(id);
        waitingHeadlessSince.delete(id);
      }
    }
    if (!isAgentOrHeadless && targetWorkArea && !preserveExistingMonitor && res?.focused !== true) {
      const wantMax = String(cleanedProfile.windowMode || "host-maximized").toLowerCase() === "host-maximized";
      const codeStr = extractProfileCode(cleanedProfile.name || "", id);
      const effectiveDir = res?.userDataDir || launchProfileDir || "";
      const enforceMonitorPlacement = async () => {
        try {
          const { moveChromeWindowsToTargetWorkAreaNative } = require("../lib/taskbar-apply-worker.cjs");
          let hintPid = 0;
          if (effectiveDir) {
            const scFile = path.join(effectiveDir, "stealth-pid.json");
            if (fs.existsSync(scFile)) {
              const sc = JSON.parse(fs.readFileSync(scFile, "utf8"));
              if (Number(sc?.pid) > 0) hintPid = Number(sc.pid);
            }
          }
          moveChromeWindowsToTargetWorkAreaNative(targetWorkArea, {
            hintPid,
            code: codeStr,
            userDataDir: effectiveDir,
            maximize: wantMax,
          });
        } catch {
          /* ignore */
        }
      };
      void enforceMonitorPlacement();
      const t = setTimeout(() => {
        void enforceMonitorPlacement();
      }, 180);
      if (typeof t.unref === "function") t.unref();
    }
    if (!isAgentOrHeadless && res?.ok && !process.env.NODE_TEST_CONTEXT) {
      const launchCode = extractProfileCode(cleanedProfile.name || "", id);
      const effectiveUserDir = res?.userDataDir || launchProfileDir || "";
      if (launchCode && effectiveUserDir) {
        const swTimer = setTimeout(() => {
          void (async () => {
            try {
              const {
                hasMissingOrStaleSwInPrefs,
                healRunningProfilesDeadServiceWorkers,
                isProtectedBuyerOrSmokeProfile,
              } = require("../lib/extension-sw-healer.cjs");
              if (isProtectedBuyerOrSmokeProfile(launchCode)) return;
              const { getExtensionsStatus } = require("../lib/extensions-status.cjs");
              const st = getExtensionsStatus(resolvedRoot, { forceRefresh: false });
              const expectedVersions = {
                e0001:
                  st?.cookieBridge?.stageVersion ||
                  st?.cookieBridge?.manifestVersion ||
                  st?.cookieBridge?.workspaceVersion ||
                  "",
                e0002:
                  st?.operatorExtension?.stageVersion ||
                  st?.operatorExtension?.manifestVersion ||
                  "",
              };
              if (!hasMissingOrStaleSwInPrefs(effectiveUserDir, expectedVersions)) {
                // Fast check for missing live SW on CDP targets even when prefs looked healthy
                const targetsResp = await fetch(
                  `http://127.0.0.1:${Number(res.debugPort || 0)}/json/list`,
                  { signal: AbortSignal.timeout(450) },
                ).catch(() => null);
                const targets = targetsResp?.ok ? await targetsResp.json().catch(() => []) : [];
                const liveSwCount = Array.isArray(targets)
                  ? targets.filter((t) => String(t?.type || "").toLowerCase() === "service_worker").length
                  : 2;
                if (liveSwCount >= 2) return;
              }
              await healRunningProfilesDeadServiceWorkers({
                userDataRoot: resolvedRoot,
                sessionManager,
                expectedVersions,
                targetProfileCodes: [launchCode],
                force: true,
              });
            } catch {
              /* non-blocking post-launch SW auto-heal */
            }
          })();
        }, 3000);
        if (typeof swTimer.unref === "function") swTimer.unref();
      }
    }
    if (isAgentOrHeadless && res?.userDataDir) {
      const seq = ++hotPatchGroupSeq;
      const applyShield = () => {
        try {
          const scFile = path.join(res.userDataDir, "stealth-pid.json");
          if (fs.existsSync(scFile)) {
            const sc = JSON.parse(fs.readFileSync(scFile, "utf8"));
            if (Number(sc?.pid) > 0) {
              const { balanceBrowserProcessorGroup } = require("../lib/taskbar-apply-worker.cjs");
              void balanceBrowserProcessorGroup(Number(sc.pid), seq, { headless: true });
            }
          }
        } catch {
          /* ignore */
        }
      };
      setTimeout(applyShield, 350).unref?.();
      setTimeout(applyShield, 2000).unref?.();
    }
    return res;
  };

  sessionManager.ensureAutomationContext = function hotPatchedEnsureAutomationContext(profileInput, opts = {}) {
    let profile = profileInput;
    const isAgentOrHeadless = Boolean(isAgentSmokeLaunch() || profile?.headless === true || opts?.headless === true);
    if (isAgentOrHeadless && profile) {
      try {
        const { resolveAgentPersonalMirrorProfile } = require("../lib/agent-personal-mirror-100xx.cjs");
        const mirror = resolveAgentPersonalMirrorProfile({
          profileService,
          userDataRoot: resolvedRoot,
          profile,
          isAgentOrHeadless: true,
        });
        if (mirror?.redirected && mirror?.profile) {
          profile = mirror.profile;
        }
      } catch {
        /* ignore mirror redirect error */
      }
    }
    const id = String(profile?.id || "");
    const cleanedProfile =
      process.env.STEALTH_FORCE_TEMP_SHADOW_DIR === "1"
        ? { ...profile, ...(isAgentOrHeadless ? { headless: true } : {}) }
        : { ...profile, shadowLane: false, ...(isAgentOrHeadless ? { headless: true } : {}) };
    if (!isAgentSmokeLaunch() && cleanedProfile.headless !== true && hasLegacyHeadedSession(id)) {
      return legacySm.ensureAutomationContext(cleanedProfile, opts);
    }
    return unifiedSm.ensureAutomationContext(cleanedProfile, opts);
  };

  let _pwaIdCache = { at: 0, ids: new Set() };
  const getLiveTaskbarPwaIdsCached = (force = false) => {
    if (process.env.STEALTH_AGENT_WORKER === "1") return new Set();
    const now = Date.now();
    if (!force && now - _pwaIdCache.at < 5_000) return _pwaIdCache.ids;
    try {
      const { listLiveTaskbarPwaProfileIdsNative } = require("../lib/profile-browser-orphan.cjs");
      const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
      const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
      const ids = listLiveTaskbarPwaProfileIdsNative(resolveProfilesRoot(root), { forceFresh: force });
      _pwaIdCache = { at: now, ids: ids instanceof Set ? ids : new Set() };
    } catch {
      /* ignore */
    }
    return _pwaIdCache.ids;
  };

  const isExcludedTaskbarPwaSessionRow = (r, pwaIds) => {
    if (!r || r.headless === true || r.shadowLane === true) return false;
    const debugPort = Number(r.debugPort || r.port || 0);
    if (debugPort > 0) return false;
    const rid = String(r.id || r.profileId || "").trim();
    if (!rid) return false;
    if (pwaIds && pwaIds.has(rid)) return true;
    if (r.callerId === "user:headed:taskbar") {
      const code = extractProfileCode(r.name || r.profile?.name || "", rid) || "";
      if (/^8\d{3}$/.test(code)) return true;
    }
    return false;
  };

  sessionManager.listRunning = function hotPatchedListRunning() {
    const mergedById = new Map();
    const pwaIds = getLiveTaskbarPwaIdsCached(false);
    try {
      for (const r of legacySm.listRunning() || []) {
        const pid = String(r.id || r.profileId || "");
        if (!pid) continue;
        if (r.shadowLane === true || (r.headless === true && String(r.userDataDir || "").includes("p0003-agent-shadow"))) {
          continue;
        }
        if (isExcludedTaskbarPwaSessionRow(r, pwaIds)) continue;
        mergedById.set(pid, r);
      }
    } catch {
      /* ignore */
    }
    try {
      for (const r of unifiedSm.listRunning() || []) {
        const pid = String(r.id || r.profileId || "");
        if (!pid) continue;
        if (isExcludedTaskbarPwaSessionRow(r, pwaIds)) continue;
        mergedById.set(pid, r);
      }
    } catch {
      /* ignore */
    }
    const rows = [...mergedById.values()];
    const now = Date.now();
    const aliveIds = new Set();
    for (const r of rows) {
      const pid = String(r.id || r.profileId || "");
      if (!pid) continue;
      aliveIds.add(pid);
      let rec = activityMap.get(pid);
      if (!rec) {
        rec = {
          launchedAt: Number(r.launchedAt || now),
          lastActivityAt: Number(r.lastActivityAt || now),
          callerId: r.headless ? normalizeAgentCallerId(r.callerId || "agent:inline") : "user-headed",
        };
        activityMap.set(pid, rec);
      } else {
        if (Number(r.lastActivityAt || 0) > rec.lastActivityAt) {
          rec.lastActivityAt = Number(r.lastActivityAt);
        }
        if (r.headless) {
          const normRec = normalizeAgentCallerId(rec.callerId || "agent:inline");
          const normRow = r.callerId ? normalizeAgentCallerId(r.callerId) : "";
          rec.callerId = normRow && normRec === "agent:inline" ? normRow : normRec;
        }
      }
      r.launchedAt = rec.launchedAt;
      r.lastActivityAt = rec.lastActivityAt;
      r.callerId = r.headless
        ? normalizeAgentCallerId(r.callerId || rec.callerId || "agent:inline")
        : undefined;
    }
    for (const k of activityMap.keys()) {
      if (!aliveIds.has(k)) activityMap.delete(k);
    }
    for (const [defId, defEntry] of deferredMap.entries()) {
      if (!aliveIds.has(defId) && !sessionManager.isUserInteractiveSession(defId)) {
        deferredMap.delete(defId);
        const readyItem = {
          ...defEntry,
          windowClosedAt: Date.now(),
          readyForAgentRetry: true,
        };
        persistDeferredFile(readyItem);
        scheduleDeferredAgentAutoDrain(readyItem);
      }
    }
    if (
      process.env.STEALTH_AGENT_WORKER !== "1" &&
      process.env.STEALTH_DEV_ISOLATED !== "1" &&
      profileService &&
      typeof profileService.listActiveProfileIds === "function" &&
      typeof profileService.setProfileStatus === "function" &&
      now - (sessionManager._lastListRunningReconcileAt || 0) >= 10_000
    ) {
      sessionManager._lastListRunningReconcileAt = now;
      try {
        let workerAliveIds = new Set();
        let workerSnapshotFresh = true;
        const splitWorkerEnabled =
          process.env.STEALTH_AGENT_WORKER !== "1" &&
          process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 !== "0" &&
          !process.env.NODE_TEST_CONTEXT;
        if (splitWorkerEnabled) {
          try {
            const {
              getCachedWorkerSessions,
              hasFreshWorkerSessionsSnapshot,
            } = require("../lib/worker-sessions-bridge.cjs");
            const workerRows = getCachedWorkerSessions({ triggerRefresh: true }) || [];
            workerSnapshotFresh = Boolean(hasFreshWorkerSessionsSnapshot?.());
            workerAliveIds = new Set(
              workerRows.map((r) => String(r?.id || r?.profileId || "")).filter(Boolean),
            );
          } catch {
            workerSnapshotFresh = false;
          }
        }
        if (!splitWorkerEnabled || workerSnapshotFresh) {
          let findLiveHeadedFresh = null;
          let resolveProfileDirFn = null;
          try {
            ({ findLiveHeadedBrowserPidNative: findLiveHeadedFresh } = require("../lib/profile-browser-orphan.cjs"));
            ({ profileDataDir: resolveProfileDirFn } = require("../engine/cloak-browser-engine.cjs"));
          } catch {
            /* ignore */
          }
          const resolvedRoot = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
          // Refresh the native process snapshot at most ONCE per reconcile batch so N active rows
          // never trigger N sequential 125ms Toolhelp32+NtQueryInformationProcess sweeps on the main thread.
          let didFreshHeadedScan = false;
          for (const activeRow of profileService.listActiveProfileIds()) {
            const rid = String(activeRow?.id || "");
            if (!rid || aliveIds.has(rid) || workerAliveIds.has(rid)) continue;
            const isOnlyTaskbarPwa = pwaIds.has(rid);
            if (!isOnlyTaskbarPwa && sessionManager.isUserInteractiveSession(rid)) continue;
            if (findLiveHeadedFresh && resolveProfileDirFn && resolvedRoot) {
              const rowDir = resolveProfileDirFn(resolvedRoot, rid);
              if (rowDir) {
                const forceFresh = !didFreshHeadedScan;
                didFreshHeadedScan = true;
                if (findLiveHeadedFresh(rowDir, { forceFresh, excludeTaskbarPwa: true }) > 0) continue;
              }
            }
            const updatedMs = activeRow.updatedAt ? Date.parse(activeRow.updatedAt) : 0;
            if (activeRow.status === "opening" && updatedMs && now - updatedMs < 5000) continue;
            if (splitWorkerEnabled && updatedMs && now - updatedMs < 10_000) continue;
            const closedProf = profileService.setProfileStatus(activeRow.id, "closed", {
              reason: "reconcile",
              headless: Boolean(activeRow?.headless),
            });
            unifiedSm.emitExternalProfileClosed?.(activeRow.id, closedProf || activeRow, "reconcile");
            const rowCode = extractProfileCode(activeRow?.name || "", rid) || "";
            if (rowCode) {
              drainReadyDeferredQueue({ sessionManager, profileService, targetCodes: [rowCode] });
            }
          }
        }
      } catch {
        /* ignore reconcile errors */
      }
    }
    return rows;
  };

  if (typeof unifiedSm.getLaunchSchedulerStats === "function") {
    sessionManager.getLaunchSchedulerStats = () => unifiedSm.getLaunchSchedulerStats();
  }
  if (typeof unifiedSm.listWaitingHeadlessLaunches === "function") {
    sessionManager.listWaitingHeadlessLaunches = () => unifiedSm.listWaitingHeadlessLaunches();
  }

  if (typeof sessionManager.getCdpEndpoint === "function") {
    const origGetCdpEndpoint =
      sessionManager._origGetCdpEndpoint || sessionManager.getCdpEndpoint.bind(sessionManager);
    sessionManager._origGetCdpEndpoint = origGetCdpEndpoint;
    sessionManager.getCdpEndpoint = async function hotPatchedGetCdpEndpoint(profileId, ...rest) {
      const pid = String(profileId || "");
      const now = Date.now();
      const prev = activityMap.get(pid);
      activityMap.set(pid, {
        launchedAt: prev?.launchedAt || now,
        lastActivityAt: now,
      });
      return origGetCdpEndpoint(profileId, ...rest);
    };
  }

  unifiedSm.closeProfile = async function hotPatchedUnifiedCloseProfile(profileId, opts = {}) {
    return unifiedSm.close(profileId, { ignoreIfUserInteractive: true, ...opts });
  };

  sessionManager.close = async function hotPatchedMainClose(profileId, opts = {}) {
    const pid = String(profileId || "");
    let code = "";
    try {
      const prof = profileService?.getProfile?.(pid);
      code = extractProfileCode(prof?.name || "", pid) || "";
    } catch {
      /* ignore */
    }
    if (!opts?.forcePriority && isCodePriorityLocked(code, opts?.callerPid, pid)) {
      return { ok: true, skipped: "priority_agent_locked", status: "running", code };
    }
    const locked = isCodeLockedByActiveAgent(code);
    if (locked && !opts?.force) {
      return { ok: false, skipped: "locked-by-active-agent", code };
    }
    const isAgentCaller = Boolean(opts?.agentOnly || opts?.ignoreIfUserInteractive || isAgentSmokeLaunch());
    const checkUserInteractiveFresh = () => {
      if (sessionManager.isUserInteractiveSession(pid)) return true;
      try {
        const { findLiveHeadedBrowserPidNative } = require("../lib/profile-browser-orphan.cjs");
        const { profileDataDir } = require("../engine/cloak-browser-engine.cjs");
        const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
        if (root && pid && findLiveHeadedBrowserPidNative(profileDataDir(root, pid), { forceFresh: true }) > 0) {
          return true;
        }
      } catch {
        /* ignore */
      }
      return false;
    };
    const is8xxxProfile = /^#?8\d{3}$/.test(String(code || "").trim());
    if (isAgentCaller && checkUserInteractiveFresh()) {
      recentHeadlessMap.delete(pid);
      const runningProfile = profileService?.setProfileStatus?.(pid, "running", { headless: false });
      return {
        ok: true,
        skipped: "user_interactive_session",
        status: "running",
        profile: runningProfile,
      };
    }
    if (isAgentCaller && pid && !is8xxxProfile && !checkUserInteractiveFresh()) {
      recentHeadlessMap.set(pid, Date.now());
    }
    let res = await unifiedSm.close(pid, opts).catch(() => null);
    if (hasLegacyHeadedSession(pid)) {
      if (isAgentCaller) {
        const runningProfile = profileService?.setProfileStatus?.(pid, "running", { headless: false });
        return {
          ok: true,
          skipped: "user_interactive_session",
          status: "running",
          profile: runningProfile,
        };
      }
      res = await legacySm.close(pid, opts);
    } else if (legacySm.isRunning(pid) && !checkUserInteractiveFresh()) {
      await legacySm.close(pid, { ...opts, agentOnly: true, force: true }).catch(() => null);
    }
    if (res?.status === "closed" && !sessionManager.isUserInteractiveSession(pid)) {
      if (deferredMap.has(pid)) {
        const defEntry = deferredMap.get(pid);
        deferredMap.delete(pid);
        const readyItem = {
          ...defEntry,
          windowClosedAt: Date.now(),
          readyForAgentRetry: true,
        };
        persistDeferredFile(readyItem);
        scheduleDeferredAgentAutoDrain(readyItem);
      }
      if (code) {
        drainReadyDeferredQueue({ sessionManager, profileService, targetCodes: [code] });
      }
      void triggerDeferredExpiredOrderDrain;
      void triggerDeferredAntigravityDrain;
    }
    return res;
  };

  sessionManager.closeProfile = async function hotPatchedCloseProfile(profileId, opts = {}) {
    const pid = String(profileId || "");
    const now = Date.now();
    const rec = activityMap.get(pid);
    if (!opts?.force && rec && now - Math.max(rec.lastActivityAt || 0, rec.launchedAt || 0) < 90_000) {
      return { ok: false, skipped: "active-within-90s-ttl" };
    }
    try {
      const prof = profileService?.getProfile?.(pid);
      const code = extractProfileCode(prof?.name || "", pid);
      const isUserHeaded = Boolean(sessionManager?.isUserInteractiveSession?.(pid));
      if (isUserHeaded && !opts?.explicitUserClose) {
        return { ok: false, skipped: "protected-user-headed-profile" };
      }
      if (!opts?.force && code && isCodeLockedByActiveAgent(code)) {
        return { ok: false, skipped: "locked-by-active-agent" };
      }
    } catch {
      /* ignore */
    }
    return sessionManager.close(profileId, { ignoreIfUserInteractive: true, ...opts });
  };

  try {
    unifiedSm.setOnSessionChange((_id, prof, ev) => {
      try {
        const { BrowserWindow } = require("electron");
        const pid = String(prof?.id || _id || "");
        const wasHeadless = Boolean(
          prof?.headless || (pid && recentHeadlessMap.has(pid) && Date.now() - recentHeadlessMap.get(pid) < 1800_000),
        );
        const enrichedProf = prof && wasHeadless ? { ...prof, headless: true } : prof;
        for (const win of BrowserWindow.getAllWindows()) {
          if (!win.isDestroyed() && win.isVisible() && !win.isMinimized()) {
            win.webContents.send("profile:session", { profile: enrichedProf, event: ev });
          }
        }
        try {
          const { emitStealthLiveSyncEvent } = require("../lib/multiplatform-sync/service-cookie-matchers.cjs");
          emitStealthLiveSyncEvent({
            topic: "runtime",
            event: ev,
            profileId: pid,
            headless: Boolean(enrichedProf?.headless),
          });
        } catch {
          /* ignore SSE emit error */
        }
      } catch {
        /* ignore */
      }
    });
  } catch {
    /* ignore */
  }

  if (typeof unifiedSm.reconcileActiveStatuses === "function") {
    const boundReconcile = function hotPatchedReconcileActiveStatuses(opts = {}) {
      let changed = Boolean(unifiedSm.reconcileActiveStatuses(opts));
      try {
        const nowReconcile = Date.now();
        const shouldScanHeadedNative =
          opts?.force === true ||
          nowReconcile - (sessionManager._lastHotPatchedReconcileNativeAt || 0) >= 10_000;
        if (
          shouldScanHeadedNative &&
          process.env.STEALTH_AGENT_WORKER !== "1" &&
          process.env.STEALTH_DEV_ISOLATED !== "1" &&
          !process.env.NODE_TEST_CONTEXT &&
          profileService &&
          typeof profileService.listActiveProfileIds === "function"
        ) {
          sessionManager._lastHotPatchedReconcileNativeAt = nowReconcile;
          const {
            listLiveHeadedProfileDirsNative,
            listLiveTaskbarPwaProfileIdsNative,
          } = require("../lib/profile-browser-orphan.cjs");
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
          const profilesRoot = resolveProfilesRoot(root);
          const nonPwaHeadedIds = new Set();
          for (const item of listLiveHeadedProfileDirsNative(profilesRoot, { excludeTaskbarPwa: true })) {
            if (item?.profileId) nonPwaHeadedIds.add(String(item.profileId));
            const prof = profileService.getProfile(item.profileId);
            if (prof && prof.status !== "running") {
              profileService.setProfileStatus(item.profileId, "running", { headless: false });
              changed = true;
            }
          }
          const pwaOnlyIds = listLiveTaskbarPwaProfileIdsNative(profilesRoot);
          for (const pwaId of pwaOnlyIds) {
            if (nonPwaHeadedIds.has(pwaId)) continue;
            const prof = profileService.getProfile(pwaId);
            if (prof && prof.status === "running" && !prof.headless) {
              const closedProf = profileService.setProfileStatus(pwaId, "closed", {
                reason: "taskbar-pwa-excluded",
                headless: false,
              });
              unifiedSm.emitExternalProfileClosed?.(pwaId, closedProf || prof, "taskbar-pwa-excluded");
              changed = true;
            }
          }
        }
      } catch {
        /* ignore */
      }
      return changed;
    };
    sessionManager._origReconcileActiveStatuses = boundReconcile;
    sessionManager.reconcileActiveStatuses = boundReconcile;
    sessionManager.syncProfileStatuses = boundReconcile;
  }

  sessionManager._idleGuardHotPatchedV16 = true;
  sessionManager._workerMemoryGuardStartedV1 = true;
  if (globalThis.__STEALTH_DEFERRED_DRAIN_TIMER__) {
    try {
      clearInterval(globalThis.__STEALTH_DEFERRED_DRAIN_TIMER__);
    } catch {
      /* ignore */
    }
    globalThis.__STEALTH_DEFERRED_DRAIN_TIMER__ = null;
  }
  const drainTimer = setInterval(() => {
    try {
      drainReadyDeferredQueue({ sessionManager, profileService });
    } catch {
      /* ignore */
    }
  }, 60_000);
  drainTimer.unref?.();
  globalThis.__STEALTH_DEFERRED_DRAIN_TIMER__ = drainTimer;
  try {
    const { startAgentWorkerMemoryGuard } = require("../lib/agent-worker-memory-guard.cjs");
    startAgentWorkerMemoryGuard({
      sessionManager,
      maxIdleMs: 180_000,
      intervalMs: 20_000,
    });
  } catch {
    /* ignore */
  }

  return lockGuards;
}

module.exports = {
  installUnifiedSessionManagerRuntime,
};
