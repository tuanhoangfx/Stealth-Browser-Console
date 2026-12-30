const fs = require("node:fs");
const path = require("node:path");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");

const { markProfileChromeCleanExit } = require("./profile-chrome-session.cjs");
const {
  buildProfileBrowserPidsPs,
  buildFocusProfileWindowPs,
  escapePsSingleQuoted,
} = require("./chrome-process-query.cjs");
const { runPowerShellCommandAsync } = require("./powershell-exec.cjs");

const execFileAsync = promisify(execFile);

const CHROME_NAMES = new Set(["chrome.exe", "chrome-headless.exe", "chromium.exe"]);
const PROFILE_LOCK_FILES = ["SingletonLock", "SingletonCookie", "lockfile", "SingletonSocket", "SingletonBadge"];
const PID_LIST_CACHE_MS = 2000;
/** @type {Map<string, { pids: number[], at: number }>} */
const pidListCache = new Map();

let orphanNativeApi = null;
let orphanNativeInitTried = false;

function getOrphanNativeApi() {
  if (process.platform !== "win32") return null;
  if (globalThis.__STEALTH_ORPHAN_NATIVE_API__) return globalThis.__STEALTH_ORPHAN_NATIVE_API__;
  if (orphanNativeInitTried) return orphanNativeApi;
  orphanNativeInitTried = true;
  const candidates = [
    "koffi",
    process.resourcesPath ? path.join(process.resourcesPath, "app.asar.unpacked", "node_modules", "koffi") : "",
    path.resolve(__dirname, "..", "..", "node_modules", "koffi"),
    path.resolve(__dirname, "..", "..", "..", "P0001-Desk-Console", "node_modules", "koffi"),
    "E:/Dev/Tool/P0001-Desk-Console/node_modules/koffi",
    "E:/Dev/Tool/P0003-Stealth-Browser-Console/node_modules/koffi",
    "E:/Dev/node_modules/koffi",
    "E:/Dev/node_modules/.pnpm/koffi@3.1.6/node_modules/koffi",
  ].filter(Boolean);
  for (const cand of candidates) {
    try {
      const koffi = require(cand);
      const kernel32 = koffi.load("kernel32.dll");
      const ntdll = koffi.load("ntdll.dll");
      const suffix = `_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const peName = `PROCESSENTRY32W_ORPHAN${suffix}`;
      const PROCESSENTRY32W = koffi.struct(peName, {
        dwSize: "uint32_t",
        cntUsage: "uint32_t",
        th32ProcessID: "uint32_t",
        th32DefaultHeapID: "uintptr_t",
        th32ModuleID: "uint32_t",
        cntThreads: "uint32_t",
        th32ParentProcessID: "uint32_t",
        pcPriClassBase: "int32_t",
        dwFlags: "uint32_t",
        szExeFile: koffi.array("uint16_t", 260),
      });
      orphanNativeApi = {
        koffi,
        peSize: koffi.sizeof(PROCESSENTRY32W),
        CreateToolhelp32Snapshot: kernel32.func("void* __stdcall CreateToolhelp32Snapshot(uint32_t, uint32_t)"),
        Process32FirstW: kernel32.func(`bool __stdcall Process32FirstW(void*, _Inout_ ${peName}*)`),
        Process32NextW: kernel32.func(`bool __stdcall Process32NextW(void*, _Inout_ ${peName}*)`),
        OpenProcess: kernel32.func("void* __stdcall OpenProcess(uint32_t, bool, uint32_t)"),
        TerminateProcess: kernel32.func("bool __stdcall TerminateProcess(void*, uint32_t)"),
        GetExitCodeProcess: kernel32.func("bool __stdcall GetExitCodeProcess(void*, _Out_ uint32_t*)"),
        SetPriorityClass: kernel32.func("bool __stdcall SetPriorityClass(void*, uint32_t)"),
        GetProcessTimes: kernel32.func("bool __stdcall GetProcessTimes(void*, void*, void*, void*, void*)"),
        K32GetProcessMemoryInfo: (() => {
          try {
            return kernel32.func("bool __stdcall K32GetProcessMemoryInfo(void*, void*, uint32_t)");
          } catch {
            return null;
          }
        })(),
        CloseHandle: kernel32.func("bool __stdcall CloseHandle(void*)"),
        NtQueryInformationProcess: ntdll.func("int __stdcall NtQueryInformationProcess(void*, int, void*, uint32_t, uint32_t*)"),
      };
      globalThis.__STEALTH_ORPHAN_NATIVE_API__ = orphanNativeApi;
      break;
    } catch {
      /* try next */
    }
  }
  return orphanNativeApi;
}

let orphanUser32Api = null;
let orphanUser32InitTried = false;

function getOrphanUser32Api() {
  if (process.platform !== "win32") return null;
  if (globalThis.__STEALTH_ORPHAN_USER32_API__) return globalThis.__STEALTH_ORPHAN_USER32_API__;
  if (orphanUser32InitTried) return orphanUser32Api;
  orphanUser32InitTried = true;
  const baseApi = getOrphanNativeApi();
  const koffi = baseApi?.koffi || null;
  if (!koffi) return null;
  try {
    const user32 = koffi.load("user32.dll");
    const kernel32 = koffi.load("kernel32.dll");
    const suffix = `_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const rectName = `RECT_ORPHAN${suffix}`;
    const enumProtoName = `EnumDesktopWindowsProc_ORPHAN${suffix}`;
    koffi.struct(rectName, {
      Left: "int32_t",
      Top: "int32_t",
      Right: "int32_t",
      Bottom: "int32_t",
    });
    const EnumDesktopWindowsProc = koffi.proto(
      `bool __stdcall ${enumProtoName}(uintptr_t, uintptr_t)`,
    );
    let activeVisitor = null;
    const sharedEnumCallback = koffi.register((hwnd) => {
      if (typeof activeVisitor === "function") {
        return activeVisitor(hwnd) !== false;
      }
      return false;
    }, koffi.pointer(EnumDesktopWindowsProc));
    const EnumDesktopWindowsRaw = user32.func(
      `bool __stdcall EnumDesktopWindows(uintptr_t, ${enumProtoName}*, uintptr_t)`,
    );
    const enumDesktopWindowsWithVisitor = (hDesktop, visitor) => {
      if (activeVisitor === null) {
        activeVisitor = visitor;
        try {
          return EnumDesktopWindowsRaw(hDesktop || 0, sharedEnumCallback, 0);
        } finally {
          activeVisitor = null;
        }
      }
      const tempCb = koffi.register(
        (hwnd) => visitor(hwnd) !== false,
        koffi.pointer(EnumDesktopWindowsProc),
      );
      try {
        return EnumDesktopWindowsRaw(hDesktop || 0, tempCb, 0);
      } finally {
        koffi.unregister(tempCb);
      }
    };
    orphanUser32Api = {
      enumDesktopWindowsWithVisitor,
      OpenInputDesktop: user32.func("uintptr_t __stdcall OpenInputDesktop(uint32_t, bool, uint32_t)"),
      CloseDesktop: user32.func("bool __stdcall CloseDesktop(uintptr_t)"),
      IsWindowVisible: user32.func("bool __stdcall IsWindowVisible(uintptr_t)"),
      IsIconic: user32.func("bool __stdcall IsIconic(uintptr_t)"),
      IsZoomed: user32.func("bool __stdcall IsZoomed(uintptr_t)"),
      GetWindow: user32.func("uintptr_t __stdcall GetWindow(uintptr_t, uint32_t)"),
      GetWindowThreadProcessId: user32.func("uint32_t __stdcall GetWindowThreadProcessId(uintptr_t, _Out_ uint32_t*)"),
      GetClassNameW: user32.func("int __stdcall GetClassNameW(uintptr_t, void*, int)"),
      GetWindowRect: user32.func(`bool __stdcall GetWindowRect(uintptr_t, _Out_ ${rectName}*)`),
      MoveWindow: user32.func("bool __stdcall MoveWindow(uintptr_t, int, int, int, int, bool)"),
      ShowWindow: user32.func("bool __stdcall ShowWindow(uintptr_t, int)"),
      BringWindowToTop: user32.func("bool __stdcall BringWindowToTop(uintptr_t)"),
      SetForegroundWindow: user32.func("bool __stdcall SetForegroundWindow(uintptr_t)"),
      GetForegroundWindow: user32.func("uintptr_t __stdcall GetForegroundWindow()"),
      AttachThreadInput: user32.func("bool __stdcall AttachThreadInput(uint32_t, uint32_t, bool)"),
      GetCurrentThreadId: kernel32.func("uint32_t __stdcall GetCurrentThreadId()"),
    };
    globalThis.__STEALTH_ORPHAN_USER32_API__ = orphanUser32Api;
  } catch {
    orphanUser32Api = null;
  }
  return orphanUser32Api;
}

/**
 * Find the visible, unowned top-level main HWND belonging to any PID in `pids` in <1ms via user32.dll
 * (0 PowerShell spawns, 0 WMI/C# compilation). Prefers `Chrome_WidgetWin_1` when present.
 */
function findMainWindowForPidsNative(pids) {
  const u32 = getOrphanUser32Api();
  if (!u32 || !pids) return 0;
  const pidSet = new Set();
  for (const p of pids) {
    const n = Number(p);
    if (Number.isInteger(n) && n > 0) pidSet.add(n);
  }
  if (pidSet.size === 0) return 0;

  const pidOut = [0];
  const clsBuf = Buffer.alloc(512);
  let preferredHwnd = 0;
  let fallbackHwnd = 0;
  let visitedAny = false;

  const visitor = (hwnd) => {
    visitedAny = true;
    if (!hwnd) return true;
    u32.GetWindowThreadProcessId(hwnd, pidOut);
    if (!pidSet.has(pidOut[0])) return true;
    if (!u32.IsWindowVisible(hwnd)) return true;
    if (u32.GetWindow(hwnd, 4)) return true; // GW_OWNER === 4 (must be unowned top-level window)
    const nChars = u32.GetClassNameW(hwnd, clsBuf, 256);
    const cls = nChars > 0 ? clsBuf.subarray(0, nChars * 2).toString("utf16le") : "";
    if (cls === "Chrome_WidgetWin_1") {
      preferredHwnd = hwnd;
      return false;
    }
    if (!fallbackHwnd) fallbackHwnd = hwnd;
    return true;
  };

  u32.enumDesktopWindowsWithVisitor(0, visitor);
  if (preferredHwnd) return preferredHwnd;
  if (!visitedAny || !fallbackHwnd) {
    const hInput = u32.OpenInputDesktop(0, false, 0x0041); // DESKTOP_READOBJECTS | DESKTOP_ENUMERATE
    if (hInput) {
      try {
        u32.enumDesktopWindowsWithVisitor(hInput, visitor);
      } finally {
        u32.CloseDesktop(hInput);
      }
    }
  }
  return preferredHwnd || fallbackHwnd || 0;
}

function hasMainWindowForPidNative(pid) {
  const id = Number(pid);
  if (!Number.isInteger(id) || id <= 0) return false;
  return Boolean(findMainWindowForPidsNative([id]));
}

function isPidAliveFast(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === "EPERM");
  }
}

const NATIVE_SCAN_CACHE_TTL_MS = 4000;
const NATIVE_FORCE_FRESH_COALESCE_MS =
  !process.env.NODE_TEST_CONTEXT && process.env.STEALTH_AGENT_WORKER !== "1" ? 1500 : 800;
let _nativeChromeScanCache = { at: 0, rows: null };
let _chromeCmdByPidKey = new Map();
const _healedSidecarByPid = new Map();
let _sidecarHealPendingRows = null;
let _sidecarHealScheduled = false;
const _nativeScanTelemetry = {
  totalScans: 0,
  cacheHits: 0,
  coalescedForceFreshHits: 0,
  pidCmdCacheHits: 0,
  lastScanMs: 0,
  lastRowCount: 0,
};

