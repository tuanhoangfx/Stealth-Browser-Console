#!/usr/bin/env node
/**
 * Icon sync + production build + electron-builder (Windows NSIS x64 by default).
 * Stages in %TEMP% first — avoids Windows EPERM when renaming win-unpacked inside the repo.
 *
 * Flags:
 *   --publish never|always
 *   --target dir
 *   --with-portable   also build portable exe (slower; ~doubles pack+sign+upload)
 *   --skip-build      reuse dist/ when index.html exists (release-desktop Fast owns Vite)
 *   --installer-only  or DESKTOP_RELEASE_INSTALLER_ONLY=1 — promote Setup+yml only; keep warm win-unpacked
 *
 * Fast (DESKTOP_RELEASE_FAST=1): skip Authenticode unless DESKTOP_RELEASE_SIGN=1;
 * prefer --prepackaged NSIS after refreshing app.asar dist/ from Vite out.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveNodeExe, winSpawnOpts } from "./lib/win-spawn.mjs";

const require = createRequire(import.meta.url);
const {
  electronLibHashesDiffer,
  copyDistWithIntegrityRetry,
  assertAsarTreeHasDist,
  parseAsarHeader,
  readAsarEntryBytes,
} = require("../../scripts/lib/electron-asar-sync-guard.cjs");

const rawRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = typeof fs.realpathSync?.native === "function" ? fs.realpathSync.native(rawRoot) : fs.realpathSync(rawRoot);
const syncSharedPath = path.resolve(root, "..", "scripts", "lib", "sync-electron-shared-libs.cjs");
if (fs.existsSync(syncSharedPath)) {
  require(syncSharedPath).syncElectronSharedLibs({ code: "P0003", log: true });
}
const node = resolveNodeExe();
const productOutput = path.join(root, "dist-desktop");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const version = process.env.STEALTH_RELEASE_VERSION?.trim() || pkg.version;

const publish =
  process.argv.includes("--publish") && process.argv[process.argv.indexOf("--publish") + 1]
    ? process.argv[process.argv.indexOf("--publish") + 1]
    : "never";
const targetDir = process.argv.includes("--target") && process.argv[process.argv.indexOf("--target") + 1] === "dir";
const withPortable = process.argv.includes("--with-portable");
const skipBuild = process.argv.includes("--skip-build");
const installerOnly =
  process.argv.includes("--installer-only") || process.env.DESKTOP_RELEASE_INSTALLER_ONLY === "1";
const syncInstalled =
  process.argv.includes("--sync-installed") || process.env.DESKTOP_RELEASE_SYNC_INSTALLED === "1";
const fastMode = installerOnly || process.env.DESKTOP_RELEASE_FAST === "1";

function runNodeScript(rel, extraArgs = []) {
  const result = spawnSync(node, [path.join(root, rel), ...extraArgs], winSpawnOpts({ cwd: root, stdio: "inherit" }));
  if ((result.status ?? 1) !== 0) process.exit(result.status ?? 1);
}

function findElectronBuilder() {
  let dir = root;
  for (let i = 0; i < 12; i++) {
    const candidate = path.join(dir, "node_modules", "electron-builder", "cli.js");
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error("electron-builder not found — run pnpm install");
}

/** electron-builder's node-module-collector shells `pnpm` from PATH — Node's corepack shim is often broken. */
function resolvePnpmCjs() {
  const toolWinShell = path.join(root, "..", "scripts", "lib", "win-shell-env.cjs");
  if (fs.existsSync(toolWinShell)) {
    try {
      const pnpmCjs = require(toolWinShell).findPnpmCjs(root);
      if (pnpmCjs && fs.existsSync(pnpmCjs)) return pnpmCjs;
    } catch {
      /* ignore */
    }
  }
  const fallback = path.join(root, "..", "scripts", ".tools", "pnpm", "9.15.9", "package", "bin", "pnpm.cjs");
  return fs.existsSync(fallback) ? fallback : "";
}

function ensureWorkingPnpmOnPath(env) {
  if (process.platform !== "win32") return env;
  const pnpmCjs = resolvePnpmCjs();
  if (!pnpmCjs) {
    console.warn("run-electron-package: no working pnpm.cjs — electron-builder may fail on broken corepack shim");
    return env;
  }
  const shimDir = path.join(os.tmpdir(), "p0003-pnpm-path-shim");
  fs.mkdirSync(shimDir, { recursive: true });
  fs.writeFileSync(path.join(shimDir, "pnpm.cmd"), `@echo off\r\n"${node}" "${pnpmCjs}" %*\r\n`, "utf8");
  console.log(`run-electron-package: PATH pnpm shim → ${pnpmCjs}`);
  return { ...env, PATH: `${shimDir};${env.PATH || process.env.PATH || ""}` };
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else copyFileWithRetry(from, to);
  }
}

function sleepMs(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    /* spin */
  }
}

function copyFileWithRetry(from, to, attempts = 5) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  for (let i = 0; i < attempts; i++) {
    try {
      fs.copyFileSync(from, to);
      return;
    } catch (e) {
      const code = e && typeof e === "object" ? e.code : "";
      if ((code === "EBUSY" || code === "EPERM") && i < attempts - 1) {
        sleepMs(400);
        continue;
      }
      throw e;
    }
  }
}

function rmDir(dir) {
  if (!fs.existsSync(dir)) return;
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch (e) {
    const code = e && typeof e === "object" ? e.code : "";
    if (code === "EPERM" || code === "EBUSY") {
      console.warn(`run-electron-package: skip rm ${dir} (${code})`);
      return;
    }
    throw e;
  }
}

function copyDirBestEffort(src, dest) {
  rmDir(dest);
  copyDir(src, dest);
}

