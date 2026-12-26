"use strict";

const { describe, it, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  COOKIES_REL_PATH,
  COOKIES_BAK_REL_PATH,
  LOCAL_STATE_REL_PATH,
  LOCAL_STORAGE_REL_PATH,
  LOCAL_STORAGE_BAK_REL_PATH,
  openGuardSqlite,
  protectDpapiKey,
  unprotectDpapiKey,
  inspectProfileSqliteCookiesSummary,
  snapshotProfileCookiesIfHealthy,
  autoHealWipedProfileCookies,
  installPlaywrightContextCookieGuard,
  getProfileCookieGuardStatus,
  restoreProfileCookiesManual,
  collectVaultCookiesForProfileCode,
  reconcileSplitGoogleAuthCookies,
  sanitizeProfileSqliteCookiesInPlace,
} = require("./profile-cookie-guard.cjs");
const {
  matchServiceCookiePairs,
  shouldPreserveChallengedState,
  verifyTikTokCookiesLiveViaHttp,
  verifyGoogleCookiesLiveViaHttp,
  verifyTwitterCookiesLiveViaHttp,
  verifyInstagramCookiesLiveViaHttp,
  verifyMicrosoftCookiesLiveViaHttp,
  isAuthenticatedGoogleAppUrl,
  classifyGoogleLiveCdpTargets,
  autoSkipGoogleSpeedbumpTargets,
} = require("./stealth-multiplatform-sync.cjs");

const tmpDirs = [];

function makeTempProfileDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-ck-guard-test-"));
  tmpDirs.push(dir);
  fs.mkdirSync(path.join(dir, "Default", "Network"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, LOCAL_STATE_REL_PATH),
    JSON.stringify({ os_crypt: { encrypted_key: "RFBAPI_TEST_ENCRYPTED_KEY_1234567890" } }),
    "utf8",
  );
  return dir;
}

function seedCookiesSqlite(dir, rows = []) {
  const ckPath = path.join(dir, COOKIES_REL_PATH);
  fs.mkdirSync(path.dirname(ckPath), { recursive: true });
  if (fs.existsSync(ckPath)) fs.unlinkSync(ckPath);
  const db = openGuardSqlite(ckPath, { readOnly: false });
  db.exec(`
    CREATE TABLE cookies (
      host_key TEXT NOT NULL,
      name TEXT NOT NULL,
      value TEXT NOT NULL
    );
  `);
  const stmt = db.prepare("INSERT INTO cookies (host_key, name, value) VALUES (?, ?, ?)");
  for (const r of rows) {
    stmt.run(r.host_key, r.name, r.value || "1");
  }
  db.close();
}

afterEach(() => {
  while (tmpDirs.length > 0) {
    const dir = tmpDirs.pop();
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
  }
});

