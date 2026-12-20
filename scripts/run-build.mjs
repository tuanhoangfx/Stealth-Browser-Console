#!/usr/bin/env node
/** tsc --noEmit + vite build — PowerShell-safe (no &&). */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveNodeExe, winSpawnOpts } from "./lib/win-spawn.mjs";

const rawRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const root = typeof fs.realpathSync?.native === "function" ? fs.realpathSync.native(rawRoot) : fs.realpathSync(rawRoot);
const node = resolveNodeExe();
const toolScriptsDir = path.join(root, "..", "scripts");
/** Fast Release: skip hub-ui/identity/brand mirrors — Vite only (budget <2m). */
const fastBuild =
  process.argv.includes("--fast") || process.env.DESKTOP_RELEASE_FAST === "1";

function findBin(pkg, bins) {
  let dir = root;
  for (let i = 0; i < 12; i++) {
    for (const rel of bins) {
      const candidate = path.join(dir, "node_modules", pkg, rel);
      if (fs.existsSync(candidate)) {
        try {
          return fs.realpathSync(candidate);
        } catch {
          return candidate;
        }
      }
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`Binary not found for ${pkg}`);
}

function run(bin, args) {
  const result = spawnSync(node, [bin, ...args], winSpawnOpts({ cwd: root, stdio: "inherit" }));
  if ((result.status ?? 1) !== 0) process.exit(result.status ?? 1);
}

spawnSync(node, [path.join(root, "scripts", "sync-app-version.mjs")], winSpawnOpts({ cwd: root, stdio: "inherit" }));
if (fastBuild) {
  console.log("run-build: Fast — skip hub-ui/identity/brand vendor sync");
} else {
  const syncVendor = spawnSync(
    node,
    [path.join(toolScriptsDir, "sync-hub-ui-vendor.cjs")],
    winSpawnOpts({ cwd: root, stdio: "inherit" }),
  );
  if ((syncVendor.status ?? 1) !== 0) process.exit(syncVendor.status ?? 1);
  const syncIdentity = spawnSync(
    node,
    [path.join(toolScriptsDir, "sync-hub-identity-vendor.cjs")],
    winSpawnOpts({ cwd: root, stdio: "inherit" }),
  );
  if ((syncIdentity.status ?? 1) !== 0) process.exit(syncIdentity.status ?? 1);
  const syncBrand = spawnSync(
    node,
    [path.join(root, "..", "scripts", "sync-hub-brand-icons.mjs"), "--code", "P0003"],
    winSpawnOpts({ cwd: root, stdio: "inherit" }),
  );
  if ((syncBrand.status ?? 1) !== 0) {
    console.warn("run-build: sync-hub-brand-icons failed (CDN 404s) — continuing with existing local icons");
  }
  const syncToolIcons = spawnSync(
    node,
    [path.join(root, "..", "scripts", "sync-hub-tool-icons.mjs"), "--code", "P0003"],
    winSpawnOpts({ cwd: root, stdio: "inherit" }),
  );
  if ((syncToolIcons.status ?? 1) !== 0) process.exit(syncToolIcons.status ?? 1);
}
run(findBin("typescript", ["bin/tsc"]), ["--noEmit"]);
run(findBin("vite", ["bin/vite.js"]), ["build"]);
const verifyAssets = spawnSync(node, [path.join(root, "scripts", "verify-brand-assets.mjs"), "--dist"], winSpawnOpts({ cwd: root, stdio: "inherit" }));
if ((verifyAssets.status ?? 1) !== 0) process.exit(verifyAssets.status ?? 1);

/** Fail ship if UI bundle still embeds a stale APP_VERSION. */
const pkgVersion = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
const assetsDir = path.join(root, "dist", "assets");
const indexJs = fs.existsSync(assetsDir)
  ? fs.readdirSync(assetsDir).find((f) => /^index-.*\.js$/.test(f))
  : null;
if (!indexJs) {
  console.error("run-build: missing dist/assets/index-*.js after vite build");
  process.exit(1);
}
const bundle = fs.readFileSync(path.join(assetsDir, indexJs), "utf8");
if (!bundle.includes(pkgVersion)) {
  console.error(`run-build: dist UI bundle missing APP_VERSION ${pkgVersion} (file=${indexJs})`);
  process.exit(1);
}
console.log(`run-build: ok — ${indexJs} embeds v${pkgVersion}`);

const hubAuthSmoke = spawnSync(
  node,
  [path.join(root, "scripts", "smoke-packaged-auth.mjs"), "dist/index.html"],
  winSpawnOpts({ cwd: root, stdio: "inherit" }),
);
if ((hubAuthSmoke.status ?? 1) !== 0) process.exit(hubAuthSmoke.status ?? 1);

const releaseProd =
  !process.argv.includes("--dev-only") &&
  (process.argv.includes("--release-prod") ||
    process.argv.includes("--apply-prod") ||
    process.env.STEALTH_RELEASE_PROD === "1" ||
    process.env.STEALTH_APPLY_PROD === "1") &&
  process.env.STEALTH_SKIP_BUILD_HOT_SYNC !== "1";

if (releaseProd) {
  const hotPatchScript = path.join(root, "scripts", "sync-hot-patch.cjs");
  if (fs.existsSync(hotPatchScript)) {
    const hp = spawnSync(
      node,
      [hotPatchScript, "--release-prod", "--stage-asar"],
      winSpawnOpts({ cwd: root, stdio: "inherit" }),
    );
    if ((hp.status ?? 1) !== 0) {
      console.warn("run-build: sync-hot-patch warning (continuing)");
    }
  }
} else {
  console.log("run-build: Dev-only build complete. Prod (:6003) is strictly isolated until explicit Release (--release-prod).");
}
