"use strict";
/** Smoke test thuáº§n Node cho auth gate, job queue vÃ  route registry (khÃ´ng cáº§n Electron). */
const assert = require("node:assert");

const { checkAuth } = require("./lib/api-auth.cjs");
const { JobQueue } = require("./lib/job-queue.cjs");
const { buildRoutes } = require("./api-routes.cjs");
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

  if (failures) {
    console.error(`\nâœ— api-routes: ${failures} test tháº¥t báº¡i`);
    process.exit(1);
  }
  console.log("\nâœ“ api-routes: all passed");
  process.exit(0);
})();

