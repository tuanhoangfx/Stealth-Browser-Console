"use strict";
/**
 * Off-main-thread Worker Threads runner for heavy Win32 native scans & guard checks.
 * Keeps Electron Main's event loop free of CreateToolhelp32Snapshot / NtQueryInformationProcess sweeps.
 */
const fs = require("node:fs");
const path = require("node:path");
const { parentPort } = require("node:worker_threads");

function isPidAliveWinWorker(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === "EPERM");
  }
}

function ensureP0002BulkWorkersRunningOffMain() {
  if (
    process.env.STEALTH_PAUSE_BULK_WORKERS === "1" ||
    process.env.STEALTH_AGENT_WORKER === "1"
  ) {
    return [];
  }
  const restarted = [];
  const p0002Root = "E:\\Dev\\Tool\\P0002-Social-Hub";
  const nodeCuiExe = "E:\\Dev\\.tools\\node-v22\\node.exe";
  const nodewExe = "E:\\Dev\\.tools\\nodew.exe";
  const workerExe = fs.existsSync(nodeCuiExe) ? nodeCuiExe : nodewExe;
  if (!fs.existsSync(p0002Root) || !fs.existsSync(workerExe)) return restarted;
  try {
    const ctrlPath = "E:\\Dev\\Tool\\.ship\\daemon-operator-control.json";
    if (fs.existsSync(ctrlPath)) {
      const ctrl = JSON.parse(fs.readFileSync(ctrlPath, "utf8") || "{}");
      if (ctrl && (ctrl.paused === true || ctrl.pauseAllBulkWorkers === true)) return restarted;
      const jobsCtrl = ctrl?.jobs || {};
      if (
        jobsCtrl["gmail-daemon"]?.paused &&
        jobsCtrl["outlook-daemon"]?.paused &&
        jobsCtrl["services-daemon"]?.paused
      ) {
        return restarted;
      }
    }
    const supPath = "E:\\Dev\\Tool\\P0004-Tool-Hub\\data\\farm-supervisor.json";
    if (fs.existsSync(supPath)) {
      const sup = JSON.parse(fs.readFileSync(supPath, "utf8") || "{}");
      if (sup && sup.enabled === false) return restarted;
      const jobCfg = Array.isArray(sup?.jobs)
        ? sup.jobs.find((j) => j && j.id === "continuous-check-mail-worker")
        : null;
      if (jobCfg && jobCfg.autoResume === false) return restarted;
    }
  } catch {
    /* ignore */
  }
  const spawnDetachedHidden = (() => {
    try {
      const wsShell = path.resolve("E:\\Dev\\Tool\\scripts\\lib\\win-shell-env.cjs");
      if (fs.existsSync(wsShell)) {
        const { startHiddenDetachedProcess } = require(wsShell);
        if (typeof startHiddenDetachedProcess === "function") {
          return (cmd, args, cwd, logFile) =>
            startHiddenDetachedProcess({ command: cmd, args, cwd, logFile });
        }
      }
    } catch {
      /* fall through to direct spawn */
    }
    try {
      const { spawn } = require("node:child_process");
      const preloadPath = "E:\\Dev\\Tool\\scripts\\lib\\preload-windows-hide.cjs";
      return (cmd, args, cwd, logFile) => {
        const out = fs.openSync(logFile, "a");
        try {
          const fullArgs =
            process.platform === "win32" &&
            /(?:^|[\\/])node\.exe$/i.test(String(cmd || "")) &&
            fs.existsSync(preloadPath)
              ? ["--require", preloadPath, ...args]
              : args;
          const child = spawn(cmd, fullArgs, {
            cwd,
            detached: process.platform !== "win32",
            windowsHide: true,
            stdio: ["ignore", out, out],
          });
          child.unref();
        } finally {
          fs.closeSync(out);
        }
      };
    } catch {
      return null;
    }
  })();
  if (typeof spawnDetachedHidden !== "function") return restarted;

  const jobs = [
    {
      name: "fb-100-check-mail",
      statusFiles: [
        path.join(p0002Root, ".continuous-check-mail-worker.state.json"),
        path.join(p0002Root, "data", "check-mail-fb-worker-status.json"),
      ],
      scriptFile: path.join(p0002Root, "scripts", "continuous-check-mail-worker.mjs"),
      args: ["--concurrency=4", "--interval-sec=20"],
      logFile: path.join(p0002Root, "data", "logs", "continuous-check-mail-worker.log"),
    },
  ];
  for (const job of jobs) {
    if (!fs.existsSync(job.scriptFile)) continue;
    try {
      let alive = false;
      let explicitlyPaused = false;
      for (const statusFile of job.statusFiles) {
        if (!fs.existsSync(statusFile)) continue;
        try {
          const st = JSON.parse(fs.readFileSync(statusFile, "utf8") || "{}");
          if (st?.paused === true) {
            explicitlyPaused = true;
            break;
          }
          const pid = Number(st?.pid || 0);
          const updatedMs = st?.updatedAt ? Date.parse(st.updatedAt) : 0;
          if (pid > 0 && isPidAliveWinWorker(pid)) {
            alive = true;
            break;
          }
          if (updatedMs > 0 && Date.now() - updatedMs < 90_000) {
            alive = true;
            break;
          }
        } catch {
          /* ignore malformed status file */
        }
      }
      if (explicitlyPaused) continue;
      if (!alive) {
        fs.mkdirSync(path.dirname(job.logFile), { recursive: true });
        spawnDetachedHidden(workerExe, [job.scriptFile, ...job.args], p0002Root, job.logFile);
        restarted.push(job.name);
      }
    } catch {
      /* ignore */
    }
  }
  return restarted;
}

if (parentPort) {
  parentPort.on("message", (msg) => {
    const id = msg?.id;
    try {
      if (msg?.kind === "guard-sweep") {
        const orphan = require("./profile-browser-orphan.cjs");
        if (msg.runBulkWorkers && !msg.skipBulkWorkers) {
          ensureP0002BulkWorkersRunningOffMain();
        }
        if (msg.runOrphanReap && typeof orphan.reapOrphanAdbScrcpyProcessesNative === "function") {
          orphan.reapOrphanAdbScrcpyProcessesNative();
        }
        let treeStats = null;
        if (
          Array.isArray(msg.headlessSessions) &&
          msg.headlessSessions.length > 0 &&
          typeof orphan.measureHeadlessChromeSessionTreesMbNative === "function"
        ) {
          const res = orphan.measureHeadlessChromeSessionTreesMbNative(msg.headlessSessions);
          if (res && typeof res.totalMb === "number") {
            treeStats = {
              totalMb: res.totalMb,
              resolvedSessionCount: Number(res.resolvedSessionCount || 0),
              bySessionEntries:
                res.bySessionKey instanceof Map ? Array.from(res.bySessionKey.entries()) : [],
            };
          }
        }
        let untrackedRes = null;
        if (
          msg.runUntrackedReap &&
          msg.untrackedArgs &&
          typeof orphan.reapUntrackedHeadlessBrowsersNative === "function"
        ) {
          untrackedRes = orphan.reapUntrackedHeadlessBrowsersNative(msg.untrackedArgs);
        }
        parentPort.postMessage({ id, ok: true, treeStats, untrackedRes });
        return;
      }
      parentPort.postMessage({ id, ok: false, error: "unknown_worker_kind" });
    } catch (err) {
      parentPort.postMessage({
        id,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });
}
