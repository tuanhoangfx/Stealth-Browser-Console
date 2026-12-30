/**
 * CommonJS `--require` preload (`Tool/scripts/lib/preload-windows-hide.cjs`).
 *
 * Enforces `windowsHide: true` (`CREATE_NO_WINDOW`) across `node:child_process`
 * (`ChildProcess.prototype.spawn`, `spawnSync`, `execSync`, `execFileSync`),
 * rewrites headless `chrome.exe` launches to CUI `chrome-headless.exe` so Windows
 * never steals foreground focus, and syncs live ESM bindings via `syncBuiltinESMExports()`.
 *
 * IMPORTANT:
 * - Never call `user32.dll!PeekMessageW` here (it converts non-GUI `node.exe` processes
 *   into Win32 GUI threads that never pump messages again, causing `win32kfull.sys`
 *   to mark every Node process as `IsHungAppWindow` after 5s and stalling desktop input/hooks).
 * - Never globally downgrade `node.exe` or child processes to `PRIORITY_BELOW_NORMAL` here
 *   (it slows down all CLI builds, IDE language servers, Vite dev servers, and tool calls).
 */
"use strict";

if (process.platform === "win32" && process.env.FORCE_VISIBLE_CONSOLE !== "1") {
  try {
    const cp = require("node:child_process");
    const fs = require("node:fs");
    const path = require("node:path");
    const mod = require("node:module");
    const _verifiedCuiPaths = new Set();

    function cleanupStaleRenamedBinaries(dir) {
      if (!dir) return;
      try {
        for (const name of fs.readdirSync(dir)) {
          if (!/\.(?:cui|gui)-stale(?:-\d+)?\.exe$/i.test(name)) continue;
          try {
            fs.unlinkSync(path.join(dir, name));
          } catch {
            /* still held by an active process from a prior launch */
          }
        }
      } catch {
        /* ignore */
      }
    }

    function ensureExecutableCuiAndCleanStale(exePath, fallbackGuiPath = "") {
      if (!exePath || typeof exePath !== "string") return;
      const resolved = path.resolve(exePath);
      if (_verifiedCuiPaths.has(resolved)) return;
      try {
        cleanupStaleRenamedBinaries(path.dirname(resolved));
        if (!fs.existsSync(resolved)) return;
        let subOffset = 0;
        let curSub = 0;
        const rfd = fs.openSync(resolved, "r");
        try {
          const hdr = Buffer.alloc(1024);
          const n = fs.readSync(rfd, hdr, 0, 1024, 0);
          if (n >= 256 && hdr.readUInt16LE(0) === 0x5a4d) {
            const peOffset = hdr.readUInt32LE(0x3c);
            if (peOffset + 96 <= n && hdr.readUInt32LE(peOffset) === 0x00004550) {
              subOffset = peOffset + 4 + 20 + 68;
              curSub = hdr.readUInt16LE(subOffset);
            }
          }
        } finally {
          fs.closeSync(rfd);
        }
        if (subOffset && curSub === 2) {
          const writeCui = (targetPath) => {
            const wfd = fs.openSync(targetPath, "r+");
            try {
              const b = Buffer.alloc(2);
              b.writeUInt16LE(3, 0); // 3 = IMAGE_SUBSYSTEM_WINDOWS_CUI
              fs.writeSync(wfd, b, 0, 2, subOffset);
            } finally {
              fs.closeSync(wfd);
            }
          };
          try {
            writeCui(resolved);
          } catch {
            const dir = path.dirname(resolved);
            const base = path.basename(resolved, path.extname(resolved));
            const stale = path.join(dir, `${base}.gui-stale-${process.pid}.exe`);
            fs.renameSync(resolved, stale);
            const copySrc = fallbackGuiPath && fs.existsSync(fallbackGuiPath) ? fallbackGuiPath : stale;
            fs.copyFileSync(copySrc, resolved);
            writeCui(resolved);
            try {
              fs.unlinkSync(stale);
            } catch {
              /* cleaned later once old process exits */
            }
          }
        }
        _verifiedCuiPaths.add(resolved);
      } catch {
        /* ignore non-fatal PE check error */
      }
    }

    const CUI_NODE_CANDIDATES = [
      "E:\\Dev\\.tools\\node-v22\\node.exe",
      "C:\\Program Files\\nodejs\\node.exe",
    ];
    const resolvedCuiNodeExe = CUI_NODE_CANDIDATES.find((p) => {
      try {
        return fs.existsSync(p);
      } catch {
        return false;
      }
    }) || "";

    const _resolvedPythonwCache = new Map();
    function hasInheritStdio(opts) {
      const s = opts && opts.stdio;
      if (s === "inherit") return true;
      return Array.isArray(s) && s.includes("inherit");
    }
    function resolveHiddenPythonExe(file, opts) {
      if (typeof file !== "string" || !file) return file;
      if (opts && (opts.windowsHide === false || hasInheritStdio(opts))) return file;
      const trimmed = file.trim();
      if (_resolvedPythonwCache.has(trimmed)) return _resolvedPythonwCache.get(trimmed);
      let resolved = file;
      try {
        if (/[\\/]python(?:3(?:\.\d+)?)?\.exe$/i.test(trimmed)) {
          const sib = trimmed.replace(/python(?:3(?:\.\d+)?)?\.exe$/i, "pythonw.exe");
          if (fs.existsSync(sib)) resolved = sib;
        } else if (/^(?:python|python3)(?:\.exe)?$/i.test(trimmed)) {
          const dirs = String(process.env.PATH || process.env.Path || "")
            .split(";")
            .map((d) => d.trim().replace(/^"+|"+$/g, ""))
            .filter(Boolean);
          for (const d of dirs) {
            const cand = path.join(d, "pythonw.exe");
            if (fs.existsSync(cand)) {
              resolved = cand;
              break;
            }
          }
          if (resolved === file) {
            const fallback = path.join(
              process.env.LOCALAPPDATA || "C:\\Users\\CzP\\AppData\\Local",
              "Programs",
              "Python",
              "Python312",
              "pythonw.exe",
            );
            if (fs.existsSync(fallback)) resolved = fallback;
          }
        }
      } catch {
        resolved = file;
      }
      _resolvedPythonwCache.set(trimmed, resolved);
      return resolved;
    }

    if (!cp.__windowsHideGuardV2Installed) {
      if (cp.ChildProcess && cp.ChildProcess.prototype && typeof cp.ChildProcess.prototype.spawn === "function") {
        const origProtoSpawn = cp.ChildProcess.prototype.spawn;
        cp.ChildProcess.prototype.spawn = function safeProtoSpawn(options) {
          if (options && typeof options === "object") {
            if (options.windowsHide === undefined) {
              options.windowsHide = true;
            }
            const hiddenPy = resolveHiddenPythonExe(options.file, options);
            if (hiddenPy !== options.file) {
              options.file = hiddenPy;
              if (Array.isArray(options.args) && options.args.length > 0) {
                options.args[0] = hiddenPy;
              }
            }
            // Rewrite GUI-subsystem nodew.exe child spawns to CUI node.exe when windowsHide is enabled
            // so child/grandchild Node processes (e.g. spawn(process.execPath, ...)) never trigger IDC_APPSTARTING cursor spin.
            if (
              options.windowsHide !== false &&
              resolvedCuiNodeExe &&
              typeof options.file === "string" &&
              /(?:^|[\\/])nodew\.exe$/i.test(options.file)
            ) {
              options.file = resolvedCuiNodeExe;
              if (Array.isArray(options.args) && options.args.length > 0 && /(?:^|[\\/])nodew\.exe$/i.test(String(options.args[0] || ""))) {
                options.args[0] = resolvedCuiNodeExe;
              }
            }
            // Rewrite headless Cloak/Chromium launches from GUI-subsystem chrome.exe -> CUI-subsystem chrome-headless.exe
            // so Windows User32 NEVER triggers STARTF_FORCEONFEEDBACK (spinning cursor) or steals mouse/window focus!
            if (
              typeof options.file === "string" &&
              /[\\/]chrome\.exe$/i.test(options.file) &&
              Array.isArray(options.args) &&
              options.args.some((a) => typeof a === "string" && /^--headless(?:=|$)/i.test(a))
            ) {
              const origGuiExe = options.file;
              const headlessBin = origGuiExe.replace(/chrome\.exe$/i, "chrome-headless.exe");
              if (fs.existsSync(headlessBin)) {
                ensureExecutableCuiAndCleanStale(headlessBin, origGuiExe);
                options.file = headlessBin;
                if (options.args.length > 0) {
                  options.args[0] = headlessBin;
                }
              }
              const isPipeTransport = options.args.some((a) =>
                /^--remote-debugging-pipe(?:=|$)/i.test(String(a || "")),
              );
              const extraFlags = isPipeTransport
                ? ["--window-position=-32000,-32000", "--disable-direct-composition"]
                : [
                    "--window-position=-32000,-32000",
                    "--no-startup-window",
                    "--silent-launch",
                    "--disable-direct-composition",
                  ];
              for (const extraFlag of extraFlags) {
                if (!options.args.includes(extraFlag)) {
                  options.args.push(extraFlag);
                }
              }
            } else if (
              typeof options.file === "string" &&
              /(?:chrome-headless\.exe|chrome-headless-shell\.exe|headless_shell\.exe|wireproxy\.exe)$/i.test(options.file)
            ) {
              const siblingGui = /[\\/]chrome-headless\.exe$/i.test(options.file)
                ? options.file.replace(/chrome-headless\.exe$/i, "chrome.exe")
                : "";
              ensureExecutableCuiAndCleanStale(options.file, siblingGui);
            }
            // Leaf CUI Go binaries (wireproxy.exe) spawn no CUI child processes; detached:true + windowsHide:true
            // maps to DETACHED_PROCESS so Windows allocates 0 conhost.exe.
            // Chromium headless binaries (chrome-headless.exe / chrome-headless-shell.exe / headless_shell.exe)
            // MUST ALWAYS force windowsHide:true + detached:false (CREATE_NO_WINDOW): Chromium spawns unsandboxed
            // CUI child processes (NetworkService / VideoCaptureService) without CREATE_NO_WINDOW, which allocate
            // visible conhost.exe terminal windows if the parent lacks a CREATE_NO_WINDOW console.
            if (typeof options.file === "string") {
              const isChromiumHeadless =
                /(?:^|[\\/])(?:chrome-headless\.exe|chrome-headless-shell\.exe|headless_shell\.exe)$/i.test(options.file) ||
                (/[\\/]chrome\.exe$/i.test(options.file) &&
                  Array.isArray(options.args) &&
                  options.args.some((a) => typeof a === "string" && /^--headless(?:=|$)/i.test(a)));
              if (isChromiumHeadless) {
                options.windowsHide = true;
                options.detached = false;
              } else if (
                options.windowsHide !== false &&
                !hasInheritStdio(options) &&
                /(?:^|[\\/])wireproxy\.exe$/i.test(options.file)
              ) {
                options.detached = true;
              }
            }
          }
          return origProtoSpawn.call(this, options);
        };
      }

      // Node.js normalizeSpawnArguments() converts omitted `windowsHide` -> `false` BEFORE calling
      // ChildProcess.prototype.spawn(options), so defaulting `windowsHide: true` at the top-level
      // spawn/execFile/exec/fork entrypoints is mandatory to preserve explicit `windowsHide: false`
      // while ensuring every unannotated spawn defaults to `windowsHide: true` (CREATE_NO_WINDOW).
      const injectAsyncWindowsHide = (args) => {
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
        return args;
      };
      const util = require("node:util");
      for (const fnName of ["spawn", "execFile", "exec", "fork"]) {
        if (typeof cp[fnName] === "function") {
          const origAsyncFn = cp[fnName];
          const origCustomPromisify = origAsyncFn[util.promisify.custom];
          const safeAsyncFn = function safeAsyncSpawn(...callArgs) {
            return origAsyncFn.apply(this, injectAsyncWindowsHide(callArgs));
          };
          if (typeof origCustomPromisify === "function") {
            Object.defineProperty(safeAsyncFn, util.promisify.custom, {
              value: function safePromisifiedSpawn(...callArgs) {
                return origCustomPromisify.apply(this, injectAsyncWindowsHide(callArgs));
              },
              configurable: true,
            });
          }
          cp[fnName] = safeAsyncFn;
        }
      }

      const withSyncHide = (origFn) =>
        function safeSyncSpawn(file, args, options) {
          const rewriteTarget = (rawFile, optsObj) => {
            if (resolvedCuiNodeExe && typeof rawFile === "string" && /(?:^|[\\/])nodew\.exe$/i.test(rawFile)) {
              return resolvedCuiNodeExe;
            }
            return resolveHiddenPythonExe(rawFile, optsObj);
          };
          if (Array.isArray(args)) {
            const nextOpts =
              options && typeof options === "object"
                ? { ...options, windowsHide: options.windowsHide === undefined ? true : options.windowsHide }
                : { windowsHide: true };
            const targetFile = nextOpts.windowsHide === false ? file : rewriteTarget(file, nextOpts);
            return origFn.call(this, targetFile, args, nextOpts);
          }
          if (args && typeof args === "object") {
            const nextOpts = {
              ...args,
              windowsHide: args.windowsHide === undefined ? true : args.windowsHide,
            };
            const targetFile = nextOpts.windowsHide === false ? file : rewriteTarget(file, nextOpts);
            return origFn.call(this, targetFile, nextOpts);
          }
          return origFn.call(this, rewriteTarget(file, { windowsHide: true }), { windowsHide: true });
        };

      if (typeof cp.spawnSync === "function") {
        cp.spawnSync = withSyncHide(cp.spawnSync);
      }
      if (typeof cp.execFileSync === "function") {
        cp.execFileSync = withSyncHide(cp.execFileSync);
      }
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
      cp.__windowsHideGuardV2Installed = true;
      if (typeof mod.syncBuiltinESMExports === "function") {
        mod.syncBuiltinESMExports();
      }
    }
  } catch {
    /* ignore */
  }
}
