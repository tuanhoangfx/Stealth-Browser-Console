"use strict";

/**
 * Make pnpm-isolated transitive deps resolvable from app.asar (tslib, fs-extra, …).
 *
 * Staging: electron/packaged-node_modules/node_modules/<pkg>
 * On MODULE_NOT_FOUND for a bare specifier, re-resolve with:
 *   originalResolveFilename(request, null, false, { paths: [vendor] })
 * (Node looks for <paths[i]>/node_modules/<name>. Do NOT call require.resolve
 * from inside the hook — that re-enters the patch and can mask success.)
 *
 * Must stay CommonJS and side-effect on load — required first from main.cjs.
 */
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");

const vendor = path.join(__dirname, "..", "packaged-node_modules");
const appRoot = path.join(__dirname, "..", "..");
const asarRoot =
  typeof process.resourcesPath === "string" && process.resourcesPath
    ? path.join(process.resourcesPath, "app.asar")
    : "";
const asarVendor = asarRoot ? path.join(asarRoot, "electron", "packaged-node_modules") : "";
const unpackedRoot =
  typeof process.resourcesPath === "string" && process.resourcesPath
    ? path.join(process.resourcesPath, "app.asar.unpacked")
    : "";
const unpackedVendor = unpackedRoot ? path.join(unpackedRoot, "electron", "packaged-node_modules") : "";

const fallbackRoots = [appRoot, asarRoot, vendor, asarVendor, unpackedRoot, unpackedVendor].filter(
  (dir, idx, arr) => dir && arr.indexOf(dir) === idx && fs.existsSync(path.join(dir, "node_modules")),
);

if (fallbackRoots.length > 0) {
  const originalResolveFilename = Module._resolveFilename;
  Module._resolveFilename = function patchedResolveFilename(request, parent, isMain, options) {
    try {
      return originalResolveFilename.call(this, request, parent, isMain, options);
    } catch (error) {
      if (error?.code !== "MODULE_NOT_FOUND") throw error;
      if (
        typeof request !== "string" ||
        request.startsWith(".") ||
        request.startsWith("/") ||
        path.isAbsolute(request)
      ) {
        throw error;
      }
      // Already in a fallback-roots attempt — do not recurse.
      if (options && Array.isArray(options.paths) && fallbackRoots.some((r) => options.paths.includes(r))) {
        throw error;
      }
      try {
        return originalResolveFilename.call(this, request, null, false, { paths: fallbackRoots });
      } catch {
        throw error;
      }
    }
  };
}

try {
  const { installHotPatchResolveHook } = require("./hot-patch-loader.cjs");
  installHotPatchResolveHook();
} catch {
  /* ignore */
}

