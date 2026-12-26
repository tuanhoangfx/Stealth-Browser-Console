"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  parsePersonalProfileNumber,
  toPersonalMirrorCode100xx,
  fromPersonalMirrorCode100xx,
  cloneCookiesAndStorageToMirror100xx,
  resolveAgentPersonalMirrorProfile,
} = require("./agent-personal-mirror-100xx.cjs");

test("parsePersonalProfileNumber & mirror mappers strictly match 0001-0020 <-> 10001-10020", () => {
  assert.equal(parsePersonalProfileNumber("0001"), 1);
  assert.equal(parsePersonalProfileNumber("12"), 12);
  assert.equal(parsePersonalProfileNumber("0020"), 20);
  assert.equal(parsePersonalProfileNumber("0021"), 0);
  assert.equal(parsePersonalProfileNumber("0000"), 0);
  assert.equal(parsePersonalProfileNumber("10012"), 0);
  assert.equal(toPersonalMirrorCode100xx("0012"), "10012");
  assert.equal(toPersonalMirrorCode100xx("0020"), "10020");
  assert.equal(toPersonalMirrorCode100xx("0021"), "");
  assert.equal(fromPersonalMirrorCode100xx("10012"), "0012");
  assert.equal(fromPersonalMirrorCode100xx("10021"), "");
});