function getNativeScanTelemetry() {
  return {
    ..._nativeScanTelemetry,
    pidCmdCacheSize: _chromeCmdByPidKey.size,
  };
}

function healSidecarPidsFromScanRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  const now = Date.now();
  for (const r of rows) {
    const pid = Number(r?.pid) || 0;
    const cmd = String(r?.cmdLower || "");
    if (!(pid > 0) || !cmd || cmd.includes("--type=")) continue;
    if (now - (_healedSidecarByPid.get(pid) || 0) < 60_000) continue;
    const m = cmd.match(/--user-data-dir=(?:"([^"]+)"|([^\s"]+))/i);
    const udir = m ? (m[1] || m[2] || "").trim() : "";
    if (!udir || !udir.includes("profiles")) continue;
    _healedSidecarByPid.set(pid, now);
    try {
      const sidecarFile = path.join(path.resolve(udir), "stealth-pid.json");
      let prev = null;
      if (fs.existsSync(sidecarFile)) {
        try {
          prev = JSON.parse(fs.readFileSync(sidecarFile, "utf8"));
        } catch {
          prev = null;
        }
      }
      const isHeadless = cmd.includes("--headless");
      if (!prev || Number(prev.pid) !== pid || prev.headless !== isHeadless) {
        const portMatch = cmd.match(/--remote-debugging-port=(\d+)/i);
        const debugPort = portMatch ? Number(portMatch[1]) || 0 : Number(prev?.debugPort) || 0;
        fs.writeFileSync(
          sidecarFile,
          JSON.stringify({
            pid,
            debugPort,
            launchedAt: Number(prev?.launchedAt) || now,
            headless: isHeadless,
          }),
        );
      }
    } catch {
      /* ignore */
    }
  }
}

function scanChromeProcessesNative({ forceFresh = false } = {}) {
  const now = Date.now();
  const minTtlMs =
    forceFresh && !process.env.NODE_TEST_CONTEXT
      ? NATIVE_FORCE_FRESH_COALESCE_MS
      : forceFresh
        ? 0
        : NATIVE_SCAN_CACHE_TTL_MS;
  if (_nativeChromeScanCache.rows && now - _nativeChromeScanCache.at < minTtlMs) {
    _nativeScanTelemetry.cacheHits += 1;
    if (forceFresh) _nativeScanTelemetry.coalescedForceFreshHits += 1;
    return _nativeChromeScanCache.rows;
  }
  const api = getOrphanNativeApi();
  if (!api) return null;
  const snap = api.CreateToolhelp32Snapshot(0x00000002, 0);
  if (!snap) return null;
  const rows = [];
  const nextCmdByPidKey = new Map();
  const pe = { dwSize: api.peSize };
  const buf = Buffer.alloc(16384);
  const retLen = [0];
  let localCmdCacheHits = 0;
  try {
    if (api.Process32FirstW(snap, pe)) {
      do {
        let end = 0;
        while (end < 260 && pe.szExeFile[end] !== 0) end++;
        const name = String.fromCharCode(...pe.szExeFile.subarray(0, end)).toLowerCase();
        if (CHROME_NAMES.has(name)) {
          const pid = Number(pe.th32ProcessID);
          const ppid = Number(pe.th32ParentProcessID);
          const pidKey = `${pid}:${ppid}`;
          const cachedCmd = _chromeCmdByPidKey.get(pidKey);
          if (cachedCmd) {
            localCmdCacheHits += 1;
            nextCmdByPidKey.set(pidKey, cachedCmd);
            rows.push({ pid, ppid, cmd: cachedCmd.cmd, cmdLower: cachedCmd.cmdLower });
            continue;
          }
          let cmd = "";
          let cmdLower = "";
          const h = api.OpenProcess(0x1000, false, pid);
          if (h) {
            try {
              if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
                const len = buf.readUInt16LE(0);
                if (len > 0 && 16 + len <= buf.length) {
                  cmd = buf.subarray(16, 16 + len).toString("utf16le");
                  cmdLower = cmd.toLowerCase();
                }
              }
            } catch {
              /* ignore */
            } finally {
              api.CloseHandle(h);
            }
          }
          if (cmdLower) {
            nextCmdByPidKey.set(pidKey, { cmd, cmdLower });
            rows.push({ pid, ppid, cmd, cmdLower });
          }
        }
      } while (api.Process32NextW(snap, pe));
    }
    _chromeCmdByPidKey = nextCmdByPidKey;
    const finishedAt = Date.now();
    _nativeChromeScanCache = { at: finishedAt, rows };
    _nativeScanTelemetry.totalScans += 1;
    _nativeScanTelemetry.pidCmdCacheHits += localCmdCacheHits;
    _nativeScanTelemetry.lastScanMs = Math.max(0, finishedAt - now);
    _nativeScanTelemetry.lastRowCount = rows.length;
    if (process.env.NODE_TEST_CONTEXT) {
      healSidecarPidsFromScanRows(rows);
    } else {
      _sidecarHealPendingRows = rows;
      if (!_sidecarHealScheduled) {
        _sidecarHealScheduled = true;
        setImmediate(() => {
          _sidecarHealScheduled = false;
          const batchRows = _sidecarHealPendingRows;
          _sidecarHealPendingRows = null;
          if (batchRows) healSidecarPidsFromScanRows(batchRows);
        });
      }
    }
    return rows;
  } finally {
    api.CloseHandle(snap);
  }
}

const NEVER_TERMINATE_EXE_NAMES = new Set([
  "antigravity.exe",
  "antigravity ide.exe",
  "language_server_windows_x64.exe",
  "language_server.exe",
  "cursor.exe",
  "code.exe",
  "explorer.exe",
  "wmiprvse.exe",
  "stealth browser console.exe",
  "desk console.exe",
  "video lab.exe",
  "video-lab-worker.exe",
  "auto livestream 24-7.exe",
  "zalo.exe",
  "svchost.exe",
  "csrss.exe",
  "wininit.exe",
  "winlogon.exe",
  "services.exe",
  "lsass.exe",
]);

function resolveChromeKillAuditPath() {
  try {
    const appData =
      process.env.APPDATA ||
      path.join(require("node:os").homedir(), "AppData", "Roaming");
    return path.join(appData, "stealth-browser-console", "logs", "chrome-kill-audit.jsonl");
  } catch {
    return "";
  }
}

function appendChromeKillAudit(entry) {
  if (process.env.NODE_TEST_CONTEXT || process.env.NODE_ENV === "test") return;
  try {
    const logPath = resolveChromeKillAuditPath();
    if (!logPath) return;
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    // Rotate/trim chrome-kill-audit.jsonl when it grows beyond 1 MB (prevents 27+ MB disk/IO bloat).
    const MAX_AUDIT_BYTES = 1024 * 1024;
    const KEEP_TAIL_BYTES = 512 * 1024;
    try {
      const st = fs.existsSync(logPath) ? fs.statSync(logPath) : null;
      if (st && st.size > MAX_AUDIT_BYTES) {
        const tailBuf = Buffer.alloc(KEEP_TAIL_BYTES);
        const fd = fs.openSync(logPath, "r");
        try {
          fs.readSync(fd, tailBuf, 0, KEEP_TAIL_BYTES, st.size - KEEP_TAIL_BYTES);
        } finally {
          fs.closeSync(fd);
        }
        const tailStr = tailBuf.toString("utf8");
        const firstNl = tailStr.indexOf("\n");
        const cleanTail = firstNl >= 0 ? tailStr.slice(firstNl + 1) : tailStr;
        fs.writeFileSync(logPath, cleanTail, "utf8");
      }
    } catch {
      /* best-effort log trim */
    }
    const record = {
      at: new Date().toISOString(),
      pid: process.pid,
      ...entry,
    };
    fs.appendFileSync(logPath, `${JSON.stringify(record)}\n`, "utf8");
  } catch {
    /* telemetry audit must never throw */
  }
}

function readProcessCommandLineNative(api, pid) {
  if (!api || !pid || process.platform !== "win32") return "";
  const h = api.OpenProcess(0x1000, false, pid);
  if (!h) return "";
  const buf = Buffer.alloc(16384);
  const retLen = [0];
  try {
    if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
      const len = buf.readUInt16LE(0);
      const ptr = Number(buf.readBigUInt64LE(8));
      if (len > 0 && ptr > 0 && 16 + len <= buf.length) {
        return buf.subarray(16, 16 + len).toString("utf16le");
      }
    }
  } catch {
    /* ignore */
  } finally {
    api.CloseHandle(h);
  }
  return "";
}

function getProcessExitCodeNative(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0 || process.platform !== "win32") return null;
  const api = getOrphanNativeApi();
  if (!api || typeof api.GetExitCodeProcess !== "function") return null;
  const h = api.OpenProcess(0x1000, false, n);
  if (!h) return null;
  const codeOut = [0];
  try {
    if (!api.GetExitCodeProcess(h, codeOut)) return null;
    const code = Number(codeOut[0]) >>> 0;
    return {
      code,
      hex: `0x${code.toString(16).padStart(8, "0")}`,
      stillActive: code === 259,
    };
  } catch {
    return null;
  } finally {
    api.CloseHandle(h);
  }
}

function isProtectedUserChromeCmd(cmd, { allowKillHeadedUser = false, allowTaskbarPwa = false } = {}) {
  const lower = String(cmd || "").toLowerCase();
  if (!lower) return "";
  const isChild = lower.includes("--type=");
  const isHeadless =
    /--headless(?:=|\b)/i.test(lower) ||
    lower.includes("chrome-headless.exe") ||
    lower.includes("chrome-headless-shell.exe");
  if (!allowTaskbarPwa && (lower.includes("--source-shortcut=") || lower.includes("--app-id="))) {
    return "taskbar_pwa_shortcut";
  }
  if (!allowKillHeadedUser && !isChild && !isHeadless) {
    return "headed_user_chrome_root";
  }
  if (
    !allowKillHeadedUser &&
    /--stealth-profile-code=(?:8\d{3}|00(?:0[1-9]|1\d|2[01]|59|69)|0120|4220)\b/i.test(lower) &&
    !isHeadless
  ) {
    return "protected_user_profile_code";
  }
  return "";
}

