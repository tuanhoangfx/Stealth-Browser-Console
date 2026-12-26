"use strict";
/**
 * BrowserHub API Server — cấp CDP/profile/automation cho các tool trong workspace.
 * Port: 6003 (bind 127.0.0.1).
 *
 * Dispatcher mỏng: auth → match route registry (api-routes.cjs) → handler.
 * Thêm endpoint = thêm descriptor trong api-routes.cjs / automation/plugins.cjs.
 */
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let _stealthBridgePromise = null;
let _cachedStealthBridge = null;
function getStealthBridge() {
  if (_cachedStealthBridge) return Promise.resolve(_cachedStealthBridge);
  if (!_stealthBridgePromise) {
    const { resolveElectronLibScript } = require("./lib/powershell-exec.cjs");
    const bridgePath = pathToFileURL(
      resolveElectronLibScript("desktop-runtime-bridge.mjs", path.join(__dirname, "lib")),
    ).href;
    _stealthBridgePromise = import(bridgePath)
      .then((mod) => {
        _cachedStealthBridge = mod.createSovereignRuntimeBridge({
          productRoot: path.resolve(__dirname, ".."),
          homeDirName: ".stealth_console",
        });
        return _cachedStealthBridge;
      })
      .catch(() => null);
  }
  return _stealthBridgePromise;
}

const { checkAuth, getConfiguredToken } = require("./lib/api-auth.cjs");
const { JobQueue } = require("./lib/job-queue.cjs");
const { buildRoutes } = require("./api-routes.cjs");
const {
  collectMobileFarmExecutionBoard,
  controlMobileFarmDaemonAsync,
} = require("./lib/mobile-farm-execution-board.cjs");
const { getS9SlotLabels, updateS9SlotLabel } = require("./lib/s9-slot-labels.cjs");
const {
  runWithAgentSmokeRequest,
  parseAgentSmokeFlag,
  parseAgentCallerId,
} = require("./lib/agent-smoke-context.cjs");
const { onStealthLiveSyncEvent } = require("./lib/stealth-multiplatform-sync.cjs");
const {
  ensureAgentWorkerDaemonRunning,
  shouldOffloadAgentRequestToWorker,
  proxyRequestToWorker,
} = require("./lib/agent-worker-proxy.cjs");
const { verifyPackagedRuntime } = require("./lib/packaged-runtime-check.cjs");

const HEALTH_RUNTIME_CACHE_TTL_MS = 15_000;
let cachedRuntimeVerify = { value: null, at: 0 };

