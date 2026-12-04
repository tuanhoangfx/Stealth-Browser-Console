#!/usr/bin/env node
/** Launch packaged Stealth — never kills dev (:5175) or a running exe unless --replace. */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  PACKAGED_EXE_NAME,
  packagedStealthSpawnEnv,
  readExeProductVersion,
  resolvePackagedStealthExe,
} from "./lib/resolve-packaged-exe.mjs";
import { winSpawnOpts } from "./lib/win-spawn.mjs";

import {
  isDesktopInstallLocked,
  launchDesktopExeVerified,
  openDesktopExeWithPolicy,
  parseDesktopOpenFlags,
  probeDesktopHealth,
} from "../../scripts/lib/desktop-exe-products.mjs";
import {
  HUNG_STEALTH_MIN_AGE_MS,
  cleanupHungStealthProcessesAndLock,
  inspectRunningStealthMainProcesses,
} from "../../scripts/ensure-stealth-p0003-keepalive.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const devRoot = path.resolve(root, "..", "..");
if (isDesktopInstallLocked(devRoot, "P0003")) {
  console.log("desktop:open: skipped — P0003 installer in progress");
  process.exit(0);
}
const require = createRequire(path.join(root, "package.json"));
const { spawnInteractiveDesktopProcess } = require(path.join(root, "..", "scripts", "lib", "win-shell-env.cjs"));
const processName = "Stealth Browser Console";
const flags = parseDesktopOpenFlags(process.argv, process.env);

function killPackagedOnly() {
  if (process.platform !== "win32") return;
  spawnSync("taskkill", ["/F", "/IM", PACKAGED_EXE_NAME], winSpawnOpts({ stdio: "ignore" }));
  // Also release port 6003 if an unpackaged electron.exe is squatting on the Prod userData lock (never touch chrome.exe).
  spawnSync(
    "powershell",
    [
      "-NoProfile",
      "-NonInteractive",
      "-WindowStyle",
      "Hidden",
      "-ExecutionPolicy",
      "Bypass",
      "-Command",
      "$l = Get-NetTCPConnection -LocalPort 6003 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if ($l) { $mp = $l.OwningProcess; Get-CimInstance Win32_Process -Filter \"ParentProcessId=$mp AND Name='electron.exe'\" | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Stop-Process -Id $mp -Force -ErrorAction SilentlyContinue }; Get-CimInstance Win32_Process -Filter \"Name='electron.exe'\" | Where-Object { $_.CommandLine -like '*Roaming\\stealth-browser-console\"*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; Start-Sleep -Milliseconds 1500",
    ],
    winSpawnOpts({ stdio: "ignore" }),
  );
}

const exePath = resolvePackagedStealthExe(root, { target: flags.target });
if (!exePath) {
  console.error(
    `Desktop exe not found. Run: pnpm desktop:dist\n` +
      `Or install NSIS Setup to %LOCALAPPDATA%\\Programs\\stealth-browser-console`,
  );
  process.exit(1);
}

const version = readExeProductVersion(exePath) || "unknown";

function isAnyPackagedExeBinaryRunning() {
  if (process.platform !== "win32") return false;
  try {
    // Do NOT pass `/FI "IMAGENAME eq Stealth Browser Console.exe"` — Windows tasklist truncates
    // the filter at 25 characters and falsely reports "No tasks are running"!
    const r = spawnSync("tasklist", ["/FO", "CSV", "/NH"], {
      encoding: "utf8",
      windowsHide: true,
      timeout: 2500,
    });
    return Boolean(r.stdout && r.stdout.toLowerCase().includes(`"${PACKAGED_EXE_NAME.toLowerCase()}"`));
  } catch {
    return false;
  }
}

async function probeHealthyProdState() {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const res = await fetch("http://127.0.0.1:6003/api/health", {
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const body = await res.json().catch(() => null);
        if (body?.ok) {
          const cursorX = Number(body?.cursorPt?.x ?? 0);
          return { healthy: true, trappedInS4u: cursorX < -100000 };
        }
      }
    } catch {
      /* retry once before declaring unhealthy */
    }
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 1200));
    }
  }
  return { healthy: false, trappedInS4u: false };
}

const isBackground = Boolean(
  flags.background ||
    process.argv.includes("--background") ||
    process.argv.includes("--hidden") ||
    process.env.STEALTH_DEV_NO_FOCUS === "1",
);
const { healthy: prodHealthyInitial, trappedInS4u: rawTrappedInS4u } = await probeHealthyProdState();
const trappedInS4u = isBackground ? false : rawTrappedInS4u;
const allowEmergencyKillProd = process.env.STEALTH_EMERGENCY_HARD_KILL_PROD === "1" || trappedInS4u;
let runningMainProcs = !prodHealthyInitial ? inspectRunningStealthMainProcesses() : [];

