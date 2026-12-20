#!/usr/bin/env node
/**
 * Stage BOTH:
 *   1. Workspace unpacked E0002 Browser Operator snapshot (`build/bundled-extensions/e0002-browser-operator/unpacked`)
 *      so standalone/packaged P0003 seeds `operatorStableRoot()/ckalnmjdalpecadefcppeohmdgocgjlj` with the exact
 *      unpacked peer extension ID required by the E0001<->E0002 SSO bridge.
 *   2. Google Chrome Web Store verified CRX snapshot (`build/bundled-extensions/<OPERATOR_STORE_ID>/unpacked`,
 *      with `_metadata/verified_contents.json`) so P0003 also carries an offline-safe verified CWS build of E0002
 *      (`bpccbocjndlkbdfddfclmpgabcomlech`) inside `build/bundled-extensions.asar`, mirroring E0001.
 *
 * Usage:
 *   node scripts/sync-bundled-e0002.mjs
 *   node scripts/sync-bundled-e0002.mjs --upgrade-cws
 *   node scripts/sync-bundled-e0002.mjs --force
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { shouldCopyExtensionEntry } = require("../electron/lib/cloakbrowser-extension-stage.cjs");
const {
  syncOperatorChromiumStages,
  validateOperatorExtensionPackage,
} = require("../electron/lib/operator-extension-stage.cjs");
const {
  compareExtensionVersions,
  defaultUserDataRoot,
  ensureStoreExtension,
  unpackedDirForStoreId,
} = require("../electron/lib/webstore-extension.cjs");
const { OPERATOR_STORE_ID } = require("../electron/lib/stealth-extension-store-ids.cjs");
const { packBundledExtensionsAsar } = require("./lib/bundled-extensions-asar.cjs");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");

export const BUNDLED_OPERATOR_SLOT = "e0002-browser-operator";
export const BUNDLED_OPERATOR_TARGET_DIR = path.join(
  repoRoot,
  "build",
  "bundled-extensions",
  BUNDLED_OPERATOR_SLOT,
  "unpacked",
);
export const BUNDLED_OPERATOR_CWS_DIR = path.join(
  repoRoot,
  "build",
  "bundled-extensions",
  OPERATOR_STORE_ID,
  "unpacked",
);
export const WORKSPACE_OPERATOR_DIR = path.resolve(
  repoRoot,
  "..",
  "..",
  "Extension",
  "E0002-browser-operator",
);

function readVersion(dir) {
  try {
    return String(JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"), "utf8")).version || "").trim();
  } catch {
    return "";
  }
}

function replaceDirAtomic(srcStaging, destDir) {
  fs.mkdirSync(path.dirname(destDir), { recursive: true });
  fs.rmSync(destDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 120 });
  try {
    fs.renameSync(srcStaging, destDir);
  } catch {
    fs.mkdirSync(destDir, { recursive: true });
    fs.cpSync(srcStaging, destDir, { recursive: true, force: true });
    fs.rmSync(srcStaging, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  }
}

export function syncBundledOperatorSnapshot(options = {}) {
  const srcDir = options.workspaceDir || WORKSPACE_OPERATOR_DIR;
  const destDir = options.targetDir || BUNDLED_OPERATOR_TARGET_DIR;
  if (!fs.existsSync(path.join(srcDir, "manifest.json"))) {
    return { ok: false, reason: "missing_workspace_manifest", srcDir, destDir };
  }

  const wsVer = readVersion(srcDir);
  const curVer = readVersion(destDir);
  const staging = `${destDir}.staging`;
  if (fs.existsSync(staging)) {
    try {
      fs.rmSync(staging, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
  fs.mkdirSync(staging, { recursive: true });
  fs.cpSync(srcDir, staging, {
    recursive: true,
    force: true,
    filter: (entry) => shouldCopyExtensionEntry(path.relative(srcDir, entry)),
  });

  const check = validateOperatorExtensionPackage(staging);
  if (!check.ok) {
    throw new Error(
      `sync-bundled-e0002: staged package validation failed (${JSON.stringify({
        missing: check.missing,
        empty: check.empty,
      })})`,
    );
  }

  replaceDirAtomic(staging, destDir);

  console.log(
    `sync-bundled-e0002: synced workspace snapshot v${curVer || "none"} -> v${wsVer} (${path.relative(repoRoot, destDir)})`,
  );

  if (options.syncChromiumStages !== false) {
    try {
      syncOperatorChromiumStages(srcDir, [], { force: true });
    } catch {
      /* ignore */
    }
  }

  return { ok: true, version: wsVer, previousVersion: curVer, destDir };
}

/**
 * Download & bundle Google Chrome Web Store verified CRX snapshot of E0002
 * (`bpccbocjndlkbdfddfclmpgabcomlech`, with `_metadata/verified_contents.json`).
 */
