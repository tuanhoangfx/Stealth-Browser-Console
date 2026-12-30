"use strict";
/**
 * Agent Headless Mirror SSOT for Personal Profiles (`0001`–`0020` -> `10001`–`10020`).
 *
 * Keeps User interactive personal profiles (`0001`–`0020`) untouched and collision-free
 * while giving AI agents / schedulers dedicated mirror profiles (`10001`–`10020`)
 * with automatically cloned Cookies / Local Storage / IndexedDB state.
 */

const fs = require("node:fs");
const path = require("node:path");
const { syncLevelDbDirAtomic } = require("./agent-shadow-profile.cjs");
const { resolveProfileUserDataDir } = require("./profiles-location.cjs");
const { readSidecarPid } = require("./profile-user-data-repair.cjs");
const { openGuardSqlite } = require("./profile-cookie-guard.cjs");

const PERSONAL_MIRROR_OFFSET = 10000;
const LOCK_NAMES = ["SingletonLock", "SingletonSocket", "SingletonCookie", "lockfile"];
const MIRROR_SYNC_META_REL = path.join("Default", "Network", "Cookies.mirror-sync-meta.json");
const WORKSPACE_AUTH_ORIGIN_RE = /(?:infi28\.com|infi\.io\.vn|czpgo\.workers\.dev|127\.0\.0\.1|localhost)/i;

function isWorkspaceSupabaseOriginFolder(folderName) {
  return WORKSPACE_AUTH_ORIGIN_RE.test(String(folderName || ""));
}

/**
 * Prevents `10001`–`10020` mirrors from reusing or rotating Supabase Hub/CRM
 * `refresh_token`s cloned from `0001`–`0020`'s `Local Storage/leveldb`.
 */
function installMirrorSupabaseStorageIsolation(context, profileCodeOrName, opts = {}) {
  if (!context || typeof context.addInitScript !== "function") return false;
  if (!fromPersonalMirrorCode100xx(profileCodeOrName)) return false;
  if (opts?.preserveWorkspaceAuth === true) return false;
  if (opts?.userDataDir) {
    try {
      const metaPath = path.join(String(opts.userDataDir), MIRROR_SYNC_META_REL);
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
        if (meta?.preserveWorkspaceAuth === true) return false;
      }
    } catch {
      /* ignore unreadable meta */
    }
  }
  try {
    context.addInitScript(() => {
      try {
        const host = String(window.location?.hostname || "").toLowerCase();
        const isWorkspaceHost =
          host === "infi28.com" ||
          host.endsWith(".infi28.com") ||
          host === "infi.io.vn" ||
          host.endsWith(".infi.io.vn") ||
          host.endsWith(".czpgo.workers.dev") ||
          host === "127.0.0.1" ||
          host === "localhost";
        if (!isWorkspaceHost || !window.localStorage) return;
        const markerKey = "__p0003_mirror_isolated";
        if (window.localStorage.getItem(markerKey) === "1") return;
        const toRemove = [];
        for (let i = 0; i < window.localStorage.length; i += 1) {
          const k = window.localStorage.key(i);
          if (!k) continue;
          if (
            k === "x1z10:hub-identity-v2" ||
            k === "x1z10:hub-identity-signed-out" ||
            k === "p0005:crm-session-v2" ||
            k === "p0005-crm-auth-v2" ||
            k === "p0016:hub-identity-v1" ||
            k === "p0020:hub-identity-v1" ||
            k === "p0020:twofa-session-v1" ||
            /^sb-.*-auth-token(?:-code-verifier)?$/i.test(k)
          ) {
            toRemove.push(k);
          }
        }
        for (const k of toRemove) {
          window.localStorage.removeItem(k);
        }
        window.localStorage.setItem(markerKey, "1");
      } catch {
        /* ignore storage errors in restricted frames */
      }
    });
    return true;
  } catch {
    return false;
  }
}
const GOOGLE_MIRROR_AUTH_COOKIE_NAMES = [
  "SID",
  "HSID",
  "SSID",
  "APISID",
  "SAPISID",
  "__Secure-1PSID",
  "__Secure-3PSID",
  "__Secure-1PAPISID",
  "__Secure-3PAPISID",
  "LSID",
  "__Host-1PLSID",
  "__Host-3PLSID",
  "OSID",
  "__Secure-OSID",
  "SIDCC",
  "__Secure-1PSIDCC",
  "__Secure-3PSIDCC",
  "__Secure-1PSIDTS",
  "__Secure-3PSIDTS",
  "ACCOUNT_CHOOSER",
  "SMSV",
  "COMPASS",
  "GMAIL_AT",
];