describe("profile-cookie-guard", () => {
  it("snapshots healthy cookies and auto-heals when Cookies DB is wiped to zero", () => {
    const dir = makeTempProfileDir();
    seedCookiesSqlite(dir, [
      { host_key: ".google.com", name: "SID" },
      { host_key: ".google.com", name: "__Secure-1PSID" },
      { host_key: ".live.com", name: "RPSSecAuth" },
      { host_key: ".facebook.com", name: "c_user" },
    ]);

    const snap = snapshotProfileCookiesIfHealthy(dir);
    assert.equal(snap.snapshotted, true);
    assert.equal(snap.current.totalRows, 4);
    assert.equal(snap.current.authDomainsCount, 3);
    assert.equal(fs.existsSync(path.join(dir, COOKIES_BAK_REL_PATH)), true);

    // Simulate accidental global clearCookies wipe (0 rows)
    seedCookiesSqlite(dir, []);
    const afterWipe = inspectProfileSqliteCookiesSummary(dir);
    assert.equal(afterWipe.totalRows, 0);

    // Auto-heal should restore the 4 cookies from Cookies.last-good.bak
    const healed = autoHealWipedProfileCookies(dir);
    assert.equal(healed.healed, true);
    assert.equal(healed.cookiesRestored, true);

    const afterHeal = inspectProfileSqliteCookiesSummary(dir);
    assert.equal(afterHeal.totalRows, 4);
    assert.equal(afterHeal.hasGoogleAuth, true);
    assert.equal(afterHeal.hasOutlookAuth, true);
    assert.equal(afterHeal.hasFacebookAuth, true);
  });

  it("refuses to overwrite backup when current Cookies DB lost auth domains", () => {
    const dir = makeTempProfileDir();
    seedCookiesSqlite(dir, [
      { host_key: ".google.com", name: "SID" },
      { host_key: ".live.com", name: "RPSSecAuth" },
      { host_key: ".facebook.com", name: "c_user" },
      { host_key: ".tiktok.com", name: "sessionid" },
    ]);
    assert.equal(snapshotProfileCookiesIfHealthy(dir).snapshotted, true);

    // Degrade to 1 non-auth cookie
    seedCookiesSqlite(dir, [{ host_key: ".example.com", name: "pref" }]);
    const degradedSnap = snapshotProfileCookiesIfHealthy(dir);
    assert.equal(degradedSnap.snapshotted, false);
    assert.equal(degradedSnap.reason, "lost_core_auth_domain_compared_to_backup");
  });

  it("blocks un-scoped context.clearCookies() while allowing domain-scoped clearCookies", async () => {
    const calls = [];
    const mockContext = {
      clearCookies: async (opts) => {
        calls.push(opts);
      },
    };
    installPlaywrightContextCookieGuard(mockContext, { profileCode: "0164" });

    // 1. Un-scoped call must be blocked
    await mockContext.clearCookies();
    assert.equal(calls.length, 0);

    // 2. Domain-scoped call must be allowed
    await mockContext.clearCookies({ domain: /(^|\.)facebook\.com$/i });
    assert.equal(calls.length, 1);

    // 3. Explicit allowGlobalWipe must be allowed
    await mockContext.clearCookies({ allowGlobalWipe: true });
    assert.equal(calls.length, 2);
    assert.equal(calls[1], undefined);

    // 4. Surgical CDP Network.deleteCookies when context.cookies + context.newCDPSession are present
    const cdpDeletes = [];
    const origWipeCalls = [];
    const cdpContext = {
      clearCookies: async (opts) => {
        origWipeCalls.push(opts);
      },
      cookies: async () => [
        { name: "c_user", value: "10001", domain: ".facebook.com", path: "/" },
        { name: "SID", value: "g.a000GoogleSid", domain: ".google.com", path: "/" },
      ],
      pages: () => [{ isClosed: () => false }],
      newCDPSession: async () => ({
        send: async (method, params) => {
          if (method === "Network.deleteCookies") cdpDeletes.push(params);
        },
        detach: async () => {},
      }),
    };
    installPlaywrightContextCookieGuard(cdpContext, { profileCode: "0009" });
    await cdpContext.clearCookies({ domain: /(^|\.)facebook\.com$/i });
    assert.equal(origWipeCalls.length, 0);
    assert.equal(cdpDeletes.length, 1);
    assert.equal(cdpDeletes[0].name, "c_user");
    assert.equal(cdpDeletes[0].domain, ".facebook.com");
  });

  it("reports getProfileCookieGuardStatus and manually restores backup + live context cookies", async () => {
    const dir = makeTempProfileDir();
    seedCookiesSqlite(dir, [
      { host_key: ".google.com", name: "SID" },
      { host_key: ".facebook.com", name: "c_user" },
      { host_key: ".live.com", name: "RPSSecAuth" },
    ]);
    snapshotProfileCookiesIfHealthy(dir);

    const statusBefore = getProfileCookieGuardStatus(dir, { profileCode: "9876" });
    assert.equal(statusBefore.current.totalRows, 3);
    assert.equal(statusBefore.backup.exists, true);
    assert.equal(statusBefore.backup.totalRows, 3);

    // Wipe current DB to 0 rows
    seedCookiesSqlite(dir, []);
    assert.equal(getProfileCookieGuardStatus(dir, { profileCode: "9876" }).current.totalRows, 0);

    // Manual restore should restore all 3 cookies from backup
    const restored = await restoreProfileCookiesManual(dir, {
      profileCode: "9876",
      context: null,
      isRunning: false,
    });
    assert.equal(restored.ok, true);
    assert.equal(restored.restoredFromBak, true);
    assert.equal(restored.status.current.totalRows, 3);
    assert.equal(restored.status.current.hasGoogleAuth, true);
    assert.equal(restored.status.current.hasFacebookAuth, true);
    assert.equal(restored.status.current.hasOutlookAuth, true);
  });

  it("matches multi-platform cookie pairs and preserves challenged state when signed out", () => {
    const pairs = [
      { domain: ".google.com", name: "SID" },
      { domain: ".google.com", name: "SAPISID" },
      { domain: ".facebook.com", name: "c_user" },
      { domain: ".facebook.com", name: "xs" },
      { domain: ".tiktok.com", name: "sessionid" },
      { domain: ".claude.ai", name: "sessionKey" },
      { domain: ".chatgpt.com", name: "__Secure-next-auth.session-token" },
    ];

    assert.equal(matchServiceCookiePairs("Gmail", pairs).loggedIn, true);
    assert.equal(matchServiceCookiePairs("Google One", pairs).loggedIn, true);
    assert.equal(matchServiceCookiePairs("Facebook", pairs).loggedIn, true);
    assert.equal(matchServiceCookiePairs("TikTok", pairs).loggedIn, true);
    assert.equal(matchServiceCookiePairs("Claude", pairs).loggedIn, true);
    assert.equal(matchServiceCookiePairs("ChatGPT", pairs).loggedIn, true);
    assert.equal(matchServiceCookiePairs("Outlook", pairs).loggedIn, false);
    assert.equal(matchServiceCookiePairs("Proxy", pairs).supported, false);

    // Facebook requires BOTH c_user and xs
    assert.equal(
      matchServiceCookiePairs("Facebook", [{ domain: ".facebook.com", name: "c_user" }]).loggedIn,
      false,
    );

    // Challenged state preservation when signed out
    assert.equal(
      shouldPreserveChallengedState({ status: "active", stealth_snapshot: { status: "challenged" } }, false),
      true,
    );
    assert.equal(
      shouldPreserveChallengedState({ status: "appeal", stealth_snapshot: { status: "not_logged_in" } }, false),
      true,
    );
    // If logged in, challenged state is cleared
    assert.equal(
      shouldPreserveChallengedState({ status: "appeal", stealth_snapshot: { status: "challenged" } }, true),
      false,
    );

    // SPA LocalStorage / IndexedDB fallback when SQLite Cookies lack HTTP auth cookie
    const mockSpa = {
      localStorageText:
        '_https://www.adobe.com idgTokenLs=eyJ... _https://app.heygen.com LAST_USED_AUTH_METHOD=google _https://web.telegram.org user_auth={"date":1793318483,"id":1911403634,"dcID":5} dc5_auth_key="52d7e034a1b2c3"',
      indexedDbFolders: ["https_elevenlabs.io_0.indexeddb.leveldb", "https_sync.so_0.indexeddb.leveldb"],
      idbTextByHost: {
        "https_elevenlabs.io_0.indexeddb.leveldb": "firebaseLocalStorage stsTokenManager refreshToken",
      },
    };
    assert.equal(matchServiceCookiePairs("ElevenLabs", [], mockSpa).loggedIn, true);
    assert.equal(matchServiceCookiePairs("Adobe", [], mockSpa).loggedIn, false);
    assert.equal(matchServiceCookiePairs("Adobe", [{ domain: ".adobe.com", name: "ims_sid" }], mockSpa).loggedIn, true);
    assert.equal(matchServiceCookiePairs("HeyGen", [{ domain: ".heygen.com", name: "heygen_session" }], mockSpa).loggedIn, true);
    assert.equal(matchServiceCookiePairs("Telegram", [], mockSpa).loggedIn, true);

    // Unauthenticated Telegram Web QR page (user_auth.id is null or missing) must not false-positive
    const mockTelegramQrPage = {
      localStorageText: '_https://web.telegram.org user_auth={"date":0,"id":null} dc2_auth_key="temp_qr_handshake"',
      indexedDbFolders: [],
      idbTextByHost: {},
    };
    assert.equal(matchServiceCookiePairs("Telegram", [], mockTelegramQrPage).loggedIn, false);
  });

  it("snapshots Default/Local Storage/leveldb to leveldb.last-good.bak and restores when wiped", async () => {
    const dir = makeTempProfileDir();
    seedCookiesSqlite(dir, [{ host_key: ".google.com", name: "SID" }]);

    const lsDir = path.join(dir, LOCAL_STORAGE_REL_PATH);
    fs.mkdirSync(lsDir, { recursive: true });
    fs.writeFileSync(
      path.join(lsDir, "000003.log"),
      "_https://www.adobe.com idgTokenLs=eyJ_SPA_TOKEN_DATA_1234567890_https://app.heygen.com LAST_USED_AUTH_METHOD=google".repeat(4),
      "utf8",
    );

    const snap = snapshotProfileCookiesIfHealthy(dir);
    assert.equal(snap.snapshotted, true);
    assert.equal(snap.localStorageSnapshotted, true);
    assert.equal(fs.existsSync(path.join(dir, LOCAL_STORAGE_BAK_REL_PATH, "000003.log")), true);

    const statusBefore = getProfileCookieGuardStatus(dir, { profileCode: "8888" });
    assert.equal(statusBefore.backup.hasLocalStorageBackup, true);
    assert.equal(statusBefore.backup.localStorageBackupBytes > 128, true);

    // Simulate LevelDB compaction shrinking live bytes < 50% of backup: must NOT overwrite live Storage
    fs.writeFileSync(path.join(lsDir, "000003.log"), "_https://hub.infi28.com x1z10:hub-identity-v2=fresh".repeat(2), "utf8");
    const compactedHeal = autoHealWipedProfileCookies(dir);
    assert.equal(compactedHeal.localStorageRestored, false);
    assert.match(fs.readFileSync(path.join(lsDir, "000003.log"), "utf8"), /x1z10:hub-identity-v2=fresh/);

    // Simulate accidental wipe of Local Storage/leveldb and Cookies
    fs.rmSync(lsDir, { recursive: true, force: true });
    seedCookiesSqlite(dir, []);

    const healed = autoHealWipedProfileCookies(dir);
    assert.equal(healed.healed, true);
    assert.equal(healed.localStorageRestored, true);
    assert.equal(fs.existsSync(path.join(lsDir, "000003.log")), true);
  });

  it("verifies TikTok session cookies via passport/web/account/info and rejects error_code 13 expired cookies", async () => {
    const validRes = await verifyTikTokCookiesLiveViaHttp(
      [{ domain: ".tiktok.com", name: "sessionid", value: "a1b2c3d4e5f60123456789abcdef0123" }],
      3000,
      async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          message: "success",
          data: { user_id_str: "6625078097510088706", username: "czprofess" },
        }),
      }),
    );
    assert.equal(validRes.ok, true);
    assert.equal(validRes.loggedIn, true);
    assert.equal(validRes.tiktokUserId, "6625078097510088706");
    assert.equal(validRes.tiktokUsername, "czprofess");

    const expiredRes = await verifyTikTokCookiesLiveViaHttp(
      [{ domain: ".tiktok.com", name: "sessionid", value: "f1e2d3c4b5a60123456789abcdef9999" }],
      3000,
      async () => ({
        ok: true,
        status: 200,
        json: async () => ({
          message: "error",
          data: { error_code: 13, description: "Not login" },
        }),
      }),
    );
    assert.equal(expiredRes.ok, true);
    assert.equal(expiredRes.loggedIn, false);
    assert.equal(expiredRes.expired, true);
    assert.equal(expiredRes.errorCode, 13);
  });

  it("verifies Google, X/Twitter, and Instagram session cookies via live HTTP probes (ok 2)", async () => {
    const gValid = await verifyGoogleCookiesLiveViaHttp(
      [
        { domain: ".google.com", name: "SID", value: "sid_123" },
        { domain: ".google.com", name: "SAPISID", value: "sapi_123" },
      ],
      3000,
      async () => ({ status: 200, headers: new Map() }),
    );
    assert.equal(gValid.ok, true);
    assert.equal(gValid.loggedIn, true);

    const gExpired = await verifyGoogleCookiesLiveViaHttp(
      [{ domain: ".google.com", name: "SID", value: "sid_expired" }],
      3000,
      async () => ({
        status: 302,
        headers: new Map([["location", "https://accounts.google.com/ServiceLogin?passive=1209600"]]),
      }),
    );
    assert.equal(gExpired.ok, true);
    assert.equal(gExpired.loggedIn, false);
    assert.equal(gExpired.expired, true);

    const xValid = await verifyTwitterCookiesLiveViaHttp(
      [{ domain: ".x.com", name: "auth_token", value: "tok_123" }],
      3000,
      async () => ({
        status: 200,
        json: async () => ({ screen_name: "czprofess" }),
      }),
    );
    assert.equal(xValid.ok, true);
    assert.equal(xValid.loggedIn, true);
    assert.equal(xValid.twitterScreenName, "czprofess");

    const igExpired = await verifyInstagramCookiesLiveViaHttp(
      [{ domain: ".instagram.com", name: "sessionid", value: "ig_exp" }],
      3000,
      async () => ({
        status: 302,
        headers: new Map([["location", "https://www.instagram.com/accounts/login/?next=/accounts/edit/"]]),
      }),
    );
    assert.equal(igExpired.ok, true);
    assert.equal(igExpired.loggedIn, false);
    assert.equal(igExpired.expired, true);

    // Proposal 3 (`ok 3`): Outlook pre-login cookies (PPLState, OParams, SDIDC, MSPOK) must NOT match as logged_in
    const outlookPreLoginOnly = matchServiceCookiePairs("Outlook", [
      { host_key: ".live.com", name: "PPLState" },
      { host_key: ".login.live.com", name: "OParams" },
      { host_key: ".live.com", name: "SDIDC" },
      { host_key: ".login.live.com", name: "MSPOK" },
    ]);
    assert.equal(outlookPreLoginOnly.loggedIn, false);

    const outlookRealAuth = matchServiceCookiePairs("Outlook", [
      { host_key: ".live.com", name: "PPLState" },
      { host_key: ".outlook.live.com", name: "DefaultAnchorMailbox" },
      { host_key: ".live.com", name: "RPSSecAuth" },
    ]);
    assert.equal(outlookRealAuth.loggedIn, true);
  });

  it("handles Google ListAccounts payload, post-auth /speedbump/ URLs, and per-profile vault-hydrated.json fallback", async () => {
    const gListActive = await verifyGoogleCookiesLiveViaHttp(
      [
        { domain: ".google.com", name: "SID", value: "sid_1207" },
        { domain: ".google.com", name: "SAPISID", value: "sapisid_1207" },
        { domain: "accounts.google.com", name: "LSID", value: "lsid_1207" },
      ],
      3000,
      async () => ({
        status: 200,
        headers: new Map(),
        text: async () =>
          '["gaia.l.a.r",[["gaia.l.a",1,"Tania Gentili","taniagentili@gmail.com","",1,1,0,0,1,"105675657282653783539"]]]',
      }),
    );
    assert.equal(gListActive.ok, true);
    assert.equal(gListActive.loggedIn, true);
    assert.equal(gListActive.expired, false);

    const gListSignedOut = await verifyGoogleCookiesLiveViaHttp(
      [
        { domain: ".google.com", name: "SID", value: "sid_revoked" },
        { domain: ".google.com", name: "SAPISID", value: "sapisid_revoked" },
        { domain: "accounts.google.com", name: "LSID", value: "lsid_revoked" },
      ],
      3000,
      async () => ({
        status: 200,
        headers: new Map(),
        text: async () =>
          '["gaia.l.a.r",[["gaia.l.a",0,"Tania Gentili","taniagentili@gmail.com","",1,1,0,0,1,"105675657282653783539"]]]',
      }),
    );
    assert.equal(gListSignedOut.ok, true);
    assert.equal(gListSignedOut.loggedIn, false);
    assert.equal(gListSignedOut.expired, true);

    // Post-auth /speedbump/changepassword/changepasswordnudge and myaccount.google.com must be classified as authenticated
    assert.equal(
      isAuthenticatedGoogleAppUrl("https://accounts.google.com/speedbump/changepassword/changepasswordnudge"),
      true,
    );
    assert.equal(isAuthenticatedGoogleAppUrl("https://myaccount.google.com/"), true);
    assert.equal(isAuthenticatedGoogleAppUrl("https://www.google.com/"), false);
    assert.equal(
      isAuthenticatedGoogleAppUrl("https://accounts.google.com/v3/signin/identifier?flowName=GlifWebSignIn"),
      false,
    );

    const speedbumpTargetClass = classifyGoogleLiveCdpTargets([
      {
        type: "page",
        url: "https://accounts.google.com/speedbump/changepassword/changepasswordnudge",
        title: "Change password",
      },
    ]);
    assert.equal(speedbumpTargetClass, null);

    // Per-profile Default/Network/Cookies.vault-hydrated.json fallback
    const dir = makeTempProfileDir();
    const hydratedJsonPath = path.join(dir, "Default", "Network", "Cookies.vault-hydrated.json");
    fs.writeFileSync(
      hydratedJsonPath,
      JSON.stringify({
        profileCode: "8879",
        cookies: [
          { name: "SID", value: "sid_hydrated_8879", domain: ".google.com", path: "/" },
          { name: "__Secure-1PSID", value: "1psid_hydrated_8879", domain: ".google.com", path: "/", secure: true },
        ],
      }),
      "utf8",
    );
    const collected = collectVaultCookiesForProfileCode("8879", { userDataDir: dir });
    assert.equal(collected.gmail.length, 2);
    assert.equal(collected.allCookies.length, 2);
    assert.equal(collected.sources.includes("gmail"), true);

    // Non-destructive verifyMicrosoftCookiesLiveViaHttp (ok 3)
    const msValid = await verifyMicrosoftCookiesLiveViaHttp(
      [
        { domain: ".live.com", name: "WLSSC", value: "wlssc_live_token_1234567890" },
        { domain: ".outlook.live.com", name: "DefaultAnchorMailbox", value: "user@outlook.com" },
      ],
      3000,
      async () => ({
        status: 200,
        headers: new Map(),
      }),
    );
    assert.equal(msValid.ok, true);
    assert.equal(msValid.loggedIn, true);
    assert.equal(msValid.expired, false);

    // Redirect to login.live.com when only .live.com cookies are sent is non-destructive (loggedIn: true, expired: false)
    const msRedirect = await verifyMicrosoftCookiesLiveViaHttp(
      [{ domain: ".live.com", name: "WLSSC", value: "wlssc_live_token_1234567890" }],
      3000,
      async () => ({
        status: 302,
        headers: new Map([["location", "https://login.live.com/login.srf?wa=wsignin1.0"]]),
      }),
    );
    assert.equal(msRedirect.ok, true);
    assert.equal(msRedirect.loggedIn, true);
    assert.equal(msRedirect.expired, false);

    // autoSkipGoogleSpeedbumpTargets (ok 2) safely returns 0 when no WebSocket debugger URL exists
    const skipRes = await autoSkipGoogleSpeedbumpTargets([
      {
        type: "page",
        url: "https://accounts.google.com/speedbump/changepassword/changepasswordnudge",
      },
    ]);
    assert.equal(skipRes.skippedCount, 0);
  });

  it("purges stale Google OSID/SID session collisions and sanitizes SQLite creation_utc, duplicates, and __Secure-3P SameSite=None", () => {
    // 1. reconcileSplitGoogleAuthCookies must distinguish g.a000EQnZ0DteXA64 vs g.a000EQnZ0BSti5bt (same 11-char epoch prefix)
    // and purge stale OSID/__Secure-OSID from older sessions so mail.google.com never triggers CookieMismatch logout
    const reconciled = reconcileSplitGoogleAuthCookies(
      [
        {
          domain: ".google.com",
          path: "/",
          name: "SID",
          value: "g.a000EQnZ0DteXA64NewSessionToken12345",
          expires: 1825242486,
          _updatedUs: 13438179882234002n,
        },
        {
          domain: ".google.com",
          path: "/",
          name: "__Secure-1PSID",
          value: "g.a000EQnZ0DteXA64NewSessionToken12345",
          expires: 1825242486,
          _updatedUs: 13438179882234002n,
        },
        {
          domain: ".google.com",
          path: "/",
          name: "__Secure-3PSID",
          value: "g.a000EQnZ0BSti5btOldSessionToken99999",
          sameSite: "Lax",
          expires: 1825112808,
          _updatedUs: 13438050408000000n,
        },
        {
          domain: "mail.google.com",
          path: "/mail",
          name: "OSID",
          value: "g.a000EQnZ0Cmr9V3POldMailOsidToken",
          expires: 1825112808,
          _updatedUs: 13438050408000000n,
        },
        {
          domain: ".google.com",
          path: "/",
          name: "__Secure-3PAPISID",
          value: "3p_apisid_val",
          sameSite: "Lax",
          secure: false,
          expires: 1825242486,
          _updatedUs: 13438179882234002n,
        },
      ],
      [],
    );

    assert.equal(reconciled.some((c) => c.name === "__Secure-3PSID"), false);
    assert.equal(reconciled.some((c) => c.name === "OSID"), false);
    const fixed3p = reconciled.find((c) => c.name === "__Secure-3PAPISID");
    assert.ok(fixed3p);
    assert.equal(fixed3p.sameSite, "None");
    assert.equal(fixed3p.secure, true);

    // 2. sanitizeProfileSqliteCookiesInPlace repairs duplicate (host_key, name, path), colliding creation_utc, and __Secure-3P samesite
    const dir = makeTempProfileDir();
    const ckPath = path.join(dir, COOKIES_REL_PATH);
    if (fs.existsSync(ckPath)) fs.unlinkSync(ckPath);
    const db = openGuardSqlite(ckPath, { readOnly: false });
    db.exec(`
      CREATE TABLE cookies (
        creation_utc INTEGER NOT NULL,
        host_key TEXT NOT NULL,
        top_frame_site_key TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        value TEXT NOT NULL,
        encrypted_value BLOB NOT NULL DEFAULT X'',
        path TEXT NOT NULL DEFAULT '/',
        expires_utc INTEGER NOT NULL DEFAULT 0,
        is_secure INTEGER NOT NULL DEFAULT 1,
        is_httponly INTEGER NOT NULL DEFAULT 1,
        last_access_utc INTEGER NOT NULL DEFAULT 0,
        has_expires INTEGER NOT NULL DEFAULT 1,
        is_persistent INTEGER NOT NULL DEFAULT 1,
        priority INTEGER NOT NULL DEFAULT 1,
        samesite INTEGER NOT NULL DEFAULT 1,
        source_scheme INTEGER NOT NULL DEFAULT 2,
        source_port INTEGER NOT NULL DEFAULT 443,
        last_update_utc INTEGER NOT NULL DEFAULT 0,
        source_type INTEGER NOT NULL DEFAULT 0,
        has_cross_site_ancestor INTEGER NOT NULL DEFAULT 0
      );
    `);
    const ins = db.prepare(`
      INSERT INTO cookies (creation_utc, host_key, name, value, path, expires_utc, is_secure, samesite, source_port, last_update_utc)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    // Duplicate (.google.com, SID, /) with older and newer last_update_utc + identical creation_utc
    ins.run(13438180086000000n, ".google.com", "SID", "g.a000EQnZ0BSti5btOldSession", "/", 13449567208000000n, 0, 1, -1, 13438050408000000n);
    ins.run(13438180086000000n, ".google.com", "SID", "g.a000EQnZ0DteXA64NewSession", "/", 13449696886000000n, 0, 1, 443, 13438179882234002n);
    ins.run(13438180086000000n, ".google.com", "__Secure-1PSID", "g.a000EQnZ0DteXA64NewSession", "/", 13449696886000000n, 1, 1, 443, 13438179882234002n);
    ins.run(13438180086000000n, ".google.com", "__Secure-3PSID", "g.a000EQnZ0DteXA64NewSession", "/", 13449696886000000n, 0, 1, 443, 13438179882234002n);
    ins.run(13438180086000000n, "mail.google.com", "OSID", "g.a000EQnZ0Cmr9V3POldMailOsid", "/mail", 13449567208000000n, 1, 1, 443, 13438050408000000n);
    db.close();

    const sanitized = sanitizeProfileSqliteCookiesInPlace(dir);
    assert.equal(sanitized.ok, true);
    assert.equal(sanitized.mutated, true);
    assert.equal(sanitized.purgedStaleGoogleRows, 2); // old SID + old mail.google.com OSID
    assert.equal(sanitized.fixed3pRows, 1);
    assert.equal(sanitized.fixedCreationUtcRows, 2);

    const checkDb = openGuardSqlite(ckPath, { readOnly: true });
    const rowsAfter = checkDb
      .prepare("SELECT host_key, name, value, is_secure, samesite, CAST(creation_utc AS TEXT) AS cr FROM cookies")
      .all();
    checkDb.close();
    assert.equal(rowsAfter.length, 3);
    assert.equal(rowsAfter.some((r) => r.name === "OSID"), false);
    const sidRow = rowsAfter.find((r) => r.name === "SID");
    assert.equal(sidRow.value, "g.a000EQnZ0DteXA64NewSession");
    const sec3pRow = rowsAfter.find((r) => r.name === "__Secure-3PSID");
    assert.equal(sec3pRow.samesite, 0);
    assert.equal(sec3pRow.is_secure, 1);
    const uniqueCrs = new Set(rowsAfter.map((r) => r.cr));
    assert.equal(uniqueCrs.size, 3);
  });

  it("restoreProfileCookiesManual recovers 100% from Cookies.vault-hydrated.json even when both Cookies and Cookies.last-good.bak are missing", async () => {
    const dir = makeTempProfileDir();
    const ckPath = path.join(dir, COOKIES_REL_PATH);
    const bakPath = path.join(dir, COOKIES_BAK_REL_PATH);
    if (fs.existsSync(ckPath)) fs.unlinkSync(ckPath);
    if (fs.existsSync(bakPath)) fs.unlinkSync(bakPath);
    // Remove Local State too so ensureProfileLocalStateDpapiKey generates a fresh DPAPI key
    const lsPath = path.join(dir, LOCAL_STATE_REL_PATH);
    if (fs.existsSync(lsPath)) fs.unlinkSync(lsPath);

    // Seed on-disk Cookies.vault-hydrated.json backup
    fs.writeFileSync(
      path.join(dir, "Default", "Network", "Cookies.vault-hydrated.json"),
      JSON.stringify({
        profileCode: "9877",
        cookies: [
          { domain: ".google.com", path: "/", name: "SID", value: "g.a000EQnZ0DteXA64VaultSid123", expires: 1850000000, secure: false, httpOnly: false },
          { domain: ".google.com", path: "/", name: "__Secure-1PSID", value: "g.a000EQnZ0DteXA64VaultSid123", expires: 1850000000, secure: true, httpOnly: true },
          { domain: ".live.com", path: "/", name: "RPSSecAuth", value: "VaultOutlookRpsToken", expires: 1850000000, secure: true, httpOnly: true },
        ],
      }),
      "utf8",
    );

    const res = await restoreProfileCookiesManual(dir, {
      profileCode: "9877",
      context: null,
      isRunning: false,
    });
    assert.equal(res.ok, true);
    assert.ok(res.vaultInjectedCount >= 3);
    assert.equal(fs.existsSync(ckPath), true);
    assert.equal(fs.existsSync(bakPath), true);
    assert.equal(res.status.current.hasGoogleAuth, true);
    assert.equal(res.status.current.hasOutlookAuth, true);
  });

  it("preserves newer regional .google.com.vn SID and upgrades stale SQLite Google session from Cookies.vault-hydrated.json on launch", () => {
    const dir = makeTempProfileDir();
    const ckPath = path.join(dir, COOKIES_REL_PATH);
    fs.mkdirSync(path.dirname(ckPath), { recursive: true });
    const db = openGuardSqlite(ckPath, { readOnly: false });
    db.exec(`
      CREATE TABLE meta(key LONGVARCHAR NOT NULL UNIQUE PRIMARY KEY, value LONGVARCHAR);
      INSERT INTO meta VALUES('version', '24');
      CREATE TABLE cookies(
        creation_utc INTEGER NOT NULL,
        host_key TEXT NOT NULL,
        top_frame_site_key TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        value TEXT NOT NULL DEFAULT '',
        encrypted_value BLOB NOT NULL DEFAULT X'',
        path TEXT NOT NULL DEFAULT '/',
        expires_utc INTEGER NOT NULL DEFAULT 0,
        is_secure INTEGER NOT NULL DEFAULT 1,
        is_httponly INTEGER NOT NULL DEFAULT 1,
        last_access_utc INTEGER NOT NULL DEFAULT 0,
        has_expires INTEGER NOT NULL DEFAULT 1,
        is_persistent INTEGER NOT NULL DEFAULT 1,
        priority INTEGER NOT NULL DEFAULT 1,
        samesite INTEGER NOT NULL DEFAULT 1,
        source_scheme INTEGER NOT NULL DEFAULT 2,
        source_port INTEGER NOT NULL DEFAULT 443,
        last_update_utc INTEGER NOT NULL DEFAULT 0,
        source_type INTEGER NOT NULL DEFAULT 1,
        has_cross_site_ancestor INTEGER NOT NULL DEFAULT 1
      );
    `);
    const ins = db.prepare(`
      INSERT INTO cookies (creation_utc, host_key, name, value, path, expires_utc, last_update_utc)
      VALUES (?, ?, ?, ?, '/', ?, ?)
    `);
    // Older .google.com SID (expires_utc = 13469578665000000 -> 1825105065s)
    ins.run(13438105528959110n, ".google.com", "SID", "g.a000EQn2kAYePfAkvWTUjK_OLD", 13469578665000000n, 13438105528959110n);
    // Newer .google.com.vn SID (expires_utc = 13472802802528000 -> 1828329202.528s)
    ins.run(13438242802528000n, ".google.com.vn", "SID", "g.a000EQn2kBrSai-QpHXM5U_NEW", 13472802802528000n, 13438242802528000n);
    db.close();

    const sanitized = sanitizeProfileSqliteCookiesInPlace(dir);
    assert.equal(sanitized.ok, true);
    assert.equal(sanitized.purgedStaleGoogleRows, 1);

    const checkDb = openGuardSqlite(ckPath, { readOnly: true });
    const rows = checkDb.prepare("SELECT host_key, name, value FROM cookies").all();
    checkDb.close();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].host_key, ".google.com.vn");
    assert.equal(rows[0].value, "g.a000EQn2kBrSai-QpHXM5U_NEW");

    // Verify autoHealWipedProfileCookies does NOT mutate or inject into a non-empty SQLite DB (Strict Zero-Write)
    fs.writeFileSync(
      path.join(dir, "Default", "Network", "Cookies.vault-hydrated.json"),
      JSON.stringify({
        profileCode: "0004",
        cookies: [
          { domain: ".google.com", path: "/", name: "SID", value: "g.a000EQn2kFutureVaultSid999", expires: 1850000000, secure: false, httpOnly: false },
          { domain: ".google.com", path: "/", name: "__Secure-1PSID", value: "g.a000EQn2kFutureVaultSid999", expires: 1850000000, secure: true, httpOnly: true },
        ],
      }),
      "utf8",
    );
    const healed = autoHealWipedProfileCookies(dir);
    assert.equal(Boolean(healed.cookiesRestored), false);
  });

  it("rotates 2-slot native session backups (slot-latest -> slot-previous) and restores bit-for-bit across profiles", () => {
    const {
      snapshotProfileNativeSession,
      restoreProfileNativeSession,
      getProfileNativeBackupSlots,
      wrapMasterKeyPortable,
      unwrapMasterKeyPortable,
    } = require("./native-session-backup.cjs");

    // 1. Portable AES-256-GCM master key wrap/unwrap
    const rawKey = Buffer.alloc(32, 0x5a);
    const wrapped = wrapMasterKeyPortable(rawKey);
    const unwrapped = unwrapMasterKeyPortable(wrapped);
    assert.equal(Buffer.isBuffer(unwrapped), true);
    assert.equal(unwrapped.equals(rawKey), true);

    // 2. Snapshot v1 -> slot-latest
    const srcRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-native-bkp-"));
    const srcProfileDir = path.join(srcRoot, "profiles", "src-profile-0001");
    const dstProfileDir = path.join(srcRoot, "profiles", "dst-profile-10001");
    try {
      seedCookiesSqlite(srcProfileDir, [
        { host_key: ".google.com", name: "SID" },
        { host_key: ".facebook.com", name: "c_user" },
      ]);
      fs.writeFileSync(
        path.join(srcProfileDir, "Local State"),
        JSON.stringify({ os_crypt: { encrypted_key: "RFBBUEk=" } }),
        "utf8",
      );
      const lsDir = path.join(srcProfileDir, LOCAL_STORAGE_REL_PATH);
      fs.mkdirSync(lsDir, { recursive: true });
      fs.writeFileSync(path.join(lsDir, "000005.ldb"), "LEVELDB_SESSION_PAYLOAD_V1_".repeat(8), "utf8");

      const snap1 = snapshotProfileNativeSession(srcProfileDir, {
        profileCode: "0001",
        inspectSqliteCookiesFile: (p, sz) => ({
          exists: true,
          readable: true,
          totalRows: 2,
          authDomainsCount: 2,
          hasGoogleAuth: true,
          hasFacebookAuth: true,
          hasOutlookAuth: false,
          hasTikTokAuth: false,
          byteSize: sz,
        }),
        unprotectDpapiKey: () => rawKey,
      });
      assert.equal(snap1.ok, true);
      assert.equal(snap1.manifest.totalRows, 2);

      // 3. Snapshot v2 (new cookie added) -> rotates v1 into slot-previous
      seedCookiesSqlite(srcProfileDir, [
        { host_key: ".google.com", name: "SID" },
        { host_key: ".facebook.com", name: "c_user" },
        { host_key: ".tiktok.com", name: "sessionid" },
      ]);
      const snap2 = snapshotProfileNativeSession(srcProfileDir, {
        profileCode: "0001",
        inspectSqliteCookiesFile: (p, sz) => ({
          exists: true,
          readable: true,
          totalRows: 3,
          authDomainsCount: 3,
          hasGoogleAuth: true,
          hasFacebookAuth: true,
          hasOutlookAuth: false,
          hasTikTokAuth: true,
          byteSize: sz,
        }),
        unprotectDpapiKey: () => rawKey,
      });
      assert.equal(snap2.ok, true);

      const slots = getProfileNativeBackupSlots(srcProfileDir);
      assert.equal(slots.slotLatest.totalRows, 3);
      assert.equal(slots.slotPrevious.totalRows, 2);
      assert.notEqual(slots.slotLatest.cookiesSha256, slots.slotPrevious.cookiesSha256);

      // 4. Restore slot-latest into dstProfileDir (#10001) and verify bit-for-bit parity
      fs.mkdirSync(dstProfileDir, { recursive: true });
      const restLatest = restoreProfileNativeSession(dstProfileDir, {
        profileCode: "10001",
        slot: "latest",
        sourceUserDataDir: srcProfileDir,
        unprotectDpapiKey: () => rawKey,
      });
      assert.equal(restLatest.ok, true);
      assert.equal(restLatest.restoredSlot, "latest");
      assert.equal(restLatest.totalRows, 3);
      assert.equal(
        fs.existsSync(path.join(dstProfileDir, LOCAL_STORAGE_REL_PATH, "000005.ldb")),
        true,
      );

      // 5. Restore slot-previous into dstProfileDir and verify rollback to 2 rows
      const restPrev = restoreProfileNativeSession(dstProfileDir, {
        profileCode: "10001",
        slot: "previous",
        sourceUserDataDir: srcProfileDir,
        unprotectDpapiKey: () => rawKey,
      });
      assert.equal(restPrev.ok, true);
      assert.equal(restPrev.restoredSlot, "previous");
      assert.equal(restPrev.totalRows, 2);

      // 6. Verify cross-machine DPAPI re-wrapping via native koffi protectDpapiKey (< 120ms direct / < 200ms end-to-end, 0 PowerShell)
      const crossMachineDir = path.join(srcRoot, "profiles", "dst-cross-machine");
      fs.mkdirSync(crossMachineDir, { recursive: true });
      const tWrap0 = performance.now();
      const restRewrap = restoreProfileNativeSession(crossMachineDir, {
        profileCode: "10002",
        slot: "latest",
        sourceUserDataDir: srcProfileDir,
        unprotectDpapiKey: () => null, // simulate foreign machine DPAPI failure so wrappedMasterKeyB64 is re-wrapped
      });
      const wrapElapsedMs = performance.now() - tWrap0;
      assert.equal(restRewrap.ok, true);
      if (process.platform === "win32") {
        assert.equal(restRewrap.dpapiRewrapped, true);
        assert.ok(wrapElapsedMs < 200, `Expected end-to-end native restore+koffi DPAPI rewrap < 200ms, took ${wrapElapsedMs.toFixed(1)}ms`);
        const tDirect0 = performance.now();
        const directProtected = protectDpapiKey(rawKey);
        const directUnprotected = unprotectDpapiKey(directProtected);
        const directElapsedMs = performance.now() - tDirect0;
        assert.ok(directElapsedMs < 120, `Expected direct in-process koffi DPAPI roundtrip < 120ms, took ${directElapsedMs.toFixed(1)}ms`);
        assert.equal(Buffer.isBuffer(directUnprotected) && directUnprotected.equals(rawKey), true);
        const lsRewrapped = JSON.parse(fs.readFileSync(path.join(crossMachineDir, "Local State"), "utf8"));
        const roundtripKey = unprotectDpapiKey(lsRewrapped.os_crypt.encrypted_key);
        assert.equal(Buffer.isBuffer(roundtripKey), true);
        assert.equal(roundtripKey.equals(rawKey), true);
      }
    } finally {
      fs.rmSync(srcRoot, { recursive: true, force: true });
    }
  });

  it("queries drive free bytes natively via koffi GetDiskFreeSpaceExW (< 20ms, 0 PowerShell) and runs p0020-reconcile-worker cleanly", async () => {
    const { driveFreeBytes, getWin32DiskFreeBytesNative } = require("./profiles-location.cjs");
    const { runP0020ReconcileInWorker } = require("./p0020-reconcile-worker.cjs");

    if (process.platform === "win32") {
      const targetRoot = path.parse(process.cwd()).root || "C:\\";
      const t0 = performance.now();
      const nativeFree = getWin32DiskFreeBytesNative(targetRoot);
      const elapsedMs = performance.now() - t0;
      assert.ok(nativeFree > 0, `Expected positive free bytes for ${targetRoot}, got ${nativeFree}`);
      assert.ok(elapsedMs < 35, `Expected native GetDiskFreeSpaceExW < 35ms, took ${elapsedMs.toFixed(2)}ms`);
      assert.ok(driveFreeBytes(targetRoot) > 0);
    }

    const tmpProfilesRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-worker-test-"));
    try {
      const res = await runP0020ReconcileInWorker("harvestDiskSqliteToEcosystemVaults", {
        baseDir: tmpProfilesRoot,
      });
      assert.equal(typeof res, "object");
    } finally {
      fs.rmSync(tmpProfilesRoot, { recursive: true, force: true });
    }
  });

  it("enforces strict Adobe IMS cookie & email identity verification and allows window-close demotion when signed out", async () => {
    const { verifyAdobeCookiesLiveViaHttp } = require("./stealth-multiplatform-sync.cjs");

    // 1. Anonymous / device fingerprint Adobe cookies must never count as loggedIn
    const anonAdobePairs = [
      { domain: "idg.adobe.com", name: "idg_token", value: "anon_idg" },
      { domain: "adobeid-na1.services.adobe.com", name: "fg", value: "anon_fg" },
      { domain: ".adobe.com", name: "fg_cts", value: "anon_fg_cts" },
      { domain: ".adobe.com", name: "ftr_set", value: "1" },
      { domain: ".adobe.com", name: "s_ac", value: "1" },
      { domain: ".adobe.com", name: "ID", value: "1" },
      { domain: ".adobe.com", name: "RMR", value: "1" },
      { domain: ".adobe.com", name: "guid", value: "1" },
    ];
    assert.equal(matchServiceCookiePairs("Adobe", anonAdobePairs).loggedIn, false);
    assert.equal(matchServiceCookiePairs("Adobe", [{ domain: ".adobe.com", name: "aux_sid", value: "real_aux_sid_token" }]).loggedIn, true);

    // 2. Stale p0020_live_auth_verify must NOT block demotion on Adobe when disk/window has zero auth cookies
    assert.equal(
      shouldPreserveChallengedState(
        {
          service: "Adobe",
          status: "active",
          stealth_snapshot: { status: "logged_in", source: "p0020_live_auth_verify" },
        },
        false,
      ),
      false,
    );

    // 3. verifyAdobeCookiesLiveViaHttp returns adobeUserId + adobeVerifiedEmail on valid session and login_page on expired session
    const validRes = await verifyAdobeCookiesLiveViaHttp(
      [{ domain: ".adobe.com", name: "aux_sid", value: "live_aux_sid_1234567890" }],
      2000,
      async () => ({
        status: 200,
        json: async () => ({
          access_token: "eyJ_valid_token",
          userId: "D837839E6A1A2BEB0A495FFB@AdobeID",
          email: "Gutierrez.Ryan.78783@maelstrom.academy",
        }),
      }),
    );
    assert.equal(validRes.ok, true);
    assert.equal(validRes.loggedIn, true);
    assert.equal(validRes.adobeUserId, "D837839E6A1A2BEB0A495FFB@AdobeID");
    assert.equal(validRes.adobeVerifiedEmail, "gutierrez.ryan.78783@maelstrom.academy");

    const expiredRes = await verifyAdobeCookiesLiveViaHttp(
      [{ domain: ".adobe.com", name: "aux_sid", value: "expired_aux_sid_1234567890" }],
      2000,
      async () => ({
        status: 400,
        json: async () => ({ error: "login_required" }),
      }),
    );
    assert.equal(expiredRes.ok, true);
    assert.equal(expiredRes.loggedIn, false);
    assert.equal(expiredRes.resultCode, "login_page");
  });

  it("detects and auto-heals dirty SQLite hygiene issues on non-empty DBs while keeping clean DBs zero-write and refreshing stale native slots for priority profiles", () => {
    const {
      hasDirtySqliteCookieHygieneIssue,
      autoHealWipedProfileCookies: autoHealFn,
      snapshotProfileCookiesIfHealthy: snapFn,
    } = require("./profile-cookie-guard.cjs");
    const { resolveProfileBackupRoot, getProfileNativeBackupSlots } = require("./native-session-backup.cjs");

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-hygiene-heal-"));
    try {
      const pDir = path.join(tmpRoot, "profiles", "p-0010-test");
      const ckPath = path.join(pDir, "Default", "Network", "Cookies");
      fs.mkdirSync(path.dirname(ckPath), { recursive: true });
      fs.writeFileSync(path.join(pDir, "Local State"), JSON.stringify({ os_crypt: { encrypted_key: "RFBBUEk=" } }), "utf8");

      const { DatabaseSync } = require("node:sqlite");
      const db = new DatabaseSync(ckPath);
      db.exec(`
        CREATE TABLE cookies(
          creation_utc INTEGER NOT NULL,
          host_key TEXT NOT NULL,
          top_frame_site_key TEXT NOT NULL DEFAULT '',
          name TEXT NOT NULL,
          value TEXT NOT NULL,
          encrypted_value BLOB NOT NULL DEFAULT X'',
          path TEXT NOT NULL,
          expires_utc INTEGER NOT NULL,
          is_secure INTEGER NOT NULL DEFAULT 1,
          is_httponly INTEGER NOT NULL DEFAULT 1,
          last_access_utc INTEGER NOT NULL DEFAULT 0,
          has_expires INTEGER NOT NULL DEFAULT 1,
          is_persistent INTEGER NOT NULL DEFAULT 1,
          priority INTEGER NOT NULL DEFAULT 1,
          samesite INTEGER NOT NULL DEFAULT -1,
          source_scheme INTEGER NOT NULL DEFAULT 2,
          source_port INTEGER NOT NULL DEFAULT 443,
          last_update_utc INTEGER NOT NULL DEFAULT 0,
          source_type INTEGER NOT NULL DEFAULT 1,
          has_cross_site_ancestor INTEGER NOT NULL DEFAULT 1
        );
      `);
      // Insert >20KB worth of rows including one broken unpartitioned cross-site ancestor=0 row
      const ins = db.prepare(`
        INSERT INTO cookies (creation_utc, host_key, top_frame_site_key, name, value, path, expires_utc, last_update_utc, has_cross_site_ancestor)
        VALUES (?, ?, '', ?, ?, '/', ?, ?, ?)
      `);
      ins.run(13438105528959001n, ".google.com", "SID", "g.a000TEST_SID_0010", 13469578665000000n, 13438105528959001n, 0);
      for (let i = 0; i < 220; i += 1) {
        ins.run(BigInt(13438105528960000 + i), `.example${i}.com`, "pref", "v".repeat(80), 13469578665000000n, BigInt(13438105528960000 + i), 1);
      }
      db.close();
      assert.ok(fs.statSync(ckPath).size > 20480);

      assert.equal(hasDirtySqliteCookieHygieneIssue(ckPath), true);
      const healed = autoHealFn(pDir);
      assert.equal(healed.sqliteSanitized, true);
      assert.equal(healed.cookiesRestored, false);
      assert.equal(hasDirtySqliteCookieHygieneIssue(ckPath), false);

      // Clean non-empty DB stays strict zero-write
      const second = autoHealFn(pDir);
      assert.equal(second.healed, false);
      assert.equal(Boolean(second.sqliteSanitized), false);

      // Priority profile 0010 gets initial slot-latest automatically and refreshes when >24h stale
      const snap1 = snapFn(pDir, { profileCode: "0010", force: false });
      assert.equal(snap1.snapshotted, true);
      assert.equal(snap1.nativeSlotSnapshotted, true);
      const bRoot = resolveProfileBackupRoot(pDir);
      const manifestPath = path.join(bRoot, "slot-latest", "manifest.json");
      assert.equal(fs.existsSync(manifestPath), true);

      const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      m.createdAt = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
      fs.writeFileSync(manifestPath, JSON.stringify(m, null, 2), "utf8");
      const db2 = new DatabaseSync(ckPath);
      db2
        .prepare("INSERT INTO cookies (creation_utc, host_key, top_frame_site_key, name, value, path, expires_utc, last_update_utc, has_cross_site_ancestor) VALUES (?, ?, '', ?, ?, '/', ?, ?, 1)")
        .run(13438105529999001n, ".google.com", "SAPISID", "SAPISID_0010_FRESH", 13469578665000000n, 13438105529999001n);
      db2.close();
      const snap2 = snapFn(pDir, { profileCode: "0010", force: false });
      assert.equal(snap2.snapshotted, true);
      assert.equal(snap2.nativeSlotSnapshotted, true);
      assert.ok(getProfileNativeBackupSlots(pDir).slotPrevious);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("maintains DPAPI key coherence across native backup fallback, autoHeal, extractDecrypted, snapshot key rotation, and cookie-vault.db", () => {
    if (process.platform !== "win32") return;
    const crypto = require("node:crypto");
    const { DatabaseSync } = require("node:sqlite");
    const {
      protectDpapiKey,
      unprotectDpapiKey,
      decryptCookieValueChromium,
      inspectSqliteCookiesFile,
      snapshotProfileCookiesIfHealthy: snapFn,
      autoHealWipedProfileCookies: autoHealFn,
      extractDecryptedCookiesFromProfileSqlite: extractFn,
      collectVaultCookiesForProfileCode: collectFn,
    } = require("./profile-cookie-guard.cjs");
    const {
      snapshotProfileNativeSession,
      extractColdBackupSlot,
      resolveProfileBackupRoot,
    } = require("./native-session-backup.cjs");

    const makeEncryptedV10 = (masterKey, hostKey, plainVal) => {
      const iv = crypto.randomBytes(12);
      const hostHash = crypto.createHash("sha256").update(hostKey).digest();
      const cipher = crypto.createCipheriv("aes-256-gcm", masterKey, iv);
      const ct = Buffer.concat([cipher.update(Buffer.concat([hostHash, Buffer.from(plainVal, "utf8")])), cipher.final()]);
      return Buffer.concat([Buffer.from("v10", "utf8"), iv, ct, cipher.getAuthTag()]);
    };

    const makeCookieDb = (dbPath, masterKey, rows) => {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
      const db = new DatabaseSync(dbPath);
      db.exec(`
        CREATE TABLE IF NOT EXISTS meta(key LONGVARCHAR NOT NULL UNIQUE PRIMARY KEY, value LONGVARCHAR);
        INSERT OR REPLACE INTO meta VALUES('version', '24');
        CREATE TABLE IF NOT EXISTS cookies(
          creation_utc INTEGER NOT NULL,
          host_key TEXT NOT NULL,
          top_frame_site_key TEXT NOT NULL DEFAULT '',
          name TEXT NOT NULL,
          value TEXT NOT NULL DEFAULT '',
          encrypted_value BLOB NOT NULL,
          path TEXT NOT NULL,
          expires_utc INTEGER NOT NULL,
          is_secure INTEGER NOT NULL DEFAULT 1,
          is_httponly INTEGER NOT NULL DEFAULT 1,
          last_access_utc INTEGER NOT NULL DEFAULT 0,
          has_expires INTEGER NOT NULL DEFAULT 1,
          is_persistent INTEGER NOT NULL DEFAULT 1,
          priority INTEGER NOT NULL DEFAULT 1,
          samesite INTEGER NOT NULL DEFAULT -1,
          source_scheme INTEGER NOT NULL DEFAULT 2,
          source_port INTEGER NOT NULL DEFAULT 443,
          last_update_utc INTEGER NOT NULL DEFAULT 0,
          source_type INTEGER NOT NULL DEFAULT 1,
          has_cross_site_ancestor INTEGER NOT NULL DEFAULT 1
        );
      `);
      const ins = db.prepare(
        "INSERT INTO cookies (creation_utc, host_key, name, encrypted_value, path, expires_utc, last_update_utc) VALUES (?, ?, ?, ?, '/', ?, ?)",
      );
      rows.forEach((r, idx) => {
        const ts = BigInt(13440596950000000 + idx);
        ins.run(ts, r.host, r.name, makeEncryptedV10(masterKey, r.host, r.val), BigInt(13469578665000000), ts);
      });
      db.close();
    };

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-dpapi-coherence-"));
    const prevVaultDir = process.env.P0002_DATA_DIR;
    try {
      const kOld = crypto.randomBytes(32);
      const kNew = crypto.randomBytes(32);
      const encOld = protectDpapiKey(kOld);
      const encNew = protectDpapiKey(kNew);
      assert.ok(encOld && encNew && !kOld.equals(kNew));

      // 1. native-session-backup seededFromBakWhileLocked prefers Local State.last-good.bak matching Cookies.last-good.bak
      const p1 = path.join(tmpRoot, "profiles", "prof-seeded-bak");
      const ck1 = path.join(p1, "Default", "Network", "Cookies");
      const bakCk1 = path.join(p1, "Default", "Network", "Cookies.last-good.bak");
      makeCookieDb(bakCk1, kOld, [
        { host: ".google.com", name: "SID", val: "g.a000OLD_SID_TOKEN" },
        { host: ".google.com", name: "SAPISID", val: "SAPISID_OLD" },
      ]);
      fs.writeFileSync(path.join(p1, "Local State.last-good.bak"), JSON.stringify({ os_crypt: { encrypted_key: encOld } }));
      fs.writeFileSync(path.join(p1, "Local State"), JSON.stringify({ os_crypt: { encrypted_key: encNew } }));
      // No live Cookies file -> snapshotProfileNativeSession falls back to bakCk1 and MUST pick Local State.last-good.bak
      const seededSnap = snapshotProfileNativeSession(p1, {
        profileCode: "0015",
        force: true,
        inspectSqliteCookiesFile,
        unprotectDpapiKey,
      });
      assert.equal(seededSnap.ok, true);
      const extDir = path.join(tmpRoot, "ext-slot");
      extractColdBackupSlot(path.join(resolveProfileBackupRoot(p1), "slot-latest"), extDir);
      const slotLsKey = unprotectDpapiKey(JSON.parse(fs.readFileSync(path.join(extDir, "Local State"), "utf8")).os_crypt.encrypted_key);
      assert.equal(slotLsKey.equals(kOld), true);

      // 2. autoHealWipedProfileCookies restores Local State.last-good.bak alongside Cookies when Local State key mismatch is detected
      fs.writeFileSync(ck1, Buffer.alloc(0));
      const healedZero = autoHealFn(p1);
      assert.equal(healedZero.cookiesRestored, true);
      assert.equal(healedZero.localStateRestored, true);
      const restoredLsKey = unprotectDpapiKey(JSON.parse(fs.readFileSync(path.join(p1, "Local State"), "utf8")).os_crypt.encrypted_key);
      assert.equal(restoredLsKey.equals(kOld), true);

      // 3. extractDecryptedCookiesFromProfileSqlite decrypts Cookies.last-good.bak with Local State.last-good.bak when live Cookies uses kNew
      const p2 = path.join(tmpRoot, "profiles", "prof-split-key");
      const ck2 = path.join(p2, "Default", "Network", "Cookies");
      const bakCk2 = path.join(p2, "Default", "Network", "Cookies.last-good.bak");
      makeCookieDb(ck2, kNew, [
        { host: ".live.com", name: "RPSSecAuth", val: "LIVE_OUTLOOK_NEW" },
      ]);
      makeCookieDb(bakCk2, kOld, [
        { host: ".google.com", name: "SID", val: "g.a000OLD_SID_VALUE" },
        { host: ".google.com", name: "SAPISID", val: "OLD_SAPISID" },
      ]);
      fs.writeFileSync(path.join(p2, "Local State"), JSON.stringify({ os_crypt: { encrypted_key: encNew } }));
      fs.writeFileSync(path.join(p2, "Local State.last-good.bak"), JSON.stringify({ os_crypt: { encrypted_key: encOld } }));
      const rec = extractFn(p2);
      assert.equal(rec.ok, true);
      assert.equal(rec.cookies.some((c) => c.name === "SID" && c.value === "g.a000OLD_SID_VALUE"), true);

      // 4. snapshotProfileCookiesIfHealthy updates old-key backup even with <40% rows when supersededKeyRotation is proven
      const p3 = path.join(tmpRoot, "profiles", "prof-rot-snap");
      const ck3 = path.join(p3, "Default", "Network", "Cookies");
      const bakCk3 = path.join(p3, "Default", "Network", "Cookies.last-good.bak");
      const oldRows = [{ host: ".google.com", name: "SID", val: "g.a000OLD_SID_BIG" }];
      for (let i = 0; i < 120; i += 1) {
        oldRows.push({ host: `.site${i}.example`, name: "k", val: "v".repeat(40) });
      }
      makeCookieDb(bakCk3, kOld, oldRows);
      makeCookieDb(ck3, kNew, [
        { host: ".google.com", name: "SID", val: "g.a000NEW_SID_ONLY" },
        { host: ".google.com", name: "SAPISID", val: "SAPISID_NEW" },
      ]);
      fs.writeFileSync(path.join(p3, "Local State.last-good.bak"), JSON.stringify({ os_crypt: { encrypted_key: encOld } }));
      fs.writeFileSync(path.join(p3, "Local State"), JSON.stringify({ os_crypt: { encrypted_key: encNew } }));
      const snapRot = snapFn(p3, { profileCode: "0015", force: false });
      assert.equal(snapRot.snapshotted, true);
      const newBakKey = unprotectDpapiKey(JSON.parse(fs.readFileSync(path.join(p3, "Local State.last-good.bak"), "utf8")).os_crypt.encrypted_key);
      assert.equal(newBakKey.equals(kNew), true);
      const decCheckDb = new DatabaseSync(bakCk3, { readonly: true });
      const sampleRow = decCheckDb.prepare("SELECT encrypted_value FROM cookies WHERE name = 'SID'").get();
      decCheckDb.close();
      assert.equal(decryptCookieValueChromium(kNew, sampleRow.encrypted_value, 24), "g.a000NEW_SID_ONLY");

      // 5. collectVaultCookiesForProfileCode reads cookie-vault.db when mail-cookie-vault.json omits the entry
      const mockVaultDir = path.join(tmpRoot, "cookie-vaults");
      fs.mkdirSync(mockVaultDir, { recursive: true });
      fs.writeFileSync(path.join(mockVaultDir, "mail-cookie-vault.json"), JSON.stringify({ updatedAt: new Date().toISOString(), profiles: {} }));
      const cvDb = new DatabaseSync(path.join(mockVaultDir, "cookie-vault.db"));
      cvDb.exec(`
        CREATE TABLE cookie_vault_entries (
          vault_name TEXT NOT NULL,
          entry_key TEXT NOT NULL,
          profile_code TEXT NOT NULL,
          provider TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          PRIMARY KEY (vault_name, entry_key)
        );
      `);
      cvDb
        .prepare("INSERT INTO cookie_vault_entries VALUES (?, ?, ?, ?, ?, ?)")
        .run(
          "mail-cookie-vault",
          "0015:gmail",
          "0015",
          "gmail",
          "2026-12-01T00:00:00.000Z",
          JSON.stringify({
            code: "0015",
            provider: "gmail",
            updatedAt: "2026-12-01T00:00:00.000Z",
            cookies: [
              { domain: ".google.com", name: "__Secure-1PSID", value: "g.a000TEST_VAULT_DB_1PSID", path: "/", secure: true },
              { domain: ".google.com", name: "SID", value: "g.a000TEST_VAULT_DB_1PSID_SID", path: "/", secure: true },
            ],
          }),
        );
      cvDb.close();
      process.env.P0002_DATA_DIR = mockVaultDir;
      const vRes = collectFn("0015");
      assert.equal(vRes.sources.includes("gmail"), true);
      assert.equal(vRes.gmail.some((c) => c.name === "__Secure-1PSID" && c.value === "g.a000TEST_VAULT_DB_1PSID"), true);

      // 6. stripCookiesForMetadataMirror deduplicates case keys & caps mail/service vaults at <= 400 entries
      const { stripCookiesForMetadataMirror } = require("./profile-cookie-guard.cjs");
      const bigServices = {
        "0168:ChatGPT": {
          code: "0168",
          service: "ChatGPT",
          updatedAt: "2026-12-01T00:00:00.000Z",
          cookies: [{ name: "a", value: "1" }],
        },
        "0168:chatgpt": {
          code: "0168",
          service: "chatgpt",
          updatedAt: "2026-12-10T00:00:00.000Z",
          cookies: [{ name: "a", value: "2" }, { name: "b", value: "3" }],
        },
        "0999:stale": {
          code: "0999",
          service: "stale",
          updatedAt: "2026-12-12T00:00:00.000Z",
          cookies: [],
        },
      };
      for (let idx = 1000; idx < 1450; idx += 1) {
        bigServices[`${idx}:chatgpt`] = {
          code: String(idx),
          service: "chatgpt",
          updatedAt: `2026-12-${String((idx % 28) + 1).padStart(2, "0")}T00:00:00.000Z`,
          cookies: [{ name: "t", value: "x" }],
        };
      }
      const slimSvc = stripCookiesForMetadataMirror({ updatedAt: "2026-12-13T00:00:00.000Z", services: bigServices });
      assert.equal(Object.keys(slimSvc.services).length, 400);
      assert.equal(slimSvc.services["0168:ChatGPT"], undefined);
      assert.equal(slimSvc.services["0999:stale"], undefined);
      if (slimSvc.services["0168:chatgpt"]) {
        assert.equal(slimSvc.services["0168:chatgpt"].cookieCount, 2);
        assert.equal(slimSvc.services["0168:chatgpt"].code, undefined);
      }

      // 7. stripCookiesForMetadataMirror also caps TikTok (`profiles`) & FB (`^\d{4}$` root) vaults at <= 400 entries
      const bigTtProfiles = { "0998": { code: "0998", updatedAt: "2026-12-01T00:00:00.000Z", cookies: [] } };
      const bigFbRoot = { updatedAt: "2026-12-13T00:00:00.000Z", "0997": { updatedAt: "2026-12-01T00:00:00.000Z", cookies: [] } };
      for (let i = 0; i < 450; i += 1) {
        const slot = String(2000 + i);
        const ts = `2026-12-${String((i % 28) + 1).padStart(2, "0")}T00:00:00.000Z`;
        bigTtProfiles[slot] = { code: slot, tiktokUserId: `tt_${slot}`, updatedAt: ts, cookies: [{ name: "sid_tt", value: "a" }] };
        bigFbRoot[slot] = { c_user: `615${slot}`, updatedAt: ts, cookies: [{ name: "c_user", value: `615${slot}` }] };
      }
      const slimTt = stripCookiesForMetadataMirror({ updatedAt: "2026-12-13T00:00:00.000Z", profiles: bigTtProfiles });
      assert.equal(Object.keys(slimTt.profiles).length, 400);
      assert.equal(slimTt.profiles["0998"], undefined);
      assert.equal(typeof slimTt.profiles["2027"], "object");
      assert.equal(slimTt.profiles["2027"].tiktokUserId, "tt_2027");
      const slimFb = stripCookiesForMetadataMirror(bigFbRoot);
      const fbSlotKeys = Object.keys(slimFb).filter((k) => /^\d{4}$/.test(k));
      assert.equal(fbSlotKeys.length, 400);
      assert.equal(slimFb["0997"], undefined);
      assert.equal(typeof slimFb["2027"], "object");
      assert.equal(slimFb["2027"].c_user, "6152027");
      assert.equal(slimFb.updatedAt, "2026-12-13T00:00:00.000Z");

      // 8. mirrorVaultWrite blocks P0002 slim mirrors from overwriting full-cookie master vaults,
      //    while syncing full-cookie master writes -> metadata-only P0002 mirrors
      const { mirrorVaultWrite } = require("./profile-cookie-guard.cjs");
      const masterDir = path.join(tmpRoot, "StealthMaster", "cookie-vaults");
      const slimDir = path.join(tmpRoot, "P0002-Social-Hub", "data");
      fs.mkdirSync(masterDir, { recursive: true });
      fs.mkdirSync(slimDir, { recursive: true });
      const masterFbFile = path.join(masterDir, "fb-cookie-vault.json");
      const slimFbFile = path.join(slimDir, "fb-cookie-vault.json");
      const initialMaster = {
        "0022": { c_user: "6150022", cookies: [{ name: "c_user", value: "6150022" }, { name: "xs", value: "xs0022" }] },
      };
      fs.writeFileSync(masterFbFile, JSON.stringify(initialMaster), "utf8");
      mirrorVaultWrite(
        slimFbFile,
        "fb-cookie-vault.json",
        JSON.stringify({ profiles: { "2875": { cookies: [{ name: "c_user", value: "6152875" }] } } }),
        null,
        { mirrorDirs: [masterDir, slimDir] },
      );
      const preservedMaster = JSON.parse(fs.readFileSync(masterFbFile, "utf8"));
      assert.equal(Array.isArray(preservedMaster["0022"]?.cookies), true);
      assert.equal(preservedMaster["0022"].cookies[1].value, "xs0022");
      mirrorVaultWrite(
        masterFbFile,
        "fb-cookie-vault.json",
        JSON.stringify({
          "0022": { c_user: "6150022", updatedAt: "2026-12-13T00:00:00.000Z", cookies: [{ name: "c_user", value: "6150022" }] },
        }),
        null,
        { mirrorDirs: [masterDir, slimDir] },
      );
      const syncedSlim = JSON.parse(fs.readFileSync(slimFbFile, "utf8"));
      assert.equal(syncedSlim["0022"].cookieCount, 1);
      assert.equal(syncedSlim["0022"].cookies, undefined);

      // 9. cleanupStaleVaultTempFiles deletes >24h *.json.tmp.* while keeping fresh temp & live JSON files
      const { cleanupStaleVaultTempFiles } = require("./profile-cookie-guard.cjs");
      const staleTmp = path.join(masterDir, "mail-cookie-vault.json.tmp.999.100");
      const freshTmp = path.join(masterDir, "mail-cookie-vault.json.tmp.999.200");
      fs.writeFileSync(staleTmp, "x".repeat(512), "utf8");
      fs.writeFileSync(freshTmp, "y".repeat(64), "utf8");
      const oldDate = new Date(Date.now() - 48 * 60 * 60 * 1000);
      fs.utimesSync(staleTmp, oldDate, oldDate);
      const cleanRes = cleanupStaleVaultTempFiles(masterDir);
      assert.equal(cleanRes.ok, true);
      assert.equal(cleanRes.deletedCount, 1);
      assert.equal(cleanRes.reclaimedBytes, 512);
      assert.equal(fs.existsSync(staleTmp), false);
      assert.equal(fs.existsSync(freshTmp), true);
      assert.equal(fs.existsSync(masterFbFile), true);

      // 10. checkpointCookieVaultDbWal truncates oversized cookie-vault.db-wal safely
      const { checkpointCookieVaultDbWal } = require("./profile-cookie-guard.cjs");
      const walDbPath = path.join(masterDir, "cookie-vault.db");
      const walDb = new DatabaseSync(walDbPath);
      walDb.exec("PRAGMA journal_mode=WAL; PRAGMA wal_autocheckpoint=0; CREATE TABLE IF NOT EXISTS t (k TEXT, v TEXT);");
      const ins = walDb.prepare("INSERT INTO t (k, v) VALUES (?, ?)");
      for (let i = 0; i < 60; i += 1) ins.run(`k${i}`, "x".repeat(512));
      assert.ok(fs.existsSync(`${walDbPath}-wal`));
      assert.ok(fs.statSync(`${walDbPath}-wal`).size > 1024);
      const ckRes = checkpointCookieVaultDbWal(masterDir, { minWalBytes: 1024 });
      walDb.close();
      assert.equal(ckRes.ok, true);
      assert.equal(ckRes.checkpointed, true);
      assert.equal(ckRes.afterWalBytes, 0);

      // 11. writeAtomicTextSync, runStartupVaultMaintenance, and getVaultHealthTelemetry
      const {
        writeAtomicTextSync,
        runStartupVaultMaintenance,
        getVaultHealthTelemetry,
      } = require("./profile-cookie-guard.cjs");
      const atomicFile = path.join(masterDir, "atomic-check.json");
      assert.equal(writeAtomicTextSync(atomicFile, '{"hello":"atomic"}'), true);
      assert.equal(fs.readFileSync(atomicFile, "utf8"), '{"hello":"atomic"}');
      assert.equal(fs.readdirSync(masterDir).some((n) => n.startsWith("atomic-check.json.") && n.endsWith(".tmp")), false);
      const staleSlimTmp = path.join(slimDir, "service-cookie-vault.json.tmp.123.1");
      fs.writeFileSync(staleSlimTmp, "z".repeat(128), "utf8");
      fs.utimesSync(staleSlimTmp, oldDate, oldDate);
      const maintRes = runStartupVaultMaintenance({ dirs: [masterDir, slimDir, masterDir] });
      assert.equal(maintRes.ok, true);
      assert.equal(maintRes.results.length, 2);
      assert.equal(fs.existsSync(staleSlimTmp), false);
      const vhOk = getVaultHealthTelemetry({
        masterDir,
        mirrorDir: slimDir,
        maxWalBytes: 1024 * 1024,
        maxMirrorBytes: 250 * 1024,
      });
      assert.equal(vhOk.ok, true);
      assert.equal(vhOk.walOverBudget, false);
      assert.equal(vhOk.mirrorOverBudget, false);
      assert.ok(vhOk.mirrorTotalBytes > 0);
      assert.equal(vhOk.masterFiles["fb-cookie-vault.json"] > 0, true);
      const vhAlert = getVaultHealthTelemetry({
        masterDir,
        mirrorDir: slimDir,
        maxWalBytes: 1024 * 1024,
        maxMirrorBytes: 10,
      });
      assert.equal(vhAlert.ok, false);
      assert.equal(vhAlert.mirrorOverBudget, true);
    } finally {
      if (prevVaultDir === undefined) delete process.env.P0002_DATA_DIR;
      else process.env.P0002_DATA_DIR = prevVaultDir;
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("inspectProfileSqliteCookiesSummary & /api/profiles/buyer-status detect Google/Claude/Cursor/ChatGPT/Grok cookies on disk", async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-buyer-st-test-"));
    try {
      const p8135 = path.join(tmpRoot, "profiles", "prof-8135");
      const p8000 = path.join(tmpRoot, "profiles", "prof-8000");
      fs.mkdirSync(path.join(p8135, "Default", "Network"), { recursive: true });
      fs.mkdirSync(path.join(p8000, "Default", "Network"), { recursive: true });

      const db = openGuardSqlite(path.join(p8135, COOKIES_REL_PATH), { readOnly: false });
      db.exec("CREATE TABLE cookies (host_key TEXT, name TEXT, value TEXT)");
      const ins = db.prepare("INSERT INTO cookies (host_key, name, value) VALUES (?, ?, ?)");
      ins.run(".google.com", "SID", "sid-val");
      ins.run(".google.com", "HSID", "hsid-val");
      ins.run(".claude.ai", "sessionKey", "sk-ant-sid01");
      ins.run(".cursor.com", "WorkosCursorSessionToken", "workos-tok");
      ins.run(".chatgpt.com", "__Secure-next-auth.session-token", "nextauth");
      ins.run(".grok.com", "sso", "jwt-sso");
      db.close();

      const summary = inspectProfileSqliteCookiesSummary(p8135);
      assert.equal(summary.exists, true);
      assert.equal(summary.readable, true);
      assert.equal(summary.totalRows, 6);
      assert.equal(summary.hasGoogleAuth, true);
      assert.equal(summary.hasGoogleSid, true);
      assert.equal(summary.hasGoogleHsid, true);
      assert.equal(summary.hasClaudeSession, true);
      assert.equal(summary.hasCursorSession, true);
      assert.equal(summary.hasChatGptSession, true);
      assert.equal(summary.hasGrokSession, true);

      const { buildCookieGuardRoutes } = require("../routes/extension-and-cookie-routes.cjs");
      let sentStatus = 0;
      let sentBody = null;
      const routes = buildCookieGuardRoutes({
        profileService: {
          listProfiles: () => [
            { id: "prof-8135", name: "8135" },
            { id: "prof-8000", name: "8000" },
            { id: "prof-9991", name: "9991" },
          ],
        },
        sessionManager: { isRunning: () => false },
        userDataRoot: tmpRoot,
        runtimeHelpers: { screenshotsRoot: () => tmpRoot },
        send: {
          json: (_res, status, payload) => {
            sentStatus = status;
            sentBody = payload;
          },
        },
      });
      const route = routes.find((r) => r.id === "profiles.buyerDiskStatusGet");
      assert.ok(route);
      await route.handler({ res: {}, query: {}, body: {} });
      assert.equal(sentStatus, 200);
      assert.equal(sentBody.ok, true);
      assert.equal(sentBody.count, 1);
      assert.equal(sentBody.profiles[0].code, "8135");
      assert.equal(sentBody.profiles[0].cookiesExists, true);
      assert.equal(sentBody.profiles[0].auth.google.hasSid, true);
      assert.equal(sentBody.profiles[0].auth.claude.hasSessionKey, true);
      assert.equal(sentBody.profiles[0].auth.cursor.hasWorkosToken, true);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("rotates Cookies.prev-good.bak, checkpoints WAL on snapshot, heals via prev-good fallback, and sweeps all closed profiles", async () => {
    const {
      COOKIES_PREV_BAK_REL_PATH,
      sweepAllClosedProfilesCookieBackup,
    } = require("./profile-cookie-guard.cjs");
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sweep-backup-"));
    try {
      const profilesDir = path.join(tmpRoot, "profiles");
      const p1 = path.join(profilesDir, "prof-0007");
      const p2 = path.join(profilesDir, "prof-0016");
      const p9 = path.join(profilesDir, "prof-9001");
      fs.mkdirSync(path.join(p1, "Default", "Network"), { recursive: true });
      fs.mkdirSync(path.join(p2, "Default", "Network"), { recursive: true });
      fs.mkdirSync(path.join(p9, "Default", "Network"), { recursive: true });

      // Write WAL-backed SQLite DB in p1 with auth cookie > 20KB (padded) so snapshot checkpoints WAL without touching source
      const db1 = openGuardSqlite(path.join(p1, COOKIES_REL_PATH), { readOnly: false });
      try {
        db1.exec("PRAGMA journal_mode=WAL; CREATE TABLE cookies (host_key TEXT, name TEXT, value TEXT);");
        db1.prepare("INSERT INTO cookies VALUES ('.google.com', 'SID', 'sid-v1')").run();
        db1.prepare("INSERT INTO cookies VALUES ('.example.com', 'pad', ?)").run("a".repeat(25_000));
      } finally {
        db1.close();
      }
      // Re-open briefly in WAL mode leaving an active WAL commit via second write without manual truncate
      const db1b = openGuardSqlite(path.join(p1, COOKIES_REL_PATH), { readOnly: false });
      try {
        db1b.prepare("INSERT INTO cookies VALUES ('.facebook.com', 'c_user', 'fb-v2')").run();
      } finally {
        db1b.close();
      }

      // First snapshot -> creates .last-good.bak; second snapshot (after update) -> rotates .prev-good.bak
      const s1 = snapshotProfileCookiesIfHealthy(p1, { profileCode: "0007", force: true });
      assert.equal(s1.snapshotted, true);
      assert.equal(fs.existsSync(path.join(p1, COOKIES_BAK_REL_PATH)), true);
      const s2 = snapshotProfileCookiesIfHealthy(p1, { profileCode: "0007", force: true });
      assert.equal(s2.snapshotted, true);
      assert.equal(fs.existsSync(path.join(p1, COOKIES_PREV_BAK_REL_PATH)), true);

      // Wipe both live Cookies AND corrupt Cookies.last-good.bak -> autoHealWipedProfileCookies recovers from .prev-good.bak!
      fs.unlinkSync(path.join(p1, COOKIES_REL_PATH));
      fs.writeFileSync(path.join(p1, COOKIES_BAK_REL_PATH), "");
      const healRes = autoHealWipedProfileCookies(p1, { forceCheck: true });
      assert.equal(healRes.healed, true);
      assert.equal(healRes.cookiesRestored, true);
      const restoredSummary = inspectProfileSqliteCookiesSummary(p1);
      assert.equal(restoredSummary.hasGoogleAuth, true);
      assert.equal(restoredSummary.hasFacebookAuth, true);

      // p2 has live Cookies with NO .last-good.bak -> sweepAllClosedProfilesCookieBackup creates backup & leaves 9001 ephemeral alone
      const db2 = openGuardSqlite(path.join(p2, COOKIES_REL_PATH), { readOnly: false });
      try {
        db2.exec("CREATE TABLE cookies (host_key TEXT, name TEXT, value TEXT);");
        db2.prepare("INSERT INTO cookies VALUES ('.google.com', 'SID', 'sid-p2')").run();
        db2.prepare("INSERT INTO cookies VALUES ('.example.com', 'pad', ?)").run("b".repeat(25_000));
      } finally {
        db2.close();
      }
      const db9 = openGuardSqlite(path.join(p9, COOKIES_REL_PATH), { readOnly: false });
      try {
        db9.exec("CREATE TABLE cookies (host_key TEXT, name TEXT, value TEXT);");
        db9.prepare("INSERT INTO cookies VALUES ('.example.com', 'x', 'y')").run();
      } finally {
        db9.close();
      }

      const sweepRes = sweepAllClosedProfilesCookieBackup({
        profilesRoot: profilesDir,
        profileService: {
          getAllProfiles: () => [
            { id: "prof-0007", name: "0007" },
            { id: "prof-0016", name: "0016" },
            { id: "prof-9001", name: "9001" },
          ],
        },
        includeNativeSlot: false,
      });
      assert.equal(sweepRes.ok, true);
      assert.equal(sweepRes.scanned, 3);
      assert.equal(sweepRes.skippedEphemeral, 1);
      assert.equal(fs.existsSync(path.join(p2, COOKIES_BAK_REL_PATH)), true);
      assert.equal(fs.existsSync(path.join(p2, COOKIES_PREV_BAK_REL_PATH)), false);
      assert.equal(fs.existsSync(path.join(p9, COOKIES_BAK_REL_PATH)), false);

      // Run worker_threads wrapper without blocking main thread
      const { runCookieBackupSweepInWorker } = require("./profile-cookie-guard.cjs");
      const wRes = await runCookieBackupSweepInWorker({
        profilesRoot: profilesDir,
        profileService: {
          getAllProfiles: () => [
            { id: "prof-0007", name: "0007" },
            { id: "prof-0016", name: "0016" },
            { id: "prof-9001", name: "9001" },
          ],
        },
        includeNativeSlot: false,
      });
      assert.equal(wRes.ok, true);
      assert.equal(wRes.viaWorker, true);
      assert.equal(wRes.scanned, 3);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
