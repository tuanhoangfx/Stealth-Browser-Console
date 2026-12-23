"use strict";
/**
 * Worker-thread runner for non-blocking periodic cookie backup & auto-heal sweeps
 * across all closed Stealth profile directories on disk (`D:\StealthBrowser\profiles`).
 */
const { workerData, parentPort } = require("node:worker_threads");
const { sweepAllClosedProfilesCookieBackup } = require("./profile-cookie-guard.cjs");

try {
  const codeMap = new Map(Array.isArray(workerData?.codeEntries) ? workerData.codeEntries : []);
  const res = sweepAllClosedProfilesCookieBackup({
    profilesRoot: workerData?.profilesRoot || "",
    profileService: {
      getAllProfiles: () =>
        Array.from(codeMap.entries()).map(([id, name]) => ({ id, name })),
    },
    includeNativeSlot: workerData?.includeNativeSlot !== false,
    maxHealOrSnap: Number(workerData?.maxHealOrSnap || 0) || 0,
  });
  parentPort?.postMessage(res);
} catch (err) {
  parentPort?.postMessage({
    ok: false,
    error: err instanceof Error ? err.message : String(err),
  });
}