function isSqliteFileHeader(filePath) {
  let fd = null;
  try {
    if (!filePath || !fs.existsSync(filePath)) return false;
    fd = fs.openSync(filePath, "r");
    const buf = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buf, 0, 16, 0);
    return bytesRead >= 15 && buf.subarray(0, 15).toString("utf8") === "SQLite format 3";
  } catch {
    return false;
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        /* ignore */
      }
    }
  }
}

/**
 * Strips Google/YouTube rolling auth cookies from a mirror `Cookies` SQLite file so
 * mirror headless runs (`10001`–`10020`) can never rotate `__Secure-1PSIDTS` / `SIDCC`
 * and invalidate the user's personal Gmail session in `0001`–`0020`.
 */
function stripGoogleAuthCookiesFromMirrorSqlite(cookiesDbPath) {
  if (!isSqliteFileHeader(cookiesDbPath)) {
    return { strippedCount: 0, skipped: "not_sqlite" };
  }
  let db = null;
  try {
    db = openGuardSqlite(cookiesDbPath, { readOnly: false, busyTimeoutMs: 3000 });
    const hasCookiesTable = Boolean(
      db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='cookies'").get(),
    );
    if (!hasCookiesTable) {
      return { strippedCount: 0, skipped: "no_cookies_table" };
    }
    const placeholders = GOOGLE_MIRROR_AUTH_COOKIE_NAMES.map(() => "?").join(", ");
    const res = db
      .prepare(
        `DELETE FROM cookies
         WHERE (host_key LIKE '%google.%' OR host_key LIKE '%youtube.%' OR host_key LIKE '%googleapis.%')
           AND name IN (${placeholders})`,
      )
      .run(...GOOGLE_MIRROR_AUTH_COOKIE_NAMES);
    return { strippedCount: Number(res?.changes || 0), skipped: null };
  } catch (err) {
    return { strippedCount: 0, error: err?.message || String(err) };
  } finally {
    try {
      db?.close();
    } catch {
      /* ignore */
    }
  }
}

function isPidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === "EPERM");
  }
}

/**
 * Returns `1..20` strictly when `codeOrName` represents a 1–4 digit personal profile (`0001`–`0020`).
 * Returns `0` for `10001`+, `0021`+, `0000`, UUIDs, or empty values.
 */
