"use strict";

/**
 * @dev/hub-desktop-host-kit — Canonical Electron Main & Preload Desktop Host Kit (`desktop-host-kit.cjs`)
 *
 * Synced into `<productRoot>/electron/lib/desktop-host-kit.cjs` via `Tool/scripts/lib/sync-electron-shared-libs.cjs`
 * so packaged `app.asar` builds (`P0001`, `P0003`, `P0006`, `P0009`, `P0010`) stay 100% self-contained.
 *
 * Unifies:
 * 1. Product version resolution (`resolveDesktopProductVersion`) — prevents unpackaged `app.getVersion()` from returning Electron runtime `42.x`.
 * 2. Semver comparison & `latest.yml` parser (`compareSemver`, `parseLatestYml`, `hasPackagedAppUpdateYml`).
 * 3. Fresh workspace `dist/index.html` vs `app.asar` resolution (`resolveLocalDistIndexHtml`).
 * 4. Unified `electron-updater` + direct GitHub Releases `latest.yml` HTTPS fallback IPC controller (`createDesktopUpdaterIpcController`).
 * 5. Preload `HubDesktopUpdateBridge` factory (`createPreloadUpdateBridge`).
 */

const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const https = require("node:https");
const Module = require("node:module");
const os = require("node:os");
const path = require("node:path");

const rawFs = (() => {
  try {
    return require("original-fs");
  } catch {
    return fs;
  }
})();

const DEFAULT_STAGED_EARLY_PENDING_MS = 2 * 60 * 60 * 1000;
const DEFAULT_STAGED_EARLY_IDLE_PENDING_MS = 30 * 60 * 1000;
const DEFAULT_STAGED_MAX_PENDING_MS = 24 * 60 * 60 * 1000;
const MIN_VALID_STAGED_ASAR_BYTES = 10_000_000;
const _desktopFileShaCache = new Map();

function resolveDesktopPreloadWindowsHidePath(opts = {}) {
  if (process.platform !== "win32") return "";
  const resourcesDir =
    opts.resourcesDir || (typeof process.resourcesPath === "string" ? process.resourcesPath : "");
  const productRoot = opts.productRoot || "";
  const envHint = String(process.env.HUB_PRELOAD_WINDOWS_HIDE || "").trim();
  const candidates = [
    envHint,
    resourcesDir ? path.join(resourcesDir, "hot-patch", "electron", "lib", "preload-windows-hide.cjs") : "",
    resourcesDir ? path.join(resourcesDir, "hot-patch", "scripts", "lib", "preload-windows-hide.cjs") : "",
    resourcesDir ? path.join(resourcesDir, "scripts", "lib", "preload-windows-hide.cjs") : "",
    path.join(__dirname, "preload-windows-hide.cjs"),
    productRoot ? path.resolve(productRoot, "..", "scripts", "lib", "preload-windows-hide.cjs") : "",
    path.resolve(__dirname, "..", "..", "scripts", "lib", "preload-windows-hide.cjs"),
    path.resolve(__dirname, "..", "..", "..", "scripts", "lib", "preload-windows-hide.cjs"),
    path.resolve(__dirname, "..", "..", "Tool", "scripts", "lib", "preload-windows-hide.cjs"),
    "E:\\Dev\\Tool\\scripts\\lib\\preload-windows-hide.cjs",
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch {
      /* ignore */
    }
  }
  return "";
}

function ensureDesktopWindowsHideGuard(opts = {}) {
  if (process.platform !== "win32" || process.env.FORCE_VISIBLE_CONSOLE === "1") {
    return { installed: false, source: "skipped" };
  }
  const cp = require("node:child_process");
  const preloadPath = resolveDesktopPreloadWindowsHidePath(opts);
  if (preloadPath && !cp.__windowsHideGuardV2Installed) {
    try {
      require(preloadPath);
      if (cp.__windowsHideGuardV2Installed) {
        return { installed: true, source: preloadPath };
      }
    } catch {
      /* fall through to self-contained V2 fallback */
    }
  }
  if (!cp.__windowsHideGuardV2Installed) {
    try {
      const hasInherit = (o) =>
        o && (o.stdio === "inherit" || (Array.isArray(o.stdio) && o.stdio.includes("inherit")));
      if (cp.ChildProcess?.prototype?.spawn) {
        const origProtoSpawn = cp.ChildProcess.prototype.spawn;
        cp.ChildProcess.prototype.spawn = function safeDesktopProtoSpawn(options) {
          if (options && typeof options === "object") {
            if (options.windowsHide === undefined) options.windowsHide = true;
            const f = String(options.file || "");
            const isChromiumHeadless =
              /(?:^|[\\/])(?:chrome-headless\.exe|chrome-headless-shell\.exe|headless_shell\.exe)$/i.test(f) ||
              (/[\\/]chrome\.exe$/i.test(f) &&
                Array.isArray(options.args) &&
                options.args.some((a) => typeof a === "string" && /^--headless(?:=|$)/i.test(a)));
            if (isChromiumHeadless && !hasInherit(options)) {
              options.windowsHide = true;
              options.detached = false;
            }
          }
          return origProtoSpawn.call(this, options);
        };
      }
      const injectAsyncHide = (args) => {
        if (args.length === 1) return [args[0], { windowsHide: true }];
        if (args.length === 2) {
          if (Array.isArray(args[1])) return [args[0], args[1], { windowsHide: true }];
          if (typeof args[1] === "function") return [args[0], { windowsHide: true }, args[1]];
          if (args[1] && typeof args[1] === "object") {
            return [args[0], { ...args[1], windowsHide: args[1].windowsHide === undefined ? true : args[1].windowsHide }];
          }
          return [args[0], args[1], { windowsHide: true }];
        }
        if (args.length >= 3) {
          const out = [...args];
          if (Array.isArray(out[1])) {
            if (typeof out[2] === "function") out.splice(2, 0, { windowsHide: true });
            else if (out[2] && typeof out[2] === "object") {
              out[2] = { ...out[2], windowsHide: out[2].windowsHide === undefined ? true : out[2].windowsHide };
            } else if (out[2] === undefined) out[2] = { windowsHide: true };
          } else if (out[1] && typeof out[1] === "object") {
            out[1] = { ...out[1], windowsHide: out[1].windowsHide === undefined ? true : out[1].windowsHide };
          } else if (out[1] === undefined) out[1] = { windowsHide: true };
          return out;
        }
        return args;
      };
      for (const fnName of ["spawn", "execFile", "exec", "fork"]) {
        if (typeof cp[fnName] === "function") {
          const origFn = cp[fnName];
          cp[fnName] = function safeDesktopAsyncSpawn(...callArgs) {
            return origFn.apply(this, injectAsyncHide(callArgs));
          };
        }
      }
      const withSyncHide = (origFn) =>
        function safeDesktopSyncSpawn(file, args, options) {
          if (Array.isArray(args)) {
            const nextOpts =
              options && typeof options === "object"
                ? { ...options, windowsHide: options.windowsHide === undefined ? true : options.windowsHide }
                : { windowsHide: true };
            return origFn.call(this, file, args, nextOpts);
          }
          if (args && typeof args === "object") {
            return origFn.call(this, file, {
              ...args,
              windowsHide: args.windowsHide === undefined ? true : args.windowsHide,
            });
          }
          return origFn.call(this, file, { windowsHide: true });
        };
      if (typeof cp.spawnSync === "function") cp.spawnSync = withSyncHide(cp.spawnSync);
      if (typeof cp.execFileSync === "function") cp.execFileSync = withSyncHide(cp.execFileSync);
      if (typeof cp.execSync === "function") {
        const origExecSync = cp.execSync;
        cp.execSync = function safeDesktopExecSync(command, options) {
          const nextOpts =
            options && typeof options === "object"
              ? { ...options, windowsHide: options.windowsHide === undefined ? true : options.windowsHide }
              : { windowsHide: true };
          return origExecSync.call(this, command, nextOpts);
        };
      }
      cp.__windowsHideGuardInstalled = true;
      cp.__windowsHideGuardV2Installed = true;
      if (typeof Module.syncBuiltinESMExports === "function") {
        Module.syncBuiltinESMExports();
      }
      return { installed: true, source: "inline-v2-fallback" };
    } catch {
      return { installed: false, source: "error" };
    }
  }
  return { installed: true, source: preloadPath || "already-installed" };
}

ensureDesktopWindowsHideGuard();

const { spawn, spawnSync } = require("node:child_process");

function compareSemver(a, b) {
  const pa = String(a || "")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b || "")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => Number.parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i += 1) {
    if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    if ((pa[i] || 0) < (pb[i] || 0)) return -1;
  }
  return 0;
}

function parseLatestYml(ymlText) {
  const verMatch = String(ymlText || "").match(/^version:\s*['"]?([^\r\n'"]+)['"]?/m);
  const pathMatch = String(ymlText || "").match(/^path:\s*['"]?([^\r\n'"]+)['"]?/m);
  const dateMatch = String(ymlText || "").match(/^releaseDate:\s*['"]?([^\r\n'"]+)['"]?/m);
  return {
    version: verMatch ? verMatch[1].trim() : "",
    fileName: pathMatch ? pathMatch[1].trim() : "",
    releaseDate: dateMatch ? dateMatch[1].trim() : "",
  };
}

function hasPackagedAppUpdateYml(app) {
  if (!app?.isPackaged) return false;
  try {
    return fs.existsSync(path.join(process.resourcesPath || "", "app-update.yml"));
  } catch {
    return false;
  }
}

function readVersionFromPackageJson(pkgPath) {
  try {
    if (!pkgPath || !fs.existsSync(pkgPath)) return "";
    const raw = fs.readFileSync(pkgPath, "utf8");
    if (!raw || raw.includes("\u0000")) return "";
    return String(JSON.parse(raw)?.version || "").trim();
  } catch {
    return "";
  }
}

function isHotPatchFreshForResources(resourcesDir) {
  if (!resourcesDir) return false;
  const hotDir = path.join(resourcesDir, "hot-patch");
  if (!fs.existsSync(hotDir)) return false;
  const hotVer = readVersionFromPackageJson(path.join(hotDir, "package.json"));
  if (!hotVer) return false;
  const baseVer = readVersionFromPackageJson(path.join(resourcesDir, "app.asar", "package.json"));
  if (baseVer && compareSemver(baseVer, hotVer) > 0) {
    return false;
  }
  return true;
}

function readUpdatedAtFromManifestJson(manifestPath) {
  try {
    if (!manifestPath || !fs.existsSync(manifestPath)) return "";
    const raw = fs.readFileSync(manifestPath, "utf8");
    if (!raw || raw.includes("\u0000")) return "";
    const at = String(JSON.parse(raw)?.manifestUpdatedAt || "").trim();
    return at && Number.isFinite(Date.parse(at)) ? at : "";
  } catch {
    return "";
  }
}

/**
 * Resolve newest `manifestUpdatedAt` timestamp across hot-patch, workspace, and app.asar manifests.
 */
function resolveDesktopProductVersionUpdatedAt(app, opts = {}) {
  const packaged = Boolean(app?.isPackaged);
  const electronDir = opts.electronDir || __dirname;
  const repoRoot = opts.repoRoot || (packaged ? process.resourcesPath || "" : path.resolve(electronDir, ".."));
  const isDevWorkspace =
    opts.isDevWorkspace ??
    (!packaged ||
      String(electronDir).toLowerCase().includes("\\e:\\dev\\") ||
      String(electronDir).toLowerCase().startsWith("e:\\dev\\"));

  let best = "";
  try {
    const devWorkspaceManifest = packaged
      ? path.resolve(process.resourcesPath || "", "..", "..", "..", "tool.manifest.json")
      : path.join(repoRoot, "tool.manifest.json");
    const localParentManifest = path.resolve(electronDir, "..", "tool.manifest.json");
    const localGrandParentManifest = path.resolve(electronDir, "..", "..", "tool.manifest.json");
    const hotPatchManifest =
      packaged && process.resourcesPath && isHotPatchFreshForResources(process.resourcesPath)
        ? path.join(process.resourcesPath, "hot-patch", "tool.manifest.json")
        : null;
    const asarManifest = packaged ? path.join(process.resourcesPath || "", "app.asar", "tool.manifest.json") : null;
    const altManifest = packaged ? path.join(process.resourcesPath || "", "app", "tool.manifest.json") : null;
    const candidates = isDevWorkspace
      ? [hotPatchManifest, devWorkspaceManifest, localParentManifest, localGrandParentManifest, asarManifest, altManifest]
      : [hotPatchManifest, asarManifest, altManifest, localParentManifest, localGrandParentManifest];
    for (const candidate of candidates) {
      const at = readUpdatedAtFromManifestJson(candidate);
      if (at && (!best || Date.parse(at) > Date.parse(best))) {
        best = at;
      }
    }
  } catch {
    /* ignore */
  }
  return best;
}

/**
 * Resolve true product version from `package.json` (never returning unpackaged Electron runtime semver).
 */
