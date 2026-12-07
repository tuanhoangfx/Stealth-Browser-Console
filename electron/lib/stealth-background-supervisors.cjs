"use strict";
/**
 * Out-of-process background supervisor daemon (`ELECTRON_RUN_AS_NODE=1`) for P0003.
 * Keeps Android Hotplug Watchdog, Mobile Farm Core Daemons, and Tailscale Peer Proxy
 * supervision completely off the Electron Main process event loop (mirroring P0010 host/server separation).
 */
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

try {
  require("./ensure-packaged-module-paths.cjs");
} catch {
  /* ignore */
}

const DEFAULT_API_PORT = Number(process.env.STEALTH_API_PORT || 6003) || 6003;
const EXPECTED_PEER_PROXY_VERSION = 2;
const ELECTRON_DIR = path.resolve(__dirname, "..");

function resolveWorkspaceScript(relPath) {
  const candidates = [
    path.resolve(ELECTRON_DIR, "..", "..", relPath),
    path.join("E:\\Dev\\Tool", relPath),
  ];
  return (
    candidates.find((p) => {
      try {
        return fs.existsSync(p);
      } catch {
        return false;
      }
    }) || ""
  );
}

let androidWatchdogStarted = false;
let androidWatchdogTimer = null;

async function ensureLocalAndroidWatchdog() {
  if (androidWatchdogStarted) return true;
  try {
    const { loadAndroidStealthBridge } = require(path.join(ELECTRON_DIR, "lib", "android-bridge-loader.cjs"));
    const bridge = await loadAndroidStealthBridge(ELECTRON_DIR);
    if (bridge && typeof bridge.startMobileHotplugWatcher === "function") {
      const res = await bridge
        .startMobileHotplugWatcher({
          intervalMs: 60_000,
          hardwareWatchdogIntervalMs: 5 * 60_000,
          autoProvision: false,
        })
        .catch(() => null);
      if (res?.running) {
        androidWatchdogStarted = true;
        if (androidWatchdogTimer) {
          clearInterval(androidWatchdogTimer);
          androidWatchdogTimer = null;
        }
        return true;
      }
    }
  } catch {
    /* ignore when bridge unavailable */
  }
  return false;
}

let mobileDaemonsSweepBusy = false;

async function ensureLocalMobileFarmDaemons() {
  if (mobileDaemonsSweepBusy) return;
  mobileDaemonsSweepBusy = true;
  try {
    const { ensureCoreMobileFarmDaemonsRunningAsync } = require(
      path.join(ELECTRON_DIR, "lib", "mobile-farm-execution-board.cjs"),
    );
    const res = await ensureCoreMobileFarmDaemonsRunningAsync({ cooldownMs: 120_000 });
    if (Array.isArray(res?.started) && res.started.length > 0) {
      console.log(`[SupervisorChild] Auto-restarted Mobile Farm daemons: ${res.started.join(", ")}`);
    }
  } catch (err) {
    console.warn(`[SupervisorChild] Mobile Farm daemon supervisor error: ${err?.message || err}`);
  } finally {
    mobileDaemonsSweepBusy = false;
  }
}

function probePeerProxyHealth(host, port) {
  return new Promise((resolve) => {
    const req = http.request(
      { hostname: host, port, path: "/api/health", method: "GET", timeout: 1_200 },
      (r) => {
        let raw = "";
        r.on("data", (c) => (raw += c));
        r.on("end", () => {
          try {
            const parsed = JSON.parse(raw);
            resolve({
              ok: r.statusCode === 200 && Boolean(parsed?.ok),
              proxyVersion: Number(parsed?.proxyVersion || 0),
            });
          } catch {
            resolve({ ok: r.statusCode === 200 && raw.includes('"ok":true'), proxyVersion: 0 });
          }
        });
      },
    );
    req.on("timeout", () => {
      req.destroy();
      resolve({ ok: false, proxyVersion: 0 });
    });
    req.on("error", () => resolve({ ok: false, proxyVersion: 0 }));
    req.end();
  });
}