function pruneStaleDesktopArtifacts(outputDir, ver) {
  if (!fs.existsSync(outputDir)) return;
  for (const name of fs.readdirSync(outputDir)) {
    const full = path.join(outputDir, name);
    if (!fs.statSync(full).isFile()) continue;
    if (name === "latest.yml") continue;
    const staleSetup =
      /^Stealth-Browser-Console-Setup-/.test(name) && !name.includes(`-${ver}.`);
    const stalePortable =
      /^Stealth-Browser-Console-Portable-/.test(name) && !name.includes(`-${ver}.`);
    if (staleSetup || stalePortable) {
      fs.unlinkSync(full);
      console.log(`run-electron-package: removed stale artifact ${name}`);
    }
  }
}

function promoteStagingToProductOutput(stagingOutput, ver) {
  fs.mkdirSync(productOutput, { recursive: true });
  const pendingUnpacked = path.join(productOutput, "win-unpacked-pending");
  const targetUnpacked = path.join(productOutput, "win-unpacked");
  const marker = path.join(productOutput, "PENDING_UNPACKED.json");

  const setupExe = `Stealth-Browser-Console-Setup-${ver}.exe`;
  const setupBlockmap = `${setupExe}.blockmap`;

  for (const name of [setupExe, setupBlockmap, "latest.yml"]) {
    const src = path.join(stagingOutput, name);
    if (fs.existsSync(src) && fs.statSync(src).isFile()) {
      copyFileWithRetry(src, path.join(productOutput, name));
    }
  }

  pruneStaleDesktopArtifacts(productOutput, ver);

  const stagedUnpacked = path.join(stagingOutput, "win-unpacked");
  if (!fs.existsSync(stagedUnpacked)) return;

  if (installerOnly) {
    console.log("run-electron-package: installer-only — skip full win-unpacked promote (Fast path)");
    const seedExe = path.join(targetUnpacked, "Stealth Browser Console.exe");
    if (!fs.existsSync(seedExe)) {
      try {
        copyDir(stagedUnpacked, targetUnpacked);
        console.log("run-electron-package: seeded win-unpacked for next Fast prepackaged");
      } catch (e) {
        console.warn(`run-electron-package: seed win-unpacked skipped (${e && e.message})`);
      }
    } else {
      // Keep warm tree's shell icon current — otherwise next --prepackaged re-ships Electron atom.
      try {
        const srcIco = path.join(stagedUnpacked, "resources", "app.ico");
        const dstIco = path.join(targetUnpacked, "resources", "app.ico");
        if (fs.existsSync(srcIco)) {
          fs.mkdirSync(path.dirname(dstIco), { recursive: true });
          fs.copyFileSync(srcIco, dstIco);
        }
        const srcExe = path.join(stagedUnpacked, "Stealth Browser Console.exe");
        if (fs.existsSync(srcExe)) {
          fs.copyFileSync(srcExe, seedExe);
          console.log("run-electron-package: refreshed warm exe + resources/app.ico (shell icon)");
        }
        const srcAsar = path.join(stagedUnpacked, "resources", "app.asar");
        const dstAsar = path.join(targetUnpacked, "resources", "app.asar");
        if (fs.existsSync(srcAsar)) {
          copyFileWithRetry(srcAsar, dstAsar);
          console.log("run-electron-package: refreshed warm app.asar");
        }
        const srcUpdateYml = path.join(stagedUnpacked, "resources", "app-update.yml");
        const dstUpdateYml = path.join(targetUnpacked, "resources", "app-update.yml");
        if (fs.existsSync(srcUpdateYml)) {
          copyFileWithRetry(srcUpdateYml, dstUpdateYml);
          console.log("run-electron-package: refreshed warm resources/app-update.yml");
        }
        const srcUnpacked = path.join(stagedUnpacked, "resources", "app.asar.unpacked");
        const dstUnpacked = path.join(targetUnpacked, "resources", "app.asar.unpacked");
        if (fs.existsSync(srcUnpacked)) {
          rmDir(dstUnpacked);
          copyDir(srcUnpacked, dstUnpacked);
          console.log("run-electron-package: refreshed warm app.asar.unpacked");
        }
      } catch (e) {
        console.warn(
          `run-electron-package: warm shell-icon refresh skipped (${e && e.message}) — close packaged Stealth if EPERM`,
        );
      }
    }
    return;
  }

  try {
    copyDirBestEffort(stagedUnpacked, targetUnpacked);
    rmDir(pendingUnpacked);
    if (fs.existsSync(marker)) fs.unlinkSync(marker);
  } catch (e) {
    const code = e && typeof e === "object" ? e.code : "";
    if (code !== "EBUSY" && code !== "EPERM") throw e;
    console.warn(
      "run-electron-package: win-unpacked is locked (packaged exe may be running). " +
        "Staged copy → dist-desktop/win-unpacked-pending (dev + running exe untouched).",
    );
    rmDir(pendingUnpacked);
    copyDir(stagedUnpacked, pendingUnpacked);
    fs.writeFileSync(
      marker,
      JSON.stringify(
        {
          version: ver,
          stagedAt: new Date().toISOString(),
          hint: "Close packaged Stealth only if you need win-unpacked replaced, then: pnpm desktop:swap-unpacked",
        },
        null,
        2,
      ),
    );
  }
}

function assertUiVersionBaked() {
  const distAssets = path.join(root, "dist", "assets");
  if (!fs.existsSync(path.join(root, "dist", "index.html")) || !fs.existsSync(distAssets)) {
    console.error("run-electron-package: FAIL — dist/ missing. Run Vite build first.");
    process.exit(1);
  }
  let hit = false;
  for (const name of fs.readdirSync(distAssets)) {
    if (!name.endsWith(".js")) continue;
    const text = fs.readFileSync(path.join(distAssets, name), "utf8");
    if (text.includes(version)) {
      hit = true;
      break;
    }
  }
  if (!hit) {
    console.error(
      `run-electron-package: FAIL — Vite dist does not contain package version ${version}. Re-run build after bumping version.`,
    );
    process.exit(1);
  }
  console.log(`run-electron-package: UI dist contains version ${version}`);
}

