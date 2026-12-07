"use strict";
/**
 * Transparent Agent Worker Offload Proxy (`:6003` -> `:6004`)
 *
 * Keeps the user's Desktop UI process (`:6003`) 100% responsive by offloading
 * heavy headless agent browser sessions (`X-Stealth-Agent-Smoke: 1` / `agentTask: true`)
 * to the standalone background worker daemon on `:6004` whenever the target profile
 * is not already open inside `:6003`.
 */
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { spawn, spawnSync } = require("node:child_process");

const DEFAULT_WORKER_PORT = Number(process.env.STEALTH_AGENT_WORKER_PORT || 6004);
const WORKER_HOST = "127.0.0.1";

let lastSpawnAttemptAt = 0;
const workerHealthyCacheByPort = new Map();
const inFlightStartByPort = new Map();
const hungWorkerFailureTrackerByPort = new Map();

function resolveWorkerDaemonScriptPath() {
  const candidates = [
    path.resolve(__dirname, "..", "..", "scripts", "stealth-agent-worker-daemon.cjs"),
    "E:\\Dev\\Tool\\P0003-Stealth-Browser-Console\\scripts\\stealth-agent-worker-daemon.cjs",
  ];
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) return c;
    } catch {
      /* ignore */
    }
  }
  return "";
}

function resolveElectronBinaryForWorker() {
  const localAppData = process.env.LOCALAPPDATA || "C:\\Users\\CzP\\AppData\\Local";
  const prodExe = path.join(
    localAppData,
    "Programs",
    "stealth-browser-console",
    "Stealth Browser Console.exe",
  );
  try {
    if (fs.existsSync(prodExe)) return prodExe;
  } catch {
    /* ignore */
  }
  const devElectronExe = path.resolve(
    __dirname,
    "..",
    "..",
    "node_modules",
    "electron",
    "dist",
    "electron.exe",
  );
  try {
    if (fs.existsSync(devElectronExe)) return devElectronExe;
  } catch {
    /* ignore */
  }
  return process.execPath;
}

function probeWorkerHealth(port = DEFAULT_WORKER_PORT, timeoutMs = 1500) {
  const now = Date.now();
  const cached = workerHealthyCacheByPort.get(port);
  if (cached && cached.ok && now - cached.checkedAt < 3000) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const req = http.request(
      {
        hostname: WORKER_HOST,
        port,
        path: "/api/health",
        method: "GET",
        timeout: timeoutMs,
      },
      (res) => {
        let raw = "";
        res.on("data", (c) => (raw += c));
        res.on("end", () => {
          const ok = res.statusCode === 200 && raw.includes('"ok":true');
          workerHealthyCacheByPort.set(port, { ok, checkedAt: Date.now() });
          resolve(ok);
        });
      },
    );
    req.on("timeout", () => {
      req.destroy();
      workerHealthyCacheByPort.set(port, { ok: false, checkedAt: Date.now() });
      resolve(false);
    });
    req.on("error", () => {
      workerHealthyCacheByPort.set(port, { ok: false, checkedAt: Date.now() });
      resolve(false);
    });
    req.end();
  });
}

function resolveP0003InstallLockPath() {
  const explicit = String(process.env.P0003_INSTALL_LOCK_FILE || "").trim();
  if (explicit) return explicit;
  const candidates = [
    path.resolve(__dirname, "..", "..", "..", ".ship", "install-P0003.lock.json"),
    "E:\\Dev\\Tool\\.ship\\install-P0003.lock.json",
  ];
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) return c;
    } catch {
      /* ignore */
    }
  }
  return candidates[0];
}

function isP0003InstallLocked(nowMs = Date.now()) {
  try {
    const lockPath = resolveP0003InstallLockPath();
    if (!lockPath || !fs.existsSync(lockPath)) return false;
    const data = JSON.parse(fs.readFileSync(lockPath, "utf8"));
    const createdMs = Date.parse(data?.createdAt || "");
    if (Number.isFinite(createdMs) && nowMs - createdMs > 15 * 60_000) return false;
    const pid = Number(data?.pid || 0);
    if (Number.isInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
        return true;
      } catch (err) {
        return err?.code === "EPERM";
      }
    }
    return true;
  } catch {
    return false;
  }
}

function isPidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === "EPERM");
  }
}

function readWorkerPidFromPidFile(port = DEFAULT_WORKER_PORT) {
  try {
    const os = require("node:os");
    const appData = process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
    const candidates = [
      path.join(os.tmpdir(), `stealth-agent-worker-${port}.pid`),
      path.join(appData, `stealth-agent-worker-${port}`, "data", `stealth-agent-worker-${port}.lock`),
    ];
    for (const pidFile of candidates) {
      if (!fs.existsSync(pidFile)) continue;
      const raw = fs.readFileSync(pidFile, "utf8").trim();
      const pid = Number(raw);
      if (Number.isInteger(pid) && pid > 0 && isPidAlive(pid)) {
        return pid;
      }
    }
    return 0;
  } catch {
    return 0;
  }
}

function isWorkerPidAlive(port = DEFAULT_WORKER_PORT) {
  const pid = readWorkerPidFromPidFile(port);
  return pid > 0 && isPidAlive(pid);
}

function readProcessImageNameNative(nApi, pid) {
  if (!nApi || !pid || process.platform !== "win32") return "";
  try {
    const snap = nApi.CreateToolhelp32Snapshot(0x00000002, 0);
    if (!snap) return "";
    const pe = { dwSize: nApi.peSize };
    try {
      if (nApi.Process32FirstW(snap, pe)) {
        do {
          if (Number(pe.th32ProcessID) === Number(pid)) {
            let end = 0;
            while (end < 260 && pe.szExeFile[end] !== 0) end++;
            return String.fromCharCode(...pe.szExeFile.subarray(0, end)).toLowerCase();
          }
        } while (nApi.Process32NextW(snap, pe));
      }
    } finally {
      nApi.CloseHandle(snap);
    }
  } catch {
    /* ignore */
  }
  return "";
}

function tryKillConfirmedWedgedWorkerPid(port = DEFAULT_WORKER_PORT, deps = {}) {
  if (process.platform !== "win32" || isP0003InstallLocked()) return false;
  const pid = Number(deps.pidOverride || readWorkerPidFromPidFile(port));
  if (!pid || pid === process.pid || pid === process.ppid) return false;
  const checkAlive = typeof deps.isAliveFn === "function" ? deps.isAliveFn : isPidAlive;
  const killFn = typeof deps.killFn === "function" ? deps.killFn : (p) => process.kill(p);
  const runSpawnSync = typeof deps.spawnSyncFn === "function" ? deps.spawnSyncFn : spawnSync;
  try {
    let cmdLower = typeof deps.cmdLowerOverride === "string" ? deps.cmdLowerOverride.toLowerCase() : "";
    let nApi = null;
    if (!cmdLower && typeof deps.readCmdLineFn !== "function") {
      const orphan = require("./profile-browser-orphan.cjs");
      if (typeof orphan.getProcessExitCodeNative === "function") {
        orphan.getProcessExitCodeNative(process.pid);
      }
      nApi = globalThis.__STEALTH_ORPHAN_NATIVE_API__;
      if (!nApi) return false;
      const h = nApi.OpenProcess(0x1000, false, pid);
      if (h) {
        try {
          const buf = Buffer.alloc(16384);
          const ret = [0];
          if (nApi.NtQueryInformationProcess(h, 60, buf, buf.length, ret) === 0) {
            const len = buf.readUInt16LE(0);
            if (len > 0 && 16 + len <= buf.length) {
              cmdLower = buf.subarray(16, 16 + len).toString("utf16le").toLowerCase();
            }
          }
        } finally {
          nApi.CloseHandle(h);
        }
      }
    } else if (typeof deps.readCmdLineFn === "function") {
      cmdLower = String(deps.readCmdLineFn(pid) || "").toLowerCase();
    }
    if (cmdLower) {
      if (!cmdLower.includes("stealth-agent-worker-daemon")) return false;
    } else {
      // If the worker runs elevated and PEB command line cannot be read from a non-elevated host,
      // still confirm its exe image name via Toolhelp32Snapshot + pidFile match before attempting termination.
      const img =
        typeof deps.readImageNameFn === "function"
          ? String(deps.readImageNameFn(pid) || "").toLowerCase()
          : readProcessImageNameNative(nApi, pid);
      if (img !== "stealth browser console.exe" && img !== "electron.exe" && img !== "node.exe" && img !== "nodew.exe") {
        return false;
      }
    }
    let killed = false;
    try {
      killFn(pid);
      killed = !checkAlive(pid);
    } catch {
      killed = false;
    }
    if (!killed) {
      try {
        const tk = runSpawnSync("taskkill", ["/F", "/PID", String(pid)], {
          encoding: "utf8",
          timeout: 4000,
          windowsHide: true,
        });
        if (tk?.status === 0 || !checkAlive(pid)) {
          killed = true;
        }
      } catch {
        /* ignore */
      }
    }
    if (!killed) return false;
    try {
      const os = require("node:os");
      const pidFile = path.join(os.tmpdir(), `stealth-agent-worker-${port}.pid`);
      if (fs.existsSync(pidFile)) fs.unlinkSync(pidFile);
    } catch {
      /* ignore */
    }
    return true;
  } catch {
    return false;
  }
}

