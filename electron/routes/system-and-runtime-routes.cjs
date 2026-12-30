"use strict";
/**
 * System hot-reload, runtime display/headless settings, worker memory guard,
 * and SQLite catalog checkpoint routes (`/api/system/*`, `/api/settings/*`, `/api/catalog/checkpoint`).
 */
const fs = require("node:fs");
const path = require("node:path");

const { normalizeAgentCallerId } = require("../lib/agent-smoke-context.cjs");

let _chromeWinListCache = { atMs: 0, rows: [] };
const CHROME_WIN_LIST_CACHE_TTL_MS = 3_000;

function collectLocalRuntimeTelemetry(sessionManager = null) {
  let geoip = null;
  let nativeScan = null;
  let launchScheduler = null;
  try {
    const { getCloakGeoipTelemetry } = require("../engine/cloak-browser-engine.cjs");
    if (typeof getCloakGeoipTelemetry === "function") geoip = getCloakGeoipTelemetry();
  } catch {
    /* ignore */
  }
  try {
    const { getNativeScanTelemetry } = require("../lib/profile-browser-orphan.cjs");
    if (typeof getNativeScanTelemetry === "function") nativeScan = getNativeScanTelemetry();
  } catch {
    /* ignore */
  }
  try {
    const sm =
      sessionManager ||
      (globalThis.__STEALTH_SESSION_MANAGERS__ instanceof Set ? [...globalThis.__STEALTH_SESSION_MANAGERS__][0] : null);
    if (sm && typeof sm.getLaunchSchedulerStats === "function") {
      launchScheduler = sm.getLaunchSchedulerStats();
    }
  } catch {
    /* ignore */
  }
  return { geoip, nativeScan, ...(launchScheduler ? { launchScheduler } : {}) };
}

function collectVaultHealthTelemetry() {
  try {
    const { getVaultHealthTelemetry } = require("../lib/profile-cookie-guard.cjs");
    return typeof getVaultHealthTelemetry === "function" ? getVaultHealthTelemetry() : null;
  } catch {
    return null;
  }
}

function runVaultMaintenanceAction(opts = {}) {
  const { runStartupVaultMaintenance, getVaultHealthTelemetry } = require("../lib/profile-cookie-guard.cjs");
  const maintenance =
    typeof runStartupVaultMaintenance === "function"
      ? runStartupVaultMaintenance({ minWalBytes: 0, ...opts })
      : { ok: false, results: [] };
  const vaultHealth = typeof getVaultHealthTelemetry === "function" ? getVaultHealthTelemetry() : null;
  return { ok: true, maintenance, vaultHealth };
}

function fetchWorkerRunningSessionsHttp(workerPort = Number(process.env.STEALTH_AGENT_WORKER_PORT || 6004)) {
  return new Promise((resolve) => {
    try {
      const http = require("node:http");
      const req = http.request(
        {
          hostname: "127.0.0.1",
          port: workerPort,
          path: "/api/sessions/running?localOnly=1",
          method: "GET",
          timeout: 450,
        },
        (res) => {
          let raw = "";
          res.on("data", (chunk) => {
            raw += chunk;
          });
          res.on("end", () => {
            if (res.statusCode !== 200) return resolve([]);
            try {
              const parsed = JSON.parse(raw);
              resolve(Array.isArray(parsed?.sessions) ? parsed.sessions : []);
            } catch {
              resolve([]);
            }
          });
        },
      );
      req.on("timeout", () => {
        req.destroy();
        resolve([]);
      });
      req.on("error", () => resolve([]));
      req.end();
    } catch {
      resolve([]);
    }
  });
}