// Enforce windowsHide: true across child_process (via SSOT preload-windows-hide.cjs first)
// and ensure chrome-headless-shell.exe / chrome-headless.exe use IMAGE_SUBSYSTEM_WINDOWS_CUI (3).
if (process.platform === "win32" && process.env.FORCE_VISIBLE_CONSOLE !== "1") {
  try {
    const preloadCandidates = [
      typeof process.resourcesPath === "string" && process.resourcesPath
        ? path.join(process.resourcesPath, "scripts", "lib", "preload-windows-hide.cjs")
        : "",
      path.resolve(__dirname, "..", "..", "..", "scripts", "lib", "preload-windows-hide.cjs"),
      "E:\\Dev\\Tool\\scripts\\lib\\preload-windows-hide.cjs",
    ].filter(Boolean);
    for (const candidate of preloadCandidates) {
      if (fs.existsSync(candidate)) {
        require(candidate);
        break;
      }
    }
    const cp = require("node:child_process");
    if (!cp.__windowsHideGuardV2Installed && !cp.__windowsHideGuardInstalled) {
      if (cp.ChildProcess && cp.ChildProcess.prototype && typeof cp.ChildProcess.prototype.spawn === "function") {
        const origProtoSpawn = cp.ChildProcess.prototype.spawn;
        cp.ChildProcess.prototype.spawn = function safeProtoSpawn(options) {
          if (options && typeof options === "object") {
            if (options.windowsHide === undefined) options.windowsHide = true;
            const f = String(options.file || "");
            const isChromiumHeadless =
              /(?:^|[\\/])(?:chrome-headless\.exe|chrome-headless-shell\.exe|headless_shell\.exe)$/i.test(f) ||
              (/[\\/]chrome\.exe$/i.test(f) &&
                Array.isArray(options.args) &&
                options.args.some((a) => typeof a === "string" && /^--headless(?:=|$)/i.test(a)));
            if (isChromiumHeadless) {
              options.windowsHide = true;
              options.detached = false;
            }
          }
          return origProtoSpawn.call(this, options);
        };
      }
      const injectAsyncWindowsHide = (callArgs) => {
        if (callArgs.length === 1) return [callArgs[0], { windowsHide: true }];
        if (callArgs.length === 2) {
          if (Array.isArray(callArgs[1])) return [callArgs[0], callArgs[1], { windowsHide: true }];
          if (typeof callArgs[1] === "function") return [callArgs[0], { windowsHide: true }, callArgs[1]];
          if (callArgs[1] && typeof callArgs[1] === "object") {
            return [
              callArgs[0],
              { ...callArgs[1], windowsHide: callArgs[1].windowsHide === undefined ? true : callArgs[1].windowsHide },
            ];
          }
          return [callArgs[0], callArgs[1], { windowsHide: true }];
        }
        if (callArgs.length >= 3) {
          const out = [...callArgs];
          if (Array.isArray(out[1])) {
            if (typeof out[2] === "function") {
              out.splice(2, 0, { windowsHide: true });
            } else if (out[2] && typeof out[2] === "object") {
              out[2] = { ...out[2], windowsHide: out[2].windowsHide === undefined ? true : out[2].windowsHide };
            } else if (out[2] === undefined) {
              out[2] = { windowsHide: true };
            }
          } else if (out[1] && typeof out[1] === "object") {
            out[1] = { ...out[1], windowsHide: out[1].windowsHide === undefined ? true : out[1].windowsHide };
          } else if (out[1] === undefined) {
            out[1] = { windowsHide: true };
          }
          return out;
        }
        return callArgs;
      };
      for (const fnName of ["spawn", "execFile", "exec", "fork"]) {
        if (typeof cp[fnName] === "function") {
          const origAsyncFn = cp[fnName];
          cp[fnName] = function safeAsyncSpawn(...callArgs) {
            return origAsyncFn.apply(this, injectAsyncWindowsHide(callArgs));
          };
        }
      }
      const withSyncHide = (origFn) =>
        function safeSyncSpawn(file, args, options) {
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
        cp.execSync = function safeExecSync(command, options) {
          const nextOpts =
            options && typeof options === "object"
              ? { ...options, windowsHide: options.windowsHide === undefined ? true : options.windowsHide }
              : { windowsHide: true };
          return origExecSync.call(this, command, nextOpts);
        };
      }
      cp.__windowsHideGuardInstalled = true;
      if (typeof Module.syncBuiltinESMExports === "function") {
        Module.syncBuiltinESMExports();
      }
    }

    const os = require("node:os");
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    const msPlaywright = path.join(localAppData, "ms-playwright");
    if (fs.existsSync(msPlaywright)) {
      for (const entry of fs.readdirSync(msPlaywright, { withFileTypes: true })) {
        if (!entry.isDirectory() || !entry.name.startsWith("chromium_headless_shell-")) continue;
        for (const sub of ["chrome-headless-shell-win64", "chrome-win"]) {
          const exePath = path.join(msPlaywright, entry.name, sub, "chrome-headless-shell.exe");
          if (!fs.existsSync(exePath)) continue;
          try {
            const fd = fs.openSync(exePath, "r+");
            try {
              const dos = Buffer.alloc(64);
              fs.readSync(fd, dos, 0, 64, 0);
              if (dos.readUInt16LE(0) === 0x5a4d) {
                const peOffset = dos.readUInt32LE(60);
                const subOffset = peOffset + 24 + 68;
                const subBuf = Buffer.alloc(2);
                fs.readSync(fd, subBuf, 0, 2, subOffset);
                if (subBuf.readUInt16LE(0) === 2) {
                  subBuf.writeUInt16LE(3, 0);
                  fs.writeSync(fd, subBuf, 0, 2, subOffset);
                }
              }
            } finally {
              fs.closeSync(fd);
            }
          } catch {
            /* ignore if locked */
          }
        }
      }
    }

    const cloakDir = process.env.CLOAKBROWSER_CACHE_DIR || path.join(os.homedir(), ".cloakbrowser");
    if (fs.existsSync(cloakDir)) {
      for (const entry of fs.readdirSync(cloakDir, { withFileTypes: true })) {
        if (!entry.isDirectory() || !entry.name.startsWith("chromium-")) continue;
        const binDir = path.join(cloakDir, entry.name);
        const headlessExe = path.join(binDir, "chrome-headless.exe");
        const guiExe = path.join(binDir, "chrome.exe");
        if (!fs.existsSync(headlessExe)) continue;
        try {
          let curSub = 0;
          let subOffset = 0;
          const rfd = fs.openSync(headlessExe, "r");
          try {
            const hdr = Buffer.alloc(1024);
            const n = fs.readSync(rfd, hdr, 0, 1024, 0);
            if (n >= 256 && hdr.readUInt16LE(0) === 0x5a4d) {
              const peOffset = hdr.readUInt32LE(0x3c);
              if (peOffset + 96 <= n && hdr.readUInt32LE(peOffset) === 0x00004550) {
                subOffset = peOffset + 24 + 68;
                curSub = hdr.readUInt16LE(subOffset);
              }
            }
          } finally {
            fs.closeSync(rfd);
          }
          if (curSub === 2 && subOffset > 0) {
            const writeCui = (targetPath) => {
              const wfd = fs.openSync(targetPath, "r+");
              try {
                const b = Buffer.alloc(2);
                b.writeUInt16LE(3, 0);
                fs.writeSync(wfd, b, 0, 2, subOffset);
              } finally {
                fs.closeSync(wfd);
              }
            };
            try {
              writeCui(headlessExe);
            } catch {
              if (fs.existsSync(guiExe)) {
                const stale = path.join(binDir, "chrome-headless.gui-stale.exe");
                try { fs.unlinkSync(stale); } catch {}
                const dst = fs.existsSync(stale) ? path.join(binDir, `chrome-headless.gui-stale-${process.pid}.exe`) : stale;
                fs.renameSync(headlessExe, dst);
                fs.copyFileSync(guiExe, headlessExe);
                writeCui(headlessExe);
                try { fs.unlinkSync(dst); } catch {}
              }
            }
          }
        } catch {
          /* ignore */
        }
      }
    }
  } catch {
    /* ignore */
  }
}

module.exports.packagedNodeModulesPath = vendor;