async function ensureAgentWorkerDaemonRunning(port = DEFAULT_WORKER_PORT, { maxWaitAttempts = 30 } = {}) {
  if (process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 !== "1") return false;
  if (await probeWorkerHealth(port, 3500)) {
    hungWorkerFailureTrackerByPort.delete(port);
    return true;
  }
  if (isP0003InstallLocked()) return false;

  const existingInFlight = inFlightStartByPort.get(port);
  if (existingInFlight) {
    return existingInFlight;
  }

  const startPromise = (async () => {
    const rounds = Number.isInteger(maxWaitAttempts) && maxWaitAttempts >= 0 ? maxWaitAttempts : 30;
    if (rounds > 1) {
      await new Promise((r) => setTimeout(r, 250));
      if (await probeWorkerHealth(port, 1800)) {
        hungWorkerFailureTrackerByPort.delete(port);
        return true;
      }
    }

    // If the :6004 daemon PID is still alive (just temporarily busy), retry probing instead of spawning
    // duplicate Stealth Browser Console.exe instances that fail with EADDRINUSE.
    // However, if the confirmed stealth-agent-worker-daemon PID stays completely unresponsive across
    // >= 3 consecutive cycles (> 30s), terminate only that wedged worker daemon so it can respawn cleanly.
    if (isWorkerPidAlive(port)) {
      const retryAttempts = Math.min(Math.max(rounds, 1), 4);
      for (let i = 0; i < retryAttempts; i++) {
        await new Promise((r) => setTimeout(r, 600));
        if (await probeWorkerHealth(port, 2000)) {
          hungWorkerFailureTrackerByPort.delete(port);
          return true;
        }
      }
      const curPid = readWorkerPidFromPidFile(port);
      const nowFailure = Date.now();
      const prevTrack = hungWorkerFailureTrackerByPort.get(port);
      const track =
        prevTrack && prevTrack.pid === curPid
          ? { pid: curPid, firstAt: prevTrack.firstAt, count: prevTrack.count + 1 }
          : { pid: curPid, firstAt: nowFailure, count: 1 };
      hungWorkerFailureTrackerByPort.set(port, track);
      if (track.count >= 3 && nowFailure - track.firstAt >= 30_000) {
        hungWorkerFailureTrackerByPort.delete(port);
        if (!tryKillConfirmedWedgedWorkerPid(port)) {
          return false;
        }
      } else {
        return false;
      }
    } else {
      hungWorkerFailureTrackerByPort.delete(port);
    }

    const now = Date.now();
    if (now - lastSpawnAttemptAt < 15_000) {
      for (let i = 0; i < Math.min(rounds, 10); i++) {
        await new Promise((r) => setTimeout(r, 250));
        if (await probeWorkerHealth(port, 1500)) return true;
      }
      return false;
    }
    lastSpawnAttemptAt = now;

    const scriptPath = resolveWorkerDaemonScriptPath();
    if (!scriptPath) return false;

    const exePath = resolveElectronBinaryForWorker();
    const os = require("node:os");
    const winShellCandidate = path.resolve(__dirname, "..", "..", "..", "scripts", "lib", "win-shell-env.cjs");
    const fallbackWinShell = "E:\\Dev\\Tool\\scripts\\lib\\win-shell-env.cjs";
    const winShellPath = fs.existsSync(winShellCandidate)
      ? winShellCandidate
      : fs.existsSync(fallbackWinShell)
        ? fallbackWinShell
        : "";
    let winShell = null;
    try {
      if (winShellPath) winShell = require(winShellPath);
    } catch {
      winShell = null;
    }
    const operatorBaseEnv =
      winShell && typeof winShell.resolveRealOperatorHomeEnv === "function"
        ? winShell.resolveRealOperatorHomeEnv(process.env)
        : process.env;
    const childEnv = {
      ...operatorBaseEnv,
      ELECTRON_RUN_AS_NODE: "1",
      STEALTH_ENABLE_SPLIT_WORKER_6004: "1",
      STEALTH_API_PORT: String(port),
      STEALTH_AGENT_WORKER_PORT: String(port),
      STEALTH_AGENT_WORKER: "1",
      STEALTH_AGENT_SMOKE: "1",
      STEALTH_HEADLESS_SMOKE: "1",
    };
    try {
      if (winShell) {
        const launchOpts = {
          command: exePath,
          args: [scriptPath],
          cwd: path.dirname(scriptPath),
          pidFile: path.join(os.tmpdir(), `stealth-agent-worker-${port}-spawn.pid`),
          logFile: path.join(os.tmpdir(), `stealth-agent-worker-${port}.log`),
          env: childEnv,
        };
        if (typeof winShell.startHiddenDetachedProcessAsync === "function") {
          await winShell.startHiddenDetachedProcessAsync(launchOpts);
        } else if (typeof winShell.startHiddenDetachedProcess === "function") {
          winShell.startHiddenDetachedProcess(launchOpts);
        }
      } else {
        const rawCwd = path.resolve(__dirname, "..", "..");
        const safeCwd =
          /\.asar(?:[\\/]|$)/i.test(rawCwd) || !fs.existsSync(rawCwd) || !fs.statSync(rawCwd).isDirectory()
            ? path.dirname(exePath)
            : rawCwd;
        const child = spawn(exePath, [scriptPath], {
          cwd: safeCwd,
          detached: process.platform !== "win32",
          stdio: "ignore",
          windowsHide: true,
          env: childEnv,
        });
        child.on("error", () => {});
        child.unref();
      }
    } catch {
      return false;
    }

    for (let i = 0; i < rounds; i++) {
      await new Promise((r) => setTimeout(r, 250));
      if (await probeWorkerHealth(port, 1000)) return true;
    }
    return false;
  })();

  inFlightStartByPort.set(port, startPromise);
  try {
    return await startPromise;
  } finally {
    if (inFlightStartByPort.get(port) === startPromise) {
      inFlightStartByPort.delete(port);
    }
  }
}

