"use strict";
/**
 * Agent Worker Memory Guard (`:6004`) & Staged ASAR Auto-Swap (`ok 2` + `ok 3`)
 *
 * 1. Reaps headless Chrome sessions on `:6004` that have had no CDP/API activity
 *    for more than `MAX_IDLE_MS` (default 90 seconds).
 * 2. Enforces a hard RAM ceiling (`MAX_HEADLESS_RAM_MB`, default 1536 MB = 1.5 GB)
 *    across all headless Chrome processes managed by `:6004`, evicting the oldest
 *    session(s) first when exceeded.
 * 3. Automatically swaps `resources/app.asar.staged` -> `resources/app.asar` when
 *    unlocked (e.g., on `will-quit` or when the desktop app closes).
 */
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

function resolveDefaultWorkerMaxRamMb() {
  const explicit = Number(process.env.STEALTH_WORKER_MAX_RAM_MB || 0);
  const totalSysMemMb = Math.round(os.totalmem() / (1024 * 1024));
  const scaled = totalSysMemMb >= 98304 ? 32768 : totalSysMemMb >= 49152 ? 16384 : 4096;
  if (explicit > 0) {
    // Auto-lift legacy 12288 boot ceiling on >=96 GB workstations unless user explicitly set a custom non-legacy ceiling.
    if (explicit === 12288 && scaled > 12288) return scaled;
    return explicit;
  }
  return scaled;
}

const DEFAULT_MAX_RAM_MB = resolveDefaultWorkerMaxRamMb();
const DEFAULT_MAX_IDLE_MS = Number(process.env.STEALTH_WORKER_MAX_IDLE_MS || 180_000);
const DEFAULT_SWEEP_INTERVAL_MS = Number(process.env.STEALTH_WORKER_GUARD_INTERVAL_MS || 45_000);

const sessionActivityMap =
  globalThis.__stealthWorkerSessionActivityMap instanceof Map
    ? globalThis.__stealthWorkerSessionActivityMap
    : (globalThis.__stealthWorkerSessionActivityMap = new Map());
const activeOpenUrlProfiles =
  globalThis.__stealthActiveOpenUrlProfiles instanceof Set
    ? globalThis.__stealthActiveOpenUrlProfiles
    : (globalThis.__stealthActiveOpenUrlProfiles = new Set());
let guardState = {
  enabled: false,
  maxRamMb: DEFAULT_MAX_RAM_MB,
  maxIdleMs: DEFAULT_MAX_IDLE_MS,
  intervalMs: DEFAULT_SWEEP_INTERVAL_MS,
  lastSweepAt: null,
  lastTotalHeadlessRamMb: 0,
  lastRunningHeadlessCount: 0,
  totalIdleEvicted: 0,
  totalRamEvicted: 0,
  lastEvictedProfiles: [],
  asarStagedReady: false,
  asarLastSwappedAt: null,
};

function touchWorkerSessionActivity(profileId) {
  const id = String(profileId || "").trim();
  if (!id) return;
  sessionActivityMap.set(id, Date.now());
}

function setOpenUrlProfileActive(profileId, active = true) {
  const id = String(profileId || "").trim();
  if (!id) return;
  if (active) {
    activeOpenUrlProfiles.add(id);
    sessionActivityMap.set(id, Date.now());
  } else {
    activeOpenUrlProfiles.delete(id);
  }
}

function getWorkerSessionLastActivity(profileId, fallbackStartedAt) {
  const id = String(profileId || "").trim();
  const touched = sessionActivityMap.get(id);
  if (Number.isFinite(touched) && touched > 0) return touched;
  const parsed = fallbackStartedAt ? Date.parse(fallbackStartedAt) : NaN;
  return Number.isFinite(parsed) ? parsed : Date.now();
}

/**
 * Queries real Windows WorkingSet RAM (MB) of headless Chrome process trees per session without spawning PowerShell.
 * Uses native Toolhelp32Snapshot + K32GetProcessMemoryInfo (<5ms) via `profile-browser-orphan.cjs`,
 * resolving each session's root PID via `s.pid`, `<userDataDir>/stealth-pid.json`, or command-line debugPort/userDataDir,
 * annotating `s.rootPid`, `s.procCount`, and `s.ramMb` in place, and falling back to `175 MB * count` only for synthetic unit-test mocks.
 */
function measureHeadlessChromeRamMb(runningHeadlessSessions = []) {
  if (!Array.isArray(runningHeadlessSessions) || runningHeadlessSessions.length === 0) {
    return 0;
  }
  if (runningHeadlessSessions.every((s) => s && Number.isFinite(s.ramMb))) {
    return runningHeadlessSessions.reduce((acc, s) => acc + Math.max(0, Number(s.ramMb) || 0), 0);
  }
  try {
    const {
      measureHeadlessChromeSessionTreesMbNative,
      measureHeadlessChromeWorkingSetMbNative,
    } = require("./profile-browser-orphan.cjs");
    if (typeof measureHeadlessChromeSessionTreesMbNative === "function") {
      const treeRes = measureHeadlessChromeSessionTreesMbNative(runningHeadlessSessions);
      if (treeRes && typeof treeRes.totalMb === "number" && Number.isFinite(treeRes.totalMb)) {
        for (let idx = 0; idx < runningHeadlessSessions.length; idx += 1) {
          const s = runningHeadlessSessions[idx];
          if (!s || typeof s !== "object") continue;
          const key = String(s.profileId || s.id || s.name || `idx:${idx}`);
          const st = treeRes.bySessionKey?.get(key);
          if (st) {
            if (st.rootPid) s.rootPid = st.rootPid;
            s.procCount = st.procCount;
            s.ramMb = st.ramMb;
          }
        }
        if (treeRes.resolvedSessionCount > 0) {
          return treeRes.totalMb;
        }
      }
    }
    if (typeof measureHeadlessChromeWorkingSetMbNative === "function") {
      const rootPids = runningHeadlessSessions
        .map((s) => Number(s?.rootPid || s?.pid || s?.browserPid || 0))
        .filter((n) => Number.isInteger(n) && n > 0);
      const measuredMb = measureHeadlessChromeWorkingSetMbNative(rootPids.length > 0 ? rootPids : []);
      if (typeof measuredMb === "number" && Number.isFinite(measuredMb) && measuredMb > 0) {
        return measuredMb;
      }
    }
  } catch {
    /* fallback below on non-Win32 or missing koffi */
  }
  for (const s of runningHeadlessSessions) {
    if (s && typeof s === "object" && !Number.isFinite(s.ramMb)) {
      s.ramMb = 175;
    }
  }
  return runningHeadlessSessions.length * 175;
}