function resolveDesktopProductVersion(app, opts = {}) {
  const packaged = Boolean(app?.isPackaged);
  const electronDir = opts.electronDir || __dirname;
  const repoRoot = opts.repoRoot || (packaged ? process.resourcesPath || "" : path.resolve(electronDir, ".."));
  const envVersionKey = opts.envVersionKey || "";
  const isDevWorkspace =
    opts.isDevWorkspace ??
    (!packaged ||
      String(electronDir).toLowerCase().includes("\\e:\\dev\\") ||
      String(electronDir).toLowerCase().startsWith("e:\\dev\\"));

  try {
    const devWorkspacePkg = packaged
      ? path.resolve(process.resourcesPath || "", "..", "..", "..", "package.json")
      : path.join(repoRoot, "package.json");
    const localParentPkg = path.resolve(electronDir, "..", "package.json");
    const localGrandParentPkg = path.resolve(electronDir, "..", "..", "package.json");
    const hotPatchPkg =
      packaged && process.resourcesPath && isHotPatchFreshForResources(process.resourcesPath)
        ? path.join(process.resourcesPath, "hot-patch", "package.json")
        : null;
    const asarPkg = packaged ? path.join(process.resourcesPath || "", "app.asar", "package.json") : null;
    const altPkg = packaged ? path.join(process.resourcesPath || "", "app", "package.json") : null;
    const candidates = isDevWorkspace
      ? [hotPatchPkg, devWorkspacePkg, localParentPkg, localGrandParentPkg, asarPkg, altPkg]
      : [hotPatchPkg, asarPkg, altPkg, localParentPkg, localGrandParentPkg];
    for (const candidate of candidates) {
      if (!candidate || !fs.existsSync(candidate)) continue;
      const ver = readVersionFromPackageJson(candidate);
      if (ver) return ver;
    }
  } catch {
    /* fall through */
  }
  const fromEnv = envVersionKey ? String(process.env[envVersionKey] || "").trim() : "";
  const electronVer = String(app?.getVersion?.() || "").trim();
  if (fromEnv && (!packaged || fromEnv !== electronVer)) return fromEnv;
  return packaged ? electronVer : fromEnv || electronVer;
}

function promoteStagedHotPatchDist(hotDir) {
  if (!hotDir) return false;
  const nextDist = path.join(hotDir, "dist.next");
  const curDist = path.join(hotDir, "dist");
  const prevDist = path.join(hotDir, "dist.prev");
  try {
    if (!fs.existsSync(path.join(nextDist, "index.html"))) return false;
    if (fs.existsSync(prevDist)) {
      fs.rmSync(prevDist, { recursive: true, force: true });
    }
    if (fs.existsSync(curDist)) {
      fs.renameSync(curDist, prevDist);
    }
    fs.renameSync(nextDist, curDist);
    if (fs.existsSync(prevDist)) {
      try {
        fs.rmSync(prevDist, { recursive: true, force: true });
      } catch {
        /* non-fatal cleanup */
      }
    }
    return true;
  } catch {
    try {
      if (!fs.existsSync(path.join(curDist, "index.html")) && fs.existsSync(path.join(prevDist, "index.html"))) {
        fs.renameSync(prevDist, curDist);
      }
    } catch {
      /* ignore rollback error */
    }
    return false;
  }
}

/**
 * Prefer live workspace `dist/index.html` when unpacked build runs inside workspace and `dist` is newer than `app.asar`.
 */
function resolveLocalDistIndexHtml(app, electronDir) {
  const baseDir = electronDir || __dirname;
  const bundledDistHtml = fs.existsSync(path.resolve(baseDir, "..", "dist", "index.html"))
    ? path.resolve(baseDir, "..", "dist", "index.html")
    : path.resolve(baseDir, "..", "..", "dist", "index.html");
  if (!app?.isPackaged) {
    return bundledDistHtml;
  }
  try {
    const hotRoot =
      process.resourcesPath && isHotPatchFreshForResources(process.resourcesPath)
        ? path.join(process.resourcesPath, "hot-patch")
        : "";
    if (hotRoot) {
      promoteStagedHotPatchDist(hotRoot);
    }
    const hotPatchDistHtml = hotRoot ? path.join(hotRoot, "dist", "index.html") : "";
    if (hotPatchDistHtml && fs.existsSync(hotPatchDistHtml)) {
      return hotPatchDistHtml;
    }
    const workspaceDistHtml = path.resolve(process.resourcesPath || "", "..", "..", "dist", "index.html");
    const asarPath = path.join(process.resourcesPath || "", "app.asar");
    if (fs.existsSync(workspaceDistHtml)) {
      const workspaceStat = fs.statSync(workspaceDistHtml);
      const asarMtime = fs.existsSync(asarPath) ? fs.statSync(asarPath).mtimeMs : 0;
      if (workspaceStat.mtimeMs >= asarMtime) {
        return workspaceDistHtml;
      }
    }
  } catch {
    /* ignore */
  }
  return bundledDistHtml;
}

