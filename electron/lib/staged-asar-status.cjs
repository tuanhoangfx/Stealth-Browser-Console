"use strict";

/**
 * P0003-specific runtime wrapper over `@dev/hub-desktop-host-kit` staged ASAR status & swap helpers.
 * Merges active `:6003` + `:6004` headed/headless session awareness so customer/user sessions
 * (`activeHeadedCount > 0`) strictly block unattended restarts.
 */
const os = require("node:os");
const path = require("node:path");

const {
  readDesktopAsarPackageVersion,
  readDesktopExeProductVersion,
  getDesktopStagedAsarStatus,
  scheduleDesktopStagedAsarSwapAndRelaunch,
} = require("./desktop-host-kit.cjs");

const DEFAULT_EARLY_PENDING_MS = 2 * 60 * 60 * 1000;
const DEFAULT_EARLY_IDLE_PENDING_MS = 30 * 60 * 1000;
const DEFAULT_MAX_PENDING_MS = 24 * 60 * 60 * 1000;
const MIN_VALID_STAGED_ASAR_BYTES = 10_000_000;

function resolveP0003FallbackResourcesDir(resourcesDir) {
  if (resourcesDir) return String(resourcesDir);
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  return path.join(localAppData, "Programs", "stealth-browser-console", "resources");
}

function partitionRunningSessions(sessionManager, extraSessions = []) {
  const local = typeof sessionManager?.listRunning === "function" ? sessionManager.listRunning() || [] : [];
  const seen = new Set();
  const headed = [];
  const headless = [];
  for (const row of [...local, ...(Array.isArray(extraSessions) ? extraSessions : [])]) {
    if (!row || typeof row !== "object") continue;
    const id = String(row.id || row.profileId || "").trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    if (row.headless === true || row.shadowLane === true) {
      headless.push({
        id,
        name: String(row.name || id).trim(),
      });
    } else {
      headed.push({
        id,
        name: String(row.name || id).trim(),
      });
    }
  }
  return {
    activeHeadedCount: headed.length,
    activeHeadlessCount: headless.length,
    activeHeadedProfiles: headed.slice(0, 20),
  };
}

function getStagedAsarPromotionStatus({
  resourcesDir,
  exePath,
  installedExeVersionOverride,
  sessionManager,
  extraSessions = [],
  nowMs = Date.now(),
  earlyPendingMs = DEFAULT_EARLY_PENDING_MS,
  earlyIdlePendingMs = DEFAULT_EARLY_IDLE_PENDING_MS,
  maxPendingMs = DEFAULT_MAX_PENDING_MS,
  minStagedBytes = MIN_VALID_STAGED_ASAR_BYTES,
  isWorker = process.env.STEALTH_AGENT_WORKER === "1",
  includeSameVersionHashDiff = false,
} = {}) {
  const sessions = partitionRunningSessions(sessionManager, extraSessions);
  const idleHeadedProfiles = sessions.activeHeadedCount === 0;
  const idleAllProfiles = sessions.activeHeadedCount === 0 && sessions.activeHeadlessCount === 0;

  const base = getDesktopStagedAsarStatus({
    resourcesDir: resourcesDir || (typeof process.resourcesPath === "string" ? undefined : resolveP0003FallbackResourcesDir()),
    exePath,
    installedExeVersionOverride,
    fallbackInstalledDirName: "stealth-browser-console",
    nowMs,
    earlyPendingMs,
    earlyIdlePendingMs,
    maxPendingMs,
    minStagedBytes,
    activeWorkCount: sessions.activeHeadedCount,
    isWorker,
    includeSameVersionHashDiff,
  });

  return {
    ...base,
    activeHeadedCount: sessions.activeHeadedCount,
    activeHeadlessCount: sessions.activeHeadlessCount,
    activeHeadedProfiles: sessions.activeHeadedProfiles,
    idleHeadedProfiles,
    idleAllProfiles,
  };
}

function scheduleStagedAsarSwapAndRelaunch(opts = {}) {
  return scheduleDesktopStagedAsarSwapAndRelaunch({
    ...opts,
    fallbackInstalledDirName: "stealth-browser-console",
    exePath:
      opts.exePath ||
      (typeof process.execPath === "string" && /Stealth Browser Console\.exe$/i.test(process.execPath)
        ? process.execPath
        : path.join(path.dirname(resolveP0003FallbackResourcesDir(opts.resourcesDir)), "Stealth Browser Console.exe")),
  });
}

module.exports = {
  DEFAULT_EARLY_PENDING_MS,
  DEFAULT_EARLY_IDLE_PENDING_MS,
  DEFAULT_MAX_PENDING_MS,
  MIN_VALID_STAGED_ASAR_BYTES,
  readAsarPackageVersionFast: readDesktopAsarPackageVersion,
  readExeProductVersionFast: readDesktopExeProductVersion,
  getStagedAsarPromotionStatus,
  scheduleStagedAsarSwapAndRelaunch,
};
