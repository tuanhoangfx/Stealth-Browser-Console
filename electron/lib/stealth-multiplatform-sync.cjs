"use strict";

/**
 * Multi-Platform Cookie & Session Status Synchronizer (`P0003` <-> `P0020` & Ecosystem Vaults).
 *
 * Implements:
 *   1. Change-Only Ecosystem Vault Sync (`ok 3`):
 *      Inspects live `context.cookies()` (in-memory plaintext) when a user or agent logs in on P0003,
 *      compares the primary session token (`c_user`, `SID`, `RPSSecAuth`, `sessionid`, `sessionKey`, etc.)
 *      against `Tool/P0002-Social-Hub/data/*-cookie-vault.json`, and writes to disk ONLY when a new login
 *      or changed session token is detected (0 redundant disk writes).
 *   2. Automatic Multi-Platform Login Status Sync (`P0003` -> `P0020` `twofa_accounts.stealth_snapshot` — `ok 1`):
 *      Detects authenticated cookies across Mail (`Gmail`, `Outlook`), Social (`Facebook`, `TikTok`, `YouTube`),
 *      and 45+ Web Services (`ChatGPT`, `Claude`, `Cursor`, `CapCut`, `ElevenLabs`, `Grok`, `Google One`, etc.)
 *      both live on navigation settle and on profile close, patching `twofa_accounts` ONLY when `stealth_snapshot.status`
 *      differs from actual cookie state (while preserving `challenged` / checkpoint states when signed out).
 *   3. Full Disk -> P0020 Reconciler (`ok 2`):
 *      Scans all profile SQLite `Default/Network/Cookies` databases on disk and reconciles all `twofa_accounts`
 *      rows in P0020 (including healing stale `running` or `unknown` rows).
 */

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { openGuardSqlite } = require("./profile-cookie-guard.cjs");
const {
  resolveVaultConfig,
  resolveScopedVaultUserId,
} = require("./twofa-vault-bridge.cjs");
const vaultUserScope = require("./vault-user-scope.cjs");

// Hot-reload propagation: when api-routes.cjs evicts stealth-multiplatform-sync.cjs from require.cache,
// also evict ./multiplatform-sync/*.cjs sub-modules so fresh code loads coherently.
if (globalThis._p0003MultiplatformSyncLoadedOnce) {
  const subPrefix = path.join(__dirname, "multiplatform-sync") + path.sep;
  for (const ck of Object.keys(require.cache)) {
    if (ck.startsWith(subPrefix)) {
      delete require.cache[ck];
    }
  }
}
globalThis._p0003MultiplatformSyncLoadedOnce = true;

const {
  onStealthLiveSyncEvent,
  emitStealthLiveSyncEvent,
  SERVICE_COOKIE_MATCHERS,
  resolveServiceMatcher,
  readProfileSpaStorageSummary,
  matchServiceSpaStorage,
  isProfileStorageModifiedWithinHours,
  normalizeComparableEmail,
  areComparableEmailsEqual,
  buildMailCookieTelemetryMetadata,
  resolveServicePasswordEcosystem,
  canPropagatePasswordBetweenServices,
} = require("./multiplatform-sync/service-cookie-matchers.cjs");

const {
  fetchLiveCdpCookiesByPort,
  setLiveCdpCookiesByPort,
  fetchLiveCdpPageTargetsByPort,
  autoSkipGoogleSpeedbumpTargets,
  autoHealCompletedGoogleChallengeTabs,
  isAuthenticatedFacebookAppUrl,
  isAuthenticatedTikTokAppUrl,
  autoHealCompletedSocialChallengeTabs,
  classifyFacebookLiveCdpTargets,
  isGoogleFamilyService,
  GOOGLE_RESTRICTION_ID_MAP,
  resolveGoogleRestrictionInfo,
  resolveGoogleRestrictionTargetServices,
  doesGoogleTargetRestrictionApplyToService,
  isAuthenticatedGoogleAppUrl,
  classifyGoogleLiveCdpTargets,
  REVOKED_GOOGLE_AUTH_COOKIE_NAMES,
  purgeRevokedGoogleAuthCookiesForProfile,
  isMicrosoftFamilyService,
  isAuthenticatedMicrosoftAppUrl,
  classifyMicrosoftLiveCdpTargets,
  autoHealCompletedMicrosoftChallengeTabs,
  REVOKED_MICROSOFT_AUTH_COOKIE_NAMES,
  purgeRevokedMicrosoftAuthCookiesForProfile,
  classifyClaudeLiveCdpTargets,
} = require("./multiplatform-sync/live-cdp-targets.cjs");

const {
  verifyFacebookCookiesLiveViaHttp,
  verifyTikTokCookiesLiveViaHttp,
  verifyGoogleCookiesLiveViaHttp,
  verifyMicrosoftCookiesLiveViaHttp,
  verifyTwitterCookiesLiveViaHttp,
  verifyInstagramCookiesLiveViaHttp,
  verifyClaudeCookiesLiveViaHttp,
  verifyAdobeCookiesLiveViaHttp,
} = require("./multiplatform-sync/http-cookie-verifiers.cjs");

const {
  resolveProfileDpapiMasterKey,
  decryptChromiumCookieValue,
  matchServiceCookiePairs,
  readProfileDiskCookiePairs,
} = require("./multiplatform-sync/disk-sqlite-cookies.cjs");

const {
  syncLiveCdpCookiesToVaultIfChanged,
  syncLiveContextCookiesToVaultIfChanged,
} = require("./multiplatform-sync/cookie-vault-sync.cjs");

const {
  isTwitterFamilyService,
  discoverAndAutoBindUnassignedP0020Rows,
  verifyRowPlatformAndAiSession,
} = require("./multiplatform-sync/p0020-row-verifier.cjs");

const {
  STALE_NON_LOGGED_IN_SPECIFIC_LABELS,
  NON_OVERRIDABLE_RESTRICTED_RESULT_CODES,
  isFacebookRowInCheckpointOrDisabled,
  hasPlanDowngradeErrorLock,
  shouldPreserveChallengedState,
  normalizeFacebookDobToDdMmYyyy,
  extractFacebookBirthdayFromAboutText,
  buildP0020RowSnapshotAndPatch,
  mergePreserveNewerForwardingSnapshot,
} = require("./multiplatform-sync/p0020-snapshot-builder.cjs");

const {
  markStealthProfileLaunchWindowState,
  resolveStealthRowLaunchLogDecision,
  formatStealthSessionLogMessage,
  filterActivityTargetRowsOnProfile,
  appendStealthSessionLogToP0020Row,
  syncProfileActivityLogToP0020Rows,
  syncProfileWindowLiveCdpStateToP0020,
} = require("./multiplatform-sync/session-activity-logs.cjs");

const {
  healStaleRunningP0020Rows,
  reconcileAllProfilesDiskCookiesToP0020,
  healStaleChallengedAndErrorP0020Rows,
  startStaleRunningP0020Healer,
  hydrateProfileCookiesFromP0020Vault,
} = require("./multiplatform-sync/p0020-fleet-healers.cjs");

let _diskInspectWorker = null;
let _diskInspectWorkerDisabled = false;
let _diskInspectReqSeq = 0;
const _diskInspectPending = new Map();
if (globalThis._p0003DiskInspectWorker) {
  try {
    void globalThis._p0003DiskInspectWorker.terminate();
  } catch {
    /* ignore */
  }
  globalThis._p0003DiskInspectWorker = null;
}

/**
 * Offloads synchronous SQLite `DatabaseSync` (`Default/Network/Cookies`) and LevelDB (`Default/Local Storage/leveldb`)
 * disk inspection out of the Electron Main Thread (`ok 1`) so closing 40 headless browsers never blocks UI or `:3999`.
 */
function runDiskInspectInElectronWorker({ userDataDir, profileCode, needCookies = false, needSpa = true }) {
  const { Worker, isMainThread } = require("node:worker_threads");
  if (!process.versions?.electron || !isMainThread || _diskInspectWorkerDisabled) {
    return null;
  }
  try {
    if (!_diskInspectWorker) {
      let spawnedOk = false;
      const workerCode = `
        const { parentPort } = require("node:worker_threads");
        const guardMod = require(${JSON.stringify(path.join(__dirname, "profile-cookie-guard.cjs"))});
        const syncMod = require(${JSON.stringify(path.join(__dirname, "stealth-multiplatform-sync.cjs"))});
        parentPort.on("message", (msg) => {
          const { id, userDataDir, profileCode, needCookies, needSpa } = msg || {};
          try {
            let decrypted = null;
            let disk = null;
            if (needCookies && userDataDir) {
              decrypted = guardMod.extractDecryptedCookiesFromProfileSqlite(userDataDir);
              if (!decrypted?.ok || !decrypted?.cookies?.length) {
                disk = syncMod.readProfileDiskCookiePairs(userDataDir, { profileCode });
              }
            }
            const spaSummary = needSpa && userDataDir ? syncMod.readProfileSpaStorageSummary(userDataDir) : null;
            parentPort.postMessage({ id, ok: true, decrypted, disk, spaSummary });
          } catch (err) {
            parentPort.postMessage({ id, ok: false, error: err?.message || String(err) });
          }
        });
      `;
      _diskInspectWorker = new Worker(workerCode, { eval: true });
      globalThis._p0003DiskInspectWorker = _diskInspectWorker;
      if (typeof _diskInspectWorker.unref === "function") _diskInspectWorker.unref();
      _diskInspectWorker.on("message", (res) => {
        spawnedOk = true;
        const cb = _diskInspectPending.get(res?.id);
        if (cb) {
          _diskInspectPending.delete(res.id);
          cb(res);
        }
      });
      _diskInspectWorker.on("error", () => {
        if (!spawnedOk) _diskInspectWorkerDisabled = true;
        _diskInspectWorker = null;
        for (const [, cb] of _diskInspectPending.entries()) cb({ ok: false });
        _diskInspectPending.clear();
      });
      _diskInspectWorker.on("exit", (code) => {
        if (!spawnedOk && code !== 0) _diskInspectWorkerDisabled = true;
        _diskInspectWorker = null;
        for (const [, cb] of _diskInspectPending.entries()) cb({ ok: false });
        _diskInspectPending.clear();
      });
    }
    const id = (_diskInspectReqSeq = (_diskInspectReqSeq + 1) >>> 0);
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (_diskInspectPending.has(id)) {
          _diskInspectPending.delete(id);
          resolve(null);
        }
      }, 6000);
      if (typeof timer.unref === "function") timer.unref();
      _diskInspectPending.set(id, (res) => {
        clearTimeout(timer);
        resolve(res?.ok ? res : null);
      });
      _diskInspectWorker.postMessage({ id, userDataDir, profileCode, needCookies, needSpa });
    });
  } catch {
    return null;
  }
}

/**
 * Proposal 1 (`ok 1`):
 * Synchronizes a single profile's actual cookie auth status across all platforms (`Mail`, `Facebook`,
 * `TikTok`, `Services`) to P0020 `twofa_accounts` (`browser = profileCode`), patching ONLY rows whose
 * `stealth_snapshot.status` differs from reality.
 */
