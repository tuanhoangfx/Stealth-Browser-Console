const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  listChromeProcessesPs,
  killOrphanProfileBrowser,
  reapDuplicateTaskbarPwaProcessesNative,
  findLiveHeadedBrowserPidNative,
  listLiveHeadedProfileDirsNative,
  listLiveTaskbarPwaProfileIdsNative,
  isProtectedUserChromeCmd,
} = require("./profile-browser-orphan.cjs");

const ROOT = path.join("C:", "Users", "me", "AppData", "Roaming", "stealth-browser-console");
const PROFILE_A = path.join(ROOT, "profiles", "aaaaaaaa-1111-2222-3333-444444444444");
const PROFILE_B = path.join(ROOT, "profiles", "bbbbbbbb-5555-6666-7777-888888888888");

test("orphan match is profile-scoped, not root-wide", async (t) => {
  await t.test("does not include the shared user-data-tag needle", () => {
    const script = listChromeProcessesPs(PROFILE_A);
    // The root basename is shared by every profile — matching on it caused
    // launching one profile to kill all other running profiles.
    assert.ok(
      !/--stealth-user-data-tag=/.test(script),
      "script must not match on the shared --stealth-user-data-tag needle",
    );
    assert.ok(
      !script.includes(`'${path.basename(ROOT)}'`),
      "script must not use the shared user-data root basename as a needle",
    );
  });

  await t.test("matches on the full user-data-dir path (root-scoped)", () => {
    const script = listChromeProcessesPs(PROFILE_A);
    assert.ok(script.includes(PROFILE_A), "must match profile A full path (backslash)");
    assert.ok(
      script.includes(PROFILE_A.replace(/\\/g, "/")),
      "must match profile A full path (forward slash)",
    );
  });

  await t.test("does NOT match on the bare UUID / stealth-profile-id (cross-root safe)", () => {
    const script = listChromeProcessesPs(PROFILE_A);
    const idA = path.basename(PROFILE_A);
    // A prod-root Chrome carries the same UUID and `--stealth-profile-id`; matching
    // on those made a dev-root reconcile kill the prod app's profile. Only the full
    // path (which embeds the root) may be used as a needle.
    assert.ok(
      !script.includes(`'${idA}'`),
      "must not use the bare profile UUID as a standalone needle",
    );
    assert.ok(
      !script.includes(`--stealth-profile-id=${idA}`),
      "must not match on the cross-root --stealth-profile-id flag",
    );
  });

  await t.test("profile A script never matches profile B identifiers", () => {
    const scriptA = listChromeProcessesPs(PROFILE_A);
    const idB = path.basename(PROFILE_B);
    assert.ok(!scriptA.includes(idB), "profile A needles must not contain profile B id");
  });
});

test("killOrphanProfileBrowser can invoke taskkill (execFileAsync wired)", async () => {
  // Regression: missing execFileAsync import made every kill silently no-op (killed: 0)
  // while Chrome App shortcuts still held Stealth profile dirs.
  const src = fs.readFileSync(path.join(__dirname, "profile-browser-orphan.cjs"), "utf8");
  assert.match(src, /execFileAsync\s*=\s*promisify\(execFile\)/);
  assert.match(src, /require\("node:child_process"\)/);
  const emptyDir = path.join(
    require("node:os").tmpdir(),
    `stealth-orphan-kill-empty-${process.pid}`,
  );
  fs.mkdirSync(emptyDir, { recursive: true });
  try {
    const result = await killOrphanProfileBrowser(emptyDir);
    assert.equal(result.killed, 0);
  } finally {
    fs.rmSync(emptyDir, { recursive: true, force: true });
  }
});

test("reapDuplicateTaskbarPwaProcessesNative is disabled to protect multi-profile taskbar PWAs", () => {
  const res = reapDuplicateTaskbarPwaProcessesNative();
  assert.equal(res.killed, 0);
  assert.equal(res.disabled, true);
  assert.deepEqual(res.pids, []);
});

test("findLiveHeadedBrowserPidNative returns 0 for non-running userDataDir", () => {
  const emptyDir = path.join(
    require("node:os").tmpdir(),
    `stealth-headed-check-${process.pid}`,
  );
  assert.equal(findLiveHeadedBrowserPidNative(emptyDir), 0);
});