function triggerPeerProxyReload(host, port, peerToken) {
  return new Promise((resolve) => {
    const req = http.request(
      {
        hostname: host,
        port,
        path: "/_proxy/reload",
        method: "POST",
        timeout: 1_500,
        headers: peerToken
          ? { "X-Stealth-Peer-Token": peerToken, Authorization: `Bearer ${peerToken}` }
          : {},
      },
      (r) => {
        r.resume();
        r.on("end", () => resolve(r.statusCode === 200));
      },
    );
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
    req.on("error", () => resolve(false));
    req.end();
  });
}

async function ensureLocalTailscalePeerProxy() {
  try {
    const proxyHost = String(process.env.P0003_STEALTH_PROXY_HOST || "100.64.234.45").trim();
    const proxyPort = Number(process.env.P0003_STEALTH_PROXY_PORT || DEFAULT_API_PORT) || DEFAULT_API_PORT;
    const readEnvLib = resolveWorkspaceScript("scripts\\lib\\read-env-file.cjs");
    const winShellLib = resolveWorkspaceScript("scripts\\lib\\win-shell-env.cjs");
    const proxyScript = resolveWorkspaceScript("scripts\\p0003-stealth-tailscale-proxy.mjs");
    if (!winShellLib || !proxyScript) return false;
    const devRoot = path.resolve(path.dirname(proxyScript), "..", "..", "..");
    let peerTok = String(process.env.P0003_STEALTH_PEER_TOKEN || process.env.STEALTH_API_TOKEN || "").trim();
    if (!peerTok && readEnvLib) {
      try {
        const { readSharedEnv } = require(readEnvLib);
        const sharedEnv = readSharedEnv(devRoot);
        peerTok = String(sharedEnv.P0003_STEALTH_PEER_TOKEN || sharedEnv.STEALTH_API_TOKEN || "").trim();
      } catch {
        /* ignore */
      }
    }
    const health = await probePeerProxyHealth(proxyHost, proxyPort);
    if (health.ok) {
      if (health.proxyVersion > 0 && health.proxyVersion < EXPECTED_PEER_PROXY_VERSION && peerTok) {
        await triggerPeerProxyReload(proxyHost, proxyPort, peerTok).catch(() => {});
      }
      return true;
    }
    if (!peerTok && process.env.P0003_STEALTH_PROXY_ALLOW_OPEN !== "1") return false;
    const { resolveNodeExe, startHiddenDetachedProcessAsync } = require(winShellLib);
    const nodeCui = resolveNodeExe();
    await startHiddenDetachedProcessAsync(nodeCui, [proxyScript], {
      cwd: devRoot,
      logFile: path.join(devRoot, ".cache", "p0003-stealth-tailscale-proxy.log"),
    });
    return true;
  } catch {
    return false;
  }
}

if (require.main === module) {
  if (process.env.STEALTH_DISABLE_ANDROID_WATCHDOG !== "1") {
    setTimeout(() => void ensureLocalAndroidWatchdog(), 12_000);
    androidWatchdogTimer = setInterval(() => void ensureLocalAndroidWatchdog(), 5 * 60_000);
  }
  if (process.env.STEALTH_DISABLE_MOBILE_DAEMONS !== "1") {
    setTimeout(() => void ensureLocalMobileFarmDaemons(), 15_000);
    setInterval(() => void ensureLocalMobileFarmDaemons(), 90_000);
  }
  if (process.env.STEALTH_DISABLE_PEER_PROXY !== "1") {
    setTimeout(() => void ensureLocalTailscalePeerProxy(), 3_000);
    setInterval(() => void ensureLocalTailscalePeerProxy(), 5 * 60_000);
  }
  process.on("SIGTERM", () => process.exit(0));
  process.on("SIGINT", () => process.exit(0));
}

module.exports = {
  ensureLocalAndroidWatchdog,
  ensureLocalMobileFarmDaemons,
  ensureLocalTailscalePeerProxy,
};