function terminateProcessTreeNative(rootPids, options = {}) {
  const api = getOrphanNativeApi();
  if (!api || !rootPids || rootPids.length === 0) return null;
  const snap = api.CreateToolhelp32Snapshot(0x00000002, 0);
  if (!snap) return null;
  const parentByPid = new Map();
  const exeByPid = new Map();
  const protectedPids = new Set([process.pid, process.ppid]);
  const pe = { dwSize: api.peSize };
  try {
    if (api.Process32FirstW(snap, pe)) {
      do {
        const pid = Number(pe.th32ProcessID);
        const ppid = Number(pe.th32ParentProcessID);
        parentByPid.set(pid, ppid);
        let end = 0;
        while (end < 260 && pe.szExeFile[end] !== 0) end++;
        const name = String.fromCharCode(...pe.szExeFile.subarray(0, end)).toLowerCase();
        exeByPid.set(pid, name);
        if (NEVER_TERMINATE_EXE_NAMES.has(name)) {
          protectedPids.add(pid);
        }
      } while (api.Process32NextW(snap, pe));
    }
  } finally {
    api.CloseHandle(snap);
  }
  const allowKillHeadedUser = Boolean(options?.allowKillHeadedUser);
  const allowTaskbarPwa = Boolean(options?.allowTaskbarPwa);
  const sourceLabel = String(options?.source || "terminateProcessTreeNative");
  const callerStack = (() => {
    try {
      return String(new Error().stack || "").split(/\r?\n/).slice(1, 6).join(" | ");
    } catch {
      return "";
    }
  })();
  const initialRoots = rootPids.map(Number).filter((n) => n > 0 && !protectedPids.has(n));
  const cmdCache = new Map();
  const getCmd = (pid) => {
    if (cmdCache.has(pid)) return cmdCache.get(pid);
    const exe = exeByPid.get(pid) || "";
    const cmd =
      CHROME_NAMES.has(exe) || exe === "chrome_proxy.exe" || exe === "chrome-headless-shell.exe"
        ? readProcessCommandLineNative(api, pid)
        : "";
    cmdCache.set(pid, cmd);
    return cmd;
  };
  for (const rootPid of initialRoots) {
    const rootCmd = getCmd(rootPid);
    const guardReason = isProtectedUserChromeCmd(rootCmd, { allowKillHeadedUser, allowTaskbarPwa });
    if (guardReason) {
      protectedPids.add(rootPid);
      appendChromeKillAudit({
        action: "blocked_protected",
        guardReason,
        source: sourceLabel,
        targetPid: rootPid,
        exe: exeByPid.get(rootPid) || "",
        cmd: rootCmd.slice(0, 500),
        stack: callerStack,
      });
    }
  }
  const targetPids = new Set(initialRoots.filter((n) => !protectedPids.has(n)));
  if (targetPids.size === 0) return 0;
  let added = true;
  while (added) {
    added = false;
    for (const [childPid, ppid] of parentByPid.entries()) {
      if (
        !targetPids.has(childPid) &&
        !protectedPids.has(childPid) &&
        targetPids.has(ppid)
      ) {
        const childCmd = getCmd(childPid);
        const childGuard = isProtectedUserChromeCmd(childCmd, { allowKillHeadedUser, allowTaskbarPwa });
        if (childGuard) {
          protectedPids.add(childPid);
          appendChromeKillAudit({
            action: "blocked_protected",
            guardReason: childGuard,
            source: sourceLabel,
            targetPid: childPid,
            exe: exeByPid.get(childPid) || "",
            cmd: childCmd.slice(0, 500),
            stack: callerStack,
          });
          continue;
        }
        targetPids.add(childPid);
        added = true;
      }
    }
  }
  let killed = 0;
  for (const pid of targetPids) {
    if (protectedPids.has(pid)) continue;
    const h = api.OpenProcess(0x0001, false, pid);
    if (h) {
      try {
        if (api.TerminateProcess(h, 1)) {
          killed++;
          const exe = exeByPid.get(pid) || "";
          if (CHROME_NAMES.has(exe) || exe === "chrome_proxy.exe" || exe === "chrome-headless-shell.exe") {
            appendChromeKillAudit({
              action: "killed",
              source: sourceLabel,
              targetPid: pid,
              exe,
              cmd: getCmd(pid).slice(0, 500),
              stack: callerStack,
            });
          }
        }
      } finally {
        api.CloseHandle(h);
      }
    }
  }
  return killed;
}

const VITE_PORT_TO_PRODUCT_DIR = {
  5180: "E:\\Dev\\Tool\\P0001-Desk-Console",
  3001: "E:\\Dev\\Tool\\P0001-Desk-Console",
  3002: "E:\\Dev\\Tool\\P0002-Social-Hub",
  5175: "E:\\Dev\\Tool\\P0003-Stealth-Browser-Console",
  5176: "E:\\Dev\\Tool\\P0004-Tool-Hub",
  3005: "E:\\Dev\\Tool\\P0005-CRM",
  3029: "E:\\Dev\\Tool\\P0006-Video-Lab",
  8029: "E:\\Dev\\Tool\\P0006-Video-Lab",
  3008: "E:\\Dev\\Tool\\P0008-Landing-Platform",
  5174: "E:\\Dev\\Tool\\P0009-Auto-Livestream",
  3011: "E:\\Dev\\Tool\\P0011-Infix1-Mail",
  8787: "E:\\Dev\\Tool\\P0011-Infix1-Mail",
  3012: "E:\\Dev\\Tool\\P0012-Performance",
  3014: "E:\\Dev\\Tool\\P0014-Hair-Landing-SSOT",
  3026: "E:\\Dev\\Tool\\P0015-Enzy-Portal",
  5186: "E:\\Dev\\Tool\\P0016-ChatCenter",
  5177: "E:\\Dev\\Tool\\P0020-Data-Box",
  3022: "E:\\Dev\\Tool\\P0022-Infi-Store",
  3024: "E:\\Dev\\Tool\\P0024-Map-Places",
};

const _productActivityCache = new Map();

function getLatestProductActivityMs(productDir, now = Date.now()) {
  if (!productDir) return 0;
  const cached = _productActivityCache.get(productDir);
  if (cached && now - cached.checkedAt < 25_000) return cached.mtimeMs;
  let maxMs = 0;
  const checkFile = (fp) => {
    try {
      const st = fs.statSync(fp);
      if (st.mtimeMs > maxMs) maxMs = st.mtimeMs;
    } catch {
      /* ignore */
    }
  };
  checkFile(path.join(productDir, ".vite-active-lease.txt"));
  checkFile(path.join(productDir, "package.json"));
  checkFile(path.join(productDir, "index.html"));
  checkFile(path.join(productDir, "vite.config.ts"));
  checkFile(path.join(productDir, "vite.config.js"));
  const srcDir = path.join(productDir, "src");
  const walkShallow = (dir, depth) => {
    if (depth > 2) return;
    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const ent of entries) {
        const full = path.join(dir, ent.name);
        checkFile(full);
        if (ent.isDirectory() && depth < 2) {
          walkShallow(full, depth + 1);
        }
      }
    } catch {
      /* ignore */
    }
  };
  walkShallow(srcDir, 0);
  _productActivityCache.set(productDir, { checkedAt: now, mtimeMs: maxMs });
  return maxMs;
}

function getProcessCreatedEpochMs(api, hProc, ftBuf) {
  if (!api || typeof api.GetProcessTimes !== "function" || !hProc) return 0;
  try {
    const c = ftBuf.subarray(0, 8);
    const e = ftBuf.subarray(8, 16);
    const k = ftBuf.subarray(16, 24);
    const u = ftBuf.subarray(24, 32);
    c.fill(0);
    if (api.GetProcessTimes(hProc, c, e, k, u)) {
      const ticks100ns = c.readBigUInt64LE(0);
      if (ticks100ns > 116444736000000000n) {
        return Number(ticks100ns / 10000n - 11644473600000n);
      }
    }
  } catch {
    /* ignore */
  }
  return 0;
}

/**
 * Reaps orphaned `adb.exe ... com.genymobile.scrcpy.Server` streaming processes,
 * stuck `powershell.exe` children (> 90s under IDE / console or deprecated WMI/RestartManager scans),
 * bare `node.exe` REPL processes, and idle Vite dev servers (> 30m without product edits) in <5ms via Win32 native snapshot.
 */
const ORPHAN_AUDIT_LOG_PATH = "E:\\Dev\\Tool\\P0002-Social-Hub\\data\\logs\\orphan-reaper-audit.jsonl";