async function syncProfilePlatformsToP0020IfChanged({
  userDataDir = "",
  profileCode = "",
  profileId = "",
  cookiePairs = null,
  source = "p0003_session_sync",
  liveCdp = false,
  debugPort = 0,
} = {}) {
  if (!liveCdp && userDataDir && /[\\/]p0003-agent-shadow[\\/]/i.test(String(userDataDir))) {
    const primaryCandidate = String(userDataDir).replace(/[\\/]p0003-agent-shadow(?=[\\/])/i, "");
    if (fs.existsSync(path.join(primaryCandidate, "Default"))) {
      userDataDir = primaryCandidate;
    }
  }
  const isCloseSource = !liveCdp && Boolean(userDataDir) && /(_close|_close_sync|_post_close)$/.test(String(source || ""));
  if (isCloseSource) {
    const closeProfileCode = String(profileCode || "").trim().padStart(4, "0");
    const t = setTimeout(() => {
      try {
        const { trimClosedProfileDisposableCacheAsync } = require("./profile-chrome-cleanup.cjs");
        void trimClosedProfileDisposableCacheAsync(userDataDir, { profileCode }).catch(() => undefined);
      } catch {
        /* ignore */
      }
      // On close for non-ephemeral/non-customer profiles: repair structural SQLite hygiene issues if present,
      // refresh Cookies.last-good.bak whenever Cookies advanced (>60s) or backup/meta/Local State backup is missing,
      // and rotate native slot-latest when stale. Existing healthy backups remain protected against wiped DBs.
      try {
        if (!/^[89]\d{3}$/.test(closeProfileCode)) {
          const {
            healDirtySqliteAfterCloseIfNeeded,
            snapshotProfileCookiesIfHealthy,
            refreshNativeBackupSlotIfStale,
          } = require("./profile-cookie-guard.cjs");
          const { isProfileDirectoryLocked } = require("./native-session-backup.cjs");
          if (!isProfileDirectoryLocked(userDataDir)) {
            healDirtySqliteAfterCloseIfNeeded(userDataDir, { cleanBackupToo: true });
          }
          const ckFile = path.join(userDataDir, "Default", "Network", "Cookies");
          const bakFile = path.join(userDataDir, "Default", "Network", "Cookies.last-good.bak");
          const metaFile = path.join(userDataDir, "Default", "Network", "Cookies.guard-meta.json");
          const lsBakFile = path.join(userDataDir, "Local State.last-good.bak");
          const ckExists = fs.existsSync(ckFile);
          const bakExists = fs.existsSync(bakFile);
          const needsRefresh =
            ckExists &&
            (!bakExists ||
              !fs.existsSync(metaFile) ||
              !fs.existsSync(lsBakFile) ||
              fs.statSync(ckFile).mtimeMs > fs.statSync(bakFile).mtimeMs + 60_000);
          if (needsRefresh) {
            snapshotProfileCookiesIfHealthy(userDataDir);
          }
          if (/^\d{4,}$/.test(closeProfileCode)) {
            refreshNativeBackupSlotIfStale(userDataDir, closeProfileCode);
          }
        }
      } catch {
        /* ignore */
      }
    }, 1500);
    if (typeof t.unref === "function") t.unref();
  }
  const code = String(profileCode || "").trim().padStart(4, "0");
  if (!/^\d{4}$/.test(code)) {
    return { ok: false, reason: "invalid_profile_code", patchedCount: 0, rows: [] };
  }
  // Ephemeral Agent Pool (`9000`–`9999` / `9xxx`): User stores zero persistent data in 9xxx; skip P0020 sync
  if (/^9\d{3}$/.test(code)) {
    return { ok: true, skipped: "ephemeral_agent_pool_9xxx", patchedCount: 0, checkedRows: 0, rows: [] };
  }

  let pairs = Array.isArray(cookiePairs) ? cookiePairs : null;
  let precomputedSpaSummary = undefined;
  if (!(Number(debugPort) > 0) && userDataDir) {
    try {
      const scPath = path.join(userDataDir, "stealth-pid.json");
      if (fs.existsSync(scPath)) {
        const sc = JSON.parse(fs.readFileSync(scPath, "utf8")) || {};
        const scPid = Number(sc.pid || 0);
        const scPort = Number(sc.debugPort || 0);
        if (scPort > 0) {
          let pidAlive = true;
          if (scPid > 0) {
            try {
              process.kill(scPid, 0);
            } catch {
              pidAlive = false;
            }
          }
          if (pidAlive) {
            debugPort = scPort;
          }
        }
      }
    } catch {
      /* ignore sidecar parse error */
    }
  }
  if (Number(debugPort) > 0 && (!pairs || !pairs.some((p) => p && p.value))) {
    try {
      const liveCdpRes = await fetchLiveCdpCookiesByPort(Number(debugPort));
      if (liveCdpRes?.ok && Array.isArray(liveCdpRes.cookies) && liveCdpRes.cookies.length > 0) {
        pairs = liveCdpRes.cookies;
        liveCdp = true;
        await syncLiveCdpCookiesToVaultIfChanged(liveCdpRes.cookies, {
          profileCode: code,
          debugPort: Number(debugPort),
          userDataDir,
        });
      }
    } catch {
      /* fall back to SQLite below */
    }
  }
  const needDiskCookies = !liveCdp && Boolean(userDataDir) && (!pairs || !pairs.some((p) => p && p.value));
  if (needDiskCookies && process.versions?.electron) {
    const workerRes = await runDiskInspectInElectronWorker({
      userDataDir,
      profileCode: code,
      needCookies: true,
      needSpa: false,
    });
    if (workerRes) {
      if (workerRes.spaSummary) {
        precomputedSpaSummary = workerRes.spaSummary;
      }
      if (workerRes.decrypted?.ok && Array.isArray(workerRes.decrypted.cookies) && workerRes.decrypted.cookies.length > 0) {
        pairs = workerRes.decrypted.cookies;
        await syncLiveCdpCookiesToVaultIfChanged(workerRes.decrypted.cookies, {
          profileCode: code,
          userDataDir,
        });
      } else if (workerRes.disk) {
        if (!workerRes.disk.ok) return { ok: false, reason: "sqlite_locked", patchedCount: 0, rows: [] };
        pairs = workerRes.disk.pairs;
      }
    }
  }
  if (!liveCdp && Boolean(userDataDir) && (!pairs || !pairs.some((p) => p && p.value))) {
    try {
      const { extractDecryptedCookiesFromProfileSqlite } = require("./profile-cookie-guard.cjs");
      const decrypted = extractDecryptedCookiesFromProfileSqlite(userDataDir);
      if (decrypted.ok && decrypted.cookies.length > 0) {
        pairs = decrypted.cookies;
        await syncLiveCdpCookiesToVaultIfChanged(decrypted.cookies, {
          profileCode: code,
          userDataDir,
          fromStaticDisk: true,
        });
      }
    } catch {
      /* fall back to readProfileDiskCookiePairs below */
    }
  }
  if (!pairs) {
    const disk = readProfileDiskCookiePairs(userDataDir, { profileCode: code });
    if (!disk.ok) return { ok: false, reason: "sqlite_locked", patchedCount: 0, rows: [] };
    pairs = disk.pairs;
  }

  let cfg;
  let userId;
  try {
    cfg = resolveVaultConfig();
    const scoped = await resolveScopedVaultUserId();
    userId = scoped.userId;
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : String(err), patchedCount: 0, rows: [] };
  }
  if (!cfg?.url || !cfg?.key || !userId) {
    return { ok: false, reason: "missing_vault_config", patchedCount: 0, rows: [] };
  }

  const headers = {
    apikey: cfg.key,
    Authorization: `Bearer ${cfg.key}`,
    "Content-Type": "application/json",
  };

  const isDevScope =
    typeof vaultUserScope.isVaultDevScope === "function" ? Boolean(vaultUserScope.isVaultDevScope()) : false;
  const variants = [...new Set([code, String(Number(code))])];
  const inClause = variants.map((v) => `"${v}"`).join(",");
  const selectCols =
    "id,user_id,service,account,browser,status,stealth_status,password,mail_youtube_api_v3,mail_cloud,note,log_tip_message,plan_package,quota_status,quota_enrolled_at,quota_snapshot,stealth_snapshot,stealth_cookies,created_at,service_uid,fb_display_name,fb_country,mail_state,mail_create_date,tt_username,tt_country";
  const queryUrl = `${cfg.url}/rest/v1/twofa_accounts?select=${selectCols}&user_id=eq.${encodeURIComponent(userId)}&deleted_at=is.null&browser=in.(${encodeURIComponent(inClause)})&limit=100`;

  let rows = [];
  try {
    const res = await fetch(queryUrl, { headers, signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { ok: false, reason: `http_${res.status}`, patchedCount: 0, rows: [] };
    rows = await res.json();
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : String(err), patchedCount: 0, rows: [] };
  }
  if (!Array.isArray(rows)) rows = [];

  // Auto-match unassigned (`browser` empty/null) Facebook UID (`c_user`) logged in on this profile.
  // Never hijack or move a Facebook row that already has a non-empty `browser` assigned to another profile
  // (prevents ping-pong when 2 profiles hold cookies for the same UID).
  const liveFbCUser = Array.isArray(pairs)
    ? String(
        pairs.find(
          (c) =>
            c &&
            String(c.domain || c.host_key || "").toLowerCase().includes("facebook.com") &&
            c.name === "c_user" &&
            /^\d{6,20}$/.test(String(c.value || "").trim()) &&
            String(c.value || "").trim() !== "disk_verified_sqlite",
        )?.value || "",
      ).trim()
    : "";
  const liveFbHasPlaintextXs =
    Boolean(liveFbCUser) &&
    Array.isArray(pairs) &&
    pairs.some(
      (c) =>
        c &&
        String(c.domain || c.host_key || "").toLowerCase().includes("facebook.com") &&
        c.name === "xs" &&
        String(c.value || "").trim().length > 5 &&
        String(c.value || "").trim() !== "disk_verified_sqlite",
    );
  await resolveAndDedupeFacebookRowsForProfileSync({
    rows,
    cfg,
    headers,
    selectCols,
    userId,
    code,
    inClause,
    liveFbCUser,
    liveFbHasPlaintextXs,
    isDevScope,
    pairs,
  });

  const hasAnyPlaintextPrimaryPlatformCookie =
    Array.isArray(pairs) &&
    pairs.some(
      (c) =>
        c &&
        c.value &&
        String(c.value).trim() !== "disk_verified_sqlite" &&
        (c.name === "SID" ||
          c.name === "__Secure-1PSID" ||
          c.name === "SAPISID" ||
          c.name === "RPSSecAuth" ||
          c.name === "MSPAuth" ||
          c.name === "__Host-MSAAUTH" ||
          c.name === "__Host-MSAAUTHP" ||
          c.name === "ESTSAUTH" ||
          c.name === "WLSSC" ||
          c.name === "sessionid" ||
          c.name === "sessionid_ss" ||
          c.name === "sid_tt" ||
          c.name === "auth_token" ||
          c.name === "__Secure-next-auth.session-token" ||
          c.name === "next-auth.session-token" ||
          c.name === "sessionKey" ||
          c.name === "WorkosCursorSessionToken" ||
          c.name === "sso"),
    );
  if (rows.length === 0 && !hasAnyPlaintextPrimaryPlatformCookie && !userDataDir) {
    return { ok: true, patchedCount: 0, checkedRows: 0, loggedInServices: [], patchedServices: [], rows: [] };
  }

  const nowIso = new Date().toISOString();
  let patchedCount = 0;
  let newlyLoggedInMail = false;
  let activeMailLoggedIn = false;
  const loggedInServicesSet = new Set();
  const patchedServicesSet = new Set();
  const pendingSsoServiceRows = [];
  let spaSummary = precomputedSpaSummary;
  const hasSpaCandidateRow = rows.some((r) =>
    /^(elevenlabs|adobe|higgsfield|discord|leonardo ai|runway|topview|vidiq|telegram)$/i.test(
      String(r?.service || "").trim(),
    ),
  );
  if (spaSummary === undefined) {
    if (!hasSpaCandidateRow || !userDataDir) {
      spaSummary = null;
    } else if (process.versions?.electron) {
      const workerSpa = await runDiskInspectInElectronWorker({
        userDataDir,
        profileCode: code,
        needCookies: false,
        needSpa: true,
      });
      spaSummary = workerSpa ? workerSpa.spaSummary : readProfileSpaStorageSummary(userDataDir);
    } else {
      spaSummary = readProfileSpaStorageSummary(userDataDir);
    }
  }
  const resolvedRows = [];
  const cleanDebugPort = Number.isFinite(Number(debugPort)) && Number(debugPort) > 0 ? Number(debugPort) : 0;
  const isLiveWindow = Boolean(liveCdp && cleanDebugPort > 0);
  if (isLiveWindow) markStealthProfileLaunchWindowState(code, true);
  const isPassiveUserLiveSync =
    source === "p0003_live_nav" || source === "p0003_focus_live_cdp";
  const liveCdpTargets = isLiveWindow ? await fetchLiveCdpPageTargetsByPort(cleanDebugPort) : [];
  if (isLiveWindow && !isPassiveUserLiveSync && liveCdpTargets.length > 0) {
    await autoSkipGoogleSpeedbumpTargets(liveCdpTargets).catch(() => undefined);
  }
  const liveHasGoogleAuth =
    Array.isArray(pairs) &&
    pairs.some(
      (c) =>
        c &&
        (c.name === "SID" || c.name === "__Secure-1PSID" || c.name === "__Secure-3PSID") &&
        String(c.value || "").trim().length >= 20 &&
        String(c.value || "").trim() !== "disk_verified_sqlite",
    ) &&
    pairs.some(
      (c) =>
        c &&
        (c.name === "SAPISID" || c.name === "__Secure-1PAPISID" || c.name === "__Secure-3PAPISID") &&
        String(c.value || "").trim().length >= 20 &&
        String(c.value || "").trim() !== "disk_verified_sqlite",
    );
  const fbLiveTargetState = isLiveWindow ? classifyFacebookLiveCdpTargets(liveCdpTargets) : null;
  let closedHistoryGoogleTargets = null;
  let gmailRestriction54Lifted = Boolean(
    isLiveWindow &&
      liveCdpTargets.some(
        (t) =>
          /^https?:\/\/mail\.google\.com\/mail\//i.test(String(t?.url || "")) &&
          isAuthenticatedGoogleAppUrl(t?.url),
      ) &&
      !liveCdpTargets.some((t) => /myaccount\.google\.com\/restrictions\/54\b/i.test(String(t?.url || ""))),
  );
  if (!isLiveWindow && userDataDir) {
    const histPath = path.join(userDataDir, "Default", "History");
    if (fs.existsSync(histPath)) {
      const tmpHist = path.join(os.tmpdir(), `p0003-hist-sync-${code}-${Date.now()}.sqlite`);
      try {
        fs.copyFileSync(histPath, tmpHist);
        const hdb = openGuardSqlite(tmpHist, { readOnly: true, busyTimeoutMs: 2000 });
        const hRows = hdb
          .prepare(
            "SELECT u.url, u.title, CAST(v.visit_time / 1000000 AS INTEGER) AS visit_sec FROM visits v JOIN urls u ON v.url = u.id WHERE (u.url LIKE '%/signin/challenge/iap%' AND u.url NOT LIKE '%/signin/challenge/iap/verify%') OR u.url LIKE '%/signin/challenge/ipp%' OR u.url LIKE '%/devicephoneverification/%' OR u.url LIKE '%/signin/v2/disabled%' OR u.url LIKE '%/speedbump/disabled/%' OR u.url LIKE '%myaccount.google.com/restrictions/54%' OR u.url LIKE '%myaccount.google.com/restrictions/47%' OR u.url LIKE 'https://accounts.google.com/ServiceLogin%' OR u.url LIKE 'https://accounts.google.com/AccountChooser%' OR u.url LIKE 'https://accounts.google.com/v3/signin/confirmidentifier%' OR u.url LIKE 'https://accounts.google.com/v3/signin/identifier%' OR u.url LIKE 'https://accounts.google.com/v3/signin/challenge/pwd%' OR u.url LIKE 'https://accounts.google.com/v3/signin/challenge/ipe/%' OR u.url LIKE 'https://accounts.google.com/v3/signin/challenge/kpe/%' OR u.url LIKE 'https://accounts.google.com/v3/signin/challenge/ootp/%' OR u.url LIKE 'https://accounts.google.com/v3/signin/speedbump/endsession%' OR u.url LIKE 'https://accounts.google.com/signin/rejected%' OR (u.url LIKE 'https://mail.google.com/mail/u/%' AND u.url NOT LIKE '%/ServiceLogin%') OR (u.url LIKE 'https://myaccount.google.com/%' AND u.url NOT LIKE '%/restrictions/%' AND u.url NOT LIKE '%/verification/selfie%') OR u.url LIKE 'https://one.google.com/%' OR u.url LIKE 'https://studio.youtube.com/%' OR u.url LIKE 'https://drive.google.com/%' ORDER BY v.visit_time DESC LIMIT 5",
          )
          .all();
        hdb.close();
        if (Array.isArray(hRows) && hRows.length > 0) {
          const topVisit = hRows[0];
          const topUrl = String(topVisit?.url || "");
          const webkitNowSec = Math.floor(Date.now() / 1000) + 11644473600;
          const ageSec = webkitNowSec - Number(topVisit?.visit_sec || 0);
          const isRestrictionOrHardBlock =
            /\/signin\/challenge\/(?:iap(?!\/verify)|ipp)\b|\/devicephoneverification\/|\/signin\/v2\/disabled\b|\/speedbump\/disabled\/|myaccount\.google\.com\/restrictions\/(?:54|47)\b/i.test(
              topUrl,
            ) && ageSec < 14 * 86400;
          const decodedTopUrl = (() => {
            try {
              return decodeURIComponent(topUrl);
            } catch {
              return topUrl;
            }
          })();
          const isOauthOrStepUp =
            /[?&](?:client_id|redirect_uri|rapt)=|\/o\/oauth2\//i.test(topUrl) ||
            (/[?&]continue=https?:\/\/myaccount\.google\.com\//i.test(decodedTopUrl) &&
              !/myaccount\.google\.com\/(?:restrictions\/\d+|verification\/selfie)/i.test(decodedTopUrl));
          const isRecentSignedOutOrChallenge =
            !isOauthOrStepUp &&
            /^https?:\/\/accounts\.google\.com\/(?:ServiceLogin|AccountChooser|signin\/rejected|v3\/signin\/(?:confirmidentifier|identifier|challenge\/(?:pwd|ipe|kpe|ootp)|speedbump\/endsession))/i.test(
              topUrl,
            ) &&
            ageSec < 24 * 3600;
          if (isRestrictionOrHardBlock || isRecentSignedOutOrChallenge) {
            closedHistoryGoogleTargets = [{ url: topUrl, title: String(topVisit?.title || "") }];
          }
        }
      } catch {
        /* ignore SQLite history read error */
      } finally {
        try {
          fs.unlinkSync(tmpHist);
        } catch {
          /* ignore */
        }
      }
    }
    const hasGmailAppealOrDisableRow = rows.some(
      (r) =>
        /^(gmail|google mail|googlemail|gmail edu)$/i.test(String(r?.service || "").trim()) &&
        ["appeal", "disable"].includes(String(r?.status || "").trim().toLowerCase()),
    );
    if (
      liveHasGoogleAuth &&
      ((closedHistoryGoogleTargets &&
        /myaccount\.google\.com\/restrictions\/54\b/i.test(String(closedHistoryGoogleTargets[0]?.url || ""))) ||
        hasGmailAppealOrDisableRow)
    ) {
      try {
        const seenAccCookies = new Map();
        const seenMailCookies = new Map();
        for (const c of Array.isArray(pairs) ? pairs : []) {
          const dom = String(c?.domain || c?.host_key || "").replace(/^\./, "").toLowerCase();
          if (dom && ("accounts.google.com" === dom || "accounts.google.com".endsWith("." + dom))) {
            seenAccCookies.set(c.name, `${c.name}=${c.value}`);
          }
          if (dom && ("mail.google.com" === dom || "mail.google.com".endsWith("." + dom))) {
            seenMailCookies.set(c.name, `${c.name}=${c.value}`);
          }
        }
        const slRes = await fetch(
          "https://accounts.google.com/ServiceLogin?service=mail&passive=1209600&osid=1&continue=https://mail.google.com/mail/u/0/&followup=https://mail.google.com/mail/u/0/&hl=en&emr=1&authuser=0",
          {
            headers: {
              Cookie: Array.from(seenAccCookies.values()).join("; "),
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
            },
            redirect: "manual",
            signal: AbortSignal.timeout(3500),
          },
        );
        const slLoc = String(slRes.headers.get("location") || "");
        if (/^https:\/\/mail\.google\.com\/(?:accounts\/SetOSID|mail\/u\/)/i.test(slLoc)) {
          closedHistoryGoogleTargets = null;
          gmailRestriction54Lifted = true;
        } else if (seenMailCookies.size > 0) {
          const mailRes = await fetch("https://mail.google.com/mail/u/0/", {
            headers: {
              Cookie: Array.from(seenMailCookies.values()).join("; "),
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
            },
            redirect: "manual",
            signal: AbortSignal.timeout(3500),
          });
          const mailLoc = String(mailRes.headers.get("location") || "");
          if (mailRes.status === 200) {
            closedHistoryGoogleTargets = null;
            gmailRestriction54Lifted = true;
          } else if (/servicerestricted|myaccount\.google\.com\/restrictions\/54/i.test(mailLoc)) {
            gmailRestriction54Lifted = false;
            closedHistoryGoogleTargets = [
              {
                url: "https://myaccount.google.com/restrictions/54?continue=https://mail.google.com/mail/u/0/#inbox",
                title: "Review service restriction",
              },
            ];
          }
        }
      } catch {
        /* ignore network probe timeout */
      }
    }
  }
  const liveHasMicrosoftAuth =
    Array.isArray(pairs) &&
    pairs.some(
      (c) =>
        c &&
        (c.name === "RPSSecAuth" ||
          c.name === "MSPAuth" ||
          c.name === "__Host-MSAAUTH" ||
          c.name === "__Host-MSAAUTHP" ||
          c.name === "ESTSAUTH" ||
          c.name === "ESTSAUTHPERSISTENT" ||
          c.name === "OwaUserState" ||
          c.name === "WLSSC") &&
        String(c.value || "").trim().length >= 6 &&
        String(c.value || "").trim() !== "disk_verified_sqlite" &&
        String(c.value).toLowerCase() !== "disabled" &&
        String(c.value) !== "0",
    );
  const googleLiveTargetState = isLiveWindow
    ? classifyGoogleLiveCdpTargets(liveCdpTargets, { hasGoogleAuthCookies: liveHasGoogleAuth })
    : closedHistoryGoogleTargets
      ? classifyGoogleLiveCdpTargets(closedHistoryGoogleTargets, { hasGoogleAuthCookies: false })
      : null;
  const msLiveTargetState = isLiveWindow
    ? classifyMicrosoftLiveCdpTargets(liveCdpTargets, { hasMicrosoftAuthCookies: liveHasMicrosoftAuth })
    : null;
  const claudeLiveTargetState = isLiveWindow ? classifyClaudeLiveCdpTargets(liveCdpTargets) : null;
  const hasVerifiedGoogleLiveTab =
    isLiveWindow && liveCdpTargets.some((t) => isAuthenticatedGoogleAppUrl(t?.url));
  const hasVerifiedMicrosoftLiveTab =
    isLiveWindow && liveCdpTargets.some((t) => isAuthenticatedMicrosoftAppUrl(t?.url));

  // Native CloakBrowser Cookie Purity (`ok 1`): JSON cookie vault files (`service-cookie-vault.json`,
  // `mail-cookie-vault.json`, `fb-cookie-vault.json`, `tiktok-cookie-vault.json`) are permanently disabled;
  // only live browser cookies / native CloakBrowser SQLite profile storage (`Default/Network/Cookies`) are evaluated.
  const serviceVaultMap = null;
  const mailVaultMap = null;
  const fbVaultMap = null;
  const ttVaultMap = null;

  const hasPlaintextGoogleAuth = (list) =>
    Array.isArray(list) &&
    list.some(
      (c) =>
        c &&
        (c.name === "SID" ||
          c.name === "__Secure-1PSID" ||
          c.name === "__Secure-3PSID" ||
          c.name === "SAPISID" ||
          c.name === "__Secure-1PAPISID" ||
          c.name === "__Secure-3PAPISID" ||
          c.name === "LSID" ||
          c.name === "__Host-1PLSID") &&
        String(c.value || "").trim().length >= 16 &&
        String(c.value || "").trim() !== "disk_verified_sqlite",
    );
  const hasPlaintextMsAuth = (list) =>
    Array.isArray(list) &&
    list.some(
      (c) =>
        c &&
        (c.name === "RPSSecAuth" ||
          c.name === "MSPAuth" ||
          c.name === "__Host-MSAAUTH" ||
          c.name === "__Host-MSAAUTHP" ||
          c.name === "ESTSAUTH" ||
          c.name === "ESTSAUTHPERSISTENT" ||
          c.name === "WLSSC") &&
        String(c.value || "").trim().length >= 10 &&
        String(c.value || "").trim() !== "disk_verified_sqlite" &&
        String(c.value).toLowerCase() !== "disabled" &&
        String(c.value) !== "0",
    );

  // Cookie vault fallback (`mail-cookie-vault.json`) is permanently disabled per User SSOT:
  // only live browser cookies / native CloakBrowser profile storage may be evaluated.
  const profileGmailVaultCookies = null;
  const profileOutlookVaultCookies = null;

  let cachedGoogleHttpVerify = null;
  const hasChallengedOrBlockedGoogleRow = rows.some((r) => {
    if (!isGoogleFamilyService(r?.service)) return false;
    const rs = String(r?.status || "").trim().toLowerCase();
    const ss = String(r?.stealth_snapshot?.status || "").trim().toLowerCase();
    const rc = String(r?.stealth_snapshot?.result_code || "").trim().toLowerCase();
    const ev = String(r?.stealth_snapshot?.evidence || "");
    const restrictedSvcId = String(r?.stealth_snapshot?.restricted_service_id || "").trim();
    const isSubServiceOnlyRestriction =
      (rs === "appeal" || rs === "disable") &&
      (restrictedSvcId === "54" ||
        restrictedSvcId === "47" ||
        Boolean(resolveGoogleRestrictionInfo(ev)));
    if (isSubServiceOnlyRestriction) return false;
    const hasExplicitChallengeNote =
      /(?:\[TẠM BỎ QUA|\[CHỜ SIM OTP|\[CHỜ QUÉT QR|Sai\/Lệch mã 2FA|LỆCH 2FA SECRET|Tài khoản bị Google vô hiệu hóa|Tài khoản đã bị xóa)/i.test(
        String(r?.note || ""),
      );
    return (
      hasExplicitChallengeNote ||
      ss === "quarantined_sms" ||
      ss === "not_logged_in" ||
      r?.stealth_snapshot?.sms_quarantined === true ||
      rc === "login_page" ||
      rc === "google_one_logged_out" ||
      rc === "wrong_password" ||
      rc === "account_locked_rejected" ||
      rc === "totp_secret_mismatch" ||
      rc === "phone_sms_required" ||
      rc === "checkpoint_qr" ||
      ["error", "check_phone", "check_mail", "checkpoint_qr", "incorrect_info", "wrong_2fa", "appeal", "disable", "banned"].includes(rs)
    );
  });
  let hasVerifiedGoogleAuth = Boolean(isLiveWindow && hasVerifiedGoogleLiveTab);
  let candidateGoogleCookies = hasPlaintextGoogleAuth(pairs)
    ? pairs
    : !hasChallengedOrBlockedGoogleRow && hasPlaintextGoogleAuth(profileGmailVaultCookies)
      ? profileGmailVaultCookies
      : null;
  if (
    candidateGoogleCookies &&
    (hasPlaintextGoogleAuth(pairs) ||
      rows.some(
        (r) =>
          isGoogleFamilyService(r?.service) ||
          /@gmail\.com$/i.test(String(r?.account || "").trim()),
      ))
  ) {
    cachedGoogleHttpVerify = await verifyGoogleCookiesLiveViaHttp(candidateGoogleCookies, 4500, fetch, {
      resolveIdentity: true,
      userDataDir,
      profileCode: code,
      hasChallengedOrBlockedRow: hasChallengedOrBlockedGoogleRow,
    });
    if (!cachedGoogleHttpVerify.ok && hasCoherentGoogleLsidAndSid(candidateGoogleCookies)) {
      cachedGoogleHttpVerify = await verifyGoogleCookiesLiveViaHttp(candidateGoogleCookies, 6000, fetch, {
        resolveIdentity: true,
        userDataDir,
        profileCode: code,
        hasChallengedOrBlockedRow: hasChallengedOrBlockedGoogleRow,
      });
    }
    if (
      cachedGoogleHttpVerify.ok &&
      cachedGoogleHttpVerify.loggedIn &&
      (cachedGoogleHttpVerify.mode !== "offline_proxy_safe" ||
        (!hasChallengedOrBlockedGoogleRow && hasCoherentGoogleLsidAndSid(candidateGoogleCookies)))
    ) {
      hasVerifiedGoogleAuth = true;
    } else if (!cachedGoogleHttpVerify.ok && !hasChallengedOrBlockedGoogleRow && hasCoherentGoogleLsidAndSid(candidateGoogleCookies)) {
      hasVerifiedGoogleAuth = true;
    } else if (cachedGoogleHttpVerify.ok && !cachedGoogleHttpVerify.loggedIn) {
      hasVerifiedGoogleAuth = false;
    } else if (
      !hasChallengedOrBlockedGoogleRow &&
      candidateGoogleCookies === pairs &&
      hasPlaintextGoogleAuth(profileGmailVaultCookies)
    ) {
      const vaultGoogleVerify = await verifyGoogleCookiesLiveViaHttp(profileGmailVaultCookies, 4500, fetch, {
        resolveIdentity: true,
        userDataDir,
        profileCode: code,
      });
      if (vaultGoogleVerify.ok && vaultGoogleVerify.loggedIn) {
        cachedGoogleHttpVerify = vaultGoogleVerify;
        candidateGoogleCookies = profileGmailVaultCookies;
        if (vaultGoogleVerify.mode !== "offline_proxy_safe" || hasCoherentGoogleLsidAndSid(profileGmailVaultCookies)) {
          hasVerifiedGoogleAuth = true;
        }
        for (const vc of profileGmailVaultCookies) {
          if (vc && vc.name && vc.value) {
            pairs.push({
              name: String(vc.name),
              value: String(vc.value),
              domain: String(vc.domain || ".google.com"),
              path: String(vc.path || "/"),
            });
          }
        }
        // Native CloakBrowser Cookie Purity: status sync is strictly read-only on disk;
        // never inject vault cookies into closed Default/Network/Cookies during status probing.
      }
    }
  }
  const effectiveGoogleLiveTargetState = shouldSuppressStaleGoogleLoggedOutTarget(
    googleLiveTargetState,
    cachedGoogleHttpVerify,
    candidateGoogleCookies,
  )
    ? null
    : googleLiveTargetState;
  if (
    !hasVerifiedGoogleLiveTab &&
    effectiveGoogleLiveTargetState?.restricted &&
    ["google_one_logged_out", "mail_challenge", "account_locked_rejected", "selfie_verification_required"].includes(
      String(effectiveGoogleLiveTargetState.resultCode || ""),
    )
  ) {
    hasVerifiedGoogleAuth = false;
  }
  if (
    isLiveWindow &&
    Array.isArray(liveCdpTargets) &&
    liveCdpTargets.length > 0 &&
    cachedGoogleHttpVerify?.ok &&
    cachedGoogleHttpVerify?.loggedIn &&
    (!Array.isArray(cachedGoogleHttpVerify.verifiedEmails) || cachedGoogleHttpVerify.verifiedEmails.length === 0)
  ) {
    const liveTabGmails = new Set();
    for (const t of liveCdpTargets) {
      const u = String(t?.url || "");
      const title = String(t?.title || "");
      if (isAuthenticatedGoogleAppUrl(u) || /mail\.google\.com|myaccount\.google\.com|one\.google\.com/i.test(u)) {
        const m = title.match(/\b([a-z0-9._%+-]+@(?:gmail|googlemail)\.com)\b/i);
        if (m) {
          const norm = normalizeComparableEmail(m[1]);
          if (norm) liveTabGmails.add(norm);
        }
      }
    }
    if (liveTabGmails.size > 0) {
      cachedGoogleHttpVerify.verifiedEmails = Array.from(liveTabGmails);
    }
  }
  // Auto-match unassigned (`browser` empty/null) Gmail / Google rows by verified email (`ok 2`).
  // Never hijack or move a Gmail row that already has a non-empty `browser` assigned to another profile.
  if (
    hasVerifiedGoogleAuth &&
    Array.isArray(cachedGoogleHttpVerify?.verifiedEmails) &&
    cachedGoogleHttpVerify.verifiedEmails.length > 0
  ) {
    const unmatchedGoogleEmails = cachedGoogleHttpVerify.verifiedEmails.filter(
      (em) =>
        em &&
        !rows.some(
          (r) =>
            /^(gmail|google mail)$/i.test(String(r?.service || "").trim()) &&
            normalizeComparableEmail(r?.account) === em,
        ),
    );
    if (unmatchedGoogleEmails.length > 0) {
      try {
        const gInClause = unmatchedGoogleEmails.map((e) => `"${e}"`).join(",");
        const gMatchUrl = `${cfg.url}/rest/v1/twofa_accounts?select=${selectCols}&user_id=eq.${encodeURIComponent(userId)}&deleted_at=is.null&account=in.(${encodeURIComponent(gInClause)})&limit=10`;
        const gRes = await fetch(gMatchUrl, { headers, signal: AbortSignal.timeout(6000) });
        if (gRes.ok) {
          const gRows = await gRes.json();
          if (Array.isArray(gRows) && gRows.length > 0) {
            const existingIds = new Set(rows.map((r) => r.id));
            for (const gr of gRows) {
              if (!gr || !gr.id || existingIds.has(gr.id)) continue;
              if (!isGoogleFamilyService(gr.service)) continue;
              const curBrowser = String(gr.browser || "").trim();
              if (!curBrowser || curBrowser.padStart(4, "0") === code) {
                rows.push(gr);
                existingIds.add(gr.id);
              }
            }
          }
        }
      } catch {
        /* ignore transient fetch error */
      }
    }
  }
  if (isLiveWindow && !isPassiveUserLiveSync && hasVerifiedGoogleAuth && liveCdpTargets.length > 0) {
    const hasGmailRow = rows.some((r) =>
      /^(gmail|google mail)$/i.test(String(r?.service || "").trim()),
    );
    await autoHealCompletedGoogleChallengeTabs(liveCdpTargets, { hasGmailRow }).catch(
      () => undefined,
    );
  }
  const patchedRows = [];
  let cachedMicrosoftHttpVerify = null;
  let hasVerifiedMicrosoftAuth = Boolean(isLiveWindow && hasVerifiedMicrosoftLiveTab);
  const rowMsVaultCookies = !userDataDir
    ? rows
        .filter((r) => isMicrosoftFamilyService(r?.service) && hasPlaintextMsAuth(r?.stealth_cookies))
        .flatMap((r) => r.stealth_cookies)
    : [];
  const fallbackMsCookies = !userDataDir && hasPlaintextMsAuth(profileOutlookVaultCookies)
    ? profileOutlookVaultCookies
    : !userDataDir && hasPlaintextMsAuth(rowMsVaultCookies)
      ? rowMsVaultCookies
      : null;
  let candidateMsCookies = hasPlaintextMsAuth(pairs) ? pairs : fallbackMsCookies;
  if (candidateMsCookies && (hasPlaintextMsAuth(pairs) || rows.some((r) => isMicrosoftFamilyService(r?.service)))) {
    cachedMicrosoftHttpVerify = await verifyMicrosoftCookiesLiveViaHttp(candidateMsCookies, 4500, fetch, {
      allowDirectHostHttp: true,
    });
    if (
      cachedMicrosoftHttpVerify.ok &&
      cachedMicrosoftHttpVerify.loggedIn &&
      cachedMicrosoftHttpVerify.resultCode !== "offline_proxy_safe"
    ) {
      hasVerifiedMicrosoftAuth = true;
    } else if (!userDataDir && candidateMsCookies === pairs && fallbackMsCookies) {
      const vaultMsVerify = await verifyMicrosoftCookiesLiveViaHttp(fallbackMsCookies, 4500, fetch, {
        allowDirectHostHttp: true,
      });
      if (vaultMsVerify.ok && vaultMsVerify.loggedIn) {
        cachedMicrosoftHttpVerify = vaultMsVerify;
        candidateMsCookies = fallbackMsCookies;
        if (vaultMsVerify.resultCode !== "offline_proxy_safe") {
          hasVerifiedMicrosoftAuth = true;
        }
      }
    }
    if (
      !userDataDir &&
      (hasVerifiedMicrosoftAuth || cachedMicrosoftHttpVerify?.loggedIn) &&
      candidateMsCookies === fallbackMsCookies &&
      Array.isArray(fallbackMsCookies)
    ) {
      for (const vc of fallbackMsCookies) {
        if (vc && vc.name && vc.value) {
          pairs.push({
            name: String(vc.name),
            value: String(vc.value),
            domain: String(vc.domain || ".live.com"),
            path: String(vc.path || "/"),
          });
        }
      }
    }
  }
  // Auto-match unassigned (`browser` empty/null) Outlook / Hotmail rows by verified email (`ok 2`).
  // Never hijack or move an Outlook/Hotmail row that already has a non-empty `browser` assigned to another profile.
  if (
    hasVerifiedMicrosoftAuth &&
    Array.isArray(cachedMicrosoftHttpVerify?.verifiedEmails) &&
    cachedMicrosoftHttpVerify.verifiedEmails.length > 0
  ) {
    const unmatchedMsEmails = cachedMicrosoftHttpVerify.verifiedEmails.filter(
      (em) =>
        em &&
        !rows.some(
          (r) =>
            isMicrosoftFamilyService(r?.service) &&
            normalizeComparableEmail(r?.account) === em,
        ),
    );
    if (unmatchedMsEmails.length > 0) {
      try {
        const msInClause = unmatchedMsEmails.map((e) => `"${e}"`).join(",");
        const msMatchUrl = `${cfg.url}/rest/v1/twofa_accounts?select=${selectCols}&user_id=eq.${encodeURIComponent(userId)}&deleted_at=is.null&account=in.(${encodeURIComponent(msInClause)})&limit=10`;
        const msRes = await fetch(msMatchUrl, { headers, signal: AbortSignal.timeout(6000) });
        if (msRes.ok) {
          const msRows = await msRes.json();
          if (Array.isArray(msRows) && msRows.length > 0) {
            const existingIds = new Set(rows.map((r) => r.id));
            for (const mr of msRows) {
              if (!mr || !mr.id || existingIds.has(mr.id)) continue;
              if (!isMicrosoftFamilyService(mr.service)) continue;
              const curBrowser = String(mr.browser || "").trim();
              if (!curBrowser || curBrowser.padStart(4, "0") === code) {
                rows.push(mr);
                existingIds.add(mr.id);
              }
            }
          }
        }
      } catch {
        /* ignore transient fetch error */
      }
    }
  }
  const isUserInteractiveSource =
    isLiveWindow &&
    String(source || "").trim().toLowerCase() !== "p0003_agent_headless";
  if (isLiveWindow && !isPassiveUserLiveSync && hasVerifiedMicrosoftAuth && liveCdpTargets.length > 0) {
    const hasOutlookRow = rows.some((r) =>
      /^(outlook|hotmail)$/i.test(String(r?.service || "").trim()),
    );
    await autoHealCompletedMicrosoftChallengeTabs(liveCdpTargets, {
      hasOutlookRow,
      isUserHeaded: isUserInteractiveSource,
    }).catch(() => undefined);
  }


  const probeState = await discoverAndAutoBindUnassignedP0020Rows({
    pairs,
    rows,
    isLiveWindow,
    cfg,
    userId,
    selectCols,
    headers,
    code,
    userDataDir,
    spaSummary,
    hasVerifiedGoogleAuth,
  });
  spaSummary = probeState.spaSummary;
  let {
    cachedTikTokHttpVerify,
    hasVerifiedTikTokAuth,
    cachedTwitterHttpVerify,
    hasVerifiedTwitterAuth,
    cachedInstagramHttpVerify,
    hasVerifiedInstagramAuth,
    cachedThreadsHttpVerify,
    hasVerifiedThreadsAuth,
  } = probeState;

  if (rows.length === 0) {
    return { ok: true, patchedCount: 0, checkedRows: 0, loggedInServices: [], patchedServices: [], rows: [] };
  }

  const profileHasBlockedGoogleSession =
    !hasVerifiedGoogleAuth &&
    rows.some(
      (r) =>
        isGoogleFamilyService(r?.service) &&
        shouldPreserveChallengedState(r, true, {
          isLiveWindow,
          hasVerifiedGoogleLiveTab,
          hasVerifiedGoogleAuth,
          hasVerifiedMicrosoftLiveTab,
          hasVerifiedMicrosoftAuth,
        }),
    );
  const verifiedMsEmailsForGuard = Array.isArray(cachedMicrosoftHttpVerify?.verifiedEmails)
    ? cachedMicrosoftHttpVerify.verifiedEmails
    : msLiveTargetState?.verifiedEmail
      ? [msLiveTargetState.verifiedEmail]
      : [];
  const profileHasBlockedMicrosoftSession =
    !hasVerifiedMicrosoftAuth &&
    rows.some(
      (r) =>
        isMicrosoftFamilyService(r?.service) &&
        shouldPreserveChallengedState(r, true, {
          isLiveWindow,
          hasVerifiedGoogleLiveTab,
          hasVerifiedGoogleAuth,
          hasVerifiedMicrosoftLiveTab,
          hasVerifiedMicrosoftAuth,
          verifiedMsEmails: verifiedMsEmailsForGuard,
        }),
    );

  const msFamilyRows = rows.filter((r) => isMicrosoftFamilyService(r?.service));
  const verifiedMsBrowserEmail = normalizeComparableEmail(
    (Array.isArray(cachedMicrosoftHttpVerify?.verifiedEmails) ? cachedMicrosoftHttpVerify.verifiedEmails[0] : "") ||
      cachedMicrosoftHttpVerify?.verifiedEmail ||
      msLiveTargetState?.verifiedEmail ||
      "",
  );
  const profileMicrosoftAliasEmails = buildProfileMicrosoftAliasEmails(msFamilyRows, verifiedMsBrowserEmail);

  for (const row of rows) {
    const svc = String(row.service || "").trim();
    const svcLower = svc.toLowerCase();
    const isMailSvc = /^(gmail|google mail|outlook|hotmail)$/i.test(svc);
    const match = matchServiceCookiePairs(svc, pairs, spaSummary, {
      expectedAccount: row.account,
      allowedOutlookAliasEmails: profileMicrosoftAliasEmails,
      verifiedGoogleEmails: cachedGoogleHttpVerify?.verifiedEmails,
    });
    let vaultEntryCookies = null;
    if (serviceVaultMap && typeof serviceVaultMap === "object") {
      const entry = serviceVaultMap[`${code}:${svcLower}`];
      if (Array.isArray(entry?.cookies) && entry.cookies.length > 0) {
        vaultEntryCookies = entry.cookies;
      }
    }
    if (!vaultEntryCookies && (isMailSvc || isGoogleFamilyService(svcLower)) && mailVaultMap && typeof mailVaultMap === "object") {
      const candidate =
        isGoogleFamilyService(svcLower)
          ? profileGmailVaultCookies
          : isMicrosoftFamilyService(svcLower)
            ? profileOutlookVaultCookies
            : mailVaultMap[code]?.cookies;
      if (Array.isArray(candidate) && candidate.length > 0) {
        vaultEntryCookies = candidate;
      }
    }
    if (!vaultEntryCookies && svcLower === "facebook" && fbVaultMap && typeof fbVaultMap === "object") {
      const entry = fbVaultMap[code];
      if (Array.isArray(entry?.cookies) && entry.cookies.length > 0) {
        vaultEntryCookies = entry.cookies;
      }
    }
    if (!vaultEntryCookies && svcLower === "tiktok" && ttVaultMap && typeof ttVaultMap === "object") {
      const entry = ttVaultMap[code];
      if (Array.isArray(entry?.cookies) && entry.cookies.length > 0) {
        vaultEntryCookies = entry.cookies;
      }
    }
    if (!vaultEntryCookies && Array.isArray(row?.stealth_snapshot?.service_cookies) && row.stealth_snapshot.service_cookies.length > 0) {
      vaultEntryCookies = row.stealth_snapshot.service_cookies;
    }
    if (!vaultEntryCookies && Array.isArray(row?.stealth_snapshot?.cookies) && row.stealth_snapshot.cookies.length > 0) {
      vaultEntryCookies = row.stealth_snapshot.cookies;
    }
    if (!vaultEntryCookies && Array.isArray(row?.stealth_cookies) && row.stealth_cookies.length > 0) {
      vaultEntryCookies = row.stealth_cookies;
    }
    const rowStatusLower = String(row.status || "").trim().toLowerCase();
    const rowSnapStatusLower = String(row?.stealth_snapshot?.status || "").trim().toLowerCase();
    const rowResCodeLower = String(row?.stealth_snapshot?.result_code || "").trim().toLowerCase();
    const rowRestrictionServices = resolveGoogleRestrictionTargetServices(
      String(row?.stealth_snapshot?.evidence || ""),
      String(row?.stealth_snapshot?.restricted_service_id || ""),
    );
    const hasScopedSiblingRestrictionNotForThisService =
      !rowRestrictionServices &&
      isGoogleFamilyService(svcLower) &&
      !/^(gmail|google mail|googlemail|gmail edu)$/i.test(svcLower) &&
      rows.some((other) => {
        if (!other || other.id === row.id) return false;
        if (!/^(gmail|google mail|googlemail|gmail edu)$/i.test(String(other.service || "").trim())) return false;
        if (normalizeComparableEmail(other.account) !== normalizeComparableEmail(row.account)) return false;
        const otherSvcs = resolveGoogleRestrictionTargetServices(
          String(other?.stealth_snapshot?.evidence || ""),
          String(other?.stealth_snapshot?.restricted_service_id || ""),
        );
        return Array.isArray(otherSvcs) && !otherSvcs.includes(svcLower);
      });
    const rowRestrictionAppliesToService =
      !hasScopedSiblingRestrictionNotForThisService &&
      !(
        gmailRestriction54Lifted &&
        (/restrictions\/54\b/i.test(String(row?.stealth_snapshot?.evidence || "")) ||
          String(row?.stealth_snapshot?.restricted_service_id || "") === "54")
      ) &&
      doesGoogleTargetRestrictionApplyToService(
        rowRestrictionServices ? { restrictedServices: rowRestrictionServices } : null,
        svcLower,
      );
    const hasTerminalDeactivatedMarker = /(?:chatgpt_account_deactivated|account_deactivated|deleted\s+or\s+deactivated|Deactivated\s*\()/i.test(
      `${String(row?.note || "")} ${String(row?.plan_issue || "")} ${String(row?.quota_status || "")}`,
    );
    const isRestrictedOrDisabledRow =
      (rowStatusLower === "disable" && (!isGoogleFamilyService(svcLower) || rowRestrictionAppliesToService)) ||
      rowStatusLower === "banned" ||
      ((svcLower === "chatgpt" || svcLower === "sora openai") && hasTerminalDeactivatedMarker) ||
      ((rowStatusLower === "check_phone" || rowStatusLower === "check_mail" || rowStatusLower === "checkpoint_qr" || rowSnapStatusLower === "challenged") &&
        !(isGoogleFamilyService(svcLower) && hasVerifiedGoogleAuth) &&
        !(isMicrosoftFamilyService(svcLower) && hasVerifiedMicrosoftAuth)) ||
      (rowStatusLower === "appeal" &&
        (svcLower === "claude" ||
          svcLower === "facebook" ||
          (svcLower === "muse" &&
            (rowResCodeLower === "muse_ccv_checkpoint_required" ||
              rowResCodeLower === "recovery_appeal_submitted" ||
              /ccv checkpoint|checkpointrequired/i.test(`${String(row?.plan_issue || "")} ${String(row?.stealth_snapshot?.upstream_reason || "")}`))) ||
          (isGoogleFamilyService(svcLower) &&
            rowRestrictionAppliesToService &&
            !hasVerifiedGoogleLiveTab &&
            !gmailRestriction54Lifted))) ||
      (NON_OVERRIDABLE_RESTRICTED_RESULT_CODES.has(rowResCodeLower) &&
        !(isGoogleFamilyService(svcLower) && hasVerifiedGoogleAuth) &&
        !(isMicrosoftFamilyService(svcLower) && hasVerifiedMicrosoftAuth)) ||
      isFacebookRowInCheckpointOrDisabled(row);

    if (
      !isRestrictedOrDisabledRow &&
      !isLiveWindow &&
      !userDataDir &&
      !match.loggedIn &&
      match.resultCode !== "account_mismatch" &&
      vaultEntryCookies
    ) {
      const vaultMatch = matchServiceCookiePairs(svc, vaultEntryCookies, null, {
        expectedAccount: row.account,
        allowedOutlookAliasEmails: profileMicrosoftAliasEmails,
        verifiedGoogleEmails: cachedGoogleHttpVerify?.verifiedEmails,
      });
      if (vaultMatch.loggedIn) {
        match.loggedIn = true;
        match.resultCode = vaultMatch.resultCode;
        match.matchedNames = vaultMatch.matchedNames;
      }
    }
    if (!match.supported) {
      resolvedRows.push(row);
      continue;
    }

    const {
      fbForcedOverride,
      hasVerifiedFacebookAuth,
      aiUidSpec,
      verifiedAiServerUid,
      verifiedAiMethod,
      verifiedElevenLabsOnboarding,
      verifiedCapcutConnectsCount,
      verifiedCapcutSubscription,
    } = await verifyRowPlatformAndAiSession({
      row,
      svcLower,
      rowStatusLower,
      rowResCodeLower,
      match,
      pairs,
      vaultEntryCookies,
      rows,
      code,
      userDataDir,
      isLiveWindow,
      isPassiveUserLiveSync,
      liveCdpTargets,
      fbLiveTargetState,
      googleLiveTargetState: effectiveGoogleLiveTargetState,
      msLiveTargetState,
      claudeLiveTargetState,
      hasVerifiedGoogleLiveTab,
      hasVerifiedMicrosoftLiveTab,
      hasPlaintextGoogleAuth,
      hasPlaintextMsAuth,
      candidateGoogleCookies,
      cachedGoogleHttpVerify,
      hasChallengedOrBlockedGoogleRow,
      cachedMicrosoftHttpVerify,
      hasVerifiedMicrosoftAuth,
      profileMicrosoftAliasEmails,
      probeState,
    });
    ({
      hasVerifiedGoogleAuth,
      cachedTikTokHttpVerify,
      hasVerifiedTikTokAuth,
      cachedTwitterHttpVerify,
      hasVerifiedTwitterAuth,
      cachedInstagramHttpVerify,
      hasVerifiedInstagramAuth,
      cachedThreadsHttpVerify,
      hasVerifiedThreadsAuth,
    } = probeState);

    const rowStatusPre = String(row.status || "").trim().toLowerCase();
    const hasForcedStatusChange = Boolean(
      fbForcedOverride?.rowStatus &&
        rowStatusPre !== fbForcedOverride.rowStatus &&
        (fbForcedOverride.rowStatus === "appeal" ||
          fbForcedOverride.appealRejected === true ||
          !["disable", "banned", "appeal"].includes(rowStatusPre)),
    );
    if (
      (!fbForcedOverride || (fbForcedOverride.status === "not_logged_in" && !hasForcedStatusChange)) &&
      (shouldPreserveChallengedState(row, match.loggedIn, {
        isLiveWindow,
        hasVerifiedGoogleLiveTab,
        hasVerifiedGoogleAuth,
        gmailRestriction54Lifted,
        siblingRestrictionDoesNotApply: hasScopedSiblingRestrictionNotForThisService,
        hasVerifiedMicrosoftLiveTab,
        hasVerifiedMicrosoftAuth,
        verifiedMsEmails: verifiedMsEmailsForGuard,
        hasVerifiedFacebookAuth,
        hasExplicitServiceLogout: Boolean(
          fbForcedOverride?.expired || fbForcedOverride?.banned || fbForcedOverride?.evidence,
        ),
      }) ||
        (isGoogleFamilyService(svcLower) && !hasVerifiedGoogleAuth && profileHasBlockedGoogleSession && match.loggedIn) ||
        (isMicrosoftFamilyService(svcLower) && !hasVerifiedMicrosoftAuth && profileHasBlockedMicrosoftSession && match.loggedIn))
    ) {
      resolvedRows.push(row);
      continue;
    }

    if (match.loggedIn) {
      loggedInServicesSet.add(svc);
      if (isMailSvc) activeMailLoggedIn = true;
    } else if (!isMailSvc && svcLower !== "facebook" && svcLower !== "tiktok") {
      pendingSsoServiceRows.push(row);
    }

    const targetStatus = fbForcedOverride?.status || (match.loggedIn ? "logged_in" : "not_logged_in");
    const curSnap = row.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : null;
    const curStatus = String(curSnap?.status || "unknown");
    const curSpecific = String(curSnap?.specific_label || "").trim().toLowerCase();
    const curResCode = String(curSnap?.result_code || "").trim().toLowerCase();
    const hasPoisonedLoggedInMeta =
      targetStatus === "logged_in" &&
      (STALE_NON_LOGGED_IN_SPECIFIC_LABELS.has(curSpecific) ||
        curResCode === "login_page" ||
        curResCode === "false_positive_nid_reset" ||
        curResCode === "static_credential_record" ||
        String(curSnap?.auth_state || "").toLowerCase() === "session_expired" ||
        (isMicrosoftFamilyService(svcLower) && curResCode === "service_cookies"));
    const isExplicitClose =
      !isLiveWindow &&
      (String(source || "").endsWith("_close") || String(source || "").endsWith("_close_sync"));
    const liveCdpChanged = isLiveWindow
      ? !curSnap?.live_cdp || Number(curSnap?.debug_port || 0) !== cleanDebugPort
      : false;

    if (isMailSvc && targetStatus === "logged_in" && (curStatus !== "logged_in" || hasPoisonedLoggedInMeta)) {
      newlyLoggedInMail = true;
    }

    const hasFreshDecryptedPairs =
      (isLiveWindow || isExplicitClose) &&
      Array.isArray(pairs) &&
      pairs.some((c) => c && c.value) &&
      (() => {
        const existingVaultCookies = Array.isArray(row.stealth_cookies) ? row.stealth_cookies : [];
        if (existingVaultCookies.length === 0) return true;
        const normPairs = (list) =>
          list
            .filter((c) => c && c.name && c.value)
            .map((c) => `${String(c.name)}=${String(c.value)}`)
            .sort()
            .join(";");
        return normPairs(pairs) !== normPairs(existingVaultCookies);
      })();

    const rowStatus = String(row.status || "").trim().toLowerCase();
    const curRowBrowser = String(row.browser || "").trim();
    const isFbLiveRebind =
      svcLower === "facebook" &&
      hasVerifiedFacebookAuth &&
      row._autoRebindToProfileCode === code &&
      curRowBrowser.padStart(4, "0") !== code;
    const needsBrowserAssignmentUpdate =
      match.loggedIn &&
      (!curRowBrowser || isFbLiveRebind) &&
      ((svcLower === "facebook" && hasVerifiedFacebookAuth) ||
        (isGoogleFamilyService(svcLower) && hasVerifiedGoogleAuth) ||
        (isMicrosoftFamilyService(svcLower) && hasVerifiedMicrosoftAuth) ||
        (svcLower === "tiktok" && hasVerifiedTikTokAuth) ||
        (isTwitterFamilyService(svcLower) && hasVerifiedTwitterAuth) ||
        (svcLower === "instagram" && hasVerifiedInstagramAuth) ||
        (svcLower === "threads" && hasVerifiedThreadsAuth) ||
        (Boolean(aiUidSpec) &&
          Boolean(verifiedAiServerUid) &&
          verifiedAiServerUid !== "nextauth_jwe_verified"));
    const hasVerifiedChatGptEmailMatch =
      (svcLower !== "chatgpt" && svcLower !== "sora openai") ||
      verifiedAiMethod === "chatgpt_api_auth_session";
    const needsRowStatusPromotion =
      match.loggedIn &&
      !fbForcedOverride &&
      !hasPlanDowngradeErrorLock(row, svcLower) &&
      (!isRestrictedOrDisabledRow || (svcLower === "facebook" && hasVerifiedFacebookAuth)) &&
      (!isGoogleFamilyService(svcLower) || (isLiveWindow && hasVerifiedGoogleLiveTab) || hasVerifiedGoogleAuth) &&
      (!isMicrosoftFamilyService(svcLower) || (isLiveWindow && hasVerifiedMicrosoftLiveTab) || hasVerifiedMicrosoftAuth) &&
      hasVerifiedChatGptEmailMatch &&
      ["check_phone", "check_mail", "checkpoint_qr", "appeal", "error", "wrong_2fa", "incorrect_info", "not_logged_in", "logged_in", ""].includes(rowStatus) &&
      (!(svcLower === "facebook" && rowStatus === "appeal") || hasVerifiedFacebookAuth);

    const existingRowNote = String(row.note || "").trim();
    const hasStaleChallengeNoteWhenLoggedIn =
      match.loggedIn &&
      !fbForcedOverride &&
      (!isGoogleFamilyService(svcLower) || (isLiveWindow && hasVerifiedGoogleLiveTab) || hasVerifiedGoogleAuth) &&
      (!isMicrosoftFamilyService(svcLower) || (isLiveWindow && hasVerifiedMicrosoftLiveTab) || hasVerifiedMicrosoftAuth) &&
      /(?:\[CHỜ QUÉT QR\]|\/challenge\/iap|Checkpoint Phone|Lệch mã 2FA Secret|Sai\/Lệch mã 2FA Secret|\[TẠM BỎ QUA|\[CHỜ SIM OTP|Wrong password on #|Mật khẩu của bạn đã thay đổi|Your password was changed|Mật khẩu không chính xác|Lệch tài khoản Outlook trên #|Microsoft identity \/ recovery verification required)/i.test(
        existingRowNote,
      );

    const needsLoggedInSessionKeyQuotaBackfill =
      targetStatus === "logged_in" &&
      Boolean(aiUidSpec && !curSnap?.login_verified_at);

    const isProtectedCheckPhoneVsAbuseError =
      rowStatus === "check_phone" &&
      fbForcedOverride?.rowStatus === "error" &&
      (isMicrosoftFamilyService(svcLower) ||
        curResCode === "phone_sms_required" ||
        String(curSnap?.auto_unlock_exhausted_reason || "").toLowerCase() === "phone_sms_required");
    const needsForcedRowStatusDemotion =
      Boolean(fbForcedOverride?.rowStatus) &&
      rowStatus !== fbForcedOverride.rowStatus &&
      !isProtectedCheckPhoneVsAbuseError &&
      (fbForcedOverride.rowStatus === "appeal" ||
        (fbForcedOverride.appealRejected === true && rowStatus === "appeal") ||
        (rowStatus !== "disable" && rowStatus !== "banned" && rowStatus !== "appeal"));

    const needsAccountMismatchSnapshotUpdate =
      match.resultCode === "account_mismatch" &&
      (curResCode !== "account_mismatch" ||
        (match.actualAccount && String(curSnap?.actual_session_account || "") !== match.actualAccount));

    const isGmailRow = svcLower === "gmail" || svcLower === "google mail";
    const gcpLiveRestriction =
      isGmailRow && googleLiveTargetState?.restrictedServiceId === "47"
        ? googleLiveTargetState
        : null;
    const targetMailCloud = gcpLiveRestriction
      ? gcpLiveRestriction.rowStatus === "appeal"
        ? "🚨 Appeal"
        : String(row.mail_cloud || "") === "🚨 Appeal"
          ? "🚨 Appeal"
          : "🚫 Disable"
      : null;
    const targetGcpStatus = gcpLiveRestriction
      ? targetMailCloud === "🚨 Appeal"
        ? "appeal"
        : "disable"
      : null;
    const needsMailCloudUpdate = Boolean(
      targetMailCloud &&
        (String(row.mail_cloud || "") !== targetMailCloud ||
          String(curSnap?.restricted_service_id || "") !== "47" ||
          String(curSnap?.gcp_restriction_status || "") !== targetGcpStatus),
    );

    const pwVerTsForClear = Date.parse(String(curSnap?.password_verified_at || "")) || 0;
    const pwFlaggedTsForClear = Date.parse(String(curSnap?.password_reverify_flagged_at || "")) || 0;
    const needsPasswordReverifyClear = Boolean(
      match.loggedIn && curSnap?.password_reverify_needed && pwVerTsForClear > 0 && pwVerTsForClear >= pwFlaggedTsForClear,
    );

    const isGoogleOrPartnerMailForCreateDate =
      svcLower === "gmail" ||
      svcLower === "google one" ||
      /gmail|c[oổ]|201x|20[0-2]\d|partner|bot tele/i.test(
        `${row?.mail_product_name || ""} ${row?.product_package || ""} ${row?.product_partner || ""}`,
      );
    const needsDetailColumnBackfill = Boolean(
      match.loggedIn &&
        ((!isGoogleOrPartnerMailForCreateDate && !String(row.mail_create_date || "").trim() && row.created_at) ||
          (!String(row.service_uid || "").trim() &&
            ((svcLower === "facebook" && (/^\d{6,25}$/.test(String(row.account || "").trim()) || (Array.isArray(pairs) && pairs.some((c) => c?.name === "c_user" && c?.value)))) ||
              (svcLower === "instagram" && (cachedInstagramHttpVerify?.instagramUserId || curSnap?.instagram_user_id || curSnap?.ds_user_id)) ||
              (svcLower === "threads" && (cachedThreadsHttpVerify?.threadsUserId || curSnap?.threads_user_id || curSnap?.ds_user_id)) ||
              (svcLower === "tiktok" && (cachedTikTokHttpVerify?.tiktokUserId || curSnap?.tiktok_user_id)) ||
              (verifiedAiServerUid && !/^(nextauth_jwe_verified|claude_api_organizations_verified)$/i.test(String(verifiedAiServerUid))))) ||
          (svcLower === "instagram" && !String(row.fb_display_name || "").trim() && (cachedInstagramHttpVerify?.instagramFullName || curSnap?.instagram_full_name || curSnap?.full_name)) ||
          (svcLower === "tiktok" && !String(row.tt_username || "").trim() && (cachedTikTokHttpVerify?.tiktokUsername || curSnap?.tiktok_username))),
    );

    const needsClaudeCfClearanceBackfill = Boolean(
      svcLower === "claude" &&
        (match.loggedIn || fbForcedOverride?.appealSubmitted) &&
        Array.isArray(pairs) &&
        pairs.some((c) => c?.name === "cf_clearance" && c?.value && /claude\.ai/i.test(String(c?.domain || c?.host_key || ""))) &&
        !(Array.isArray(row.stealth_cookies) && row.stealth_cookies.some((c) => c?.name === "cf_clearance" && c?.value)),
    );
    const needsFbSessionCookieBackfill = Boolean(
      svcLower === "facebook" &&
        match.loggedIn &&
        Array.isArray(pairs) &&
        pairs.some((c) => c?.name === "c_user" && c?.value) &&
        pairs.some((c) => c?.name === "xs" && c?.value) &&
        !(
          Array.isArray(row.stealth_cookies) &&
          row.stealth_cookies.some((c) => c?.name === "c_user" && c?.value) &&
          row.stealth_cookies.some((c) => c?.name === "xs" && String(c?.value || "").trim().length > 15)
        ),
    );

    // Change-only check: skip PATCH if P0020 already has the exact clean status & liveCdp state (unless closing with fresh decrypted cookies)!
    if (
      curStatus === targetStatus &&
      (!row.stealth_status || String(row.stealth_status) === targetStatus) &&
      !hasPoisonedLoggedInMeta &&
      !liveCdpChanged &&
      !needsBrowserAssignmentUpdate &&
      !needsRowStatusPromotion &&
      !hasStaleChallengeNoteWhenLoggedIn &&
      !needsPasswordReverifyClear &&
      !needsForcedRowStatusDemotion &&
      !needsLoggedInSessionKeyQuotaBackfill &&
      !needsAccountMismatchSnapshotUpdate &&
      !needsMailCloudUpdate &&
      !needsDetailColumnBackfill &&
      !needsClaudeCfClearanceBackfill &&
      !needsFbSessionCookieBackfill &&
      !(isExplicitClose && match.loggedIn && hasFreshDecryptedPairs)
    ) {
      resolvedRows.push(row);
      continue;
    }

    const { nextSnap, patchBody } = buildP0020RowSnapshotAndPatch({
      row,
      svc,
      svcLower,
      code,
      profileId,
      source,
      nowIso,
      match,
      curSnap,
      targetStatus,
      fbForcedOverride,
      gcpLiveRestriction,
      targetGcpStatus,
      targetMailCloud,
      isLiveWindow,
      cleanDebugPort,
      rowStatusLower,
      gmailRestriction54Lifted,
      rowRestrictionAppliesToService,
      pairs,
      vaultEntryCookies,
      aiUidSpec,
      verifiedAiServerUid,
      verifiedAiMethod,
      verifiedElevenLabsOnboarding,
      verifiedCapcutConnectsCount,
      verifiedCapcutSubscription,
      cachedGoogleHttpVerify,
      cachedMicrosoftHttpVerify,
      hasVerifiedGoogleLiveTab,
      hasVerifiedFacebookAuth,
      hasVerifiedTikTokAuth,
      cachedTikTokHttpVerify,
      hasVerifiedTwitterAuth,
      cachedTwitterHttpVerify,
      hasVerifiedInstagramAuth,
      cachedInstagramHttpVerify,
      hasVerifiedThreadsAuth,
      cachedThreadsHttpVerify,
      needsRowStatusPromotion,
      hasStaleChallengeNoteWhenLoggedIn,
      existingRowNote,
      hasFreshDecryptedPairs,
      needsBrowserAssignmentUpdate,
    });

    const nextResCode = String(nextSnap.result_code || "").trim().toLowerCase();
    const isPassiveBackgroundSweep =
      !isLiveWindow &&
      /reconcile|heal_sweep|startup/i.test(String(source || ""));
    const isRealAccountSessionTransition =
      (curStatus !== targetStatus &&
        !(curStatus === "unknown" && targetStatus === "not_logged_in" && nextResCode === "login_page") &&
        !(isPassiveBackgroundSweep && targetStatus === "not_logged_in")) ||
      (targetStatus === "challenged" && curResCode !== nextResCode) ||
      (needsRowStatusPromotion && row.status !== "active") ||
      (needsForcedRowStatusDemotion && patchBody.status && patchBody.status !== row.status) ||
      needsAccountMismatchSnapshotUpdate ||
      (needsBrowserAssignmentUpdate && curRowBrowser.padStart(4, "0") !== code);
    const shouldLogForLiveProfileOpen =
      isLiveWindow && (targetStatus === "logged_in" || targetStatus === "challenged");

    const sessionLogMsg =
      isRealAccountSessionTransition || shouldLogForLiveProfileOpen
        ? formatStealthSessionLogMessage({
            code,
            service: svc,
            account: row.account,
            status: nextSnap.status,
            resultCode: nextSnap.result_code,
            specificLabelText: nextSnap.specific_label_text,
          })
        : "";
    const launchLogDecision = sessionLogMsg
      ? resolveStealthRowLaunchLogDecision(row.id, code, sessionLogMsg, {
          isLiveWindow,
          nowIso,
        })
      : { shouldEmit: false, replaceAt: null };
    const shouldWriteSessionLog = Boolean(sessionLogMsg) && launchLogDecision.shouldEmit;
    if (shouldWriteSessionLog) {
      patchBody.log_tip_at = nowIso;
      patchBody.log_tip_message = sessionLogMsg;
    }

    try {
      let shouldSkipStaleNotLoggedInPatch = false;
      let latestRowForPatch = null;
      if (patchBody && typeof patchBody.stealth_snapshot === "object" && patchBody.stealth_snapshot) {
        const needsCookiesPreRead = Object.prototype.hasOwnProperty.call(patchBody, "stealth_cookies");
        const latestSelectCols = needsCookiesPreRead
          ? "account,status,browser,note,stealth_status,updated_at,stealth_checked_at,stealth_snapshot,mail_forward,stealth_cookies"
          : "account,status,browser,note,stealth_status,updated_at,stealth_checked_at,stealth_snapshot,mail_forward";
        const latestRes = await fetch(
          `${cfg.url}/rest/v1/twofa_accounts?id=eq.${encodeURIComponent(row.id)}&select=${latestSelectCols}&limit=1`,
          { headers, signal: AbortSignal.timeout(3500) },
        ).catch(() => null);
        if (latestRes?.ok) {
          const latestRows = await latestRes.json().catch(() => null);
          const latestRow = Array.isArray(latestRows) && latestRows[0] ? latestRows[0] : null;
          latestRowForPatch = latestRow;
          if (!match.loggedIn && latestRow) {
            const latestAccountLower = String(latestRow.account || "").trim().toLowerCase();
            const actualLower = String(match.actualAccount || "").trim().toLowerCase();
            const isConcurrentSelfMatch = Boolean(
              match.resultCode === "account_mismatch" &&
                actualLower &&
                latestAccountLower &&
                actualLower === latestAccountLower,
            );
            const latestSnap =
              latestRow.stealth_snapshot && typeof latestRow.stealth_snapshot === "object"
                ? latestRow.stealth_snapshot
                : null;
            const latestIsLoggedIn =
              String(latestRow.stealth_status || "").toLowerCase() === "logged_in" ||
              latestSnap?.logged_in === true ||
              String(latestSnap?.status || "").toLowerCase() === "logged_in";
            const latestTsMs = Math.max(
              Date.parse(String(latestRow.updated_at || "")) || 0,
              Date.parse(String(latestSnap?.checked_at || "")) || 0,
              Date.parse(String(latestSnap?.onboarded_at || "")) || 0,
              Date.parse(String(latestSnap?.grok_email_migrated_at || "")) || 0,
              Date.parse(String(latestSnap?.email_migrated_at || "")) || 0,
            );
            const staleReadTsMs = Math.max(
              Date.parse(String(row.updated_at || "")) || 0,
              Date.parse(String(curSnap?.checked_at || "")) || 0,
            );
            const isFreshOnboardedLoggedIn =
              latestIsLoggedIn && latestTsMs > staleReadTsMs && Date.now() - latestTsMs <= 180_000;
            if (isConcurrentSelfMatch || isFreshOnboardedLoggedIn) {
              shouldSkipStaleNotLoggedInPatch = true;
              resolvedRows.push({ ...row, ...latestRow });
            }
          }
          if (!shouldSkipStaleNotLoggedInPatch && latestRow?.stealth_snapshot) {
            patchBody.stealth_snapshot = mergePreserveNewerForwardingSnapshot(
              patchBody.stealth_snapshot,
              latestRow.stealth_snapshot,
            );
            const rowReadUpdatedMs = Date.parse(String(row.updated_at || "")) || 0;
            const latestRowUpdatedMs = Date.parse(String(latestRow.updated_at || "")) || 0;
            if (
              latestRowUpdatedMs > rowReadUpdatedMs &&
              Object.prototype.hasOwnProperty.call(patchBody, "note")
            ) {
              delete patchBody.note;
            }
            if (
              latestRow.mail_forward &&
              !patchBody.mail_forward &&
              patchBody.stealth_snapshot?.forwarding_mode === "permanent_gmail_server_side"
            ) {
              patchBody.mail_forward = latestRow.mail_forward;
            }
          }
        }
      }
      if (
        !shouldSkipStaleNotLoggedInPatch &&
        shouldSkipStealthP0020Patch(latestRowForPatch, patchBody, { shouldWriteSessionLog })
      ) {
        resolvedRows.push({ ...row, ...latestRowForPatch });
        continue;
      }
      if (shouldSkipStaleNotLoggedInPatch) {
        continue;
      }
      const effectivePatchUserId = String(row?.user_id || userId).trim();
      const patchRes = await fetch(
        `${cfg.url}/rest/v1/twofa_accounts?id=eq.${encodeURIComponent(row.id)}&user_id=eq.${encodeURIComponent(effectivePatchUserId)}&select=status,browser,stealth_snapshot,stealth_checked_at,note`,
        {
          method: "PATCH",
          headers: { ...headers, Prefer: "return=representation" },
          body: JSON.stringify(patchBody),
          signal: AbortSignal.timeout(8000),
        },
      );
      if (patchRes.ok) {
        if (shouldWriteSessionLog) {
          void appendStealthSessionLogToP0020Row({
            cfg,
            headers,
            accountId: row.id,
            at: nowIso,
            message: sessionLogMsg,
            origin: "p0003:stealth",
            replaceAt: launchLogDecision.replaceAt,
          });
        }
        const dbRows = await patchRes.json().catch(() => null);
        const dbRow = Array.isArray(dbRows) && dbRows[0] ? dbRows[0] : null;
        const effectiveSnapFromDb =
          dbRow?.stealth_snapshot && typeof dbRow.stealth_snapshot === "object"
            ? dbRow.stealth_snapshot
            : nextSnap;
        const effectiveStatusFromDb = dbRow?.status || patchBody.status || row.status;
        const effectiveBrowserFromDb = dbRow?.browser || patchBody.browser || row.browser;
        patchedCount += 1;
        patchedServicesSet.add(svc);
        const updatedRow = {
          ...row,
          browser: effectiveBrowserFromDb,
          status: effectiveStatusFromDb,
          stealth_snapshot: effectiveSnapFromDb,
          stealth_checked_at: dbRow?.stealth_checked_at || nowIso,
          // Note travels to P0020 only when THIS patch wrote it. `row.note` is the pre-patch read:
          // echoing it reverted a Note the user saved in P0020 between our read and this emit.
          ...(Object.prototype.hasOwnProperty.call(patchBody, "note")
            ? { note: typeof dbRow?.note === "string" ? dbRow.note : patchBody.note, _noteChanged: true }
            : {}),
          ...(shouldWriteSessionLog
            ? {
                log_tip_at: nowIso,
                log_tip_message: sessionLogMsg,
                _sessionLogEntry: {
                  at: nowIso,
                  message: sessionLogMsg,
                  origin: "p0003:stealth",
                },
              }
            : {}),
        };
        patchedRows.push(updatedRow);
        resolvedRows.push(updatedRow);
        continue;
      }
    } catch {
      /* ignore transient network error */
    }
    resolvedRows.push(row);
  }

  if (patchedRows.length > 0) {
    emitStealthLiveSyncEvent({
      profileCode: code,
      profileId: profileId || null,
      source,
      timestamp: nowIso,
      patchedCount,
      rows: patchedRows.map((r) => ({
        rowId: r.id,
        code,
        service: r.service,
        account: r.account,
        accountStatus: r.status,
        ...(r._noteChanged ? { note: String(r.note ?? ""), noteChanged: true } : {}),
        stealthSnapshot: r.stealth_snapshot,
        ...(r._sessionLogEntry ? { logEntry: r._sessionLogEntry } : {}),
      })),
    });
  }

  return {
    ok: true,
    checkedRows: rows.length,
    patchedCount,
    newlyLoggedInMail,
    activeMailLoggedIn,
    pendingSsoServiceRows: activeMailLoggedIn ? pendingSsoServiceRows : [],
    loggedInServices: Array.from(loggedInServicesSet),
    patchedServices: Array.from(patchedServicesSet),
    rows: resolvedRows,
  };
}

function hasCoherentGoogleLsidAndSid(list) {
  return (
    Array.isArray(list) &&
    list.some((c) => {
      if (!c) return false;
      const dom = String(c.domain || c.host_key || "").trim().toLowerCase();
      if (dom && dom !== ".google.com" && dom !== "google.com") return false;
      return (
        (c.name === "SID" ||
          c.name === "__Secure-1PSID" ||
          c.name === "__Secure-3PSID") &&
        String(c.value || "").startsWith("g.") &&
        String(c.value || "").trim().length >= 20
      );
    }) &&
    list.some((c) => {
      if (!c) return false;
      const dom = String(c.domain || c.host_key || "").trim().toLowerCase();
      if (dom && dom !== ".google.com" && dom !== "google.com" && dom !== "accounts.google.com") return false;
      return (
        (c.name === "SAPISID" ||
          c.name === "__Secure-1PAPISID" ||
          c.name === "__Secure-3PAPISID" ||
          c.name === "LSID" ||
          c.name === "__Host-1PLSID" ||
          c.name === "__Host-3PLSID") &&
        String(c.value || "").trim().length >= 16
      );
    })
  );
}

function shouldSuppressStaleGoogleLoggedOutTarget(
  googleLiveTargetState,
  cachedGoogleHttpVerify,
  candidateGoogleCookies,
) {
  if (!googleLiveTargetState || String(googleLiveTargetState.resultCode || "") !== "google_one_logged_out") {
    return false;
  }
  if (/CookieMismatch|confirmidentifier|challenge\/pwd/i.test(String(googleLiveTargetState.evidence || ""))) {
    return false;
  }
  if (
    !cachedGoogleHttpVerify?.ok ||
    !cachedGoogleHttpVerify?.loggedIn ||
    cachedGoogleHttpVerify?.mode === "offline_proxy_safe" ||
    !Array.isArray(cachedGoogleHttpVerify?.verifiedEmails) ||
    cachedGoogleHttpVerify.verifiedEmails.length === 0
  ) {
    return false;
  }
  return hasCoherentGoogleLsidAndSid(candidateGoogleCookies);
}

function buildProfileMicrosoftAliasEmails(msFamilyRows, verifiedBrowserEmail = "") {
  const profileMicrosoftAliasEmails = new Set();
  if (!Array.isArray(msFamilyRows) || msFamilyRows.length <= 1) {
    return profileMicrosoftAliasEmails;
  }
  const cleanBrowserEmail = normalizeComparableEmail(verifiedBrowserEmail);
  const browserPrimaryRow = cleanBrowserEmail
    ? msFamilyRows.find((mr) => normalizeComparableEmail(mr?.account) === cleanBrowserEmail)
    : null;
  const browserPrimaryVerifiedAliases = new Set(
    Array.isArray(browserPrimaryRow?.stealth_snapshot?.verified_aliases)
      ? browserPrimaryRow.stealth_snapshot.verified_aliases
          .map((a) => normalizeComparableEmail(a))
          .filter(Boolean)
      : [],
  );

  const isStandaloneIsolatedRow = (mr) => {
    const em = normalizeComparableEmail(mr?.account);
    const snap = mr?.stealth_snapshot && typeof mr.stealth_snapshot === "object" ? mr.stealth_snapshot : {};
    if (cleanBrowserEmail && em === cleanBrowserEmail) return false;
    if (cleanBrowserEmail && browserPrimaryVerifiedAliases.has(em)) return false;
    const sharedPrim = normalizeComparableEmail(snap.shared_microsoft_credential_primary);
    const msGraphVerified = normalizeComparableEmail(snap.ms_graph_verified_account);
    if (cleanBrowserEmail && sharedPrim && sharedPrim !== cleanBrowserEmail) return true;
    if (cleanBrowserEmail && msGraphVerified && msGraphVerified !== cleanBrowserEmail) return true;
    if (snap.independent_service_alias === false) return true;
    if (snap.standalone_microsoft_account === true) {
      if (!cleanBrowserEmail) return true;
      if (!sharedPrim || sharedPrim !== cleanBrowserEmail) return true;
    }
    return false;
  };

  const passCounts = new Map();
  const recCounts = new Map();
  const eligibleRows = msFamilyRows.filter((mr) => !isStandaloneIsolatedRow(mr));
  for (const mr of eligibleRows) {
    const p = String(mr?.password || "").trim();
    if (p) passCounts.set(p, (passCounts.get(p) || 0) + 1);
    const rec = normalizeComparableEmail(mr?.mail_recover);
    if (rec) recCounts.set(rec, (recCounts.get(rec) || 0) + 1);
  }
  const hasAnyExplicitAlias = eligibleRows.some((mr) => {
    const snap = mr?.stealth_snapshot && typeof mr.stealth_snapshot === "object" ? mr.stealth_snapshot : {};
    return Boolean(snap.independent_service_alias) || Boolean(snap.shared_microsoft_credential_primary);
  });
  for (const mr of eligibleRows) {
    const em = normalizeComparableEmail(mr?.account);
    if (!em) continue;
    if (
      cleanBrowserEmail &&
      browserPrimaryVerifiedAliases.size > 0 &&
      em !== cleanBrowserEmail &&
      !browserPrimaryVerifiedAliases.has(em)
    ) {
      continue;
    }
    const p = String(mr?.password || "").trim();
    const rec = normalizeComparableEmail(mr?.mail_recover);
    const sharesBothCreds = Boolean(p && (passCounts.get(p) || 0) > 1 && rec && (recCounts.get(rec) || 0) > 1);
    const sharesAnyCredWithExplicitAlias =
      hasAnyExplicitAlias && Boolean((p && (passCounts.get(p) || 0) > 1) || (rec && (recCounts.get(rec) || 0) > 1));
    const snap = mr?.stealth_snapshot && typeof mr.stealth_snapshot === "object" ? mr.stealth_snapshot : {};
    const isExplicitAliasRow =
      Boolean(snap.independent_service_alias) ||
      Boolean(snap.shared_microsoft_credential_primary) ||
      String(mr?.service || "").trim().toLowerCase() === "microsoft office";
    if (sharesBothCreds || sharesAnyCredWithExplicitAlias || isExplicitAliasRow) {
      profileMicrosoftAliasEmails.add(em);
    }
  }
  return profileMicrosoftAliasEmails;
}

const STEALTH_SNAPSHOT_VOLATILE_KEYS = new Set([
  "checked_at",
  "checkedAt",
  "last_synced_at",
  "lastSyncedAt",
  "source",
  "evidence",
  "note",
  "probed_at",
  "probedAt",
  "updated_at",
  "updatedAt",
  "heartbeat_at",
  "synced_at",
  "syncedAt",
  "plan_checked_at",
  "api_key_checked_at",
  "quota_checked_at",
  "lastCheckedAt",
  "last_silent_refreshed_at",
  "debug_port",
]);

function canonicalStealthSnapshotNoVolatile(snapObj) {
  if (!snapObj || typeof snapObj !== "object" || Array.isArray(snapObj)) return "";
  const out = {};
  for (const k of Object.keys(snapObj).sort()) {
    if (!STEALTH_SNAPSHOT_VOLATILE_KEYS.has(k) && snapObj[k] !== undefined) {
      out[k] = snapObj[k];
    }
  }
  return JSON.stringify(out);
}

function canonicalStealthCookiesSignature(cookies) {
  if (!Array.isArray(cookies)) return null;
  return JSON.stringify(
    cookies
      .filter((c) => c && typeof c === "object" && c.name)
      .map((c) => ({
        domain: String(c.domain || c.host_key || "").toLowerCase(),
        name: String(c.name || ""),
        value: String(c.value || ""),
        path: String(c.path || "/"),
      }))
      .sort((a, b) =>
        `${a.domain}:${a.name}:${a.path}`.localeCompare(`${b.domain}:${b.name}:${b.path}`),
      ),
  );
}

/**
 * Strips unchanged redundant scalar columns from `patchBody` against `latestRow` and
 * returns true when only volatile snapshot/cookie heartbeat timestamps remain within
 * `forceHeartbeatMs` (4h default), preventing `UPDATE public.twofa_accounts` lock queues.
 */
function shouldSkipStealthP0020Patch(
  latestRow,
  patchBody,
  { shouldWriteSessionLog = false, forceHeartbeatMs = 4 * 3600_000, nowMs = Date.now() } = {},
) {
  if (!latestRow || !latestRow.stealth_snapshot || !patchBody || typeof patchBody !== "object") {
    return false;
  }

  for (const scalarCol of ["mail_forward", "status", "browser", "note"]) {
    if (Object.prototype.hasOwnProperty.call(patchBody, scalarCol)) {
      const nextVal = patchBody[scalarCol] == null ? "" : String(patchBody[scalarCol]);
      const prevVal = latestRow[scalarCol] == null ? "" : String(latestRow[scalarCol]);
      if (nextVal === prevVal) {
        delete patchBody[scalarCol];
      }
    }
  }

  if (shouldWriteSessionLog) return false;

  const allowedHeartbeatKeys = new Set([
    "stealth_snapshot",
    "stealth_checked_at",
    "stealth_status",
    "stealth_cookies",
  ]);
  for (const k of Object.keys(patchBody)) {
    if (!allowedHeartbeatKeys.has(k)) return false;
  }

  if (Object.prototype.hasOwnProperty.call(patchBody, "stealth_cookies")) {
    const prevCk = canonicalStealthCookiesSignature(latestRow.stealth_cookies);
    const nextCk = canonicalStealthCookiesSignature(patchBody.stealth_cookies);
    if (prevCk !== nextCk) return false;
  }

  const nextStealthStatus = String(patchBody.stealth_status ?? latestRow.stealth_status ?? "");
  const prevStealthStatus = String(latestRow.stealth_status ?? "");
  if (nextStealthStatus !== prevStealthStatus) return false;

  if (
    canonicalStealthSnapshotNoVolatile(patchBody.stealth_snapshot) !==
    canonicalStealthSnapshotNoVolatile(latestRow.stealth_snapshot)
  ) {
    return false;
  }

  const latestTsMs = Math.max(
    Date.parse(String(latestRow.stealth_checked_at || "")) || 0,
    Date.parse(String(latestRow.updated_at || "")) || 0,
    Date.parse(String(latestRow.stealth_snapshot?.checked_at || "")) || 0,
  );
  if (!latestTsMs || nowMs - latestTsMs >= forceHeartbeatMs) {
    return false;
  }

  return true;
}

/**
 * Resolves existing Facebook `twofa_accounts` rows for a profile without inserting cross-`user_id` duplicates
 * under workspace dev-scope, while preserving strict tenant isolation when `isDevScope` is false.
 */
async function resolveAndDedupeFacebookRowsForProfileSync({
  rows,
  cfg,
  headers,
  selectCols,
  userId,
  code,
  inClause,
  liveFbCUser,
  liveFbHasPlaintextXs,
  isDevScope,
  pairs,
  fetchFn = fetch,
  verifyFbFn = verifyFacebookCookiesLiveViaHttp,
}) {
  const existingIds = new Set(rows.map((r) => r?.id).filter(Boolean));
  const mergeUnique = (candidates) => {
    for (const candidate of candidates) {
      if (candidate?.id && !existingIds.has(candidate.id)) {
        rows.push(candidate);
        existingIds.add(candidate.id);
      }
    }
  };
  const fetchJsonRows = async (url, timeoutMs = 5000) => {
    const r = await fetchFn(url, { headers, signal: AbortSignal.timeout(timeoutMs) }).catch(() => null);
    if (!r?.ok) return null;
    const data = await r.json().catch(() => null);
    return Array.isArray(data) ? data : null;
  };

  if (
    isDevScope &&
    !rows.some((r) => String(r?.service || "").trim().toLowerCase() === "facebook")
  ) {
    const devBrowserFbUrl = `${cfg.url}/rest/v1/twofa_accounts?select=${selectCols}&deleted_at=is.null&service=ilike.facebook&browser=in.(${encodeURIComponent(inClause)})&limit=10`;
    const devFbRows = await fetchJsonRows(devBrowserFbUrl).catch(() => null);
    if (devFbRows?.length) mergeUnique(devFbRows);
  }

  const matchesLiveFbIdentity = (r) =>
    String(r?.service || "").trim().toLowerCase() === "facebook" &&
    (String(r?.account || "").trim() === liveFbCUser || String(r?.service_uid || "").trim() === liveFbCUser);
  if (!liveFbHasPlaintextXs || rows.some(matchesLiveFbIdentity)) {
    return { created: false, matchedCount: rows.filter(matchesLiveFbIdentity).length };
  }

  try {
    const fbOr = `or=(account.eq.${encodeURIComponent(liveFbCUser)},service_uid.eq.${encodeURIComponent(liveFbCUser)})`;
    const devUnscopedFbUrl = `${cfg.url}/rest/v1/twofa_accounts?select=${selectCols}&deleted_at=is.null&service=ilike.facebook&or=(browser.in.(${encodeURIComponent(inClause)}),account.eq.${encodeURIComponent(liveFbCUser)},service_uid.eq.${encodeURIComponent(liveFbCUser)})&limit=10`;
    const fbUidUrl = `${cfg.url}/rest/v1/twofa_accounts?select=${selectCols}&user_id=eq.${encodeURIComponent(userId)}&deleted_at=is.null&service=ilike.facebook&${fbOr}&limit=5`;
    let fbRows = await fetchJsonRows(fbUidUrl, 6000);
    if (fbRows === null) return { created: false, matchedCount: 0 };
    if (isDevScope && fbRows.length === 0) {
      const devRows = await fetchJsonRows(devUnscopedFbUrl, 5000);
      if (devRows?.length) fbRows = devRows;
    }

    if (fbRows.length > 0) {
      let verifiedLiveFbForRebind = null;
      for (const fr of fbRows) {
        if (!fr?.id || existingIds.has(fr.id)) continue;
        const curBrowser = String(fr.browser || "").trim();
        if (!curBrowser || curBrowser.padStart(4, "0") === code) {
          mergeUnique([fr]);
        } else if (
          !/^[89]\d{3}$/.test(code) &&
          !/^8\d{3}$/.test(curBrowser.padStart(4, "0")) &&
          String(fr.stealth_status || "").toLowerCase() !== "logged_in" &&
          String(fr?.stealth_snapshot?.status || "").toLowerCase() !== "logged_in"
        ) {
          if (verifiedLiveFbForRebind === null) {
            const fbHttp = await verifyFbFn(pairs, 5000).catch(() => null);
            verifiedLiveFbForRebind = Boolean(fbHttp?.loggedIn);
          }
          if (verifiedLiveFbForRebind) {
            fr._autoRebindToProfileCode = code;
            mergeUnique([fr]);
          }
        }
      }
      return { created: false, matchedCount: rows.filter(matchesLiveFbIdentity).length };
    }

    if (!/^[89]\d{3}$/.test(code)) {
      const fbHttp = await verifyFbFn(pairs, 5000).catch(() => null);
      if (fbHttp?.loggedIn) {
        const createRes = await fetchFn(`${cfg.url}/rest/v1/twofa_accounts?select=${selectCols}`, {
          method: "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
            Prefer: "return=representation",
          },
          body: JSON.stringify({
            user_id: userId,
            service: "Facebook",
            account: liveFbCUser,
            service_uid: liveFbCUser,
            browser: code,
            ownership: "usable",
            status: "active",
          }),
          signal: AbortSignal.timeout(6000),
        }).catch(() => null);
        if (createRes?.ok) {
          const createdRows = await createRes.json().catch(() => null);
          const created = Array.isArray(createdRows) && createdRows[0] ? createdRows[0] : null;
          if (created?.id) {
            mergeUnique([created]);
            return { created: true, matchedCount: 1 };
          }
        }
      }
    }
  } catch {
    /* ignore transient fetch error */
  }
  return { created: false, matchedCount: rows.filter(matchesLiveFbIdentity).length };
}

module.exports = {
  buildProfileMicrosoftAliasEmails,
  buildMailCookieTelemetryMetadata,
  normalizeComparableEmail,
  areComparableEmailsEqual,
  resolveServicePasswordEcosystem,
  canPropagatePasswordBetweenServices,
  SERVICE_COOKIE_MATCHERS,
  resolveServiceMatcher,
  matchServiceCookiePairs,
  readProfileDiskCookiePairs,
  resolveProfileDpapiMasterKey,
  decryptChromiumCookieValue,
  readProfileSpaStorageSummary,
  matchServiceSpaStorage,
  isProfileStorageModifiedWithinHours,
  reconcileAllProfilesDiskCookiesToP0020,
  fetchLiveCdpCookiesByPort,
  fetchLiveCdpPageTargetsByPort,
  autoSkipGoogleSpeedbumpTargets,
  autoHealCompletedGoogleChallengeTabs,
  autoHealCompletedSocialChallengeTabs,
  isAuthenticatedFacebookAppUrl,
  isAuthenticatedTikTokAppUrl,
  classifyFacebookLiveCdpTargets,
  classifyGoogleLiveCdpTargets,
  shouldSuppressStaleGoogleLoggedOutTarget,
  GOOGLE_RESTRICTION_ID_MAP,
  resolveGoogleRestrictionInfo,
  resolveGoogleRestrictionTargetServices,
  doesGoogleTargetRestrictionApplyToService,
  isAuthenticatedGoogleAppUrl,
  isGoogleFamilyService,
  REVOKED_GOOGLE_AUTH_COOKIE_NAMES,
  purgeRevokedGoogleAuthCookiesForProfile,
  classifyMicrosoftLiveCdpTargets,
  autoHealCompletedMicrosoftChallengeTabs,
  isAuthenticatedMicrosoftAppUrl,
  isMicrosoftFamilyService,
  REVOKED_MICROSOFT_AUTH_COOKIE_NAMES,
  purgeRevokedMicrosoftAuthCookiesForProfile,
  verifyFacebookCookiesLiveViaHttp,
  verifyTikTokCookiesLiveViaHttp,
  verifyGoogleCookiesLiveViaHttp,
  verifyMicrosoftCookiesLiveViaHttp,
  verifyTwitterCookiesLiveViaHttp,
  verifyInstagramCookiesLiveViaHttp,
  classifyClaudeLiveCdpTargets,
  verifyClaudeCookiesLiveViaHttp,
  verifyAdobeCookiesLiveViaHttp,
  setLiveCdpCookiesByPort,
  syncLiveCdpCookiesToVaultIfChanged,
  syncLiveContextCookiesToVaultIfChanged,
  syncProfilePlatformsToP0020IfChanged,
  syncProfileWindowLiveCdpStateToP0020,
  syncProfileActivityLogToP0020Rows,
  filterActivityTargetRowsOnProfile,
  formatStealthSessionLogMessage,
  markStealthProfileLaunchWindowState,
  resolveStealthRowLaunchLogDecision,
  appendStealthSessionLogToP0020Row,
  shouldPreserveChallengedState,
  isFacebookRowInCheckpointOrDisabled,
  normalizeFacebookDobToDdMmYyyy,
  extractFacebookBirthdayFromAboutText,
  healStaleRunningP0020Rows,
  healStaleChallengedAndErrorP0020Rows,
  startStaleRunningP0020Healer,
  hydrateProfileCookiesFromP0020Vault,
  shouldSkipStealthP0020Patch,
  resolveAndDedupeFacebookRowsForProfileSync,
  onStealthLiveSyncEvent,
  emitStealthLiveSyncEvent,
};