function buildHealthPayload({
  apiPort = DEFAULT_API_PORT,
  authRequired = false,
  verifyRuntime,
} = {}) {
  const customVerify = typeof verifyRuntime === "function";
  const verifier = customVerify ? verifyRuntime : verifyPackagedRuntime;
  const now = Date.now();
  let packagedRuntime = !customVerify && cachedRuntimeVerify.value && now - cachedRuntimeVerify.at < HEALTH_RUNTIME_CACHE_TTL_MS
    ? cachedRuntimeVerify.value
    : null;
  if (!packagedRuntime) {
    try {
      packagedRuntime = verifier();
      if (!customVerify) cachedRuntimeVerify = { value: packagedRuntime, at: now };
    } catch (err) {
      packagedRuntime = {
        ok: false,
        isPackaged: false,
        missing: [],
        root: "",
        cloakbrowserUnpacked: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }
  let runtimeTelemetry = null;
  let vaultHealth = null;
  try {
    const { getCloakGeoipTelemetry } = require("./engine/cloak-browser-engine.cjs");
    const { getNativeScanTelemetry } = require("./lib/profile-browser-orphan.cjs");
    runtimeTelemetry = {
      geoip: typeof getCloakGeoipTelemetry === "function" ? getCloakGeoipTelemetry() : null,
      nativeScan: typeof getNativeScanTelemetry === "function" ? getNativeScanTelemetry() : null,
    };
  } catch {
    /* non-fatal */
  }
  try {
    const { getVaultHealthTelemetry } = require("./lib/profile-cookie-guard.cjs");
    vaultHealth = getVaultHealthTelemetry();
  } catch {
    /* non-fatal */
  }
  return {
    ok: true,
    product: "P0003",
    apiPort,
    pid: process.pid,
    uptimeSec: Math.round(process.uptime()),
    authRequired: Boolean(authRequired),
    authTelemetry: _cachedStealthBridge?.readHubAuthTelemetry ? _cachedStealthBridge.readHubAuthTelemetry() : null,
    features: ["cdp", "jobs", "plugins", "live-events"],
    packagedRuntime,
    ...(runtimeTelemetry ? { runtimeTelemetry } : {}),
    ...(vaultHealth ? { vaultHealth } : {}),
  };
}

const DEFAULT_API_PORT = 6003;
const API_HOST = "127.0.0.1";
const MAX_BODY_BYTES = 16 * 1024 * 1024;
const BODY_READ_TIMEOUT_MS = 30_000;

function abortRequestStreamAfterReply(req) {
  try {
    if (typeof req.pause === "function") req.pause();
  } catch {
    /* ignore */
  }
  const destroyReq = () => {
    try {
      if (typeof req.destroy === "function" && !req.destroyed) req.destroy();
    } catch {
      /* ignore */
    }
  };
  const res = req?.res || req?.socket?._httpMessage;
  if (res && typeof res.once === "function" && !res.writableEnded) {
    res.once("finish", destroyReq);
    const fallback = setTimeout(destroyReq, 1000);
    if (typeof fallback.unref === "function") fallback.unref();
  } else {
    destroyReq();
  }
}

function readBody(req, { maxBytes = MAX_BODY_BYTES, timeoutMs = BODY_READ_TIMEOUT_MS } = {}) {
  if (req && req.__stealthReadBodyPromise) {
    return req.__stealthReadBodyPromise;
  }
  const promise = new Promise((resolve, reject) => {
    const contentLength = Number(req?.headers?.["content-length"]);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      abortRequestStreamAfterReply(req);
      const err = new Error(`Request body exceeds limit (${maxBytes} bytes)`);
      err.statusCode = 413;
      reject(err);
      return;
    }

    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    const cleanup = () => {
      clearTimeout(timer);
    };

    const fail = (message, statusCode) => {
      if (settled) return;
      settled = true;
      cleanup();
      chunks.length = 0;
      abortRequestStreamAfterReply(req);
      const err = new Error(message);
      err.statusCode = statusCode;
      reject(err);
    };

    const timer = setTimeout(() => {
      fail(`Request body read timed out after ${timeoutMs}ms`, 408);
    }, timeoutMs);
    if (typeof timer.unref === "function") timer.unref();

    req.on("data", (chunk) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        fail(`Request body exceeds limit (${maxBytes} bytes)`, 413);
        return;
      }
      chunks.push(buf);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      cleanup();
      const raw = chunks.length > 0 ? Buffer.concat(chunks).toString("utf8") : "";
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on("error", () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({});
    });
  });
  if (req) req.__stealthReadBodyPromise = promise;
  return promise;
}

function sendJson(res, statusCode, data) {
  if (res.writableEnded || res.destroyed) return;
  const body = JSON.stringify(data);
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  };
  if (statusCode === 413 || statusCode === 408) {
    headers.Connection = "close";
  }
  res.writeHead(statusCode, headers);
  res.end(body);
}

function sendRawJsonBuffer(res, statusCode, buf) {
  if (res.writableEnded || res.destroyed) return;
  const bodyBuf = Buffer.isBuffer(buf) ? buf : Buffer.from(String(buf || ""), "utf8");
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Content-Length": bodyBuf.length,
  };
  if (statusCode === 413 || statusCode === 408) {
    headers.Connection = "close";
  }
  res.writeHead(statusCode, headers);
  res.end(bodyBuf);
}

function sendSse(res) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Private-Network": "true",
    Connection: "keep-alive"
  });
  return {
    send(data) { res.write(`data: ${JSON.stringify(data)}\n\n`); },
    end() { res.end(); }
  };
}

const send = { json: sendJson, rawJsonBuffer: sendRawJsonBuffer, sse: sendSse };

