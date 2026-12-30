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
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-src-bak-"));
  try {
    const src0010 = path.join(tmpRoot, "profiles", "id-0010");
    const src0011 = path.join(tmpRoot, "profiles", "id-0011");
    fs.mkdirSync(path.join(src0010, "Default", "Network"), { recursive: true });
    fs.mkdirSync(path.join(src0011, "Default", "Network"), { recursive: true });
    fs.writeFileSync(path.join(src0010, "SingletonLock"), "busy");
    fs.writeFileSync(path.join(src0010, "Default", "Network", "Cookies.last-good.bak"), Buffer.alloc(34 * 1024, 0x43));
    fs.writeFileSync(path.join(src0011, "Default", "Network", "Cookies"), Buffer.alloc(34 * 1024, 0x44));

    const profiles = new Map([
      ["0010", { id: "id-0010", name: "0010", groupId: "default", proxy: "" }],
      ["0011", { id: "id-0011", name: "0011", groupId: "default", proxy: "" }],
      ["10010", { id: "id-10010", name: "10010", groupId: "default", proxy: "" }],
      ["10011", { id: "id-10011", name: "10011", groupId: "default", proxy: "" }],
    ]);
    const mockService = {
      findProfileByName: (name) => profiles.get(name) || null,
      resolveProfileForLaunch: ({ id, name }) => profiles.get(name || id) || null,
    };

    const res = syncAllPersonalMirrors10001To10020({
      profileService: mockService,
      userDataRoot: tmpRoot,
      codes: ["0010"],
    });
    assert.equal(res.ok, true);
    assert.equal(res.syncedCount, 1);
    assert.equal(res.results.length, 1);
    assert.equal(res.results[0].dstCode, "10010");
    assert.equal(res.results[0].usedBackup, true);
    assert.equal(fs.existsSync(path.join(tmpRoot, "profiles", "id-10011", "Default", "Network", "Cookies")), false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("cloneCookiesAndStorageToMirror100xx with preserveGoogleAuth=true clones unlocked Google session safely and blocks when source is locked", () => {
  const { openGuardSqlite } = require("./profile-cookie-guard.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-keep-google-"));
  try {
    const srcDir = path.join(tmpRoot, "id-src");
    const dstDir = path.join(tmpRoot, "id-dst");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    const srcCk = path.join(srcDir, "Default", "Network", "Cookies");
    const db = openGuardSqlite(srcCk, { readOnly: false });
    db.exec(`
      CREATE TABLE cookies(host_key TEXT NOT NULL, name TEXT NOT NULL, value TEXT NOT NULL);
      INSERT INTO cookies VALUES ('.google.com', 'SID', 'sid-preserved');
      INSERT INTO cookies VALUES ('.google.com', 'PREF', '${"p".repeat(32768)}');
    `);
    db.close();

    const okRes = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, {
      force: true,
      preserveGoogleAuth: true,
    });
    assert.equal(okRes.synced, true);
    assert.equal(okRes.googleStripped, 0);
    const dstDb = openGuardSqlite(path.join(dstDir, "Default", "Network", "Cookies"), { readOnly: true });
    const sidRow = dstDb.prepare("SELECT value FROM cookies WHERE name='SID'").get();
    dstDb.close();
    assert.equal(sidRow?.value, "sid-preserved");

    fs.writeFileSync(path.join(srcDir, "SingletonLock"), "locked");
    const blockedRes = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, {
      force: true,
      preserveGoogleAuth: true,
    });
    assert.equal(blockedRes.synced, false);
    assert.equal(blockedRes.reason, "source_running_cannot_preserve_google_auth");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("syncAllPersonalMirrors10001To10020 propagates source fingerprintSeed and DIPS/Network trust files to mirror", () => {
  const { syncAllPersonalMirrors10001To10020 } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-fp-"));
  try {
    const srcDir = path.join(tmpRoot, "profiles", "id-0005");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.writeFileSync(path.join(srcDir, "Default", "Network", "Cookies"), Buffer.alloc(32 * 1024, 0x45));
    fs.writeFileSync(path.join(srcDir, "Default", "DIPS"), "dips-state");
    fs.writeFileSync(path.join(srcDir, "Default", "Network", "Trust Tokens"), "trust-state");

    const updatedCalls = [];
    const profiles = new Map([
      ["0005", { id: "id-0005", name: "0005", groupId: "default", proxy: "", fingerprintSeed: 777123 }],
      ["10005", { id: "id-10005", name: "10005", groupId: "default", proxy: "", fingerprintSeed: 111 }],
    ]);
    const mockService = {
      findProfileByName: (name) => profiles.get(name) || null,
      updateProfile: (id, patch) => {
        updatedCalls.push({ id, patch });
        const cur = profiles.get("10005");
        const next = { ...cur, ...patch };
        profiles.set("10005", next);
        return next;
      },
    };
    const res = syncAllPersonalMirrors10001To10020({
      profileService: mockService,
      userDataRoot: tmpRoot,
      codes: ["0005"],
    });
    assert.equal(res.syncedCount, 1);
    assert.equal(updatedCalls[0].patch.fingerprintSeed, 777123);
    assert.equal(fs.existsSync(path.join(tmpRoot, "profiles", "id-10005", "Default", "DIPS")), true);
    assert.equal(fs.existsSync(path.join(tmpRoot, "profiles", "id-10005", "Default", "Network", "Trust Tokens")), true);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("cloneCookiesAndStorageToMirror100xx skips workspace IndexedDB origins and installMirrorSupabaseStorageIsolation scopes to 10001-10020", () => {
  const { installMirrorSupabaseStorageIsolation } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-idb-iso-"));
  try {
    const srcDir = path.join(tmpRoot, "src");
    const dstDir = path.join(tmpRoot, "dst");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.mkdirSync(path.join(srcDir, "Default", "IndexedDB", "https_crm.infi28.com_0.indexeddb.leveldb"), { recursive: true });
    fs.mkdirSync(path.join(srcDir, "Default", "IndexedDB", "https_claude.ai_0.indexeddb.leveldb"), { recursive: true });
    fs.writeFileSync(path.join(srcDir, "Default", "Network", "Cookies"), Buffer.alloc(32 * 1024, 0x46));
    fs.writeFileSync(path.join(srcDir, "Default", "IndexedDB", "https_crm.infi28.com_0.indexeddb.leveldb", "CURRENT"), "M1");
    fs.writeFileSync(path.join(srcDir, "Default", "IndexedDB", "https_claude.ai_0.indexeddb.leveldb", "CURRENT"), "M2");

    const res = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, { force: true });
    assert.equal(res.synced, true);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "IndexedDB", "https_crm.infi28.com_0.indexeddb.leveldb")), false);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "IndexedDB", "https_claude.ai_0.indexeddb.leveldb", "CURRENT")), true);

    let initScripts = 0;
    const mockCtx = { addInitScript: () => { initScripts += 1; } };
    assert.equal(installMirrorSupabaseStorageIsolation(mockCtx, "0010"), false);
    assert.equal(installMirrorSupabaseStorageIsolation(mockCtx, "10010"), true);
    assert.equal(initScripts, 1);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("purgeMirrorWorkspaceAuthDir removes residual workspace IndexedDB origins and skips locked mirrors", () => {
  const { purgeMirrorWorkspaceAuthDir } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-purge-"));
  try {
    const unlockedDir = path.join(tmpRoot, "m1");
    const lockedDir = path.join(tmpRoot, "m2");
    fs.mkdirSync(path.join(unlockedDir, "Default", "IndexedDB", "https_crm.infi28.com_0.indexeddb.leveldb"), { recursive: true });
    fs.mkdirSync(path.join(unlockedDir, "Default", "IndexedDB", "https_google.com_0.indexeddb.leveldb"), { recursive: true });
    fs.mkdirSync(path.join(unlockedDir, "Default", "Local Storage", "leveldb.bak"), { recursive: true });
    fs.mkdirSync(lockedDir, { recursive: true });
    fs.writeFileSync(path.join(lockedDir, "SingletonLock"), "busy");

    const p1 = purgeMirrorWorkspaceAuthDir(unlockedDir);
    assert.equal(p1.purged, true);
    assert.equal(p1.removedIdbDirs, 1);
    assert.equal(fs.existsSync(path.join(unlockedDir, "Default", "IndexedDB", "https_google.com_0.indexeddb.leveldb")), true);
    assert.equal(fs.existsSync(path.join(unlockedDir, "Default", "Local Storage", "leveldb.bak")), false);

    const p2 = purgeMirrorWorkspaceAuthDir(lockedDir);
    assert.equal(p2.purged, false);
    assert.equal(p2.reason, "profile_locked");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("periodic syncAllPersonalMirrors10001To10020 inherits preserveGoogleAuth=true from mirror-sync-meta and blocks strip while source is locked", () => {
  const { syncAllPersonalMirrors10001To10020 } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-periodic-meta-"));
  try {
    const srcDir = path.join(tmpRoot, "profiles", "id-0010");
    const dstDir = path.join(tmpRoot, "profiles", "id-10010");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.mkdirSync(path.join(dstDir, "Default", "Network"), { recursive: true });
    fs.writeFileSync(path.join(srcDir, "SingletonLock"), "busy");
    fs.writeFileSync(path.join(srcDir, "Default", "Network", "Cookies.last-good.bak"), Buffer.alloc(36 * 1024, 0x47));
    fs.writeFileSync(
      path.join(dstDir, "Default", "Network", "Cookies.mirror-sync-meta.json"),
      JSON.stringify({ preserveGoogleAuth: true, srcBytes: 100, srcMtimeMs: 1000 }),
    );
    const profiles = new Map([
      ["0010", { id: "id-0010", name: "0010", groupId: "default", proxy: "" }],
      ["10010", { id: "id-10010", name: "10010", groupId: "default", proxy: "" }],
    ]);
    const mockService = {
      findProfileByName: (name) => profiles.get(name) || null,
    };
    const res = syncAllPersonalMirrors10001To10020({
      profileService: mockService,
      userDataRoot: tmpRoot,
      codes: ["0010"],
    });
    assert.equal(res.syncedCount, 0);
    assert.equal(res.results[0].reason, "source_running_cannot_preserve_google_auth");
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("opt-in preserveWorkspaceAuth & cloneSessionAndExtensions copy extensions/session/workspace IndexedDB and persist across periodic syncs", () => {
  const { installMirrorSupabaseStorageIsolation } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-ext-sess-"));
  try {
    const srcDir = path.join(tmpRoot, "src");
    const dstDir = path.join(tmpRoot, "dst");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.writeFileSync(path.join(srcDir, "Default", "Network", "Cookies"), Buffer.alloc(36 * 1024, 0x48));
    fs.writeFileSync(path.join(srcDir, "Default", "Extension Cookies"), "ext-ck");
    const infiIdb = path.join(srcDir, "Default", "IndexedDB", "https_crm.infi28.com_0.indexeddb.leveldb");
    const extSettings = path.join(srcDir, "Default", "Local Extension Settings", "kaaadageakdandpobcofplmfbjfjabdk");
    const sessDir = path.join(srcDir, "Default", "Session Storage");
    fs.mkdirSync(infiIdb, { recursive: true });
    fs.mkdirSync(extSettings, { recursive: true });
    fs.mkdirSync(sessDir, { recursive: true });
    fs.writeFileSync(path.join(infiIdb, "CURRENT"), "MANIFEST-000001\n");
    fs.writeFileSync(path.join(extSettings, "000003.log"), "ext-setting");
    fs.writeFileSync(path.join(extSettings, "LOCK"), "busy");
    fs.writeFileSync(path.join(sessDir, "000001.log"), "sess-state");

    const res = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, {
      force: true,
      preserveGoogleAuth: true,
      preserveWorkspaceAuth: true,
      cloneSessionAndExtensions: true,
    });
    assert.equal(res.synced, true);
    assert.equal(res.preserveWorkspaceAuth, true);
    assert.equal(res.cloneSessionAndExtensions, true);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "IndexedDB", "https_crm.infi28.com_0.indexeddb.leveldb", "CURRENT")), true);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "Extension Cookies")), true);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "Local Extension Settings", "kaaadageakdandpobcofplmfbjfjabdk", "000003.log")), true);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "Local Extension Settings", "kaaadageakdandpobcofplmfbjfjabdk", "LOCK")), false);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "Session Storage", "000001.log")), true);

    const mockCtx = { addInitScript: () => { throw new Error("should not isolate"); } };
    assert.equal(installMirrorSupabaseStorageIsolation(mockCtx, "10010", { userDataDir: dstDir }), false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("non-forced periodic sync never overwrites a mirror holding an independent Google SID or strips a mirror's own Google session", () => {
  const { openGuardSqlite } = require("./profile-cookie-guard.cjs");
  const { syncAllPersonalMirrors10001To10020 } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-indep-google-"));
  try {
    const srcDir = path.join(tmpRoot, "profiles", "id-0010");
    const dstDir = path.join(tmpRoot, "profiles", "id-10010");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.mkdirSync(path.join(dstDir, "Default", "Network"), { recursive: true });

    const srcCk = path.join(srcDir, "Default", "Network", "Cookies");
    const dstCk = path.join(dstDir, "Default", "Network", "Cookies");
    const mkDb = (p, sidVal) => {
      const db = openGuardSqlite(p, { readOnly: false });
      db.exec(`
        CREATE TABLE cookies(host_key TEXT NOT NULL, name TEXT NOT NULL, value TEXT NOT NULL);
        INSERT INTO cookies VALUES ('.google.com', 'SID', '${sidVal}');
        INSERT INTO cookies VALUES ('.google.com', '__Secure-1PSID', '${sidVal}');
        INSERT INTO cookies VALUES ('.google.com', 'PREF', '${"p".repeat(32768)}');
      `);
      db.close();
    };
    mkDb(srcCk, "g.a000FwlLyaDetSourceSession");
    mkDb(dstCk, "g.a000GQlLyYMHIndepMirror10010");

    // Seed mirror-sync-meta with preserveGoogleAuth: true from an older source timestamp
    fs.writeFileSync(
      path.join(dstDir, "Default", "Network", "Cookies.mirror-sync-meta.json"),
      JSON.stringify({
        srcBytes: 100,
        srcMtimeMs: 1000,
        googleStripped: 0,
        preserveGoogleAuth: true,
        syncedAt: "2026-12-30T10:00:00.000Z",
      }),
    );

    const profiles = new Map([
      ["0010", { id: "id-0010", name: "0010", groupId: "default", proxy: "" }],
      ["10010", { id: "id-10010", name: "10010", groupId: "default", proxy: "" }],
    ]);
    const mockService = {
      findProfileByName: (name) => profiles.get(name) || null,
      resolveProfileForLaunch: ({ id, name }) => profiles.get(name || id) || null,
    };

    const res = syncAllPersonalMirrors10001To10020({
      profileService: mockService,
      userDataRoot: tmpRoot,
      codes: ["0010"],
    });
    assert.equal(res.results[0].synced, false);
    assert.equal(res.results[0].reason, "destination_independent_google_auth_preserved");

    // Even when preserveGoogleAuth is omitted/false, a mirror with its own SID must not be wiped on source update
    fs.writeFileSync(
      path.join(dstDir, "Default", "Network", "Cookies.mirror-sync-meta.json"),
      JSON.stringify({
        srcBytes: 100,
        srcMtimeMs: 1000,
        googleStripped: 0,
        preserveGoogleAuth: false,
        syncedAt: "2026-12-30T10:00:00.000Z",
      }),
    );
    const resDefault = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir);
    assert.equal(resDefault.synced, false);
    assert.equal(resDefault.reason, "destination_preserves_own_google_auth");

    const checkDb = openGuardSqlite(dstCk, { readOnly: true });
    try {
      assert.equal(
        checkDb.prepare("SELECT value FROM cookies WHERE name='SID'").get()?.value,
        "g.a000GQlLyYMHIndepMirror10010",
      );
    } finally {
      checkDb.close();
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("independentMirror=true skips non-forced mirror syncs even when source changes, and only clones on force=true or wiped destination", () => {
  const { syncAllPersonalMirrors10001To10020 } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-independent-policy-"));
  try {
    const srcDir = path.join(tmpRoot, "profiles", "id-0010");
    const dstDir = path.join(tmpRoot, "profiles", "id-10010");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.mkdirSync(path.join(dstDir, "Default", "Network"), { recursive: true });

    const srcCk = path.join(srcDir, "Default", "Network", "Cookies");
    const dstCk = path.join(dstDir, "Default", "Network", "Cookies");
    fs.writeFileSync(srcCk, Buffer.alloc(64 * 1024, 0x41));
    fs.writeFileSync(dstCk, Buffer.alloc(32 * 1024, 0x42));
    fs.writeFileSync(
      path.join(dstDir, "Default", "Network", "Cookies.mirror-sync-meta.json"),
      JSON.stringify({
        srcBytes: 100,
        srcMtimeMs: 1000,
        googleStripped: 0,
        preserveGoogleAuth: true,
        independentMirror: true,
        syncedAt: "2026-12-30T10:00:00.000Z",
      }),
    );

    const profiles = new Map([
      ["0010", { id: "id-0010", name: "0010", groupId: "default", proxy: "" }],
      ["10010", { id: "id-10010", name: "10010", groupId: "default", proxy: "" }],
    ]);
    const mockService = {
      findProfileByName: (name) => profiles.get(name) || null,
      resolveProfileForLaunch: ({ id, name }) => profiles.get(name || id) || null,
    };

    const nonForced = syncAllPersonalMirrors10001To10020({
      profileService: mockService,
      userDataRoot: tmpRoot,
      codes: ["0010"],
    });
    assert.equal(nonForced.results[0].synced, false);
    assert.equal(nonForced.results[0].reason, "destination_independent_mirror_preserved");
    assert.equal(fs.statSync(dstCk).size, 32 * 1024);

    // Explicit force=true clones when truly needed and preserves independentMirror:true
    const forced = syncAllPersonalMirrors10001To10020({
      profileService: mockService,
      userDataRoot: tmpRoot,
      force: true,
      preserveGoogleAuth: true,
      codes: ["0010"],
    });
    assert.equal(forced.results[0].synced, true);
    assert.equal(fs.statSync(dstCk).size, 64 * 1024);
    const meta = JSON.parse(fs.readFileSync(path.join(dstDir, "Default", "Network", "Cookies.mirror-sync-meta.json"), "utf8"));
    assert.equal(meta.independentMirror, true);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("allowBackupWhenSourceLocked=true clones from Cookies.last-good.bak while source is locked", () => {
  const { cloneCookiesAndStorageToMirror100xx } = require("./agent-personal-mirror-100xx.cjs");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-mirror-bak-locked-"));
  try {
    const srcDir = path.join(tmpRoot, "id-0010");
    const dstDir = path.join(tmpRoot, "id-10010");
    fs.mkdirSync(path.join(srcDir, "Default", "Network"), { recursive: true });
    fs.mkdirSync(path.join(dstDir, "Default", "Network"), { recursive: true });
    fs.writeFileSync(path.join(srcDir, "SingletonLock"), "12345");
    fs.writeFileSync(path.join(srcDir, "Local State.last-good.bak"), '{"os_crypt":{"encrypted_key":"abc"}}');
    const bakBuf = Buffer.alloc(40960, 0x41);
    fs.writeFileSync(path.join(srcDir, "Default", "Network", "Cookies.last-good.bak"), bakBuf);
    fs.writeFileSync(path.join(dstDir, "Default", "Network", "Cookies-wal"), "stale-wal");

    const blocked = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, {
      force: true,
      preserveGoogleAuth: true,
    });
    assert.equal(blocked.synced, false);
    assert.equal(blocked.reason, "source_running_cannot_preserve_google_auth");

    const allowed = cloneCookiesAndStorageToMirror100xx(srcDir, dstDir, {
      force: true,
      preserveGoogleAuth: true,
      allowBackupWhenSourceLocked: true,
    });
    assert.equal(allowed.synced, true);
    assert.equal(fs.existsSync(path.join(dstDir, "Local State")), true);
    assert.equal(fs.existsSync(path.join(dstDir, "Default", "Network", "Cookies-wal")), false);
    assert.equal(fs.statSync(path.join(dstDir, "Default", "Network", "Cookies")).size, bakBuf.length);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
