"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  inspectMv3ServiceWorkerFleetHealth,
  invalidateExtensionSwHealthCache,
  formatSwHealthShortBadge,
} = require("./extension-sw-health.cjs");

test("inspectMv3ServiceWorkerFleetHealth reports healthy vs needs-heal and skips 8xxx/9xxx profiles", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sw-health-"));
  try {
    invalidateExtensionSwHealthCache();
    const mkProfile = (code, e0001Entry, e0002Entry) => {
      const pDir = path.join(root, "profiles", code, "Default");
      fs.mkdirSync(pDir, { recursive: true });
      const settings = {};
      if (e0001Entry) settings.ehlfggnaljhaehaaflmcojimgbolilcb = e0001Entry;
      if (e0002Entry) settings.ckalnmjdalpecadefcppeohmdgocgjlj = e0002Entry;
      fs.writeFileSync(path.join(pDir, "Preferences"), JSON.stringify({ extensions: { settings } }), "utf8");
      fs.writeFileSync(path.join(pDir, "Secure Preferences"), JSON.stringify({ extensions: { settings } }), "utf8");
    };

    // #0004: healthy on v1.2.30 (E0001) & v0.1.0 (E0002)
    mkProfile(
      "0004",
      {
        state: 1,
        manifest: { name: "E0001 Cookie Bridge", version: "1.2.30" },
        service_worker_registration_info: { version: "1.2.30" },
        serviceworkerevents: ["runtime.onInstalled"],
      },
      {
        state: 1,
        manifest: { name: "E0002 Browser Operator", version: "0.1.0" },
        service_worker_registration_info: { version: "0.1.0" },
        serviceworkerevents: ["runtime.onStartup"],
      },
    );

    // #0007: E0001 missing SW registration (sandbox/junction failure), E0002 healthy
    mkProfile(
      "0007",
      {
        state: 1,
        manifest: { name: "E0001 Cookie Bridge", version: "1.2.28" },
        serviceworkerevents: [],
      },
      {
        state: 1,
        manifest: { name: "E0002 Browser Operator", version: "0.1.0" },
        service_worker_registration_info: { version: "0.1.0" },
        serviceworkerevents: ["runtime.onStartup"],
      },
    );

    // #8003 (Customer) and #9995 (Agent Smoke) MUST be ignored even if broken
    for (const ignored of ["8003", "9995"]) {
      mkProfile(
        ignored,
        { state: 1, manifest: { name: "E0001 Cookie Bridge", version: "1.0.0" }, serviceworkerevents: [] },
        { state: 1, manifest: { name: "E0002 Browser Operator", version: "0.1.0" }, serviceworkerevents: [] },
      );
    }

    // #10037 (Headless-only session: pre-pinned in `Preferences`, no `Secure Preferences` extension load) MUST NOT false-flag
    const headlessDir = path.join(root, "profiles", "10037", "Default");
    fs.mkdirSync(headlessDir, { recursive: true });
    fs.writeFileSync(
      path.join(headlessDir, "Preferences"),
      JSON.stringify({
        extensions: {
          settings: {
            ehlfggnaljhaehaaflmcojimgbolilcb: {
              state: 1,
              location: 4,
              manifest: { name: "E0001 Cookie Bridge", version: "1.2.30" },
            },
          },
        },
      }),
      "utf8",
    );

    const res = inspectMv3ServiceWorkerFleetHealth(root, {
      expectedE0001Version: "1.2.30",
      expectedE0002Version: "0.1.0",
      forceRefresh: true,
    });

    assert.equal(res.e0001.sampledProfiles, 2);
    assert.equal(res.e0001.registeredCount, 1);
    assert.equal(res.e0001.missingSwCount, 1);
    assert.equal(res.e0001.status, "needs-heal");
    assert.deepEqual(res.e0001.sampleMissingCodes, ["#0007"]);
    assert.equal(formatSwHealthShortBadge(res.e0001), " · SW 1 heal (1/2)");

    assert.equal(res.e0002.sampledProfiles, 2);
    assert.equal(res.e0002.registeredCount, 2);
    assert.equal(res.e0002.missingSwCount, 0);
    assert.equal(res.e0002.status, "healthy");
    assert.equal(formatSwHealthShortBadge(res.e0002), " · SW 2/2 OK");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("detectDeadSwInCdpTargets and healRunningProfilesDeadServiceWorkers detect missing/stale SW and skip 8xxx/9xxx/headless", async () => {
  const {
    detectDeadSwInCdpTargets,
    healRunningProfilesDeadServiceWorkers,
  } = require("./extension-sw-healer.cjs");

  const secSettings = {
    ehlfggnaljhaehaaflmcojimgbolilcb: {
      state: 1,
      manifest: { name: "E0001 Cookie Bridge", version: "1.2.85" },
      serviceworkerevents: [],
    },
    kldoeipllnpkahkaceadgjpblglmdjck: {
      state: 1,
      manifest: { name: "E0002 Browser Operator", version: "0.1.54" },
      service_worker_registration_info: { version: "0.1.54" },
      serviceworkerevents: ["runtime.onInstalled"],
    },
  };
  const targets = [
    {
      type: "service_worker",
      url: "chrome-extension://kldoeipllnpkahkaceadgjpblglmdjck/background.js",
    },
  ];

  const issues = detectDeadSwInCdpTargets(targets, secSettings, {
    e0001: "1.2.85",
    e0002: "0.1.55",
  });
  assert.equal(issues.length, 2);
  assert.equal(issues[0].kind, "e0001");
  assert.equal(issues[0].reason, "missing_or_poisoned_sw");
  assert.equal(issues[1].kind, "e0002");
  assert.equal(issues[1].reason, "version_mismatch");

  const root = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sw-healer-"));
  const origFetch = globalThis.fetch;
  try {
    for (const code of ["0043", "8005", "9991"]) {
      const defDir = path.join(root, "profiles", code, "Default");
      fs.mkdirSync(defDir, { recursive: true });
      fs.writeFileSync(path.join(defDir, "Secure Preferences"), JSON.stringify({ extensions: { settings: secSettings } }), "utf8");
    }

    // Start a tiny loopback mock /json/list server so fetchJsonLoopback sees the targets
    const http = require("node:http");
    const srv = http.createServer((req, res) => {
      if (req.url === "/json/list") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify(targets));
        return;
      }
      res.writeHead(404);
      res.end();
    });
    await new Promise((r) => srv.listen(0, "127.0.0.1", r));
    const port = srv.address().port;

    const healedPorts = [];
    const mockSessionManager = {
      listRunning: () => [
        { id: "0043", name: "0043", debugPort: port, headless: false },
        { id: "0099", name: "0099", debugPort: port, headless: true },
        { id: "8005", name: "8005", debugPort: port, headless: false },
        { id: "9991", name: "9991", debugPort: port, headless: false },
      ],
    };

    try {
      const result = await healRunningProfilesDeadServiceWorkers({
        userDataRoot: root,
        sessionManager: mockSessionManager,
        expectedVersions: { e0001: "1.2.85", e0002: "0.1.55" },
        force: true,
        cdpHealFn: async ({ debugPort, extIds }) => {
          healedPorts.push({ debugPort, extIds });
          return { ok: true, method: "mock", reloadedIds: extIds, liveSwIdsAfter: extIds };
        },
      });
      assert.equal(result.inspectedCount, 1);
      assert.equal(result.healedCount, 1);
      assert.equal(healedPorts.length, 1);
      assert.deepEqual(healedPorts[0].extIds.sort(), [
        "ehlfggnaljhaehaaflmcojimgbolilcb",
        "kldoeipllnpkahkaceadgjpblglmdjck",
      ]);
      assert.ok(result.skipped.some((s) => s.profileCode === "8005" && s.reason === "protected_8xxx_or_9xxx"));
      assert.ok(result.skipped.some((s) => s.profileCode === "9991" && s.reason === "protected_8xxx_or_9xxx"));
      assert.ok(result.skipped.some((s) => s.profileCode === "0099" && s.reason === "headless_or_shadow"));
    } finally {
      await new Promise((r) => srv.close(r));
    }
  } finally {
    globalThis.fetch = origFetch;
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("hasMissingOrStaleSwInPrefs flags only poisoned or outdated E0001/E0002 profiles", () => {
  const { hasMissingOrStaleSwInPrefs } = require("./extension-sw-healer.cjs");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sw-prefcheck-"));
  try {
    const mk = (name, settings) => {
      const defDir = path.join(root, name, "Default");
      fs.mkdirSync(defDir, { recursive: true });
      fs.writeFileSync(path.join(defDir, "Secure Preferences"), JSON.stringify({ extensions: { settings } }), "utf8");
      return path.join(root, name);
    };

    const healthyDir = mk("healthy", {
      ehlfggnaljhaehaaflmcojimgbolilcb: {
        state: 1,
        manifest: { name: "E0001 Cookie Bridge", version: "1.2.86" },
        service_worker_registration_info: { version: "1.2.86" },
        serviceworkerevents: ["runtime.onStartup"],
      },
    });
    const poisonedDir = mk("poisoned", {
      kldoeipllnpkahkaceadgjpblglmdjck: {
        state: 1,
        manifest: { name: "E0002 Browser Operator", version: "0.1.56" },
        serviceworkerevents: [],
      },
    });
    const staleDir = mk("stale", {
      ehlfggnaljhaehaaflmcojimgbolilcb: {
        state: 1,
        manifest: { name: "E0001 Cookie Bridge", version: "1.2.82" },
        service_worker_registration_info: { version: "1.2.82" },
        serviceworkerevents: ["runtime.onInstalled"],
      },
    });

    assert.equal(hasMissingOrStaleSwInPrefs(healthyDir, { e0001: "1.2.86", e0002: "0.1.56" }), false);
    assert.equal(hasMissingOrStaleSwInPrefs(poisonedDir, { e0001: "1.2.86", e0002: "0.1.56" }), true);
    assert.equal(hasMissingOrStaleSwInPrefs(staleDir, { e0001: "1.2.86", e0002: "0.1.56" }), true);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("repairClosedProfilesSwPrefs strips stale SW registration when expectedVersion advances", () => {
  const { repairClosedProfilesSwPrefs } = require("./extension-sw-healer.cjs");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sw-repair-ver-"));
  try {
    const mk = (code, version) => {
      const defDir = path.join(root, "profiles", code, "Default");
      fs.mkdirSync(defDir, { recursive: true });
      const secPath = path.join(defDir, "Secure Preferences");
      fs.writeFileSync(
        secPath,
        JSON.stringify({
          extensions: {
            settings: {
              kldoeipllnpkahkaceadgjpblglmdjck: {
                state: 1,
                manifest: { name: "E0002 Browser Operator", version },
                service_worker_registration_info: { version },
                serviceworkerevents: ["runtime.onInstalled"],
              },
            },
          },
          protection: { macs: { extensions: { settings: { kldoeipllnpkahkaceadgjpblglmdjck: "mac" } } } },
        }),
        "utf8",
      );
      return secPath;
    };
    const oldSec = mk("0044", "0.1.72");
    const curSec = mk("0045", "0.1.86");
    const res = repairClosedProfilesSwPrefs({
      userDataRoot: root,
      expectedVersions: { e0002: "0.1.86" },
      offset: 0,
      limit: 50,
    });
    assert.equal(res.repaired, 1);
    assert.deepEqual(res.repairedCodes, ["#0044"]);
    const oldData = JSON.parse(fs.readFileSync(oldSec, "utf8"));
    const curData = JSON.parse(fs.readFileSync(curSec, "utf8"));
    assert.equal(oldData.extensions.settings.kldoeipllnpkahkaceadgjpblglmdjck.service_worker_registration_info, undefined);
    assert.equal(oldData.extensions.settings.kldoeipllnpkahkaceadgjpblglmdjck.serviceworkerevents, undefined);
    assert.equal(curData.extensions.settings.kldoeipllnpkahkaceadgjpblglmdjck.service_worker_registration_info.version, "0.1.86");
    assert.deepEqual(curData.extensions.settings.kldoeipllnpkahkaceadgjpblglmdjck.serviceworkerevents, ["runtime.onInstalled"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("repairClosedProfilesSwPrefs repairs poisoned closed profiles and skips running/8xxx/9xxx", () => {
  const { repairClosedProfilesSwPrefs } = require("./extension-sw-healer.cjs");
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sw-repair-closed-"));
  try {
    const mk = (id, settings, extra = {}) => {
      const defDir = path.join(root, "profiles", id, "Default");
      fs.mkdirSync(defDir, { recursive: true });
      fs.writeFileSync(path.join(defDir, "Secure Preferences"), JSON.stringify({ extensions: { settings } }), "utf8");
      if (extra.locked) {
        fs.writeFileSync(path.join(root, "profiles", id, "SingletonLock"), "lock", "utf8");
      }
      return path.join(defDir, "Secure Preferences");
    };
    const poisoned = {
      kldoeipllnpkahkaceadgjpblglmdjck: {
        state: 1,
        location: 8,
        manifest: { name: "E0002 Browser Operator", version: "0.1.57" },
        serviceworkerevents: [],
        disable_reasons: [1],
      },
    };
    const pFixed = mk("0043", poisoned);
    const pLocked = mk("0044", poisoned, { locked: true });
    const pBuyer = mk("8012", poisoned);
    const pSmoke = mk("9994", poisoned);

    const out = repairClosedProfilesSwPrefs({
      userDataRoot: root,
      expectedVersions: { e0001: "1.2.87", e0002: "0.1.57" },
      limit: 50,
    });
    assert.equal(out.ok, true);
    assert.equal(out.repaired, 1);
    assert.deepEqual(out.repairedCodes, ["#0043"]);
    assert.equal(out.skippedLocked, 1);
    assert.equal(out.skippedProtected, 2);

    const fixedEntry = JSON.parse(fs.readFileSync(pFixed, "utf8")).extensions.settings.kldoeipllnpkahkaceadgjpblglmdjck;
    assert.equal(fixedEntry.serviceworkerevents, undefined);
    assert.equal(fixedEntry.disable_reasons, undefined);

    for (const untouched of [pLocked, pBuyer, pSmoke]) {
      const entry = JSON.parse(fs.readFileSync(untouched, "utf8")).extensions.settings.kldoeipllnpkahkaceadgjpblglmdjck;
      assert.deepEqual(entry.serviceworkerevents, []);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("maybeScheduleClosedSwAutoRepair enforces 10m cooldown and triggers repair + cache invalidation once", () => {
  const { maybeScheduleClosedSwAutoRepair } = require("./extensions-status.cjs");
  const prevLastAt = globalThis.__p0003LastClosedSwRepairAt;
  delete globalThis.__p0003LastClosedSwRepairAt;
  try {
    const healthy = maybeScheduleClosedSwAutoRepair({
      userDataRoot: "X:\\mock",
      fleetSw: { e0001: { missingSwCount: 0 }, e0002: { missingSwCount: 0 } },
      nowMs: 1_000_000,
      skipInTestContext: false,
    });
    assert.deepEqual(healthy, { scheduled: false, reason: "healthy" });

    let repairedCalls = 0;
    let invalidatedCalls = 0;
    const immediateSync = (fn) => fn();
    const first = maybeScheduleClosedSwAutoRepair({
      userDataRoot: "X:\\mock",
      fleetSw: { e0001: { missingSwCount: 0 }, e0002: { missingSwCount: 1 } },
      expectedVersions: { e0001: "1.2.94", e0002: "0.1.72" },
      nowMs: 2_000_000,
      skipInTestContext: false,
      scheduleFn: immediateSync,
      repairFn: (opts) => {
        repairedCalls += 1;
        assert.equal(opts.userDataRoot, "X:\\mock");
        assert.equal(opts.limit, 400);
        return { repaired: 1 };
      },
      invalidateFn: () => {
        invalidatedCalls += 1;
      },
    });
    assert.deepEqual(first, { scheduled: true });
    assert.equal(repairedCalls, 1);
    assert.equal(invalidatedCalls, 1);

    const blocked = maybeScheduleClosedSwAutoRepair({
      userDataRoot: "X:\\mock",
      fleetSw: { e0001: { missingSwCount: 1 }, e0002: { missingSwCount: 0 } },
      nowMs: 2_000_000 + 60_000,
      skipInTestContext: false,
      scheduleFn: immediateSync,
      repairFn: () => {
        repairedCalls += 1;
        return { repaired: 1 };
      },
    });
    assert.equal(blocked.scheduled, false);
    assert.equal(blocked.reason, "cooldown");
    assert.equal(repairedCalls, 1);

    const afterCooldown = maybeScheduleClosedSwAutoRepair({
      userDataRoot: "X:\\mock",
      fleetSw: { e0001: { missingSwCount: 1 }, e0002: { missingSwCount: 0 } },
      nowMs: 2_000_000 + 10 * 60 * 1000 + 1,
      skipInTestContext: false,
      scheduleFn: immediateSync,
      repairFn: () => {
        repairedCalls += 1;
        return { repaired: 0 };
      },
      invalidateFn: () => {
        invalidatedCalls += 1;
      },
    });
    assert.deepEqual(afterCooldown, { scheduled: true });
    assert.equal(repairedCalls, 2);
    assert.equal(invalidatedCalls, 1, "cache invalidation runs only when repaired > 0");

    const outdatedAfterCooldown = maybeScheduleClosedSwAutoRepair({
      userDataRoot: "X:\\mock",
      fleetSw: { e0001: { missingSwCount: 0, outdatedVersionCount: 0 }, e0002: { missingSwCount: 0, outdatedVersionCount: 4 } },
      nowMs: 2_000_000 + 20 * 60 * 1000 + 2,
      skipInTestContext: false,
      scheduleFn: immediateSync,
      repairFn: () => {
        repairedCalls += 1;
        return { repaired: 4 };
      },
      invalidateFn: () => {
        invalidatedCalls += 1;
      },
    });
    assert.deepEqual(outdatedAfterCooldown, { scheduled: true });
    assert.equal(repairedCalls, 3);
    assert.equal(invalidatedCalls, 2, "outdatedVersionCount > 0 must trigger repair and cache invalidation");
  } finally {
    if (prevLastAt === undefined) delete globalThis.__p0003LastClosedSwRepairAt;
    else globalThis.__p0003LastClosedSwRepairAt = prevLastAt;
  }
});

test("triggerOpenProfilesExtensionReload isolates e0001ReloadNonce and e0002ReloadNonce per target", () => {
  const { triggerOpenProfilesExtensionReload } = require("./extensions-status.cjs");
  const prevSig = globalThis.__STEALTH_EXTENSION_RELOAD_SIGNAL__;
  const prevNonce = globalThis.__STEALTH_EXTENSION_RELOAD_NONCE__;
  const prevAt = globalThis.__STEALTH_EXTENSION_RELOAD_AT__;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-reload-nonce-"));
  try {
    delete globalThis.__STEALTH_EXTENSION_RELOAD_SIGNAL__;
    delete globalThis.__STEALTH_EXTENSION_RELOAD_NONCE__;
    delete globalThis.__STEALTH_EXTENSION_RELOAD_AT__;

    const r1 = triggerOpenProfilesExtensionReload(root, { target: "e0001" });
    assert.equal(r1.ok, true);
    assert.ok(r1.e0001ReloadNonce > 0);
    assert.equal(r1.e0002ReloadNonce, 0, "e0001 reload must NOT bump e0002ReloadNonce");

    const e1AfterFirst = r1.e0001ReloadNonce;
    const r2 = triggerOpenProfilesExtensionReload(root, { target: "e0002" });
    assert.equal(r2.ok, true);
    assert.equal(r2.e0001ReloadNonce, e1AfterFirst, "e0002 reload must NOT bump e0001ReloadNonce");
    assert.ok(r2.e0002ReloadNonce > 0);
  } finally {
    if (prevSig === undefined) delete globalThis.__STEALTH_EXTENSION_RELOAD_SIGNAL__;
    else globalThis.__STEALTH_EXTENSION_RELOAD_SIGNAL__ = prevSig;
    if (prevNonce === undefined) delete globalThis.__STEALTH_EXTENSION_RELOAD_NONCE__;
    else globalThis.__STEALTH_EXTENSION_RELOAD_NONCE__ = prevNonce;
    if (prevAt === undefined) delete globalThis.__STEALTH_EXTENSION_RELOAD_AT__;
    else globalThis.__STEALTH_EXTENSION_RELOAD_AT__ = prevAt;
    fs.rmSync(root, { recursive: true, force: true });
  }
});