function maxTreeMtimeMs(dir) {
  let max = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) max = Math.max(max, maxTreeMtimeMs(full));
    else max = Math.max(max, fs.statSync(full).mtimeMs);
  }
  return max;
}

function electronSharedDirtySince(asarPath, asarApi = null) {
  const asarMtime = fs.statSync(asarPath).mtimeMs;
  for (const rel of ["electron", "shared"]) {
    const src = path.join(root, rel);
    if (!fs.existsSync(src)) continue;
    if (maxTreeMtimeMs(src) > asarMtime) return true;
  }
  return electronLibHashesDiffer(asarPath, root, asarApi);
}

function seedIconsIntoTree(treeRoot) {
  const iconsSrc = path.join(root, "build", "icons");
  if (!fs.existsSync(path.join(iconsSrc, "app.ico"))) {
    console.warn("run-electron-package: build/icons/app.ico missing — title-bar icon will be blank");
    return false;
  }
  const iconsDest = path.join(treeRoot, "build", "icons");
  fs.mkdirSync(path.dirname(iconsDest), { recursive: true });
  rmDir(iconsDest);
  copyDir(iconsSrc, iconsDest);
  console.log("run-electron-package: seeded build/icons into app.asar");
  return true;
}

function writeAppIcoFallback(unpackedDir) {
  const appIcoSrc = path.join(root, "build", "icons", "app.ico");
  if (!fs.existsSync(appIcoSrc)) return;
  const appIcoDest = path.join(unpackedDir, "resources", "app.ico");
  fs.mkdirSync(path.dirname(appIcoDest), { recursive: true });
  fs.copyFileSync(appIcoSrc, appIcoDest);
  console.log("run-electron-package: wrote resources/app.ico (BrowserWindow fallback)");
}

/** asarUnpack keeps electron/lib/*.ps1 beside app.asar. Fast prepackaged does not
 *  re-extract them, so a warm tree would ship the previous badge worker. */
function syncUnpackedTaskbarPs1(unpackedDir) {
  const srcDir = path.join(root, "electron", "lib");
  const destDir = path.join(unpackedDir, "resources", "app.asar.unpacked", "electron", "lib");
  if (!fs.existsSync(srcDir) || !fs.existsSync(destDir)) return 0;
  let n = 0;
  for (const name of fs.readdirSync(srcDir)) {
    if (!name.endsWith(".ps1")) continue;
    fs.copyFileSync(path.join(srcDir, name), path.join(destDir, name));
    n += 1;
  }
  if (n) console.log(`run-electron-package: synced ${n} electron/lib ps1 into asar.unpacked`);
  return n;
}

function syncUnpackedBundledExtensions(unpackedDir) {
  const srcAsar = path.join(root, "build", "bundled-extensions.asar");
  const srcDir = path.join(root, "build", "bundled-extensions");
  const destAsar = path.join(unpackedDir, "resources", "bundled-extensions.asar");
  const destLooseDir = path.join(unpackedDir, "resources", "bundled-extensions");
  try {
    if (fs.existsSync(srcAsar)) {
      fs.mkdirSync(path.dirname(destAsar), { recursive: true });
      fs.copyFileSync(srcAsar, destAsar);
      if (fs.existsSync(destLooseDir)) rmDir(destLooseDir);
      console.log("run-electron-package: synced build/bundled-extensions.asar into resources/bundled-extensions.asar");
      return true;
    }
    if (!fs.existsSync(srcDir)) return false;
    rmDir(destLooseDir);
    copyDir(srcDir, destLooseDir);
    console.log("run-electron-package: synced build/bundled-extensions into resources/bundled-extensions");
    return true;
  } catch (e) {
    console.warn(`run-electron-package: sync bundled-extensions skipped (${e && e.message})`);
    return false;
  }
}

function createAsarFromTree(treeRoot, asarPath, { requireDist = true, expectedVersion = "" } = {}) {
  if (requireDist) {
    assertAsarTreeHasDist({ treeRoot, expectedVersion, label: "run-electron-package" });
  }
  const tmpAsar = path.join(os.tmpdir(), `p0003-app-${Date.now()}.asar`);
  const create = spawnSync(
    node,
    [
      "-e",
      `require("@electron/asar").createPackage(${JSON.stringify(treeRoot)}, ${JSON.stringify(tmpAsar)}).then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });`,
    ],
    winSpawnOpts({ cwd: root, stdio: "inherit" }),
  );
  if ((create.status ?? 1) !== 0) {
    throw new Error(`run-electron-package: createPackage failed (${tmpAsar})`);
  }
  if (!fs.existsSync(tmpAsar) || fs.statSync(tmpAsar).size < 1024) {
    throw new Error(`run-electron-package: createPackage produced empty asar (${tmpAsar})`);
  }
  fs.mkdirSync(path.dirname(asarPath), { recursive: true });
  try {
    if (fs.existsSync(asarPath)) fs.unlinkSync(asarPath);
  } catch (e) {
    console.warn(`run-electron-package: could not unlink old asar (${e && e.message}) — overwrite`);
  }
  fs.copyFileSync(tmpAsar, asarPath);
  try {
    fs.unlinkSync(tmpAsar);
  } catch {
    /* ignore */
  }
  console.log(
    `run-electron-package: rebuilt app.asar (dist UI, ${(fs.statSync(asarPath).size / (1024 * 1024)).toFixed(1)} MB)`,
  );
}