test("cloneCookiesAndStorageToMirror100xx clones when missing/smaller and skips when locked or up-to-date", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-clone-"));
  const srcDir = path.join(tmpRoot, "profiles", "src-0012");
  const dstDir = path.join(tmpRoot, "profiles", "dst-10012");
  try {
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.mkdirSync(path.join(srcDir, "Default", "Local Storage", "leveldb"), { recursive: true });
    const bigCookies = Buffer.alloc(64 * 1024, 0x41);
    fs.writeFileSync(path.join(srcDir, "Default", "Network", "Cookies"), bigCookies);
    fs.writeFileSync(path.join(srcDir, "Local State"), '{"os_crypt":{}}');
    fs.writeFileSync(path.join(srcDir, "Default", "Local Storage", "leveldb", "CURRENT"), "MANIFEST-000001\n");

    const first = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir);
    assert.equal(first.synced, true);
    assert.equal(fs.statSync(path.join(dstDir, "Default", "Network", "Cookies")).size, 64 * 1024);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "Local Storage", "leveldb", "CURRENT")), true);

    const second = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir);
    assert.equal(second.synced, false);
    assert.equal(second.reason, "destination_up_to_date");

    fs.writeFileSync(path.join(dstDir, "SingletonLock"), "locked");
    const lockedRes = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, { force: true });
    assert.equal(lockedRes.synced, false);
    assert.equal(lockedRes.reason, "destination_locked");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("resolveAgentPersonalMirrorProfile redirects headless 0012 -> 10012 with cookie clone, leaving headed untouched", () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-resolve-"));
  try {
    const srcId = "id-0012";
    const dstId = "id-10012";
    const srcProfileDir = path.join(tmpRoot, "profiles", srcId);
    fs.mkdirSync(path.join(srcProfileDir, "Default", "Network"), { recursive: true });
    fs.writeFileSync(path.join(srcProfileDir, "Default", "Network", "Cookies"), Buffer.alloc(32 * 1024, 0x42));

    const profiles = new Map([
      ["0012", { id: srcId, name: "0012", groupId: "default", proxy: "" }],
      ["10012", { id: dstId, name: "10012", groupId: "default", proxy: "" }],
    ]);
    const mockService = {
      getProfile: (id) => [...profiles.values()].find((p) => p.id === id) || null,
      findProfileByName: (name) => profiles.get(name) || null,
      resolveProfileForLaunch: ({ id, name }) => profiles.get(name || id) || null,
    };

    const headed = resolveAgentPersonalMirrorProfile({
      profileService: mockService,
      userDataRoot: tmpRoot,
      profile: { id: srcId, name: "0012" },
      isAgentOrHeadless: false,
    });
    assert.equal(headed.redirected, false);
    assert.equal(headed.profile.id, srcId);

    const headless = resolveAgentPersonalMirrorProfile({
      profileService: mockService,
      userDataRoot: tmpRoot,
      profile: { id: srcId, name: "0012", callerId: "agent:run-scheduler" },
      isAgentOrHeadless: true,
    });
    assert.equal(headless.redirected, true);
    assert.equal(headless.mirrorCode, "10012");
    assert.equal(headless.profile.id, dstId);
    assert.equal(headless.profile.name, "10012");
    assert.equal(headless.cookieSync.synced, true);
    assert.equal(
      fs.existsSync(path.join(tmpRoot, "profiles", dstId, "Default", "Network", "Cookies")),
      true,
    );
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("cloneCookiesAndStorageToMirror100xx strips Google rolling auth cookies from SQLite mirror while preserving non-Google cookies", () => {
  const { openGuardSqlite } = require("./profile-cookie-guard.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-strip-"));
  const srcDir = path.join(tmpRoot, "profiles", "src-0001");
  const dstDir = path.join(tmpRoot, "profiles", "dst-10001");
  try {
    const srcCk = path.join(srcDir, "Default", "Network", "Cookies");
    fs.mkdirSync(path.dirname(srcCk), { recursive: true });
    const db = openGuardSqlite(srcCk, { readOnly: false, busyTimeoutMs: 3000 });
    db.exec(`
      CREATE TABLE cookies(host_key TEXT NOT NULL, name TEXT NOT NULL, value TEXT NOT NULL);
      INSERT INTO cookies VALUES ('.google.com', 'SID', 'sid-val');
      INSERT INTO cookies VALUES ('.google.com', '__Secure-1PSIDTS', 'psidts-val');
      INSERT INTO cookies VALUES ('accounts.google.com', 'LSID', 'lsid-val');
      INSERT INTO cookies VALUES ('.youtube.com', 'SIDCC', 'sidcc-val');
      INSERT INTO cookies VALUES ('.google.com', 'PREF', 'pref-val');
      INSERT INTO cookies VALUES ('.facebook.com', 'c_user', 'fb-uid');
    `);
    db.close();

    // Pad size > 28 KB by inserting benign padding rows or check force=true
    const res = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, { force: true });
    assert.equal(res.synced, true);
    assert.equal(res.googleStripped, 4);

    const dstCk = path.join(dstDir, "Default", "Network", "Cookies");
    const dstDb = openGuardSqlite(dstCk, { readOnly: true });
    const rows = dstDb.prepare("SELECT host_key, name FROM cookies ORDER BY name").all();
    dstDb.close();
    assert.deepEqual(rows, [
      { host_key: ".google.com", name: "PREF" },
      { host_key: ".facebook.com", name: "c_user" },
    ]);

    const bakDb = openGuardSqlite(path.join(dstDir, "Default", "Network", "Cookies.last-good.bak"), { readOnly: true });
    const bakRows = bakDb.prepare("SELECT host_key, name FROM cookies ORDER BY name").all();
    bakDb.close();
    assert.deepEqual(bakRows, [
      { host_key: ".google.com", name: "PREF" },
      { host_key: ".facebook.com", name: "c_user" },
    ]);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("cloneCookiesAndStorageToMirror100xx respects source lock (falls back to Cookies.last-good.bak) and syncAllPersonalMirrors10001To10020 filters codes", () => {
  const { syncAllPersonalMirrors10001To10020 } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-periodic-"));
  try {
    const src07 = path.join(tmpRoot, "profiles", "id-0007");
    const dst07 = path.join(tmpRoot, "profiles", "id-10007");
    const src16 = path.join(tmpRoot, "profiles", "id-0016");
    const dst16 = path.join(tmpRoot, "profiles", "id-10016");
    fs.mkdirSync(path.join(src07, "Default", "Network"), { recursive: true });
    fs.mkdirSync(path.join(src16, "Default", "Network"), { recursive: true });

    // Source 0007 locked with no backup -> source_locked_no_backup
    fs.writeFileSync(path.join(src07, "SingletonLock"), "locked");
    fs.writeFileSync(path.join(src07, "Default", "Network", "Cookies"), Buffer.alloc(32 * 1024, 0x41));
    const noBak = cloneCookiesAndStorageToMirror100xx(src07, dst07);
    assert.equal(noBak.synced, false);
    assert.equal(noBak.reason, "source_locked_no_backup");

    // Source 0007 locked WITH Cookies.last-good.bak -> clones cleanly from backup
    fs.writeFileSync(path.join(src07, "Default", "Network", "Cookies.last-good.bak"), Buffer.alloc(32 * 1024, 0x42));
    const withBak = cloneCookiesAndStorageToMirror100xx(src07, dst07);
    assert.equal(withBak.synced, true);
    assert.equal(withBak.usedBackup, true);

    // syncAllPersonalMirrors10001To10020 with codes=["0016"] syncs ONLY 0016 -> 10016
    fs.writeFileSync(path.join(src16, "Default", "Network", "Cookies"), Buffer.alloc(32 * 1024, 0x43));
    const profiles = new Map([
      ["0007", { id: "id-0007", name: "0007", groupId: "default", proxy: "" }],
      ["10007", { id: "id-10007", name: "10007", groupId: "default", proxy: "" }],
      ["0016", { id: "id-0016", name: "0016", groupId: "default", proxy: "" }],
      ["10016", { id: "id-10016", name: "10016", groupId: "default", proxy: "" }],
    ]);
    const mockService = {
      findProfileByName: (name) => profiles.get(name) || null,
      resolveProfileForLaunch: ({ id, name }) => profiles.get(name || id) || null,
    };
    const batchRes = syncAllPersonalMirrors10001To10020({
      profileService: mockService,
      userDataRoot: tmpRoot,
      codes: ["0016"],
    });
    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.results.length, 1);
    assert.equal(batchRes.results[0].srcCode, "0016");
    assert.equal(batchRes.results[0].dstCode, "10016");
    assert.equal(batchRes.results[0].synced, true);
    assert.equal(fs.existsSync(path.join(dst16, "Default", "Network", "Cookies")), true);

    // When destination is >= 28 KB and up-to-date (!needCookieSync), periodic sync preserves destination's own Google cookies
    const { openGuardSqlite } = require("./profile-cookie-guard.cjs");
    const src09 = path.join(tmpRoot, "profiles", "id-0009");
    const dst09 = path.join(tmpRoot, "profiles", "id-10009");
    fs.mkdirSync(path.join(src09, "Default", "Network"), { recursive: true });
    const src09Db = openGuardSqlite(path.join(src09, "Default", "Network", "Cookies"), { readOnly: false });
    try {
      src09Db.exec(`
        CREATE TABLE cookies(host_key TEXT NOT NULL, name TEXT NOT NULL, value TEXT NOT NULL);
        INSERT INTO cookies VALUES ('.google.com', 'PREF', '${"x".repeat(32768)}');
      `);
    } finally {
      src09Db.close();
    }
    assert.equal(cloneCookiesAndStorageToMirror100xx(src09, dst09).synced, true);
    const dst09Db = openGuardSqlite(path.join(dst09, "Default", "Network", "Cookies"), { readOnly: false });
    try {
      dst09Db.prepare("INSERT INTO cookies (host_key, name, value) VALUES (?, ?, ?)").run(".google.com", "SID", "own-sid");
    } finally {
      dst09Db.close();
    }
    const keepOwnRes = cloneCookiesAndStorageToMirror100xx(src09, dst09);
    assert.equal(keepOwnRes.synced, false);
    assert.equal(keepOwnRes.reason, "destination_up_to_date");
    assert.equal(keepOwnRes.googleStripped, 0);
    const check09Db = openGuardSqlite(path.join(dst09, "Default", "Network", "Cookies"), { readOnly: true });
    try {
      const sidRow = check09Db.prepare("SELECT value FROM cookies WHERE host_key='.google.com' AND name='SID'").get();
      assert.equal(sidRow?.value, "own-sid");
    } finally {
      check09Db.close();
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("cloneCookiesAndStorageToMirror100xx with preserveGoogleAuth=true clones unlocked Google session safely and blocks when source is locked", () => {
  const { openGuardSqlite } = require("./profile-cookie-guard.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-preserve-g-"));
  try {
    const srcDir = path.join(tmpRoot, "profiles", "id-0007");
    const dstDir = path.join(tmpRoot, "profiles", "id-10007");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    const srcDb = openGuardSqlite(path.join(srcDir, "Default", "Network", "Cookies"), { readOnly: false });
    try {
      srcDb.exec(`
        CREATE TABLE cookies(host_key TEXT NOT NULL, name TEXT NOT NULL, value TEXT NOT NULL);
        INSERT INTO cookies VALUES ('.google.com', 'SID', 'live-sid');
        INSERT INTO cookies VALUES ('.google.com', '__Secure-1PSID', 'live-1psid');
        INSERT INTO cookies VALUES ('.google.com', 'PREF', '${"p".repeat(32768)}');
      `);
    } finally {
      srcDb.close();
    }

    // 1. Source locked -> preserveGoogleAuth refuses safely
    fs.writeFileSync(path.join(srcDir, "SingletonLock"), "locked");
    const lockedRes = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, { preserveGoogleAuth: true });
    assert.equal(lockedRes.synced, false);
    assert.equal(lockedRes.reason, "source_running_cannot_preserve_google_auth");

    // 2. Source unlocked/free -> clones and preserves SID + __Secure-1PSID
    fs.unlinkSync(path.join(srcDir, "SingletonLock"));
    const okRes = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, { preserveGoogleAuth: true });
    assert.equal(okRes.synced, true);
    assert.equal(okRes.googleStripped, 0);
    const dstDb = openGuardSqlite(path.join(dstDir, "Default", "Network", "Cookies"), { readOnly: true });
    try {
      const gRows = dstDb
        .prepare("SELECT name, value FROM cookies WHERE name IN ('SID', '__Secure-1PSID') ORDER BY name")
        .all();
      assert.deepEqual(gRows, [
        { name: "SID", value: "live-sid" },
        { name: "__Secure-1PSID", value: "live-1psid" },
      ]);
    } finally {
      dstDb.close();
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});


test("syncAllPersonalMirrors10001To10020 propagates source fingerprintSeed and DIPS/Network trust files to mirror", () => {
  const { syncAllPersonalMirrors10001To10020 } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-fp-"));
  try {
    const src07 = path.join(tmpRoot, "profiles", "id-0007");
    const dst07 = path.join(tmpRoot, "profiles", "id-10007");
    fs.mkdirSync(path.join(src07, "Default", "Network"), { recursive: true });
    fs.writeFileSync(path.join(src07, "Default", "Network", "Cookies"), Buffer.alloc(32 * 1024, 0x41));
    fs.writeFileSync(path.join(src07, "Default", "DIPS"), "dips-data");
    fs.writeFileSync(path.join(src07, "Default", "Network", "Trust Tokens"), "trust-data");

    const updatedSeeds = [];
    const profiles = new Map([
      ["0007", { id: "id-0007", name: "0007", fingerprintSeed: 1521040504, groupId: "default" }],
      ["10007", { id: "id-10007", name: "10007", fingerprintSeed: 61898078, groupId: "default" }],
    ]);
    const mockService = {
      findProfileByName: (name) => profiles.get(name) || null,
      resolveProfileForLaunch: ({ id, name }) => profiles.get(name || id) || null,
      updateProfile: (id, patch) => {
        updatedSeeds.push({ id, ...patch });
        return { ...profiles.get("10007"), ...patch };
      },
    };
    const res = syncAllPersonalMirrors10001To10020({
      profileService: mockService,
      userDataRoot: tmpRoot,
      codes: ["0007"],
    });
    assert.equal(res.ok, true);
    assert.deepEqual(updatedSeeds, [{ id: "id-10007", fingerprintSeed: 1521040504 }]);
    assert.equal(fs.readFileSync(path.join(dst07, "Default", "DIPS"), "utf8"), "dips-data");
    assert.equal(fs.readFileSync(path.join(dst07, "Default", "Network", "Trust Tokens"), "utf8"), "trust-data");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("cloneCookiesAndStorageToMirror100xx skips workspace IndexedDB origins and installMirrorSupabaseStorageIsolation scopes to 10001-10020", () => {
  const {
    isWorkspaceSupabaseOriginFolder,
    installMirrorSupabaseStorageIsolation,
  } = require("./agent-personal-mirror-100xx.cjs");
  assert.equal(isWorkspaceSupabaseOriginFolder("https_hub.infi28.com_0.indexeddb.leveldb"), true);
  assert.equal(isWorkspaceSupabaseOriginFolder("https_crm.infi28.com_0.indexeddb.leveldb"), true);
  assert.equal(isWorkspaceSupabaseOriginFolder("http_127.0.0.1_3005.indexeddb.leveldb"), true);
  assert.equal(isWorkspaceSupabaseOriginFolder("https_claude.ai_0.indexeddb.leveldb"), false);

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-idb-"));
  const srcDir = path.join(tmpRoot, "profiles", "src-0003");
  const dstDir = path.join(tmpRoot, "profiles", "dst-10003");
  try {
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.writeFileSync(path.join(srcDir, "Default", "Network", "Cookies"), Buffer.alloc(32 * 1024, 0x41));
    const infiIdb = path.join(srcDir, "Default", "IndexedDB", "https_hub.infi28.com_0.indexeddb.leveldb");
    const claudeIdb = path.join(srcDir, "Default", "IndexedDB", "https_claude.ai_0.indexeddb.leveldb");
    fs.mkdirSync(infiIdb, { recursive: true });
    fs.mkdirSync(claudeIdb, { recursive: true });
    fs.writeFileSync(path.join(infiIdb, "CURRENT"), "MANIFEST-000001\n");
    fs.writeFileSync(path.join(claudeIdb, "CURRENT"), "MANIFEST-000001\n");

    const res = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, { force: true });
    assert.equal(res.synced, true);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "IndexedDB", "https_hub.infi28.com_0.indexeddb.leveldb")), false);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "IndexedDB", "https_claude.ai_0.indexeddb.leveldb", "CURRENT")), true);

    const registered = [];
    const mockCtx = { addInitScript: (fn) => registered.push(fn) };
    assert.equal(installMirrorSupabaseStorageIsolation(mockCtx, "0003"), false);
    assert.equal(installMirrorSupabaseStorageIsolation(mockCtx, "9001"), false);
    assert.equal(installMirrorSupabaseStorageIsolation(mockCtx, "10003"), true);
    assert.equal(registered.length, 1);

    const store = new Map([
      ["x1z10:hub-identity-v2", '{"refresh_token":"rt-from-0003"}'],
      ["p0005:crm-session-v2", '{"refresh_token":"rt-crm"}'],
      ["sb-hub-api-auth-token", '{"refresh_token":"rt-sb"}'],
      ["p0005:orders-display-presets:v2", '{"presets":[]}'],
    ]);
    globalThis.window = {
      location: { hostname: "crm.infi28.com" },
      localStorage: {
        get length() { return store.size; },
        key: (i) => Array.from(store.keys())[i] ?? null,
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
      },
    };
    try {
      registered[0]();
      assert.equal(store.has("x1z10:hub-identity-v2"), false);
      assert.equal(store.has("p0005:crm-session-v2"), false);
      assert.equal(store.has("sb-hub-api-auth-token"), false);
      assert.equal(store.get("p0005:orders-display-presets:v2"), '{"presets":[]}');
      assert.equal(store.get("__p0003_mirror_isolated"), "1");

      // Subsequent mirror-local login must survive reloads while marker stays "1"
      store.set("x1z10:hub-identity-v2", '{"refresh_token":"rt-mirror-own"}');
      registered[0]();
      assert.equal(store.get("x1z10:hub-identity-v2"), '{"refresh_token":"rt-mirror-own"}');
    } finally {
      delete globalThis.window;
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("purgeMirrorWorkspaceAuthDir removes residual workspace IndexedDB origins and skips locked mirrors", () => {
  const { purgeMirrorWorkspaceAuthDir } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-purge-"));
  try {
    const unlocked = path.join(tmpRoot, "10010");
    const infiA = path.join(unlocked, "Default", "IndexedDB", "https_crm.infi28.com_0.indexeddb.leveldb");
    const infiB = path.join(unlocked, "Default", "IndexedDB", "http_127.0.0.1_5176.indexeddb.leveldb");
    const keepClaude = path.join(unlocked, "Default", "IndexedDB", "https_claude.ai_0.indexeddb.leveldb");
    fs.mkdirSync(infiA, { recursive: true });
    fs.mkdirSync(infiB, { recursive: true });
    fs.mkdirSync(keepClaude, { recursive: true });
    fs.writeFileSync(path.join(keepClaude, "CURRENT"), "ok\n");

    const res = purgeMirrorWorkspaceAuthDir(unlocked);
    assert.equal(res.purged, true);
    assert.equal(res.removedIdbDirs, 2);
    assert.equal(fs.existsSync(infiA), false);
    assert.equal(fs.existsSync(infiB), false);
    assert.equal(fs.existsSync(path.join(keepClaude, "CURRENT")), true);

    fs.writeFileSync(path.join(unlocked, "SingletonLock"), "busy");
    fs.mkdirSync(infiA, { recursive: true });
    const lockedRes = purgeMirrorWorkspaceAuthDir(unlocked);
    assert.equal(lockedRes.purged, false);
    assert.equal(lockedRes.reason, "profile_locked");
    assert.equal(fs.existsSync(infiA), true);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