function appendOrphanReaperAuditLog(entries, source = "P0003") {
  if (!Array.isArray(entries) || entries.length === 0) return;
  try {
    const dir = path.dirname(ORPHAN_AUDIT_LOG_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    try {
      const st = fs.statSync(ORPHAN_AUDIT_LOG_PATH);
      if (st.size > 2 * 1024 * 1024) {
        const buf = fs.readFileSync(ORPHAN_AUDIT_LOG_PATH);
        fs.writeFileSync(ORPHAN_AUDIT_LOG_PATH, buf.subarray(buf.length - 512 * 1024));
      }
    } catch {
      /* ignore */
    }
    const ts = new Date().toISOString();
    const lines = entries
      .map((e) => JSON.stringify({ timestamp: ts, source, ...e }))
      .join("\n") + "\n";
    fs.appendFileSync(ORPHAN_AUDIT_LOG_PATH, lines, "utf8");
  } catch {
    /* ignore audit log errors */
  }
}

/**
 * Filters `adb.exe ... com.genymobile.scrcpy.Server` candidates down to true orphans:
 * preserves both active P0003 H.264 stream hubs (`activeHubPids`) and any `adb.exe`
 * spawned as a child of a live `scrcpy.exe` / `scrcpy-noconsole.exe` window (`liveScrcpyPids`).
 */
function filterOrphanAdbScrcpyPids(
  adbCandidates = [],
  { activeHubPids = new Set(), liveScrcpyPids = new Set() } = {},
) {
  const out = [];
  for (const cand of Array.isArray(adbCandidates) ? adbCandidates : []) {
    const pid = Number(cand?.pid) || 0;
    const ppid = Number(cand?.ppid) || 0;
    if (pid <= 0) continue;
    if (activeHubPids instanceof Set && activeHubPids.has(pid)) continue;
    if (ppid > 0 && liveScrcpyPids instanceof Set && liveScrcpyPids.has(ppid)) continue;
    out.push(pid);
  }
  return out;
}

function reapOrphanAdbScrcpyProcessesNative({ maxIdleMs = 90_000, viteMaxIdleMs = 30 * 60_000 } = {}) {
  const api = getOrphanNativeApi();
  if (!api) return { scanned: 0, killed: 0, pids: [] };
  const activeHubPids = new Set();
  const liveScrcpyPids = new Set();
  const adbScrcpyCandidates = [];
  const auditEntries = [];
  const now = Date.now();
  try {
    const rt = globalThis.__p0003AndroidH264Runtime;
    if (rt && rt.displayHubs instanceof Map) {
      const hasAllStreamClients = rt.allStreamClients instanceof Set && rt.allStreamClients.size > 0;
      const patrolRunning = Boolean(rt.farmPatrolState && rt.farmPatrolState.running);
      for (const hub of rt.displayHubs.values()) {
        if (!hub || !hub.alive || !(Number(hub.proc?.pid) > 0)) continue;
        const pid = Number(hub.proc.pid);
        const startedMs = hub.startedAt ? Date.parse(hub.startedAt) : 0;
        const hasClients = hasAllStreamClients || patrolRunning || (hub.clients instanceof Set && hub.clients.size > 0);
        const isRecent = Number.isFinite(startedMs) && now - startedMs < maxIdleMs;
        if (hasClients || isRecent) {
          activeHubPids.add(pid);
        }
      }
    }
  } catch {
    /* ignore runtime inspection errors */
  }

  const snap = api.CreateToolhelp32Snapshot(0x00000002, 0);
  if (!snap) return { scanned: 0, killed: 0, pids: [] };
  const orphanPids = [];
  const p0006IdleWorkerCandidates = [];
  let hasActiveVideoLabApp = false;
  let scanned = 0;
  const pe = { dwSize: api.peSize };
  const buf = Buffer.alloc(16384);
  const ftBuf = Buffer.alloc(32);
  const retLen = [0];
  try {
    if (api.Process32FirstW(snap, pe)) {
      do {
        let end = 0;
        while (end < 260 && pe.szExeFile[end] !== 0) end++;
        const name = String.fromCharCode(...pe.szExeFile.subarray(0, end)).toLowerCase();
        if (name === "scrcpy.exe" || name === "scrcpy-noconsole.exe") {
          liveScrcpyPids.add(Number(pe.th32ProcessID));
        } else if (name === "adb.exe") {
          const pid = Number(pe.th32ProcessID);
          const ppid = Number(pe.th32ParentProcessID);
          if (activeHubPids.has(pid)) continue;
          let cmdLower = "";
          const h = api.OpenProcess(0x1000, false, pid);
          if (h) {
            try {
              if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
                const len = buf.readUInt16LE(0);
                if (len > 0 && 16 + len <= buf.length) {
                  cmdLower = buf.subarray(16, 16 + len).toString("utf16le").toLowerCase();
                }
              }
            } catch {
              /* ignore */
            } finally {
              api.CloseHandle(h);
            }
          }
          if (cmdLower.includes("com.genymobile.scrcpy.server") || cmdLower.includes("scrcpy-server")) {
            adbScrcpyCandidates.push({ pid, ppid });
          }
        } else if (name === "chrome-headless-shell.exe" || name === "chrome-headless.exe") {
          const pid = Number(pe.th32ProcessID);
          const ppid = Number(pe.th32ParentProcessID);
          if (ppid > 0 && !isPidAliveFast(ppid)) {
            scanned++;
            orphanPids.push(pid);
          }
        } else if (name === "powershell.exe") {
          const pid = Number(pe.th32ProcessID);
          if (pid === process.pid || pid === process.ppid) continue;
          const ppid = Number(pe.th32ParentProcessID);
          let cmdLower = "";
          let createdMs = 0;
          const h = api.OpenProcess(0x1000, false, pid);
          if (h) {
            try {
              if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
                const len = buf.readUInt16LE(0);
                if (len > 0 && 16 + len <= buf.length) {
                  cmdLower = buf.subarray(16, 16 + len).toString("utf16le").toLowerCase().trim();
                }
              }
              createdMs = getProcessCreatedEpochMs(api, h, ftBuf);
            } catch {
              /* ignore */
            } finally {
              api.CloseHandle(h);
            }
          }
          const isDeprecatedScan =
            cmdLower.includes("stealthrestartmanager") ||
            cmdLower.includes("rstrtmgr.dll") ||
            (cmdLower.includes("get-ciminstance") && cmdLower.includes("win32_process"));
          const isStuckNonInteractive =
            createdMs > 0 &&
            now - createdMs > 90_000 &&
            cmdLower.includes("-noninteractive") &&
            !cmdLower.includes("-noexit") &&
            (ppid === process.pid || !isPidAliveFast(ppid) || cmdLower.includes("-command -"));
          if (isDeprecatedScan || isStuckNonInteractive) {
            scanned++;
            orphanPids.push(pid);
          }
        } else if (
          name === "stealth browser console.exe" ||
          name === "desk console.exe" ||
          name === "video lab.exe" ||
          name === "auto livestream 24-7.exe"
        ) {
          if (name === "video lab.exe") {
            hasActiveVideoLabApp = true;
          }
          const pid = Number(pe.th32ProcessID);
          if (typeof api.SetPriorityClass === "function") {
            const hUi = api.OpenProcess(0x0200, false, pid);
            if (hUi) {
              try {
                api.SetPriorityClass(hUi, 0x00000020); // Restore NORMAL_PRIORITY_CLASS so desktop UI is never trapped at IDLE/BELOW_NORMAL
              } catch {}
              api.CloseHandle(hUi);
            }
          }
        } else if (name === "node.exe") {
          const pid = Number(pe.th32ProcessID);
          if (pid === process.pid || pid === process.ppid) continue;
          let cmdLower = "";
          let createdMs = 0;
          const h = api.OpenProcess(0x1000 | 0x0200, false, pid);
          if (h) {
            try {
              if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
                const len = buf.readUInt16LE(0);
                if (len > 0 && 16 + len <= buf.length) {
                  cmdLower = buf.subarray(16, 16 + len).toString("utf16le").toLowerCase().trim();
                }
              }
              createdMs = getProcessCreatedEpochMs(api, h, ftBuf);
            } catch {
              /* ignore */
            } finally {
              api.CloseHandle(h);
            }
          }
          // Reap bare interactive node.exe REPL processes spawned with zero script arguments
          if (
            cmdLower &&
            /^"?[a-z]:\\[^"]*\\node\.exe"?$/i.test(cmdLower)
          ) {
            scanned++;
            orphanPids.push(pid);
            auditEntries.push({ pid, name, cmd: cmdLower, reason: "bare-node-repl" });
          } else if (
            viteMaxIdleMs > 0 &&
            (cmdLower.includes("vite/bin/vite.js") || cmdLower.includes("vite\\bin\\vite.js"))
          ) {
            const portMatch = cmdLower.match(/--port\s+(\d+)/);
            const port = portMatch ? Number(portMatch[1]) : 0;
            const productDir = VITE_PORT_TO_PRODUCT_DIR[port];
            if (productDir && createdMs > 0 && now - createdMs > viteMaxIdleMs) {
              const latestActMs = getLatestProductActivityMs(productDir, now);
              const idleMs = now - Math.max(createdMs, latestActMs);
              if (idleMs > viteMaxIdleMs) {
                scanned++;
                orphanPids.push(pid);
                auditEntries.push({
                  pid,
                  name,
                  port,
                  productDir,
                  idleMin: Math.round(idleMs / 60_000),
                  reason: "idle-vite-30m",
                });
              }
            }
          }
        } else if (viteMaxIdleMs > 0 && name === "python.exe") {
          const pid = Number(pe.th32ProcessID);
          let cmdLower = "";
          let createdMs = 0;
          const h = api.OpenProcess(0x1000, false, pid);
          if (h) {
            try {
              if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
                const len = buf.readUInt16LE(0);
                if (len > 0 && 16 + len <= buf.length) {
                  cmdLower = buf.subarray(16, 16 + len).toString("utf16le").toLowerCase().trim();
                }
              }
              createdMs = getProcessCreatedEpochMs(api, h, ftBuf);
            } catch {
              /* ignore */
            } finally {
              api.CloseHandle(h);
            }
          }
          const isP0006Worker =
            name === "python.exe" && cmdLower.includes("uvicorn") && cmdLower.includes("8029");
          if (isP0006Worker && createdMs > 0 && now - createdMs > viteMaxIdleMs) {
            const p0006Dir = "E:\\Dev\\Tool\\P0006-Video-Lab";
            const latestActMs = getLatestProductActivityMs(p0006Dir, now);
            const idleMs = now - Math.max(createdMs, latestActMs);
            if (idleMs > viteMaxIdleMs) {
              p0006IdleWorkerCandidates.push({
                pid,
                name,
                idleMin: Math.round(idleMs / 60_000),
                reason: "idle-p0006-worker-30m",
              });
            }
          }
        }
      } while (api.Process32NextW(snap, pe));
    }
  } finally {
    api.CloseHandle(snap);
  }

  const trueOrphanAdbPids = filterOrphanAdbScrcpyPids(adbScrcpyCandidates, {
    activeHubPids,
    liveScrcpyPids,
  });
  if (trueOrphanAdbPids.length > 0) {
    scanned += trueOrphanAdbPids.length;
    orphanPids.push(...trueOrphanAdbPids);
  }

  if (!hasActiveVideoLabApp && p0006IdleWorkerCandidates.length > 0) {
    for (const cand of p0006IdleWorkerCandidates) {
      scanned++;
      orphanPids.push(cand.pid);
      auditEntries.push(cand);
    }
  }

  const killed = orphanPids.length > 0 ? terminateProcessTreeNative(orphanPids) || 0 : 0;
  if (killed > 0 && auditEntries.length > 0) {
    appendOrphanReaperAuditLog(auditEntries, "P0003");
  }
  return { scanned, killed, pids: orphanPids };
}

/**
 * No-op: never auto-kill user-pinned taskbar PWA Chrome instances (`--source-shortcut=... --app-id=<id>`).
 * Multiple taskbar shortcuts across different profiles (#8000/#8001/#8002/#8003/#8999) or shared profiles
 * (where Data Box and CRM share one main Chrome process) are intentional user windows and must never be terminated.
 */
function reapDuplicateTaskbarPwaProcessesNative() {
  return { scanned: 0, killed: 0, pids: [], disabled: true };
}

function isTaskbarPwaShortcutCmd(cmdLower) {
  const c = String(cmdLower || "").toLowerCase();
  return (c.includes("--source-shortcut=") || c.includes("--app-id=")) && !c.includes("--stealth-profile-id=");
}

/**
 * Find a live non-headless main Chrome PID holding `userDataDir` (including Taskbar PWA `--source-shortcut=` / `--app-id=` windows)
 * and heal `stealth-pid.json` (`headless: false`) if missing or stale.
 */
function findLiveHeadedBrowserPidNative(userDataDir, options = {}) {
  if (!userDataDir || process.platform !== "win32") return 0;
  const excludeTaskbarPwa = options?.excludeTaskbarPwa === true;
  try {
    const { profileDirNeedles } = require("./chrome-process-query.cjs");
    const needlesLower = (profileDirNeedles(userDataDir).needles || [])
      .map((n) => String(n || "").replace(/''/g, "'").toLowerCase())
      .filter(Boolean);
    if (needlesLower.length === 0) return 0;
    const rows = Array.isArray(options?.rows)
      ? options.rows
      : scanChromeProcessesNative({ forceFresh: Boolean(options?.forceFresh) });
    if (!Array.isArray(rows) || rows.length === 0) return 0;
    for (const r of rows) {
      const cmd = String(r.cmdLower || "");
      if (!cmd || cmd.includes("--type=") || cmd.includes("--headless")) continue;
      if (excludeTaskbarPwa && isTaskbarPwaShortcutCmd(cmd)) continue;
      if (needlesLower.some((n) => cmd.includes(n))) {
        const pid = Number(r.pid) || 0;
        if (pid > 0) {
          if (!isTaskbarPwaShortcutCmd(cmd)) {
            try {
              const sidecarFile = path.join(path.resolve(String(userDataDir)), "stealth-pid.json");
              let prev = null;
              if (fs.existsSync(sidecarFile)) {
                try {
                  prev = JSON.parse(fs.readFileSync(sidecarFile, "utf8"));
                } catch {
                  prev = null;
                }
              }
              if (!prev || Number(prev.pid) !== pid || prev.headless !== false) {
                const portMatch = cmd.match(/--remote-debugging-port=(\d+)/i);
                const debugPort = portMatch ? Number(portMatch[1]) || 0 : Number(prev?.debugPort) || 0;
                fs.writeFileSync(
                  sidecarFile,
                  JSON.stringify({
                    pid,
                    debugPort,
                    launchedAt: Number(prev?.launchedAt) || Date.now(),
                    headless: false,
                  }),
                );
              }
            } catch {
              /* ignore sidecar heal error */
            }
          }
          return pid;
        }
      }
    }
  } catch {
    /* ignore */
  }
  return 0;
}

/**
 * List profileId UUIDs currently open solely as Windows Taskbar PWA shortcuts (`--source-shortcut=` / `--app-id=`,
 * without `--stealth-profile-id=`), so P0003 RUNNING counts Stealth Browser profile windows while Zero-Kill still protects PWAs.
 * @param {string} profilesRoot
 * @param {{ rows?: Array<{ pid: number, cmd?: string, cmdLower?: string }>, forceFresh?: boolean }} [opts]
 * @returns {Set<string>}
 */
