"use strict";
/**
 * Automatic Dead / Stale MV3 Service Worker Detector & In-Place CDP Healer (`P0003`).
 *
 * Detects running non-8xxx/non-9xxx profiles whose `E0001` / `E0002` extension:
 *   - has poisoned `Secure Preferences` (`serviceworkerevents: []` or missing registration)
 *     while no live `chrome-extension://<id>/` service_worker target exists in `/json/list`, OR
 *   - is running an older extension version than the current staged/workspace version.
 *
 * Heals in-place without closing or reopening the user's browser profile by invoking
 * `chrome.developerPrivate.reload(extId)` inside a short-lived background `chrome://extensions`
 * target (falling back to transient popup `chrome.runtime.reload()`), then closing that helper tab.
 */
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { resolveProfilesRoot } = require("./profiles-location.cjs");
const { extractProfileCode } = require("./profile-code.cjs");
const {
  classifyExtensionKey,
  isExcludedFleetSampleCode,
  readJsonSafe,
  invalidateExtensionSwHealthCache,
} = require("./extension-sw-health.cjs");

const HEAL_COOLDOWN_MS = 120_000;
const _recentHealAttempts = new Map();

function fetchJsonLoopback(port, urlPath, timeoutMs = 600) {
  return new Promise((resolve) => {
    const p = Number(port);
    if (!Number.isFinite(p) || p <= 0) return resolve(null);
    try {
      const req = http.request(
        {
          hostname: "127.0.0.1",
          port: p,
          path: urlPath,
          method: "GET",
          timeout: timeoutMs,
        },
        (res) => {
          let raw = "";
          res.on("data", (chunk) => {
            raw += chunk;
          });
          res.on("end", () => {
            if (res.statusCode !== 200) return resolve(null);
            try {
              resolve(JSON.parse(raw));
            } catch {
              resolve(null);
            }
          });
        },
      );
      req.on("timeout", () => {
        req.destroy();
        resolve(null);
      });
      req.on("error", () => resolve(null));
      req.end();
    } catch {
      resolve(null);
    }
  });
}