function fetchTextFollowingRedirects(url, userAgent = "Hub-Desktop-Updater/1.0", redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { "User-Agent": userAgent, Accept: "*/*" } },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(fetchTextFollowingRedirects(nextUrl, userAgent, redirectsLeft - 1));
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} fetching ${url}`));
          return;
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      },
    );
    req.setTimeout(10_000, () => {
      req.destroy(new Error("Update check timed out"));
    });
    req.on("error", reject);
  });
}

function downloadFileWithProgress(url, destPath, onProgress, userAgent = "Hub-Desktop-Updater/1.0", redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { "User-Agent": userAgent, Accept: "application/octet-stream,*/*" } },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location &&
          redirectsLeft > 0
        ) {
          res.resume();
          const nextUrl = new URL(res.headers.location, url).toString();
          resolve(downloadFileWithProgress(nextUrl, destPath, onProgress, userAgent, redirectsLeft - 1));
          return;
        }
        if (res.statusCode !== 200) {
          res.resume();
          reject(new Error(`HTTP ${res.statusCode} downloading update`));
          return;
        }
        const total = Number.parseInt(res.headers["content-length"] || "0", 10) || 0;
        let transferred = 0;
        const partPath = `${destPath}.${process.pid}.${Date.now()}.part`;
        const cleanupPart = () => {
          try {
            if (fs.existsSync(partPath)) fs.unlinkSync(partPath);
          } catch {
            /* ignore */
          }
        };
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        const out = fs.createWriteStream(partPath);
        res.on("data", (chunk) => {
          transferred += chunk.length;
          const percent = total > 0 ? Math.min(99, Math.round((transferred / total) * 100)) : 50;
          onProgress?.({ percent, transferred, total });
        });
        res.on("error", (err) => {
          out.destroy();
          cleanupPart();
          reject(err);
        });
        res.pipe(out);
        out.on("finish", () => {
          out.close(() => {
            try {
              if (fs.existsSync(destPath)) {
                try {
                  fs.unlinkSync(destPath);
                } catch {
                  fs.renameSync(destPath, `${destPath}.stale.${Date.now()}`);
                }
              }
              fs.renameSync(partPath, destPath);
              resolve(destPath);
            } catch (err) {
              try {
                fs.copyFileSync(partPath, destPath);
                cleanupPart();
                resolve(destPath);
              } catch {
                cleanupPart();
                reject(err);
              }
            }
          });
        });
        out.on("error", (err) => {
          cleanupPart();
          reject(err);
        });
      },
    );
    req.setTimeout(120_000, () => {
      req.destroy(new Error("Download timed out"));
    });
    req.on("error", reject);
  });
}

/**
 * Create a unified `HubDesktopUpdateBridge` IPC controller for Electron `main.cjs`.
 *
 * @param {{
 *   app: import("electron").App,
 *   ipcMain: import("electron").IpcMain,
 *   channelPrefix: string,
 *   productName?: string,
 *   githubRepo?: string,
 *   installerFallbackTemplate?: string,
 *   electronDir?: string,
 *   autoCheckDelayMs?: number,
 *   feedConfig?: Record<string, unknown> | null,
 *   resolveAuthToken?: ((app: import("electron").App) => string) | null,
 *   autoDownload?: boolean,
 *   autoInstallOnAppQuit?: boolean,
 *   disableDifferentialDownload?: boolean,
 *   legacyAppChannels?: boolean,
 *   onBeforeQuit?: () => void,
 * }} opts
 */
function createDesktopUpdaterIpcController(opts) {
  const {
    app,
    ipcMain,
    channelPrefix,
    productName = "Desktop App",
    githubRepo = "",
    installerFallbackTemplate = "",
    electronDir = __dirname,
    autoCheckDelayMs = 0,
    recheckIntervalMs = 0,
    focusRecheckMs = 0,
    feedConfig = null,
    resolveAuthToken = null,
    autoDownload = false,
    autoInstallOnAppQuit = true,
    canAutoInstallOnQuit = null,
    quitAndInstallSilent = false,
    disableDifferentialDownload = false,
    legacyAppChannels = false,
    getStagedBusyCount = null,
    getStagedAsarResourcesDir = null,
    includeSameVersionHashDiff = false,
    minStagedBytes = MIN_VALID_STAGED_ASAR_BYTES,
  } = opts;

  let mainWindow = null;
  let onBeforeQuitHook = typeof opts.onBeforeQuit === "function" ? opts.onBeforeQuit : null;
  let getStagedBusyCountHook = typeof getStagedBusyCount === "function" ? getStagedBusyCount : null;
  let downloadedInstallerPath = "";
  let downloadedInstallerVersion = "";
  let inFlightCheckPromise = null;
  let inFlightDownloadPromise = null;
  let autoUpdaterInstance;
  let listenersBound = false;
  let quitAutoInstallHookBound = false;
  let installStarted = false;
  let lastCheckAt = 0;
  let recheckTimer = null;

  const effectiveRepo =
    githubRepo ||
    (feedConfig && feedConfig.owner && feedConfig.repo ? `${feedConfig.owner}/${feedConfig.repo}` : "");
  const effectiveFeedConfig =
    feedConfig ||
    (() => {
      const slash = String(effectiveRepo || "").indexOf("/");
      if (slash <= 0 || slash >= effectiveRepo.length - 1) return null;
      return {
        provider: "github",
        owner: effectiveRepo.slice(0, slash),
        repo: effectiveRepo.slice(slash + 1),
      };
    })();
  const userAgent = `${productName.replace(/\s+/g, "-")}-Updater/1.0`;
  const latestYmlUrl = effectiveRepo
    ? `https://github.com/${effectiveRepo}/releases/latest/download/latest.yml`
    : "";
  const releasePageUrl = effectiveRepo
    ? `https://github.com/${effectiveRepo}/releases/latest`
    : "";

  function resolveDirectDownloadUrl(ver, fileName) {
    if (!effectiveRepo) return "";
    if (!ver) return releasePageUrl;
    const defaultInstaller = installerFallbackTemplate
      ? installerFallbackTemplate.replace(/\{version\}/g, ver)
      : `${productName.replace(/\s+/g, "-")}-Setup-${ver}.exe`;
    const resolvedFile = fileName || defaultInstaller;
    return `https://github.com/${effectiveRepo}/releases/download/v${ver}/${encodeURIComponent(resolvedFile)}`;
  }

  function formatFriendlyError(err) {
    const raw = err instanceof Error ? err.message : String(err || "Update check failed");
    if (/404|not found/i.test(raw) && typeof resolveAuthToken === "function") {
      const hasAuth = Boolean(resolveAuthToken(app));
      return hasAuth
        ? "Update feed not reachable — check GitHub Releases or updater token scope."
        : "Update feed not reachable (GitHub Releases must be public, or add updater-gh-token for private repo).";
    }
    return raw.slice(0, 220);
  }

  function applyFeedAndAuth(updater) {
    if (!updater) return;
    if (effectiveFeedConfig && typeof updater.setFeedURL === "function") {
      try {
        updater.setFeedURL({ ...effectiveFeedConfig });
      } catch {
        /* ignore invalid feed URL in dev */
      }
    }
    if (typeof resolveAuthToken === "function") {
      const token = String(resolveAuthToken(app) || "").trim();
      if (token) {
        process.env.GH_TOKEN = token;
        process.env.GITHUB_TOKEN = process.env.GITHUB_TOKEN || token;
        updater.requestHeaders = {
          ...(updater.requestHeaders || {}),
          Authorization: `token ${token}`,
        };
        if (typeof updater.addAuthHeader === "function") {
          updater.addAuthHeader(`token ${token}`);
        }
      }
    }
  }

  function runtimeChannel() {
    if (!app.isPackaged) return "dev";
    if (process.env.PORTABLE_EXECUTABLE_DIR || process.env.PORTABLE_EXECUTABLE_FILE) return "portable";
    return "installer";
  }

  function currentVersion() {
    return resolveDesktopProductVersion(app, { electronDir });
  }

  let updateStatus = {
    state: app.isPackaged ? "idle" : "dev",
    runtime: runtimeChannel(),
    supportsUpdates: app.isPackaged,
    currentVersion: currentVersion(),
    message: app.isPackaged
      ? "Ready to check for desktop updates."
      : "Auto update is available after installing the packaged app.",
    updateVersion: "",
    releaseName: "",
    releaseDate: "",
    installerFileName: "",
    releasePageUrl,
    downloadUrl: releasePageUrl,
    progress: null,
  };

  function setUpdateStatus(next) {
    const merged = {
      ...updateStatus,
      ...next,
    };
    updateStatus = {
      ...merged,
      runtime: runtimeChannel(),
      supportsUpdates: app.isPackaged,
      currentVersion: currentVersion(),
      releasePageUrl,
      downloadUrl: resolveDirectDownloadUrl(merged.updateVersion, merged.installerFileName) || releasePageUrl,
    };
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(`${channelPrefix}:update-status`, updateStatus);
      if (legacyAppChannels) {
        const legacyStatusMap = {
          latest: "none",
          available: "available",
          downloaded: "downloaded",
          checking: "checking",
          downloading: "downloading",
          installing: "installing",
          error: "error",
        };
        const mappedStatus = legacyStatusMap[updateStatus.state];
        if (mappedStatus) {
          mainWindow.webContents.send("app:update-event", {
            status: mappedStatus,
            version: updateStatus.updateVersion || undefined,
            message: updateStatus.message,
          });
        }
      }
    }
    return updateStatus;
  }

  function getAutoUpdater() {
    if (!app.isPackaged) return null;
    if (autoUpdaterInstance !== undefined) return autoUpdaterInstance;
    try {
      autoUpdaterInstance = require("electron-updater").autoUpdater || null;
    } catch {
      autoUpdaterInstance = null;
    }
    if (autoUpdaterInstance && !listenersBound) {
      listenersBound = true;
      const isPortable = runtimeChannel() === "portable";
      autoUpdaterInstance.autoDownload = Boolean(autoDownload) && !isPortable;
      autoUpdaterInstance.autoInstallOnAppQuit = Boolean(autoInstallOnAppQuit) && !isPortable;
      if (disableDifferentialDownload) {
        autoUpdaterInstance.disableDifferentialDownload = true;
      }
      applyFeedAndAuth(autoUpdaterInstance);
      autoUpdaterInstance.on("before-quit-for-update", () => {
        onBeforeQuitHook?.();
      });
      autoUpdaterInstance.on("checking-for-update", () => {
        setUpdateStatus({ state: "checking", message: "Checking GitHub Releases...", progress: null });
      });
      autoUpdaterInstance.on("update-available", (info) => {
        const ver = String(info?.version || "");
        setUpdateStatus({
          state: "available",
          updateVersion: ver,
          releaseName: ver ? `v${ver}` : String(info?.releaseName || ""),
          releaseDate: String(info?.releaseDate || ""),
          message: isPortable
            ? `Version ${ver} is available on GitHub Releases.`
            : ver
              ? `Version ${ver} is ready to download.`
              : "Update available",
          progress: null,
        });
      });
      autoUpdaterInstance.on("update-not-available", (info) => {
        setUpdateStatus({
          state: "latest",
          updateVersion: String(info?.version || ""),
          message: `${productName} ${currentVersion()} is up to date.`,
          progress: null,
        });
      });
      autoUpdaterInstance.on("download-progress", (prog) => {
        const pct = Math.round(Number(prog?.percent || 0));
        setUpdateStatus({
          state: "downloading",
          progress: {
            percent: Number(prog?.percent || 0),
            transferred: Number(prog?.transferred || 0),
            total: Number(prog?.total || 0),
            bytesPerSecond: Number(prog?.bytesPerSecond || 0),
          },
          message: `Downloading update (${pct}%)...`,
        });
      });
      autoUpdaterInstance.on("update-downloaded", (info) => {
        const ver = String(info?.version || updateStatus.updateVersion || "");
        downloadedInstallerVersion = ver;
        setUpdateStatus({
          state: "downloaded",
          updateVersion: ver,
          progress: { percent: 100 },
          message: ver ? `Version ${ver} is ready. Restart to update.` : "Update ready — restart to install",
        });
      });
      autoUpdaterInstance.on("error", (err) => {
        setUpdateStatus({
          state: "error",
          message: formatFriendlyError(err),
          progress: null,
        });
      });
    }
    return autoUpdaterInstance;
  }

  async function checkForUpdates() {
    if (!app.isPackaged) {
      return setUpdateStatus({
        state: "dev",
        message: "Auto update is available after installing the packaged app.",
        progress: null,
      });
    }
    if (inFlightDownloadPromise) {
      return inFlightDownloadPromise;
    }
    if (inFlightCheckPromise) {
      return inFlightCheckPromise;
    }
    inFlightCheckPromise = (async () => {
      lastCheckAt = Date.now();
      const updater = getAutoUpdater();
      applyFeedAndAuth(updater);
      setUpdateStatus({
        state: "checking",
        message: "Checking GitHub Releases for a new version...",
        progress: null,
      });
      if (updater && (hasPackagedAppUpdateYml(app) || effectiveFeedConfig)) {
        try {
          const result = await updater.checkForUpdates();
          if (autoDownload && result?.downloadPromise) {
            inFlightDownloadPromise = Promise.resolve(result.downloadPromise).then(
              () => updateStatus,
              (err) => {
                setUpdateStatus({
                  state: "error",
                  message: formatFriendlyError(err),
                  progress: null,
                });
                return updateStatus;
              },
            ).finally(() => {
              inFlightDownloadPromise = null;
            });
            await inFlightDownloadPromise;
          }
          return updateStatus;
        } catch (err) {
          if (!latestYmlUrl) {
            return setUpdateStatus({
              state: "error",
              message: formatFriendlyError(err),
              progress: null,
            });
          }
          /* fall through to direct latest.yml check if effectiveRepo is configured */
        }
      }
      if (!latestYmlUrl) {
        return setUpdateStatus({
          state: "latest",
          message: `${productName} ${currentVersion()} is up to date.`,
          progress: null,
        });
      }
      try {
        const yml = await fetchTextFollowingRedirects(latestYmlUrl, userAgent);
        const parsed = parseLatestYml(yml);
        if (!parsed.version) throw new Error("Invalid latest.yml response");
        const cmp = compareSemver(parsed.version, currentVersion());
        const defaultInstaller = installerFallbackTemplate
          ? installerFallbackTemplate.replace(/\{version\}/g, parsed.version)
          : `${productName.replace(/\s+/g, "-")}-Setup-${parsed.version}.exe`;
        if (cmp > 0) {
          if (
            downloadedInstallerVersion === parsed.version &&
            downloadedInstallerPath &&
            fs.existsSync(downloadedInstallerPath)
          ) {
            return setUpdateStatus({
              state: "downloaded",
              updateVersion: parsed.version,
              releaseName: `v${parsed.version}`,
              releaseDate: parsed.releaseDate,
              installerFileName: parsed.fileName || defaultInstaller,
              message: `Version ${parsed.version} is ready. Restart to update.`,
              progress: { percent: 100 },
            });
          }
          const availStatus = setUpdateStatus({
            state: "available",
            updateVersion: parsed.version,
            releaseName: `v${parsed.version}`,
            releaseDate: parsed.releaseDate,
            installerFileName: parsed.fileName || defaultInstaller,
            message: `Version ${parsed.version} is ready to download.`,
            progress: null,
          });
          if (autoDownload) {
            return downloadUpdate();
          }
          return availStatus;
        }
        return setUpdateStatus({
          state: "latest",
          updateVersion: parsed.version,
          releaseDate: parsed.releaseDate,
          message: `${productName} ${currentVersion()} is up to date.`,
          progress: null,
        });
      } catch (err) {
        return setUpdateStatus({
          state: "error",
          message: formatFriendlyError(err),
          progress: null,
        });
      }
    })();
    try {
      return await inFlightCheckPromise;
    } finally {
      inFlightCheckPromise = null;
    }
  }

  async function downloadUpdate() {
    if (!app.isPackaged) return checkForUpdates();
    if (runtimeChannel() === "portable") {
      return setUpdateStatus({
        state: "available",
        message: "Portable build — download the latest portable .exe from GitHub Releases.",
        progress: null,
      });
    }
    if (inFlightDownloadPromise) {
      return inFlightDownloadPromise;
    }
    if (
      updateStatus.state === "downloaded" &&
      updateStatus.updateVersion &&
      downloadedInstallerVersion === updateStatus.updateVersion
    ) {
      return updateStatus;
    }
    inFlightDownloadPromise = (async () => {
      const updater = getAutoUpdater();
      applyFeedAndAuth(updater);
      if (updater && (hasPackagedAppUpdateYml(app) || effectiveFeedConfig)) {
        try {
          setUpdateStatus({
            state: "downloading",
            message: "Downloading update...",
            progress: { percent: 0, transferred: 0, total: 0, bytesPerSecond: 0 },
          });
          await updater.downloadUpdate();
          return updateStatus;
        } catch (err) {
          if (!effectiveRepo) {
            return setUpdateStatus({
              state: "error",
              message: formatFriendlyError(err),
              progress: null,
            });
          }
          /* fall through to direct HTTPS installer download */
        }
      }
      const ver = updateStatus.updateVersion;
      if (!ver || !effectiveRepo) return checkForUpdates();
      const defaultInstaller = installerFallbackTemplate
        ? installerFallbackTemplate.replace(/\{version\}/g, ver)
        : `${productName.replace(/\s+/g, "-")}-Setup-${ver}.exe`;
      const fileName = updateStatus.installerFileName || defaultInstaller;
      const downloadUrl = resolveDirectDownloadUrl(ver, fileName);
      const destPath = path.join(app.getPath("temp"), defaultInstaller);
      try {
        setUpdateStatus({ state: "downloading", message: `Downloading v${ver} (0%)...`, progress: { percent: 0 } });
        await downloadFileWithProgress(
          downloadUrl,
          destPath,
          ({ percent, transferred, total }) => {
            setUpdateStatus({
              state: "downloading",
              message: `Downloading v${ver} (${percent}%)...`,
              progress: { percent, transferred, total },
            });
          },
          userAgent,
        );
        downloadedInstallerPath = destPath;
        downloadedInstallerVersion = ver;
        return setUpdateStatus({
          state: "downloaded",
          message: `Version ${ver} is ready. Restart to update.`,
          progress: { percent: 100 },
        });
      } catch (err) {
        return setUpdateStatus({
          state: "error",
          message: formatFriendlyError(err),
          progress: null,
        });
      }
    })();
    try {
      return await inFlightDownloadPromise;
    } finally {
      inFlightDownloadPromise = null;
    }
  }

  function shouldAutoInstallOnQuitNow() {
    if (!app.isPackaged) return false;
    if (!autoInstallOnAppQuit || runtimeChannel() === "portable" || installStarted) return false;
    if (typeof canAutoInstallOnQuit === "function") {
      try {
        return Boolean(canAutoInstallOnQuit());
      } catch {
        return false;
      }
    }
    return true;
  }

  function installUpdate() {
    if (!app.isPackaged) return checkForUpdates();
    if (runtimeChannel() === "portable") {
      return setUpdateStatus({
        state: "available",
        message: "Portable build — replace the .exe manually from GitHub Releases.",
        progress: null,
      });
    }
    installStarted = true;
    const updater = getAutoUpdater();
    if (updater) updater.autoInstallOnAppQuit = false;
    setUpdateStatus({
      state: "installing",
      message: `Restarting ${productName} to install update...`,
      progress: null,
    });
    onBeforeQuitHook?.();
    if (updater && !downloadedInstallerPath) {
      setImmediate(() => updater.quitAndInstall(Boolean(quitAndInstallSilent), true));
      return updateStatus;
    }
    if (downloadedInstallerPath && fs.existsSync(downloadedInstallerPath)) {
      const installerArgs = [
        ...(quitAndInstallSilent ? ["/S"] : []),
        "--updated",
        "--force-run",
      ];
      setImmediate(() => {
        try {
          const child = spawn(downloadedInstallerPath, installerArgs, {
            detached: true,
            stdio: "ignore",
            windowsHide: Boolean(quitAndInstallSilent),
          });
          child.unref();
        } catch {
          /* ignore */
        }
        try {
          if (typeof app.releaseSingleInstanceLock === "function") {
            app.releaseSingleInstanceLock();
          }
        } catch {
          /* ignore */
        }
        app.exit(0);
      });
    }
    return updateStatus;
  }

  function registerIpc(registerOpts = {}) {
    if (typeof registerOpts.onBeforeQuit === "function") {
      onBeforeQuitHook = registerOpts.onBeforeQuit;
    }
    if (typeof registerOpts.getStagedBusyCount === "function") {
      getStagedBusyCountHook = registerOpts.getStagedBusyCount;
    }
    try {
      const { registerHubAuthRelayIpc } = require("./hub-auth-relay.cjs");
      registerHubAuthRelayIpc(ipcMain);
    } catch {
      /* optional in minimal unpackaged test harnesses */
    }
    try {
      const { powerMonitor, BrowserWindow } = require("electron");
      if (
        powerMonitor &&
        typeof powerMonitor.on === "function" &&
        !globalThis.__hubPowerResumeMonitorBound
      ) {
        globalThis.__hubPowerResumeMonitorBound = true;
        powerMonitor.on("resume", () => {
          try {
            const wins =
              BrowserWindow && typeof BrowserWindow.getAllWindows === "function"
                ? BrowserWindow.getAllWindows()
                : [];
            for (const w of wins) {
              if (!w || w.isDestroyed() || !w.webContents || w.webContents.isDestroyed()) continue;
              void w.webContents
                .executeJavaScript(
                  "window.dispatchEvent(new CustomEvent('hub:desktop-power-resume'))",
                )
                .catch(() => {});
            }
          } catch {
            /* ignore */
          }
        });
      }
    } catch {
      /* optional outside Electron main */
    }
    getAutoUpdater();
    if (!quitAutoInstallHookBound && app && typeof app.on === "function") {
      quitAutoInstallHookBound = true;
      app.on("before-quit", () => {
        if (autoUpdaterInstance) {
          autoUpdaterInstance.autoInstallOnAppQuit = shouldAutoInstallOnQuitNow();
        }
      });
      app.on("will-quit", () => {
        if (!downloadedInstallerPath || !fs.existsSync(downloadedInstallerPath)) return;
        if (!shouldAutoInstallOnQuitNow()) return;
        installStarted = true;
        try {
          const child = spawn(downloadedInstallerPath, ["/S", "--updated"], {
            detached: true,
            stdio: "ignore",
            windowsHide: true,
          });
          child.unref();
        } catch {
          /* ignore */
        }
      });
    }
    ipcMain.handle(`${channelPrefix}:get-update-status`, async () => updateStatus);
    ipcMain.handle(`${channelPrefix}:check-for-updates`, async () => checkForUpdates());
    ipcMain.handle(`${channelPrefix}:download-update`, async () => downloadUpdate());
    ipcMain.handle(`${channelPrefix}:install-update`, async () => installUpdate());
    ipcMain.handle(`${channelPrefix}:get-staged-asar-status`, async () => {
      const busyRaw = typeof getStagedBusyCountHook === "function" ? await Promise.resolve(getStagedBusyCountHook()).catch(() => 0) : 0;
      const customResDir = typeof getStagedAsarResourcesDir === "function" ? getStagedAsarResourcesDir() : undefined;
      return getDesktopStagedAsarStatus({
        resourcesDir: customResDir,
        activeWorkCount: Number(busyRaw) || 0,
        includeSameVersionHashDiff,
        minStagedBytes,
      });
    });
    ipcMain.handle(`${channelPrefix}:restart-staged-update`, async (_event, restartOpts = {}) => {
      const busyRaw = typeof getStagedBusyCountHook === "function" ? await Promise.resolve(getStagedBusyCountHook()).catch(() => 0) : 0;
      const customResDir = typeof getStagedAsarResourcesDir === "function" ? getStagedAsarResourcesDir() : undefined;
      return executeDesktopStagedAsarRestart({
        app,
        electronDir,
        resourcesDir: customResDir,
        activeWorkCount: Number(busyRaw) || 0,
        includeSameVersionHashDiff,
        force: Boolean(restartOpts?.force),
        allowSameVersionHashDiff: restartOpts?.allowSameVersionHashDiff !== false,
        minStagedBytes,
        onBeforeQuit: () => onBeforeQuitHook?.(),
      });
    });

    if (legacyAppChannels) {
      ipcMain.handle("app:checkForUpdates", async () => {
        if (!app.isPackaged) {
          return { ok: false, message: "Updates are only available in the packaged app." };
        }
        if (!hasPackagedAppUpdateYml(app) && !effectiveRepo) {
          return { ok: true, updateInfo: null, message: "Auto-update config is not bundled in unpacked builds." };
        }
        const status = await checkForUpdates();
        if (status.state === "error") {
          return { ok: false, message: status.message };
        }
        if (status.state === "latest") {
          return { ok: true, updateInfo: null, message: "No updates available." };
        }
        const updateInfo = status.updateVersion ? { version: status.updateVersion } : null;
        return {
          ok: true,
          updateInfo,
          downloaded: status.state === "downloaded",
          message: status.message,
        };
      });

      ipcMain.handle("app:installUpdate", async () => {
        if (!app.isPackaged) {
          return { ok: false, message: "Updates are only available in the packaged app." };
        }
        installUpdate();
        return { ok: true, message: "Installing update..." };
      });
    }

    if (app.isPackaged && autoCheckDelayMs > 0) {
      setTimeout(() => {
        void checkForUpdates();
      }, autoCheckDelayMs).unref?.();
    }
  }

  function attachWindow(win) {
    mainWindow = win;
    setUpdateStatus(updateStatus);
    if (!app.isPackaged) return;
    if (recheckIntervalMs > 0 && !recheckTimer) {
      recheckTimer = setInterval(() => {
        void checkForUpdates().catch(() => undefined);
      }, recheckIntervalMs);
      if (typeof recheckTimer.unref === "function") recheckTimer.unref();
    }
    if (focusRecheckMs > 0 && win && typeof win.on === "function") {
      win.on("focus", () => {
        if (Date.now() - lastCheckAt < focusRecheckMs) return;
        void checkForUpdates().catch(() => undefined);
      });
    }
  }

  return {
    registerIpc,
    attachWindow,
    getStatus: () => updateStatus,
    setStatus: setUpdateStatus,
    checkForUpdates,
    downloadUpdate,
    installUpdate,
  };
}