function parsePersonalProfileNumber(codeOrName) {
  const raw = String(codeOrName || "").trim().replace(/^#/, "");
  if (!raw || /^\d{5,}$/.test(raw)) return 0;
  let candidate = "";
  if (/^\d{1,4}$/.test(raw)) {
    candidate = raw;
  } else {
    const m = raw.match(/^(\d{1,4})(?:\D|$)/);
    if (!m) return 0;
    candidate = m[1];
  }
  const num = Number(candidate);
  if (!Number.isInteger(num) || num < 1 || num > 20) return 0;
  return num;
}

/**
 * Maps `0001`..`0020` -> `"10001"`..`"10020"`, or `""` for non-personal profiles.
 */
function toPersonalMirrorCode100xx(codeOrName) {
  const n = parsePersonalProfileNumber(codeOrName);
  if (!n) return "";
  return String(PERSONAL_MIRROR_OFFSET + n);
}

/**
 * Maps `"10001"`..`"10020"` -> `"0001"`..`"0020"`, or `""` otherwise.
 */
function fromPersonalMirrorCode100xx(codeOrName) {
  const raw = String(codeOrName || "").trim().replace(/^#/, "");
  const m = raw.match(/^(100(?:0[1-9]|1\d|20))(?:\D|$)/);
  if (!m) return "";
  const num = Number(m[1]) - PERSONAL_MIRROR_OFFSET;
  return num >= 1 && num <= 20 ? String(num).padStart(4, "0") : "";
}

function safeCopyFileSync(src, dest) {
  try {
    if (!src || !fs.existsSync(src)) return false;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    try {
      fs.copyFileSync(src, dest);
      return true;
    } catch {
      const buf = fs.readFileSync(src);
      fs.writeFileSync(dest, buf);
      return true;
    }
  } catch {
    return false;
  }
}

function isProfileDirLockedForMirrorWrite(userDataDir) {
  if (!userDataDir || !fs.existsSync(userDataDir)) return false;
  for (const lk of LOCK_NAMES) {
    if (fs.existsSync(path.join(userDataDir, lk))) return true;
  }
  const sc = readSidecarPid(userDataDir);
  if (sc?.pid && isPidAlive(Number(sc.pid))) return true;
  return false;
}

function copyMirrorSubdirCleanSync(srcDir, dstDir) {
  if (!srcDir || !fs.existsSync(srcDir)) return 0;
  let copied = 0;
  const walk = (sDir, dDir) => {
    let entries = [];
    try {
      entries = fs.readdirSync(sDir, { withFileTypes: true });
    } catch {
      return;
    }
    fs.mkdirSync(dDir, { recursive: true });
    for (const ent of entries) {
      if (ent.name === "LOCK" || ent.name.endsWith(".tmp")) continue;
      const sPath = path.join(sDir, ent.name);
      const dPath = path.join(dDir, ent.name);
      if (ent.isDirectory()) {
        walk(sPath, dPath);
      } else if (ent.isFile()) {
        if (safeCopyFileSync(sPath, dPath)) copied += 1;
      }
    }
  };
  try {
    if (fs.existsSync(dstDir)) {
      fs.rmSync(dstDir, { recursive: true, force: true });
    }
  } catch {
    /* ignore cleanup error */
  }
  walk(srcDir, dstDir);
  return copied;
}

function inspectSqliteGoogleAuthSignature(userDataDir, cookiesDbPath) {
  if (!cookiesDbPath || !isSqliteFileHeader(cookiesDbPath)) {
    return { hasAuth: false, sidSig: "" };
  }
  let hasAuth = false;
  let plainSidSig = "";
  try {
    const db = openGuardSqlite(cookiesDbPath, { readOnly: true, busyTimeoutMs: 1000 });
    try {
      const rows = db
        .prepare(
          "SELECT name, value FROM cookies WHERE host_key LIKE '%google.%' AND name IN ('SID','__Secure-1PSID','__Secure-3PSID')",
        )
        .all();
      hasAuth = Array.isArray(rows) && rows.length > 0;
      const plainSid = (Array.isArray(rows) ? rows : []).find(
        (r) => (r?.name === "SID" || r?.name === "__Secure-1PSID") && String(r?.value || "").trim(),
      );
      if (plainSid?.value) plainSidSig = String(plainSid.value).slice(0, 24);
    } finally {
      db.close();
    }
  } catch {
    return { hasAuth: false, sidSig: "" };
  }
  if (!hasAuth) return { hasAuth: false, sidSig: "" };
  if (plainSidSig) return { hasAuth: true, sidSig: plainSidSig };
  try {
    const { extractDecryptedCookiesFromProfileSqlite } = require("./profile-cookie-guard.cjs");
    const dec = extractDecryptedCookiesFromProfileSqlite(userDataDir);
    const hit = (Array.isArray(dec?.cookies) ? dec.cookies : []).find(
      (c) =>
        /(?:^|\.)google\./i.test(String(c?.domain || "")) &&
        (c?.name === "SID" || c?.name === "__Secure-1PSID") &&
        String(c?.value || "").trim(),
    );
    return { hasAuth: true, sidSig: hit?.value ? String(hit.value).slice(0, 24) : "" };
  } catch {
    return { hasAuth: true, sidSig: "" };
  }
}

/**
 * Clones browser state (Cookies, Local State, Preferences, Local Storage, IndexedDB) from
 * `srcUserDataDir` (`0001`–`0020`) to `dstUserDataDir` (`10001`–`10020`) when destination
 * cookies are missing, small/empty (`< 28 KB`), older (`> 5s`), smaller than source, or `force: true`.
 */
function cloneCookiesAndStorageToMirror100xx(
  srcUserDataDir,
  dstUserDataDir,
  {
    force = false,
    preserveGoogleAuth = undefined,
    preserveWorkspaceAuth = undefined,
    cloneSessionAndExtensions = undefined,
    independentMirror = undefined,
    allowBackupWhenSourceLocked = false,
  } = {},
) {
  if (!srcUserDataDir || !dstUserDataDir || !fs.existsSync(srcUserDataDir)) {
    return { synced: false, reason: "source_missing" };
  }
  if (isProfileDirLockedForMirrorWrite(dstUserDataDir)) {
    return { synced: false, reason: "destination_locked" };
  }

  const dstCookies = path.join(dstUserDataDir, "Default", "Network", "Cookies");
  const mirrorMetaPath = path.join(dstUserDataDir, MIRROR_SYNC_META_REL);
  let mirrorMeta = null;
  try {
    if (fs.existsSync(mirrorMetaPath)) {
      mirrorMeta = JSON.parse(fs.readFileSync(mirrorMetaPath, "utf8"));
    }
  } catch {
    mirrorMeta = null;
  }

  const effectivePreserveGoogleAuth =
    preserveGoogleAuth === undefined
      ? Boolean(mirrorMeta?.preserveGoogleAuth)
      : Boolean(preserveGoogleAuth);
  const effectivePreserveWorkspaceAuth =
    preserveWorkspaceAuth === undefined
      ? Boolean(mirrorMeta?.preserveWorkspaceAuth)
      : Boolean(preserveWorkspaceAuth);
  const effectiveCloneSessionAndExtensions =
    cloneSessionAndExtensions === undefined
      ? Boolean(mirrorMeta?.cloneSessionAndExtensions)
      : Boolean(cloneSessionAndExtensions);
  const effectiveIndependentMirror =
    independentMirror === undefined
      ? Boolean(mirrorMeta?.independentMirror)
      : Boolean(independentMirror);

  let dstStat = null;
  try {
    if (fs.existsSync(dstCookies)) dstStat = fs.statSync(dstCookies);
  } catch {
    dstStat = null;
  }
  if (effectiveIndependentMirror && !force && dstStat && dstStat.size >= 28672) {
    return {
      synced: false,
      reason: "destination_independent_mirror_preserved",
      dstBytes: dstStat.size,
      googleStripped: 0,
    };
  }

  const effectiveAllowBackupWhenSourceLocked = Boolean(allowBackupWhenSourceLocked);
  const srcLocked = isProfileDirLockedForMirrorWrite(srcUserDataDir);
  const srcCookies = path.join(srcUserDataDir, "Default", "Network", "Cookies");
  const srcBak = path.join(srcUserDataDir, "Default", "Network", "Cookies.last-good.bak");
  if (
    effectivePreserveGoogleAuth &&
    srcLocked &&
    !(effectiveAllowBackupWhenSourceLocked && fs.existsSync(srcBak))
  ) {
    return { synced: false, reason: "source_running_cannot_preserve_google_auth" };
  }
  const effectiveSrcCookies = srcLocked
    ? fs.existsSync(srcBak)
      ? srcBak
      : ""
    : fs.existsSync(srcCookies)
      ? srcCookies
      : fs.existsSync(srcBak)
        ? srcBak
        : "";
  if (!effectiveSrcCookies) {
    return { synced: false, reason: srcLocked ? "source_locked_no_backup" : "source_cookies_missing" };
  }

  let srcStat;
  try {
    srcStat = fs.statSync(effectiveSrcCookies);
  } catch {
    return { synced: false, reason: "source_unreadable" };
  }
  if (!srcStat || srcStat.size <= 0) {
    return { synced: false, reason: "source_cookies_empty" };
  }

  const hasValidMirrorMeta =
    mirrorMeta &&
    Number.isFinite(Number(mirrorMeta.srcBytes)) &&
    Number.isFinite(Number(mirrorMeta.srcMtimeMs));
  const sourceChangedSinceMirror = hasValidMirrorMeta
    ? srcStat.size > Number(mirrorMeta.srcBytes) || srcStat.mtimeMs > Number(mirrorMeta.srcMtimeMs) + 5000
    : !dstStat || srcStat.size > dstStat.size || srcStat.mtimeMs > dstStat.mtimeMs + 5000;

  const dstGoogleAuth = inspectSqliteGoogleAuthSignature(dstUserDataDir, dstCookies);
  const dstHasOwnGoogleAuth = Boolean(dstGoogleAuth.hasAuth);

  const needCookieSync = Boolean(
    force ||
      !dstStat ||
      dstStat.size < 28672 ||
      sourceChangedSinceMirror ||
      (effectivePreserveGoogleAuth && !srcLocked && !dstHasOwnGoogleAuth),
  );
  if (!needCookieSync) {
    // Preserve mirror's own signed-in Google session once cloned/initialized when no fresh clone is needed.
    return {
      synced: false,
      reason: "destination_up_to_date",
      srcBytes: srcStat.size,
      dstBytes: dstStat.size,
      googleStripped: 0,
    };
  }

  // Never let non-forced periodic/launch sync overwrite or strip a mirror that already holds
  // its own signed-in Google session (or an independent Google SID different from source).
  if (!force && dstHasOwnGoogleAuth) {
    if (!effectivePreserveGoogleAuth) {
      return {
        synced: false,
        reason: "destination_preserves_own_google_auth",
        srcBytes: srcStat.size,
        dstBytes: dstStat?.size || 0,
        googleStripped: 0,
      };
    }
    const srcGoogleAuth = inspectSqliteGoogleAuthSignature(srcUserDataDir, effectiveSrcCookies);
    if (
      mirrorMeta?.independentGoogleAuth === true ||
      (dstGoogleAuth.sidSig && srcGoogleAuth.sidSig && dstGoogleAuth.sidSig !== srcGoogleAuth.sidSig)
    ) {
      return {
        synced: false,
        reason: "destination_independent_google_auth_preserved",
        srcBytes: srcStat.size,
        dstBytes: dstStat?.size || 0,
        googleStripped: 0,
      };
    }
  }

  // Ensure healthy backup of unlocked personal profile before mirroring
  if (!srcLocked) {
    try {
      const { snapshotProfileCookiesIfHealthy } = require("./profile-cookie-guard.cjs");
      snapshotProfileCookiesIfHealthy(srcUserDataDir);
    } catch {
      /* non-fatal pre-mirror snapshot */
    }
  }

  fs.mkdirSync(path.join(dstUserDataDir, "Default", "Network"), { recursive: true });
  for (const rel of [
    "Local State",
    "Local State.last-good.bak",
    path.join("Default", "Preferences"),
    path.join("Default", "Secure Preferences"),
    path.join("Default", "DIPS"),
    path.join("Default", "Network", "Network Persistent State"),
    path.join("Default", "Network", "TransportSecurity"),
    path.join("Default", "Network", "Trust Tokens"),
  ]) {
    safeCopyFileSync(path.join(srcUserDataDir, rel), path.join(dstUserDataDir, rel));
  }

  let cookiesCopied = safeCopyFileSync(effectiveSrcCookies, dstCookies);
  let usedBackup = effectiveSrcCookies === srcBak;
  if (!cookiesCopied && effectiveSrcCookies === srcCookies && fs.existsSync(srcBak)) {
    cookiesCopied = safeCopyFileSync(srcBak, dstCookies);
    usedBackup = cookiesCopied;
  }
  if (!cookiesCopied) {
    return { synced: false, reason: "cookie_copy_failed" };
  }

  if (usedBackup) {
    const dstLocalState = path.join(dstUserDataDir, "Local State");
    const srcLocalStateBak = path.join(srcUserDataDir, "Local State.last-good.bak");
    if (!fs.existsSync(dstLocalState) && fs.existsSync(srcLocalStateBak)) {
      safeCopyFileSync(srcLocalStateBak, dstLocalState);
    }
    for (const sideSuffix of ["-wal", "-shm", "-journal"]) {
      try {
        const sidePath = path.join(dstUserDataDir, "Default", "Network", `Cookies${sideSuffix}`);
        if (fs.existsSync(sidePath)) fs.unlinkSync(sidePath);
      } catch {
        /* ignore stale sidecar unlink error */
      }
    }
  } else {
    for (const sideSuffix of ["-wal", "-shm", "-journal"]) {
      safeCopyFileSync(
        path.join(srcUserDataDir, "Default", "Network", `Cookies${sideSuffix}`),
        path.join(dstUserDataDir, "Default", "Network", `Cookies${sideSuffix}`),
      );
    }
  }
  const googleStripRes = effectivePreserveGoogleAuth
    ? { strippedCount: 0, preservedGoogleAuth: true }
    : stripGoogleAuthCookiesFromMirrorSqlite(dstCookies);
  for (const staleRel of [
    path.join("Default", "Network", "Cookies.guard-meta.json"),
    path.join("Default", "Network", "Cookies.vault-hydrated.json"),
  ]) {
    try {
      const p = path.join(dstUserDataDir, staleRel);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    } catch {
      /* ignore */
    }
  }
  safeCopyFileSync(dstCookies, path.join(dstUserDataDir, "Default", "Network", "Cookies.last-good.bak"));
  try {
    fs.writeFileSync(
      mirrorMetaPath,
      JSON.stringify({
        srcBytes: srcStat.size,
        srcMtimeMs: Math.floor(srcStat.mtimeMs),
        googleStripped: googleStripRes.strippedCount,
        preserveGoogleAuth: effectivePreserveGoogleAuth,
        preserveWorkspaceAuth: effectivePreserveWorkspaceAuth,
        cloneSessionAndExtensions: effectiveCloneSessionAndExtensions,
        independentMirror: effectiveIndependentMirror,
        syncedAt: new Date().toISOString(),
      }),
      "utf8",
    );
  } catch {
    /* ignore */
  }

  const lsCopied = syncLevelDbDirAtomic(
    path.join(srcUserDataDir, "Default", "Local Storage", "leveldb"),
    path.join(dstUserDataDir, "Default", "Local Storage", "leveldb"),
  );

  let idbCopied = 0;
  const srcIdbRoot = path.join(srcUserDataDir, "Default", "IndexedDB");
  if (fs.existsSync(srcIdbRoot)) {
    try {
      for (const ent of fs.readdirSync(srcIdbRoot, { withFileTypes: true })) {
        if (!ent.isDirectory() || !/(leveldb|blob)$/i.test(ent.name)) continue;
        if (!effectivePreserveWorkspaceAuth && isWorkspaceSupabaseOriginFolder(ent.name)) continue;
        idbCopied += syncLevelDbDirAtomic(
          path.join(srcIdbRoot, ent.name),
          path.join(dstUserDataDir, "Default", "IndexedDB", ent.name),
          { maxFileBytes: 8 * 1024 * 1024 },
        );
      }
    } catch {
      /* ignore indexeddb errors */
    }
  }

  let extAndSessionCopied = 0;
  if (effectiveCloneSessionAndExtensions) {
    if (
      safeCopyFileSync(
        path.join(srcUserDataDir, "Default", "Extension Cookies"),
        path.join(dstUserDataDir, "Default", "Extension Cookies"),
      )
    ) {
      extAndSessionCopied += 1;
    }
    for (const relSub of [
      "Session Storage",
      "WebStorage",
      "Extension State",
      "Local Extension Settings",
      "Sync Extension Settings",
    ]) {
      extAndSessionCopied += copyMirrorSubdirCleanSync(
        path.join(srcUserDataDir, "Default", relSub),
        path.join(dstUserDataDir, "Default", relSub),
      );
    }
  }

  return {
    synced: true,
    usedBackup,
    srcBytes: srcStat.size,
    dstBytesBefore: dstStat?.size || 0,
    googleStripped: googleStripRes.strippedCount,
    preserveGoogleAuth: effectivePreserveGoogleAuth,
    preserveWorkspaceAuth: effectivePreserveWorkspaceAuth,
    cloneSessionAndExtensions: effectiveCloneSessionAndExtensions,
    lsCopied,
    idbCopied,
    extAndSessionCopied,
  };
}

function findOrCreateMirrorProfile(profileService, srcProfile, mirrorCode) {
  if (!profileService || !mirrorCode) return null;
  let mirror =
    (typeof profileService.findProfileByName === "function"
      ? profileService.findProfileByName(mirrorCode)
      : null) ||
    (typeof profileService.resolveProfileForLaunch === "function"
      ? profileService.resolveProfileForLaunch({ id: mirrorCode, name: mirrorCode })
      : null);
  if (!mirror && typeof profileService.createProfile === "function") {
    const srcNum = fromPersonalMirrorCode100xx(mirrorCode) || String(mirrorCode).slice(-4);
    mirror = profileService.createProfile({
      name: mirrorCode,
      groupId: srcProfile?.groupId || "default",
      proxy: srcProfile?.proxy || "",
      staticIp: Boolean(srcProfile?.staticIp),
      platform: srcProfile?.platform || "windows",
      timezone: srcProfile?.timezone || "",
      locale: srcProfile?.locale || "",
      ...(Number.isFinite(Number(srcProfile?.fingerprintSeed))
        ? { fingerprintSeed: Math.floor(Number(srcProfile.fingerprintSeed)) }
        : {}),
      note: `Agent Headless Mirror of #${srcNum} (Auto Cookie Sync)`,
    });
  } else if (
    mirror?.id &&
    typeof profileService.updateProfile === "function" &&
    Number.isFinite(Number(srcProfile?.fingerprintSeed)) &&
    Number(mirror.fingerprintSeed) !== Math.floor(Number(srcProfile.fingerprintSeed))
  ) {
    try {
      mirror =
        profileService.updateProfile(mirror.id, {
          fingerprintSeed: Math.floor(Number(srcProfile.fingerprintSeed)),
        }) || mirror;
    } catch {
      /* ignore fingerprint sync error */
    }
  }
  return mirror || null;
}

/**
 * When `isAgentOrHeadless` is true and the target profile is in `0001`–`0020`, redirects
 * execution onto its mirror `10001`–`10020` and clones cookies if missing/stale.
 */
function resolveAgentPersonalMirrorProfile({
  profileService,
  userDataRoot = "",
  profile = null,
  id = "",
  name = "",
  isAgentOrHeadless = false,
  forceCookieSync = false,
  preserveGoogleAuth = undefined,
  preserveWorkspaceAuth = undefined,
  cloneSessionAndExtensions = undefined,
  independentMirror = undefined,
} = {}) {
  const srcProfile =
    profile ||
    (id && typeof profileService?.getProfile === "function" ? profileService.getProfile(id) : null) ||
    (typeof profileService?.resolveProfileForLaunch === "function"
      ? profileService.resolveProfileForLaunch({ id, name })
      : null);

  if (!isAgentOrHeadless) {
    return { redirected: false, profile: srcProfile };
  }

  const mirrorCode = toPersonalMirrorCode100xx(srcProfile?.name || name || id);
  if (!mirrorCode) {
    return { redirected: false, profile: srcProfile };
  }

  const mirrorProfile = findOrCreateMirrorProfile(profileService, srcProfile, mirrorCode);
  if (!mirrorProfile || !mirrorProfile.id) {
    return { redirected: false, profile: srcProfile };
  }

  const resolvedRoot =
    typeof userDataRoot === "function"
      ? userDataRoot()
      : String(userDataRoot || process.env.STEALTH_USER_DATA || "D:\\StealthBrowser");

  let cookieSync = { synced: false, reason: "no_dirs" };
  if (srcProfile?.id && resolvedRoot) {
    try {
      const srcDir = resolveProfileUserDataDir(resolvedRoot, srcProfile.id);
      const dstDir = resolveProfileUserDataDir(resolvedRoot, mirrorProfile.id);
      cookieSync = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, {
        force: forceCookieSync,
        ...(preserveGoogleAuth === undefined ? {} : { preserveGoogleAuth: Boolean(preserveGoogleAuth) }),
        ...(preserveWorkspaceAuth === undefined ? {} : { preserveWorkspaceAuth: Boolean(preserveWorkspaceAuth) }),
        ...(cloneSessionAndExtensions === undefined ? {} : { cloneSessionAndExtensions: Boolean(cloneSessionAndExtensions) }),
        ...(independentMirror === undefined ? {} : { independentMirror: Boolean(independentMirror) }),
      });
    } catch {
      /* ignore cookie clone errors */
    }
  }

  const effectiveProfile = {
    ...mirrorProfile,
    ...(srcProfile?.callerId ? { callerId: srcProfile.callerId } : {}),
    ...(srcProfile?.agentReason ? { agentReason: srcProfile.agentReason } : {}),
    ...(srcProfile?.supportChatProtected !== undefined ? { supportChatProtected: srcProfile.supportChatProtected } : {}),
    ...(srcProfile?.priority !== undefined ? { priority: srcProfile.priority } : {}),
    ...(srcProfile?.taskExempt !== undefined ? { taskExempt: srcProfile.taskExempt } : {}),
    headless: true,
    mirroredFromCode: fromPersonalMirrorCode100xx(mirrorCode),
    mirroredFromId: srcProfile?.id || undefined,
  };

  return {
    redirected: true,
    sourceCode: fromPersonalMirrorCode100xx(mirrorCode),
    mirrorCode,
    sourceProfile: srcProfile,
    profile: effectiveProfile,
    cookieSync,
  };
}

/**
 * Ensures all (or selected `codes`) `10001`–`10020` mirror profiles exist and clones up-to-date
 * cookies from `0001`–`0020`.
 */
function syncAllPersonalMirrors10001To10020({
  profileService,
  userDataRoot = "",
  force = false,
  preserveGoogleAuth = undefined,
  preserveWorkspaceAuth = undefined,
  cloneSessionAndExtensions = undefined,
  independentMirror = undefined,
  allowBackupWhenSourceLocked = false,
  codes = null,
} = {}) {
  const results = [];
  if (!profileService) return { ok: false, syncedCount: 0, results };
  const resolvedRoot =
    typeof userDataRoot === "function"
      ? userDataRoot()
      : String(userDataRoot || process.env.STEALTH_USER_DATA || "D:\\StealthBrowser");

  const codeFilter =
    Array.isArray(codes) && codes.length > 0
      ? new Set(codes.map((c) => parsePersonalProfileNumber(c)).filter((n) => n >= 1 && n <= 20))
      : null;

  let syncedCount = 0;
  for (let i = 1; i <= 20; i += 1) {
    if (codeFilter && !codeFilter.has(i)) continue;
    const srcCode = String(i).padStart(4, "0");
    const dstCode = String(PERSONAL_MIRROR_OFFSET + i);
    const srcProfile =
      (typeof profileService.findProfileByName === "function"
        ? profileService.findProfileByName(srcCode)
        : null) ||
      (typeof profileService.resolveProfileForLaunch === "function"
        ? profileService.resolveProfileForLaunch({ id: srcCode, name: srcCode })
        : null);
    if (!srcProfile?.id) {
      results.push({ srcCode, dstCode, ok: false, reason: "source_profile_not_found" });
      continue;
    }
    const mirrorProfile = findOrCreateMirrorProfile(profileService, srcProfile, dstCode);
    if (!mirrorProfile?.id) {
      results.push({ srcCode, dstCode, ok: false, reason: "mirror_create_failed" });
      continue;
    }
    const srcDir = resolveProfileUserDataDir(resolvedRoot, srcProfile.id);
    const dstDir = resolveProfileUserDataDir(resolvedRoot, mirrorProfile.id);
    const syncRes = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, {
      force,
      ...(preserveGoogleAuth === undefined ? {} : { preserveGoogleAuth: Boolean(preserveGoogleAuth) }),
      ...(preserveWorkspaceAuth === undefined ? {} : { preserveWorkspaceAuth: Boolean(preserveWorkspaceAuth) }),
      ...(cloneSessionAndExtensions === undefined ? {} : { cloneSessionAndExtensions: Boolean(cloneSessionAndExtensions) }),
      ...(independentMirror === undefined ? {} : { independentMirror: Boolean(independentMirror) }),
      ...(allowBackupWhenSourceLocked ? { allowBackupWhenSourceLocked: true } : {}),
    });
    if (syncRes.synced) syncedCount += 1;
    const effectiveMetaPreserve =
      preserveGoogleAuth === undefined ? !Number(syncRes.googleStripped || 0) && Boolean(syncRes.synced) : Boolean(preserveGoogleAuth);
    results.push({ srcCode, dstCode, ok: true, srcId: srcProfile.id, dstId: mirrorProfile.id, preserveGoogleAuth: effectiveMetaPreserve, ...syncRes });
  }
  return { ok: true, syncedCount, results };
}