function extractTargetProfileId({ urlPath, params, body }) {
  if (
    Array.isArray(params) &&
    params[1] &&
    /^\/api\/profiles\/([^/]+)\/(open|launch|close|cdp)$/.test(urlPath)
  ) {
    try {
      return decodeURIComponent(params[1]);
    } catch {
      return String(params[1]);
    }
  }
  if (body && typeof body === "object") {
    const candidate = body.profileId ?? body.id ?? body.payload?.profileId;
    if (candidate !== undefined && candidate !== null && String(candidate).trim()) {
      return String(candidate).trim();
    }
  }
  return "";
}

function shouldOffloadAgentRequestToWorker({
  apiPort,
  agentSmoke,
  method,
  urlPath,
  params,
  body,
  sessionManager,
}) {
  if (process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 !== "1") return false;
  const isExplicitHeadlessAgentCall = Boolean(
    body && typeof body === "object" && (body.headless === true || body.shadowLane === true),
  );
  if (!agentSmoke && !isExplicitHeadlessAgentCall) return false;
  if (process.env.STEALTH_AGENT_WORKER === "1") return false;
  if (Number(apiPort) !== 6003) return false;

  // Read-only /api/profiles list queries are served directly by :6003 local SQLite WAL so UI/agent
  // catalog lookups never stall behind :6004 worker startup or browser launches.
  const isGetOffloadRoute =
    method === "GET" &&
    /^\/api\/profiles\/[^/]+\/cdp$/.test(urlPath);
  if (method !== "POST" && !isGetOffloadRoute) return false;

  const isOffloadRoute =
    isGetOffloadRoute ||
    urlPath === "/api/profiles/open" ||
    urlPath === "/api/automation/open-url" ||
    urlPath === "/api/jobs" ||
    /^\/api\/profiles\/[^/]+\/(open|launch|close|cdp)$/.test(urlPath);

  if (!isOffloadRoute) return false;

  // Standing order guard (2026-10-22): never offload a profile that is already open on :6003
  // (especially User Headed profiles). Let :6003 handle it via its deferred-user-headed queue.
  const targetProfileId = extractTargetProfileId({ urlPath, params, body });
  if (targetProfileId && sessionManager) {
    try {
      const hasLocalSession =
        typeof sessionManager.isRunning === "function"
          ? Boolean(sessionManager.isRunning(targetProfileId))
          : typeof sessionManager.getSession === "function"
            ? Boolean(sessionManager.getSession(targetProfileId))
            : Boolean(sessionManager.sessions?.get?.(targetProfileId));
      const hasInteractiveHeaded =
        typeof sessionManager.isUserInteractiveSession === "function" &&
        Boolean(sessionManager.isUserInteractiveSession(targetProfileId));
      if (hasLocalSession || hasInteractiveHeaded) return false;
    } catch {
      /* ignore lookup failure */
    }
  }
  return true;
}