function startApiServer({ sessionManager, profileService, userDataRoot = "", port }) {
  const API_PORT = Number(port) || Number(process.env.STEALTH_API_PORT) || DEFAULT_API_PORT;
  const concurrency = Number(process.env.STEALTH_JOB_CONCURRENCY) || 1;
  const jobQueue = new JobQueue({ concurrency });

  let routes = [];
  let util = {};
  let healthCache = { at: 0, buf: null };
  const HEALTH_RESPONSE_CACHE_MS = 1_500;
  const services = {
    sessionManager,
    profileService,
    jobQueue,
    userDataRoot,
    send,
    rebuildRoutes() {
      const freshBuildRoutes = require("./api-routes.cjs").buildRoutes;
      const built = freshBuildRoutes(services);
      routes = built.routes;
      util = built.util;
      return routes.length;
    },
  };
  services.rebuildRoutes();
  void getStealthBridge();

  // Auto-Sync Cookie on PC Close (`ok 3`): push updated PC cookies to Mobile Vault when a browser session closes
  try {
    onStealthLiveSyncEvent(async (payload) => {
      try {
        const rawCode = String(payload?.profileCode || payload?.browser || payload?.profileName || "").trim();
        const m = /(\d{4})/.exec(rawCode);
        if (!m) return;
        const code = m[1];
        const path = require("node:path");
        const fs = require("node:fs");
        const { loadAndroidStealthBridge } = require("./lib/android-bridge-loader.cjs");
        const bridge = await loadAndroidStealthBridge(__dirname);
        if (!bridge) return;
        const identityFile = path.join(bridge.MOBILE_VAULT_ROOT, `${code}.identity.json`);
        if (!fs.existsSync(identityFile)) return;
        const prefFile = path.join(bridge.MOBILE_VAULT_ROOT, "auto-sync-prefs.json");
        let autoSync = false;
        if (fs.existsSync(prefFile)) {
          const prefs = JSON.parse(fs.readFileSync(prefFile, "utf8")) || {};
          if (prefs[code] !== undefined) autoSync = Boolean(prefs[code]);
        }
        if (autoSync) {
          await bridge.pushBrowserCookiesToMobileDevice(code).catch(() => undefined);
        }
      } catch {
        /* ignore background sync errors */
      }
    });
  } catch {
    /* ignore */
  }

  const server = http.createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, PATCH",
        "Access-Control-Allow-Headers":
          "Content-Type, Authorization, X-Api-Token, X-Stealth-Agent-Smoke, X-Stealth-Console-UI",
        "Access-Control-Allow-Private-Network": "true",
      });
      res.end();
      return;
    }

    let urlPath;
    let query = new URLSearchParams();
    try {
      const parsed = new URL(req.url ?? "/", "http://localhost");
      urlPath = parsed.pathname;
      query = parsed.searchParams;
    } catch {
      urlPath = "/";
    }

    // GET /api/health — delegate to hot-reloadable system.health route when available so hot-patches update /api/health zero-restart.
    if (req.method === "GET" && urlPath === "/api/health") {
      const nowHealth = Date.now();
      if (
        !process.env.NODE_TEST_CONTEXT &&
        process.env.STEALTH_AGENT_WORKER !== "1" &&
        healthCache.buf &&
        nowHealth - healthCache.at < HEALTH_RESPONSE_CACHE_MS
      ) {
        return sendRawJsonBuffer(res, 200, healthCache.buf);
      }
      void getStealthBridge();
      let cursorPt = null;
      try {
        const { screen } = require("electron");
        if (screen && typeof screen.getCursorScreenPoint === "function") {
          cursorPt = screen.getCursorScreenPoint();
        }
      } catch {
        /* standalone node worker has no electron screen */
      }
      const basePayload = {
        ...buildHealthPayload({
          apiPort: API_PORT,
          authRequired: Boolean(getConfiguredToken()),
        }),
        ...(cursorPt ? { cursorPt } : {}),
      };
      const healthRoute = routes.find(
        (r) =>
          r?.method === "GET" &&
          (typeof r?.pattern?.test === "function" ? r.pattern.test("/api/health") : r?.path === "/api/health"),
      );
      if (healthRoute && typeof healthRoute.handler === "function") {
        let capturedPayload = null;
        const captureSend = {
          ...send,
          json(targetRes, statusCode, data) {
            if (statusCode === 200 && data && typeof data === "object") capturedPayload = data;
            return send.json(targetRes, statusCode, data);
          },
        };
        const result = healthRoute.handler({
          req,
          res,
          urlPath,
          params: ["/api/health"],
          query,
          body: basePayload,
          send: captureSend,
          util,
          services,
        });
        if (capturedPayload && !process.env.NODE_TEST_CONTEXT && process.env.STEALTH_AGENT_WORKER !== "1") {
          try {
            healthCache = { at: Date.now(), buf: Buffer.from(JSON.stringify(capturedPayload), "utf8") };
          } catch {
            /* ignore cache serialize error */
          }
        }
        return result;
      }
      if (!process.env.NODE_TEST_CONTEXT && process.env.STEALTH_AGENT_WORKER !== "1") {
        try {
          healthCache = { at: Date.now(), buf: Buffer.from(JSON.stringify(basePayload), "utf8") };
        } catch {
          /* ignore */
        }
      }
      return sendJson(res, 200, basePayload);
    }

    if (urlPath === "/api/hub-auth/telemetry" && (req.method === "GET" || req.method === "POST")) {
      const bridge = await getStealthBridge();
      if (req.method === "GET") {
        return sendJson(res, 200, {
          ok: true,
          telemetry: bridge?.readHubAuthTelemetry ? bridge.readHubAuthTelemetry() : null,
        });
      }
      const body = await readBody(req).catch(() => ({}));
      const saved = bridge?.saveHubAuthTelemetry ? bridge.saveHubAuthTelemetry(body) : null;
      return sendJson(res, 200, { ok: true, telemetry: saved });
    }

    // GET /api/stealth/live-events — Real-time SSE stream (`ok 3`) for P0020 2FA Manager (<100ms sync).
    if (req.method === "GET" && urlPath === "/api/stealth/live-events") {
      const sse = sendSse(res);
      sse.send({ type: "connected", product: "P0003", timestamp: new Date().toISOString() });
      const unsub = onStealthLiveSyncEvent((payload) => {
        try {
          sse.send({ type: "stealth-sync", ...payload });
        } catch {
          /* ignore */
        }
      });
      const heartbeat = setInterval(() => {
        try {
          res.write(": ping\n\n");
        } catch {
          /* ignore */
        }
      }, 25000);
      if (typeof heartbeat.unref === "function") heartbeat.unref();
      req.on("close", () => {
        unsub();
        clearInterval(heartbeat);
      });
      return;
    }

    // Mobile Stealth Bridge direct fallback on :6003 / :6004 (`📱 Android` tab in P0003)
    if (urlPath.startsWith("/api/mobile-stealth/") || urlPath === "/api/android-vault/slot-labels") {
      try {
        if (req.method === "GET" && urlPath === "/api/mobile-stealth/execution-board") {
          return sendJson(res, 200, collectMobileFarmExecutionBoard());
        }
        if (req.method === "POST" && urlPath === "/api/mobile-stealth/daemon-control") {
          const body = await readBody(req);
          const out = await controlMobileFarmDaemonAsync({
            daemonId: body?.daemonId,
            action: body?.action || "start",
          });
          if (out?.ok) {
            try {
              const { emitStealthLiveSyncEvent } = require("./lib/multiplatform-sync/service-cookie-matchers.cjs");
              emitStealthLiveSyncEvent({ topic: "mobile-farm", action: "refresh", daemonId: body?.daemonId });
            } catch {
              /* ignore */
            }
          }
          return sendJson(res, out?.ok ? 200 : 400, out);
        }
        if (urlPath === "/api/mobile-stealth/slot-labels" || urlPath === "/api/android-vault/slot-labels") {
          if (req.method === "GET") {
            const enrichVault = query.get("enrichVault") !== "0";
            const out = await getS9SlotLabels({ enrichVault });
            return sendJson(res, 200, out);
          }
          if (req.method === "POST") {
            const body = await readBody(req);
            const out = await updateS9SlotLabel(body || {});
            return sendJson(res, 200, out);
          }
        }
        const {
          loadAndroidStealthBridge,
          getCachedMobileVaultProfiles,
          invalidateMobileProfilesCache,
        } = require("./lib/android-bridge-loader.cjs");
        const iosBridge = require("./lib/ios-stealth-bridge.cjs");
        if (req.method === "GET" && urlPath === "/api/mobile-stealth/profiles") {
          const augmented = await getCachedMobileVaultProfiles({
            electronDir: __dirname,
            iosBridge,
            forceRefresh: query.get("refresh") === "1",
          });
          if (!augmented) return sendJson(res, 404, { ok: false, error: "android_bridge_not_found" });
          return sendJson(res, 200, augmented);
        }
        const bridge = await loadAndroidStealthBridge(__dirname);
        if (bridge) {
          if (req.method === "GET" && urlPath === "/api/mobile-stealth/status") {
            const profileCode = query.get("profile") || query.get("code") || "0001";
            const status = await bridge.getMobileVaultProfileStatus(profileCode);
            const aug = await iosBridge.augmentMobileProfilesResponse({ device: status?.device || {} }).catch(() => null);
            if (aug?.device && status) status.device = aug.device;
            return sendJson(res, 200, { ok: true, status });
          }
          const inlineMobilePostPaths = new Set([
            "/api/mobile-stealth/create",
            "/api/mobile-stealth/delete",
            "/api/mobile-stealth/switch",
            "/api/mobile-stealth/push-cookies",
            "/api/mobile-stealth/pull-cookies",
            "/api/mobile-stealth/snapshot",
            "/api/mobile-stealth/crane-offload",
            "/api/mobile-stealth/crane-restore",
            "/api/mobile-stealth/restore",
            "/api/mobile-stealth/crane-mount",
            "/api/mobile-stealth/mirror",
            "/api/mobile-stealth/auto-sync",
            "/api/mobile-stealth/update-profile",
            "/api/mobile-stealth/sync-p0020",
          ]);
          if (req.method === "POST" && inlineMobilePostPaths.has(urlPath)) {
            const body = await readBody(req);
            const profileCode = String(body.profileCode || body.profile || body.code || "0001");
            if (urlPath === "/api/mobile-stealth/create") {
              const out = await bridge.createMobileVaultProfile({
                profileCode: body.profileCode || "",
                manufacturer: body.manufacturer || "",
                model: body.model || "",
                customNote: body.customNote || "",
                autoSync: body.autoSync !== false,
              });
              invalidateMobileProfilesCache();
              return sendJson(res, 200, out);
            }
            if (urlPath === "/api/mobile-stealth/delete") {
              const out = await bridge.deleteMobileVaultProfiles({
                codes: Array.isArray(body.codes) ? body.codes : [profileCode],
              });
              invalidateMobileProfilesCache();
              return sendJson(res, 200, out);
            }
            const targetIsIos = iosBridge.isIosSerial(body.serial) || (!body.serial && Boolean(iosBridge.getActiveIosDeviceSerial()));
            if (urlPath === "/api/mobile-stealth/switch") {
              const swRes = targetIsIos
                ? await iosBridge.switchIosDeviceProfile(profileCode, {
                    serial: String(body.serial || ""),
                    proxy: String(body.proxy || ""),
                    clearPackages: Boolean(body.clearPackages),
                    restoreIfAvailable: body.restoreIfAvailable !== false,
                  })
                : await bridge.switchAndroidDeviceProfile(profileCode, {
                    proxy: String(body.proxy || ""),
                    clearPackages: Boolean(body.clearPackages),
                    restoreIfAvailable: body.restoreIfAvailable !== false,
                  });
              const status = await bridge.getMobileVaultProfileStatus(profileCode);
              return sendJson(res, 200, { ...swRes, status });
            }
            if (urlPath === "/api/mobile-stealth/push-cookies") {
              const pushRes = targetIsIos
                ? await iosBridge.pushBrowserCookiesToIosDevice(profileCode, {
                    serial: String(body.serial || ""),
                    cookies: Array.isArray(body.cookies) ? body.cookies : null,
                  })
                : await bridge.pushBrowserCookiesToMobileDevice(profileCode, {
                    serial: String(body.serial || ""),
                  });
              const status = await bridge.getMobileVaultProfileStatus(profileCode);
              return sendJson(res, 200, { ...pushRes, status });
            }
            if (urlPath === "/api/mobile-stealth/pull-cookies") {
              const pullRes = targetIsIos
                ? await iosBridge.extractIosCookiesToBrowserProfile(profileCode, {
                    serial: String(body.serial || ""),
                  })
                : await bridge.extractMobileCookiesToBrowserProfile(profileCode, {
                    serial: String(body.serial || ""),
                  });
              const status = await bridge.getMobileVaultProfileStatus(profileCode);
              return sendJson(res, 200, { ...pullRes, status });
            }
            if (urlPath === "/api/mobile-stealth/snapshot") {
              const wantCrane = body?.target === "crane" || Boolean(body?.craneContainer);
              const snapRes = targetIsIos
                ? wantCrane
                  ? await iosBridge.offloadCraneLiteContainer(profileCode, {
                      serial: String(body.serial || ""),
                      containerName: String(body.craneContainer || ""),
                      bundleId: String(body.bundleId || "com.facebook.Facebook"),
                      removeFromDevice: body.removeFromDevice !== false,
                    })
                  : await iosBridge.backupIosProfileSnapshot(profileCode, {
                      serial: String(body.serial || ""),
                    })
                : await bridge.backupAndroidProfileSnapshot(profileCode);
              const status = await bridge.getMobileVaultProfileStatus(profileCode);
              return sendJson(res, 200, { ...snapRes, status });
            }
            if (urlPath === "/api/mobile-stealth/crane-offload") {
              const offRes = targetIsIos
                ? await iosBridge.offloadCraneLiteContainer(profileCode, {
                    serial: String(body.serial || ""),
                    containerName: String(body.craneContainer || ""),
                    bundleId: String(body.bundleId || "com.facebook.Facebook"),
                    removeFromDevice: body.removeFromDevice !== false,
                  })
                : await bridge.backupAndroidProfileSnapshot(profileCode);
              const status = await bridge.getMobileVaultProfileStatus(profileCode);
              return sendJson(res, 200, { ...offRes, status });
            }
            if (urlPath === "/api/mobile-stealth/crane-restore" || urlPath === "/api/mobile-stealth/restore") {
              const wantCrane =
                urlPath === "/api/mobile-stealth/crane-restore" ||
                body?.target === "crane" ||
                Boolean(body?.craneContainer);
              const resOut = targetIsIos
                ? wantCrane
                  ? await iosBridge.restoreCraneLiteContainer(profileCode, {
                      serial: String(body.serial || ""),
                      containerName: String(body.craneContainer || ""),
                      activate: body.activate !== false,
                    })
                  : await iosBridge.restoreIosProfileSnapshot(profileCode, {
                      serial: String(body.serial || ""),
                    })
                : await bridge.restoreAndroidProfileSnapshot(profileCode);
              const status = await bridge.getMobileVaultProfileStatus(profileCode);
              return sendJson(res, 200, { ...resOut, status });
            }
            if (urlPath === "/api/mobile-stealth/crane-mount") {
              const mountRes = targetIsIos
                ? await iosBridge.mountCraneLiteProfile(profileCode, {
                    serial: String(body.serial || ""),
                    containerName: String(body.craneContainer || ""),
                    bundleId: String(body.bundleId || "com.facebook.Facebook"),
                    minFreeGb: Number.isFinite(Number(body.minFreeGb)) ? Number(body.minFreeGb) : 10,
                    maxOnDevice: Number.isFinite(Number(body.maxOnDevice)) ? Number(body.maxOnDevice) : 0,
                    autoOffloadLru: body.autoOffloadLru !== false,
                    activate: body.activate !== false,
                    proxy: String(body.proxy || ""),
                    rotateProxy: Boolean(body.rotateProxy),
                  })
                : await bridge.switchAndroidDeviceProfile(profileCode, {
                    proxy: String(body.proxy || ""),
                    restoreIfAvailable: body.restoreIfAvailable !== false,
                  });
              const status = await bridge.getMobileVaultProfileStatus(profileCode);
              return sendJson(res, 200, { ...mountRes, status });
            }
            if (urlPath === "/api/mobile-stealth/mirror") {
              const mirRes = targetIsIos
                ? await iosBridge.launchIosScreenMirror(profileCode, {
                    serial: String(body.serial || ""),
                  })
                : await bridge.launchMobileScreenMirror(profileCode);
              const status = await bridge.getMobileVaultProfileStatus(profileCode);
              return sendJson(res, 200, { ...mirRes, status });
            }
            if (urlPath === "/api/mobile-stealth/auto-sync") {
              const out = await bridge.toggleMobileProfileAutoSync(profileCode, {
                enabled: body.enabled,
              });
              return sendJson(res, 200, out);
            }
            if (urlPath === "/api/mobile-stealth/update-profile") {
              const out = await bridge.updateMobileProfileHardwareOverride(profileCode, {
                manufacturer: body.manufacturer,
                model: body.model,
                glRenderer: body.glRenderer,
                customNote: body.customNote,
                autoSync: body.autoSync,
              });
              return sendJson(res, 200, out);
            }
            if (urlPath === "/api/mobile-stealth/sync-p0020") {
              const out = await bridge.syncMobileVaultTagToP0020(profileCode, {
                hasSnapshot: body.hasSnapshot !== false,
                promoteChallengedMail: Boolean(body.promoteChallengedMail),
              });
              return sendJson(res, 200, out);
            }
          }
        }
      } catch (err) {
        const status = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
        return sendJson(res, status, { ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    }

    // Auth gate.
    const auth = checkAuth(req, urlPath);
    if (!auth.ok) return sendJson(res, auth.status, { ok: false, error: auth.error });

    try {
      const route = routes.find(
        (r) =>
          r?.method === req.method &&
          (typeof r?.pattern?.test === "function" ? r.pattern.test(urlPath) : r?.path === urlPath),
      );
      if (!route) return sendJson(res, 404, { ok: false, error: "Not found" });

      const params = typeof route?.pattern?.test === "function" ? urlPath.match(route.pattern) || [] : [urlPath];
      const profileIdMatch = urlPath.match(/^\/api\/profiles\/([^/]+)/);
      if (profileIdMatch?.[1]) {
        try {
          const { touchWorkerSessionActivity } = require("./lib/agent-worker-memory-guard.cjs");
          touchWorkerSessionActivity(decodeURIComponent(profileIdMatch[1]));
        } catch {
          /* ignore */
        }
      }
      const body = req.method === "POST" || req.method === "PATCH" ? await readBody(req) : {};
      const ctx = { req, res, urlPath, params, query, body, send, util, services };

      const agentSmoke = parseAgentSmokeFlag(req, body);
      const agentCallerId = parseAgentCallerId(req, body);
      if (
        shouldOffloadAgentRequestToWorker({
          apiPort: API_PORT,
          agentSmoke,
          method: req.method,
          urlPath,
          params,
          body,
          sessionManager,
        })
      ) {
        const workerReady = await ensureAgentWorkerDaemonRunning();
        if (workerReady) {
          const proxied = await proxyRequestToWorker({ req, res, urlPath, query, body });
          if (proxied) return;
        }
      }
      try {
        await runWithAgentSmokeRequest(agentSmoke, () => route.handler(ctx), agentCallerId);
      } catch (routeErr) {
        const { isCorruptSqliteError, recoverCorruptDatabase } = require("./db/init.cjs");
        if (userDataRoot && isCorruptSqliteError(routeErr)) {
          const recovered = await recoverCorruptDatabase(userDataRoot).catch(() => ({ ok: false }));
          if (recovered?.ok) {
            await runWithAgentSmokeRequest(agentSmoke, () => route.handler(ctx), agentCallerId);
            return;
          }
        }
        throw routeErr;
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const status = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
      try { sendJson(res, status, { ok: false, error: msg }); }
      catch { res.end(); }
    }
  });
  server.headersTimeout = 60_000;
  server.keepAliveTimeout = 15_000;

  let supervisorChild = null;
  let supervisorRestartTimer = null;
  let vaultMaintenanceTimer = null;
  let supervisorDisposed = false;

  const spawnBackgroundSupervisorsChild = () => {
    if (supervisorDisposed || supervisorChild) return;
    if (
      process.env.STEALTH_DISABLE_ANDROID_WATCHDOG === "1" &&
      process.env.STEALTH_DISABLE_MOBILE_DAEMONS === "1" &&
      process.env.STEALTH_DISABLE_PEER_PROXY === "1"
    ) {
      return;
    }
    const { resolveElectronLibScript } = require("./lib/powershell-exec.cjs");
    const supScript = resolveElectronLibScript(
      "stealth-background-supervisors.cjs",
      path.join(__dirname, "lib"),
    );
    if (!fs.existsSync(supScript)) return;
    try {
      const { spawn } = require("node:child_process");
      const rawCwd = path.resolve(__dirname, "..");
      const safeCwd =
        /\.asar(?:[\\/]|$)/i.test(rawCwd) || !fs.existsSync(rawCwd) || !fs.statSync(rawCwd).isDirectory()
          ? path.dirname(process.execPath)
          : rawCwd;
      const child = spawn(process.execPath, [supScript], {
        cwd: safeCwd,
        windowsHide: true,
        stdio: ["ignore", "pipe", "ignore"],
        env: {
          ...process.env,
          ELECTRON_RUN_AS_NODE: "1",
          STEALTH_API_PORT: String(API_PORT),
        },
      });
      child.on("error", (err) => {
        console.warn(`[BrowserHub] Background supervisor child error: ${err?.message || err}`);
      });
      supervisorChild = child;
      child.stdout?.on("data", (chunk) => {
        const line = String(chunk || "").trim();
        if (line.includes("Auto-restarted Mobile Farm daemons")) {
          try {
            const { emitStealthLiveSyncEvent } = require("./lib/multiplatform-sync/service-cookie-matchers.cjs");
            emitStealthLiveSyncEvent({ topic: "mobile-farm", action: "refresh" });
          } catch {
            /* ignore */
          }
        }
      });
      child.once("exit", () => {
        if (supervisorChild === child) supervisorChild = null;
        if (!supervisorDisposed) {
          supervisorRestartTimer = setTimeout(() => {
            supervisorRestartTimer = null;
            spawnBackgroundSupervisorsChild();
          }, 15_000);
          if (typeof supervisorRestartTimer.unref === "function") supervisorRestartTimer.unref();
        }
      });
      if (typeof child.unref === "function") child.unref();
    } catch (err) {
      console.warn(`[BrowserHub] Background supervisor spawn error: ${err?.message || err}`);
    }
  };

  server.listen(API_PORT, API_HOST, () => {
    const mode = getConfiguredToken() ? "auth=token" : "auth=open";
    console.log(`[BrowserHub] API running → http://${API_HOST}:${API_PORT} (${mode}, concurrency=${concurrency})`);
    if (API_PORT === DEFAULT_API_PORT && !process.env.NODE_TEST_CONTEXT) {
      const bootTimer = setTimeout(spawnBackgroundSupervisorsChild, 2_500);
      if (typeof bootTimer.unref === "function") bootTimer.unref();
      vaultMaintenanceTimer = setTimeout(() => {
        vaultMaintenanceTimer = null;
        try {
          const { runStartupVaultMaintenance } = require("./lib/profile-cookie-guard.cjs");
          runStartupVaultMaintenance();
        } catch {
          /* non-fatal */
        }
      }, 30_000);
      if (typeof vaultMaintenanceTimer.unref === "function") vaultMaintenanceTimer.unref();
    }
  });

  server.on("close", () => {
    supervisorDisposed = true;
    if (vaultMaintenanceTimer) {
      clearTimeout(vaultMaintenanceTimer);
      vaultMaintenanceTimer = null;
    }
    if (supervisorRestartTimer) {
      clearTimeout(supervisorRestartTimer);
      supervisorRestartTimer = null;
    }
    if (supervisorChild && !supervisorChild.killed) {
      try {
        supervisorChild.kill();
      } catch {
        /* ignore */
      }
      supervisorChild = null;
    }
  });

  server.on("error", (err) => {
    console.error("[BrowserHub] Server error:", err.message);
    if (process.env.STEALTH_AGENT_WORKER === "1" && err?.code === "EADDRINUSE") {
      process.exit(1);
    }
  });

  return server;
}

module.exports = { startApiServer, buildHealthPayload, readBody };