/**
 * Create preload IPC methods matching `@tool-workspace/hub-ui` `HubDesktopUpdateBridge`.
 */
function createPreloadUpdateBridge(ipcRenderer, channelPrefix) {
  return {
    getUpdateStatus: () => ipcRenderer.invoke(`${channelPrefix}:get-update-status`),
    checkForUpdates: () => ipcRenderer.invoke(`${channelPrefix}:check-for-updates`),
    downloadUpdate: () => ipcRenderer.invoke(`${channelPrefix}:download-update`),
    installUpdate: () => ipcRenderer.invoke(`${channelPrefix}:install-update`),
    getStagedAsarStatus: () => ipcRenderer.invoke(`${channelPrefix}:get-staged-asar-status`),
    restartStagedUpdate: (opts) => ipcRenderer.invoke(`${channelPrefix}:restart-staged-update`, opts || {}),
    onUpdateStatus: (handler) => {
      const listener = (_event, status) => handler(status);
      ipcRenderer.on(`${channelPrefix}:update-status`, listener);
      return () => ipcRenderer.removeListener(`${channelPrefix}:update-status`, listener);
    },
  };
}

function buildPackagedHostNodeEnv(baseEnv = process.env, opts = {}) {
  const env = { ...baseEnv };
  const isPackaged = Boolean(opts.isPackaged);
  const resourcesDir = opts.resourcesDir || (isPackaged ? process.resourcesPath || "" : "");
  const productRoot = opts.productRoot || "";
  if (isPackaged) {
    env.HUB_DESKTOP_PACKAGED = "1";
  }
  if (opts.controlFile) {
    env.HUB_DESKTOP_CONTROL_FILE = String(opts.controlFile);
  }
  const extraNodePaths = [];
  if (resourcesDir) {
    const unpackedNm = path.join(resourcesDir, "app.asar.unpacked", "node_modules");
    const directNm = path.join(resourcesDir, "node_modules");
    if (fs.existsSync(unpackedNm)) extraNodePaths.push(unpackedNm);
    if (fs.existsSync(directNm)) extraNodePaths.push(directNm);
  }
  if (productRoot) {
    const prodNm = path.join(productRoot, "node_modules");
    if (fs.existsSync(prodNm)) extraNodePaths.push(prodNm);
  }
  if (extraNodePaths.length > 0) {
    const existing = String(env.NODE_PATH || "")
      .split(path.delimiter)
      .map((s) => s.trim())
      .filter(Boolean);
    const merged = [];
    for (const p of [...extraNodePaths, ...existing]) {
      if (p && !merged.includes(p)) merged.push(p);
    }
    env.NODE_PATH = merged.join(path.delimiter);
  }
  if (process.platform === "win32" && env.FORCE_VISIBLE_CONSOLE !== "1") {
    const preloadPath = resolveDesktopPreloadWindowsHidePath({ resourcesDir, productRoot });
    if (preloadPath) {
      env.HUB_PRELOAD_WINDOWS_HIDE = preloadPath;
    }
  }
  return env;
}

/**
 * Spawns a hidden Node helper on `will-quit` when `<resourcesDir>/app.asar.staged` exists.
 * Waits for Electron exit/unlock, verifies ASAR header magic & `.sha256.json`, backs up `app.asar.prev`,
 * swaps `app.asar.staged` -> `app.asar`, and cleans up staged metadata.
 */
function scheduleStagedAsarSwapOnQuit(opts = {}) {
  const resourcesDir = opts.resourcesDir || (typeof process.resourcesPath === "string" ? process.resourcesPath : "");
  if (!resourcesDir) return false;
  const minSizeBytes = Number.isFinite(Number(opts.minSizeBytes)) ? Number(opts.minSizeBytes) : 1024;
  const stagedAsar = path.join(resourcesDir, "app.asar.staged");
  const targetAsar = path.join(resourcesDir, "app.asar");
  const stagedMeta = `${stagedAsar}.sha256.json`;
  const backupAsar = path.join(resourcesDir, "app.asar.prev");
  try {
    if (!fs.existsSync(stagedAsar) || !fs.existsSync(targetAsar)) return false;
    const nodeCuiCandidate = opts.nodeExe || "E:\\Dev\\.tools\\node-v22\\node.exe";
    const nodewFallback = "E:\\Dev\\.tools\\nodew.exe";
    const exe = fs.existsSync(nodeCuiCandidate)
      ? nodeCuiCandidate
      : fs.existsSync(nodewFallback)
        ? nodewFallback
        : process.execPath;
    const inline = `
      setTimeout(() => {
        const fs = require("fs");
        const crypto = require("crypto");
        const s = ${JSON.stringify(stagedAsar)};
        const t = ${JSON.stringify(targetAsar)};
        const m = ${JSON.stringify(stagedMeta)};
        const b = ${JSON.stringify(backupAsar)};
        if (!fs.existsSync(s)) process.exit(0);
        try {
          const st = fs.statSync(s);
          if (st.size < ${minSizeBytes}) {
            fs.unlinkSync(s);
            if (fs.existsSync(m)) fs.unlinkSync(m);
            process.exit(0);
          }
          const fd = fs.openSync(s, "r");
          const hdr = Buffer.alloc(16);
          fs.readSync(fd, hdr, 0, 16, 0);
          if (hdr.readUInt32LE(0) !== 4) {
            fs.closeSync(fd);
            fs.unlinkSync(s);
            if (fs.existsSync(m)) fs.unlinkSync(m);
            process.exit(0);
          }
          if (fs.existsSync(m)) {
            const meta = JSON.parse(fs.readFileSync(m, "utf8"));
            const hash = crypto.createHash("sha256");
            const buf = Buffer.allocUnsafe(8 * 1024 * 1024);
            let pos = 0;
            while (pos < st.size) {
              const n = fs.readSync(fd, buf, 0, Math.min(buf.length, st.size - pos), pos);
              if (n <= 0) break;
              hash.update(buf.subarray(0, n));
              pos += n;
            }
            const digest = hash.digest("hex");
            if ((meta.size && Number(meta.size) !== st.size) || (meta.sha256 && digest !== String(meta.sha256).toLowerCase())) {
              fs.closeSync(fd);
              fs.unlinkSync(s);
              fs.unlinkSync(m);
              process.exit(0);
            }
          }
          fs.closeSync(fd);
        } catch {
          process.exit(0);
        }
        for (let i = 0; i < 20; i++) {
          try {
            if (!fs.existsSync(s)) process.exit(0);
            try { if (fs.existsSync(t)) { fs.chmodSync(t, 0o666); fs.copyFileSync(t, b); } } catch {}
            fs.copyFileSync(s, t);
            try { fs.chmodSync(t, 0o444); } catch {}
            fs.unlinkSync(s);
            try { if (fs.existsSync(m)) fs.unlinkSync(m); } catch {}
            process.exit(0);
          } catch {
            Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 400);
          }
        }
      }, 700);
    `;
    const exeDir = path.dirname(exe);
    const isCuiNode = /(?:^|[\\/])node\.exe$/i.test(String(exe));
    const child = spawn(exe, ["-e", inline], {
      cwd: fs.existsSync(exeDir) ? exeDir : undefined,
      detached: process.platform !== "win32" || !isCuiNode,
      stdio: "ignore",
      windowsHide: true,
      env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
    });
    child.on("error", () => {});
    child.unref();
    return true;
  } catch {
    return false;
  }
}

/**
 * Non-blocking HTTP GET JSON probe with strict timeout, returning `null` on offline/timeout/error.
 * Used by `getStagedBusyCount` hooks across Desktop hosts (`P0001`, `P0006`, `P0010`).
 */
function fetchLocalJsonSafe(targetUrl, timeoutMs = 800) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    try {
      const req = http.get(targetUrl, { timeout: timeoutMs }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return finish(null);
        }
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          try {
            finish(JSON.parse(Buffer.concat(chunks).toString("utf8")));
          } catch {
            finish(null);
          }
        });
      });
      req.on("timeout", () => {
        try {
          req.destroy();
        } catch {
          /* ignore */
        }
        finish(null);
      });
      req.on("error", () => finish(null));
    } catch {
      finish(null);
    }
  });
}