function fetchWorkerRuntimeTelemetryHttp(workerPort = Number(process.env.STEALTH_AGENT_WORKER_PORT || 6004)) {
  return new Promise((resolve) => {
    try {
      const http = require("node:http");
      const req = http.request(
        {
          hostname: "127.0.0.1",
          port: workerPort,
          path: "/api/system/runtime-telemetry?includeWorker=0",
          method: "GET",
          timeout: 600,
        },
        (res) => {
          let raw = "";
          res.on("data", (chunk) => {
            raw += chunk;
          });
          res.on("end", () => {
            if (res.statusCode !== 200) return resolve(null);
            try {
              const parsed = JSON.parse(raw);
              resolve(parsed && parsed.ok ? parsed : null);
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

function buildSystemAndRuntimeRoutes(deps) {
  const {
    sessionManager,
    profileService,
    userDataRoot,
    send,
    electronDir,
    productRoot,
    lockGuards,
    runtimeHelpers,
  } = deps;
  const { screenshotsRoot } = runtimeHelpers;
  const { readPriorityLocks, writePriorityLocks } = lockGuards;

  return [
    {
      id: "system.health",
      method: "GET",
      pattern: /^\/api\/health$/,
      handler(ctx) {
        const base =
          ctx.body && typeof ctx.body === "object"
            ? ctx.body
            : { ok: true, product: "P0003", pid: process.pid, uptimeSec: Math.round(process.uptime()) };
        const vaultHealth = collectVaultHealthTelemetry();
        return ctx.send.json(ctx.res, 200, {
          ...base,
          runtimeTelemetry: collectLocalRuntimeTelemetry(sessionManager),
          ...(vaultHealth ? { vaultHealth } : {}),
        });
      },
    },
    {
      id: "system.hotReload",
      method: "POST",
      pattern: /^\/api\/system\/hot-reload$/,
      async handler(ctx) {
        try {
          const { app } = require("electron");
          const isPackagedProd = Boolean(app?.isPackaged && process.env.STEALTH_DEV_ISOLATED !== "1");
          const explicitRelease = Boolean(ctx.body?.releaseProd === true);
          const showOnly = Boolean(ctx.body?.showWindow === true && !ctx.body?.force && !ctx.body?.reloadUi);
          if (isPackagedProd && !explicitRelease && !showOnly) {
            return send.json(ctx.res, 200, {
              ok: true,
              skippedProd: true,
              reason: "prod_isolated_until_explicit_release",
              hint: "Pass releaseProd: true (--release-prod) only when user explicitly requests a Prod Release.",
            });
          }
        } catch {
          /* standalone node worker has no electron app */
        }
        const {
          reloadHotPatchedModules,
          resolveHotPatchedDistIndexHtml,
          resolveHotPatchedPreloadPath,
          resolveHotPatchRoot,
          pruneOrphanResourcesAppDir,
          lockLiveAppAsarAgainstOverwrite,
          unlockLiveAppAsarForQuit,
        } = require("../lib/hot-patch-loader.cjs");
        if (typeof pruneOrphanResourcesAppDir === "function") {
          pruneOrphanResourcesAppDir();
        }
        if (typeof lockLiveAppAsarAgainstOverwrite === "function") {
          lockLiveAppAsarAgainstOverwrite();
        }
        let androidBridgeWorkerInvalidated = false;
        try {
          const bridgeLoader = require("../lib/android-bridge-loader.cjs");
          if (typeof bridgeLoader?.invalidateAndroidStealthBridgeWorker === "function") {
            bridgeLoader.invalidateAndroidStealthBridgeWorker();
            androidBridgeWorkerInvalidated = true;
          }
        } catch {
          /* ignore */
        }
        const res = reloadHotPatchedModules({ force: Boolean(ctx.body?.force) });
        try {
          for (const ck of Object.keys(require.cache || {})) {
            if (path.basename(ck) === "desktop-app-menu.cjs") {
              delete require.cache[ck];
            }
          }
          const { installDesktopAppMenu } = require("../lib/desktop-app-menu.cjs");
          if (typeof installDesktopAppMenu === "function") {
            installDesktopAppMenu();
            res.desktopMenuSynced = true;
          }
        } catch {
          /* ignore */
        }
        if (androidBridgeWorkerInvalidated) {
          res.androidBridgeWorkerInvalidated = true;
        }
        res.asarWriteLocked = true;
        try {
          // Sync updated stateless methods onto live profileService singleton without dropping DB connection
          for (const key of Object.keys(require.cache || {})) {
            const bn = path.basename(key);
            if (bn === "profile-service.cjs") {
              delete require.cache[key];
            } else if (bn === "init.cjs") {
              try {
                if (require.cache[key]?.exports?.isDatabaseReady?.() === false) {
                  delete require.cache[key];
                }
              } catch {
                /* keep initialized init.cjs singleton intact */
              }
            }
          }
          const freshInit = require("../db/init.cjs");
          if (typeof freshInit.isDatabaseReady === "function" && !freshInit.isDatabaseReady()) {
            const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
            if (root && typeof freshInit.openDatabase === "function") {
              await freshInit.openDatabase(root);
            }
          }
          const freshProfileService = require("../db/profile-service.cjs");
          for (const [k, fn] of Object.entries(freshProfileService)) {
            if (typeof fn === "function") {
              profileService[k] = fn;
            }
          }
          res.profileServiceMethodsSynced = true;
        } catch {
          /* ignore */
        }
        if (typeof ctx.services?.rebuildRoutes === "function") {
          res.routesCount = ctx.services.rebuildRoutes();
        }
        if (
          Number(process.env.STEALTH_API_PORT || 6003) !== 6004 &&
          ctx.body?.skipWorkerForward !== true
        ) {
          try {
            const wRes = await fetch("http://127.0.0.1:6004/api/system/hot-reload", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                force: Boolean(ctx.body?.force),
                skipWorkerForward: true,
              }),
              signal: AbortSignal.timeout(5000),
            });
            res.worker6004Reload = {
              ok: Boolean(wRes.ok),
              status: wRes.status,
              body: wRes.ok ? await wRes.json().catch(() => null) : null,
            };
          } catch (err) {
            res.worker6004Reload = {
              ok: false,
              error: err instanceof Error ? err.message : String(err),
            };
          }
        }
        try {
          const httpServer = ctx.req?.socket?.server || ctx.res?.socket?.server;
          if (httpServer && typeof httpServer.listeners === "function") {
            httpServer.__stealthDynamicRuntimeTelemetry = collectLocalRuntimeTelemetry;
            httpServer.__stealthDynamicVaultHealth = collectVaultHealthTelemetry;
            if (!httpServer.__stealthHealthSendPatched) {
              httpServer.__stealthHealthSendPatched = true;
              const origListeners = httpServer.listeners("request");
              if (origListeners.length === 1 && typeof origListeners[0] === "function") {
                const origFn = origListeners[0];
                httpServer.removeListener("request", origFn);
                httpServer.on("request", (req, serverRes) => {
                  if (req.method === "GET" && String(req.url || "").split("?")[0] === "/api/health") {
                    const origEnd = serverRes.end;
                    serverRes.end = function patchedHealthEnd(chunk, encoding, cb) {
                      try {
                        const rawStr = Buffer.isBuffer(chunk)
                          ? chunk.toString("utf8")
                          : typeof chunk === "string"
                            ? chunk
                            : "";
                        if (rawStr.startsWith("{")) {
                          const parsed = JSON.parse(rawStr);
                          let changed = false;
                          const rtFn = httpServer.__stealthDynamicRuntimeTelemetry;
                          if (!parsed.runtimeTelemetry && typeof rtFn === "function") {
                            parsed.runtimeTelemetry = rtFn();
                            changed = true;
                          }
                          const vhFn = httpServer.__stealthDynamicVaultHealth;
                          if (!parsed.vaultHealth && typeof vhFn === "function") {
                            const vh = vhFn();
                            if (vh) {
                              parsed.vaultHealth = vh;
                              changed = true;
                            }
                          }
                          if (changed) {
                            chunk = JSON.stringify(parsed);
                          }
                        }
                      } catch {
                        /* fall through */
                      }
                      return origEnd.call(this, chunk, encoding, cb);
                    };
                  }
                  return origFn(req, serverRes);
                });
              }
            }
            res.healthRouteDynamicPatched = true;
          }
        } catch {
          /* ignore */
        }
        try {
          for (const key of Object.keys(require.cache || {})) {
            if (path.basename(key) === "taskbar-apply-worker.cjs") {
              try {
                require.cache[key]?.exports?.shutdownTaskbarApplyWorker?.();
              } catch {
                /* ignore */
              }
              delete require.cache[key];
            }
          }
          res.taskbarWorkerReloaded = true;
        } catch {
          /* ignore */
        }
        try {
          const { startAgentWorkerMemoryGuard } = require("../lib/agent-worker-memory-guard.cjs");
          if (typeof startAgentWorkerMemoryGuard === "function" && sessionManager) {
            startAgentWorkerMemoryGuard({ sessionManager });
            res.workerGuardRestarted = true;
          }
          if (sessionManager && typeof sessionManager.reconcileActiveStatuses === "function") {
            // SessionManager.reconcileActiveStatuses + installUnifiedSessionManagerRuntime already handle
            // headed user detection natively; avoid wrapping isUserInteractiveSession with an extra DB/PEB lookup.
            if (sessionManager._origReconcileActiveStatuses) {
              sessionManager.reconcileActiveStatuses = sessionManager._origReconcileActiveStatuses;
            }
            res.sessionManagerHeadedCheckPatched = true;
          }
        } catch {
          /* ignore */
        }
        try {
          const { ipcMain } = require("electron");
          if (ipcMain && typeof ipcMain.removeHandler === "function") {
            for (const ck of Object.keys(require.cache || {})) {
              if (
                ck.endsWith("profile-ops.cjs") ||
                ck.endsWith("profile-storage.cjs") ||
                ck.endsWith("profile-backup.cjs") ||
                ck.endsWith("profile-backup-meta.cjs") ||
                ck.endsWith("webstore-extension.cjs") ||
                ck.endsWith("native-session-backup.cjs") ||
                ck.endsWith("agent-personal-mirror-100xx.cjs") ||
                ck.endsWith("profile-cookie-guard.cjs") ||
                ck.endsWith("profile-chrome-preferences.cjs") ||
                ck.endsWith("native-extension-load.cjs") ||
                ck.endsWith("operator-extension-stage.cjs") ||
                ck.endsWith("cloakbrowser-extension-stage.cjs") ||
                ck.endsWith("profile-extension-pins.cjs") ||
                ck.endsWith("cookie-bridge-store.cjs") ||
                ck.endsWith("cookie-bridge-status.cjs") ||
                ck.endsWith("extensions-status.cjs") ||
                ck.endsWith("extension-sw-health.cjs") ||
                ck.endsWith("profile-service-tabs.cjs") ||
                ck.endsWith("customer-8xxx-http-guard.cjs") ||
                ck.endsWith("twofa-vault-bridge.cjs")
              ) {
                delete require.cache[ck];
              }
            }
            ipcMain.removeHandler("profile:launch");
            ipcMain.handle("profile:launch", async (_event, payload = {}) => {
              const { launchProfile: freshLaunchProfileOp } = require("../services/profile-ops.cjs");
              const id = payload.id ? String(payload.id) : "";
              const name = payload.name ? String(payload.name) : "";
              const skipStartupUrl = Boolean(payload.skipStartupUrl);
              const country = payload.country ? String(payload.country).trim() : "";
              const headless = typeof payload.headless === "boolean" ? payload.headless : undefined;
              const shadowLane = typeof payload.shadowLane === "boolean" ? payload.shadowLane : undefined;
              return freshLaunchProfileOp(
                { sessionManager, profileService, userDataRoot },
                { id, name, skipStartupUrl, country, headless, shadowLane },
              );
            });
            ipcMain.removeHandler("profiles:storageStats");
            ipcMain.handle("profiles:storageStats", async (_event, payload = {}) => {
              const { listProfileStorageStats, listProfileStorageStatsAsync } = require("../lib/profile-storage.cjs");
              const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
              const profileIds = Array.isArray(payload.profileIds) ? payload.profileIds.map(String) : [];
              const includeBytes = payload.includeBytes !== false;
              const stats = includeBytes
                ? await listProfileStorageStatsAsync(root, profileIds, { includeBytes: true })
                : listProfileStorageStats(root, profileIds, { includeBytes: false });
              return { ok: true, stats };
            });
            ipcMain.removeHandler("profiles:backupMeta");
            ipcMain.handle("profiles:backupMeta", (_event, payload = {}) => {
              const { listBackupMeta } = require("../lib/profile-backup-meta.cjs");
              const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
              const profileIds = Array.isArray(payload.profileIds) ? payload.profileIds.map(String) : [];
              return { ok: true, meta: listBackupMeta(root, profileIds) };
            });
            ipcMain.removeHandler("profiles:backupState");
            ipcMain.handle("profiles:backupState", async (_event, payload = {}) => {
              const { BrowserWindow, dialog } = require("electron");
              const { backupProfilesStateAsync, buildProfileExportFilename } = require("../lib/profile-backup.cjs");
              const { updateBackupMeta } = require("../lib/profile-backup-meta.cjs");
              const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
              const sendProgress = (progress) => {
                for (const win of BrowserWindow.getAllWindows()) {
                  if (!win.isDestroyed()) win.webContents.send("profiles:backupProgress", progress);
                }
              };
              const profileIds = Array.isArray(payload.profileIds) ? payload.profileIds.map(String) : undefined;
              const allProfiles = profileService.listProfiles();
              const selected = profileIds?.length
                ? allProfiles.filter((row) => profileIds.includes(String(row.id)))
                : allProfiles;
              const suggested = buildProfileExportFilename(
                selected.map((row) => row.name),
                "zip",
              );
              const pick = await dialog.showSaveDialog({
                title: "Backup profile state",
                defaultPath: suggested,
                filters: [{ name: "Stealth backup", extensions: ["zip"] }],
              });
              if (pick.canceled || !pick.filePath) return { ok: false, canceled: true };
              try {
                const result = await backupProfilesStateAsync(root, {
                  exportBundle: () => profileService.exportProfilesBundle(),
                  listProfiles: () => profileService.listProfiles(),
                  profileIds,
                  onProgress: (progress) => sendProgress(progress),
                });
                await fs.promises.copyFile(result.zipPath, pick.filePath);
                await fs.promises.unlink(result.zipPath).catch(() => undefined);
                try {
                  updateBackupMeta(
                    root,
                    (result.profileIds || []).map((id) => ({
                      id,
                      lastBackupAt: result.exportedAt,
                      lastBackupBytes: result.bytes,
                      lastBackupPath: pick.filePath,
                    })),
                  );
                } catch {
                  /* ignore */
                }
                return { ok: true, path: pick.filePath, profiles: result.profiles, bytes: result.bytes };
              } catch (error) {
                return { ok: false, error: error instanceof Error ? error.message : String(error) };
              }
            });
            ipcMain.removeHandler("profiles:restoreState");
            ipcMain.handle("profiles:restoreState", async (_event, payload = {}) => {
              const { BrowserWindow, dialog } = require("electron");
              const { restoreProfilesStateAsync } = require("../lib/profile-backup.cjs");
              const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
              const sendProgress = (progress) => {
                for (const win of BrowserWindow.getAllWindows()) {
                  if (!win.isDestroyed()) win.webContents.send("profiles:backupProgress", progress);
                }
              };
              const restoreIntoProfileId =
                typeof payload.restoreIntoProfileId === "string" ? payload.restoreIntoProfileId.trim() : "";
              const pick = await dialog.showOpenDialog({
                title: restoreIntoProfileId ? "Restore profile state into selected profile" : "Restore profile state",
                properties: ["openFile"],
                filters: [{ name: "Stealth backup", extensions: ["zip"] }],
              });
              if (pick.canceled || !pick.filePaths?.[0]) return { ok: false, canceled: true };
              try {
                await sessionManager.closeAll();
                const result = await restoreProfilesStateAsync(root, pick.filePaths[0], {
                  importBundle: (bundle, opts) => profileService.importProfilesBundle(bundle, opts),
                  findProfilesByName: (name) => profileService.findProfilesByName(name),
                  getProfileById: (id) => profileService.getProfile(id),
                  restoreIntoProfileId: restoreIntoProfileId || undefined,
                  onProgress: (progress) => sendProgress(progress),
                });
                return { ok: true, ...result };
              } catch (error) {
                return { ok: false, error: error instanceof Error ? error.message : String(error) };
              }
            });
            ipcMain.removeHandler("extension:reloadOpenProfiles");
            ipcMain.handle("extension:reloadOpenProfiles", async (_event, payload = {}) => {
              const { triggerOpenProfilesExtensionReload } = require("../lib/extensions-status.cjs");
              const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
              return triggerOpenProfilesExtensionReload(root, { target: payload?.target || "all" });
            });
            ipcMain.removeHandler("extension:status");
            ipcMain.handle("extension:status", () => {
              const { getExtensionsStatus } = require("../lib/extensions-status.cjs");
              const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
              return { ok: true, status: getExtensionsStatus(root) };
            });
            ipcMain.removeHandler("profile:serviceTabs");
            ipcMain.handle("profile:serviceTabs", async (_event, payload = {}) => {
              try {
                const { getProfileCookieGuardStatus } = require("../lib/profile-cookie-guard.cjs");
                const { listProfileBoundServiceTabs } = require("../lib/profile-service-tabs.cjs");
                const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
                const { extractProfileCode } = require("../lib/profile-code.cjs");
                const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
                const profile = profileService.resolveProfileForLaunch({
                  id: payload.id || payload.profileId || "",
                  name: payload.name || payload.profileName || "",
                });
                if (!profile) return { ok: false, error: "Profile not found.", services: [] };
                const userDataDir = path.join(resolveProfilesRoot(root), String(profile.id));
                const profileCode = extractProfileCode(profile.name, profile.id);
                let cookieAuthFlags = null;
                try {
                  cookieAuthFlags = getProfileCookieGuardStatus(userDataDir, { profileCode })?.current || null;
                } catch {
                  cookieAuthFlags = null;
                }
                return await listProfileBoundServiceTabs({
                  browserCode: profileCode,
                  profileNote: profile.note || "",
                  cookieAuthFlags,
                  bypassCache: Boolean(payload.bypassCache),
                });
              } catch (error) {
                return { ok: false, error: error instanceof Error ? error.message : String(error), services: [] };
              }
            });
            ipcMain.removeHandler("profile:openServiceTab");
            ipcMain.handle("profile:openServiceTab", async (_event, payload = {}) => {
              try {
                const { openProfileServiceTab } = require("../lib/profile-service-tabs.cjs");
                return await openProfileServiceTab(
                  { sessionManager, profileService, userDataRoot },
                  {
                    id: payload.id ? String(payload.id) : "",
                    name: payload.name ? String(payload.name) : "",
                    targetUrl: payload.targetUrl ? String(payload.targetUrl) : "",
                    serviceLabel: payload.serviceLabel ? String(payload.serviceLabel) : "",
                  },
                );
              } catch (error) {
                return { ok: false, error: error instanceof Error ? error.message : String(error) };
              }
            });
            res.ipcLaunchHandlerRebound = true;
            res.ipcBackupHandlersRebound = true;
            res.ipcExtensionHandlersRebound = true;
            res.ipcServiceTabsHandlersRebound = true;
          }
        } catch {
          /* ignore */
        }
        try {
          const { app } = require("electron");
          if (app && !app._stagedAsarSwapBound) {
            app._stagedAsarSwapBound = true;
            app.on("will-quit", () => {
              try {
                if (typeof unlockLiveAppAsarForQuit === "function") {
                  unlockLiveAppAsarForQuit();
                }
                const { scheduleStagedAsarSwapOnQuit } = require("../lib/agent-worker-memory-guard.cjs");
                scheduleStagedAsarSwapOnQuit();
              } catch {
                /* ignore */
              }
            });
          }
        } catch {
          /* ignore */
        }

        const resolveConsoleIconPath = () => {
          try {
            const { resolveAppIconPathIfExists } = require("../lib/desktop-app-icon.cjs");
            for (const rootCandidate of [resolveHotPatchRoot(), productRoot]) {
              if (!rootCandidate) continue;
              const p = resolveAppIconPathIfExists(rootCandidate);
              if (p && fs.existsSync(p)) return p;
            }
          } catch {
            /* ignore */
          }
          return null;
        };

        const bringWindowToForegroundWin32 = (win, hpVer) => {
          if (!win || win.isDestroyed()) return;
          try {
            const { screen } = require("electron");
            const { resolveTargetDisplayWorkArea, getTargetMonitor } = require("../lib/app-settings.cjs");
            const cursorPt = screen?.getCursorScreenPoint ? screen.getCursorScreenPoint() : { x: 200, y: 200 };
            const primaryDisp = screen?.getPrimaryDisplay ? screen.getPrimaryDisplay() : null;
            const requestedMode = ctx.body?.display || getTargetMonitor();
            const resolvedDisp = resolveTargetDisplayWorkArea(requestedMode);
            const wa = resolvedDisp.workArea || primaryDisp?.workArea || { x: 0, y: 0, width: 1920, height: 1040 };
            res.displayDiagnostics = {
              cursorPt,
              requestedMode,
              targetDisplayIndex: resolvedDisp.displayIndex,
              totalMonitors: resolvedDisp.totalMonitors,
              targetWorkArea: wa,
              primaryWorkArea: primaryDisp?.workArea,
              allDisplays: screen?.getAllDisplays
                ? screen.getAllDisplays().map((d) => ({ id: d.id, bounds: d.bounds, workArea: d.workArea }))
                : [],
            };
            const iconPath = resolveConsoleIconPath();
            if (iconPath && typeof win.setIcon === "function") {
              win.setIcon(iconPath);
            }
            if (typeof win.setTitle === "function") {
              win.setTitle("Stealth Browser Console");
            }
            if (typeof win.setSkipTaskbar === "function") {
              win.setSkipTaskbar(false);
            }
            if (win.isMinimized()) win.restore();
            if (win.isMaximized()) win.unmaximize();
            win.setBounds({
              x: wa.x + Math.max(20, Math.round((wa.width - Math.min(1440, wa.width - 80)) / 2)),
              y: wa.y + Math.max(20, Math.round((wa.height - Math.min(900, wa.height - 80)) / 2)),
              width: Math.min(1440, wa.width - 80),
              height: Math.min(900, wa.height - 80),
            });
            win.setAlwaysOnTop(true);
            win.show();
            win.maximize();
            win.focus();
            if (typeof win.moveTop === "function") win.moveTop();
            setTimeout(() => {
              try {
                if (!win.isDestroyed()) win.setAlwaysOnTop(false);
              } catch {
                /* ignore */
              }
            }, 600);
          } catch {
            /* ignore */
          }
        };

        const probeWindowPreloadReady = async (win) => {
          const wc = win?.webContents;
          if (!wc || wc.isDestroyed?.()) return false;
          if (wc.isCrashed?.()) return false;
          const runOnce = () =>
            new Promise((resolve) => {
              let settled = false;
              const done = (ok) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                resolve(Boolean(ok));
              };
              const timer = setTimeout(() => done(false), 1500);
              if (typeof timer.unref === "function") timer.unref();
              Promise.resolve()
                .then(() => wc.executeJavaScript("Boolean(window.routerApi && window.stealthApi)", true))
                .then((val) => done(Boolean(val)))
                .catch(() => done(false));
            });

          if (await runOnce()) return true;
          const stillLoading = Boolean(wc.isLoading?.());
          await new Promise((r) => setTimeout(r, stillLoading ? 600 : 250));
          if (!win || win.isDestroyed?.() || !win.webContents || win.webContents.isDestroyed?.()) return false;
          if (win.webContents.isCrashed?.()) return false;
          if (await runOnce()) return true;
          // Avoid false-positive destroy/recreate while renderer is still actively loading a fresh page.
          if (win.webContents.isLoading?.()) return true;
          return false;
        };

        const healWindowPreloadIfBroken = async (win, targetIndex, hpVer, { forceShow = false } = {}) => {
          if (!win || win.isDestroyed()) return win;
          const hasPreload = await probeWindowPreloadReady(win);
          if (hasPreload) return win;

          const { app, BrowserWindow } = require("electron");
          const wasVisible = forceShow || win.isVisible();
          const defaultPreload = path.join(electronDir, "preload.cjs");
          const unpackedPreload =
            typeof resolveHotPatchedPreloadPath === "function"
              ? resolveHotPatchedPreloadPath(defaultPreload)
              : defaultPreload;
          const iconPath = resolveConsoleIconPath();
          let chromeOpts = { autoHideMenuBar: true, backgroundColor: "#0b1020" };
          let desktopMenuApi = null;
          try {
            desktopMenuApi = require("../lib/desktop-app-menu.cjs");
            if (typeof desktopMenuApi?.getDesktopWindowChromeOptions === "function") {
              chromeOpts = desktopMenuApi.getDesktopWindowChromeOptions();
            }
          } catch {
            /* fallback */
          }
          let title = "Stealth Browser Console";
          let devBadgeApi = null;
          try {
            devBadgeApi = require("../lib/electron-dev-badge.cjs");
            if (typeof devBadgeApi?.formatElectronWindowTitle === "function") {
              title = devBadgeApi.formatElectronWindowTitle("Stealth Browser Console");
            }
          } catch {
            /* fallback */
          }
          const isDevRuntime = Boolean(
            (app && !app.isPackaged) || process.env.STEALTH_DEV_ISOLATED === "1",
          );
          // sandbox MUST stay false: electron/preload.cjs requires ./lib/desktop-host-kit.cjs
          // (matches electron/main.cjs:1836). sandbox: true breaks window.stealthApi & routerApi.
          const newWin = new BrowserWindow({
            ...chromeOpts,
            width: 1380,
            height: 880,
            minWidth: 1100,
            minHeight: 720,
            backgroundColor: "#0b1020",
            title,
            show: false,
            ...(iconPath ? { icon: iconPath } : {}),
            webPreferences: {
              preload: unpackedPreload,
              contextIsolation: true,
              nodeIntegration: false,
              sandbox: false,
            },
          });
          if (typeof devBadgeApi?.attachElectronDevWindowBadge === "function") {
            try {
              devBadgeApi.attachElectronDevWindowBadge(newWin, {
                productName: "Stealth Browser Console",
                version: hpVer || app?.getVersion?.() || "",
                isDev: isDevRuntime,
              });
            } catch {
              /* ignore */
            }
          }
          try {
            const { bindRendererReloadShortcuts } = require("../lib/renderer-reload.cjs");
            if (typeof bindRendererReloadShortcuts === "function") {
              bindRendererReloadShortcuts(newWin, (w) => {
                if (w && !w.isDestroyed() && fs.existsSync(targetIndex)) {
                  return w.loadFile(targetIndex);
                }
                return Promise.resolve();
              });
            }
          } catch {
            /* ignore */
          }
          newWin.on("close", (event) => {
            const { isAppQuitting } = require("../lib/app-quit-state.cjs");
            if (isAppQuitting()) return;
            event.preventDefault();
            newWin.hide();
          });
          if (fs.existsSync(targetIndex)) {
            await newWin.loadFile(targetIndex);
          }
          if (hpVer) {
            newWin.webContents
              .executeJavaScript(
                `window.__HUB_ELECTRON_VERSION__ = ${JSON.stringify(hpVer)}; window.dispatchEvent(new Event("hub:electron-dev-ready"));`,
                true,
              )
              .catch(() => {});
          }
          if (wasVisible) {
            bringWindowToForegroundWin32(newWin, hpVer);
          }
          for (const fn of ["isDestroyed", "isMinimized", "restore", "isVisible", "show", "focus", "hide"]) {
            try {
              win[fn] = (...args) => newWin[fn](...args);
            } catch {
              /* ignore */
            }
          }
          try {
            Object.getPrototypeOf(win).destroy.call(win);
          } catch {
            /* ignore */
          }
          res.healedPreloadWindow = true;
          return newWin;
        };

        const defaultDistIndex = path.join(productRoot, "dist", "index.html");
        const targetIndex = fs.existsSync(defaultDistIndex)
          ? defaultDistIndex
          : resolveHotPatchedDistIndexHtml(defaultDistIndex);
        let hpVer = null;
        let hpAt = null;
        try {
          const hpRoot = resolveHotPatchRoot();
          for (const pkgCandidate of [
            path.join(productRoot, "package.json"),
            ...(hpRoot ? [path.join(hpRoot, "package.json")] : []),
          ]) {
            if (!fs.existsSync(pkgCandidate)) continue;
            const v = String(JSON.parse(fs.readFileSync(pkgCandidate, "utf8"))?.version || "").trim();
            if (v && (!hpVer || v.localeCompare(hpVer, undefined, { numeric: true, sensitivity: "base" }) >= 0)) {
              hpVer = v;
            }
          }
          for (const manifestCandidate of [
            path.join(productRoot, "tool.manifest.json"),
            ...(hpRoot ? [path.join(hpRoot, "tool.manifest.json")] : []),
          ]) {
            if (!fs.existsSync(manifestCandidate)) continue;
            const at = String(JSON.parse(fs.readFileSync(manifestCandidate, "utf8"))?.manifestUpdatedAt || "").trim();
            if (at && (!hpAt || Date.parse(at) > Date.parse(hpAt))) {
              hpAt = at;
            }
          }
        } catch {
          /* ignore */
        }

        if (ctx.body?.quitWorkerForInstall === true && process.env.STEALTH_AGENT_WORKER === "1") {
          try {
            const { isP0003InstallLocked } = require("../lib/agent-worker-proxy.cjs");
            if (typeof isP0003InstallLocked === "function" && isP0003InstallLocked()) {
              res.quittingWorkerForInstall = true;
              setTimeout(() => {
                process.exit(0);
              }, 80);
            }
          } catch {
            /* ignore */
          }
        }
        if (ctx.body?.showWindow) {
          try {
            const { app, BrowserWindow } = require("electron");
            let wins = BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed());
            if (wins.length === 0 && app && typeof app.emit === "function") {
              app.emit("second-instance", {}, []);
              wins = BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed());
            }
            for (const win of wins) {
              const activeWin = await healWindowPreloadIfBroken(win, targetIndex, hpVer, { forceShow: true });
              bringWindowToForegroundWin32(activeWin, hpVer);
            }
            const finalWins = BrowserWindow.getAllWindows().filter((w) => !w.isDestroyed());
            res.windowsCount = finalWins.length;
            res.visibleCount = finalWins.filter((w) => !w.isDestroyed() && w.isVisible()).length;
            const cursorX = Number(res.displayDiagnostics?.cursorPt?.x ?? 0);
            if (cursorX < -100000 || ctx.body?.quitIfNonInteractive === true) {
              res.trappedInNonInteractiveS4u = true;
              res.selfExitingForInteractiveRelaunch = true;
              setTimeout(() => {
                try {
                  app?.exit?.(0);
                } catch {
                  /* ignore */
                }
                process.exit(0);
              }, 120);
            }
          } catch (err) {
            res.showWindowError = err instanceof Error ? err.message : String(err);
          }
        }
        if (ctx.body?.reloadUi) {
          try {
            const { app, BrowserWindow } = require("electron");
            const isPackagedProd = Boolean(app?.isPackaged && process.env.STEALTH_DEV_ISOLATED !== "1");
            const allowProdDomReload = Boolean(ctx.body?.allowProdUiReload === true);
            for (const win of BrowserWindow.getAllWindows()) {
              if (win.isDestroyed()) continue;
              const activeWin = await healWindowPreloadIfBroken(win, targetIndex, hpVer, { forceShow: false });
              if (!isPackagedProd || allowProdDomReload) {
                if (fs.existsSync(targetIndex)) {
                  await activeWin.loadFile(targetIndex);
                } else {
                  activeWin.webContents.reloadIgnoringCache();
                }
                res.uiReloadedFrom = targetIndex;
              } else {
                res.prodUiReloadProtected = true;
              }
              if (hpVer || hpAt) {
                const injectParts = [];
                if (hpVer) injectParts.push(`window.__HUB_ELECTRON_VERSION__ = ${JSON.stringify(hpVer)};`);
                if (hpAt) injectParts.push(`window.__HUB_ELECTRON_VERSION_AT__ = ${JSON.stringify(hpAt)};`);
                injectParts.push('window.dispatchEvent(new Event("hub:electron-dev-ready"));');
                activeWin.webContents.executeJavaScript(injectParts.join(" "), true).catch(() => {});
              }
            }
            res.hotPatchVersion = hpVer;
            if (hpAt) res.hotPatchUpdatedAt = hpAt;
          } catch {
            /* standalone node worker has no BrowserWindow */
          }
        }
        return send.json(ctx.res, 200, res);
      },
    },
    {
      id: "settings.runtimeGet",
      method: "GET",
      pattern: /^\/api\/settings\/runtime$/,
      handler(ctx) {
        const {
          getTargetMonitor,
          getMaxHeadlessSessions,
          resolveTargetDisplayWorkArea,
        } = require("../lib/app-settings.cjs");
        const now = Date.now();
        const running = sessionManager.listRunning() || [];
        const headlessRows = running.filter((r) => r.headless === true || r.shadowLane === true);
        const activeHeadlessCount = headlessRows.length;
        const activeHeadedCount = running.filter((r) => r.headless !== true && r.shadowLane !== true).length;
        const headlessSessions = headlessRows.map((r) => {
          const launchedAt = Number(r.launchedAt || 0);
          const lastActivityAt = Number(r.lastActivityAt || launchedAt || now);
          return {
            id: String(r.id || r.profileId || ""),
            code: String(r.name || r.id || "").slice(0, 8),
            callerId: normalizeAgentCallerId(r.callerId || "agent:inline"),
            supportChatProtected: Boolean(r.supportChatProtected),
            uptimeMs: launchedAt > 0 ? Math.max(0, now - launchedAt) : 0,
            idleMs: lastActivityAt > 0 ? Math.max(0, now - lastActivityAt) : 0,
            shadowLane: Boolean(r.shadowLane),
          };
        });
        const resolved = resolveTargetDisplayWorkArea();
        let openBrowserWindows = [];
        try {
          if (Date.now() - _chromeWinListCache.atMs < CHROME_WIN_LIST_CACHE_TTL_MS) {
            openBrowserWindows = _chromeWinListCache.rows;
          } else {
            const { listProfileChromeWindowsNative } = require("../lib/taskbar-apply-worker.cjs");
            openBrowserWindows = listProfileChromeWindowsNative();
            _chromeWinListCache = { atMs: Date.now(), rows: openBrowserWindows };
          }
        } catch {
          /* ignore */
        }
        return send.json(ctx.res, 200, {
          ok: true,
          targetMonitor: getTargetMonitor(),
          maxHeadlessSessions: getMaxHeadlessSessions(),
          activeHeadlessCount,
          activeHeadedCount,
          headlessSessions,
          openBrowserWindows,
          totalMonitors: resolved.totalMonitors,
          resolvedDisplayIndex: resolved.displayIndex,
          resolvedWorkArea: resolved.workArea,
        });
      },
    },
    {
      id: "settings.runtimePost",
      method: "POST",
      pattern: /^\/api\/settings\/runtime$/,
      async handler(ctx) {
        const {
          getTargetMonitor,
          setTargetMonitor,
          getMaxHeadlessSessions,
          setMaxHeadlessSessions,
          resolveTargetDisplayWorkArea,
        } = require("../lib/app-settings.cjs");
        const body = ctx.body || {};
        if (body.targetMonitor !== undefined) {
          setTargetMonitor(body.targetMonitor);
        }
        if (body.maxHeadlessSessions !== undefined) {
          setMaxHeadlessSessions(body.maxHeadlessSessions);
        }
        let drainedCount = 0;
        let reapedZombiesCount = 0;
        if (typeof body.stopCallerId === "string" && body.stopCallerId.trim()) {
          const targetCaller = normalizeAgentCallerId(body.stopCallerId.trim());
          const matching = (sessionManager.listRunning() || []).filter(
            (r) =>
              (r.headless === true || r.shadowLane === true) &&
              normalizeAgentCallerId(r.callerId || "agent:inline") === targetCaller,
          );
          try {
            const locks = readPriorityLocks();
            let lockChanged = false;
            const matchingIds = new Set(matching.map((m) => String(m.id || m.profileId || "")));
            for (const [k, v] of Object.entries(locks)) {
              if (
                normalizeAgentCallerId(v?.owner || "") === targetCaller ||
                (v?.stealthId && matchingIds.has(String(v.stealthId)))
              ) {
                delete locks[k];
                lockChanged = true;
              }
            }
            if (lockChanged) writePriorityLocks(locks);
          } catch {
            /* ignore */
          }
          for (const row of matching) {
            try {
              await sessionManager.close(row.id, {
                force: true,
                forcePriority: true,
                ignoreIfUserInteractive: true,
              });
              drainedCount += 1;
            } catch {
              /* ignore */
            }
          }
          // Also terminate any matching daemon / inline PID so the stopped caller does not immediately respawn
          try {
            const inlineMatch = targetCaller.match(/^agent:inline-(\d+)$/);
            if (inlineMatch) {
              try {
                process.kill(Number(inlineMatch[1]));
              } catch {
                /* ignore */
              }
            } else {
              const slug = targetCaller.replace(/^agent:/, "");
              const lockFile = path.join("E:\\Dev\\.system_generated\\worker-singleton-locks", `${slug}.json`);
              if (fs.existsSync(lockFile)) {
                const lData = JSON.parse(fs.readFileSync(lockFile, "utf8")) || {};
                if (Number(lData.pid) > 0) {
                  try {
                    process.kill(Number(lData.pid));
                  } catch {
                    /* ignore */
                  }
                }
                fs.unlinkSync(lockFile);
              }
            }
          } catch {
            /* ignore */
          }
        }
        if (body.drainIdleHeadless === true) {
          const minZombieAgeMs = Number.isFinite(Number(body.minZombieAgeMs))
            ? Math.max(15_000, Number(body.minZombieAgeMs))
            : 60_000;
          let sweepRes = null;
          try {
            const { runWorkerGuardSweep } = require("../lib/agent-worker-memory-guard.cjs");
            const maxIdleMs = Number.isFinite(Number(body.maxIdleMs)) ? Math.max(0, Number(body.maxIdleMs)) : 5000;
            sweepRes = await runWorkerGuardSweep({
              sessionManager,
              maxIdleMs,
              reapUntrackedZombies: process.env.STEALTH_AGENT_WORKER === "1",
              minZombieAgeMs,
            });
            drainedCount = Array.isArray(sweepRes?.evictedNow) ? sweepRes.evictedNow.length : 0;
            if (drainedCount === 0 && body.forceDrainAllHeadless === true) {
              const before = (sessionManager.listRunning() || []).filter(
                (r) => (r.headless === true || r.shadowLane === true) && !r.supportChatProtected,
              );
              for (const row of before) {
                await sessionManager
                  .close(row.id, { force: true, forcePriority: true, ignoreIfUserInteractive: true })
                  .catch(() => undefined);
              }
              drainedCount = before.length;
            }
          } catch {
            /* ignore */
          }
          try {
            if (sweepRes?.untrackedZombiesReaped) {
              reapedZombiesCount = Number(
                sweepRes.untrackedZombiesReaped.rootTrees || sweepRes.untrackedZombiesReaped.killed || 0,
              );
            } else {
              const reapRes = sessionManager.reapUntrackedHeadlessZombiesNow?.({ minAgeMs: minZombieAgeMs });
              reapedZombiesCount = Number(reapRes?.rootTrees || reapRes?.killed || 0);
            }
            drainedCount += reapedZombiesCount;
          } catch {
            /* ignore */
          }
        }
        const resolved = resolveTargetDisplayWorkArea();
        let movedBrowsersCount = 0;
        if (body.moveConsoleNow === true) {
          try {
            const { BrowserWindow } = require("electron");
            const wa = resolved.workArea;
            for (const win of BrowserWindow.getAllWindows()) {
              if (win.isDestroyed()) continue;
              if (win.isMaximized()) win.unmaximize();
              win.setBounds({
                x: wa.x + Math.max(20, Math.round((wa.width - Math.min(1440, wa.width - 80)) / 2)),
                y: wa.y + Math.max(20, Math.round((wa.height - Math.min(900, wa.height - 80)) / 2)),
                width: Math.min(1440, wa.width - 80),
                height: Math.min(900, wa.height - 80),
              });
              win.maximize();
            }
          } catch {
            /* ignore if headless worker */
          }
        }
        if (body.moveBrowsersNow === true) {
          _chromeWinListCache = { atMs: 0, rows: [] };
          try {
            const { moveChromeWindowsToTargetWorkAreaNative } = require("../lib/taskbar-apply-worker.cjs");
            const mv = moveChromeWindowsToTargetWorkAreaNative(resolved.workArea, {
              allHeaded: true,
              maximize: true,
              forceMoveExisting: true,
            });
            movedBrowsersCount = Number(mv?.moved) || 0;
          } catch {
            /* ignore */
          }
          try {
            const headedRunning = (sessionManager.listRunning() || []).filter(
              (r) => r.headless !== true && r.shadowLane !== true,
            );
            for (const row of headedRunning) {
              await sessionManager.focusProfile(row.id).catch(() => undefined);
            }
          } catch {
            /* ignore */
          }
        }
        const now = Date.now();
        const running = sessionManager.listRunning() || [];
        const headlessRows = running.filter((r) => r.headless === true || r.shadowLane === true);
        const activeHeadlessCount = headlessRows.length;
        const activeHeadedCount = running.filter((r) => r.headless !== true && r.shadowLane !== true).length;
        const headlessSessions = headlessRows.map((r) => {
          const launchedAt = Number(r.launchedAt || 0);
          const lastActivityAt = Number(r.lastActivityAt || launchedAt || now);
          return {
            id: String(r.id || r.profileId || ""),
            code: String(r.name || r.id || "").slice(0, 8),
            callerId: String(r.callerId || "default-agent"),
            supportChatProtected: Boolean(r.supportChatProtected),
            uptimeMs: launchedAt > 0 ? Math.max(0, now - launchedAt) : 0,
            idleMs: lastActivityAt > 0 ? Math.max(0, now - lastActivityAt) : 0,
            shadowLane: Boolean(r.shadowLane),
          };
        });
        return send.json(ctx.res, 200, {
          ok: true,
          targetMonitor: getTargetMonitor(),
          maxHeadlessSessions: getMaxHeadlessSessions(),
          activeHeadlessCount,
          activeHeadedCount,
          headlessSessions,
          drainedCount,
          reapedZombiesCount,
          movedBrowsersCount,
          totalMonitors: resolved.totalMonitors,
          resolvedDisplayIndex: resolved.displayIndex,
          resolvedWorkArea: resolved.workArea,
        });
      },
    },
    {
      id: "system.workerGuardGet",
      method: "GET",
      pattern: /^\/api\/system\/worker-guard$/,
      handler(ctx) {
        const { getWorkerGuardState } = require("../lib/agent-worker-memory-guard.cjs");
        return send.json(ctx.res, 200, { ok: true, ...getWorkerGuardState(sessionManager) });
      },
    },
    {
      id: "system.workerGuardSweep",
      method: "POST",
      pattern: /^\/api\/system\/worker-guard$/,
      async handler(ctx) {
        const { runWorkerGuardSweep } = require("../lib/agent-worker-memory-guard.cjs");
        const maxRamMb = Number(ctx.body?.maxRamMb) || undefined;
        const maxIdleMs = Number(ctx.body?.maxIdleMs) || undefined;
        const res = await runWorkerGuardSweep({ sessionManager, maxRamMb, maxIdleMs });
        return send.json(ctx.res, 200, res);
      },
    },
    {
      id: "system.stabilitySummary",
      method: "GET",
      pattern: /^\/api\/system\/stability-summary$/,
      async handler(ctx) {
        const os = require("node:os");
        const { summarizeLifecycleLog } = require("../lib/shutdown-log.cjs");
        const { resolveRealOperatorHomeEnv } = (() => {
          try {
            return require("../../../scripts/lib/win-shell-env.cjs");
          } catch {
            return {};
          }
        })();
        const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || "";
        const lifecycle = summarizeLifecycleLog(root, 120);

        const workerPort = Number(process.env.STEALTH_AGENT_WORKER_PORT || 6004);
        let worker6004 = { online: false, port: workerPort, pid: null, uptimeSec: null, crashGuardLines: 0, lastCrashGuardLine: null };
        try {
          const r = await fetch(`http://127.0.0.1:${workerPort}/api/health`, {
            signal: AbortSignal.timeout(450),
          });
          if (r.ok) {
            const j = await r.json().catch(() => null);
            worker6004.online = Boolean(j?.ok);
            worker6004.pid = Number.isInteger(j?.pid) ? j.pid : null;
            worker6004.uptimeSec = Number.isFinite(j?.uptimeSec) ? j.uptimeSec : null;
          }
        } catch {
          /* worker offline */
        }
        const selfPort = Number(process.env.STEALTH_API_PORT || 6003) || 6003;
        if (worker6004.online && worker6004.pid == null && selfPort !== workerPort) {
          try {
            const sr = await fetch(`http://127.0.0.1:${workerPort}/api/system/stability-summary`, {
              signal: AbortSignal.timeout(350),
            });
            if (sr.ok) {
              const sj = await sr.json().catch(() => null);
              if (sj?.console?.pid) worker6004.pid = sj.console.pid;
              if (Number.isFinite(sj?.console?.uptimeSec)) worker6004.uptimeSec = sj.console.uptimeSec;
            }
          } catch {
            /* ignore fallback */
          }
        }

        try {
          const baseEnv = typeof resolveRealOperatorHomeEnv === "function" ? resolveRealOperatorHomeEnv(process.env) : process.env;
          const appDataDir = baseEnv.APPDATA || path.join(os.homedir(), "AppData", "Roaming");
          const workerLog = path.join(appDataDir, `stealth-agent-worker-${workerPort}`, "runtime", "worker-crash-guard.log");
          if (fs.existsSync(workerLog)) {
            const lines = fs.readFileSync(workerLog, "utf8").trim().split(/\r?\n/).filter(Boolean);
            worker6004.crashGuardLines = lines.length;
            worker6004.lastCrashGuardLine = lines.length > 0 ? lines[lines.length - 1].slice(0, 220) : null;
          }
        } catch {
          /* ignore */
        }

        const shipLogsCandidates = [
          path.resolve(productRoot || path.join(__dirname, "..", ".."), "..", ".ship", "logs"),
          "E:\\Dev\\Tool\\.ship\\logs",
        ];
        const shipLogsDir =
          shipLogsCandidates.find(
            (dir) =>
              fs.existsSync(path.join(dir, "stealth-p0003-keepalive.state.json")) ||
              fs.existsSync(path.join(dir, "stealth-p0003-keepalive.lock.json")),
          ) ||
          shipLogsCandidates.find((dir) => fs.existsSync(dir)) ||
          shipLogsCandidates[0];
        let keepaliveMutex = {
          locked: false,
          holderPid: null,
          holderCaller: null,
          lastStatus: null,
          lastCaller: null,
          lastUpdatedAt: null,
          ageSec: null,
        };
        try {
          const lockPath = path.join(shipLogsDir, "stealth-p0003-keepalive.lock.json");
          if (fs.existsSync(lockPath)) {
            const lockObj = JSON.parse(fs.readFileSync(lockPath, "utf8") || "null");
            if (lockObj && typeof lockObj === "object") {
              keepaliveMutex.locked = true;
              keepaliveMutex.holderPid = Number(lockObj.pid || 0) || null;
              keepaliveMutex.holderCaller = lockObj.caller ? String(lockObj.caller) : null;
            }
          }
        } catch {
          /* ignore */
        }
        try {
          const statePath = path.join(shipLogsDir, "stealth-p0003-keepalive.state.json");
          if (fs.existsSync(statePath)) {
            const stateObj = JSON.parse(fs.readFileSync(statePath, "utf8") || "null");
            if (stateObj && typeof stateObj === "object") {
              keepaliveMutex.lastStatus = stateObj.status ? String(stateObj.status) : null;
              keepaliveMutex.lastCaller = stateObj.caller ? String(stateObj.caller) : null;
              keepaliveMutex.lastUpdatedAt = stateObj.updatedAt ? String(stateObj.updatedAt) : null;
              if (Number.isFinite(stateObj.updatedAtMs)) {
                keepaliveMutex.ageSec = Math.max(0, Math.round((Date.now() - Number(stateObj.updatedAtMs)) / 1000));
              }
            }
          }
        } catch {
          /* ignore */
        }

        let pkgVersion = "";
        try {
          const pkg = JSON.parse(fs.readFileSync(path.join(productRoot || path.join(__dirname, "..", ".."), "package.json"), "utf8"));
          pkgVersion = String(pkg?.version || "");
        } catch {
          /* ignore */
        }

        return send.json(ctx.res, 200, {
          ok: true,
          console: {
            version: pkgVersion,
            apiPort: Number(process.env.STEALTH_API_PORT || 6003) || 6003,
            pid: process.pid,
            uptimeSec: Math.round(process.uptime()),
            exitListeners: process.listenerCount("exit"),
          },
          lifecycle,
          worker6004,
          keepaliveMutex,
        });
      },
    },
    {
      id: "catalog.checkpoint",
      method: "POST",
      pattern: /^\/api\/catalog\/checkpoint$/,
      handler(ctx) {
        try {
          const { checkpointDatabase, getDb } = require("../db/init.cjs");
          if (ctx.body?.reindex) {
            const db = getDb();
            for (const idx of [
              "idx_profiles_updated_at",
              "idx_profiles_group_id",
              "idx_profiles_fingerprint_seed",
              "idx_profiles_status",
            ]) {
              try {
                db.exec(`DROP INDEX IF EXISTS ${idx};`);
              } catch {
                /* ignore */
              }
            }
            db.exec("CREATE INDEX IF NOT EXISTS idx_profiles_updated_at ON profiles(updated_at);");
            db.exec("CREATE INDEX IF NOT EXISTS idx_profiles_group_id ON profiles(group_id);");
            db.exec("CREATE INDEX IF NOT EXISTS idx_profiles_fingerprint_seed ON profiles(fingerprint_seed);");
            db.exec("CREATE INDEX IF NOT EXISTS idx_profiles_status ON profiles(status);");
          }
          checkpointDatabase({ truncate: true });
          return send.json(ctx.res, 200, { ok: true, checkpoint: true, reindexed: Boolean(ctx.body?.reindex) });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          return send.json(ctx.res, 500, { ok: false, error: message });
        }
      },
    },
    {
      id: "system.vaultMaintenance",
      method: "POST",
      pattern: /^\/api\/system\/vault-maintenance$/,
      handler(ctx) {
        try {
          const minWalBytes = Number.isFinite(Number(ctx.body?.minWalBytes))
            ? Math.max(0, Number(ctx.body.minWalBytes))
            : 0;
          const result = runVaultMaintenanceAction({ minWalBytes });
          return send.json(ctx.res, 200, result);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          return send.json(ctx.res, 500, { ok: false, error: message });
        }
      },
    },
    {
      id: "system.runtimeTelemetry",
      method: "GET",
      pattern: /^\/api\/system\/runtime-telemetry$/,
      async handler(ctx) {
        const apiPort = Number(process.env.STEALTH_API_PORT || 6003);
        const { geoip, nativeScan, launchScheduler } = collectLocalRuntimeTelemetry(sessionManager);
        const wantWorker = apiPort === 6003 && ctx.query?.get?.("includeWorker") !== "0";
        const worker6004 = wantWorker ? await fetchWorkerRuntimeTelemetryHttp() : null;
        const vaultHealth = apiPort === 6003 ? collectVaultHealthTelemetry() : null;
        return send.json(ctx.res, 200, {
          ok: true,
          apiPort,
          pid: process.pid,
          uptimeSec: Math.round(process.uptime()),
          geoip,
          nativeScan,
          ...(launchScheduler ? { launchScheduler } : {}),
          ...(vaultHealth ? { vaultHealth } : {}),
          ...(worker6004 ? { worker6004 } : {}),
        });
      },
    },
    {
      id: "system.stagedAsarGet",
      method: "GET",
      pattern: /^\/api\/system\/staged-asar$/,
      async handler(ctx) {
        const apiPort = Number(process.env.STEALTH_API_PORT || 6003);
        const workerSessions = apiPort === 6003 ? await fetchWorkerRunningSessionsHttp() : [];
        const { getStagedAsarPromotionStatus } = require("../lib/staged-asar-status.cjs");
        const status = getStagedAsarPromotionStatus({
          sessionManager,
          extraSessions: workerSessions,
          includeSameVersionHashDiff: Boolean(ctx.query?.get?.("includeHashDiff") === "1"),
        });
        return send.json(ctx.res, 200, {
          ok: true,
          apiPort,
          ...status,
        });
      },
    },
    {
      id: "system.restartStaged",
      method: "POST",
      pattern: /^\/api\/system\/restart-staged$/,
      async handler(ctx) {
        const apiPort = Number(process.env.STEALTH_API_PORT || 6003);
        if (process.env.STEALTH_AGENT_WORKER === "1") {
          return send.json(ctx.res, 409, {
            ok: false,
            error: "worker_cannot_restart_main",
            message: "Send restart-staged to the main Stealth console (:6003).",
          });
        }
        const workerSessions = apiPort === 6003 ? await fetchWorkerRunningSessionsHttp() : [];
        const {
          getStagedAsarPromotionStatus,
          scheduleStagedAsarSwapAndRelaunch,
        } = require("../lib/staged-asar-status.cjs");
        const status = getStagedAsarPromotionStatus({
          sessionManager,
          extraSessions: workerSessions,
          includeSameVersionHashDiff: ctx.body?.allowSameVersionHashDiff !== false,
        });
        if (!status.restartPendingForStagedAsar) {
          return send.json(ctx.res, 409, {
            ok: false,
            error: "no_staged_asar_pending",
            message: "Base app.asar is already up to date.",
            status,
          });
        }
        if (status.activeHeadedCount > 0 && ctx.body?.force !== true) {
          return send.json(ctx.res, 409, {
            ok: false,
            error: "headed_sessions_active",
            activeHeadedCount: status.activeHeadedCount,
            message: `Cannot restart while ${status.activeHeadedCount} headed profile(s) are open.`,
            status,
          });
        }
        try {
          const { verifyStagedAsarIntegrity } = require("../lib/agent-worker-memory-guard.cjs");
          const check = verifyStagedAsarIntegrity(path.join(status.resourcesDir, "app.asar.staged"));
          if (!check.ok) {
            return send.json(ctx.res, 409, {
              ok: false,
              error: check.reason || "staged_asar_integrity_failed",
              message: "Staged app.asar failed integrity verification.",
              check,
            });
          }
        } catch (err) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
        if (status.activeHeadlessCount > 0 && typeof sessionManager?.closeAll === "function") {
          try {
            await sessionManager.closeAll({ headlessOnly: true });
          } catch {
            /* best effort headless drain */
          }
        }
        const scheduled = scheduleStagedAsarSwapAndRelaunch({
          parentPid: process.pid,
          resourcesDir: status.resourcesDir,
        });
        if (!scheduled.scheduled) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: scheduled.reason || "swap_relaunch_schedule_failed",
            scheduled,
          });
        }
        try {
          const { markAppQuitting } = require("../lib/app-quit-state.cjs");
          markAppQuitting();
        } catch {
          /* ignore */
        }
        try {
          const { flushScheduledLastOpenedCheckpoint } = require("../db/last-opened-durability.cjs");
          const { checkpointDatabase } = require("../db/init.cjs");
          flushScheduledLastOpenedCheckpoint(checkpointDatabase);
        } catch {
          /* ignore */
        }
        try {
          require("../db/init.cjs").closeDatabase?.();
        } catch {
          /* ignore */
        }
        try {
          require("electron").app?.releaseSingleInstanceLock?.();
        } catch {
          /* ignore */
        }
        setTimeout(() => {
          try {
            require("electron").app?.exit?.(0);
          } catch {
            /* ignore */
          }
          process.exit(0);
        }, 180);
        return send.json(ctx.res, 200, {
          ok: true,
          restarting: true,
          fromVersion: status.baseAsarVersion,
          toVersion: status.stagedVersion,
          scheduled,
        });
      },
    },
    {
      id: "profiles.mirrorsSync100xx",
      method: "POST",
      pattern: /^\/api\/profiles\/mirrors\/sync-100xx$/,
      async handler(ctx) {
        try {
          const body = ctx.body || {};
          const codes = Array.isArray(body.codes) ? body.codes : null;
          const force = Boolean(body.force);
          const preserveGoogleAuth =
            body.preserveGoogleAuth === undefined ? undefined : Boolean(body.preserveGoogleAuth);
          const preserveWorkspaceAuth =
            body.preserveWorkspaceAuth === undefined ? undefined : Boolean(body.preserveWorkspaceAuth);
          const cloneSessionAndExtensions =
            body.cloneSessionAndExtensions === undefined ? undefined : Boolean(body.cloneSessionAndExtensions);
          const independentMirror =
            body.independentMirror === undefined ? undefined : Boolean(body.independentMirror);
          const allowBackupWhenSourceLocked = Boolean(body.allowBackupWhenSourceLocked);
          const { syncAllPersonalMirrors10001To10020 } = require("../lib/agent-personal-mirror-100xx.cjs");
          const resolvedRoot = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
          const res = syncAllPersonalMirrors10001To10020({
            profileService,
            userDataRoot: resolvedRoot,
            force,
            preserveGoogleAuth,
            preserveWorkspaceAuth,
            cloneSessionAndExtensions,
            independentMirror,
            allowBackupWhenSourceLocked,
            codes,
          });
          return send.json(ctx.res, 200, res);
        } catch (err) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      },
    },
    {
      id: "profiles.cookiesBackupSweep",
      method: "POST",
      pattern: /^\/api\/profiles\/cookies\/backup-sweep$/,
      async handler(ctx) {
        try {
          const body = ctx.body || {};
          const includeNativeSlot = body.includeNativeSlot !== false;
          const maxHealOrSnap = Number(body.maxHealOrSnap || 0) || 0;
          const background = Boolean(body.background);
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const {
            sweepAllClosedProfilesCookieBackup,
            runCookieBackupSweepInWorker,
          } = require("../lib/profile-cookie-guard.cjs");
          const resolvedRoot = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
          const profilesRoot = resolveProfilesRoot(resolvedRoot);
          if (background) {
            void runCookieBackupSweepInWorker({
              profilesRoot,
              profileService,
              includeNativeSlot,
              maxHealOrSnap: maxHealOrSnap || 250,
            }).catch(() => undefined);
            return send.json(ctx.res, 200, { ok: true, scheduledInWorker: true, profilesRoot });
          }
          const res =
            body.viaWorker === true
              ? await runCookieBackupSweepInWorker({
                  profilesRoot,
                  profileService,
                  includeNativeSlot,
                  maxHealOrSnap,
                })
              : sweepAllClosedProfilesCookieBackup({
                  profilesRoot,
                  profileService,
                  includeNativeSlot,
                  maxHealOrSnap,
                });
          return send.json(ctx.res, 200, res);
        } catch (err) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      },
    },
  ];
}

module.exports = {
  buildSystemAndRuntimeRoutes,
};