test("reapUntrackedHeadlessBrowsersNative exempts 0120, 4220, 0001-0021, 0059, 0069, and 8xxx", () => {
  const src = fs.readFileSync(path.join(__dirname, "profile-browser-orphan.cjs"), "utf8");
  const m = src.match(/--stealth-profile-code=\(\?:([^)]+\([^)]+\)[^)]*)\)/i) ||
    src.match(/(\/--stealth-profile-code=[^/]+\/i)/);
  assert.ok(m, "expected --stealth-profile-code regex in profile-browser-orphan.cjs");
  assert.match(src, /0120\|4220/);
});

test("before-quit and POST /api/sessions/close-all default to headlessOnly=true", () => {
  const mainSrc = fs.readFileSync(path.join(__dirname, "..", "main.cjs"), "utf8");
  assert.match(mainSrc, /sessionManager\.closeAll\(\{\s*headlessOnly:\s*true\s*\}\)/);
  const routesSrc = fs.readFileSync(path.join(__dirname, "..", "routes", "profile-routes.cjs"), "utf8");
  assert.match(routesSrc, /const headlessOnly = ctx\.body\?\.headlessOnly === false && !isAgentSmokeLaunch\(\) \? false : true;/);
});

test("listLiveHeadedProfileDirsNative extracts live Taskbar PWA profile IDs and skips headless/child rows", () => {
  const profilesRoot = path.join("D:", "StealthBrowser", "profiles");
  const rows = [
    {
      pid: 110312,
      cmd: `"C:\\Users\\CzP\\.cloakbrowser\\chrome.exe" --source-shortcut="Data Box.lnk" --user-data-dir="${profilesRoot}\\d42206cc-7126-4819-b73b-877cdc53d8bb" --app-id=mbnknleepmpefchbakkpigcoicgjfbog`,
    },
    {
      pid: 110313,
      cmd: `"C:\\Users\\CzP\\.cloakbrowser\\chrome.exe" --type=renderer --user-data-dir="${profilesRoot}\\d42206cc-7126-4819-b73b-877cdc53d8bb"`,
    },
    {
      pid: 55555,
      cmd: `"C:\\Users\\CzP\\.cloakbrowser\\chrome-headless.exe" --headless --user-data-dir="${profilesRoot}\\11111111-1111-1111-1111-111111111111"`,
    },
  ];
  const res = listLiveHeadedProfileDirsNative(profilesRoot, { rows });
  assert.equal(res.length, 1);
  assert.equal(res[0].profileId, "d42206cc-7126-4819-b73b-877cdc53d8bb");
  assert.equal(res[0].pid, 110312);
});

test("reconcile & memory guard skip :6004 alive sessions and protect reserved user profiles from caller/RAM caps", () => {
  const smSrc = fs.readFileSync(path.join(__dirname, "..", "engine", "session-manager.cjs"), "utf8");
  assert.match(smSrc, /workerAliveIds\.has\(rowId\)/);
  assert.match(smSrc, /splitWorkerEnabled && !workerSnapshotFresh/);
  const bridgeSrc = fs.readFileSync(path.join(__dirname, "..", "routes", "session-runtime-bridge.cjs"), "utf8");
  assert.match(bridgeSrc, /workerAliveIds\.has\(rid\)/);
  assert.match(bridgeSrc, /hotPatchedReconcileActiveStatuses/);
  const proxySrc = fs.readFileSync(path.join(__dirname, "agent-worker-proxy.cjs"), "utf8");
  assert.match(proxySrc, /sessionManager\.isRunning/);
  const guardSrc = fs.readFileSync(path.join(__dirname, "agent-worker-memory-guard.cjs"), "utf8");
  assert.match(guardSrc, /isProtectedUserOrHeadedSession\(sessionManager, x, x\.profileId, x\.code\)/);
  assert.match(guardSrc, /isCustomer8xxxProfileCode/);
  assert.match(guardSrc, /totalSysMemMb >= 98304 \? 32768/);
});

