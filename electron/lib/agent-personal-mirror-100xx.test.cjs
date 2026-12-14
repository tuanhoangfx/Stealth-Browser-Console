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