/**
 * Purges residual Infi workspace IndexedDB origin folders and stale Local Storage backups
 * from an existing unlocked `10001`–`10020` mirror directory without touching non-workspace
 * browser state (e.g. Google/Claude/Facebook).
 */
function purgeMirrorWorkspaceAuthDir(mirrorUserDataDir) {
  if (!mirrorUserDataDir || !fs.existsSync(mirrorUserDataDir)) {
    return { purged: false, reason: "dir_missing", removedIdbDirs: 0, removedIdbNames: [] };
  }
  if (isProfileDirLockedForMirrorWrite(mirrorUserDataDir)) {
    return { purged: false, reason: "profile_locked", removedIdbDirs: 0, removedIdbNames: [] };
  }
  const removedIdbNames = [];
  const idbRoot = path.join(mirrorUserDataDir, "Default", "IndexedDB");
  if (fs.existsSync(idbRoot)) {
    for (const ent of fs.readdirSync(idbRoot, { withFileTypes: true })) {
      if (!ent.isDirectory() || !isWorkspaceSupabaseOriginFolder(ent.name)) continue;
      try {
        fs.rmSync(path.join(idbRoot, ent.name), { recursive: true, force: true });
        removedIdbNames.push(ent.name);
      } catch {
        /* ignore locked/in-use subfolder */
      }
    }
  }
  const lsBak = path.join(mirrorUserDataDir, "Default", "Local Storage", "leveldb.bak");
  if (fs.existsSync(lsBak)) {
    try {
      fs.rmSync(lsBak, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
  return {
    purged: true,
    removedIdbDirs: removedIdbNames.length,
    removedIdbNames,
  };
}

function purgeAllPersonalMirrorsWorkspaceAuth({ profileService, userDataRoot = "", codes = null } = {}) {
  const results = [];
  if (!profileService) return { ok: false, purgedCount: 0, removedIdbDirsTotal: 0, results };
  const resolvedRoot =
    typeof userDataRoot === "function"
      ? userDataRoot()
      : String(userDataRoot || process.env.STEALTH_USER_DATA || "D:\\StealthBrowser");

  const codeFilter =
    Array.isArray(codes) && codes.length > 0
      ? new Set(codes.map((c) => parsePersonalProfileNumber(c)).filter((n) => n >= 1 && n <= 20))
      : null;

  let purgedCount = 0;
  let removedIdbDirsTotal = 0;
  for (let i = 1; i <= 20; i += 1) {
    if (codeFilter && !codeFilter.has(i)) continue;
    const dstCode = String(PERSONAL_MIRROR_OFFSET + i);
    const mirrorProfile =
      (typeof profileService.findProfileByName === "function"
        ? profileService.findProfileByName(dstCode)
        : null) ||
      (typeof profileService.resolveProfileForLaunch === "function"
        ? profileService.resolveProfileForLaunch({ id: dstCode, name: dstCode })
        : null);
    if (!mirrorProfile?.id) continue;
    const dstDir = resolveProfileUserDataDir(resolvedRoot, mirrorProfile.id);
    const out = purgeMirrorWorkspaceAuthDir(dstDir);
    if (out.purged) purgedCount += 1;
    removedIdbDirsTotal += out.removedIdbDirs;
    results.push({ dstCode, dstId: mirrorProfile.id, ...out });
  }
  return { ok: true, purgedCount, removedIdbDirsTotal, results };
}

module.exports = {
  PERSONAL_MIRROR_OFFSET,
  GOOGLE_MIRROR_AUTH_COOKIE_NAMES,
  parsePersonalProfileNumber,
  toPersonalMirrorCode100xx,
  fromPersonalMirrorCode100xx,
  isWorkspaceSupabaseOriginFolder,
  installMirrorSupabaseStorageIsolation,
  purgeMirrorWorkspaceAuthDir,
  purgeAllPersonalMirrorsWorkspaceAuth,
  stripGoogleAuthCookiesFromMirrorSqlite,
  cloneCookiesAndStorageToMirror100xx,
  resolveAgentPersonalMirrorProfile,
  syncAllPersonalMirrors10001To10020,
};