async function fetchPeerSessionsSafe(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/sessions`, {
      signal: AbortSignal.timeout(450),
    });
    if (!res.ok) return { reachable: false, timedOut: res.status >= 500, sessions: [] };
    const payload = await res.json().catch(() => null);
    const list = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.sessions)
        ? payload.sessions
        : [];
    return { reachable: true, timedOut: false, sessions: list };
  } catch (err) {
    const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
    return { reachable: false, timedOut: isTimeout, sessions: [] };
  }
}

async function reapUntrackedHeadlessAcrossPeers(sessionManager) {
  if (process.platform !== "win32" || process.env.STEALTH_WORKER_SKIP_ORPHAN_REAP === "1") {
    return null;
  }
  try {
    const { reapUntrackedHeadlessBrowsersNative } = require("./profile-browser-orphan.cjs");
    if (typeof reapUntrackedHeadlessBrowsersNative !== "function") return null;
    const localSessions = sessionManager?.listRunning?.() || [];
    const [p6003, p6004] = await Promise.all([
      fetchPeerSessionsSafe(6003),
      fetchPeerSessionsSafe(6004),
    ]);
    // If either peer API timed out under load (instead of clean ECONNREFUSED/200), abort root reap to avoid killing an active peer session.
    if (p6003.timedOut || p6004.timedOut) return null;
    const allSessions = [...localSessions, ...p6003.sessions, ...p6004.sessions];
    const trackedDirs = [];
    const trackedIds = [];
    const trackedPorts = [];
    for (const s of allSessions) {
      if (!s || typeof s !== "object") continue;
      if (s.userDataDir) trackedDirs.push(String(s.userDataDir));
      if (s.id || s.profileId) trackedIds.push(String(s.id || s.profileId));
      const port = Number(s.debugPort || s.port || 0);
      if (Number.isInteger(port) && port > 0) trackedPorts.push(port);
    }
    return reapUntrackedHeadlessBrowsersNative({
      trackedDirs,
      trackedIds,
      trackedPorts,
      minAgeMs: 180_000,
    });
  } catch {
    return null;
  }
}

function isStealthDesktopProcessRunningWin32() {
  if (process.platform !== "win32") return false;
  if (process.versions && process.versions.electron && process.env.STEALTH_AGENT_WORKER !== "1") {
    return true;
  }
  return true;
}

function computeFileSha256Sync(filePath) {
  const crypto = require("node:crypto");
  const hash = crypto.createHash("sha256");
  const fd = fs.openSync(filePath, "r");
  try {
    const stat = fs.fstatSync(fd);
    const chunk = Buffer.allocUnsafe(8 * 1024 * 1024);
    let pos = 0;
    while (pos < stat.size) {
      const toRead = Math.min(chunk.length, stat.size - pos);
      const bytesRead = fs.readSync(fd, chunk, 0, toRead, pos);
      if (bytesRead <= 0) break;
      hash.update(chunk.subarray(0, bytesRead));
      pos += bytesRead;
    }
    return { sha256: hash.digest("hex"), size: stat.size };
  } finally {
    fs.closeSync(fd);
  }
}

function verifyStagedAsarIntegrity(stagedAsar) {
  const metaPath = `${stagedAsar}.sha256.json`;
  try {
    if (!fs.existsSync(stagedAsar)) {
      return { ok: false, reason: "no_staged_asar" };
    }
    const stat = fs.statSync(stagedAsar);
    if (stat.size < 10_000_000) {
      return { ok: false, reason: "staged_too_small", size: stat.size };
    }
    // Check ASAR magic header (first uint32 must be 4)
    const fd = fs.openSync(stagedAsar, "r");
    let headerMagic = 0;
    try {
      const prefix = Buffer.alloc(16);
      fs.readSync(fd, prefix, 0, 16, 0);
      headerMagic = prefix.readUInt32LE(0);
    } finally {
      fs.closeSync(fd);
    }
    if (headerMagic !== 4) {
      return { ok: false, reason: "invalid_asar_magic_header", headerMagic };
    }
    if (fs.existsSync(metaPath)) {
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      if (Number(meta.size) > 0 && Number(meta.size) !== stat.size) {
        return {
          ok: false,
          reason: "sha256_meta_size_mismatch",
          expectedSize: meta.size,
          actualSize: stat.size,
        };
      }
      if (meta.sha256) {
        const computed = computeFileSha256Sync(stagedAsar);
        if (computed.sha256 !== String(meta.sha256).toLowerCase()) {
          return {
            ok: false,
            reason: "sha256_digest_mismatch",
            expectedSha256: meta.sha256,
            actualSha256: computed.sha256,
          };
        }
        return { ok: true, verifiedSha256: computed.sha256, size: stat.size, version: meta.version || null };
      }
    }
    return { ok: true, verifiedHeaderOnly: true, size: stat.size };
  } catch (err) {
    return { ok: false, reason: "verify_exception", error: err instanceof Error ? err.message : String(err) };
  }
}

function trySwapStagedAsar({ allowWrite = false } = {}) {
  const localAppData = process.env.LOCALAPPDATA || "C:\\Users\\CzP\\AppData\\Local";
  const resDir = path.join(localAppData, "Programs", "stealth-browser-console", "resources");
  const targetAsar = path.join(resDir, "app.asar");
  const stagedAsar = path.join(resDir, "app.asar.staged");
  const stagedMeta = `${stagedAsar}.sha256.json`;
  try {
    if (!fs.existsSync(stagedAsar)) {
      guardState.asarStagedReady = false;
      return { swapped: false, reason: "no_staged_asar" };
    }
    guardState.asarStagedReady = true;
    // Never overwrite app.asar during periodic background sweeps — Electron memory-maps app.asar,
    // and overwriting it while Stealth Browser Console.exe is running causes an immediate V8/OS crash!
    if (!allowWrite && process.env.STEALTH_FORCE_ASAR_SWAP !== "1") {
      return { swapped: false, reason: "staged_ready_for_next_cold_boot" };
    }
    if (process.platform === "win32" && process.env.STEALTH_FORCE_ASAR_SWAP !== "1") {
      if (isStealthDesktopProcessRunningWin32()) {
        return { swapped: false, reason: "desktop_app_running_staged_for_quit" };
      }
    }
    const integrity = verifyStagedAsarIntegrity(stagedAsar);
    if (!integrity.ok) {
      // Zero-Corruption Rollback: discard corrupted staged file and keep original app.asar untouched
      try {
        fs.unlinkSync(stagedAsar);
      } catch {
        /* ignore */
      }
      try {
        if (fs.existsSync(stagedMeta)) fs.unlinkSync(stagedMeta);
      } catch {
        /* ignore */
      }
      guardState.asarStagedReady = false;
      return { swapped: false, rolledBackCorruptStaged: true, ...integrity };
    }
    const backupAsar = path.join(resDir, "app.asar.prev");
    try {
      if (fs.existsSync(targetAsar)) {
        try {
          fs.chmodSync(targetAsar, 0o666);
        } catch {
          /* ignore */
        }
        fs.copyFileSync(targetAsar, backupAsar);
      }
    } catch {
      /* ignore backup error */
    }
    fs.copyFileSync(stagedAsar, targetAsar);
    try {
      fs.chmodSync(targetAsar, 0o444);
    } catch {
      /* ignore */
    }
    fs.unlinkSync(stagedAsar);
    try {
      if (fs.existsSync(stagedMeta)) fs.unlinkSync(stagedMeta);
    } catch {
      /* ignore */
    }
    guardState.asarStagedReady = false;
    guardState.asarLastSwappedAt = new Date().toISOString();
    return { swapped: true, at: guardState.asarLastSwappedAt, integrity };
  } catch (err) {
    return { swapped: false, error: err instanceof Error ? err.message : String(err) };
  }
}

const NODE_CUI_EXE = "E:\\Dev\\.tools\\node-v22\\node.exe";
const NODEW_LEGACY_EXE = "E:\\Dev\\.tools\\nodew.exe";
const USER_RESERVED_PROFILE_CODES = new Set([
  ...Array.from({ length: 21 }, (_, idx) => String(idx + 1).padStart(4, "0")),
  "0059",
  "0069",
  "0120",
  "4220",
  "8000",
  "8001",
  "8002",
  "8003",
  "8997",
  "8999",
]);

function isCustomer8xxxProfileCode(code) {
  const num = Number(String(code || "").trim());
  return Number.isInteger(num) && num >= 8000 && num <= 8999;
}

function hasLiveHeadedUserWindow(sessionManager, s, id) {
  if (s && s.headless !== true && s.shadowLane !== true) return true;
  if (
    sessionManager &&
    typeof sessionManager.isUserInteractiveSession === "function" &&
    sessionManager.isUserInteractiveSession(id)
  ) {
    return true;
  }
  const udd = String(s?.userDataDir || "").trim();
  if (udd) {
    try {
      const { findLiveHeadedBrowserPidNative } = require("./profile-browser-orphan.cjs");
      if (
        typeof findLiveHeadedBrowserPidNative === "function" &&
        findLiveHeadedBrowserPidNative(udd) > 0
      ) {
        return true;
      }
    } catch {
      /* ignore */
    }
  }
  return false;
}

function isProtectedUserOrHeadedSession(sessionManager, s, id, code) {
  if (isCustomer8xxxProfileCode(code)) return true;
  if (!USER_RESERVED_PROFILE_CODES.has(code)) return false;
  return hasLiveHeadedUserWindow(sessionManager, s, id);
}

function readProtectedCrossProcessAgentCodes(now = Date.now(), opts = {}) {
  const lockedCodes = new Set();
  if (opts && opts.skipDiskState === true && !Array.isArray(opts.crossProcessLockDirs)) {
    return lockedCodes;
  }
  const candidateDirs = Array.isArray(opts?.crossProcessLockDirs)
    ? opts.crossProcessLockDirs
    : ["E:\\Dev\\Tool\\P0002-Social-Hub\\data"];
  for (const dataDir of candidateDirs) {
    for (const fileName of ["active-agent-locks.json", "priority-agent-locks.json"]) {
      try {
        const fp = path.join(dataDir, fileName);
        if (!fs.existsSync(fp)) continue;
        const parsed = JSON.parse(fs.readFileSync(fp, "utf8")) || {};
        const locks = parsed && typeof parsed.locks === "object" && parsed.locks ? parsed.locks : {};
        let dirty = false;
        for (const [code, val] of Object.entries(locks)) {
          const exp = typeof val === "object" && val ? Number(val.expiresAt || 0) : Number(val || 0);
          const ownerPid = typeof val === "object" && val ? Number(val.ownerPid || val.pid || 0) : 0;
          const pidAlive = ownerPid > 0 ? isPidAliveWin(ownerPid) : true;
          if (exp > now && pidAlive) {
            lockedCodes.add(String(code).trim().padStart(4, "0"));
            if (typeof val === "object" && val && val.stealthId) {
              lockedCodes.add(String(val.stealthId).trim());
            }
          } else if (exp <= now || !pidAlive) {
            delete locks[code];
            dirty = true;
          }
        }
        if (dirty) {
          try {
            fs.writeFileSync(fp, JSON.stringify({ ...parsed, locks }, null, 2), "utf8");
          } catch {
            /* ignore */
          }
        }
      } catch {
        /* ignore lock read errors */
      }
    }
  }
  return lockedCodes;
}

function extractSessionProfileCode(s) {
  const rawName = String(s?.name || s?.profileCode || s?.id || s?.profileId || "").trim();
  const m = rawName.match(/^(?:#)?(\d{1,5})\b/);
  return m ? m[1].padStart(4, "0") : "";
}

function isPersonalMirror100xxCode(code) {
  return /^100(?:0[1-9]|1\d|20)$/.test(String(code || "").trim());
}

function isPidAliveWin(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === "EPERM");
  }
}

function ensureP0002BulkWorkersRunning() {
  if (
    process.env.STEALTH_PAUSE_BULK_WORKERS === "1" ||
    process.env.STEALTH_AGENT_WORKER === "1"
  ) {
    return [];
  }
  const restarted = [];
  const p0002Root = "E:\\Dev\\Tool\\P0002-Social-Hub";
  const workerExe = fs.existsSync(NODE_CUI_EXE) ? NODE_CUI_EXE : NODEW_LEGACY_EXE;
  if (!fs.existsSync(p0002Root) || !fs.existsSync(workerExe)) return restarted;
  try {
    const opCtrlPath = "E:\\Dev\\Tool\\.ship\\daemon-operator-control.json";
    if (fs.existsSync(opCtrlPath)) {
      const opCtrl = JSON.parse(fs.readFileSync(opCtrlPath, "utf8")) || {};
      if (opCtrl.pauseAllBulkWorkers === true) return restarted;
      const jobs = opCtrl.jobs || {};
      if (
        jobs["gmail-daemon"]?.paused &&
        jobs["outlook-daemon"]?.paused &&
        jobs["services-daemon"]?.paused
      ) {
        return restarted;
      }
    }
    const supPath = "E:\\Dev\\Tool\\P0004-Tool-Hub\\data\\farm-supervisor.json";
    if (fs.existsSync(supPath)) {
      const sup = JSON.parse(fs.readFileSync(supPath, "utf8")) || {};
      if (sup.enabled === false) return restarted;
      const jobCfg = Array.isArray(sup.jobs)
        ? sup.jobs.find((j) => j && j.id === "continuous-check-mail-worker")
        : null;
      if (jobCfg && jobCfg.autoResume === false) return restarted;
    }
  } catch {
    /* ignore */
  }
  const daemons = [
    {
      name: "continuous-check-mail-worker",
      stateFile: path.join(p0002Root, ".continuous-check-mail-worker.state.json"),
      scriptPath: path.join(p0002Root, "scripts", "continuous-check-mail-worker.mjs"),
    },
  ];
  for (const d of daemons) {
    try {
      if (!fs.existsSync(d.scriptPath)) continue;
      let alive = false;
      if (fs.existsSync(d.stateFile)) {
        const st = JSON.parse(fs.readFileSync(d.stateFile, "utf8")) || {};
        if (st.paused === true) continue;
        if (Number(st.pid) > 0 && isPidAliveWin(Number(st.pid))) {
          alive = true;
        }
      }
      if (!alive) {
        let spawnedPid = 0;
        const wsShell = "E:\\Dev\\Tool\\scripts\\lib\\win-shell-env.cjs";
        if (process.platform === "win32" && fs.existsSync(wsShell)) {
          try {
            const { startHiddenDetachedProcess } = require(wsShell);
            if (typeof startHiddenDetachedProcess === "function") {
              spawnedPid =
                startHiddenDetachedProcess({
                  command: workerExe,
                  args: [d.scriptPath],
                  cwd: p0002Root,
                }) || 0;
            }
          } catch {
            spawnedPid = 0;
          }
        }
        if (!spawnedPid) {
          const { spawn } = require("node:child_process");
          const preloadPath = "E:\\Dev\\Tool\\scripts\\lib\\preload-windows-hide.cjs";
          const spawnArgs =
            process.platform === "win32" && fs.existsSync(preloadPath)
              ? ["--require", preloadPath, d.scriptPath]
              : [d.scriptPath];
          const child = spawn(workerExe, spawnArgs, {
            cwd: p0002Root,
            detached: process.platform !== "win32",
            stdio: "ignore",
            windowsHide: true,
          });
          child.on("error", () => {});
          child.unref();
          spawnedPid = child.pid || 0;
        }
        if (spawnedPid) restarted.push({ name: d.name, pid: spawnedPid });
      }
    } catch {
      /* ignore */
    }
  }
  return restarted;
}

let _guardBgWorker = null;
let _guardBgWorkerSeq = 0;
const _guardBgPending = new Map();

function terminateExistingGuardBgWorker() {
  const prev = _guardBgWorker || globalThis.__stealthGuardBgWorker || null;
  _guardBgWorker = null;
  globalThis.__stealthGuardBgWorker = null;
  if (prev && typeof prev.terminate === "function") {
    try {
      Promise.resolve(prev.terminate()).catch(() => {});
    } catch {
      /* ignore */
    }
  }
  for (const entry of _guardBgPending.values()) {
    try {
      entry.resolve(null);
    } catch {
      /* ignore */
    }
  }
  _guardBgPending.clear();
}

function getGuardBgWorker() {
  if (_guardBgWorker) return _guardBgWorker;
  const { Worker } = require("node:worker_threads");
  const { resolveElectronLibScript } = require("./powershell-exec.cjs");
  const workerPath = resolveElectronLibScript("win32-guard-background-worker.cjs", __dirname);
  if (!fs.existsSync(workerPath)) return null;
  const w = new Worker(workerPath);
  w.on("message", (msg) => {
    const entry = _guardBgPending.get(msg?.id);
    if (entry) {
      _guardBgPending.delete(msg.id);
      entry.resolve(msg);
    }
  });
  w.on("error", () => {
    if (_guardBgWorker === w) _guardBgWorker = null;
    if (globalThis.__stealthGuardBgWorker === w) globalThis.__stealthGuardBgWorker = null;
    for (const entry of _guardBgPending.values()) {
      entry.resolve(null);
    }
    _guardBgPending.clear();
  });
  w.on("exit", () => {
    if (_guardBgWorker === w) _guardBgWorker = null;
    if (globalThis.__stealthGuardBgWorker === w) globalThis.__stealthGuardBgWorker = null;
    for (const entry of _guardBgPending.values()) {
      entry.resolve(null);
    }
    _guardBgPending.clear();
  });
  if (typeof w.unref === "function") w.unref();
  _guardBgWorker = w;
  globalThis.__stealthGuardBgWorker = w;
  return w;
}

function runGuardBatchInWorkerThread(payload, timeoutMs = 15_000) {
  return new Promise((resolve) => {
    let w;
    try {
      w = getGuardBgWorker();
    } catch {
      w = null;
    }
    if (!w) {
      resolve(null);
      return;
    }
    const id = ++_guardBgWorkerSeq;
    const timer = setTimeout(() => {
      _guardBgPending.delete(id);
      resolve(null);
    }, timeoutMs);
    if (typeof timer.unref === "function") timer.unref();
    _guardBgPending.set(id, {
      resolve: (val) => {
        clearTimeout(timer);
        resolve(val);
      },
    });
    w.postMessage({ id, ...payload });
  });
}

async function runWorkerGuardSweep({
  sessionManager,
  maxRamMb = guardState.maxRamMb,
  maxIdleMs = guardState.maxIdleMs,
  useWorkerThread = false,
  runUntrackedReap = false,
  reapUntrackedZombies = false,
  minZombieAgeMs = 180_000,
  skipDiskState = false,
  crossProcessLockDirs,
} = {}) {
  const now = Date.now();
  const evicted = [];

  if (!skipDiskState) {
    trySwapStagedAsar();
  }

  let workerResult = null;
  let untrackedArgs = null;
  const runningAll = sessionManager && typeof sessionManager.listRunning === "function"
    ? sessionManager.listRunning() || []
    : [];

  if (useWorkerThread && runUntrackedReap && process.platform === "win32" && process.env.STEALTH_WORKER_SKIP_ORPHAN_REAP !== "1") {
    try {
      const [p6003, p6004] = await Promise.all([
        fetchPeerSessionsSafe(6003),
        fetchPeerSessionsSafe(6004),
      ]);
      if (!p6003.timedOut && !p6004.timedOut) {
        const allSessions = [...runningAll, ...p6003.sessions, ...p6004.sessions];
        const trackedDirs = [];
        const trackedIds = [];
        const trackedPorts = [];
        for (const s of allSessions) {
          if (!s || typeof s !== "object") continue;
          if (s.userDataDir) trackedDirs.push(String(s.userDataDir));
          if (s.id || s.profileId) trackedIds.push(String(s.id || s.profileId));
          const port = Number(s.debugPort || s.port || 0);
          if (Number.isInteger(port) && port > 0) trackedPorts.push(port);
        }
        untrackedArgs = { trackedDirs, trackedIds, trackedPorts, minAgeMs: 180_000 };
      }
    } catch {
      /* ignore */
    }
  }

  if (useWorkerThread) {
    const preHeadless = runningAll
      .filter((s) => s && (s.headless === true || s.shadowLane === true))
      .map((s) => ({
        profileId: s.profileId,
        id: s.id,
        name: s.name,
        pid: s.pid,
        browserPid: s.browserPid,
        debugPort: s.debugPort,
        port: s.port,
        userDataDir: s.userDataDir,
      }));
    workerResult = await runGuardBatchInWorkerThread({
      kind: "guard-sweep",
      runBulkWorkers: true,
      skipBulkWorkers:
        process.env.STEALTH_PAUSE_BULK_WORKERS === "1" ||
        process.env.STEALTH_AGENT_WORKER === "1",
      runOrphanReap: true,
      headlessSessions: preHeadless,
      runUntrackedReap: Boolean(untrackedArgs),
      untrackedArgs,
    });
  }

  if (!workerResult?.ok) {
    ensureP0002BulkWorkersRunning();
    if (!skipDiskState) {
      try {
        const { reapOrphanAdbScrcpyProcessesNative } = require("./profile-browser-orphan.cjs");
        if (typeof reapOrphanAdbScrcpyProcessesNative === "function") {
          reapOrphanAdbScrcpyProcessesNative();
        }
      } catch {
        /* ignore */
      }
      if (runUntrackedReap && !useWorkerThread) {
        await reapUntrackedHeadlessAcrossPeers(sessionManager).catch(() => {});
      }
    }
  }

  if (!sessionManager || typeof sessionManager.listRunning !== "function") {
    let untrackedZombiesReaped = null;
  if (
    (process.env.STEALTH_AGENT_WORKER === "1" || reapUntrackedZombies === true) &&
    typeof sessionManager?.getTrackedHeadlessSweepTargets === "function" &&
    !process.env.NODE_TEST_CONTEXT &&
    !skipDiskState
  ) {
    try {
      const { trackedDirs, trackedIds, trackedPorts } = collectTrackedHeadlessSweepTargets({
        sessionManager,
        protectedCodes: readProtectedCrossProcessAgentCodes(Date.now()),
        now: Date.now(),
      });
      const { reapUntrackedHeadlessBrowsersNative } = require("./profile-browser-orphan.cjs");
      if (typeof reapUntrackedHeadlessBrowsersNative === "function") {
        untrackedZombiesReaped = reapUntrackedHeadlessBrowsersNative({
          trackedDirs,
          trackedIds,
          trackedPorts,
          minAgeMs: Math.max(15_000, Number(minZombieAgeMs) || 180_000),
        });
      }
    } catch {
      /* non-fatal zombie reap */
    }
  }

  guardState.lastSweepAt = new Date(now).toISOString();
    return { ...guardState };
  }

  const running = sessionManager.listRunning() || [];
  const headlessList = running.filter((s) => {
    if (!s || (s.headless !== true && s.shadowLane !== true)) return false;
    const id = String(s.profileId || s.id || "");
    if (typeof sessionManager.isUserInteractiveSession === "function" && sessionManager.isUserInteractiveSession(id)) {
      return false;
    }
    return true;
  });
  if (workerResult?.ok && workerResult.treeStats?.bySessionEntries?.length > 0) {
    const statsMap = new Map(workerResult.treeStats.bySessionEntries);
    for (const s of headlessList) {
      const key = String(s.profileId || s.id || s.name || "");
      const st = statsMap.get(key);
      if (st) {
        if (st.rootPid) s.rootPid = st.rootPid;
        s.procCount = st.procCount;
        s.ramMb = st.ramMb;
      }
    }
  }
  const protectedCodes = readProtectedCrossProcessAgentCodes(now, {
    skipDiskState,
    crossProcessLockDirs,
  });

  const {
    PRIORITY_TIERS,
    classifyHeadlessLaunchPriority,
    resolvePerCallerCapForTier,
    resolveIdleTtlForTier,
  } = require("./headless-launch-scheduler.cjs");

  // 1. Reap idle headless sessions (> tier-aware maxIdleMs), strictly skipping active/priority locked or Support-Chat profiles
  let normalizeCaller = (v) => String(v || "").trim() || "agent:inline";
  try {
    const { normalizeAgentCallerId } = require("./agent-smoke-context.cjs");
    if (typeof normalizeAgentCallerId === "function") normalizeCaller = normalizeAgentCallerId;
  } catch {
    /* ignore */
  }
  const lockCleanupDirs = Array.isArray(crossProcessLockDirs)
    ? crossProcessLockDirs
    : skipDiskState
      ? []
      : ["E:\\Dev\\Tool\\P0002-Social-Hub\\data"];
  const closeHeadlessSession = async (profileId, codeStr = "", forcePriority = false) => {
    if (forcePriority && codeStr && lockCleanupDirs.length > 0) {
      try {
        for (const dataDir of lockCleanupDirs) {
          for (const fileName of ["active-agent-locks.json"]) {
            const lockFp = path.join(dataDir, fileName);
            if (fs.existsSync(lockFp)) {
              const parsed = JSON.parse(fs.readFileSync(lockFp, "utf8")) || {};
              if (parsed.locks && typeof parsed.locks === "object") {
                const normC = String(codeStr).padStart(4, "0");
                delete parsed.locks[normC];
                for (const [k, v] of Object.entries(parsed.locks)) {
                  if (v && typeof v === "object" && String(v.stealthId || "") === String(profileId)) {
                    delete parsed.locks[k];
                  }
                }
                fs.writeFileSync(lockFp, JSON.stringify(parsed, null, 2), "utf8");
              }
            }
          }
        }
      } catch {
        /* ignore */
      }
    }
    if (typeof sessionManager.close === "function") {
      await sessionManager.close(profileId, {
        force: true,
        forcePriority,
        agentOnly: true,
        ignoreIfUserInteractive: true,
      });
    } else if (typeof sessionManager.closeProfile === "function") {
      await sessionManager.closeProfile(profileId);
    }
  };
  const SUPPORT_CHAT_EXTENDED_IDLE_MS = 45 * 60_000;
  const stillActive = [];
  for (const s of headlessList) {
    const id = String(s.profileId || s.id || "");
    if (!id) continue;
    const code = extractSessionProfileCode(s);
    const normCallerId = normalizeCaller(s.callerId);
    const supportChatProtected = Boolean(s.supportChatProtected);
    const prioInfo = classifyHeadlessLaunchPriority({
      profile: s,
      callerId: normCallerId,
      supportChatProtected,
      priorityLocked: Boolean(protectedCodes.has(id) || (code && protectedCodes.has(code))),
    });
    const inlinePidMatch = normCallerId.match(/^agent:inline-(\d+)$/);
    const inlineCallerDead = Boolean(inlinePidMatch && !isPidAliveWin(Number(inlinePidMatch[1])));
    const isMirror100xx = isPersonalMirror100xxCode(code);
    const isLocked = inlineCallerDead
      ? false
      : Boolean(
          activeOpenUrlProfiles.has(id) ||
            protectedCodes.has(id) ||
            (code && protectedCodes.has(code)) ||
            (isMirror100xx && prioInfo.tier === PRIORITY_TIERS.CRITICAL),
        );
    const lastActive = isLocked
      ? now
      : Math.max(
          getWorkerSessionLastActivity(id, s.startedAt),
          Number(s.lastActivityAt || 0),
          Number(s.launchedAt || 0),
        );
    const idleMs = Math.max(0, now - lastActive);
    const effectiveMaxIdleMs = supportChatProtected
      ? Math.max(maxIdleMs, SUPPORT_CHAT_EXTENDED_IDLE_MS)
      : inlineCallerDead
        ? 10_000
        : resolveIdleTtlForTier(prioInfo.tier, maxIdleMs);
    if (!isLocked && idleMs > effectiveMaxIdleMs) {
      if (
        isCustomer8xxxProfileCode(code) ||
        hasLiveHeadedUserWindow(sessionManager, s, id) ||
        (isProtectedUserOrHeadedSession(sessionManager, s, id, code) && !inlineCallerDead)
      ) {
        stillActive.push({
          ...s,
          profileId: id,
          code,
          callerId: normCallerId,
          priorityTier: prioInfo.tier,
          priorityName: prioInfo.tierName,
          supportChatProtected,
          lastActive,
          idleMs,
          isLocked: true,
        });
        continue;
      }
      try {
        await closeHeadlessSession(id, code, false);
        sessionActivityMap.delete(id);
        guardState.totalIdleEvicted += 1;
        evicted.push({
          profileId: id,
          code,
          callerId: normCallerId,
          priorityTier: prioInfo.tier,
          reason: inlineCallerDead ? "dead_inline_caller" : "idle_timeout",
          idleMs,
        });
      } catch {
        /* ignore */
      }
    } else {
      stillActive.push({
        ...s,
        profileId: id,
        code,
        callerId: normCallerId,
        priorityTier: prioInfo.tier,
        priorityName: prioInfo.tierName,
        supportChatProtected,
        lastActive,
        idleMs,
        isMirror100xx,
        isLocked: Boolean(isLocked || supportChatProtected),
      });
    }
  }

  // 1b. Enforce tier-aware per-caller concurrency cap (Tier 0/1 = 8, Tier 2 background bulk = 4)
  const byCallerMap = new Map();
  for (const item of stillActive) {
    const cid = item.callerId || "agent:inline";
    if (!byCallerMap.has(cid)) byCallerMap.set(cid, []);
    byCallerMap.get(cid).push(item);
  }
  const callerEvictedIds = new Set();
  for (const [cid, list] of byCallerMap.entries()) {
    const callerTier = list.reduce(
      (minTier, it) => Math.min(minTier, typeof it.priorityTier === "number" ? it.priorityTier : PRIORITY_TIERS.NORMAL),
      PRIORITY_TIERS.BACKGROUND,
    );
    const maxForCaller = resolvePerCallerCapForTier(callerTier, { maxStandard: 8, maxBackground: 4 });
    if (list.length <= maxForCaller) continue;
    const evictable = list.filter(
      (x) =>
        !x.supportChatProtected &&
        !x.isLocked &&
        !x.isMirror100xx &&
        !isProtectedUserOrHeadedSession(sessionManager, x, x.profileId, x.code),
    );
    if (evictable.length === 0) continue;
    evictable.sort((a, b) => a.lastActive - b.lastActive);
    const excessCount = Math.min(evictable.length, list.length - maxForCaller);
    const toEvict = evictable.slice(0, excessCount);
    for (const victim of toEvict) {
      try {
        await closeHeadlessSession(victim.profileId, victim.code, false);
        sessionActivityMap.delete(victim.profileId);
        callerEvictedIds.add(victim.profileId);
        guardState.totalIdleEvicted += 1;
        evicted.push({
          profileId: victim.profileId,
          code: victim.code,
          callerId: cid,
          priorityTier: victim.priorityTier,
          reason: "caller_cap_exceeded",
          maxPerCaller: maxForCaller,
        });
      } catch {
        /* ignore */
      }
    }
  }
  if (callerEvictedIds.size > 0) {
    for (let i = stillActive.length - 1; i >= 0; i -= 1) {
      if (callerEvictedIds.has(stillActive[i].profileId)) {
        stillActive.splice(i, 1);
      }
    }
  }

  // 1c. Soft-watermark trim: above 85% of configured Max Headless sessions, proactively trim idle Tier 2 background sessions (>=45s idle)
  let configuredMaxHeadless = Number(process.env.STEALTH_MAX_HEADLESS_SESSIONS) || 40;
  try {
    const { getMaxHeadlessSessions } = require("./app-settings.cjs");
    configuredMaxHeadless = Math.max(10, Number(getMaxHeadlessSessions()) || configuredMaxHeadless);
  } catch {
    /* fallback to env / 40 */
  }
  const defaultSoftWatermark = Math.max(16, Math.round(configuredMaxHeadless * 0.85));
  const softWatermark = Math.max(
    16,
    Number(process.env.STEALTH_SOFT_HEADLESS_WATERMARK || defaultSoftWatermark) || defaultSoftWatermark,
  );
  if (stillActive.length > softWatermark) {
    const bgIdleEvictable = stillActive
      .filter(
        (x) =>
          (x.priorityTier ?? PRIORITY_TIERS.NORMAL) >= PRIORITY_TIERS.BACKGROUND &&
          Number(x.idleMs || 0) >= 45_000 &&
          !x.supportChatProtected &&
          !x.isLocked &&
          !isProtectedUserOrHeadedSession(sessionManager, x, x.profileId, x.code),
      )
      .sort((a, b) => a.lastActive - b.lastActive);
    const trimCount = Math.min(bgIdleEvictable.length, stillActive.length - softWatermark);
    const trimmedIds = new Set();
    for (const victim of bgIdleEvictable.slice(0, trimCount)) {
      try {
        await closeHeadlessSession(victim.profileId, victim.code, false);
        sessionActivityMap.delete(victim.profileId);
        trimmedIds.add(victim.profileId);
        guardState.totalIdleEvicted += 1;
        evicted.push({
          profileId: victim.profileId,
          code: victim.code,
          callerId: victim.callerId,
          priorityTier: victim.priorityTier,
          reason: "background_soft_watermark",
        });
      } catch {
        /* ignore */
      }
    }
    if (trimmedIds.size > 0) {
      for (let i = stillActive.length - 1; i >= 0; i -= 1) {
        if (trimmedIds.has(stillActive[i].profileId)) {
          stillActive.splice(i, 1);
        }
      }
    }
  }

  // 2. Enforce RAM ceiling across remaining headless sessions (evict unlocked Tier 2 background -> Tier 1 -> Tier 0)
  stillActive.sort((a, b) => {
    if (Boolean(a.isLocked) !== Boolean(b.isLocked)) return a.isLocked ? 1 : -1;
    const ta = typeof a.priorityTier === "number" ? a.priorityTier : PRIORITY_TIERS.NORMAL;
    const tb = typeof b.priorityTier === "number" ? b.priorityTier : PRIORITY_TIERS.NORMAL;
    if (ta !== tb) return tb - ta;
    return a.lastActive - b.lastActive;
  });
  let totalRamMb = measureHeadlessChromeRamMb(stillActive);
  while (totalRamMb > maxRamMb && stillActive.length > 0) {
    const unlockedIdx = stillActive.findIndex(
      (s) =>
        !s.isLocked &&
        !s.supportChatProtected &&
        !s.isMirror100xx &&
        !isProtectedUserOrHeadedSession(sessionManager, s, s.profileId, s.code),
    );
    if (unlockedIdx === -1) break;
    const [oldest] = stillActive.splice(unlockedIdx, 1);
    if (!oldest) break;
    try {
      await sessionManager.closeProfile(oldest.profileId);
      sessionActivityMap.delete(oldest.profileId);
      guardState.totalRamEvicted += 1;
      evicted.push({
        profileId: oldest.profileId,
        reason: "ram_ceiling",
        totalRamMbBefore: totalRamMb,
        maxRamMb,
      });
    } catch {
      /* ignore */
    }
    totalRamMb = measureHeadlessChromeRamMb(stillActive);
  }

  let untrackedZombiesReaped = null;
  if (
    (process.env.STEALTH_AGENT_WORKER === "1" || reapUntrackedZombies === true) &&
    typeof sessionManager?.getTrackedHeadlessSweepTargets === "function" &&
    !process.env.NODE_TEST_CONTEXT &&
    !skipDiskState
  ) {
    try {
      const { trackedDirs, trackedIds, trackedPorts } = collectTrackedHeadlessSweepTargets({
        sessionManager,
        protectedCodes: readProtectedCrossProcessAgentCodes(Date.now()),
        now: Date.now(),
      });
      const { reapUntrackedHeadlessBrowsersNative } = require("./profile-browser-orphan.cjs");
      if (typeof reapUntrackedHeadlessBrowsersNative === "function") {
        untrackedZombiesReaped = reapUntrackedHeadlessBrowsersNative({
          trackedDirs,
          trackedIds,
          trackedPorts,
          minAgeMs: Math.max(15_000, Number(minZombieAgeMs) || 180_000),
        });
      }
    } catch {
      /* non-fatal zombie reap */
    }
  }

  guardState.lastSweepAt = new Date(now).toISOString();
  guardState.lastTotalHeadlessRamMb = totalRamMb;
  guardState.lastRunningHeadlessCount = stillActive.length;
  guardState.launchScheduler =
    typeof sessionManager?.getLaunchSchedulerStats === "function" ? sessionManager.getLaunchSchedulerStats() : null;
  guardState.activeHeadlessSessions = stillActive.map((s) => ({
    id: s.profileId,
    code: s.code || extractSessionProfileCode(s) || s.name || s.profileId,
    callerId: String(s.callerId || "default-agent"),
    priorityTier: typeof s.priorityTier === "number" ? s.priorityTier : 1,
    priorityName: s.priorityName || "normal",
    idleMs: Number(s.idleMs || 0),
    ramMb: Number(s.ramMb || 0),
    rootPid: s.rootPid || null,
    procCount: Number(s.procCount || 0),
    supportChatProtected: Boolean(s.supportChatProtected),
    isLocked: Boolean(s.isLocked),
  }));
  if (evicted.length > 0) {
    guardState.lastEvictedProfiles = evicted.slice(-20);
  }

  return {
    ok: true,
    ...guardState,
    evictedNow: evicted,
    ...(untrackedZombiesReaped ? { untrackedZombiesReaped } : {}),
  };
}

function startAgentWorkerMemoryGuard({
  sessionManager,
  maxRamMb = DEFAULT_MAX_RAM_MB,
  maxIdleMs = DEFAULT_MAX_IDLE_MS,
  intervalMs = DEFAULT_SWEEP_INTERVAL_MS,
} = {}) {
  guardState.enabled = true;
  guardState.maxRamMb = maxRamMb;
  guardState.maxIdleMs = maxIdleMs;
  guardState.intervalMs = intervalMs;

  if (globalThis.__stealthWorkerGuardTimer) {
    try {
      clearInterval(globalThis.__stealthWorkerGuardTimer);
    } catch {
      /* ignore */
    }
    globalThis.__stealthWorkerGuardTimer = null;
  }
  terminateExistingGuardBgWorker();

  if (sessionManager && typeof sessionManager.onChange === "function" && !sessionManager._workerGuardOnChangeRegistered) {
    sessionManager._workerGuardOnChangeRegistered = true;
    sessionManager.onChange(() => {
      try {
        const list = sessionManager.listRunning() || [];
        for (const s of list) {
          const id = String(s.profileId || s.id || "");
          if (id && !sessionActivityMap.has(id)) {
            sessionActivityMap.set(id, Date.now());
          }
        }
      } catch {
        /* ignore */
      }
    });
  }

  const useBgWorker =
    process.platform === "win32" && !process.env.NODE_TEST_CONTEXT && process.env.STEALTH_DISABLE_WORKER_THREAD !== "1";
  let sweepCount = 0;
  let sweepBusy = false;
  const runTick = (forceUntracked = false) => {
    if (sweepBusy) return;
    sweepBusy = true;
    sweepCount += 1;
    const runUntracked = forceUntracked || sweepCount % 3 === 0;
    runWorkerGuardSweep({
      sessionManager,
      maxRamMb,
      maxIdleMs,
      useWorkerThread: useBgWorker,
      runUntrackedReap: runUntracked,
    })
      .catch(() => {})
      .finally(() => {
        sweepBusy = false;
      });
  };
  const timer = setInterval(() => runTick(false), intervalMs);
  if (typeof timer.unref === "function") timer.unref();
  globalThis.__stealthWorkerGuardTimer = timer;

  setTimeout(() => runTick(false), 3_000).unref?.();

  return {
    stop: () => {
      clearInterval(timer);
      if (globalThis.__stealthWorkerGuardTimer === timer) {
        globalThis.__stealthWorkerGuardTimer = null;
      }
    },
    sweepNow: () => runWorkerGuardSweep({ sessionManager, maxRamMb, maxIdleMs }),
    getState: () => ({ ...guardState }),
  };
}

function getWorkerGuardState(sessionManager) {
  trySwapStagedAsar();
  if (sessionManager && typeof sessionManager.listRunning === "function") {
    const now = Date.now();
    const protectedCodes = readProtectedCrossProcessAgentCodes(now);
    const headlessList = (sessionManager.listRunning() || []).filter(
      (s) =>
        s &&
        (s.headless === true || s.shadowLane === true) &&
        !isProtectedUserOrHeadedSession(
          sessionManager,
          s,
          String(s.profileId || s.id || ""),
          extractSessionProfileCode(s),
        ),
    );
    guardState.lastTotalHeadlessRamMb = measureHeadlessChromeRamMb(headlessList);
    guardState.lastRunningHeadlessCount = headlessList.length;
    guardState.activeHeadlessSessions = headlessList.map((s) => {
      const id = String(s.profileId || s.id || "");
      const code = extractSessionProfileCode(s) || String(s.name || id).slice(0, 8);
      const lastActive = Math.max(
        getWorkerSessionLastActivity(id, s.startedAt),
        Number(s.lastActivityAt || 0),
        Number(s.launchedAt || 0),
      );
      const supportChatProtected = Boolean(s.supportChatProtected);
      const isLocked = Boolean(
        supportChatProtected || activeOpenUrlProfiles.has(id) || protectedCodes.has(id) || (code && protectedCodes.has(code)),
      );
      let normCallerId = String(s.callerId || "agent:inline");
      try {
        const { normalizeAgentCallerId } = require("./agent-smoke-context.cjs");
        if (typeof normalizeAgentCallerId === "function") {
          normCallerId = normalizeAgentCallerId(normCallerId);
        }
      } catch {
        /* ignore */
      }
      return {
        id,
        code,
        callerId: normCallerId,
        idleMs: lastActive > 0 ? Math.max(0, now - lastActive) : 0,
        ramMb: Number(s.ramMb || 0),
        rootPid: s.rootPid || null,
        procCount: Number(s.procCount || 0),
        supportChatProtected,
        isLocked,
      };
    });
  }
  return {
    ...guardState,
    launchScheduler:
      typeof sessionManager?.getLaunchSchedulerStats === "function"
        ? sessionManager.getLaunchSchedulerStats()
        : guardState.launchScheduler || null,
  };
}

/**
 * Spawns a tiny hidden detached Node helper on `will-quit` of `Stealth Browser Console.exe`
 * that waits for the Electron process to exit, verifies SHA256 + ASAR header integrity of
 * `app.asar.staged`, and swaps `app.asar.staged` -> `app.asar` (delegating to `@dev/hub-desktop-host-kit`).
 */
function scheduleStagedAsarSwapOnQuit() {
  const localAppData = process.env.LOCALAPPDATA || "C:\\Users\\CzP\\AppData\\Local";
  const resDir = path.join(localAppData, "Programs", "stealth-browser-console", "resources");
  try {
    const { scheduleStagedAsarSwapOnQuit: scheduleSharedSwap } = require("./desktop-host-kit.cjs");
    return scheduleSharedSwap({ resourcesDir: resDir, minSizeBytes: 10_000_000 });
  } catch {
    return false;
  }
}

/** Aggregates tracked headless profile IDs, dirs, ports, agent locks, and live stealth-ephemeral-host targets. */
function collectTrackedHeadlessSweepTargets({
  sessionManager,
  protectedCodes = null,
  now = Date.now(),
  devRoot = path.resolve(__dirname, "..", "..", ".."),
} = {}) {
  const trackedDirsSet = new Set();
  const trackedIdsSet = new Set();
  const trackedPortsSet = new Set();
  const managers = [
    ...(globalThis.__STEALTH_SESSION_MANAGERS__ instanceof Set ? globalThis.__STEALTH_SESSION_MANAGERS__ : []),
    sessionManager,
    sessionManager?._unifiedSmV14,
    sessionManager?._unifiedSmV13,
    sessionManager?._unifiedSmV12,
  ].filter(Boolean);
  if (protectedCodes) {
    for (const lockKey of protectedCodes) {
      if (lockKey) trackedIdsSet.add(String(lockKey));
    }
  }
  for (const mgr of new Set(managers)) {
    if (typeof mgr.getTrackedHeadlessSweepTargets === "function") {
      const t = mgr.getTrackedHeadlessSweepTargets();
      for (const d of t?.trackedDirs || []) trackedDirsSet.add(d);
      for (const id of t?.trackedIds || []) trackedIdsSet.add(id);
      for (const p of t?.trackedPorts || []) trackedPortsSet.add(p);
    }
    if (typeof mgr.listRunning === "function") {
      for (const r of mgr.listRunning() || []) {
        if (!r) continue;
        if (r.id) trackedIdsSet.add(String(r.id));
        if (r.profileId) trackedIdsSet.add(String(r.profileId));
        if (r.userDataDir) trackedDirsSet.add(String(r.userDataDir));
        if (Number(r.debugPort) > 0) trackedPortsSet.add(Number(r.debugPort));
      }
    }
  }
  try {
    const nodeFs = require("node:fs");
    const ephStatePath =
      process.env.STEALTH_EPHEMERAL_STATE_FILE ||
      path.join(devRoot, ".cursor", "state", "stealth-ephemeral-host.json");
    const ephLeasePath =
      process.env.STEALTH_EPHEMERAL_LEASE_FILE ||
      path.join(devRoot, ".cursor", "state", "stealth-ephemeral-host.lease");
    const leaseFresh =
      nodeFs.existsSync(ephLeasePath) && now - nodeFs.statSync(ephLeasePath).mtimeMs < 30 * 60 * 1000;
    if (nodeFs.existsSync(ephStatePath)) {
      const eph = JSON.parse(nodeFs.readFileSync(ephStatePath, "utf8") || "{}");
      let ephPidAlive = false;
      if (Number(eph?.pid) > 0) {
        try {
          process.kill(Number(eph.pid), 0);
          ephPidAlive = true;
        } catch (err) {
          ephPidAlive = err?.code === "EPERM";
        }
      }
      if (ephPidAlive || leaseFresh) {
        if (eph?.userDataDir) trackedDirsSet.add(String(eph.userDataDir));
        if (Number(eph?.port) > 0) trackedPortsSet.add(Number(eph.port));
        if (Number(eph?.debugPort) > 0) trackedPortsSet.add(Number(eph.debugPort));
      }
    }
  } catch {
    /* non-fatal ephemeral host protect */
  }
  return {
    trackedDirs: [...trackedDirsSet],
    trackedIds: [...trackedIdsSet],
    trackedPorts: [...trackedPortsSet],
  };
}

module.exports = {
  isCustomer8xxxProfileCode,
  isPersonalMirror100xxCode,
  hasLiveHeadedUserWindow,
  isProtectedUserOrHeadedSession,
  touchWorkerSessionActivity,
  setOpenUrlProfileActive,
  measureHeadlessChromeRamMb,
  collectTrackedHeadlessSweepTargets,
  runWorkerGuardSweep,
  startAgentWorkerMemoryGuard,
  getWorkerGuardState,
  verifyStagedAsarIntegrity,
  trySwapStagedAsar,
  scheduleStagedAsarSwapOnQuit,
};