function proxyRequestToWorker({ req, res, urlPath, query, body, port = DEFAULT_WORKER_PORT }) {
  return new Promise((resolve) => {
    const qs = query && query.toString() ? `?${query.toString()}` : "";
    const isGet = String(req.method || "").toUpperCase() === "GET";
    const payload = isGet ? "" : JSON.stringify(body || {});
    const headers = {
      "X-Stealth-Agent-Smoke": "1",
      ...(isGet
        ? {}
        : {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(payload),
          }),
    };
    if (req.headers.authorization) headers.Authorization = req.headers.authorization;
    if (req.headers["x-api-token"]) headers["X-Api-Token"] = req.headers["x-api-token"];
    const forwardedCaller =
      req.headers["x-stealth-caller-id"] ||
      req.headers["x-agent-caller"] ||
      req.headers["x-daemon-id"];
    if (forwardedCaller) headers["X-Stealth-Caller-Id"] = String(forwardedCaller);

    const proxyReq = http.request(
      {
        hostname: WORKER_HOST,
        port,
        path: `${urlPath}${qs}`,
        method: req.method || "POST",
        headers,
        timeout: 45000,
      },
      (proxyRes) => {
        let respBody = "";
        proxyRes.on("data", (chunk) => (respBody += chunk));
        proxyRes.on("end", () => {
          const status = proxyRes.statusCode || 200;
          if (status >= 500) {
            workerHealthyCacheByPort.set(port, { ok: false, checkedAt: Date.now() });
            resolve(false);
            return;
          }
          try {
            res.writeHead(status, {
              "Content-Type": proxyRes.headers["content-type"] || "application/json",
              "Access-Control-Allow-Origin": "*",
              "X-Stealth-Offloaded-Worker": String(port),
            });
            res.end(respBody);
            resolve(true);
          } catch {
            resolve(false);
          }
        });
      },
    );

    proxyReq.on("timeout", () => {
      proxyReq.destroy();
      resolve(false);
    });
    proxyReq.on("error", () => {
      workerHealthyCacheByPort.set(port, { ok: false, checkedAt: Date.now() });
      resolve(false);
    });

    if (!isGet && payload) {
      proxyReq.write(payload);
    }
    proxyReq.end();
  });
}

module.exports = {
  DEFAULT_WORKER_PORT,
  isP0003InstallLocked,
  probeWorkerHealth,
  tryKillConfirmedWedgedWorkerPid,
  ensureAgentWorkerDaemonRunning,
  shouldOffloadAgentRequestToWorker,
  proxyRequestToWorker,
};