if (!prodHealthyInitial && runningMainProcs.length > 0) {
  const hungCleanup = cleanupHungStealthProcessesAndLock({
    runningProcs: runningMainProcs,
    minAgeMs: HUNG_STEALTH_MIN_AGE_MS,
  });
  if (hungCleanup.zombiePids.length > 0 && hungCleanup.killedPids.length === 0) {
    console.error(
      `desktop:open: P0003 (${processName}) blocked by unkillable kernel zombie PID(s) ${hungCleanup.zombiePids.join(",")} — Windows reboot required.`,
    );
    process.exit(1);
  }
  if (hungCleanup.killedPids.length > 0) {
    console.log(
      `desktop:open: cleaned hung unresponsive P0003 PID(s) ${hungCleanup.killedPids.join(",")} — relaunching...`,
    );
    await new Promise((r) => setTimeout(r, 600));
    runningMainProcs = inspectRunningStealthMainProcesses();
  }
}

if (trappedInS4u) {
  console.log("desktop:open: detected P0003 trapped in non-interactive S4U session (cursorPt invalid) — restarting on interactive desktop...");
  killPackagedOnly();
} else if (flags.replace && (prodHealthyInitial || runningMainProcs.length > 0) && allowEmergencyKillProd) {
  killPackagedOnly();
} else if (prodHealthyInitial && !flags.replace && isBackground) {
  console.log(`desktop:open: P0003 (${processName}) already healthy on :6003 (background no-op)`);
  process.exit(0);
} else if (prodHealthyInitial || runningMainProcs.length > 0) {
  const res = await openDesktopExeWithPolicy({
    devRoot,
    code: "P0003",
    exePath,
    args: isBackground ? ["--background", "--hidden"] : [],
    cwd: path.dirname(exePath),
    env: isBackground ? { ...packagedStealthSpawnEnv(), STEALTH_DEV_NO_FOCUS: "1" } : packagedStealthSpawnEnv(),
    replaceRunning: flags.replace,
    noHotPatch: flags.noHotPatch || isBackground || !flags.replace,
    skipBuild: flags.skipBuild,
    releaseProd: flags.releaseProd,
    showWindow: !isBackground,
    target: flags.target,
    spawnInteractiveDesktopProcess,
  });
  console.log(
    `desktop:open: P0003 (${processName}) via ${res.method} (ok=${res.ok}, hotPatched=${Boolean(res.hotPatched)})`,
  );
  process.exit(res.ok ? 0 : 1);
}

// CRITICAL: Only promote staged/pending app.asar when ALL Stealth Browser Console.exe binaries (including :6004 worker)
// are completely stopped AND `--no-hot-patch` was NOT requested! Overwriting app.asar while running corrupts mmap offsets.
if (!isAnyPackagedExeBinaryRunning() && !flags.noHotPatch && !isBackground) {
  try {
    const asar = require("@electron/asar");
    const parseVer = (asarFile) => {
      try {
        const pkg = JSON.parse(asar.extractFile(asarFile, "package.json").toString("utf8"));
        return String(pkg.version || "0.0.0");
      } catch {
        return "0.0.0";
      }
    };
    const cmpVer = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
    const resDir = path.join(path.dirname(exePath), "resources");
    const targetAsar = path.join(resDir, "app.asar");
    const currentVer = fs.existsSync(targetAsar) ? parseVer(targetAsar) : "0.0.0";

    for (const candidateName of ["app.asar.staged", "app.asar.pending"]) {
      const candidatePath = path.join(resDir, candidateName);
      if (!fs.existsSync(candidatePath)) continue;
      const candVer = parseVer(candidatePath);
      if (cmpVer(candVer, currentVer) >= 0) {
        fs.copyFileSync(candidatePath, targetAsar);
        fs.unlinkSync(candidatePath);
        console.log(`desktop:open: promoted ${candidateName} (v${candVer}) -> resources/app.asar`);
      } else {
        fs.unlinkSync(candidatePath);
        console.log(`desktop:open: removed stale ${candidateName} (v${candVer} < current v${currentVer})`);
      }
    }
  } catch {
    /* ignore */
  }
}

const baseEnv = packagedStealthSpawnEnv();
const env = isBackground ? { ...baseEnv, STEALTH_DEV_NO_FOCUS: "1" } : baseEnv;
const launchArgs = isBackground ? ["--background", "--hidden"] : [];
const launchRes = await launchDesktopExeVerified({
  exePath,
  args: launchArgs,
  cwd: path.dirname(exePath),
  env,
  healthUrl: "http://127.0.0.1:6003/api/health",
  replaceRunning: false,
  spawnInteractiveDesktopProcess,
});

console.log(`Launched ${processName} v${version} (${launchRes.method}, ok=${launchRes.ok}):\n  ${exePath}`);