export async function syncBundledOperatorCwsSnapshot(options = {}) {
  const force = Boolean(options.force);
  const upgradeCws = Boolean(options.upgradeCws);
  const targetDir = options.targetDir || BUNDLED_OPERATOR_CWS_DIR;
  const storeId = options.storeId || OPERATOR_STORE_ID;
  const targetManifest = path.join(targetDir, "manifest.json");
  const targetVerified = path.join(targetDir, "_metadata", "verified_contents.json");
  const hasCommitted = fs.existsSync(targetManifest) && fs.existsSync(targetVerified);

  if (hasCommitted && !force && !upgradeCws) {
    const committedVer = readVersion(targetDir);
    const localCache = unpackedDirForStoreId(defaultUserDataRoot(), storeId);
    const localVerified = path.join(localCache, "_metadata", "verified_contents.json");
    const cacheVer = fs.existsSync(localVerified) ? readVersion(localCache) : "";
    if (cacheVer && compareExtensionVersions(cacheVer, committedVer) > 0) {
      const staging = `${targetDir}.staging`;
      if (fs.existsSync(staging)) fs.rmSync(staging, { recursive: true, force: true });
      fs.cpSync(localCache, staging, { recursive: true, force: true });
      replaceDirAtomic(staging, targetDir);
      console.log(
        `sync-bundled-e0002: upgraded verified CWS snapshot v${committedVer} -> v${cacheVer} from local verified cache.`,
      );
      return { ok: true, upgraded: true, version: cacheVer, previousVersion: committedVer, targetDir };
    }
    console.log(
      `sync-bundled-e0002: verified CWS snapshot present (v${committedVer}), skipping download. Use --force or --upgrade-cws to refresh.`,
    );
    return { ok: true, skipped: true, version: committedVer, targetDir };
  }

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "e0002-bundle-"));
  try {
    const { unpackedPath, cached } = await ensureStoreExtension(tmpRoot, storeId, { force: true });
    const verified = path.join(unpackedPath, "_metadata", "verified_contents.json");
    if (!fs.existsSync(verified)) {
      throw new Error("downloaded E0002 store extension is not verified (missing _metadata/verified_contents.json)");
    }
    const storeVer = readVersion(unpackedPath);
    const committedVer = hasCommitted ? readVersion(targetDir) : "";
    if (hasCommitted && !force && committedVer && compareExtensionVersions(storeVer, committedVer) <= 0) {
      console.log(
        `sync-bundled-e0002: CWS verified store v${storeVer} == bundled v${committedVer} (awaiting newer CWS approval).`,
      );
      return { ok: true, unchanged: true, version: committedVer, storeVersion: storeVer, targetDir };
    }
    const staging = `${targetDir}.staging`;
    if (fs.existsSync(staging)) fs.rmSync(staging, { recursive: true, force: true });
    fs.mkdirSync(path.dirname(targetDir), { recursive: true });
    fs.cpSync(unpackedPath, staging, { recursive: true, force: true });
    replaceDirAtomic(staging, targetDir);
    const count = fs.readdirSync(targetDir, { recursive: true }).length;
    console.log(
      `sync-bundled-e0002: refreshed verified CWS v${readVersion(targetDir)} (${count} entries, cached=${cached}) -> ${path.relative(repoRoot, targetDir)}`,
    );
    return { ok: true, upgraded: true, version: readVersion(targetDir), previousVersion: committedVer, entries: count, targetDir };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (hasCommitted) {
      console.warn(
        `sync-bundled-e0002: WARN CWS download failed (${msg}); keeping committed verified snapshot v${readVersion(targetDir)}.`,
      );
      return { ok: true, fallback: true, version: readVersion(targetDir), warning: msg, targetDir };
    }
    console.warn(`sync-bundled-e0002: WARN CWS verified download failed (${msg}); workspace unpacked snapshot remains active.`);
    return { ok: false, error: msg, targetDir };
  } finally {
    try {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  const force = process.argv.includes("--force");
  const upgradeCws = process.argv.includes("--upgrade-cws") || process.argv.includes("--check-cws");
  const synced = syncBundledOperatorSnapshot();
  if (!synced.ok) {
    if (fs.existsSync(path.join(BUNDLED_OPERATOR_TARGET_DIR, "manifest.json"))) {
      console.warn(
        `sync-bundled-e0002: WARN workspace E0002 missing; keeping committed snapshot v${readVersion(BUNDLED_OPERATOR_TARGET_DIR)}.`,
      );
    } else {
      console.error("sync-bundled-e0002: FAIL — missing workspace E0002 and no committed snapshot.");
      process.exit(1);
    }
  }
  await syncBundledOperatorCwsSnapshot({ force, upgradeCws });
  const packed = await packBundledExtensionsAsar(repoRoot);
  if (packed.ok) {
    console.log(
      `sync-bundled-e0002: packed ${path.relative(repoRoot, packed.outAsar)} (${Math.round(packed.sizeBytes / 1024)} KB)`,
    );
  }
}