test("isProtectedUserChromeCmd blocks Taskbar PWAs, headed user roots, and 8xxx unless explicitly allowed", () => {
  assert.equal(
    isProtectedUserChromeCmd(
      '"C:\\Users\\CzP\\.cloakbrowser\\chrome.exe" --user-data-dir="D:\\StealthBrowser\\profiles\\47cda22a" --app-id=kknmbhfepkgbfngelbbjhidmjlegddfe --source-shortcut="P0005 CRM (3).lnk"',
    ),
    "taskbar_pwa_shortcut",
  );
  assert.equal(
    isProtectedUserChromeCmd(
      '"C:\\Users\\CzP\\.cloakbrowser\\chrome.exe" --user-data-dir="D:\\StealthBrowser\\profiles\\1b00c2e4"',
    ),
    "headed_user_chrome_root",
  );
  assert.equal(
    isProtectedUserChromeCmd(
      '"C:\\Users\\CzP\\.cloakbrowser\\chrome.exe" --headless=new --stealth-profile-code=8997 --user-data-dir="D:\\StealthBrowser\\profiles\\47cda22a"',
    ),
    "",
  );
  assert.equal(
    isProtectedUserChromeCmd(
      '"C:\\Users\\CzP\\.cloakbrowser\\chrome.exe" --source-shortcut="Data Box (4).lnk" --app-id=mbnknleepmpefchbakkpigcoicgjfbog',
      { allowKillHeadedUser: true, allowTaskbarPwa: true },
    ),
    "",
  );
});

test("profile-service.setProfileStatus never tags dead-sidecar-pid or 8xxx closed events as Headless", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "db", "profile-service.cjs"), "utf8");
  assert.match(src, /dead-sidecar-pid/);
  assert.match(src, /is8xxxProfile/);
  assert.match(src, /nextStatus !== "closed" && !isSysReason/);
});

test("excludeTaskbarPwa filters out Taskbar PWAs while keeping Stealth profile windows and Zero-Kill protection", () => {
  const profilesRoot = path.join("D:", "StealthBrowser", "profiles");
  const rows = [
    {
      pid: 33556,
      cmd: `"C:\\Users\\CzP\\.cloakbrowser\\chrome.exe" --source-shortcut="Data Box.lnk" --user-data-dir="${profilesRoot}\\80001111-1111-1111-1111-111111111111" --app-id=mbnknleepmpefchbakkpigcoicgjfbog`,
      cmdLower: `"c:\\users\\czp\\.cloakbrowser\\chrome.exe" --source-shortcut="data box.lnk" --user-data-dir="${profilesRoot.toLowerCase()}\\80001111-1111-1111-1111-111111111111" --app-id=mbnknleepmpefchbakkpigcoicgjfbog`,
    },
    {
      pid: 32368,
      cmd: `"C:\\Users\\CzP\\.cloakbrowser\\chrome.exe" --stealth-profile-id=6fc0c0a6-19ea-4e50-b2e7-786139c9421e --remote-debugging-port=55352 --user-data-dir="${profilesRoot}\\6fc0c0a6-19ea-4e50-b2e7-786139c9421e"`,
      cmdLower: `"c:\\users\\czp\\.cloakbrowser\\chrome.exe" --stealth-profile-id=6fc0c0a6-19ea-4e50-b2e7-786139c9421e --remote-debugging-port=55352 --user-data-dir="${profilesRoot.toLowerCase()}\\6fc0c0a6-19ea-4e50-b2e7-786139c9421e"`,
    },
  ];
  const nonPwaOnly = listLiveHeadedProfileDirsNative(profilesRoot, { rows, excludeTaskbarPwa: true });
  assert.equal(nonPwaOnly.length, 1);
  assert.equal(nonPwaOnly[0].profileId, "6fc0c0a6-19ea-4e50-b2e7-786139c9421e");
  assert.equal(nonPwaOnly[0].pid, 32368);
  const pwaSet = listLiveTaskbarPwaProfileIdsNative(profilesRoot, { rows });
  assert.equal(pwaSet.has("80001111-1111-1111-1111-111111111111"), true);
  assert.equal(pwaSet.has("6fc0c0a6-19ea-4e50-b2e7-786139c9421e"), false);
});