function listLiveTaskbarPwaProfileIdsNative(profilesRoot, opts = {}) {
  const out = new Set();
  if (!profilesRoot || (process.platform !== "win32" && !Array.isArray(opts?.rows))) return out;
  const rows = Array.isArray(opts?.rows)
    ? opts.rows
    : scanChromeProcessesNative({ forceFresh: Boolean(opts?.forceFresh) });
  if (!Array.isArray(rows) || rows.length === 0) return out;
  const rootPrefixWin = path.resolve(String(profilesRoot)).toLowerCase().replace(/\//g, "\\").replace(/\\+$/, "") + "\\";
  for (const r of rows) {
    const cmd = String(r?.cmd || "");
    const cmdLow = String(r?.cmdLower || cmd.toLowerCase());
    if (!cmdLow || cmdLow.includes("--type=") || cmdLow.includes("--headless")) continue;
    if (!isTaskbarPwaShortcutCmd(cmdLow)) continue;
    const mDir = cmd.match(/--user-data-dir=(?:"([^"]+)"|([^\s]+))/i);
    const rawDir = String(mDir?.[1] || mDir?.[2] || "").trim();
    if (!rawDir) continue;
    const normWin = path.resolve(rawDir).toLowerCase().replace(/\//g, "\\").replace(/\\+$/, "");
    if (!normWin.startsWith(rootPrefixWin)) continue;
    const rel = normWin.slice(rootPrefixWin.length);
    if (rel && !rel.includes("\\")) out.add(rel);
  }
  return out;
}

/**
 * List live non-headless root Chrome processes whose `--user-data-dir` resides directly
 * under `profilesRoot` (e.g. Taskbar PWAs `--source-shortcut=... --app-id=...`).
 * Zero PowerShell spawns (<2ms via Toolhelp32Snapshot + NtQueryInformationProcess).
 * @param {string} profilesRoot
 * @param {{ rows?: Array<{ pid: number, cmd?: string, cmdLower?: string }>, excludeTaskbarPwa?: boolean }} [opts]
 * @returns {Array<{ profileId: string, pid: number, userDataDir: string, debugPort: number }>}
 */
function listLiveHeadedProfileDirsNative(profilesRoot, opts = {}) {
  if (!profilesRoot || (process.platform !== "win32" && !Array.isArray(opts?.rows))) return [];
  const excludeTaskbarPwa = opts?.excludeTaskbarPwa === true;
  const rows = Array.isArray(opts?.rows) ? opts.rows : scanChromeProcessesNative();
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const rootResolved = path.resolve(String(profilesRoot));
  const rootPrefixWin = rootResolved.toLowerCase().replace(/\//g, "\\").replace(/\\+$/, "") + "\\";
  const byId = new Map();
  for (const r of rows) {
    const cmd = String(r?.cmd || "");
    const cmdLow = String(r?.cmdLower || cmd.toLowerCase());
    if (!cmdLow || cmdLow.includes("--type=") || cmdLow.includes("--headless")) continue;
    if (excludeTaskbarPwa && isTaskbarPwaShortcutCmd(cmdLow)) continue;
    const mDir = cmd.match(/--user-data-dir=(?:"([^"]+)"|([^\s]+))/i);
    const rawDir = String(mDir?.[1] || mDir?.[2] || "").trim();
    if (!rawDir) continue;
    const normWin = path.resolve(rawDir).toLowerCase().replace(/\//g, "\\").replace(/\\+$/, "");
    if (!normWin.startsWith(rootPrefixWin)) continue;
    const rel = normWin.slice(rootPrefixWin.length);
    if (!rel || rel.includes("\\")) continue;
    const pid = Number(r?.pid || 0);
    if (!Number.isInteger(pid) || pid <= 0) continue;
    const portMatch = cmd.match(/--remote-debugging-port=(\d+)/i);
    const debugPort = portMatch ? Number(portMatch[1]) || 0 : 0;
    if (!byId.has(rel)) {
      byId.set(rel, {
        profileId: rel,
        pid,
        userDataDir: path.join(rootResolved, rel),
        debugPort,
      });
    }
  }
  return [...byId.values()];
}

function listChromeProcessesPs(userDataDir) {
  return buildProfileBrowserPidsPs(userDataDir);
}

function listLockOwnerPidsPs() {
  // Deprecated: completely replaced by Win32 native CreateToolhelp32Snapshot + NtQueryInformationProcess (~2ms, 0 child process spawns).
  return "";
}

function resolveExistingProfileLockFiles(userDataDir) {
  const { expandProfileDirAliases } = require("./chrome-process-query.cjs");
  const roots = expandProfileDirAliases(userDataDir);
  const files = [];
  for (const root of roots) {
    for (const name of PROFILE_LOCK_FILES) {
      const file = path.join(root, name);
      if (!fs.existsSync(file)) continue;
      try {
        files.push(fs.realpathSync.native(file));
      } catch {
        try {
          files.push(fs.realpathSync(file));
        } catch {
          files.push(path.resolve(file));
        }
      }
    }
  }
  return [...new Set(files)];
}

let lockPsTail = Promise.resolve();
const ALL_CHROME_SNAPSHOT_TTL_MS = 15_000;
/** @type {{ rows: Array<{ pid: number, cmdLower: string }>, at: number } | null} */
let allChromeSnapshot = null;
/** @type {Promise<Array<{ pid: number, cmdLower: string }>> | null} */
let allChromeInFlight = null;

const TCP_LISTENING_TTL_MS = 800;
/** @type {{ map: Map<number, number>, at: number } | null} */
let tcpListeningSnapshot = null;
/** @type {Promise<Map<number, number>> | null} */
let tcpListeningInFlight = null;

function getOrphanTcpTableNative() {
  if (process.platform !== "win32") return null;
  if (globalThis.__STEALTH_ORPHAN_TCP_TABLE_FN__) return globalThis.__STEALTH_ORPHAN_TCP_TABLE_FN__;
  try {
    const baseApi = getOrphanNativeApi();
    const koffi = baseApi?.koffi || null;
    if (!koffi) return null;
    const iphlpapi = koffi.load("iphlpapi.dll");
    const fn = iphlpapi.func(
      "uint32_t __stdcall GetExtendedTcpTable(void* pTcpTable, _Inout_ uint32_t* pdwSize, bool bOrder, uint32_t ulAf, uint32_t TableClass, uint32_t Reserved)",
    );
    globalThis.__STEALTH_ORPHAN_TCP_TABLE_FN__ = fn;
    return fn;
  } catch {
    return null;
  }
}

async function fetchListeningTcpPortPidMap() {
  if (process.platform !== "win32") return new Map();
  if (tcpListeningSnapshot && Date.now() - tcpListeningSnapshot.at < TCP_LISTENING_TTL_MS) {
    return tcpListeningSnapshot.map;
  }
  if (tcpListeningInFlight) return tcpListeningInFlight;
  tcpListeningInFlight = (async () => {
    const map = new Map();
    let usedNative = false;
    try {
      const GetExtendedTcpTable = getOrphanTcpTableNative();
      if (GetExtendedTcpTable) {
        for (const { af, stride, portOff, pidOff } of [
          { af: 2, stride: 24, portOff: 8, pidOff: 20 },   // IPv4: AF_INET = 2
          { af: 23, stride: 56, portOff: 20, pidOff: 52 }, // IPv6: AF_INET6 = 23
        ]) {
          let size = [16384];
          let buf = Buffer.allocUnsafe(size[0]);
          let rc = GetExtendedTcpTable(buf, size, false, af, 3, 0);
          if (rc === 122) {
            buf = Buffer.allocUnsafe(size[0]);
            rc = GetExtendedTcpTable(buf, size, false, af, 3, 0);
          }
          if (rc === 0 && size[0] >= 4) {
            usedNative = true;
            const count = buf.readUInt32LE(0);
            for (let i = 0; i < count; i++) {
              const off = 4 + i * stride;
              if (off + stride > buf.length) break;
              const port = buf.readUInt16BE(off + portOff);
              const pid = buf.readUInt32LE(off + pidOff);
              if (Number.isFinite(port) && port > 0 && Number.isFinite(pid) && pid > 0) {
                map.set(port, pid);
              }
            }
          }
        }
      }
      if (!usedNative) {
        const { stdout } = await execFileAsync("netstat.exe", ["-ano", "-p", "tcp"], {
          timeout: 3500,
          windowsHide: true,
        });
        for (const line of String(stdout || "").split(/\r?\n/)) {
          if (!line.includes("LISTENING")) continue;
          const parts = line.trim().split(/\s+/);
          if (parts.length < 5) continue;
          const localAddr = parts[1] || "";
          const colon = localAddr.lastIndexOf(":");
          if (colon < 0) continue;
          const port = Number.parseInt(localAddr.slice(colon + 1), 10);
          const pid = Number.parseInt(parts[parts.length - 1], 10);
          if (Number.isFinite(port) && port > 0 && Number.isFinite(pid) && pid > 0) {
            map.set(port, pid);
          }
        }
      }
    } catch {
      // ignore
    } finally {
      tcpListeningSnapshot = { map, at: Date.now() };
      tcpListeningInFlight = null;
    }
    return map;
  })();
  return tcpListeningInFlight;
}

/**
 * Resolve the listening Chrome main-process PID from its CDP debugPort in ~10ms
 * using native netstat.exe (0 PowerShell spawns, 0 WMI/C# compilation overhead).
 */
async function resolveBrowserPidByDebugPort(debugPort) {
  const port = Number(debugPort);
  if (!Number.isFinite(port) || port <= 0 || process.platform !== "win32") return 0;
  const nativeRows = scanChromeProcessesNative();
  if (Array.isArray(nativeRows) && nativeRows.length > 0) {
    const needle = `--remote-debugging-port=${port}`;
    for (const r of nativeRows) {
      if (r.cmdLower.includes(needle) && !r.cmdLower.includes("--type=")) {
        return r.pid;
      }
    }
  }
  const map = await fetchListeningTcpPortPidMap();
  return map.get(port) || 0;
}

function readFastSidecarMeta(userDataDir) {
  if (!userDataDir) return null;
  try {
    const file = path.join(path.resolve(String(userDataDir)), "stealth-pid.json");
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

function tryUnlinkUnlockedProfileLocks(userDataDir) {
  if (!userDataDir) return;
  for (const name of PROFILE_LOCK_FILES) {
    const file = path.join(userDataDir, name);
    if (!fs.existsSync(file)) continue;
    try {
      fs.unlinkSync(file);
    } catch {
      // still locked by a live process
    }
  }
}

function enqueueLockPs(work) {
  const next = lockPsTail.then(work, work);
  lockPsTail = next.then(() => undefined, () => undefined);
  return next;
}

async function fetchAllChromeProcessesCoalesced() {
  if (allChromeSnapshot && Date.now() - allChromeSnapshot.at < ALL_CHROME_SNAPSHOT_TTL_MS) {
    return allChromeSnapshot.rows;
  }
  const nativeRows = scanChromeProcessesNative();
  if (nativeRows) {
    allChromeSnapshot = { rows: nativeRows, at: Date.now() };
    return nativeRows;
  }
  return [];
}

async function listProfileBrowserPidsByLock() {
  // Deprecated: never spawn PowerShell rstrtmgr.dll lock scans.
  return [];
}

async function listProfileBrowserPids(userDataDir) {
  if (!userDataDir || process.platform !== "win32") return [];
  const key = path.resolve(String(userDataDir));
  const cached = pidListCache.get(key);
  if (cached && Date.now() - cached.at < PID_LIST_CACHE_MS) return cached.pids;
  let cliPids = [];
  try {
    const { profileDirNeedles } = require("./chrome-process-query.cjs");
    const needlesLower = (profileDirNeedles(userDataDir).needles || [])
      .map((n) => String(n || "").replace(/''/g, "'").toLowerCase())
      .filter(Boolean);
    if (needlesLower.length > 0) {
      const allRows = await fetchAllChromeProcessesCoalesced();
      cliPids = allRows
        .filter((r) => needlesLower.some((n) => r.cmdLower.includes(n)))
        .map((r) => r.pid);
    }
  } catch {
    cliPids = [];
  }
  const pids = [...new Set(cliPids)];
  pidListCache.set(key, { pids, at: Date.now() });
  return pids;
}

function invalidateProfileBrowserPidCache(userDataDir, { clearGlobalSnapshot = false } = {}) {
  if (!userDataDir) return;
  pidListCache.delete(path.resolve(String(userDataDir)));
  if (clearGlobalSnapshot) {
    allChromeSnapshot = null;
  }
}

async function hasProfileBrowserProcess(userDataDir) {
  if (!userDataDir || process.platform !== "win32") return false;
  // Fast path 0: check sidecar.pid directly via process.kill(pid, 0) in 0.001ms (zero child process spawns!)
  const sidecar = readFastSidecarMeta(userDataDir);
  if (Number(sidecar?.pid) > 0 && isPidAliveFast(Number(sidecar.pid))) {
    return true;
  }
  // Fast path 1: check active CDP listening port via netstat.exe (0 PowerShell spawns)
  const debugPort = Number(sidecar?.debugPort || readDevToolsActivePort(userDataDir) || 0);
  if (debugPort > 0) {
    const portPid = await resolveBrowserPidByDebugPort(debugPort);
    if (portPid > 0) return true;
  }
  // Fast path 2: if no lock files remain after trying to unlink stale unlocked artifacts, no browser holds the dir
  tryUnlinkUnlockedProfileLocks(userDataDir);
  if (resolveExistingProfileLockFiles(userDataDir).length === 0) {
    return false;
  }
  const pids = await listProfileBrowserPids(userDataDir);
  return pids.length > 0;
}

function isUserDataDirPriorityLocked(userDataDir) {
  if (!userDataDir) return false;
  try {
    const dirNorm = String(userDataDir).toLowerCase();
    const fp = "E:\\Dev\\Tool\\P0002-Social-Hub\\data\\priority-agent-locks.json";
    if (!fs.existsSync(fp)) return false;
    const raw = fs.readFileSync(fp, "utf8").replace(/\0/g, "").trim();
    if (!raw) return false;
    const parsed = JSON.parse(raw) || {};
    const locks = parsed && typeof parsed.locks === "object" && parsed.locks ? parsed.locks : {};
    const now = Date.now();
    for (const val of Object.values(locks)) {
      if (!val || typeof val !== "object") continue;
      const exp = Number(val.expiresAt || 0);
      const sid = String(val.stealthId || "").trim().toLowerCase();
      if (exp > now && sid && dirNorm.includes(sid)) {
        return true;
      }
    }
  } catch {
    /* ignore */
  }
  return false;
}

/**
 * Kill Chrome/CloakBrowser processes still holding a profile user-data-dir.
 */
async function killOrphanProfileBrowser(userDataDir, options = {}) {
  invalidateProfileBrowserPidCache(userDataDir);
  if (!userDataDir || process.platform !== "win32") return { killed: 0 };
  if (!options?.forcePriority && isUserDataDirPriorityLocked(userDataDir)) {
    return { killed: 0, skipped: "priority_agent_locked" };
  }
  if (!options?.allowKillHeadedUser) {
    const liveHeadedPid = findLiveHeadedBrowserPidNative(userDataDir, { forceFresh: true });
    if (liveHeadedPid > 0) {
      return { killed: 0, skipped: "user_interactive_session", pid: liveHeadedPid };
    }
  }

  // Fast path: resolve known PID from sidecar + listening debugPort (including explicit debugPortHint)
  const sidecar = readFastSidecarMeta(userDataDir);
  if (!options?.allowKillHeadedUser && sidecar && sidecar.headless === false && Number(sidecar.pid) > 0 && isPidAliveFast(Number(sidecar.pid))) {
    return { killed: 0, skipped: "user_interactive_sidecar", pid: Number(sidecar.pid) };
  }
  const debugPort = Number(options?.debugPortHint || sidecar?.debugPort || readDevToolsActivePort(userDataDir) || 0);
  const fastPids = new Set();
  if (Number(sidecar?.pid) > 0 && isPidAliveFast(Number(sidecar.pid))) fastPids.add(Number(sidecar.pid));
  if (fastPids.size === 0 && debugPort > 0) {
    const portPid = await resolveBrowserPidByDebugPort(debugPort);
    if (portPid > 0) fastPids.add(portPid);
  }

  const termOpts = {
    allowKillHeadedUser: Boolean(options?.allowKillHeadedUser),
    allowTaskbarPwa: Boolean(options?.allowTaskbarPwa),
    source: String(options?.source || "killOrphanProfileBrowser"),
  };
  let killed = 0;
  if (fastPids.size > 0) {
    markProfileChromeCleanExit(userDataDir);
    const nativeKilled = terminateProcessTreeNative([...fastPids], termOpts);
    if (nativeKilled !== null) {
      killed += nativeKilled;
    } else if (options?.allowKillHeadedUser || sidecar?.headless === true) {
      for (const pid of fastPids) {
        try {
          await execFileAsync("taskkill", ["/PID", String(pid), "/T", "/F"], {
            timeout: 10_000,
            windowsHide: true,
          });
          killed += 1;
          appendChromeKillAudit({
            action: "killed_taskkill",
            source: termOpts.source,
            targetPid: pid,
            userDataDir,
          });
        } catch {
          // process may already be gone
        }
      }
    }
    tryUnlinkUnlockedProfileLocks(userDataDir);
    if (resolveExistingProfileLockFiles(userDataDir).length === 0) {
      tcpListeningSnapshot = null;
      return { killed };
    }
  } else {
    tryUnlinkUnlockedProfileLocks(userDataDir);
    if (resolveExistingProfileLockFiles(userDataDir).length === 0) {
      return { killed: 0 };
    }
  }

  const pids = await listProfileBrowserPids(userDataDir);
  if (!pids.length) return { killed };
  markProfileChromeCleanExit(userDataDir);

  const remainingPids = pids.filter((pid) => !fastPids.has(pid));
  const nativeKilledRem = terminateProcessTreeNative(remainingPids, termOpts);
  if (nativeKilledRem !== null) {
    killed += nativeKilledRem;
  } else if (options?.allowKillHeadedUser || sidecar?.headless === true) {
    for (const pid of remainingPids) {
      try {
        await execFileAsync("taskkill", ["/PID", String(pid), "/T", "/F"], {
          timeout: 10_000,
          windowsHide: true,
        });
        killed += 1;
        appendChromeKillAudit({
          action: "killed_taskkill",
          source: termOpts.source,
          targetPid: pid,
          userDataDir,
        });
      } catch {
        // process may already be gone
      }
    }
  }
  invalidateProfileBrowserPidCache(userDataDir, { clearGlobalSnapshot: killed > 0 });
  return { killed };
}

/** Read Chrome DevToolsActivePort from profile dir (attach-over-CDP). */
function readDevToolsActivePort(userDataDir) {
  try {
    const file = path.join(path.resolve(String(userDataDir)), "DevToolsActivePort");
    if (!fs.existsSync(file)) return 0;
    const line = fs.readFileSync(file, "utf8").trim().split(/\r?\n/)[0] || "";
    const port = Number.parseInt(line, 10);
    return Number.isFinite(port) && port > 0 ? port : 0;
  } catch {
    return 0;
  }
}

/** Bring an orphan profile browser window to foreground (no Playwright context). */
async function focusProfileBrowserWindow(userDataDir, options = {}) {
  if (!userDataDir || process.platform !== "win32") return { ok: false, reason: "unsupported" };
  const explicitTargetWorkArea = options?.targetWorkArea || null;
  let fallbackWorkArea = explicitTargetWorkArea;
  let allDisplayBounds = [];
  try {
    const { screen } = require("electron");
    if (screen && typeof screen.getAllDisplays === "function") {
      allDisplayBounds = screen
        .getAllDisplays()
        .map((d) => d?.bounds || d?.workArea)
        .filter((b) => b && Number.isFinite(b.x) && Number.isFinite(b.y) && b.width > 0 && b.height > 0);
    }
  } catch {
    /* ignore outside Electron main */
  }
  if (!fallbackWorkArea) {
    try {
      const { resolveTargetDisplayWorkArea } = require("./app-settings.cjs");
      fallbackWorkArea = resolveTargetDisplayWorkArea()?.workArea || null;
    } catch {
      fallbackWorkArea = null;
    }
  }

  const u32 = getOrphanUser32Api();
  const procApi = getOrphanNativeApi();
  if (u32 && procApi) {
    try {
      const { profileDirNeedles } = require("./chrome-process-query.cjs");
      const needlesLower = (profileDirNeedles(userDataDir).needles || [])
        .map((n) => String(n || "").replace(/''/g, "'").toLowerCase())
        .filter(Boolean);
      const mainPids = [];
      const childPids = [];
      const sidecar = readFastSidecarMeta(userDataDir);
      const sidecarPid = Number(sidecar?.pid) || 0;
      if (sidecarPid > 0 && sidecar?.headless !== true && isPidAliveFast(sidecarPid)) {
        mainPids.push(sidecarPid);
      }
      const rows = scanChromeProcessesNative({ forceFresh: true }) || [];
      for (const r of rows) {
        const cmd = String(r.cmdLower || "");
        if (!cmd || !needlesLower.some((n) => cmd.includes(n))) continue;
        if (cmd.includes("--type=")) {
          childPids.push(r.pid);
        } else {
          mainPids.push(r.pid);
        }
      }
      const candidatePids = [...new Set([...mainPids, ...childPids])];
      if (candidatePids.length === 0) {
        return { ok: false, reason: "not-running" };
      }
      const hwnd = findMainWindowForPidsNative(candidatePids);
      if (!hwnd) {
        return { ok: false, reason: "no-window" };
      }

      if (u32.IsIconic(hwnd)) {
        u32.ShowWindow(hwnd, 9); // SW_RESTORE
      }

      if (
        fallbackWorkArea &&
        Number.isFinite(fallbackWorkArea.x) &&
        Number.isFinite(fallbackWorkArea.y) &&
        fallbackWorkArea.width >= 320 &&
        fallbackWorkArea.height >= 240
      ) {
        const waX = Math.round(fallbackWorkArea.x);
        const waY = Math.round(fallbackWorkArea.y);
        const waW = Math.round(fallbackWorkArea.width);
        const waH = Math.round(fallbackWorkArea.height);
        const rc = { Left: 0, Top: 0, Right: 0, Bottom: 0 };
        if (u32.GetWindowRect(hwnd, rc)) {
          const cx = Math.trunc((rc.Left + rc.Right) / 2);
          const cy = Math.trunc((rc.Top + rc.Bottom) / 2);
          const onExplicitTarget = cx >= waX && cx < waX + waW && cy >= waY && cy < waY + waH;
          const onAnyConnectedDisplay =
            allDisplayBounds.length > 0
              ? allDisplayBounds.some(
                  (b) => cx >= b.x && cx < b.x + b.width && cy >= b.y && cy < b.y + b.height,
                )
              : cx >= -16 && cx < 7680 && cy >= -16 && cy < 4320;
          const shouldRelocate = explicitTargetWorkArea ? !onExplicitTarget : !onAnyConnectedDisplay;
          if (shouldRelocate) {
            const wasMax = Boolean(u32.IsZoomed(hwnd));
            u32.ShowWindow(hwnd, 9);
            const nw = Math.min(1440, Math.max(800, waW - 80));
            const nh = Math.min(900, Math.max(600, waH - 60));
            u32.MoveWindow(hwnd, waX + 40, waY + 30, nw, nh, true);
            if (wasMax) u32.ShowWindow(hwnd, 3); // SW_MAXIMIZE
          }
        }
      }

      u32.BringWindowToTop(hwnd);
      if (!u32.SetForegroundWindow(hwnd)) {
        const fg = u32.GetForegroundWindow();
        const pidOut = [0];
        const fgTid = fg ? u32.GetWindowThreadProcessId(fg, pidOut) : 0;
        const curTid = u32.GetCurrentThreadId();
        if (fgTid && curTid && fgTid !== curTid) {
          if (u32.AttachThreadInput(curTid, fgTid, true)) {
            try {
              u32.BringWindowToTop(hwnd);
              u32.SetForegroundWindow(hwnd);
            } finally {
              u32.AttachThreadInput(curTid, fgTid, false);
            }
          }
        }
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err instanceof Error ? err.message : String(err) };
    }
  }

  const script = buildFocusProfileWindowPs(userDataDir, fallbackWorkArea);

  try {
    const stdout = await runPowerShellCommandAsync(script);
    const result = String(stdout).trim().split(/\r?\n/).pop()?.trim();
    if (result === "OK") return { ok: true };
    if (result === "MISSING") return { ok: false, reason: "not-running" };
    return { ok: false, reason: "no-window" };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Zero-WMI native sweep (<5ms via Toolhelp32Snapshot + NtQueryInformationProcess) that reaps:
 * 1. Orphaned `chrome-headless.exe` / `chrome-headless-shell.exe` `--type=*` children whose parent PID is dead.
 * 2. Untracked root `chrome-headless.exe` trees (> minAgeMs, `--headless`) not tracked by P0003 SessionManager
 *    (strictly excluding customer `8xxx` and user protected `0001-0021`, `0059`, `0069` profiles).
 */
function reapUntrackedHeadlessBrowsersNative({
  trackedDirs = [],
  trackedIds = [],
  trackedPorts = [],
  minAgeMs = 180_000,
} = {}) {
  const api = getOrphanNativeApi();
  if (!api || process.platform !== "win32") return { scanned: 0, killed: 0, rootTrees: 0 };
  const snap = api.CreateToolhelp32Snapshot(0x00000002, 0);
  if (!snap) return { scanned: 0, killed: 0, rootTrees: 0 };

  const dirSet = new Set(trackedDirs.map((d) => String(d || "").trim().toLowerCase()).filter(Boolean));
  const idList = trackedIds.map((id) => String(id || "").trim().toLowerCase()).filter(Boolean);
  const portSet = new Set(trackedPorts.map((p) => Number(p)).filter((p) => Number.isFinite(p) && p > 0));

  const allPids = new Set();
  const headlessProcs = [];
  const pe = { dwSize: api.peSize };
  try {
    if (api.Process32FirstW(snap, pe)) {
      do {
        const pid = Number(pe.th32ProcessID);
        const ppid = Number(pe.th32ParentProcessID);
        allPids.add(pid);
        let end = 0;
        while (end < 260 && pe.szExeFile[end] !== 0) end++;
        const name = String.fromCharCode(...pe.szExeFile.subarray(0, end)).toLowerCase();
        if (name === "chrome-headless.exe" || name === "chrome-headless-shell.exe") {
          headlessProcs.push({ pid, ppid, name });
        }
      } while (api.Process32NextW(snap, pe));
    }
  } finally {
    api.CloseHandle(snap);
  }

  if (headlessProcs.length === 0) return { scanned: 0, killed: 0, rootTrees: 0 };
  const headlessPidSet = new Set(headlessProcs.map((p) => p.pid));
  const now = Date.now();
  const buf = Buffer.alloc(32768);
  const ftBuf = Buffer.alloc(32);
  const retLen = [0];
  const toKillRoots = [];

  for (const p of headlessProcs) {
    if (headlessPidSet.has(p.ppid)) continue;
    let cmd = "";
    let createdMs = 0;
    const h = api.OpenProcess(0x1000, false, p.pid);
    if (h) {
      try {
        if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
          const len = buf.readUInt16LE(0);
          const ptr = Number(buf.readBigUInt64LE(8));
          if (len > 0 && ptr > 0 && 16 + len <= buf.length) {
            cmd = buf.subarray(16, 16 + len).toString("utf16le");
          }
        }
        createdMs = getProcessCreatedEpochMs(api, h, ftBuf);
      } catch {
        /* ignore */
      } finally {
        api.CloseHandle(h);
      }
    }
    if (!allPids.has(p.ppid) && /--type=/i.test(cmd)) {
      toKillRoots.push(p.pid);
      continue;
    }
    if (!cmd || /--type=/i.test(cmd) || !/--headless\b/i.test(cmd)) continue;
    if (createdMs <= 0 || now - createdMs < minAgeMs) continue;
    if (/--stealth-profile-code=(?:8\d{3}|00(?:0[1-9]|1\d|2[01]|59|69)|0120|4220)\b/i.test(cmd)) continue;

    const mDir = cmd.match(/--user-data-dir=(?:"([^"]+)"|([^\s]+))/i);
    const dirLower = String(mDir?.[1] || mDir?.[2] || "").trim().toLowerCase();
    const mPort = cmd.match(/--remote-debugging-port=(\d+)/i);
    const portNum = Number(mPort?.[1] || 0);
    const isTracked =
      (dirLower && dirSet.has(dirLower)) ||
      (portNum > 0 && portSet.has(portNum)) ||
      (dirLower && idList.some((tid) => tid && dirLower.includes(tid)));
    if (!isTracked) {
      toKillRoots.push(p.pid);
    }
  }

  if (toKillRoots.length === 0) return { scanned: headlessProcs.length, killed: 0, rootTrees: 0 };
  const killed =
    terminateProcessTreeNative(toKillRoots, {
      allowKillHeadedUser: false,
      allowTaskbarPwa: false,
      source: "reapUntrackedHeadlessBrowsersNative",
    }) || 0;
  return { scanned: headlessProcs.length, killed, rootTrees: toKillRoots.length };
}

/**
 * Zero-WMI native RAM measurement (<5ms via Toolhelp32Snapshot + K32GetProcessMemoryInfo)
 * returning true Windows WorkingSet MB for tracked headless browser trees (or all headless
 * Chrome processes when no root PIDs are supplied). Returns `null` if unavailable.
 */
function measureHeadlessChromeWorkingSetMbNative(trackedRootPids = []) {
  const api = getOrphanNativeApi();
  if (!api || typeof api.K32GetProcessMemoryInfo !== "function" || process.platform !== "win32") {
    return null;
  }
  const snap = api.CreateToolhelp32Snapshot(0x00000002, 0);
  if (!snap) return null;

  const procs = [];
  const pe = { dwSize: api.peSize };
  try {
    if (api.Process32FirstW(snap, pe)) {
      do {
        const pid = Number(pe.th32ProcessID);
        const ppid = Number(pe.th32ParentProcessID);
        let end = 0;
        while (end < 260 && pe.szExeFile[end] !== 0) end++;
        const name = String.fromCharCode(...pe.szExeFile.subarray(0, end)).toLowerCase();
        procs.push({ pid, ppid, name });
      } while (api.Process32NextW(snap, pe));
    }
  } finally {
    api.CloseHandle(snap);
  }

  const rootSet = new Set(
    (Array.isArray(trackedRootPids) ? trackedRootPids : [])
      .map((p) => Number(p))
      .filter((p) => Number.isInteger(p) && p > 0),
  );
  const targetPids = new Set();
  if (rootSet.size > 0) {
    for (const rp of rootSet) targetPids.add(rp);
    let added = true;
    while (added) {
      added = false;
      for (const proc of procs) {
        if (!targetPids.has(proc.pid) && targetPids.has(proc.ppid)) {
          targetPids.add(proc.pid);
          added = true;
        }
      }
    }
  } else {
    for (const proc of procs) {
      if (proc.name === "chrome-headless.exe" || proc.name === "chrome-headless-shell.exe") {
        targetPids.add(proc.pid);
      }
    }
  }

  if (targetPids.size === 0) return 0;
  let totalBytes = 0;
  const memBuf = Buffer.alloc(72);
  for (const pid of targetPids) {
    const h = api.OpenProcess(0x1000, false, pid);
    if (!h) continue;
    try {
      memBuf.writeUInt32LE(72, 0);
      if (api.K32GetProcessMemoryInfo(h, memBuf, 72)) {
        // PROCESS_MEMORY_COUNTERS.WorkingSetSize is at byte offset 16 on 64-bit Windows
        totalBytes += Number(memBuf.readBigUInt64LE(16));
      }
    } catch {
      /* ignore individual exited process */
    } finally {
      api.CloseHandle(h);
    }
  }
  return Math.round(totalBytes / (1024 * 1024));
}

function resolveHeadlessSessionRootPid(session, alivePidSet = null, scanRows = null) {
  if (!session || typeof session !== "object") return 0;
  const directPid = Number(session.pid || session.browserPid || session.rootPid || 0);
  if (Number.isInteger(directPid) && directPid > 0 && (!alivePidSet || alivePidSet.has(directPid))) {
    return directPid;
  }
  const udir = String(session.userDataDir || "").trim();
  if (udir) {
    try {
      const sidecarFile = path.join(path.resolve(udir), "stealth-pid.json");
      if (fs.existsSync(sidecarFile)) {
        const parsed = JSON.parse(fs.readFileSync(sidecarFile, "utf8"));
        const sidecarPid = Number(parsed?.pid || 0);
        if (Number.isInteger(sidecarPid) && sidecarPid > 0 && (!alivePidSet || alivePidSet.has(sidecarPid))) {
          return sidecarPid;
        }
      }
    } catch {
      /* fallback to scanRows */
    }
  }
  const rows = Array.isArray(scanRows) ? scanRows : scanChromeProcessesNative() || [];
  const port = Number(session.debugPort || session.port || 0);
  const udirLower = udir.toLowerCase();
  const idLower = String(session.profileId || session.id || "").trim().toLowerCase();
  for (const r of rows) {
    const pid = Number(r?.pid || 0);
    const cmd = String(r?.cmdLower || "");
    if (!(pid > 0) || !cmd || cmd.includes("--type=")) continue;
    if (alivePidSet && !alivePidSet.has(pid)) continue;
    if (port > 0 && cmd.includes(`--remote-debugging-port=${port}`)) {
      return pid;
    }
    if (udirLower && cmd.includes(udirLower)) {
      return pid;
    }
    if (idLower && idLower.length >= 8 && cmd.includes(idLower)) {
      return pid;
    }
  }
  return 0;
}

/**
 * Measures real per-session process tree WorkingSet RAM (MB) for each running headless session
 * in a single native Toolhelp32Snapshot + K32GetProcessMemoryInfo pass (<5ms).
 * Resolves root PIDs via `session.pid`, `<userDataDir>/stealth-pid.json`, or command-line scan.
 */
function measureHeadlessChromeSessionTreesMbNative(sessions = []) {
  if (!Array.isArray(sessions) || sessions.length === 0) {
    return { totalMb: 0, bySessionKey: new Map(), resolvedSessionCount: 0 };
  }
  const api = getOrphanNativeApi();
  if (!api || typeof api.K32GetProcessMemoryInfo !== "function" || process.platform !== "win32") {
    return null;
  }
  const snap = api.CreateToolhelp32Snapshot(0x00000002, 0);
  if (!snap) return null;

  const procs = [];
  const alivePidSet = new Set();
  const childrenByPpid = new Map();
  const pe = { dwSize: api.peSize };
  try {
    if (api.Process32FirstW(snap, pe)) {
      do {
        const pid = Number(pe.th32ProcessID);
        const ppid = Number(pe.th32ParentProcessID);
        let end = 0;
        while (end < 260 && pe.szExeFile[end] !== 0) end++;
        const name = String.fromCharCode(...pe.szExeFile.subarray(0, end)).toLowerCase();
        procs.push({ pid, ppid, name });
        alivePidSet.add(pid);
        if (!childrenByPpid.has(ppid)) childrenByPpid.set(ppid, []);
        childrenByPpid.get(ppid).push(pid);
      } while (api.Process32NextW(snap, pe));
    }
  } finally {
    api.CloseHandle(snap);
  }

  let scanRows = null;
  const sessionEntries = [];
  const allTargetPids = new Set();
  let hasRealHint = false;

  for (let idx = 0; idx < sessions.length; idx += 1) {
    const s = sessions[idx];
    if (!s || typeof s !== "object") continue;
    if (s.pid || s.browserPid || s.rootPid || s.userDataDir || s.debugPort || s.port) {
      hasRealHint = true;
    }
    const key = String(s.profileId || s.id || s.name || `idx:${idx}`);
    let rootPid = resolveHeadlessSessionRootPid(s, alivePidSet, scanRows);
    if (!rootPid && (s.debugPort || s.port || s.userDataDir || s.profileId || s.id) && scanRows === null) {
      scanRows = scanChromeProcessesNative() || [];
      rootPid = resolveHeadlessSessionRootPid(s, alivePidSet, scanRows);
    }
    const treePids = new Set();
    if (rootPid > 0) {
      const queue = [rootPid];
      treePids.add(rootPid);
      allTargetPids.add(rootPid);
      while (queue.length > 0) {
        const cur = queue.shift();
        const kids = childrenByPpid.get(cur) || [];
        for (const k of kids) {
          if (!treePids.has(k)) {
            treePids.add(k);
            allTargetPids.add(k);
            queue.push(k);
          }
        }
      }
    }
    sessionEntries.push({ key, session: s, rootPid, treePids });
  }

  const resolvedSessionCount = sessionEntries.filter((e) => e.rootPid > 0).length;
  if (resolvedSessionCount === 0 && !hasRealHint) {
    // Pure mock objects in unit tests without PIDs/dirs/ports -> allow caller fallback
    return null;
  }

  const bytesByPid = new Map();
  const memBuf = Buffer.alloc(72);
  if (allTargetPids.size > 0) {
    for (const pid of allTargetPids) {
      const h = api.OpenProcess(0x1000, false, pid);
      if (!h) continue;
      try {
        memBuf.writeUInt32LE(72, 0);
        if (api.K32GetProcessMemoryInfo(h, memBuf, 72)) {
          bytesByPid.set(pid, Number(memBuf.readBigUInt64LE(16)));
        }
      } catch {
        /* ignore exited process */
      } finally {
        api.CloseHandle(h);
      }
    }
  }

  const bySessionKey = new Map();
  let totalBytes = 0;
  for (const entry of sessionEntries) {
    let sessionBytes = 0;
    for (const pid of entry.treePids) {
      sessionBytes += bytesByPid.get(pid) || 0;
    }
    const ramMb = entry.rootPid > 0 ? Math.max(1, Math.round(sessionBytes / (1024 * 1024))) : 0;
    totalBytes += sessionBytes;
    const stats = {
      rootPid: entry.rootPid || null,
      procCount: entry.treePids.size,
      ramMb,
    };
    bySessionKey.set(entry.key, stats);
  }

  return {
    totalMb: Math.round(totalBytes / (1024 * 1024)),
    bySessionKey,
    resolvedSessionCount,
  };
}

let _externalHeadlessRootsCache = { ts: 0, sig: "", items: [] };
const EXTERNAL_HEADLESS_CACHE_TTL_MS = 3000;

function extractScriptNameFromCmdLine(cmd) {
  const s = String(cmd || "").trim();
  if (!s) return "";
  const matches = [...s.matchAll(/([^\s"'\\/]+\.(?:mjs|cjs|js|ts|py|ps1))\b/gi)].map((m) => String(m[1] || ""));
  for (let i = matches.length - 1; i >= 0; i--) {
    const base = matches[i];
    const lower = base.toLowerCase();
    if (lower === "cli.js" || lower === "index.js" || lower === "pnpm.cjs" || lower === "npm-cli.js") {
      continue;
    }
    return base.replace(/\.(?:mjs|cjs|js|ts|py|ps1)$/i, "");
  }
  return matches[0] ? matches[0].replace(/\.(?:mjs|cjs|js|ts|py|ps1)$/i, "") : "";
}

function listExternalHeadlessBrowserRootsNative({
  trackedPids = [],
  trackedDirs = [],
  trackedPorts = [],
  forceFresh = false,
} = {}) {
  const api = getOrphanNativeApi();
  if (!api || process.platform !== "win32") return [];

  const pidSet = new Set(trackedPids.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0));
  const dirSet = new Set(trackedDirs.map((d) => String(d || "").trim().toLowerCase()).filter(Boolean));
  const portSet = new Set(trackedPorts.map((p) => Number(p)).filter((p) => Number.isFinite(p) && p > 0));
  const now = Date.now();
  const sig = `${[...pidSet].sort((a, b) => a - b).join(",")}|${[...portSet].sort((a, b) => a - b).join(",")}`;
  if (
    !forceFresh &&
    _externalHeadlessRootsCache.sig === sig &&
    now - _externalHeadlessRootsCache.ts < EXTERNAL_HEADLESS_CACHE_TTL_MS
  ) {
    return _externalHeadlessRootsCache.items;
  }

  const snap = api.CreateToolhelp32Snapshot(0x00000002, 0);
  if (!snap) return [];

  const parentByPid = new Map();
  const exeByPid = new Map();
  const headlessProcs = [];
  const pe = { dwSize: api.peSize };
  try {
    if (api.Process32FirstW(snap, pe)) {
      do {
        const pid = Number(pe.th32ProcessID);
        const ppid = Number(pe.th32ParentProcessID);
        parentByPid.set(pid, ppid);
        let end = 0;
        while (end < 260 && pe.szExeFile[end] !== 0) end++;
        const name = String.fromCharCode(...pe.szExeFile.subarray(0, end)).toLowerCase();
        exeByPid.set(pid, name);
        if (name === "chrome-headless-shell.exe" || name === "chrome-headless.exe") {
          headlessProcs.push({ pid, ppid, name });
        }
      } while (api.Process32NextW(snap, pe));
    }
  } finally {
    api.CloseHandle(snap);
  }

  if (headlessProcs.length === 0) {
    _externalHeadlessRootsCache = { ts: now, sig, items: [] };
    return [];
  }

  const headlessPidSet = new Set(headlessProcs.map((p) => p.pid));
  const buf = Buffer.alloc(32768);
  const ftBuf = Buffer.alloc(32);
  const retLen = [0];
  const ancCmdCache = new Map();
  const readCmd = (targetPid) => {
    if (ancCmdCache.has(targetPid)) return ancCmdCache.get(targetPid);
    let cmd = "";
    const h = api.OpenProcess(0x1000, false, targetPid);
    if (h) {
      try {
        if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
          const len = buf.readUInt16LE(0);
          const ptr = Number(buf.readBigUInt64LE(8));
          if (len > 0 && ptr > 0 && 16 + len <= buf.length) {
            cmd = buf.subarray(16, 16 + len).toString("utf16le");
          }
        }
      } catch {
        /* ignore */
      } finally {
        api.CloseHandle(h);
      }
    }
    ancCmdCache.set(targetPid, cmd);
    return cmd;
  };

  const results = [];
  for (const p of headlessProcs) {
    if (headlessPidSet.has(p.ppid)) continue;

    let trackedByAncestor = false;
    let cur = p.pid;
    for (let hop = 0; hop < 8 && cur > 0; hop++) {
      if (pidSet.has(cur)) {
        trackedByAncestor = true;
        break;
      }
      const next = parentByPid.get(cur) || 0;
      if (!next || next === cur) break;
      cur = next;
    }
    if (trackedByAncestor) continue;

    let cmd = "";
    let createdMs = 0;
    const h = api.OpenProcess(0x1000, false, p.pid);
    if (h) {
      try {
        if (api.NtQueryInformationProcess(h, 60, buf, buf.length, retLen) === 0) {
          const len = buf.readUInt16LE(0);
          const ptr = Number(buf.readBigUInt64LE(8));
          if (len > 0 && ptr > 0 && 16 + len <= buf.length) {
            cmd = buf.subarray(16, 16 + len).toString("utf16le");
          }
        }
        createdMs = getProcessCreatedEpochMs(api, h, ftBuf);
      } catch {
        /* ignore */
      } finally {
        api.CloseHandle(h);
      }
    }
    if (cmd && /--type=/i.test(cmd)) continue;
    // Wait until process has real metadata or valid chrome-headless-shell/exe root
    if (p.name === "chrome-headless.exe" && !/--headless\b/i.test(cmd)) continue;
    if (/--stealth-(?:profile-id|user-data-tag)=/i.test(cmd)) continue;

    const mDir = cmd.match(/--user-data-dir=(?:"([^"]+)"|([^\s]+))/i);
    const userDataDir = String(mDir?.[1] || mDir?.[2] || "").trim();
    const dirLower = userDataDir.toLowerCase();
    const mPort = cmd.match(/--remote-debugging-port=(\d+)/i);
    const debugPort = Number(mPort?.[1] || 0);
    if ((dirLower && dirSet.has(dirLower)) || (debugPort > 0 && portSet.has(debugPort))) {
      continue;
    }

    let scriptName = "";
    let anc = p.ppid;
    for (let hop = 0; hop < 4 && anc > 0; hop++) {
      const ancExe = exeByPid.get(anc) || "";
      if (
        ancExe === "node.exe" ||
        ancExe === "pwsh.exe" ||
        ancExe === "powershell.exe" ||
        ancExe === "python.exe" ||
        ancExe === "cmd.exe"
      ) {
        const ancCmd = readCmd(anc);
        scriptName = extractScriptNameFromCmdLine(ancCmd);
        if (scriptName) break;
      }
      const nextAnc = parentByPid.get(anc) || 0;
      if (!nextAnc || nextAnc === anc) break;
      anc = nextAnc;
    }
    if (scriptName === "stealth-agent-worker-daemon") continue;

    const callerLabel = scriptName
      ? `External Fleet (${scriptName})`
      : p.ppid > 0
        ? `External Fleet (PID ${p.ppid})`
        : `External Fleet (${p.name.replace(/\.exe$/i, "")})`;

    results.push({
      pid: p.pid,
      ppid: p.ppid,
      exe: p.name,
      launchedAt: createdMs > 0 ? createdMs : now,
      debugPort: debugPort > 0 ? debugPort : null,
      userDataDir: userDataDir || null,
      scriptName: scriptName || null,
      callerLabel,
    });
  }

  _externalHeadlessRootsCache = { ts: now, sig, items: results };
  return results;
}

module.exports = {
  CHROME_NAMES,
  PROFILE_LOCK_FILES,
  listChromeProcessesPs,
  listProfileBrowserPids,
  listProfileBrowserPidsByLock,
  hasProfileBrowserProcess,
  killOrphanProfileBrowser,
  readDevToolsActivePort,
  resolveBrowserPidByDebugPort,
  focusProfileBrowserWindow,
  resolveExistingProfileLockFiles,
  terminateProcessTreeNative,
  isProtectedUserChromeCmd,
  appendChromeKillAudit,
  getProcessExitCodeNative,
  scanChromeProcessesNative,
  getNativeScanTelemetry,
  filterOrphanAdbScrcpyPids,
  reapOrphanAdbScrcpyProcessesNative,
  reapDuplicateTaskbarPwaProcessesNative,
  reapUntrackedHeadlessBrowsersNative,
  measureHeadlessChromeWorkingSetMbNative,
  measureHeadlessChromeSessionTreesMbNative,
  resolveHeadlessSessionRootPid,
  findLiveHeadedBrowserPidNative,
  isTaskbarPwaShortcutCmd,
  listLiveHeadedProfileDirsNative,
  listLiveTaskbarPwaProfileIdsNative,
  getOrphanUser32Api,
  findMainWindowForPidsNative,
  hasMainWindowForPidNative,
  listExternalHeadlessBrowserRootsNative,
};