function patchAsarShellIconsOnly(asarPath, unpackedDir, asarApi) {
  const iconsSrc = path.join(root, "build", "icons", "app.ico");
  if (!fs.existsSync(iconsSrc)) return false;
  const tmp = path.join(os.tmpdir(), `p0003-asar-icons-${Date.now()}`);
  try {
    asarApi.extractAll(asarPath, tmp);
  } catch (e) {
    console.warn(`run-electron-package: icon-only patch skipped (extractAll: ${e && e.message})`);
    rmDir(tmp);
    return false;
  }
  try {
    seedIconsIntoTree(tmp);
    createAsarFromTree(tmp, asarPath, { requireDist: true });
    writeAppIcoFallback(unpackedDir);
    return true;
  } finally {
    rmDir(tmp);
  }
}

function refreshUnpackedAppAsar(unpackedDir) {
  const asarPath = path.join(unpackedDir, "resources", "app.asar");
  if (!fs.existsSync(asarPath)) {
    throw new Error(`run-electron-package: missing ${asarPath} for Fast prepackaged refresh`);
  }

  // Sync check via nested node (extractFile is sync in @electron/asar).
  let asarApi = null;
  try {
    asarApi = require("@electron/asar");
  } catch {
    throw new Error("run-electron-package: @electron/asar required for Fast prepackaged UI refresh");
  }

  const hasValidAsarIcon = () => {
    try {
      const parsed = parseAsarHeader(asarPath);
      const res = readAsarEntryBytes(asarPath, parsed, "build/icons/app.ico", `${asarPath}.unpacked`);
      return Boolean(res.found && res.buffer && res.buffer.length >= 1024);
    } catch {
      return false;
    }
  };

  try {
    const raw = asarApi.extractFile(asarPath, "package.json");
    const asarPkg = JSON.parse(Buffer.isBuffer(raw) ? raw.toString("utf8") : String(raw));
    const distIndex = path.join(root, "dist", "index.html");
    let hasShellIcon = hasValidAsarIcon();
    const distNewer = !fs.existsSync(distIndex) || fs.statSync(distIndex).mtimeMs > fs.statSync(asarPath).mtimeMs;
    const needsFullRefresh =
      asarPkg.version !== version ||
      distNewer ||
      electronSharedDirtySince(asarPath, asarApi);

    if (!hasShellIcon && !needsFullRefresh) {
      console.log("run-electron-package: app.asar missing build/icons/app.ico — patching icons only");
      if (patchAsarShellIconsOnly(asarPath, unpackedDir, asarApi)) {
        hasShellIcon = hasValidAsarIcon();
      }
    }
    if (hasShellIcon && !needsFullRefresh) {
      const warm = path.join(os.tmpdir(), `p0003-app-warm-${Date.now()}.asar`);
      fs.copyFileSync(asarPath, warm);
      const appIcoSrc = path.join(root, "build", "icons", "app.ico");
      if (fs.existsSync(appIcoSrc)) {
        const appIcoDest = path.join(unpackedDir, "resources", "app.ico");
        fs.mkdirSync(path.dirname(appIcoDest), { recursive: true });
        fs.copyFileSync(appIcoSrc, appIcoDest);
      }
      console.log(`run-electron-package: skip asar rebuild (v${version}, dist older than asar, shell icon ok)`);
      return warm;
    }
    if (!hasShellIcon && !needsFullRefresh) {
      console.log("run-electron-package: shell icon still missing after icon-only patch — full asar refresh");
    }
  } catch {
    /* fall through to rebuild */
  }

  const tmp = path.join(os.tmpdir(), `p0003-asar-patch-${Date.now()}`);

  /** Rebuild asar payload from repo disk when extractAll fails (e.g. stale asarUnpack stubs). */
  function seedAsarTreeFromDisk(dest) {
    if (!fs.existsSync(path.join(root, "electron", "packaged-node_modules", "node_modules"))) {
      runNodeScript("scripts/stage-packaged-node-modules.mjs");
    }
    fs.mkdirSync(dest, { recursive: true });
    for (const rel of ["electron", "shared", "dist"]) {
      const src = path.join(root, rel);
      if (!fs.existsSync(src)) continue;
      const out = path.join(dest, rel);
      rmDir(out);
      copyDir(src, out);
    }
    const iconsSrc = path.join(root, "build", "icons");
    if (fs.existsSync(path.join(iconsSrc, "app.ico"))) {
      const iconsDest = path.join(dest, "build", "icons");
      rmDir(iconsDest);
      copyDir(iconsSrc, iconsDest);
    }
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    pkg.version = version;
    fs.writeFileSync(path.join(dest, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
    const releaseMd = path.join(root, "RELEASE.md");
    if (fs.existsSync(releaseMd)) fs.copyFileSync(releaseMd, path.join(dest, "RELEASE.md"));
    console.log("run-electron-package: seeded app.asar tree from disk (electron/shared/dist/icons)");
  }

  try {
    asarApi.extractAll(asarPath, tmp);
  } catch (e) {
    console.warn(
      `run-electron-package: extractAll failed (${e && e.message}) — rebuilding asar from disk (prod exe left running)`,
    );
    rmDir(tmp);
    seedAsarTreeFromDisk(tmp);
  }
  const pkgFile = path.join(tmp, "package.json");
  let warmPkgOk = false;
  if (fs.existsSync(pkgFile)) {
    try {
      JSON.parse(fs.readFileSync(pkgFile, "utf8"));
      warmPkgOk = true;
    } catch {
      warmPkgOk = false;
    }
  }
  if (!warmPkgOk) {
    console.warn("run-electron-package: warm app.asar package.json unreadable — rebuilding from disk");
    rmDir(tmp);
    seedAsarTreeFromDisk(tmp);
  }
  const distDest = path.join(tmp, "dist");
  copyDistWithIntegrityRetry({
    srcDistDir: path.join(root, "dist"),
    destDistDir: distDest,
    copyDirFn: copyDir,
    rmDirFn: rmDir,
    expectedVersion: version,
    label: "run-electron-package",
  });
  seedIconsIntoTree(tmp);
  if (fs.existsSync(pkgFile)) {
    const asarPkg = JSON.parse(fs.readFileSync(pkgFile, "utf8"));
    if (asarPkg.version !== version) {
      asarPkg.version = version;
      fs.writeFileSync(pkgFile, `${JSON.stringify(asarPkg, null, 2)}\n`);
      console.log(`run-electron-package: patched app.asar package.json → ${version}`);
    }
  }
  const uiOnly = process.env.DESKTOP_RELEASE_UI_ONLY === "1";
  const forceMain = process.env.DESKTOP_RELEASE_REFRESH_MAIN === "1";
  const mainDirty = electronSharedDirtySince(asarPath, asarApi);
  if (!uiOnly && (mainDirty || forceMain)) {
    for (const rel of ["electron", "shared"]) {
      const src = path.join(root, rel);
      if (!fs.existsSync(src)) continue;
      const dest = path.join(tmp, rel);
      rmDir(dest);
      copyDir(src, dest);
    }
    console.log("run-electron-package: refreshed electron+shared inside app.asar");
  } else if (uiOnly && forceMain) {
    for (const rel of ["electron", "shared"]) {
      const src = path.join(root, rel);
      if (!fs.existsSync(src)) continue;
      const dest = path.join(tmp, rel);
      rmDir(dest);
      copyDir(src, dest);
    }
    console.log("run-electron-package: refreshed electron+shared (DESKTOP_RELEASE_REFRESH_MAIN=1)");
  } else {
    console.log("run-electron-package: skip electron+shared (unchanged since asar; UI-only Fast path)");
  }
  createAsarFromTree(tmp, asarPath, { requireDist: true, expectedVersion: version });
  const headerBytes = Math.min(fs.statSync(asarPath).size, 6_000_000);
  const header = fs.readFileSync(asarPath).subarray(0, headerBytes).toString("latin1");
  if (!header.includes('"node_modules"')) {
    throw new Error(
      "run-electron-package: rebuilt app.asar is missing node_modules — refusing a partial archive",
    );
  }
  const exeCandidate = path.join(unpackedDir, "Stealth Browser Console.exe");
  if (fs.existsSync(exeCandidate)) {
    const resDir = path.join(unpackedDir, "resources");
    const dbCheck = spawnSync(
      exeCandidate,
      [
        "-e",
        `process.resourcesPath=${JSON.stringify(resDir)};require(${JSON.stringify(path.join(asarPath, "electron/lib/ensure-packaged-module-paths.cjs"))});require(${JSON.stringify(path.join(asarPath, "electron/api-server.cjs"))});const B=require("better-sqlite3");const nb=require("path").join(process.resourcesPath,"app.asar.unpacked","node_modules","better-sqlite3","build","Release","better_sqlite3.node");const db=new B(":memory:",require("fs").existsSync(nb)?{nativeBinding:nb}:{});if(db.prepare("SELECT 1 AS ok").get().ok!==1)process.exit(2);db.close();`,
      ],
      winSpawnOpts({
        cwd: unpackedDir,
        stdio: "inherit",
        env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
      }),
    );
    if ((dbCheck.status ?? 1) !== 0) {
      throw new Error("run-electron-package: packaged app.asar failed better-sqlite3 / api-server boot smoke check");
    }
    console.log("run-electron-package: verified better-sqlite3 + api-server boot smoke inside packaged app.asar");
  }
  rmDir(tmp);
  writeAppIcoFallback(unpackedDir);

  const tokenSrc = path.join(root, "build", "updater-gh-token");
  if (fs.existsSync(tokenSrc)) {
    const tokenDest = path.join(unpackedDir, "resources", "updater-gh-token");
    try {
      if (fs.existsSync(tokenDest)) {
        const dstSt = fs.statSync(tokenDest);
        if (dstSt.isDirectory()) rmDir(tokenDest);
        else fs.unlinkSync(tokenDest);
      }
      fs.mkdirSync(path.dirname(tokenDest), { recursive: true });
      const st = fs.statSync(tokenSrc);
      if (st.isDirectory()) copyDir(tokenSrc, tokenDest);
      else copyFileWithRetry(tokenSrc, tokenDest);
    } catch (e) {
      console.warn(`run-electron-package: updater-gh-token refresh skipped (${e && e.message})`);
    }
  }
  const warm = path.join(os.tmpdir(), `p0003-app-warm-${Date.now()}.asar`);
  fs.copyFileSync(asarPath, warm);
  return warm;
}

function removeStaleReleaseAssets(tag, ver) {
  const existing = spawnSync("gh", ["release", "view", tag, "--json", "assets"], {
    encoding: "utf8",
    shell: false,
    cwd: root,
  });
  if (existing.status !== 0) return;
  let assets = [];
  try {
    assets = JSON.parse(existing.stdout).assets || [];
  } catch {
    return;
  }
  const keep = new Set([
    `Stealth-Browser-Console-Setup-${ver}.exe`,
    `Stealth-Browser-Console-Setup-${ver}.exe.blockmap`,
    `Stealth-Browser-Console-Portable-${ver}.exe`,
    "latest.yml",
  ]);
  for (const asset of assets) {
    if (keep.has(asset.name)) continue;
    const stale =
      /^Stealth-Browser-Console-Setup-.*\.(exe|blockmap)$/i.test(asset.name) ||
      /^Stealth-Browser-Console-Portable-.*\.exe$/i.test(asset.name);
    if (!stale) continue;
    const id = asset.id || asset.apiUrl?.split("/").pop();
    if (!id) continue;
    console.log(`run-electron-package: remove stale release asset ${asset.name}`);
    spawnSync("gh", ["api", "-X", "DELETE", `repos/tuanhoangfx/Stealth-Browser-Console/releases/assets/${id}`], {
      cwd: root,
      stdio: "inherit",
      shell: false,
    });
  }
}

function uploadReleaseAssets(tag, ver, files) {
  const present = files.filter((f) => fs.existsSync(f));
  if (present.length === 0) return;
  removeStaleReleaseAssets(tag, ver);
  console.log(`\n==> gh release upload ${tag} (${present.length} assets)`);
  const res = spawnSync("gh", ["release", "upload", tag, ...present, "--clobber"], {
    cwd: root,
    stdio: "inherit",
    shell: false,
  });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

function ensureGitHubRelease(tag, ver) {
  const view = spawnSync("gh", ["release", "view", tag], {
    cwd: root,
    stdio: "ignore",
    shell: false,
  });
  if (view.status === 0) return;
  console.log(`\n==> gh release create ${tag}`);
  const res = spawnSync(
    "gh",
    ["release", "create", tag, "--title", ver, "--notes", `Desktop release ${tag}. See CHANGELOG.md.`],
    { cwd: root, stdio: "inherit", shell: false },
  );
  if (res.status !== 0) process.exit(res.status ?? 1);
}

function collectPublishArtifacts(outputDir, ver, withPortableFlag) {
  const files = [];
  const setup = path.join(outputDir, `Stealth-Browser-Console-Setup-${ver}.exe`);
  const blockmap = `${setup}.blockmap`;
  const latest = path.join(outputDir, "latest.yml");
  if (fs.existsSync(setup)) files.push(setup);
  if (fs.existsSync(blockmap)) files.push(blockmap);
  if (fs.existsSync(latest)) files.push(latest);
  if (withPortableFlag) {
    const portable = path.join(outputDir, `Stealth-Browser-Console-Portable-${ver}.exe`);
    if (fs.existsSync(portable)) files.push(portable);
  }
  return files;
}

function runPublishAndSyncPipeline(tagName, ver, withPortableFlag) {
  const uploadFiles = collectPublishArtifacts(productOutput, ver, withPortableFlag);
  ensureGitHubRelease(tagName, ver);
  uploadReleaseAssets(tagName, ver, uploadFiles);
  runNodeScript("scripts/dedupe-github-releases.mjs", ["--tag", tagName]);

  const verifyArgs = ["--tag", tagName];
  if (withPortableFlag) verifyArgs.push("--require-portable");
  runNodeScript("scripts/verify-github-release-assets.mjs", verifyArgs);

  if (process.env.P0003_RELEASE_DESKTOP_PS1 !== "1") {
    const postGhScript = path.resolve(root, "..", "scripts", "post-gh-release.mjs");
    if (fs.existsSync(postGhScript)) {
      spawnSync(node, [postGhScript, "--product-root", root, "--tag", tagName], winSpawnOpts({ cwd: root, stdio: "inherit" }));
    }
    const deployLenovoScript = path.resolve(root, "..", "scripts", "deploy-lenovo-static.mjs");
    if (fs.existsSync(deployLenovoScript)) {
      spawnSync(
        node,
        [deployLenovoScript, "--code", "P0003-SITE", "--force-build"],
        winSpawnOpts({ cwd: path.resolve(root, "../.."), stdio: "inherit" }),
      );
    }
  }
}

if (
  process.argv.includes("--publish-only") &&
  fs.existsSync(path.join(productOutput, `Stealth-Browser-Console-Setup-${version}.exe`)) &&
  fs.existsSync(path.join(productOutput, "latest.yml"))
) {
  runPublishAndSyncPipeline(`v${version}`, version, withPortable);
  process.exit(0);
}

runNodeScript("scripts/sync-app-icon.cjs");

if (!skipBuild) {
  runNodeScript("scripts/run-build.mjs");
} else if (!fs.existsSync(path.join(root, "dist", "index.html"))) {
  console.log("run-electron-package: --skip-build but dist/ missing — building");
  runNodeScript("scripts/run-build.mjs");
} else {
  console.log("run-electron-package: skip run-build.mjs (--skip-build; release-desktop owns Vite)");
}

assertUiVersionBaked();
{
  const verifyGraphPath = path.resolve(root, "..", "scripts", "verify-chunk-graph.mjs");
  const distAssets = path.join(root, "dist", "assets");
  if (fs.existsSync(verifyGraphPath) && fs.existsSync(distAssets)) {
    const vg = spawnSync(node, [verifyGraphPath, "--dist", distAssets], winSpawnOpts({ cwd: root, stdio: "inherit" }));
    if ((vg.status ?? 1) !== 0) process.exit(vg.status ?? 1);
  }
}

if (process.platform === "win32" && !fastMode) {
  const ensureVs = spawnSync(
    "powershell",
    ["-ExecutionPolicy", "Bypass", "-File", path.join(root, "scripts", "ensure-vs-build-tools.ps1")],
    winSpawnOpts({ cwd: root, stdio: "inherit" }),
  );
  if ((ensureVs.status ?? 1) !== 0) process.exit(ensureVs.status ?? 1);
  runNodeScript("scripts/ensure-better-sqlite3.mjs");
} else if (fastMode) {
  console.log("run-electron-package: skip VS/native rebuild (Fast)");
}

runNodeScript("scripts/write-updater-auth.mjs");

const unpackedLocal = path.join(productOutput, "win-unpacked");
const canPrepackaged =
  !targetDir &&
  !withPortable &&
  installerOnly &&
  process.env.DESKTOP_RELEASE_REUSE_UNPACKED !== "0" &&
  fs.existsSync(path.join(unpackedLocal, "Stealth Browser Console.exe")) &&
  fs.existsSync(path.join(unpackedLocal, "resources", "app.asar"));

runNodeScript("scripts/verify-cloakbrowser-esm-deps.mjs");
runNodeScript("scripts/stage-packaged-node-modules.mjs");

const stagingOutput = path.join(os.tmpdir(), `p0003-eb-${Date.now()}`);
rmDir(stagingOutput);

const winTargets = withPortable ? ["nsis", "portable"] : ["nsis"];
// electron-builder publish per target caused duplicate GitHub releases (nsis + portable).
// Package locally with --publish never; upload once via gh CLI below.
const builderPublish = publish === "always" ? "never" : publish;

const skipSign = process.env.DESKTOP_RELEASE_SIGN !== "1" && fastMode;
const builderEnv = ensureWorkingPnpmOnPath({ ...process.env });
// No pnpm-lock.yaml in this folder (root workspace lockfile only) → electron-builder
// falls back to `npm list`, which fails here; pin the agent to pnpm (same as P0010 run-steps).
if (!builderEnv.npm_config_user_agent?.includes("pnpm")) {
  builderEnv.npm_config_user_agent = "pnpm/9.15.9 npm/? node/v22 win32 x64";
}
if (skipSign) {
  // electron-builder 26: win.sign=false disables signtool (store certs still found otherwise).
  builderEnv.CSC_IDENTITY_AUTO_DISCOVERY = "false";
  delete builderEnv.CSC_LINK;
  delete builderEnv.WIN_CSC_LINK;
  delete builderEnv.CSC_KEY_PASSWORD;
  delete builderEnv.WIN_CSC_KEY_PASSWORD;
  delete builderEnv.CSC_NAME;
  delete builderEnv.WIN_CSC_NAME;
  console.log("run-electron-package: skip code signing (set DESKTOP_RELEASE_SIGN=1 to enable)");
}

const menuSrc = path.resolve(root, "..", "scripts", "lib", "desktop-app-menu.cjs");
const menuDest = path.join(root, "electron", "lib", "desktop-app-menu.cjs");
if (!fs.existsSync(menuSrc)) {
  console.error("run-electron-package: missing " + menuSrc);
  process.exit(1);
}
fs.mkdirSync(path.dirname(menuDest), { recursive: true });
fs.copyFileSync(menuSrc, menuDest);
console.log("run-electron-package: copied desktop-app-menu.cjs into electron/lib");

const metricsSrc = path.resolve(root, "..", "..", "packages", "hub-host-metrics", "host-metrics.cjs");
const metricsDest = path.join(root, "electron", "lib", "host-metrics.impl.cjs");
if (!fs.existsSync(metricsSrc)) {
  console.error("run-electron-package: missing " + metricsSrc);
  process.exit(1);
}
fs.copyFileSync(metricsSrc, metricsDest);
console.log("run-electron-package: copied hub-host-metrics into electron/lib/host-metrics.impl.cjs");

const builderArgs = [];
let asarWarmBackup = "";
if (canPrepackaged) {
  console.log(`run-electron-package: Fast prepackaged NSIS from ${unpackedLocal}`);
  const packGuardPath = path.join(root, "electron", "lib", "electron-builder-pack-guard.cjs");
  if (fs.existsSync(packGuardPath)) {
    const { ensurePackagedAppUpdateYml } = require(packGuardPath);
    if (typeof ensurePackagedAppUpdateYml === "function") {
      ensurePackagedAppUpdateYml(unpackedLocal, root);
    }
  }
  asarWarmBackup = refreshUnpackedAppAsar(unpackedLocal);
  syncUnpackedTaskbarPs1(unpackedLocal);
  syncUnpackedBundledExtensions(unpackedLocal);
  builderArgs.push("--prepackaged", unpackedLocal, "--win", "nsis", "--x64", "--publish", builderPublish);
} else {
  builderArgs.push(
    ...(targetDir ? ["--dir"] : ["--win", ...winTargets, "--x64"]),
    "--publish",
    builderPublish,
  );
}
builderArgs.push(`--config.directories.output=${stagingOutput}`);
if (skipSign) {
  // eb 26.15+: signExecutable=false skips Authenticode only.
  // Do NOT set signAndEditExecutable=false — that also skips rcedit icon/metadata
  // and leaves the default Electron atom on the exe (title-bar may still work via asar icon).
  builderArgs.push("--config.win.signExecutable=false");
}
if (fastMode && publish !== "always") {
  // store = no LZMA — package-only Fast ~45s. Publish keeps default compression (smaller feed).
  builderArgs.push("--config.compression=store");
  console.log("run-electron-package: Fast package-only → compression=store");
}

console.log(
  `run-electron-package: stage=${stagingOutput} target=${canPrepackaged ? "prepackaged-nsis" : targetDir ? "dir" : winTargets.join("+")} builder-publish=${builderPublish}${publish === "always" ? " (gh upload after pack)" : ""}${withPortable ? " (portable adds ~3–5 min)" : ""} version=${version}`,
);

const renameRetryPreload = path.resolve(root, "..", "scripts", "lib", "win-rename-retry.cjs");
const ebNodeArgs = fs.existsSync(renameRetryPreload)
  ? ["--require", renameRetryPreload, findElectronBuilder(), ...builderArgs]
  : [findElectronBuilder(), ...builderArgs];
const result = spawnSync(
  node,
  ebNodeArgs,
  winSpawnOpts({ cwd: root, stdio: "inherit", env: builderEnv }),
);
if (asarWarmBackup) {
  const asarPath = path.join(unpackedLocal, "resources", "app.asar");
  try {
    if (!fs.existsSync(asarPath) || fs.statSync(asarPath).size < 1024) {
      fs.mkdirSync(path.dirname(asarPath), { recursive: true });
      fs.copyFileSync(asarWarmBackup, asarPath);
      console.log("run-electron-package: restored warm app.asar after prepackaged NSIS");
    }
  } catch (e) {
    console.warn(`run-electron-package: warm asar restore failed (${e && e.message})`);
  }
  try {
    fs.unlinkSync(asarWarmBackup);
  } catch {
    /* ignore */
  }
}
if ((result.status ?? 1) !== 0) {
  rmDir(stagingOutput);
  process.exit(result.status ?? 1);
}

// Hard gate: never ship Electron default atom / missing BrowserWindow icon assets.
runNodeScript("scripts/smoke-packaged-shell-icon.mjs", ["--staging", stagingOutput]);

promoteStagingToProductOutput(stagingOutput, version);
rmDir(stagingOutput);

{
  const pruneScript = path.resolve(root, "..", "scripts", "prune-workspace-junk.mjs");
  if (fs.existsSync(pruneScript)) {
    spawnSync(node, [pruneScript, "--apply", "--temp-only", "--quiet"], winSpawnOpts({ cwd: root, stdio: "ignore" }));
  }
}

runNodeScript("scripts/verify-packaged-unpacked.mjs");
if (!canPrepackaged) {
  runNodeScript("scripts/smoke-packaged-cloakbrowser-import.cjs");
  runNodeScript("scripts/smoke-asar-ps1-resolve.mjs");
} else {
  console.log("run-electron-package: skip cloak/ps1 smokes (Fast prepackaged); unpacked + shell-icon smokes already ran");
}

function syncInstalledProdResources(unpackedDir, ver) {
  if (process.platform !== "win32") return;
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  const installedRoot = path.join(localAppData, "Programs", "stealth-browser-console");
  const installedExe = path.join(installedRoot, "Stealth Browser Console.exe");
  if (!fs.existsSync(installedExe)) return;

  const srcAsar = path.join(unpackedDir, "resources", "app.asar");
  const dstAsar = path.join(installedRoot, "resources", "app.asar");
  if (!fs.existsSync(srcAsar)) return;

  try {
    const asarApi = require("@electron/asar");
    if (fs.existsSync(dstAsar)) {
      const dstPkgRaw = asarApi.extractFile(dstAsar, "package.json");
      const dstVer = JSON.parse(Buffer.isBuffer(dstPkgRaw) ? dstPkgRaw.toString("utf8") : String(dstPkgRaw)).version;
      if (dstVer === ver && fs.statSync(dstAsar).size === fs.statSync(srcAsar).size) {
        console.log(`run-electron-package: installed %LOCALAPPDATA% app.asar already v${ver} — skip sync`);
        return;
      }
    }
  } catch {
    /* proceed to sync */
  }

  let wasRunning = false;
  try {
    // Never use `/FI "IMAGENAME eq Stealth Browser Console.exe"` (25-char truncation bug in tasklist.exe)
    const tl = spawnSync("tasklist", ["/FO", "CSV", "/NH"], {
      encoding: "utf8",
      windowsHide: true,
    });
    wasRunning = /"Stealth Browser Console\.exe"/i.test(String(tl.stdout || ""));
  } catch {
    wasRunning = true;
  }

  if (wasRunning) {
    try {
      const stagedAsar = path.join(installedRoot, "resources", "app.asar.staged");
      const legacyPendingAsar = path.join(installedRoot, "resources", "app.asar.pending");
      try {
        if (fs.existsSync(legacyPendingAsar)) fs.unlinkSync(legacyPendingAsar);
      } catch {
        /* ignore */
      }
      copyFileWithRetry(srcAsar, stagedAsar);
      syncUnpackedTaskbarPs1(installedRoot);
      console.log(
        `run-electron-package: installed Stealth Browser Console.exe is running — staged v${ver} to resources/app.asar.staged`,
      );
      const hotPatchScript = path.join(root, "scripts", "sync-hot-patch.cjs");
      if (fs.existsSync(hotPatchScript)) {
        spawnSync(node, [hotPatchScript, "--release-prod", "--stage-asar"], winSpawnOpts({ cwd: root, stdio: "inherit" }));
      }
    } catch (err) {
      console.warn(`run-electron-package: could not stage app.asar.staged (${err && err.message})`);
    }
    return;
  }

  try {
    copyFileWithRetry(srcAsar, dstAsar);
    const srcIco = path.join(unpackedDir, "resources", "app.ico");
    const dstIco = path.join(installedRoot, "resources", "app.ico");
    if (fs.existsSync(srcIco)) copyFileWithRetry(srcIco, dstIco);
    syncUnpackedTaskbarPs1(installedRoot);
    console.log(`run-electron-package: synced v${ver} app.asar + ps1 → ${dstAsar}`);
  } catch (err) {
    console.warn(`run-electron-package: could not sync installed app.asar (${err && err.message})`);
  }
}

if (syncInstalled || process.env.DESKTOP_RELEASE_SYNC_INSTALLED !== "0") {
  syncInstalledProdResources(unpackedLocal, version);
}

const tag = `v${version}`;

const setup = path.join(productOutput, `Stealth-Browser-Console-Setup-${version}.exe`);
const portable = withPortable
  ? path.join(productOutput, `Stealth-Browser-Console-Portable-${version}.exe`)
  : null;

if (fs.existsSync(setup)) {
  const mb = (fs.statSync(setup).size / (1024 * 1024)).toFixed(1);
  console.log(`\nDesktop installer:\n  ${setup}\n  (${mb} MB)`);
}
if (portable && fs.existsSync(portable)) {
  const mb = (fs.statSync(portable).size / (1024 * 1024)).toFixed(1);
  console.log(`Portable (no admin):\n  ${portable}\n  (${mb} MB)\n`);
} else if (fs.existsSync(setup)) {
  console.log("");
}

if (publish === "always") {
  runPublishAndSyncPipeline(tag, version, withPortable);
}

process.exit(0);