function isProtectedBuyerOrSmokeProfile(code) {
  const digits = String(code || "").trim().replace(/^#/, "");
  if (!digits) return false;
  return isExcludedFleetSampleCode(digits);
}

/**
 * Fast pre-check against `Default/Secure Preferences` so post-launch auto-heal
 * only triggers CDP inspection on profiles that previously recorded a missing,
 * poisoned, disabled, or outdated E0001/E0002 Service Worker.
 */
function hasMissingOrStaleSwInPrefs(userDataDir, expectedVersions = {}) {
  if (!userDataDir) return false;
  const secPrefs = readJsonSafe(path.join(userDataDir, "Default", "Secure Preferences"));
  const settings = secPrefs?.extensions?.settings;
  if (!settings || typeof settings !== "object") return false;
  const orphanedSwDb =
    fs.existsSync(path.join(userDataDir, "Default", "Service Worker", "Database")) &&
    !fs.existsSync(path.join(userDataDir, "Default", "Service Worker", "ScriptCache"));
  for (const [rawId, meta] of Object.entries(settings)) {
    if (!meta || typeof meta !== "object") continue;
    const extId = String(rawId || "").toLowerCase();
    const kind = classifyExtensionKey(extId, meta);
    if (!kind) continue;
    const swInfo = meta.service_worker_registration_info || null;
    const swEvents = Array.isArray(meta.serviceworkerevents) ? meta.serviceworkerevents : null;
    const hasPoisonedSw =
      orphanedSwDb ||
      Number(meta.state ?? 1) !== 1 ||
      (Array.isArray(meta.disable_reasons) && meta.disable_reasons.length > 0) ||
      (Array.isArray(swEvents) && swEvents.length === 0) ||
      !swInfo;
    if (hasPoisonedSw) return true;
    const expectedVer = String(expectedVersions?.[kind] || "").trim();
    if (expectedVer) {
      const manifestVer = String(meta.manifest?.version || "").trim();
      const swVer = String(swInfo?.version || "").trim();
      if ((manifestVer && manifestVer !== expectedVer) || (swVer && swVer !== expectedVer)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Pure inspection of a profile's live CDP `/json/list` targets + `Secure Preferences`
 * extension state against expected E0001 / E0002 versions.
 */
function detectDeadSwInCdpTargets(
  targets = [],
  secureSettings = {},
  expectedVersions = {},
) {
  const list = Array.isArray(targets) ? targets : [];
  const settings = secureSettings && typeof secureSettings === "object" ? secureSettings : {};
  const liveSwIds = new Set();
  for (const t of list) {
    if (String(t?.type || "").toLowerCase() !== "service_worker") continue;
    const m = String(t?.url || "").match(/^chrome-extension:\/\/([a-p]{32})\//i);
    if (m?.[1]) liveSwIds.add(m[1].toLowerCase());
  }

  const issues = [];
  for (const [rawId, meta] of Object.entries(settings)) {
    if (!meta || typeof meta !== "object") continue;
    if (Number(meta.state ?? 1) !== 1) continue;
    const extId = String(rawId || "").toLowerCase();
    const kind = classifyExtensionKey(extId, meta);
    if (!kind) continue;

    const expectedVer = String(expectedVersions?.[kind] || "").trim();
    const swInfo = meta.service_worker_registration_info || null;
    const swEvents = Array.isArray(meta.serviceworkerevents) ? meta.serviceworkerevents : null;
    const manifestVer = String(meta.manifest?.version || "").trim();
    const swVer = String(swInfo?.version || "").trim();
    const hasLiveSw = liveSwIds.has(extId);

    const poisoned =
      !hasLiveSw &&
      ((Array.isArray(swEvents) && swEvents.length === 0) ||
        !swInfo ||
        (Array.isArray(meta.disable_reasons) && meta.disable_reasons.length > 0));
    const versionStale = Boolean(
      expectedVer &&
        ((manifestVer && manifestVer !== expectedVer) || (swVer && swVer !== expectedVer)),
    );

    if (poisoned || versionStale) {
      issues.push({
        extId,
        kind,
        reason: poisoned ? "missing_or_poisoned_sw" : "version_mismatch",
        hasLiveSw,
        manifestVer: manifestVer || null,
        swVer: swVer || null,
        expectedVer: expectedVer || null,
      });
    }
  }
  return issues;
}

async function openCdpClient(wsUrl, timeoutMs = 4000) {
  const WsCtor = globalThis.WebSocket;
  if (typeof WsCtor !== "function") {
    throw new Error("Global WebSocket unavailable for CDP SW heal");
  }
  const ws = new WsCtor(wsUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("CDP WebSocket connect timeout")), timeoutMs);
    const cleanup = () => clearTimeout(timer);
    ws.addEventListener("open", () => {
      cleanup();
      resolve();
    }, { once: true });
    ws.addEventListener("error", () => {
      cleanup();
      reject(new Error("CDP WebSocket connect error"));
    }, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  ws.addEventListener("message", (evt) => {
    try {
      const msg = JSON.parse(String(evt.data || "{}"));
      if (msg.id && pending.has(msg.id)) {
        const entry = pending.get(msg.id);
        pending.delete(msg.id);
        clearTimeout(entry.timer);
        if (msg.error) entry.reject(new Error(msg.error.message || "CDP error"));
        else entry.resolve(msg.result || {});
      }
    } catch {
      /* ignore malformed CDP frame */
    }
  });

  const send = (method, params = {}, sessionId = undefined, cmdTimeoutMs = timeoutMs) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, cmdTimeoutMs);
      pending.set(id, { resolve, reject, timer });
      const payload = sessionId ? { id, method, params, sessionId } : { id, method, params };
      ws.send(JSON.stringify(payload));
    });

  const close = () => {
    for (const [id, entry] of pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(new Error("CDP connection closed"));
      pending.delete(id);
    }
    try {
      ws.close();
    } catch {
      /* ignore */
    }
  };

  return { send, close };
}

async function healProfileServiceWorkersViaCdp({
  debugPort,
  extIds = [],
  timeoutMs = 5000,
} = {}) {
  const uniqueIds = [...new Set((extIds || []).map((id) => String(id || "").trim().toLowerCase()).filter(Boolean))];
  if (!uniqueIds.length) return { ok: false, error: "no_extension_ids" };

  const versionInfo = await fetchJsonLoopback(debugPort, "/json/version", 800);
  const wsUrl = String(versionInfo?.webSocketDebuggerUrl || "").trim();
  if (!wsUrl) return { ok: false, error: "cdp_ws_unavailable" };

  let cdp = null;
  let helperTargetId = "";
  const reloadedIds = [];
  let methodUsed = "";

  try {
    cdp = await openCdpClient(wsUrl, timeoutMs);
    const created = await cdp.send("Target.createTarget", {
      url: "chrome://extensions/",
      background: true,
    });
    helperTargetId = String(created?.targetId || "").trim();
    if (!helperTargetId) {
      return { ok: false, error: "target_create_failed" };
    }
    const attached = await cdp.send("Target.attachToTarget", {
      targetId: helperTargetId,
      flatten: true,
    });
    const sessionId = String(attached?.sessionId || "").trim();
    if (!sessionId) {
      return { ok: false, error: "target_attach_failed" };
    }

    await new Promise((r) => setTimeout(r, 260));
    const evalRes = await cdp.send(
      "Runtime.evaluate",
      {
        awaitPromise: true,
        returnByValue: true,
        expression: `(async () => {
          const ids = ${JSON.stringify(uniqueIds)};
          const out = { reloaded: [], errors: [], method: "" };
          if (typeof chrome !== "undefined" && chrome.developerPrivate && typeof chrome.developerPrivate.reload === "function") {
            out.method = "developerPrivate.reload";
            for (const id of ids) {
              try {
                await new Promise((resolve) => {
                  try {
                    chrome.developerPrivate.reload(id, { failQuietly: true }, () => resolve());
                  } catch {
                    resolve();
                  }
                });
                out.reloaded.push(id);
              } catch (err) {
                out.errors.push(String(err));
              }
            }
            return out;
          }
          if (typeof chrome !== "undefined" && chrome.management && typeof chrome.management.setEnabled === "function") {
            out.method = "management.toggle";
            for (const id of ids) {
              try {
                await chrome.management.setEnabled(id, false);
                await new Promise((r) => setTimeout(r, 80));
                await chrome.management.setEnabled(id, true);
                out.reloaded.push(id);
              } catch (err) {
                out.errors.push(String(err));
              }
            }
            return out;
          }
          out.method = "unavailable";
          return out;
        })()`,
      },
      sessionId,
      timeoutMs,
    );
    const val = evalRes?.result?.value || {};
    methodUsed = String(val.method || "");
    if (Array.isArray(val.reloaded)) {
      reloadedIds.push(...val.reloaded);
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  } finally {
    if (cdp && helperTargetId) {
      await cdp.send("Target.closeTarget", { targetId: helperTargetId }).catch(() => {});
    }
    if (cdp) cdp.close();
  }

  // Verify whether Service Worker targets appear in `/json/list`
  let liveSwIdsAfter = [];
  for (let i = 0; i < 4; i++) {
    await new Promise((r) => setTimeout(r, 280));
    const afterTargets = await fetchJsonLoopback(debugPort, "/json/list", 600);
    if (Array.isArray(afterTargets)) {
      liveSwIdsAfter = afterTargets
        .filter((t) => String(t?.type || "").toLowerCase() === "service_worker")
        .map((t) => {
          const m = String(t?.url || "").match(/^chrome-extension:\/\/([a-p]{32})\//i);
          return m?.[1] ? m[1].toLowerCase() : "";
        })
        .filter(Boolean);
      if (reloadedIds.every((id) => liveSwIdsAfter.includes(id))) {
        break;
      }
    }
  }

  invalidateExtensionSwHealthCache();
  return {
    ok: reloadedIds.length > 0,
    method: methodUsed,
    reloadedIds,
    liveSwIdsAfter,
  };
}

function collectRunningSessionsSafe(sessionManager) {
  try {
    if (typeof sessionManager?.listRunning === "function") {
      return sessionManager.listRunning() || [];
    }
  } catch {
    /* ignore */
  }
  return [];
}

/**
 * Inspect running non-8xxx/non-9xxx profiles and automatically heal dead or stale
 * MV3 Service Workers via CDP. Respects per-profile cooldown so repeated polling stays cheap.
 */
async function healRunningProfilesDeadServiceWorkers({
  userDataRoot,
  sessionManager = null,
  expectedVersions = {},
  targetProfileCodes = [],
  force = false,
  cdpHealFn = healProfileServiceWorkersViaCdp,
} = {}) {
  const root =
    typeof userDataRoot === "function"
      ? String(userDataRoot() || "").trim()
      : String(userDataRoot || "").trim();
  const profilesDir = root ? resolveProfilesRoot(root) : "";
  const filterCodes = new Set(
    (Array.isArray(targetProfileCodes) ? targetProfileCodes : [])
      .map((c) => extractProfileCode(String(c || "")))
      .filter(Boolean),
  );

  const running = collectRunningSessionsSafe(sessionManager);
  const inspected = [];
  const healed = [];
  const skipped = [];

  for (const session of running) {
    const profileId = String(session?.id || session?.profileId || "").trim();
    const profileCode = extractProfileCode(session?.name, profileId);
    const debugPort = Number(session?.debugPort || 0);
    if (!profileId || !Number.isFinite(debugPort) || debugPort <= 0) continue;

    if (isProtectedBuyerOrSmokeProfile(profileCode)) {
      skipped.push({ profileCode, reason: "protected_8xxx_or_9xxx" });
      continue;
    }
    if (session.headless === true || session.shadowLane === true) {
      skipped.push({ profileCode, reason: "headless_or_shadow" });
      continue;
    }
    if (filterCodes.size > 0 && !filterCodes.has(profileCode)) continue;

    const lastTry = _recentHealAttempts.get(profileId) || 0;
    if (!force && Date.now() - lastTry < HEAL_COOLDOWN_MS) {
      skipped.push({ profileCode, reason: "cooldown" });
      continue;
    }

    const targets = await fetchJsonLoopback(debugPort, "/json/list", 600);
    if (!Array.isArray(targets)) continue;

    const userDir = session.userDataDir || (profilesDir ? path.join(profilesDir, profileId) : "");
    const secPrefs = userDir ? readJsonSafe(path.join(userDir, "Default", "Secure Preferences")) : null;
    const secSettings = secPrefs?.extensions?.settings || {};

    const issues = detectDeadSwInCdpTargets(targets, secSettings, expectedVersions);
    inspected.push({ profileCode, debugPort, issueCount: issues.length, issues });
    if (!issues.length) continue;

    _recentHealAttempts.set(profileId, Date.now());
    const res = await cdpHealFn({
      debugPort,
      extIds: issues.map((i) => i.extId),
    });
    healed.push({
      profileCode,
      profileId,
      debugPort,
      issues,
      ...res,
    });
  }

  return {
    ok: true,
    inspectedCount: inspected.length,
    healedCount: healed.filter((h) => h.ok).length,
    inspected,
    healed,
    skipped,
  };
}

/**
 * Bulk-repair poisoned MV3 Service Worker preferences (`serviceworkerevents: []`,
 * `disable_reasons`, stale `state`, or outdated `service_worker_registration_info`)
 * across CLOSED non-8xxx/non-9xxx profiles on disk.
 * Never touches running/locked profiles or Buyer 8xxx / Agent 9xxx profiles.
 */
function repairClosedProfilesSwPrefs({
  userDataRoot,
  profileService = null,
  expectedVersions = {},
  offset = 0,
  limit = 400,
} = {}) {
  const root =
    typeof userDataRoot === "function"
      ? String(userDataRoot() || "").trim()
      : String(userDataRoot || "").trim();
  const profilesDir = root ? resolveProfilesRoot(root) : "";
  if (!profilesDir || !fs.existsSync(profilesDir)) {
    return {
      ok: true,
      totalEntries: 0,
      offset: 0,
      nextOffset: 0,
      done: true,
      scanned: 0,
      repaired: 0,
      repairedCodes: [],
      skippedLocked: 0,
      skippedProtected: 0,
    };
  }

  const { healSecurePreferencesExtensionState } = require("./profile-chrome-preferences.cjs");
  const isLocked = (dir) => {
    if (fs.existsSync(path.join(dir, "SingletonLock"))) return true;
    const winLock = path.join(dir, "lockfile");
    if (!fs.existsSync(winLock)) return false;
    try {
      const fd = fs.openSync(winLock, "r+");
      fs.closeSync(fd);
      return false;
    } catch {
      return true;
    }
  };

  let entries = [];
  if (typeof profileService?.listProfiles === "function") {
    try {
      const rows = profileService.listProfiles() || [];
      entries = rows.map((r) => ({
        id: String(r.id || ""),
        code: extractProfileCode(r.name, r.id),
        status: String(r.status || ""),
      }));
    } catch {
      entries = [];
    }
  }
  if (!entries.length) {
    entries = fs
      .readdirSync(profilesDir, { withFileTypes: true })
      .filter((d) => d.isDirectory() && d.name !== "p0003-agent-shadow")
      .map((d) => ({
        id: d.name,
        code: /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(d.name) ? "" : extractProfileCode(d.name),
        status: "closed",
      }));
  }

  const startOffset = Math.max(0, Number(offset) || 0);
  const totalEntries = entries.length;
  let scanned = 0;
  let repaired = 0;
  let skippedLocked = 0;
  let skippedProtected = 0;
  let cursor = startOffset;
  const repairedCodes = [];

  for (let i = startOffset; i < entries.length; i += 1) {
    if (scanned >= limit) break;
    cursor = i + 1;
    const item = entries[i];
    if (!item.id) continue;
    if (isProtectedBuyerOrSmokeProfile(item.code)) {
      skippedProtected += 1;
      continue;
    }
    if (item.status === "running" || item.status === "opening") {
      skippedLocked += 1;
      continue;
    }
    const dir = path.join(profilesDir, item.id);
    const secPath = path.join(dir, "Default", "Secure Preferences");
    if (!fs.existsSync(secPath)) continue;
    if (isLocked(dir)) {
      skippedLocked += 1;
      continue;
    }
    scanned += 1;
    if (!hasMissingOrStaleSwInPrefs(dir, expectedVersions)) continue;
    const secPrefs = readJsonSafe(secPath);
    const settings = secPrefs?.extensions?.settings || {};
    let profileFixed = false;
    for (const [extId, meta] of Object.entries(settings)) {
      const kind = classifyExtensionKey(extId, meta);
      if (!kind) continue;
      if (
        healSecurePreferencesExtensionState(dir, extId, "", {
          expectedVersion: String(expectedVersions?.[kind] || "").trim(),
        })
      ) {
        profileFixed = true;
      }
    }
    if (profileFixed) {
      repaired += 1;
      if (repairedCodes.length < 30) repairedCodes.push(item.code ? `#${item.code}` : item.id.slice(0, 8));
    }
  }

  if (repaired > 0) {
    invalidateExtensionSwHealthCache();
  }
  return {
    ok: true,
    totalEntries,
    offset: startOffset,
    nextOffset: cursor,
    done: cursor >= totalEntries,
    scanned,
    repaired,
    repairedCodes,
    skippedLocked,
    skippedProtected,
  };
}

module.exports = {
  detectDeadSwInCdpTargets,
  hasMissingOrStaleSwInPrefs,
  healProfileServiceWorkersViaCdp,
  healRunningProfilesDeadServiceWorkers,
  isProtectedBuyerOrSmokeProfile,
  repairClosedProfilesSwPrefs,
};