function readDesktopJsonSafe(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null;
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function readDesktopAsarPackageVersion(asarPath) {
  let fd = null;
  try {
    if (!asarPath || !rawFs.existsSync(asarPath)) return null;
    fd = rawFs.openSync(asarPath, "r");
    const lenBuf = Buffer.alloc(16);
    if (rawFs.readSync(fd, lenBuf, 0, 16, 0) < 16) return null;
    const headerSize = lenBuf.readUInt32LE(4);
    const jsonLen = lenBuf.readUInt32LE(12);
    if (!Number.isFinite(jsonLen) || jsonLen <= 0 || jsonLen > 32 * 1024 * 1024) return null;
    const hdrBuf = Buffer.alloc(jsonLen);
    if (rawFs.readSync(fd, hdrBuf, 0, jsonLen, 16) < jsonLen) return null;
    const hdr = JSON.parse(hdrBuf.toString("utf8"));
    const pkgMeta = hdr?.files?.["package.json"];
    const size = Number(pkgMeta?.size || 0);
    if (!Number.isFinite(size) || size <= 0 || size > 1024 * 1024) return null;
    const pkgBuf = Buffer.alloc(size);
    const dataOffset = 8 + headerSize + Number(pkgMeta.offset || 0);
    if (rawFs.readSync(fd, pkgBuf, 0, size, dataOffset) < size) return null;
    const pkg = JSON.parse(pkgBuf.toString("utf8"));
    return typeof pkg?.version === "string" ? pkg.version.trim() : null;
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try {
        rawFs.closeSync(fd);
      } catch {
        /* ignore */
      }
    }
  }
}

function computeDesktopFileSha256(filePath) {
  if (!filePath) return null;
  let fd = null;
  try {
    if (!rawFs.existsSync(filePath)) return null;
    const stat = rawFs.statSync(filePath);
    const cacheKey = `${filePath}|${stat.mtimeMs}|${stat.size}`;
    if (_desktopFileShaCache.has(cacheKey)) return _desktopFileShaCache.get(cacheKey);
    const hash = crypto.createHash("sha256");
    fd = rawFs.openSync(filePath, "r");
    const chunk = Buffer.allocUnsafe(8 * 1024 * 1024);
    let pos = 0;
    while (pos < stat.size) {
      const bytesRead = rawFs.readSync(fd, chunk, 0, Math.min(chunk.length, stat.size - pos), pos);
      if (bytesRead <= 0) break;
      hash.update(chunk.subarray(0, bytesRead));
      pos += bytesRead;
    }
    const hex = hash.digest("hex");
    if (_desktopFileShaCache.size > 24) _desktopFileShaCache.clear();
    _desktopFileShaCache.set(cacheKey, hex);
    return hex;
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try {
        rawFs.closeSync(fd);
      } catch {
        /* ignore */
      }
    }
  }
}

function verifyDesktopStagedAsarIntegrity(stagedAsar, minSizeBytes = MIN_VALID_STAGED_ASAR_BYTES) {
  const metaPath = `${stagedAsar}.sha256.json`;
  try {
    if (!rawFs.existsSync(stagedAsar)) {
      return { ok: false, reason: "no_staged_asar" };
    }
    const stat = rawFs.statSync(stagedAsar);
    if (stat.size < minSizeBytes) {
      return { ok: false, reason: "staged_too_small", size: stat.size };
    }
    const fd = rawFs.openSync(stagedAsar, "r");
    let headerMagic = 0;
    try {
      const prefix = Buffer.alloc(16);
      rawFs.readSync(fd, prefix, 0, 16, 0);
      headerMagic = prefix.readUInt32LE(0);
    } finally {
      rawFs.closeSync(fd);
    }
    if (headerMagic !== 4) {
      return { ok: false, reason: "invalid_asar_magic_header", headerMagic };
    }
    const computedSha256 = computeDesktopFileSha256(stagedAsar);
    const meta = readDesktopJsonSafe(metaPath);
    if (meta) {
      if (Number(meta.size) > 0 && Number(meta.size) !== stat.size) {
        return { ok: false, reason: "staged_size_mismatch", expected: Number(meta.size), actual: stat.size };
      }
      if (meta.sha256 && computedSha256 && String(meta.sha256).toLowerCase() !== computedSha256.toLowerCase()) {
        return { ok: false, reason: "staged_sha256_mismatch", expected: meta.sha256, actual: computedSha256 };
      }
      return { ok: true, verifiedSha256: computedSha256, size: stat.size, version: meta.version || null };
    }
    return { ok: true, verifiedHeaderOnly: true, verifiedSha256: computedSha256, size: stat.size };
  } catch (err) {
    return { ok: false, reason: "verify_exception", error: err instanceof Error ? err.message : String(err) };
  }
}

function resolveDesktopStagedResourcesDir(opts = {}) {
  if (opts.resourcesDir) return String(opts.resourcesDir);
  if (typeof process.resourcesPath === "string" && process.resourcesPath) {
    try {
      if (rawFs.existsSync(path.join(process.resourcesPath, "app.asar"))) {
        return process.resourcesPath;
      }
    } catch {
      /* ignore */
    }
  }
  if (opts.fallbackInstalledDirName) {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    return path.join(localAppData, "Programs", opts.fallbackInstalledDirName, "resources");
  }
  return "";
}

/**
 * Inspect `resources/app.asar` vs `resources/app.asar.staged` + `hot-patch/package.json`.
 * Tracks both version deltas (`stagedVersion !== baseAsarVersion`) and same-version SHA-256 deltas
 * (`stagedSameVersionHashDiff`) via `baseAsarSha256` recorded in `app.asar.staged.sha256.json`.
 */
const _peProductVersionCache = new Map();

function readDesktopExeProductVersion(exePath) {
  if (process.platform !== "win32" || !exePath) return "";
  let st;
  try {
    st = rawFs.statSync(exePath);
    if (!st.isFile()) return "";
  } catch {
    return "";
  }
  const cacheKey = `${exePath}|${st.size}|${st.mtimeMs}`;
  if (_peProductVersionCache.has(cacheKey)) return _peProductVersionCache.get(cacheKey);
  let ver = "";
  try {
    const fd = rawFs.openSync(exePath, "r");
    try {
      const hdr = Buffer.allocUnsafe(4096);
      const bytesRead = rawFs.readSync(fd, hdr, 0, 4096, 0);
      if (bytesRead >= 128 && hdr.readUInt16LE(0) === 0x5a4d) {
        const peOffset = hdr.readUInt32LE(0x3c);
        if (peOffset + 24 <= bytesRead && hdr.readUInt32LE(peOffset) === 0x00004550) {
          const numSections = hdr.readUInt16LE(peOffset + 6);
          const optHeaderSize = hdr.readUInt16LE(peOffset + 20);
          const secTableOffset = peOffset + 24 + optHeaderSize;
          for (let i = 0; i < numSections; i += 1) {
            const sec = secTableOffset + i * 40;
            if (sec + 40 > bytesRead) break;
            const name = hdr.subarray(sec, sec + 8).toString("ascii").replace(/\0+$/, "");
            if (name === ".rsrc") {
              const rawSize = Math.min(hdr.readUInt32LE(sec + 16), 4 * 1024 * 1024);
              const rawPtr = hdr.readUInt32LE(sec + 20);
              if (rawSize > 0 && rawPtr > 0) {
                const rsrcBuf = Buffer.allocUnsafe(rawSize);
                const rsrcRead = rawFs.readSync(fd, rsrcBuf, 0, rawSize, rawPtr);
                const slice = rsrcRead < rawSize ? rsrcBuf.subarray(0, rsrcRead) : rsrcBuf;
                for (const keyName of ["ProductVersion\0", "FileVersion\0"]) {
                  const needle = Buffer.from(keyName, "utf16le");
                  const idx = slice.indexOf(needle);
                  if (idx !== -1) {
                    let pos = idx + needle.length;
                    while (pos + 1 < slice.length && slice.readUInt16LE(pos) === 0) pos += 2;
                    let end = pos;
                    while (end + 1 < slice.length && slice.readUInt16LE(end) !== 0) end += 2;
                    const parsed = slice.subarray(pos, end).toString("utf16le").trim();
                    if (/^\d+\.\d+/.test(parsed)) {
                      ver = parsed;
                      break;
                    }
                  }
                }
              }
            }
            if (ver) break;
          }
        }
      }
    } finally {
      rawFs.closeSync(fd);
    }
  } catch {
    ver = "";
  }
  _peProductVersionCache.set(cacheKey, ver);
  return ver;
}

function resolveSiblingDesktopExePath(resourcesDir, exePath) {
  if (exePath) return String(exePath);
  if (!resourcesDir) return "";
  const installDir = path.dirname(resourcesDir);
  if (typeof process.execPath === "string" && process.execPath.toLowerCase().endsWith(".exe")) {
    const execDir = path.dirname(process.execPath).toLowerCase();
    if (execDir === installDir.toLowerCase()) return process.execPath;
  }
  try {
    if (rawFs.existsSync(installDir)) {
      const exe = rawFs
        .readdirSync(installDir)
        .find((n) => /\.exe$/i.test(n) && !/^uninstall/i.test(n) && !/^elevate\.exe$/i.test(n));
      if (exe) return path.join(installDir, exe);
    }
  } catch {
    /* ignore */
  }
  return "";
}

function resolveDesktopBinaryVersionLag({
  resourcesDir = "",
  exePath = "",
  installedExeVersionOverride,
  baseAsarVersion = null,
  hotPatchVersion = null,
  stagedVersion = null,
} = {}) {
  const resolvedExePath = resolveSiblingDesktopExePath(resourcesDir, exePath);
  const installedExeVersion =
    installedExeVersionOverride !== undefined
      ? String(installedExeVersionOverride || "").trim()
      : readDesktopExeProductVersion(resolvedExePath);
  const binaryTargetVersion =
    [hotPatchVersion, stagedVersion, baseAsarVersion]
      .filter((v) => v && /^\d+\.\d+\.\d+/.test(String(v)))
      .sort((a, b) => compareSemver(b, a))[0] || null;
  const binaryVersionLag = Boolean(
    installedExeVersion &&
      binaryTargetVersion &&
      compareSemver(binaryTargetVersion, installedExeVersion) > 0,
  );
  return {
    installedExeVersion: installedExeVersion || null,
    binaryTargetVersion,
    binaryVersionLag,
  };
}

