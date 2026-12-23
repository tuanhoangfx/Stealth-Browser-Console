"use strict";
/** Smoke test thuáº§n Node cho auth gate, job queue vÃ  route registry (khÃ´ng cáº§n Electron). */
const assert = require("node:assert");

const { checkAuth } = require("./lib/api-auth.cjs");
const { JobQueue } = require("./lib/job-queue.cjs");
const { buildRoutes, normalizeRouteDescriptor } = require("./api-routes.cjs");
const { buildHealthPayload } = require("./api-server.cjs");
const { REQUIRED_UNPACKED, verifyPackagedRuntime } = require("./lib/packaged-runtime-check.cjs");

let failures = 0;
function test(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => console.log(`  âœ“ ${name}`))
    .catch((err) => {
      failures += 1;
      console.error(`  âœ— ${name}: ${err.message}`);
    });
}

(async () => {
  console.log("api-auth:");
  await test("má»Ÿ khi khÃ´ng set token", () => {
    delete process.env.STEALTH_API_TOKEN;
    assert.strictEqual(checkAuth({ headers: {} }, "/api/profiles").ok, true);
  });
  await test("health luÃ´n má»Ÿ dÃ¹ cÃ³ token", () => {
    process.env.STEALTH_API_TOKEN = "secret";
    assert.strictEqual(checkAuth({ headers: {} }, "/api/health").ok, true);
  });
  await test("thiáº¿u token â†’ 401", () => {
    process.env.STEALTH_API_TOKEN = "secret";
    const r = checkAuth({ headers: {} }, "/api/profiles");
    assert.strictEqual(r.ok, false);
    assert.strictEqual(r.status, 401);
  });
  await test("token sai â†’ 403", () => {
    process.env.STEALTH_API_TOKEN = "secret";
    const r = checkAuth({ headers: { authorization: "Bearer nope" } }, "/api/profiles");
    assert.strictEqual(r.status, 403);
  });
  await test("token Ä‘Ãºng (Bearer / X-Api-Token)", () => {
    process.env.STEALTH_API_TOKEN = "secret";
    assert.strictEqual(checkAuth({ headers: { authorization: "Bearer secret" } }, "/api/profiles").ok, true);
    assert.strictEqual(checkAuth({ headers: { "x-api-token": "secret" } }, "/api/profiles").ok, true);
  });
  delete process.env.STEALTH_API_TOKEN;

  console.log("job-queue:");
  await test("cháº¡y job vÃ  tráº£ result + event end", async () => {
    const q = new JobQueue({ concurrency: 1 });
    const events = [];
    const id = q.enqueue({ type: "demo", run: async (emit) => { emit({ event: "progress" }); return { ok: true, n: 42 }; } });
    q.subscribe(id, (e) => events.push(e.event));
    await new Promise((r) => setTimeout(r, 50));
    const job = q.get(id);
    assert.strictEqual(job.status, "done");
    assert.deepStrictEqual(job.result, { ok: true, n: 42 });
    assert.ok(events.includes("end"));
  });
  await test("job lá»—i â†’ status error", async () => {
    const q = new JobQueue({ concurrency: 1 });
    const id = q.enqueue({ type: "boom", run: async () => { throw new Error("ná»•"); } });
    await new Promise((r) => setTimeout(r, 50));
    assert.strictEqual(q.get(id).status, "error");
    assert.match(q.get(id).error, /ná»•/);
  });
  await test("concurrency=1 cháº¡y tuáº§n tá»±", async () => {
    const q = new JobQueue({ concurrency: 1 });
    let active = 0; let maxActive = 0;
    const mk = () => q.enqueue({ type: "x", run: async () => {
      active += 1; maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 20));
      active -= 1;
    } });
    mk(); mk(); mk();
    await new Promise((r) => setTimeout(r, 120));
    assert.strictEqual(maxActive, 1);
  });

  await test("dedupe theo key â€” cÃ¹ng key tráº£ láº¡i job Ä‘ang cháº¡y", async () => {
    const q = new JobQueue({ concurrency: 1 });
    let resolve1;
    const id1 = q.enqueue({ type: "x", key: "profileA", run: () => new Promise((r) => { resolve1 = r; }) });
    const id2 = q.enqueue({ type: "x", key: "profileA", run: async () => 1 });
    assert.strictEqual(id1, id2, "cÃ¹ng key pháº£i tráº£ cÃ¹ng jobId");
    await new Promise((r) => setTimeout(r, 10)); // chá» job cháº¡y Ä‘á»ƒ resolve1 Ä‘Æ°á»£c gÃ¡n
    resolve1();
    await new Promise((r) => setTimeout(r, 30));
    // Sau khi job xong, key Ä‘Æ°á»£c giáº£i phÃ³ng â†’ enqueue má»›i táº¡o job khÃ¡c.
    const id3 = q.enqueue({ type: "x", key: "profileA", run: async () => 1 });
    assert.notStrictEqual(id1, id3);
  });
  await test("retry â€” tháº¥t báº¡i láº§n 1, thÃ nh cÃ´ng láº§n 2", async () => {
    const q = new JobQueue({ concurrency: 1 });
    let n = 0;
    const id = q.enqueue({ type: "flaky", retries: 1, retryDelayMs: 5, run: async () => {
      n += 1;
      if (n === 1) throw new Error("táº¡m lá»—i");
      return { ok: true };
    } });
    await new Promise((r) => setTimeout(r, 80));
    const job = q.get(id);
    assert.strictEqual(job.status, "done");
    assert.strictEqual(job.attempt, 2);
  });

  console.log("proxy-pool:");
  const { parseProxy, formatProxyForLaunch, toPlaywrightProxy, geoConsistency, ProxyPool, parseCountryProxySpec, COUNTRY_GEO_DEFAULTS } = require("./lib/proxy-pool.cjs");
  await test("parseProxy â€” cÃ¡c Ä‘á»‹nh dáº¡ng", () => {
    assert.deepStrictEqual(parseProxy("http://u:p@1.2.3.4:8080"), { protocol: "http", host: "1.2.3.4", port: 8080, username: "u", password: "p" });
    assert.deepStrictEqual(parseProxy("1.2.3.4:8080:u:p"), { protocol: "http", host: "1.2.3.4", port: 8080, username: "u", password: "p" });
    assert.deepStrictEqual(parseProxy("14.249.5.164:32350:infi:infi"), {
      protocol: "http",
      host: "14.249.5.164",
      port: 32350,
      username: "infi",
      password: "infi",
    });
    assert.deepStrictEqual(parseProxy("14.249.5.164:32350:anhhanh"), {
      protocol: "http",
      host: "14.249.5.164",
      port: 32350,
      username: "anhhanh",
      password: "",
    });
    assert.deepStrictEqual(parseProxy("1.2.3.4:8080"), { protocol: "http", host: "1.2.3.4", port: 8080, username: "", password: "" });
    assert.strictEqual(parseProxy("garbage"), null);
    assert.strictEqual(parseProxy("socks5://1.2.3.4:1080").protocol, "socks5");
  });
  await test("formatProxyForLaunch + toPlaywrightProxy", () => {
    assert.strictEqual(
      formatProxyForLaunch("14.249.5.164:32350:infi:infi"),
      "http://infi:infi@14.249.5.164:32350",
    );
    assert.deepStrictEqual(toPlaywrightProxy("14.249.5.164:32350:infi:infi"), {
      server: "http://14.249.5.164:32350",
      username: "infi",
      password: "infi",
    });
  });
  await test("geoConsistency â€” phÃ¡t hiá»‡n lá»‡ch timezone/country", () => {
    const ok = geoConsistency({ timezone: "America/New_York", locale: "en-US" }, { timezone: "America/New_York", countryCode: "US" });
    assert.strictEqual(ok.consistent, true);
    const bad = geoConsistency({ timezone: "America/New_York", locale: "en-US" }, { timezone: "Asia/Bangkok", countryCode: "TH" });
    assert.strictEqual(bad.consistent, false);
    assert.strictEqual(bad.warnings.length, 2);
  });
  await test("parseCountryProxySpec + COUNTRY_GEO_DEFAULTS geoConsistency", () => {
    assert.deepStrictEqual(parseCountryProxySpec("vpn://JP"), { countryCode: "JP", providerHint: "auto" });
    assert.deepStrictEqual(parseCountryProxySpec("surfshark://DE"), { countryCode: "DE", providerHint: "surfshark" });
    for (const [cc, def] of Object.entries(COUNTRY_GEO_DEFAULTS)) {
      const check = geoConsistency(def, { timezone: def.timezone, countryCode: cc });
      assert.strictEqual(check.consistent, true, `COUNTRY_GEO_DEFAULTS[${cc}] must be 100% geoConsistent`);
    }
  });
  await test("ProxyPool â€” round-robin + cooldown", () => {
    const pool = new ProxyPool(["p1", "p2", "p3"]);
    assert.strictEqual(pool.assign("A"), "p1");
    assert.strictEqual(pool.assign("B"), "p2");
    assert.strictEqual(pool.assign("A"), "p1"); // giá»¯ assignment cÅ©
    pool.markBad("p3", 1000, 0);
    assert.strictEqual(pool.available(0), 2);
    assert.strictEqual(pool.available(2000), 3); // háº¿t cooldown
  });

  console.log("fingerprint-diversify:");
  const { deriveDeviceProfile, isDefaultDevice } = require("./lib/fingerprint-diversify.cjs");
  await test("deterministic â€” cÃ¹ng seed cho cÃ¹ng káº¿t quáº£", () => {
    const a = deriveDeviceProfile(123456, { colors: true });
    const b = deriveDeviceProfile(123456, { colors: true });
    assert.deepStrictEqual(a, b);
    assert.strictEqual(a.windowMode, "preset-viewport");
    assert.ok(a.viewportW > 0 && a.viewportH > 0);
  });
  await test("khÃ´ng hard-set timezone/locale (Ä‘á»ƒ geoip lo)", () => {
    const d = deriveDeviceProfile(999, { colors: true, platforms: true });
    assert.strictEqual(d.timezone, undefined);
    assert.strictEqual(d.locale, undefined);
  });
  await test("phÃ¢n bá»‘ viewport Ä‘a dáº¡ng + há»£p lÃ½ qua 2000 seed", () => {
    const counts = {};
    for (let s = 1; s <= 2000; s += 1) {
      const k = (() => { const d = deriveDeviceProfile(s * 1009); return `${d.viewportW}x${d.viewportH}`; })();
      counts[k] = (counts[k] || 0) + 1;
    }
    const distinct = Object.keys(counts).length;
    assert.ok(distinct >= 6, `viewport pháº£i Ä‘a dáº¡ng (${distinct} loáº¡i)`);
    const top = Math.max(...Object.values(counts));
    assert.ok(top / 2000 < 0.4, "khÃ´ng loáº¡i nÃ o chiáº¿m >40%");
  });
  await test("isDefaultDevice â€” nháº­n diá»‡n blank vs Ä‘Ã£ cáº¥u hÃ¬nh", () => {
    assert.strictEqual(isDefaultDevice({ windowMode: "host-maximized", viewportW: 0, viewportH: 0 }), true);
    assert.strictEqual(isDefaultDevice({ windowMode: "preset-viewport", viewportW: 1536, viewportH: 864 }), false);
    assert.strictEqual(isDefaultDevice({ windowMode: "host-maximized", viewportW: 0, viewportH: 0, timezone: "Asia/Bangkok" }), false);
  });

  console.log("pagination:");
  await test("listProfilesPage â€” limit/offset/total/search", async () => {
    const os = require("node:os"); const path = require("node:path"); const fs = require("node:fs");
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-pg-"));
    const { openDatabase, flushDatabase, closeDatabase } = require("./db/init.cjs");
    await openDatabase(tmp);
    const svc = require("./db/profile-service.cjs");
    for (let i = 0; i < 250; i += 1) svc.createProfile({ name: String(i).padStart(4, "0") });
    const page = svc.listProfilesPage({ limit: 50, offset: 0 });
    assert.strictEqual(page.profiles.length, 50);
    assert.strictEqual(page.total, 250);
    const p2 = svc.listProfilesPage({ limit: 50, offset: 240 });
    assert.strictEqual(p2.profiles.length, 10);
    const search = svc.listProfilesPage({ search: "0001" });
    assert.strictEqual(search.total, 1);
    flushDatabase(); closeDatabase();
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* debounce flush */ }
  });

  console.log("route registry:");
  await test("gá»™p core + domain plugins, match path máº«u", () => {
    const noop = () => {};
    const { routes } = buildRoutes({
      sessionManager: { isRunning: () => false, getDebugPort: () => 0, syncProfileStatuses: noop },
      profileService: { listProfiles: () => [], getProfile: () => null },
      jobQueue: new JobQueue(),
      userDataRoot: "",
      send: { json: noop, sse: () => ({ send: noop, end: noop }) }
    });
    const ids = routes.map((r) => r.id);
    for (const want of ["profiles.list", "profiles.patch", "profiles.update", "profiles.cdp", "stealth-sync.status", "proxy.check", "jobs.enqueue", "jobs.stats", "jobs.events", "fb.create-pages"]) {
      assert.ok(ids.includes(want), `thiáº¿u route ${want}`);
    }
    // jobs.stats pháº£i Ä‘á»©ng TRÆ¯á»šC jobs.get Ä‘á»ƒ khÃ´ng bá»‹ nuá»‘t pattern.
    assert.ok(ids.indexOf("jobs.stats") < ids.indexOf("jobs.get"), "jobs.stats pháº£i trÆ°á»›c jobs.get");
    const cdp = routes.find((r) => r.id === "profiles.cdp");
    assert.ok(cdp.pattern.test("/api/profiles/abc-123/cdp"));
    const jobsGet = routes.find((r) => r.id === "jobs.get");
    assert.ok(jobsGet.pattern.test("/api/jobs/xyz"));
  });

  await test("profiles.status reports isDirectProxy without leaking proxy credentials", () => {
    const { buildProfileRoutes } = require("./routes/profile-routes.cjs");
    let payload = null;
    const routes = buildProfileRoutes({
      sessionManager: { isRunning: () => false },
      profileService: {
        listProfilesLite: () => [],
        getProfile: (id) =>
          id === "p-direct"
            ? { id, status: "idle", proxy: "direct" }
            : id === "p-proxy"
              ? { id, status: "idle", proxy: "http://secretuser:secretpass@1.2.3.4:8080" }
              : { id, status: "idle", proxy: "" },
      },
      jobQueue: new JobQueue(),
      userDataRoot: "",
      send: { json: (_res, _code, body) => { payload = body; } },
      lockGuards: { isCodePriorityLocked: () => false, readActivePriorityLockedCodes: () => [] },
      runtimeHelpers: { patchProfileHandler: () => {} },
    });
    const statusRoute = routes.find((r) => r.id === "profiles.status");
    assert.ok(statusRoute, "missing profiles.status route");
    statusRoute.handler({ params: ["/api/profiles/p-direct/status", "p-direct"], res: {} });
    assert.strictEqual(payload.isDirectProxy, true);
    statusRoute.handler({ params: ["/api/profiles/p-empty/status", "p-empty"], res: {} });
    assert.strictEqual(payload.isDirectProxy, true);
    statusRoute.handler({ params: ["/api/profiles/p-proxy/status", "p-proxy"], res: {} });
    assert.strictEqual(payload.isDirectProxy, false);
    assert.strictEqual(payload.proxy, undefined);
  });

  console.log("packaged runtime health:");
  await test("verifyPackagedRuntime works safely in plain Node and reports missing/present unpacked files", () => {
    const os = require("node:os");
    const path = require("node:path");
    const fs = require("node:fs");

    const plainNode = verifyPackagedRuntime();
    assert.strictEqual(plainNode.ok, true);
    assert.strictEqual(plainNode.isPackaged, false);
    assert.strictEqual(plainNode.cloakbrowserUnpacked, true);
    assert.deepStrictEqual(plainNode.missing, []);

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-rt-"));
    try {
      const missingRes = verifyPackagedRuntime({ isPackaged: true, resourcesPath: tmpDir });
      assert.strictEqual(missingRes.ok, false);
      assert.strictEqual(missingRes.isPackaged, true);
      assert.strictEqual(missingRes.cloakbrowserUnpacked, false);
      assert.ok(missingRes.missing.includes("node_modules/cloakbrowser/package.json"));

      const unpackedBase = path.join(tmpDir, "app.asar.unpacked");
      for (const rel of REQUIRED_UNPACKED) {
        const full = path.join(unpackedBase, rel);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, "ok", "utf8");
      }

      const presentRes = verifyPackagedRuntime({ isPackaged: true, resourcesPath: tmpDir });
      assert.strictEqual(presentRes.ok, true);
      assert.strictEqual(presentRes.isPackaged, true);
      assert.strictEqual(presentRes.cloakbrowserUnpacked, true);
      assert.deepStrictEqual(presentRes.missing, []);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  await test("buildHealthPayload surfaces packagedRuntime cleanly", () => {
    const okPayload = buildHealthPayload({ apiPort: 6003, authRequired: false });
    assert.strictEqual(okPayload.ok, true);
    assert.strictEqual(okPayload.product, "P0003");
    assert.strictEqual(okPayload.apiPort, 6003);
    assert.strictEqual(Number.isInteger(okPayload.pid), true);
    assert.strictEqual(typeof okPayload.uptimeSec, "number");
    assert.strictEqual(okPayload.packagedRuntime.ok, true);
    assert.strictEqual(okPayload.packagedRuntime.cloakbrowserUnpacked, true);
    assert.ok(Array.isArray(okPayload.packagedRuntime.missing));
    assert.strictEqual(typeof okPayload.vaultHealth?.ok, "boolean");
    assert.strictEqual(typeof okPayload.vaultHealth?.walBytes, "number");
    assert.strictEqual(typeof okPayload.vaultHealth?.mirrorTotalBytes, "number");
    assert.strictEqual(typeof okPayload.vaultHealth?.staleTempFiles, "number");

    const { getExtensionsStatus } = require("./lib/extensions-status.cjs");
    const extStatus = getExtensionsStatus(require("node:os").tmpdir(), { forceRefresh: true });
    assert.strictEqual(typeof extStatus.vaultHealth?.ok, "boolean");
    assert.strictEqual(typeof extStatus.vaultHealth?.mirrorTotalBytes, "number");

    const { buildRoutes, normalizeRouteDescriptor } = require("./api-routes.cjs");
    const built = buildRoutes({
      sessionManager: { listRunning: () => [], getLaunchSchedulerStats: () => ({ queued: 0 }) },
      profileService: {},
      jobQueue: {},
      userDataRoot: require("node:os").tmpdir(),
      send: { json: (_r, code, d) => ({ code, d }) },
    });
    const sysHealthRoute = built.routes.find((r) => r.method === "GET" && r.pattern.test("/api/health"));
    assert.ok(sysHealthRoute, "system.health GET /api/health route must be registered in buildRoutes");
    const out = sysHealthRoute.handler({
      res: {},
      body: { ok: true, product: "P0003", seedTag: "hot-test" },
      send: { json: (_r, code, d) => ({ code, d }) },
    });
    assert.strictEqual(out.code, 200);
    assert.strictEqual(out.d.seedTag, "hot-test");
    assert.strictEqual(typeof out.d.vaultHealth?.ok, "boolean");
    assert.strictEqual(typeof out.d.runtimeTelemetry, "object");

    const vaultMaintRoute = built.routes.find(
      (r) => r.method === "POST" && r.pattern.test("/api/system/vault-maintenance"),
    );
    assert.ok(vaultMaintRoute, "system.vaultMaintenance POST /api/system/vault-maintenance must be registered");
    const maintOut = vaultMaintRoute.handler({
      res: {},
      body: { minWalBytes: 999999999 },
      send: { json: (_r, code, d) => ({ code, d }) },
    });
    assert.strictEqual(maintOut.code, 200);
    assert.strictEqual(maintOut.d.ok, true);
    assert.strictEqual(typeof maintOut.d.vaultHealth?.ok, "boolean");

    const degradedPayload = buildHealthPayload({
      apiPort: 6003,
      authRequired: true,
      verifyRuntime: () => ({
        ok: false,
        isPackaged: true,
        missing: ["node_modules/cloakbrowser/package.json"],
        root: "C:/fake/app.asar.unpacked",
        cloakbrowserUnpacked: false,
      }),
    });
    assert.strictEqual(degradedPayload.ok, true);
    assert.strictEqual(degradedPayload.authRequired, true);
    assert.strictEqual(degradedPayload.packagedRuntime.ok, false);
    assert.strictEqual(degradedPayload.packagedRuntime.cloakbrowserUnpacked, false);
  });

  await test("profiles.cdp falls back to listRunning headless debugPort on isRunning/getCdpInfo desync and shields user-headed sessions", async () => {
    const http = require("node:http");
    const { buildCdpProxyAndJobRoutes } = require("./routes/session-and-cdp-routes.cjs");
    const srv = http.createServer((req, res) => {
      if (req.url === "/json/version") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ Browser: "Chrome/146", webSocketDebuggerUrl: `ws://127.0.0.1:${srv.address().port}/devtools/browser/test` }));
        return;
      }
      res.writeHead(404).end();
    });
    await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
    const port = srv.address().port;
    try {
      const makeRoutes = (runningRows) => {
        let out = null;
        const routes = buildCdpProxyAndJobRoutes({
          sessionManager: {
            isRunning: () => false,
            isUserInteractiveSession: () => false,
            getCdpInfo: async () => ({ ok: false, reason: "not-running" }),
            listRunning: () => runningRows,
            enqueueDeferredAgentTask: () => {},
          },
          profileService: { getProfile: () => null },
          jobQueue: new JobQueue(),
          send: { json: (_res, code, body) => { out = { code, body }; } },
          runtimeHelpers: { resolveProfileId: (id) => id, performOpenUrl: async () => {}, jobRunners: {} },
        });
        return { cdp: routes.find((r) => r.id === "profiles.cdp"), getOut: () => out };
      };

      const headlessCase = makeRoutes([{ id: "prof-headless", name: "9995", debugPort: port, headless: true, shadowLane: false }]);
      await headlessCase.cdp.handler({ params: ["/api/profiles/prof-headless/cdp", "prof-headless"], query: new URLSearchParams("agent=1&headless=1"), res: {} });
      assert.strictEqual(headlessCase.getOut().code, 200);
      assert.strictEqual(headlessCase.getOut().body.ok, true);
      assert.strictEqual(headlessCase.getOut().body.port, port);

      const headedCase = makeRoutes([{ id: "prof-headed", name: "0010", debugPort: port, headless: false, shadowLane: false }]);
      await headedCase.cdp.handler({ params: ["/api/profiles/prof-headed/cdp", "prof-headed"], query: new URLSearchParams("agent=1&headless=1"), res: {} });
      assert.strictEqual(headedCase.getOut().code, 409);
      assert.strictEqual(headedCase.getOut().body.error, "user_interactive_session_active");
    } finally {
      await new Promise((resolve) => srv.close(resolve));
    }
  });

  await test("startApiServer does not hang on double readBody for POST /api/mobile-stealth/live-control", async () => {
    const net = require("node:net");
    const { once } = require("node:events");
    const { startApiServer } = require("./api-server.cjs");
    process.env.STEALTH_DISABLE_ANDROID_WATCHDOG = "1";
    process.env.STEALTH_DISABLE_PEER_PROXY = "1";
    const probe = net.createServer();
    await new Promise((resolve) => probe.listen(0, "127.0.0.1", resolve));
    const freePort = probe.address().port;
    await new Promise((resolve) => probe.close(resolve));
    const srv = startApiServer({
      port: freePort,
      sessionManager: { listRunning: () => [], getStatus: () => ({ status: "closed" }) },
      profileService: { listProfiles: () => [], getStats: () => ({}) },
    });
    if (!srv.listening) await once(srv, "listening");
    const port = srv.address().port;
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/mobile-stealth/live-control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serial: "192.168.0.120:5555", action: "unknown-ping" }),
        signal: AbortSignal.timeout(8000),
      });
      assert.strictEqual(r.status, 200);
      const body = await r.json();
      assert.strictEqual(body.ok, false);
      assert.strictEqual(body.reason, "unknown_live_control_action:unknown-ping");

      const sumRes = await fetch(`http://127.0.0.1:${port}/api/system/stability-summary`, {
        signal: AbortSignal.timeout(4000),
      });
      assert.strictEqual(sumRes.status, 200);
      const sumBody = await sumRes.json();
      assert.strictEqual(sumBody.ok, true);
      assert.strictEqual(Number.isInteger(sumBody.console?.exitListeners), true);
      assert.strictEqual(typeof sumBody.lifecycle?.unexpectedExitCount, "number");
      assert.strictEqual(typeof sumBody.worker6004?.online, "boolean");
      assert.strictEqual(typeof sumBody.keepaliveMutex?.locked, "boolean");
    } finally {
      await new Promise((resolve) => srv.close(resolve));
      try { require("./lib/android-bridge-loader.cjs").invalidateAndroidStealthBridgeWorker(); } catch {}
    }
  });

  console.log("catalog/profile stats 3-way parity & G1 auto-prune:");
  await test("pruneAndReadG1SessionsFile prunes dead-PID and expired G1 sessions from disk", () => {
    const fs = require("node:fs");
    const os = require("node:os");
    const path = require("node:path");
    const { pruneAndReadG1SessionsFile } = require("./lib/waiting-agent-profiles.cjs");

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-g1-prune-"));
    const fp = path.join(tmpDir, "g1-family-unlock-sessions.json");
    const now = Date.UTC(2026, 11, 8, 15, 0, 0);
    try {
      fs.writeFileSync(
        fp,
        JSON.stringify(
          {
            updatedAt: new Date(now).toISOString(),
            sessions: [
              {
                id: "daemon-services:g1-unlock:OD-LIVE:live@gmail.com",
                orderId: "ord-live",
                targetEmail: "live@gmail.com",
                profileCode: "0031",
                pid: 4242,
                stage: "waiting_customer_verify",
                status: "running",
                updatedAt: new Date(now - 5 * 60_000).toISOString(),
              },
              {
                id: "daemon-services:g1-unlock:OD-DEAD:dead@gmail.com",
                orderId: "ord-dead",
                targetEmail: "dead@gmail.com",
                profileCode: "0087",
                pid: 999999,
                stage: "sent_opening",
                status: "running",
                updatedAt: new Date(now - 60 * 60_000).toISOString(),
              },
              {
                id: "daemon-services:g1-unlock:OD-OLD:old@gmail.com",
                orderId: "ord-old",
                targetEmail: "old@gmail.com",
                profileCode: "0078",
                pid: 4242,
                stage: "sent_opening",
                status: "running",
                updatedAt: new Date(now - 3 * 3600_000).toISOString(),
              },
              {
                id: "daemon-services:g1-unlock:OD-DONE-OLD:done@gmail.com",
                orderId: "ord-done-old",
                targetEmail: "done@gmail.com",
                profileCode: "0032",
                pid: 999999,
                stage: "completed",
                status: "verified",
                updatedAt: new Date(now - 7 * 3600_000).toISOString(),
              },
            ],
          },
          null,
          2,
        ),
        "utf8",
      );

      const kept = pruneAndReadG1SessionsFile(fp, {
        now,
        isPidAliveFn: (pid) => Number(pid) === 4242,
      });
      assert.strictEqual(kept.length, 1);
      assert.strictEqual(kept[0].orderId, "ord-live");
      const onDisk = JSON.parse(fs.readFileSync(fp, "utf8"));
      assert.strictEqual(onDisk.sessions.length, 1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  await test("/api/profiles/stats and /api/catalog/stats keep 3-way parity with /api/sessions/running and status filters", async () => {
    const fs = require("node:fs");
    const os = require("node:os");
    const path = require("node:path");
    const { openDatabase, closeDatabase } = require("./db/init.cjs");
    const profileService = require("./db/profile-service.cjs");
    const { buildProfileRoutes } = require("./routes/profile-routes.cjs");

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-stats-parity-"));
    const prevBridgeDisable = process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE;
    process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE = "1";
    try {
      await openDatabase(tmpRoot);
      const pHeaded = profileService.createProfile({ name: "7401", note: "headed" });
      const pHeadless1 = profileService.createProfile({ name: "7402", note: "headless-1" });
      const pWaiting = profileService.createProfile({ name: "7403", note: "waiting" });
      const pHeadless2 = profileService.createProfile({ name: "9891", note: "headless-9xxx" });
      profileService.createProfile({ name: "9892", note: "closed-9xxx" });

      profileService.setProfileStatus(pHeaded.id, "running", { headless: false });
      profileService.setProfileStatus(pHeadless1.id, "running", { headless: true });
      profileService.setProfileStatus(pHeadless2.id, "running", { headless: true });

      const mockSessions = [
        { id: pHeaded.id, profileId: pHeaded.id, name: "7401", headless: false, shadowLane: false },
        { id: pHeadless1.id, profileId: pHeadless1.id, name: "7402", headless: true, shadowLane: false, callerId: "agent:run-scheduler" },
        { id: pHeadless2.id, profileId: pHeadless2.id, name: "9891", headless: true, shadowLane: false, callerId: "agent:smoke-client" },
      ];
      const mockSessionManager = {
        listRunning: () => mockSessions,
        isRunning: (id) => mockSessions.some((s) => s.id === id),
        isUserInteractiveSession: (id) => id === pHeaded.id,
        reconcileActiveStatuses: () => false,
        listDeferredAgentTasks: () => [],
      };
      const mockJobQueue = {
        list: () => [{ status: "queued", type: "open-url", payload: { profileId: pWaiting.id, workflowId: "parity-check" } }],
      };

      const routes = buildProfileRoutes({
        sessionManager: mockSessionManager,
        profileService,
        jobQueue: mockJobQueue,
        userDataRoot: tmpRoot,
        send: {
          json: (_res, code, body) => ({ code, body }),
          rawJsonBuffer: (_res, code, buf) => ({ code, body: JSON.parse(buf.toString("utf8")) }),
        },
        lockGuards: { isCodePriorityLocked: () => false, readActivePriorityLockedCodes: () => [] },
        runtimeHelpers: { patchProfileHandler: () => {} },
      });

      const matchAndInvoke = async (rawPath) => {
        const u = new URL(`http://127.0.0.1:6003${rawPath}`);
        for (const r of routes) {
          if (r.method !== "GET") continue;
          const m = u.pathname.match(r.pattern);
          if (!m) continue;
          return r.handler({ params: m, query: u.searchParams, res: {}, req: { headers: {} } });
        }
        throw new Error(`No GET route matched ${rawPath}`);
      };

      const catalogStatsRes = await matchAndInvoke("/api/catalog/stats");
      const profileStatsRes = await matchAndInvoke("/api/profiles/stats");
      assert.strictEqual(catalogStatsRes.code, 200);
      assert.strictEqual(profileStatsRes.code, 200);
      assert.strictEqual(profileStatsRes.body.ok, true);

      const stats = profileStatsRes.body.stats;
      const runningSessRes = await matchAndInvoke("/api/sessions/running?localOnly=1");
      const filterRunningRes = await matchAndInvoke("/api/profiles?status=running&limit=100");
      const filterHeadlessRes = await matchAndInvoke("/api/profiles?status=headless&limit=100");
      const filterWaitingRes = await matchAndInvoke("/api/profiles?status=waiting&limit=100");

      const sessList = runningSessRes.body.sessions || [];
      const sessionsHeadedCount = sessList.filter((s) => !s.headless && !s.shadowLane).length;
      const sessionsHeadlessCount = sessList.filter((s) => s.headless || s.shadowLane).length;

      assert.strictEqual(stats.headedRunning, 1);
      assert.strictEqual(stats.headedRunning, filterRunningRes.body.total);
      assert.strictEqual(stats.headedRunning, sessionsHeadedCount);
      assert.strictEqual(stats.headlessRunning, 2);
      assert.strictEqual(stats.headlessRunning, filterHeadlessRes.body.total);
      assert.strictEqual(stats.headlessRunning, sessionsHeadlessCount);
      assert.strictEqual(stats.headlessRunning, stats.runningHeadlessIds.length);
      assert.strictEqual(stats.headlessRunning, stats.runningHeadlessCodes.length);
      assert.strictEqual(stats.deferred, 1);
      assert.strictEqual(stats.deferred, filterWaitingRes.body.total);
      assert.strictEqual(stats.deferred, stats.waitingCodes.length);
      assert.strictEqual(stats.running, stats.headedRunning + stats.headlessRunning);
      assert.strictEqual(stats.total, stats.closed + stats.opening + stats.running + stats.failed);
      assert.deepStrictEqual(catalogStatsRes.body.stats.runningHeadlessCodes, stats.runningHeadlessCodes);
    } finally {
      closeDatabase();
      if (prevBridgeDisable === undefined) delete process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE;
      else process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE = prevBridgeDisable;
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  await test("POST /api/sessions/close-all with codes closes only matching headless sessions and protects headed & 8xxx", async () => {
    const { buildProfileRoutes } = require("./routes/profile-routes.cjs");
    const closedTargets = [];
    let runningRows = [
      { id: "id-7401", name: "7401", headless: false, shadowLane: false },
      { id: "id-7402", name: "7402", headless: true, shadowLane: false },
      { id: "id-9891", name: "9891", headless: true, shadowLane: false },
      { id: "id-8001", name: "8001", headless: true, shadowLane: false },
    ];
    const routes = buildProfileRoutes({
      sessionManager: {
        listRunning: () => runningRows,
        isRunning: (id) => runningRows.some((r) => r.id === id),
        close: async (id, opts) => {
          closedTargets.push({ id, opts });
          runningRows = runningRows.filter((r) => r.id !== id);
          return { ok: true, status: "closed", id };
        },
        closeAll: async () => {
          throw new Error("should not call unfiltered closeAll when codes are specified");
        },
        reconcileActiveStatuses: () => false,
      },
      profileService: {
        getProfile: () => null,
        listProfilesLite: () => [],
      },
      jobQueue: new JobQueue(),
      userDataRoot: "",
      send: {
        json: (_res, code, body) => ({ code, body }),
      },
      lockGuards: {
        isCodePriorityLocked: () => false,
        readActivePriorityLockedCodes: () => new Set(["7402"]),
      },
      runtimeHelpers: { patchProfileHandler: () => {} },
    });
    const closeAllRoute = routes.find((r) => r.id === "sessions.closeAll");
    assert.ok(closeAllRoute, "missing sessions.closeAll route");
    const out = await closeAllRoute.handler({
      body: { codes: ["7402", "8001", "7401"], headlessOnly: true, forcePriority: true },
      res: {},
      req: { headers: {} },
    });
    assert.strictEqual(out.code, 200);
    assert.strictEqual(out.body.ok, true);
    assert.strictEqual(out.body.count, 1);
    assert.deepStrictEqual(out.body.ids, ["id-7402"]);
    assert.strictEqual(closedTargets.length, 1);
    assert.strictEqual(closedTargets[0].id, "id-7402");
    assert.strictEqual(closedTargets[0].opts.forcePriority, true);
    assert.deepStrictEqual(
      runningRows.map((r) => r.name),
      ["7401", "9891", "8001"],
    );
  });

  await test("/api/profiles/stats includes listWaitingHeadlessLaunches and filters phantom deferred tasks", async () => {
    const fs = require("node:fs");
    const os = require("node:os");
    const path = require("node:path");
    const { openDatabase, closeDatabase } = require("./db/init.cjs");
    const profileService = require("./db/profile-service.cjs");
    const { buildProfileRoutes } = require("./routes/profile-routes.cjs");

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-wait-queue-"));
    const prevBridgeDisable = process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE;
    process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE = "1";
    try {
      await openDatabase(tmpRoot);
      const pWaitingSlot = profileService.createProfile({ name: "7411", note: "waiting-slot" });
      const pPhantomHeaded = profileService.createProfile({ name: "7412", note: "phantom-not-headed" });
      const pRealHeaded = profileService.createProfile({ name: "7413", note: "real-headed" });

      profileService.setProfileStatus(pRealHeaded.id, "running", { headless: false });

      const mockSessions = [
        { id: pRealHeaded.id, profileId: pRealHeaded.id, name: "7413", headless: false, shadowLane: false },
      ];
      const nowMs = Date.now();
      const mockSessionManager = {
        listRunning: () => mockSessions,
        isRunning: (id) => id === pRealHeaded.id,
        isUserInteractiveSession: (id) => id === pRealHeaded.id,
        reconcileActiveStatuses: () => false,
        listWaitingHeadlessLaunches: () => [
          {
            profileId: pWaitingSlot.id,
            code: "7411",
            sinceMs: nowMs - 2000,
            reason: "Launching Headless (run-muse-fleet)",
            callerId: "agent:run-muse-fleet",
          },
        ],
        listDeferredAgentTasks: () => [
          { profileId: pPhantomHeaded.id, code: "7412", reason: "stale_phantom_not_headed" },
          { profileId: pRealHeaded.id, code: "7413", reason: "user_interactive_session" },
        ],
      };

      const routes = buildProfileRoutes({
        sessionManager: mockSessionManager,
        profileService,
        jobQueue: { list: () => [] },
        userDataRoot: tmpRoot,
        send: {
          json: (_res, code, body) => ({ code, body }),
          rawJsonBuffer: (_res, code, buf) => ({ code, body: JSON.parse(buf.toString("utf8")) }),
        },
        lockGuards: { isCodePriorityLocked: () => false, readActivePriorityLockedCodes: () => [] },
        runtimeHelpers: { patchProfileHandler: () => {} },
      });

      const matchAndInvoke = async (rawPath) => {
        const u = new URL(`http://127.0.0.1:6003${rawPath}`);
        for (const r of routes) {
          if (r.method !== "GET") continue;
          const m = u.pathname.match(r.pattern);
          if (!m) continue;
          return r.handler({ params: m, query: u.searchParams, res: {}, req: { headers: {} } });
        }
        throw new Error(`No GET route matched ${rawPath}`);
      };

      const runningRes = await matchAndInvoke("/api/sessions/running?localOnly=1");
      assert.strictEqual(runningRes.code, 200);
      assert.strictEqual(runningRes.body.waitingHeadlessQueue.length, 1);
      assert.strictEqual(runningRes.body.waitingHeadlessQueue[0].code, "7411");

      const statsRes = await matchAndInvoke("/api/profiles/stats?force=1");
      const filterWaitingRes = await matchAndInvoke("/api/profiles?status=waiting&limit=100");
      assert.strictEqual(statsRes.code, 200);
      const stats = statsRes.body.stats;
      assert.strictEqual(stats.headedRunning, 1);
      assert.strictEqual(stats.headlessRunning, 0);
      assert.strictEqual(stats.deferred, 2);
      assert.strictEqual(stats.deferred, filterWaitingRes.body.total);
      assert.strictEqual(stats.waitingCodes.includes("7411"), true);
      assert.strictEqual(stats.waitingCodes.includes("7413"), true);
      assert.strictEqual(stats.waitingCodes.includes("7412"), false);
    } finally {
      closeDatabase();
      if (prevBridgeDisable === undefined) delete process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE;
      else process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE = prevBridgeDisable;
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  await test("collectWaitingAgentHeadlessState & sessions.closeAll support 10001-10020 mirror and ext-pid-*", async () => {
    const fs = require("node:fs");
    const os = require("node:os");
    const path = require("node:path");
    const { openDatabase, closeDatabase } = require("./db/init.cjs");
    const profileService = require("./db/profile-service.cjs");
    const { buildProfileRoutes } = require("./routes/profile-routes.cjs");
    const { collectWaitingAgentHeadlessState } = require("./lib/waiting-agent-profiles.cjs");

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-ext-mirror-"));
    const prevBridgeDisable = process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE;
    process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE = "1";
    try {
      await openDatabase(tmpRoot);
      const p10012 = profileService.createProfile({ name: "10012", note: "mirror-0012" });
      profileService.setProfileStatus(p10012.id, "running", { headless: true });

      const nowMs = Date.now();
      const closedList = [];
      const killedPids = [];
      const mockSessionManager = {
        listRunning: () => [
          {
            id: p10012.id,
            profileId: p10012.id,
            name: "10012",
            headless: true,
            shadowLane: false,
            pid: 44444,
            launchedAt: nowMs - 12_000,
          },
        ],
        isRunning: (id) => id === p10012.id,
        isUserInteractiveSession: () => false,
        reconcileActiveStatuses: () => false,
        close: async (id) => {
          closedList.push(id);
          return { ok: true, id, status: "closed" };
        },
        closeAll: async () => ({ ok: true }),
      };

      const waitState = collectWaitingAgentHeadlessState({
        force: true,
        skipWorkerBridge: true,
        skipDiskState: true,
        sessionManager: mockSessionManager,
        externalHeadlessRoots: [
          {
            pid: 57984,
            ppid: 18516,
            exe: "chrome-headless-shell.exe",
            launchedAt: nowMs - 25_000,
            callerLabel: "External Fleet (appeal-antigravity-tos-fleet)",
          },
        ],
      });
      assert.strictEqual(waitState.runningHeadlessCodes.includes("10012"), true);
      assert.strictEqual(waitState.runningHeadlessCodes.includes("ext-pid-57984"), true);
      assert.strictEqual(waitState.runningHeadlessIds.includes("ext-pid-57984"), false);
      assert.strictEqual(
        waitState.headlessReasons["10012"].startsWith("Personal Agent Mirror Pool (10001–10020)"),
        true,
      );
      assert.strictEqual(
        waitState.headlessReasons["ext-pid-57984"].startsWith("External Fleet (appeal-antigravity-tos-fleet)"),
        true,
      );

      const routes = buildProfileRoutes({
        sessionManager: mockSessionManager,
        profileService,
        jobQueue: { list: () => [] },
        userDataRoot: tmpRoot,
        send: {
          json: (_res, code, body) => ({ code, body }),
          rawJsonBuffer: (_res, code, buf) => ({ code, body: JSON.parse(buf.toString("utf8")) }),
        },
        lockGuards: { isCodePriorityLocked: () => false, readActivePriorityLockedCodes: () => new Set() },
        runtimeHelpers: { patchProfileHandler: () => {} },
        listExternalHeadlessRoots: () => [
          {
            pid: 57984,
            ppid: 18516,
            exe: "chrome-headless-shell.exe",
            callerLabel: "External Fleet (appeal-antigravity-tos-fleet)",
          },
        ],
        terminateProcessTree: (pids) => {
          killedPids.push(...pids);
          return pids.length;
        },
      });

      const closeAllRoute = routes.find((r) => r.id === "sessions.closeAll");
      assert.ok(closeAllRoute);
      const res = await closeAllRoute.handler({
        params: [],
        query: new URLSearchParams(),
        res: {},
        req: { headers: { "x-stealth-agent-smoke": "1" } },
        body: { headlessOnly: true, codes: ["0012", "ext-pid-57984"] },
      });
      assert.strictEqual(res.code, 200);
      assert.strictEqual(closedList.includes(p10012.id), true);
      assert.strictEqual(killedPids.includes(57984), true);
      assert.strictEqual(res.body.ids.includes(p10012.id), true);
      assert.strictEqual(res.body.ids.includes("ext-pid-57984"), true);

      // Verify closed profiles drop stale piggyback waiting logs & stale DB 'running' run entries
      const pClosed = profileService.createProfile({ name: "0002", note: "closed-stale" });
      profileService.setProfileStatus(pClosed.id, "running", { headless: true });
      profileService.insertRun({
        id: "run-stale-0002",
        profileId: pClosed.id,
        workflow: "headless-launch",
        targetUrl: "https://www.google.com/",
        status: "running",
        startedAt: new Date(nowMs - 600_000).toISOString(),
        finishedAt: new Date(nowMs - 599_000).toISOString(),
        durationMs: 1000,
        logsJson: "[]",
      });
      global.__stealthPiggybackActivityLogs = {
        "0002": {
          code: "0002",
          text: "⏳ Deferred: Ready for Headless retry after window close",
          stage: "waiting",
          source: "state-piggyback",
          updatedAt: new Date(nowMs - 30_000).toISOString(),
          history: [{ text: "⏳ Deferred: Ready for Headless retry after window close", at: new Date(nowMs - 30_000).toISOString() }],
        },
      };
      const refreshedState = collectWaitingAgentHeadlessState({
        force: true,
        skipWorkerBridge: true,
        skipDiskState: true,
        sessionManager: { listRunning: () => [], isRunning: () => false, isUserInteractiveSession: () => false },
      });
      assert.strictEqual(Boolean(refreshedState.activityLogs["0002"]), false);
      const runsAfter = profileService.listRuns(10);
      const staleRun = runsAfter.find((r) => r.id === "run-stale-0002");
      assert.strictEqual(staleRun?.status, "success");
      assert.strictEqual(staleRun?.liveProfileStatus, "closed");
    } finally {
      closeDatabase();
      if (prevBridgeDisable === undefined) delete process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE;
      else process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE = prevBridgeDisable;
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  await test("waiting-batch route, boost queue-head promotion, headedReasons, and run-account-automation route", async () => {
    const fs = require("node:fs");
    const os = require("node:os");
    const path = require("node:path");
    const { openDatabase, closeDatabase } = require("./db/init.cjs");
    const profileService = require("./db/profile-service.cjs");
    const { buildProfileRoutes } = require("./routes/profile-routes.cjs");
    const {
      upsertAgentWaitingBatch,
      boostWaitingAgentProfile,
      collectWaitingAgentHeadlessState,
    } = require("./lib/waiting-agent-profiles.cjs");

    const p0002DataDir = "E:\\Dev\\Tool\\P0002-Social-Hub\\data";
    const waitingFile = path.join(p0002DataDir, "agent-waiting-profiles.json");
    const boostFile = path.join(p0002DataDir, "priority-boost-profiles.json");
    const prevWaitingRaw = fs.existsSync(waitingFile) ? fs.readFileSync(waitingFile, "utf8") : null;
    const prevBoostRaw = fs.existsSync(boostFile) ? fs.readFileSync(boostFile, "utf8") : null;
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-batch-route-"));
    const prevBridgeDisable = process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE;
    process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE = "1";

    try {
      await openDatabase(tmpRoot);
      const p0135 = profileService.createProfile({ name: "0135", note: "headed-user" });
      profileService.createProfile({ name: "7501", note: "q1" });
      profileService.createProfile({ name: "7502", note: "q2" });
      profileService.setProfileStatus(p0135.id, "running", { headless: false });

      const routes = buildProfileRoutes({
        jobQueue: { list: () => [] },
        profileService,
        userDataRoot: tmpRoot,
        send: {
          json: (_res, code, body) => ({ code, body }),
          rawJsonBuffer: (_res, code, buf) => ({ code, body: JSON.parse(buf.toString("utf8")) }),
        },
        lockGuards: { isCodePriorityLocked: () => false, readActivePriorityLockedCodes: () => new Set() },
        runtimeHelpers: { patchProfileHandler: () => {} },
        sessionManager: {
          listRunning: () => [
            {
              id: p0135.id,
              profileId: p0135.id,
              name: "0135",
              headless: false,
              shadowLane: false,
              pid: 51234,
              debugPort: 59135,
              launchedAt: Date.now() - 45_000,
            },
          ],
          isRunning: (id) => id === p0135.id,
          isUserInteractiveSession: (id) => id === p0135.id,
          reconcileActiveStatuses: () => false,
          close: async () => ({ ok: true }),
          closeAll: async () => ({ ok: true }),
        },
      });

      const waitingBatchRoute = routes.find((r) => r.id === "profiles.waiting-batch");
      const automationRoute = routes.find((r) => r.id === "profiles.run-account-automation");
      const biometricGetRoute = routes.find((r) => r.id === "profiles.biometric-vault.get");
      const biometricSyncRoute = routes.find((r) => r.id === "profiles.biometric-vault.sync");
      const fbResetRoute = routes.find((r) => r.id === "profiles.reset-fb-password-via-mail");
      const checkpointShotRoute = routes.find((r) => r.id === "profiles.checkpoint-screenshot");
      assert.ok(waitingBatchRoute);
      assert.ok(automationRoute);
      assert.ok(biometricGetRoute);
      assert.ok(biometricSyncRoute);
      assert.ok(fbResetRoute);
      assert.ok(checkpointShotRoute);

      assert.strictEqual(biometricGetRoute.pattern.test("/api/stealth/biometric-vault"), true);
      assert.strictEqual(biometricSyncRoute.pattern.test("/api/stealth/biometric-vault/sync"), true);
      assert.strictEqual(fbResetRoute.pattern.test("/api/stealth/reset-fb-password-via-mail"), true);
      assert.strictEqual(checkpointShotRoute.pattern.test("/api/checkpoints/checkpoint-0049-282.png"), true);
      const badShotRes = await checkpointShotRoute.handler({
        params: ["/api/checkpoints/bad.txt", "bad.txt"],
        query: new URLSearchParams(),
        res: {},
        req: { headers: {} },
        body: null,
      });
      assert.strictEqual(badShotRes.code, 400);
      const missingShotRes = await checkpointShotRoute.handler({
        params: ["/api/checkpoints/checkpoint-nonexistent-999999.png", "checkpoint-nonexistent-999999.png"],
        query: new URLSearchParams(),
        res: {},
        req: { headers: {} },
        body: null,
      });
      assert.strictEqual(missingShotRes.code, 404);

      const batchHttpRes = await waitingBatchRoute.handler({
        params: [],
        query: new URLSearchParams(),
        res: {},
        req: { headers: {} },
        body: {
          batchKey: "test-api-routes-waiting",
          codes: ["7501", "7502"],
          label: "⏳ Queue (test-api-routes-waiting)",
          ttlMs: 300_000,
        },
      });
      assert.strictEqual(batchHttpRes.code, 200);
      assert.strictEqual(batchHttpRes.body.ok, true);
      assert.deepStrictEqual(batchHttpRes.body.codes, ["7501", "7502"]);
      assert.strictEqual(typeof upsertAgentWaitingBatch, "function");

      const boostOut = boostWaitingAgentProfile("7502");
      assert.strictEqual(boostOut.ok, true);
      const afterBoostJson = JSON.parse(fs.readFileSync(waitingFile, "utf8"));
      assert.strictEqual(afterBoostJson.batches["test-api-routes-waiting"].codes[0], "7502");

      const stats = profileService.getCatalogStats({
        force: true,
        waitingState: collectWaitingAgentHeadlessState({
          force: true,
          skipWorkerBridge: true,
          sessionManager: {
            listRunning: () => [
              {
                id: p0135.id,
                profileId: p0135.id,
                name: "0135",
                headless: false,
                shadowLane: false,
                pid: 51234,
                debugPort: 59135,
                launchedAt: Date.now() - 45_000,
              },
            ],
            isRunning: (id) => id === p0135.id,
            isUserInteractiveSession: (id) => id === p0135.id,
            reconcileActiveStatuses: () => false,
          },
        }),
      });
      assert.strictEqual(stats.headedRunning, 1);
      assert.strictEqual(stats.headedRunningCodes.includes("0135"), true);
      assert.ok(String(stats.headedReasons["0135"] || "").includes("Port 59135"));
      assert.strictEqual(stats.waitingCodes.includes("7502"), true);
    } finally {
      closeDatabase();
      if (prevWaitingRaw === null) {
        if (fs.existsSync(waitingFile)) fs.unlinkSync(waitingFile);
      } else {
        fs.writeFileSync(waitingFile, prevWaitingRaw, "utf8");
      }
      if (prevBoostRaw === null) {
        if (fs.existsSync(boostFile)) fs.unlinkSync(boostFile);
      } else {
        fs.writeFileSync(boostFile, prevBoostRaw, "utf8");
      }
      if (prevBridgeDisable === undefined) delete process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE;
      else process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE = prevBridgeDisable;
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  await test("normalizeRouteDescriptor converts string path/pattern to RegExp and drops invalid descriptors", () => {
    const converted = normalizeRouteDescriptor({ method: "POST", path: "/api/foo/bar", handler: () => {} });
    assert.strictEqual(typeof converted?.pattern?.test, "function");
    assert.strictEqual(converted.pattern.test("/api/foo/bar"), true);
    assert.strictEqual(converted.pattern.test("/api/foo/bar/baz"), false);
    const fromStrPattern = normalizeRouteDescriptor({ method: "GET", pattern: "/api/ping", handler: () => {} });
    assert.strictEqual(fromStrPattern.pattern.test("/api/ping"), true);
    assert.strictEqual(normalizeRouteDescriptor({ method: "POST", id: "broken" }), null);
    assert.strictEqual(normalizeRouteDescriptor(null), null);
    const built = buildRoutes({ sessionManager: {}, profileService: {}, jobQueue: {}, userDataRoot: () => "" });
    assert.ok((built.routes || []).every((r) => typeof r?.pattern?.test === "function"));
  });

  if (failures) {
    console.error(`\nâœ— api-routes: ${failures} test tháº¥t báº¡i`);
    process.exit(1);
  }
  console.log("\nâœ“ api-routes: all passed");
  process.exit(0);
})();