function getDesktopStagedAsarStatus({
  resourcesDir,
  exePath = "",
  installedExeVersionOverride,
  fallbackInstalledDirName = "",
  nowMs = Date.now(),
  earlyPendingMs = DEFAULT_STAGED_EARLY_PENDING_MS,
  earlyIdlePendingMs = DEFAULT_STAGED_EARLY_IDLE_PENDING_MS,
  maxPendingMs = DEFAULT_STAGED_MAX_PENDING_MS,
  minStagedBytes = MIN_VALID_STAGED_ASAR_BYTES,
  activeWorkCount = 0,
  isWorker = false,
  includeSameVersionHashDiff = false,
} = {}) {
  const resDir = resolveDesktopStagedResourcesDir({ resourcesDir, fallbackInstalledDirName });
  if (!resDir) {
    return {
      resourcesDir: "",
      baseAsarVersion: null,
      hotPatchVersion: null,
      stagedVersion: null,
      stagedAt: null,
      baseAsarSha256: null,
      stagedSha256: null,
      stagedExists: false,
      stagedSize: 0,
      stagedVersionDiffers: false,
      stagedSameVersionHashDiff: false,
      hasPendingStagedUpdate: false,
      restartPendingForStagedAsar: false,
      stagedPendingAgeMs: null,
      stagedPendingEarly: false,
      stagedPendingEarlyIdle: false,
      stagedPendingExpired: false,
      activeWorkCount: Number(activeWorkCount) || 0,
      canSafeRestart: false,
    };
  }
  const baseAsarPath = path.join(resDir, "app.asar");
  const stagedAsarPath = path.join(resDir, "app.asar.staged");
  const stagedMetaPath = `${stagedAsarPath}.sha256.json`;
  const hotPatchPkgPath = path.join(resDir, "hot-patch", "package.json");

  const baseAsarVersion = readDesktopAsarPackageVersion(baseAsarPath);
  const hotPatchPkg = readDesktopJsonSafe(hotPatchPkgPath);
  const hotPatchVersion = typeof hotPatchPkg?.version === "string" ? hotPatchPkg.version.trim() : null;
  const stagedMeta = readDesktopJsonSafe(stagedMetaPath);

  let stagedExists = false;
  let stagedSize = 0;
  let stagedMtimeMs = NaN;
  try {
    if (rawFs.existsSync(stagedAsarPath)) {
      const st = rawFs.statSync(stagedAsarPath);
      stagedExists = st.isFile() && st.size >= minStagedBytes;
      stagedSize = st.size;
      stagedMtimeMs = st.mtimeMs;
    }
  } catch {
    stagedExists = false;
  }

  const stagedVersion =
    (typeof stagedMeta?.version === "string" ? stagedMeta.version.trim() : null) ||
    (stagedExists ? readDesktopAsarPackageVersion(stagedAsarPath) : null);
  const stagedAt = typeof stagedMeta?.stagedAt === "string" ? stagedMeta.stagedAt : null;

  const stagedVersionDiffers = Boolean(
    stagedExists && stagedVersion && (!baseAsarVersion || baseAsarVersion !== stagedVersion),
  );

  let baseAsarSha256 =
    typeof stagedMeta?.baseAsarSha256 === "string" && stagedMeta.baseAsarSha256
      ? stagedMeta.baseAsarSha256.toLowerCase()
      : null;
  const stagedSha256 = stagedExists
    ? (typeof stagedMeta?.sha256 === "string" && stagedMeta.sha256
        ? stagedMeta.sha256.toLowerCase()
        : computeDesktopFileSha256(stagedAsarPath))
    : null;
  if (!baseAsarSha256 && stagedExists && !stagedVersionDiffers && stagedSha256) {
    baseAsarSha256 = computeDesktopFileSha256(baseAsarPath);
  }

  const stagedSameVersionHashDiff = Boolean(
    stagedExists &&
      !stagedVersionDiffers &&
      baseAsarSha256 &&
      stagedSha256 &&
      baseAsarSha256 !== stagedSha256,
  );
  const hasPendingStagedUpdate = Boolean(stagedVersionDiffers || stagedSameVersionHashDiff);
  const restartPendingForStagedAsar = Boolean(
    stagedVersionDiffers || (includeSameVersionHashDiff && stagedSameVersionHashDiff),
  );

  let stagedPendingAgeMs = null;
  if (hasPendingStagedUpdate) {
    const metaTs = stagedAt ? Date.parse(stagedAt) : NaN;
    const effectiveTs = Number.isFinite(metaTs) ? metaTs : stagedMtimeMs;
    if (Number.isFinite(effectiveTs)) {
      stagedPendingAgeMs = Math.max(0, nowMs - effectiveTs);
    }
  }

  const busyCount = Math.max(0, Number(activeWorkCount) || 0);
  const isIdle = busyCount === 0;
  const stagedPendingEarly = Boolean(
    restartPendingForStagedAsar && Number.isFinite(stagedPendingAgeMs) && stagedPendingAgeMs > earlyPendingMs,
  );
  const stagedPendingEarlyIdle = Boolean(
    restartPendingForStagedAsar &&
      isIdle &&
      Number.isFinite(stagedPendingAgeMs) &&
      stagedPendingAgeMs >= earlyIdlePendingMs,
  );
  const stagedPendingExpired = Boolean(
    restartPendingForStagedAsar && Number.isFinite(stagedPendingAgeMs) && stagedPendingAgeMs > maxPendingMs,
  );

  const binaryLag = resolveDesktopBinaryVersionLag({
    resourcesDir: resDir,
    exePath,
    installedExeVersionOverride,
    baseAsarVersion,
    hotPatchVersion,
    stagedVersion,
  });

  return {
    resourcesDir: resDir,
    baseAsarVersion,
    hotPatchVersion,
    stagedVersion,
    stagedAt,
    baseAsarSha256,
    stagedSha256,
    stagedExists,
    stagedSize,
    stagedVersionDiffers,
    stagedSameVersionHashDiff,
    hasPendingStagedUpdate,
    restartPendingForStagedAsar,
    stagedPendingAgeMs,
    stagedPendingEarly,
    stagedPendingEarlyIdle,
    stagedPendingExpired,
    activeWorkCount: busyCount,
    canSafeRestart: Boolean(restartPendingForStagedAsar && isIdle && !isWorker),
    ...binaryLag,
  };
}

function buildStagedSwapAndRelaunchHelperSource({
  parentPid,
  stagedAsar,
  targetAsar,
  stagedMeta,
  backupAsar,
  exePath,
  cliArgs = [],
  minSizeBytes = MIN_VALID_STAGED_ASAR_BYTES,
}) {
  return `
    const { spawn } = require("node:child_process");
    const crypto = require("node:crypto");
    const fs = require("node:fs");
    const pid = ${Number(parentPid) || 0};
    const s = ${JSON.stringify(stagedAsar)};
    const t = ${JSON.stringify(targetAsar)};
    const m = ${JSON.stringify(stagedMeta)};
    const b = ${JSON.stringify(backupAsar)};
    const relaunchTarget = ${JSON.stringify(exePath)};
    const relaunchArgs = ${JSON.stringify(Array.isArray(cliArgs) ? cliArgs : [])};
    function pause(ms) {
      try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch {}
    }
    function isParentAlive() {
      if (!pid || pid <= 0) return false;
      try { process.kill(pid, 0); return true; } catch (e) { return e && e.code === "EPERM"; }
    }
    for (let w = 0; w < 60 && isParentAlive(); w += 1) {
      pause(300);
    }
    pause(350);
    let swapped = !fs.existsSync(s);
    if (!swapped) {
      try {
        const st = fs.statSync(s);
        if (st.size < ${Number(minSizeBytes) || MIN_VALID_STAGED_ASAR_BYTES}) {
          fs.unlinkSync(s);
          if (fs.existsSync(m)) fs.unlinkSync(m);
          process.exit(0);
        }
        const fd = fs.openSync(s, "r");
        try {
          const hdr = Buffer.alloc(16);
          fs.readSync(fd, hdr, 0, 16, 0);
          if (hdr.readUInt32LE(0) !== 4) {
            fs.closeSync(fd);
            fs.unlinkSync(s);
            if (fs.existsSync(m)) fs.unlinkSync(m);
            process.exit(0);
          }
          if (fs.existsSync(m)) {
            const meta = JSON.parse(fs.readFileSync(m, "utf8"));
            const hash = crypto.createHash("sha256");
            const buf = Buffer.allocUnsafe(8 * 1024 * 1024);
            let pos = 0;
            while (pos < st.size) {
              const n = fs.readSync(fd, buf, 0, Math.min(buf.length, st.size - pos), pos);
              if (n <= 0) break;
              hash.update(buf.subarray(0, n));
              pos += n;
            }
            const digest = hash.digest("hex");
            if ((meta.size && Number(meta.size) !== st.size) || (meta.sha256 && digest !== String(meta.sha256).toLowerCase())) {
              fs.closeSync(fd);
              fs.unlinkSync(s);
              fs.unlinkSync(m);
              process.exit(0);
            }
          }
        } finally {
          try { fs.closeSync(fd); } catch {}
        }
      } catch {
        process.exit(0);
      }
      for (let i = 0; i < 25; i += 1) {
        try {
          if (!fs.existsSync(s)) { swapped = true; break; }
          try { if (fs.existsSync(t)) { fs.chmodSync(t, 0o666); fs.copyFileSync(t, b); } } catch {}
          fs.copyFileSync(s, t);
          try { fs.chmodSync(t, 0o444); } catch {}
          fs.unlinkSync(s);
          try { if (fs.existsSync(m)) fs.unlinkSync(m); } catch {}
          swapped = true;
          break;
        } catch {
          pause(400);
        }
      }
    }
    if (swapped && relaunchTarget && fs.existsSync(relaunchTarget)) {
      try {
        const guiChild = spawn(relaunchTarget, relaunchArgs, {
          detached: true,
          stdio: "ignore",
          windowsHide: true,
        });
        guiChild.unref();
      } catch {}
    }
    process.exit(0);
  `;
}

function resolveDesktopSwapRunnerExe(opts = {}) {
  const candidates = [
    opts.nodewExe || "E:\\Dev\\.tools\\nodew.exe",
    opts.nodeCuiExe || "E:\\Dev\\.tools\\node-v22\\node.exe",
    opts.fallbackExe || "",
  ].filter(Boolean);
  for (const c of candidates) {
    try {
      if (fs.existsSync(c)) return c;
    } catch {
      /* ignore */
    }
  }
  return "";
}

function scheduleDesktopStagedAsarSwapAndRelaunch(opts = {}) {
  const resourcesDir = resolveDesktopStagedResourcesDir(opts);
  if (!resourcesDir) return { scheduled: false, reason: "no_resources_dir" };
  const stagedAsar = path.join(resourcesDir, "app.asar.staged");
  const targetAsar = path.join(resourcesDir, "app.asar");
  const stagedMeta = `${stagedAsar}.sha256.json`;
  const backupAsar = path.join(resourcesDir, "app.asar.prev");
  const exePath =
    opts.exePath ||
    (typeof process.execPath === "string" && /\.exe$/i.test(process.execPath) && !/[\\/]electron\.exe$/i.test(process.execPath)
      ? process.execPath
      : "");
  if (!rawFs.existsSync(stagedAsar) || !rawFs.existsSync(targetAsar)) {
    return { scheduled: false, reason: "missing_asar_or_staged" };
  }
  const runnerExe = resolveDesktopSwapRunnerExe(opts);
  if (!runnerExe) {
    return { scheduled: false, reason: "no_node_runner_found" };
  }
  const inline = buildStagedSwapAndRelaunchHelperSource({
    parentPid: opts.parentPid ?? process.pid,
    stagedAsar,
    targetAsar,
    stagedMeta,
    backupAsar,
    exePath,
    cliArgs: opts.cliArgs || [],
    minSizeBytes: opts.minSizeBytes ?? MIN_VALID_STAGED_ASAR_BYTES,
  });
  const spawnFn = opts.spawnFn || spawn;
  const isCuiNode = /(?:^|[\\/])node\.exe$/i.test(runnerExe);
  const child = spawnFn(runnerExe, ["-e", inline], {
    cwd: fs.existsSync(path.dirname(runnerExe)) ? path.dirname(runnerExe) : undefined,
    detached: process.platform !== "win32" || !isCuiNode,
    stdio: "ignore",
    windowsHide: true,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
  });
  if (typeof child?.on === "function") child.on("error", () => {});
  if (typeof child?.unref === "function") child.unref();
  return { scheduled: true, runnerExe, exePath, resourcesDir };
}

function executeDesktopStagedAsarRestart({
  app,
  resourcesDir,
  activeWorkCount = 0,
  force = false,
  includeSameVersionHashDiff = false,
  allowSameVersionHashDiff = true,
  minStagedBytes = MIN_VALID_STAGED_ASAR_BYTES,
  onBeforeQuit = null,
} = {}) {
  const status = getDesktopStagedAsarStatus({
    resourcesDir,
    activeWorkCount,
    minStagedBytes,
    includeSameVersionHashDiff: Boolean(includeSameVersionHashDiff || allowSameVersionHashDiff),
  });
  if (!status.hasPendingStagedUpdate || (!status.stagedVersionDiffers && !allowSameVersionHashDiff)) {
    return {
      ok: false,
      statusCode: 409,
      error: "no_staged_asar_pending",
      message: "Base app.asar is already up to date.",
      status,
    };
  }
  if (status.activeWorkCount > 0 && !force) {
    return {
      ok: false,
      statusCode: 409,
      error: "active_work_present",
      activeWorkCount: status.activeWorkCount,
      message: `Cannot restart while ${status.activeWorkCount} task(s) are active.`,
      status,
    };
  }
  const check = verifyDesktopStagedAsarIntegrity(path.join(status.resourcesDir, "app.asar.staged"), minStagedBytes);
  if (!check.ok) {
    return {
      ok: false,
      statusCode: 409,
      error: check.reason || "staged_asar_integrity_failed",
      message: "Staged app.asar failed integrity verification.",
      check,
    };
  }
  const scheduled = scheduleDesktopStagedAsarSwapAndRelaunch({
    parentPid: process.pid,
    resourcesDir: status.resourcesDir,
  });
  if (!scheduled.scheduled) {
    return {
      ok: false,
      statusCode: 500,
      error: scheduled.reason || "swap_relaunch_schedule_failed",
      scheduled,
    };
  }
  try {
    onBeforeQuit?.();
  } catch {
    /* ignore */
  }
  try {
    app?.releaseSingleInstanceLock?.();
  } catch {
    /* ignore */
  }
  setTimeout(() => {
    try {
      app?.exit?.(0);
    } catch {
      /* ignore */
    }
    process.exit(0);
  }, 180);
  return {
    ok: true,
    statusCode: 200,
    restarting: true,
    fromVersion: status.baseAsarVersion,
    toVersion: status.stagedVersion,
    stagedSameVersionHashDiff: status.stagedSameVersionHashDiff,
    scheduled,
  };
}

const UNPACKED_HEAL_EXTENSIONS = new Set([".js", ".cjs", ".mjs", ".py", ".json", ".html", ".css"]);

/**
 * Return true if a text/code file looks empty or contains NUL bytes (typical NTFS Kernel-Power 41 corruption)
 * or fails JSON syntax parsing for `.json`.
 */
function isLikelyCorruptUnpackedCodeFile(filePath) {
  const ext = path.extname(String(filePath || "")).toLowerCase();
  if (!UNPACKED_HEAL_EXTENSIONS.has(ext)) return false;
  try {
    const st = fs.statSync(filePath);
    if (!st.isFile()) return false;
    if (st.size === 0) return true;
    if (st.size > 4 * 1024 * 1024) return false;
    const buf = fs.readFileSync(filePath);
    if (buf.includes(0)) return true;
    if (ext === ".json") {
      try {
        JSON.parse(buf.toString("utf8"));
      } catch {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

function atomicRestoreFileSync(srcPath, destPath) {
  const data = fs.readFileSync(srcPath);
  if (!data || data.length === 0 || data.includes(0)) {
    throw new Error(`Refusing to restore empty or NUL-containing source: ${srcPath}`);
  }
  const dir = path.dirname(destPath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = `${destPath}.heal.${process.pid}.${Date.now()}.tmp`;
  const fd = fs.openSync(tmp, "w", 0o666);
  try {
    fs.writeSync(fd, data, 0, data.length, 0);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  try {
    if (fs.existsSync(destPath)) {
      try {
        fs.chmodSync(destPath, 0o666);
      } catch {
        /* ignore */
      }
    }
    fs.renameSync(tmp, destPath);
  } catch {
    fs.copyFileSync(tmp, destPath);
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* ignore */
    }
  }
}

/**
 * Generic tree healer for NUL-filled / 0-byte / corrupt JSON files (JS/CJS/MJS/Python/HTML/CSS/JSON).
 * Shared by Electron `app.asar.unpacked` startup guard and P0006 Python worker sidecar pre-boot guard.
 */
function healCorruptTreeFilesSync(opts = {}) {
  const targetDir = opts.targetDir ? String(opts.targetDir) : "";
  if (!targetDir || !fs.existsSync(targetDir)) {
    return { ok: true, skipped: true, scanned: 0, repaired: [], failed: [] };
  }
  const candidateRoots = (Array.isArray(opts.candidateRoots) ? opts.candidateRoots : [])
    .filter(Boolean)
    .filter((dir) => {
      try {
        return path.resolve(dir) !== path.resolve(targetDir) && fs.existsSync(dir);
      } catch {
        return false;
      }
    });
  const excludeDirs = new Set(Array.isArray(opts.excludeDirs) ? opts.excludeDirs : [".bin", ".git"]);
  const allowedExts =
    opts.extensions instanceof Set
      ? opts.extensions
      : Array.isArray(opts.extensions)
        ? new Set(opts.extensions.map((e) => String(e).toLowerCase()))
        : UNPACKED_HEAL_EXTENSIONS;

  const maxScanFiles = Number.isFinite(Number(opts.maxScanFiles)) ? Number(opts.maxScanFiles) : 6000;
  let scanned = 0;
  const repaired = [];
  const failed = [];
  const stack = [targetDir];

  while (stack.length > 0 && scanned < maxScanFiles) {
    const curDir = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(curDir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (scanned >= maxScanFiles) break;
      const fullPath = path.join(curDir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (excludeDirs.has(entry.name)) continue;
        stack.push(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!allowedExts.has(ext)) continue;
      scanned += 1;
      if (!isLikelyCorruptUnpackedCodeFile(fullPath)) continue;

      const rel = path.relative(targetDir, fullPath);
      const resolvedDest = path.resolve(fullPath);
      let restored = false;
      let lastErr = "no valid fallback source found";

      for (const srcRoot of candidateRoots) {
        const srcPath = path.join(srcRoot, rel);
        try {
          if (path.resolve(srcPath) === resolvedDest) continue;
          if (!fs.existsSync(srcPath)) continue;
          if (isLikelyCorruptUnpackedCodeFile(srcPath)) continue;
          atomicRestoreFileSync(srcPath, fullPath);
          repaired.push({ file: rel.replace(/\\/g, "/"), source: path.basename(srcRoot) });
          restored = true;
          break;
        } catch (err) {
          lastErr = err instanceof Error ? err.message : String(err);
        }
      }
      if (!restored) {
        failed.push({ file: rel.replace(/\\/g, "/"), error: lastErr });
      }
    }
  }

  if (repaired.length > 0) {
    try {
      console.warn(
        `[desktop-host-kit] healed ${repaired.length} NUL/corrupt file(s) in ${path.basename(targetDir)}: ${repaired
          .map((r) => `${r.file}<-${r.source}`)
          .join(", ")}`,
      );
    } catch {
      /* ignore log failure */
    }
  }

  return {
    ok: failed.length === 0,
    skipped: false,
    scanned,
    repaired,
    failed,
  };
}

/**
 * Scan `<resourcesDir>/app.asar.unpacked` for NUL-filled / 0-byte / corrupt JSON files (from unclean shutdowns)
 * and atomically restore them from valid copies in `<resourcesDir>/hot-patch`, optional `fallbackRoots`, or `app.asar`.
 */
function healCorruptUnpackedFilesSync(opts = {}) {
  const resourcesDir = opts.resourcesDir || (typeof process.resourcesPath === "string" ? process.resourcesPath : "");
  if (!resourcesDir) {
    return { ok: true, skipped: true, scanned: 0, repaired: [], failed: [] };
  }
  const unpackedDir = opts.unpackedDir || path.join(resourcesDir, "app.asar.unpacked");
  if (!fs.existsSync(unpackedDir)) {
    return { ok: true, skipped: true, scanned: 0, repaired: [], failed: [] };
  }

  const hotDir =
    opts.hotPatchDir ||
    (isHotPatchFreshForResources(resourcesDir) ? path.join(resourcesDir, "hot-patch") : "");
  const fallbackRoots = Array.isArray(opts.fallbackRoots) ? opts.fallbackRoots.filter(Boolean) : [];
  const asarDir = opts.useAppAsarFallback === false ? "" : path.join(resourcesDir, "app.asar");
  return healCorruptTreeFilesSync({
    targetDir: unpackedDir,
    candidateRoots: [hotDir, ...fallbackRoots, asarDir],
    excludeDirs: [".bin", ".git"],
    maxScanFiles: opts.maxScanFiles,
  });
}

function bindStagedAsarSwapOnWillQuit(app, opts = {}) {
  if (!app || typeof app.on !== "function") return false;
  if (!app.__hubUnpackedHealChecked && (app.isPackaged || opts.resourcesDir)) {
    app.__hubUnpackedHealChecked = true;
    try {
      healCorruptUnpackedFilesSync(opts);
    } catch {
      /* never block app startup */
    }
  }
  if (app.__hubStagedAsarSwapBound) return true;
  app.__hubStagedAsarSwapBound = true;
  app.on("will-quit", () => {
    if (!app.isPackaged && !opts.resourcesDir) return;
    scheduleStagedAsarSwapOnQuit(opts);
  });
  return true;
}

/**
 * Lightweight loopback control bridge in Electron main so ESM host sidecars (`P0001`/`P0010`)
 * or `desktop-exe-ssot.mjs --action hot-patch` can trigger Zero-Shell-Kill hot-reloads
 * (CJS main module eviction + hostChild respawn + BrowserWindow UI refresh).
 */
function createDesktopHotReloadControlBridge(opts = {}) {
  const {
    app,
    code = "",
    userDataDir = "",
    hostPort = 0,
    electronDir = __dirname,
    getWindows = () => [],
    resolveDistIndex = null,
    onReloadHost = null,
    onAfterReload = null,
    showWindow = null,
  } = opts;

  const resolvedUserData =
    userDataDir || (app && typeof app.getPath === "function" ? app.getPath("userData") : "");
  const controlFile = resolvedUserData ? path.join(resolvedUserData, "desktop-control.json") : "";
  const token = crypto.randomBytes(24).toString("hex");
  let server = null;
  let boundPort = 0;

  function writeControlRecord() {
    if (!controlFile || !boundPort) return;
    if (app && typeof app.hasSingleInstanceLock === "function" && !app.hasSingleInstanceLock()) {
      return;
    }
    try {
      fs.mkdirSync(path.dirname(controlFile), { recursive: true });
      const tmp = `${controlFile}.${process.pid}.${Date.now()}.tmp`;
      const payload = {
        code: String(code || "").toUpperCase(),
        pid: process.pid,
        port: boundPort,
        token,
        hostPort: Number(hostPort) || 0,
        isPackaged: Boolean(app?.isPackaged),
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(tmp, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
      try {
        fs.renameSync(tmp, controlFile);
      } catch {
        fs.copyFileSync(tmp, controlFile);
        try {
          fs.unlinkSync(tmp);
        } catch {
          /* ignore */
        }
      }
    } catch {
      /* ignore */
    }
  }

  function removeControlRecord() {
    if (!controlFile) return;
    try {
      if (!fs.existsSync(controlFile)) return;
      const cur = JSON.parse(fs.readFileSync(controlFile, "utf8"));
      if (cur && Number(cur.pid) === process.pid) {
        fs.unlinkSync(controlFile);
      }
    } catch {
      /* ignore */
    }
  }

  async function handleHotReload(body = {}) {
    let moduleReload = { ok: true, evictedCount: 0, evicted: [], hotPatchRoot: null };
    try {
      const loaderPath = fs.existsSync(path.join(electronDir, "lib", "hot-patch-loader.cjs"))
        ? path.join(electronDir, "lib", "hot-patch-loader.cjs")
        : path.join(__dirname, "hot-patch-loader.cjs");
      if (fs.existsSync(loaderPath)) {
        const loader = require(loaderPath);
        if (typeof loader.resolveHotPatchRoot === "function") {
          const hotRoot = loader.resolveHotPatchRoot();
          if (hotRoot) promoteStagedHotPatchDist(hotRoot);
        }
        if (typeof loader.reloadHotPatchedModules === "function") {
          moduleReload = loader.reloadHotPatchedModules({ force: Boolean(body.force) });
        }
      }
    } catch {
      /* ignore */
    }

    try {
      const menuPath = fs.existsSync(path.join(electronDir, "lib", "desktop-app-menu.cjs"))
        ? path.join(electronDir, "lib", "desktop-app-menu.cjs")
        : path.join(__dirname, "desktop-app-menu.cjs");
      if (fs.existsSync(menuPath)) {
        try {
          delete require.cache[require.resolve(menuPath)];
        } catch {
          /* ignore */
        }
        const { installDesktopAppMenu } = require(menuPath);
        if (typeof installDesktopAppMenu === "function") {
          installDesktopAppMenu();
        }
      }
    } catch {
      /* ignore */
    }

    let hostReloaded = false;
    let hostReloadError = null;
    if (body.reloadHost !== false && typeof onReloadHost === "function") {
      try {
        await onReloadHost(body);
        hostReloaded = true;
      } catch (err) {
        hostReloadError = err instanceof Error ? err.message : String(err);
      }
    }

    let uiReloaded = 0;
    const version = resolveDesktopProductVersion(app, { electronDir });
    const versionUpdatedAt = resolveDesktopProductVersionUpdatedAt(app, { electronDir });
    if (body.reloadUi !== false) {
      const wins = (typeof getWindows === "function" ? getWindows() : []) || [];
      const targetIndex =
        typeof resolveDistIndex === "function"
          ? resolveDistIndex()
          : resolveLocalDistIndexHtml(app, electronDir);
      for (const win of wins) {
        if (!win || typeof win.isDestroyed !== "function" || win.isDestroyed()) continue;
        try {
          const curUrl = typeof win.webContents?.getURL === "function" ? String(win.webContents.getURL() || "") : "";
          if (curUrl.startsWith("file://") && targetIndex && fs.existsSync(targetIndex)) {
            let search = "";
            try {
              search = new URL(curUrl).search || "";
            } catch {
              search = "";
            }
            const qs = search ? search.replace(/^\?/, "") : "";
            await win.loadFile(targetIndex, qs ? { search: qs } : undefined);
          } else {
            win.webContents.reloadIgnoringCache();
          }
          uiReloaded += 1;
          if (version || versionUpdatedAt) {
            const injectParts = [];
            if (version) injectParts.push(`window.__HUB_ELECTRON_VERSION__ = ${JSON.stringify(version)};`);
            if (versionUpdatedAt) injectParts.push(`window.__HUB_ELECTRON_VERSION_AT__ = ${JSON.stringify(versionUpdatedAt)};`);
            injectParts.push('window.dispatchEvent(new Event("hub:electron-dev-ready"));');
            win.webContents.executeJavaScript(injectParts.join(" "), true).catch(() => {});
          }
        } catch {
          /* ignore individual window reload error */
        }
      }
    }

    if (typeof onAfterReload === "function") {
      try {
        await onAfterReload(body);
      } catch {
        /* ignore */
      }
    }

    let displayDiagnostics = null;
    let trappedInNonInteractiveS4u = false;
    try {
      const { screen } = require("electron");
      const cursorPt = screen?.getCursorScreenPoint ? screen.getCursorScreenPoint() : { x: 0, y: 0 };
      const primaryDisp = screen?.getPrimaryDisplay ? screen.getPrimaryDisplay() : null;
      displayDiagnostics = {
        cursorPt,
        primaryWorkArea: primaryDisp?.workArea || null,
      };
      if (Number(cursorPt?.x ?? 0) < -100000 && (body.showWindow || body.quitIfNonInteractive !== false)) {
        trappedInNonInteractiveS4u = true;
        removeControlRecord();
        setTimeout(() => {
          try {
            app?.exit?.(0);
          } catch {
            /* ignore */
          }
          process.exit(0);
        }, 120);
      } else if (body.showWindow && typeof showWindow === "function") {
        showWindow();
      }
    } catch {
      /* ignore outside Electron main */
    }

    return {
      ok: !hostReloadError,
      code: String(code || "").toUpperCase(),
      pid: process.pid,
      version,
      ...(versionUpdatedAt ? { versionUpdatedAt } : {}),
      hotPatchRoot: moduleReload.hotPatchRoot || null,
      evictedCount: moduleReload.evictedCount || 0,
      evicted: moduleReload.evicted || [],
      hostReloaded,
      hostReloadError,
      uiReloaded,
      displayDiagnostics,
      ...(trappedInNonInteractiveS4u
        ? { trappedInNonInteractiveS4u: true, selfExitingForInteractiveRelaunch: true }
        : {}),
      reloadedAt: new Date().toISOString(),
    };
  }

  function start() {
    if (server) return Promise.resolve({ port: boundPort, controlFile });
    return new Promise((resolve) => {
      server = http.createServer((req, res) => {
        const hdrToken = String(req.headers["x-hub-control-token"] || "");
        if (hdrToken !== token) {
          res.writeHead(403, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "forbidden" }));
          return;
        }
        const chunks = [];
        req.on("data", (c) => chunks.push(c));
        req.on("end", async () => {
          let body = {};
          try {
            const raw = Buffer.concat(chunks).toString("utf8").trim();
            if (raw) body = JSON.parse(raw);
          } catch {
            body = {};
          }
          const reqPath = (req.url || "/").split("?")[0];
          if (req.method === "GET" && reqPath === "/staged-asar") {
            const busyCount =
              typeof opts.getStagedBusyCount === "function"
                ? await Promise.resolve(opts.getStagedBusyCount()).catch(() => 0)
                : 0;
            const status = getDesktopStagedAsarStatus({
              activeWorkCount: Number(busyCount) || 0,
              includeSameVersionHashDiff: Boolean(opts.includeSameVersionHashDiff),
            });
            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ ok: true, code: String(code || "").toUpperCase(), ...status }));
            return;
          }
          if (req.method === "POST" && reqPath === "/restart-staged") {
            const busyCount =
              typeof opts.getStagedBusyCount === "function"
                ? await Promise.resolve(opts.getStagedBusyCount()).catch(() => 0)
                : 0;
            const result = executeDesktopStagedAsarRestart({
              app,
              activeWorkCount: Number(busyCount) || 0,
              force: Boolean(body?.force),
              includeSameVersionHashDiff: Boolean(opts.includeSameVersionHashDiff),
              allowSameVersionHashDiff: body?.allowSameVersionHashDiff !== false,
              onBeforeQuit: typeof opts.onBeforeQuit === "function" ? opts.onBeforeQuit : null,
            });
            if (result.ok) removeControlRecord();
            res.writeHead(result.statusCode || (result.ok ? 200 : 409), { "Content-Type": "application/json" });
            res.end(JSON.stringify(result));
            return;
          }
          if (req.method === "POST" && reqPath === "/hot-reload") {
            try {
              const result = await handleHotReload(body);
              res.writeHead(200, { "Content-Type": "application/json" });
              res.end(JSON.stringify(result));
            } catch (err) {
              res.writeHead(500, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }));
            }
            return;
          }
          if (req.method === "POST" && reqPath === "/show-window") {
            try {
              let cursorPt = { x: 0, y: 0 };
              try {
                const { screen } = require("electron");
                if (screen?.getCursorScreenPoint) cursorPt = screen.getCursorScreenPoint();
              } catch {
                /* ignore */
              }
              if (Number(cursorPt?.x ?? 0) < -100000) {
                removeControlRecord();
                res.writeHead(200, { "Content-Type": "application/json" });
                res.end(
                  JSON.stringify({
                    ok: true,
                    displayDiagnostics: { cursorPt },
                    trappedInNonInteractiveS4u: true,
                    selfExitingForInteractiveRelaunch: true,
                  }),
                );
                setTimeout(() => {
                  try {
                    app?.exit?.(0);
                  } catch {
                    /* ignore */
                  }
                  process.exit(0);
                }, 120);
                return;
              }
              showWindow?.();
              res.writeHead(200, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ ok: true, displayDiagnostics: { cursorPt } }));
            } catch (err) {
              res.writeHead(500, { "Content-Type": "application/json" });
              res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }));
            }
            return;
          }
          res.writeHead(404, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: false, error: "not_found" }));
        });
      });
      server.on("error", () => {
        resolve({ port: 0, controlFile });
      });
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        boundPort = typeof addr === "object" && addr ? addr.port : 0;
        writeControlRecord();
        if (app && typeof app.on === "function") {
          app.on("will-quit", close);
        }
        resolve({ port: boundPort, controlFile });
      });
      server.unref?.();
    });
  }

  function close() {
    removeControlRecord();
    if (server) {
      try {
        server.close();
      } catch {
        /* ignore */
      }
      server = null;
    }
  }

  return {
    start,
    close,
    handleHotReload,
    get controlFile() {
      return controlFile;
    },
    get port() {
      return boundPort;
    },
    get token() {
      return token;
    },
  };
}

/**
 * Recover cleanly from unexpected Chromium GPU or Utility (Network/Storage Service) crashes
 * during long sessions or live hot-patch reloads without leaving a dead/blank shell.
 */
function registerDesktopChildProcessCrashRecovery(app, opts = {}) {
  if (!app || typeof app.on !== "function") return false;
  if (app.__hubChildProcessRecoveryBound) return true;
  app.__hubChildProcessRecoveryBound = true;

  const {
    getWindow = () => null,
    boot = null,
    gpuCrashFlagPath = "",
    maxRecoveries = 5,
    onRecover = null,
  } = opts;

  let recoveryCount = 0;
  let lastRecoverAt = 0;
  let pendingTimer = null;

  app.on("child-process-gone", (_event, details) => {
    const type = details?.type || "?";
    const reason = details?.reason || "?";
    const exitCode = details?.exitCode;
    boot?.append?.(`child-process-gone type=${type} reason=${reason} exit=${exitCode}`);

    if (reason === "clean-exit" || reason === "killed") return;
    if (type !== "GPU" && type !== "Utility") return;

    if (type === "GPU" && gpuCrashFlagPath) {
      try {
        fs.writeFileSync(gpuCrashFlagPath, `${new Date().toISOString()} reason=${reason} exit=${exitCode}\n`, "utf8");
      } catch {
        /* ignore */
      }
    }

    const now = Date.now();
    if (now - lastRecoverAt > 120_000) {
      recoveryCount = 0;
    }
    recoveryCount += 1;
    lastRecoverAt = now;
    if (recoveryCount > maxRecoveries) return;

    if (pendingTimer) return;
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      const win = typeof getWindow === "function" ? getWindow() : null;
      if (!win || typeof win.isDestroyed !== "function" || win.isDestroyed()) return;
      boot?.append?.(`${type.toLowerCase()}-process-gone → reloadIgnoringCache (#${recoveryCount})`);
      try {
        if (typeof onRecover === "function") {
          onRecover(win, { type, reason, exitCode, recoveryCount });
        } else {
          win.webContents?.invalidate?.();
          win.webContents?.reloadIgnoringCache?.();
        }
      } catch (err) {
        boot?.append?.(`child-process recovery failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }, 350);
  });

  return true;
}

function parseWindowsRegRunEntries(stdout) {
  const entries = [];
  for (const rawLine of String(stdout || "").split(/\r?\n/)) {
    const m = rawLine.match(/^\s+([^\r\n]+?)\s+REG_(?:SZ|EXPAND_SZ)\s+(.+?)\s*$/);
    if (!m) continue;
    entries.push({ name: m[1].trim(), value: m[2].trim() });
  }
  return entries;
}

function findStaleRunEntryNamesForExecutable(entries, { exeName = "", execPath = "", appId = "" } = {}) {
  const toDelete = new Set();
  const exeLower = String(exeName || "").trim().toLowerCase();
  const normTarget = execPath ? path.win32.normalize(String(execPath)).toLowerCase() : "";
  const keepNameLower = appId ? String(appId).trim().toLowerCase() : "";

  for (const entry of entries || []) {
    const name = String(entry?.name || "").trim();
    const val = String(entry?.value || "").trim();
    if (!name) continue;
    const nameLower = name.toLowerCase();
    if (nameLower === "electron.app.electron") {
      toDelete.add(name);
      continue;
    }
    if (!exeLower || !val.toLowerCase().includes(exeLower)) continue;
    if (/[\\/]dist-desktop[\\/]win-unpacked[\\/]/i.test(val)) {
      toDelete.add(name);
      continue;
    }
    const pathMatch = val.match(/^"([^"]+)"/) || val.match(/^([^\r\n"]+?\.exe)\b/i);
    if (pathMatch && normTarget) {
      const entryExeNorm = path.win32.normalize(pathMatch[1]).toLowerCase();
      if (entryExeNorm !== normTarget) {
        toDelete.add(name);
        continue;
      }
      if (keepNameLower && nameLower !== keepNameLower) {
        toDelete.add(name);
      }
    }
  }
  return Array.from(toDelete);
}

function applyDesktopLoginItemSafely(app, opts = {}) {
  const {
    openAtLogin = false,
    args = openAtLogin ? ["--hidden"] : [],
    isDevIsolated = false,
    isDevLane = false,
    execPath = process.execPath || "",
    appId = "",
    cleanupStaleElectronRunEntry = true,
    regQueryRunner = null,
    regDeleteRunner = null,
  } = opts;
  const isUnpackedBuild = /[\\/]dist-desktop[\\/]win-unpacked[\\/]/i.test(String(execPath || ""));
  if (
    !app ||
    typeof app.setLoginItemSettings !== "function" ||
    process.env.VITE_DEV_SERVER_URL ||
    !app.isPackaged ||
    isDevIsolated ||
    isDevLane ||
    isUnpackedBuild
  ) {
    return { openAtLogin: Boolean(openAtLogin), applied: false, removedEntries: [] };
  }
  const removedEntries = [];
  if (cleanupStaleElectronRunEntry && (process.platform === "win32" || regQueryRunner || regDeleteRunner)) {
    const runKey = "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run";
    const delFn =
      typeof regDeleteRunner === "function"
        ? regDeleteRunner
        : (valName) =>
            spawnSync("reg", ["delete", runKey, "/v", valName, "/f"], {
              windowsHide: true,
              stdio: "ignore",
            });
    try {
      const queryOut =
        typeof regQueryRunner === "function"
          ? regQueryRunner(runKey)
          : spawnSync("reg", ["query", runKey], { encoding: "utf8", windowsHide: true, timeout: 3000 }).stdout || "";
      const entries = parseWindowsRegRunEntries(queryOut);
      const exeName = path.basename(String(execPath || ""));
      const targets = findStaleRunEntryNamesForExecutable(entries, { exeName, execPath, appId });
      for (const name of targets) {
        try {
          delFn(name);
          removedEntries.push(name);
        } catch {
          /* ignore */
        }
      }
    } catch {
      try {
        delFn("electron.app.Electron");
      } catch {
        /* ignore */
      }
    }
  }
  app.setLoginItemSettings({
    openAtLogin: Boolean(openAtLogin),
    path: execPath,
    args: Array.isArray(args) ? args : openAtLogin ? ["--hidden"] : [],
  });
  return { openAtLogin: Boolean(openAtLogin), applied: true, removedEntries };
}

module.exports = {
  resolveDesktopPreloadWindowsHidePath,
  ensureDesktopWindowsHideGuard,
  compareSemver,
  parseLatestYml,
  hasPackagedAppUpdateYml,
  resolveDesktopProductVersion,
  resolveDesktopProductVersionUpdatedAt,
  resolveLocalDistIndexHtml,
  promoteStagedHotPatchDist,
  buildPackagedHostNodeEnv,
  isLikelyCorruptUnpackedCodeFile,
  healCorruptTreeFilesSync,
  healCorruptUnpackedFilesSync,
  scheduleStagedAsarSwapOnQuit,
  bindStagedAsarSwapOnWillQuit,
  fetchLocalJsonSafe,
  readDesktopAsarPackageVersion,
  readDesktopExeProductVersion,
  resolveDesktopBinaryVersionLag,
  computeDesktopFileSha256,
  verifyDesktopStagedAsarIntegrity,
  getDesktopStagedAsarStatus,
  scheduleDesktopStagedAsarSwapAndRelaunch,
  executeDesktopStagedAsarRestart,
  registerDesktopChildProcessCrashRecovery,
  createDesktopHotReloadControlBridge,
  createDesktopUpdaterIpcController,
  createPreloadUpdateBridge,
  createPreloadHubAuthBridge: (...args) => require("./hub-auth-relay.cjs").createPreloadHubAuthBridge(...args),
  diagnoseHubNetwork: (...args) => require("./hub-auth-relay.cjs").diagnoseHubNetwork(...args),
  registerHubAuthRelayIpc: (...args) => require("./hub-auth-relay.cjs").registerHubAuthRelayIpc(...args),
  relayHubAuthRequest: (...args) => require("./hub-auth-relay.cjs").relayHubAuthRequest(...args),
  parseWindowsRegRunEntries,
  findStaleRunEntryNamesForExecutable,
  applyDesktopLoginItemSafely,
};
