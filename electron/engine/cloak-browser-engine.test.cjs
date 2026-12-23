const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  FROZEN_CLOAKBROWSER_WRAPPER_VERSION,
  FROZEN_CLOAKBROWSER_CHROMIUM_VERSION,
  enforceFrozenCloakbrowserEnv,
  extractMirrorZipArchive,
  ensureWindowsWidevineCdm,
  resolveHeadlessCuiExecutablePath,
  applyWin32HeadlessSpawnGuard,
  buildLaunchOptions,
  buildCloakLaunchOptionsSafe,
  getCloakGeoipTelemetry,
  resetCloakGeoipTelemetry,
  _proxyGeoipCache,
  buildIgnoreDefaultArgs,
  buildProfileMarkerArgs,
  buildStealthChromeArgs,
  chromeExtensionArgs,
  openPureHeadedProfile,
  applyHumanizeToContext,
  installPlaywrightConnectionGuard,
  isBenignPlaywrightCloseRaceError,
} = require("./cloak-browser-engine.cjs");
const { unpackedExtensionId } = require("../lib/profile-chrome-preferences.cjs");

describe("chromeExtensionArgs", () => {
  it("uses extension ids for disable-extensions-except and paths for load-extension", () => {
    const dir = path.join("C:", "cache", "e0001");
    const [exceptFlag, loadFlag] = chromeExtensionArgs([dir]);
    const id = unpackedExtensionId(dir);
    assert.equal(exceptFlag, `--disable-extensions-except=${id}`);
    assert.equal(loadFlag, `--load-extension=${path.resolve(dir).replace(/\\/g, "/")}`);
  });
});

describe("native extension launch mode", () => {
  it("defaults to native (no managed flags required)", () => {
    const prev = process.env.STEALTH_EXTENSION_MODE;
    delete process.env.STEALTH_EXTENSION_MODE;
    delete require.cache[require.resolve("../lib/extension-launch-mode.cjs")];
    const { nativeExtensionsEnabled } = require("../lib/extension-launch-mode.cjs");
    assert.equal(nativeExtensionsEnabled(), true);
    if (prev === undefined) delete process.env.STEALTH_EXTENSION_MODE;
    else process.env.STEALTH_EXTENSION_MODE = prev;
  });
});

describe("profile launch markers", () => {
  it("adds profile id and user data tag near the front of chrome args", () => {
    const profile = { id: "abc-123", fingerprintSeed: 424242 };
    const markers = buildProfileMarkerArgs(profile, "C:\\Users\\me\\AppData\\Roaming\\stealth-browser-console-dev");
    assert.deepEqual(markers, [
      "--stealth-profile-id=abc-123",
      "--stealth-user-data-tag=stealth-browser-console-dev",
    ]);

    const args = buildStealthChromeArgs(profile, "C:\\Users\\me\\AppData\\Roaming\\stealth-browser-console-dev");
    assert.equal(args[0], "--fingerprint=424242");
    assert.equal(args[1], "--stealth-profile-id=abc-123");
    assert.equal(args[2], "--stealth-user-data-tag=stealth-browser-console-dev");

    const prevTag = process.env.STEALTH_USER_DATA_TAG;
    try {
      process.env.STEALTH_USER_DATA_TAG = "stealth-agent-worker-6004";
      const workerMarkers = buildProfileMarkerArgs(profile, "C:\\Users\\me\\AppData\\Roaming\\stealth-browser-console-dev");
      assert.deepEqual(workerMarkers, [
        "--stealth-profile-id=abc-123",
        "--stealth-user-data-tag=stealth-agent-worker-6004",
      ]);
    } finally {
      if (prevTag === undefined) delete process.env.STEALTH_USER_DATA_TAG;
      else process.env.STEALTH_USER_DATA_TAG = prevTag;
    }
  });

  it("never passes --disable-gpu or --disable-gpu-compositing in headless or headed mode and keeps coherent headless viewport", () => {
    const prevSmoke = process.env.STEALTH_AGENT_SMOKE;
    delete process.env.STEALTH_AGENT_SMOKE;
    try {
      const headlessProfile = { id: "hl-1", fingerprintSeed: 123456, headless: true, windowMode: "host-maximized" };
      const headlessArgs = buildStealthChromeArgs(headlessProfile, "D:\\StealthBrowser");
      assert.equal(headlessArgs.includes("--disable-gpu"), false, "must not cripple WebGL with --disable-gpu");
      assert.equal(headlessArgs.includes("--disable-gpu-compositing"), false, "must not pass --disable-gpu-compositing");
      if (process.platform === "win32" || process.platform === "darwin") {
        assert.equal(headlessArgs.includes("--ignore-gpu-blocklist"), true, "must keep --ignore-gpu-blocklist for WebGL/WebGPU spoofing");
      }

      const headlessOpts = buildLaunchOptions(headlessProfile, "D:\\StealthBrowser\\profiles\\hl-1", "D:\\StealthBrowser");
      assert.equal(headlessOpts.viewport, undefined, "headless host-maximized must omit viewport so CloakBrowser DEFAULT_VIEWPORT (1920x947) applies");
      assert.equal(headlessArgs.includes("--disk-cache-size=33554432"), true);
      assert.equal(headlessArgs.includes("--media-cache-size=16777216"), true);

      const headedProfile = { id: "hd-1", fingerprintSeed: 123456, headless: false, windowMode: "host-maximized" };
      const headedArgs = buildStealthChromeArgs(headedProfile, "D:\\StealthBrowser");
      const disabledFlag = headedArgs.find((a) => String(a).startsWith("--disable-features=")) || "";
      for (const keepEnabled of [
        "ThirdPartyStoragePartitioning",
        "HttpsUpgrades",
        "PaintHolding",
        "RenderDocument",
        "OptimizationHints",
      ]) {
        assert.equal(disabledFlag.includes(keepEnabled), false, `must not disable ${keepEnabled}`);
      }
      assert.equal(disabledFlag.includes("ExtensionDisableUnsupportedDeveloper"), true);

      const ignoreArgs = buildIgnoreDefaultArgs();
      for (const stripped of [
        "--disable-component-update",
        "--disable-background-networking",
        "--disable-client-side-phishing-detection",
        "--disable-popup-blocking",
        "--disable-back-forward-cache",
        "--disable-field-trial-config",
      ]) {
        assert.equal(ignoreArgs.includes(stripped), true, `buildIgnoreDefaultArgs must strip ${stripped}`);
      }
      assert.equal(
        ignoreArgs.some((a) => String(a).startsWith("--disable-features=") && a.includes("ThirdPartyStoragePartitioning")),
        true,
        "buildIgnoreDefaultArgs must strip Playwright's raw --disable-features arg containing ThirdPartyStoragePartitioning",
      );

      const headedOpts = buildLaunchOptions(headedProfile, "D:\\StealthBrowser\\profiles\\hd-1", "D:\\StealthBrowser");
      assert.equal(headedOpts.viewport, null, "headed host-maximized must use viewport:null for native OS window sizing");
    } finally {
      if (prevSmoke === undefined) delete process.env.STEALTH_AGENT_SMOKE;
      else process.env.STEALTH_AGENT_SMOKE = prevSmoke;
    }
  });

  it("freezes CloakBrowser at 0.6.5 (chromium-146.0.7680.177.5) and disables background auto-update checks", () => {
    enforceFrozenCloakbrowserEnv();
    assert.equal(FROZEN_CLOAKBROWSER_WRAPPER_VERSION, "0.6.5");
    assert.equal(FROZEN_CLOAKBROWSER_CHROMIUM_VERSION, "146.0.7680.177.5");
    assert.equal(process.env.CLOAKBROWSER_AUTO_UPDATE, "false");
    assert.equal(process.env.CLOAKBROWSER_VERSION, "146.0.7680.177.5");
  });

  it("extractMirrorZipArchive unpacks nested archive cleanly via System32 tar.exe", () => {
    if (process.platform !== "win32") return;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cloak-mirror-tar-"));
    try {
      const src = path.join(tmp, "src");
      const dst = path.join(tmp, "dst");
      const zipPath = path.join(tmp, "mirror.zip");
      fs.mkdirSync(path.join(src, "locales"), { recursive: true });
      fs.writeFileSync(path.join(src, "chrome.exe"), "MZ-mock-chrome", "utf8");
      fs.writeFileSync(path.join(src, "locales", "en-US.pak"), "pak-data", "utf8");

      const sysTar = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "tar.exe");
      execFileSync(sysTar, ["-a", "-c", "-f", zipPath, "-C", src, "chrome.exe", "locales"], { windowsHide: true });

      const ok = extractMirrorZipArchive(zipPath, dst);
      assert.equal(ok, true);
      assert.equal(fs.readFileSync(path.join(dst, "chrome.exe"), "utf8"), "MZ-mock-chrome");
      assert.equal(fs.readFileSync(path.join(dst, "locales", "en-US.pak"), "utf8"), "pak-data");
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("resolveHeadlessCuiExecutablePath ensures chrome-headless.exe uses IMAGE_SUBSYSTEM_WINDOWS_CUI (3) to prevent IDC_APPSTARTING cursor spin", () => {
    if (process.platform !== "win32") return;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cloak-pe-cui-"));
    try {
      const guiExe = path.join(tmp, "chrome.exe");
      const headlessExe = path.join(tmp, "chrome-headless.exe");
      const buf = Buffer.alloc(512, 0);
      buf.writeUInt16LE(0x5a4d, 0); // "MZ"
      const peOffset = 0x80;
      buf.writeUInt32LE(peOffset, 0x3c);
      buf.writeUInt32LE(0x00004550, peOffset); // "PE\0\0"
      const subOffset = peOffset + 4 + 20 + 68;
      buf.writeUInt16LE(2, subOffset); // 2 = IMAGE_SUBSYSTEM_WINDOWS_GUI
      fs.writeFileSync(guiExe, buf);

      // Seed a GUI (2) chrome-headless.exe and verify it gets repaired to CUI (3)
      const staleBuf = Buffer.from(buf);
      staleBuf.writeUInt16LE(2, subOffset);
      fs.writeFileSync(headlessExe, staleBuf);

      const resolved = resolveHeadlessCuiExecutablePath(guiExe);
      assert.equal(resolved, headlessExe);
      const patched = fs.readFileSync(headlessExe);
      assert.equal(patched.readUInt16LE(subOffset), 3, "must repair GUI (2) to CUI (3) to prevent IDC_APPSTARTING cursor spin");
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("ensureWindowsWidevineCdm copies WidevineCdm cleanly into target binary directory", () => {
    if (process.platform !== "win32") return;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cloak-widevine-"));
    try {
      const src = path.join(tmp, "src-wv");
      const bin = path.join(tmp, "bin");
      fs.mkdirSync(path.join(src, "_platform_specific", "win_x64"), { recursive: true });
      fs.mkdirSync(bin, { recursive: true });
      fs.writeFileSync(path.join(src, "manifest.json"), '{"version":"4.10.2891.0"}', "utf8");
      fs.writeFileSync(path.join(src, "_platform_specific", "win_x64", "widevinecdm.dll"), "mock-cdm", "utf8");

      const ok = ensureWindowsWidevineCdm(bin, { force: true, sourceDir: src });
      assert.equal(ok, true);
      assert.equal(
        fs.readFileSync(path.join(bin, "WidevineCdm", "_platform_specific", "win_x64", "widevinecdm.dll"), "utf8"),
        "mock-cdm",
      );
      assert.equal(typeof openPureHeadedProfile, "function");
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("installPlaywrightConnectionGuard absorbs post-close disposable/context wire race errors cleanly", () => {
    class MockConnection {
      constructor(closedError = null) {
        this._closedError = closedError;
      }
      dispatch(message) {
        if (message.kind === "unmapped") {
          throw new Error("Object with guid disposable@999 was not bound in the connection");
        }
        if (message.kind === "missing-parent") {
          throw new Error("Cannot find parent object browser-context@12 to create disposable@13");
        }
        if (message.kind === "real-bug") {
          throw new Error("Unexpected protocol schema mismatch");
        }
        return "dispatched";
      }
    }

    const conn = new MockConnection(null);
    assert.equal(installPlaywrightConnectionGuard({ _connection: conn }), true);
    assert.equal(conn.dispatch({ kind: "ok" }), "dispatched");
    assert.equal(conn.dispatch({ kind: "unmapped" }), undefined);
    assert.equal(conn.dispatch({ kind: "missing-parent" }), undefined);
    assert.throws(() => conn.dispatch({ kind: "real-bug" }), /Unexpected protocol schema mismatch/);

    const closedConn = new MockConnection(new Error("TargetClosedError"));
    assert.equal(closedConn.dispatch({ kind: "real-bug" }), undefined);
    assert.equal(isBenignPlaywrightCloseRaceError(new Error("No dialog is showing")), true);
    assert.equal(isBenignPlaywrightCloseRaceError(new Error("ECONNRESET")), false);
  });

  it("applyHumanizeToContext returns false without throwing when context closes or has humanize disabled", async () => {
    assert.equal(await applyHumanizeToContext(null, { humanize: true }), false);
    const { EventEmitter } = require("node:events");
    const mockCtx = new EventEmitter();
    mockCtx.emit("close");
    assert.equal(await applyHumanizeToContext(mockCtx, { humanize: false }), false);
  });

  it("buildCloakLaunchOptionsSafe bounds hanging GeoIP lookups, negative-caches failed proxies, and skips when timezone+locale already resolved", async () => {
    const prevTimeout = process.env.STEALTH_GEOIP_TIMEOUT_MS;
    const prevForce = process.env.STEALTH_FORCE_GEOIP_LOOKUP;
    const proxy = "http://dead-proxy.invalid:8080";
    _proxyGeoipCache.delete(proxy);
    resetCloakGeoipTelemetry();
    process.env.STEALTH_GEOIP_TIMEOUT_MS = "500";
    delete process.env.STEALTH_FORCE_GEOIP_LOOKUP;
    try {
      const seenGeoipFlags = [];
      const mockCb = async (p) => {
        seenGeoipFlags.push(Boolean(p.geoip));
        if (p.geoip) {
          await new Promise((r) => setTimeout(r, 2500));
        }
        return { args: [] };
      };

      const t0 = Date.now();
      await buildCloakLaunchOptionsSafe(mockCb, { proxy, geoip: true, args: [] });
      const firstElapsedMs = Date.now() - t0;
      assert.ok(firstElapsedMs < 1500, `Expected GeoIP timeout fallback <1500ms, got ${firstElapsedMs}ms`);
      assert.deepEqual(seenGeoipFlags, [true, false]);
      assert.equal(_proxyGeoipCache.get(proxy)?.failed, true);

      // Second launch with the same proxy hits the negative cache immediately without geoip:true
      const t1 = Date.now();
      await buildCloakLaunchOptionsSafe(mockCb, { proxy, geoip: true, args: [] });
      const secondElapsedMs = Date.now() - t1;
      assert.ok(secondElapsedMs < 100, `Expected negative-cache hit <100ms, got ${secondElapsedMs}ms`);
      assert.deepEqual(seenGeoipFlags, [true, false, false]);

      // Explicit timezone + locale skips external GeoIP lookup completely
      const freshProxy = "http://explicit-tz.invalid:8080";
      _proxyGeoipCache.delete(freshProxy);
      await buildCloakLaunchOptionsSafe(mockCb, {
        proxy: freshProxy,
        geoip: true,
        timezone: "Asia/Ho_Chi_Minh",
        locale: "vi-VN",
        args: [],
      });
      assert.deepEqual(seenGeoipFlags, [true, false, false, false]);

      // Client slow-proxy skipGeoip flag bypasses external GeoIP lookup and increments clientSlowProxySkips
      await buildCloakLaunchOptionsSafe(mockCb, {
        proxy: freshProxy,
        geoip: true,
        skipGeoip: true,
        args: [],
      });
      assert.deepEqual(seenGeoipFlags, [true, false, false, false, false]);

      const stats = getCloakGeoipTelemetry();
      assert.equal(stats.lookups, 1);
      assert.equal(stats.timeouts, 1);
      assert.equal(stats.negativeCacheHits, 1);
      assert.equal(stats.explicitTzSkips, 1);
      assert.equal(stats.clientSlowProxySkips, 1);
      assert.equal(stats.lastSlowProxy, proxy);
    } finally {
      _proxyGeoipCache.delete(proxy);
      if (prevTimeout === undefined) delete process.env.STEALTH_GEOIP_TIMEOUT_MS;
      else process.env.STEALTH_GEOIP_TIMEOUT_MS = prevTimeout;
      if (prevForce === undefined) delete process.env.STEALTH_FORCE_GEOIP_LOOKUP;
      else process.env.STEALTH_FORCE_GEOIP_LOOKUP = prevForce;
    }
  });

  it("forces windowsHide=true and detached=false on win32 headless Chromium spawns so utility children never pop up conhost.exe", () => {
    if (process.platform !== "win32") return;
    const headlessOpts = applyWin32HeadlessSpawnGuard({
      file: "C:\\Users\\CzP\\.cloakbrowser\\chromium-146.0.7680.177.5\\chrome-headless.exe",
      args: ["chrome-headless.exe", "--headless"],
      detached: true,
      windowsHide: false,
      stdio: "ignore",
    });
    assert.equal(headlessOpts.windowsHide, true);
    assert.equal(headlessOpts.detached, false, "chrome-headless.exe must force detached=false (CREATE_NO_WINDOW)");

    const wireproxyOpts = applyWin32HeadlessSpawnGuard({
      file: "E:\\Dev\\Tool\\scripts\\bin\\wireproxy.exe",
      args: ["wireproxy.exe", "-c", "a.conf"],
      stdio: "ignore",
    });
    assert.equal(wireproxyOpts.windowsHide, true);
    assert.equal(wireproxyOpts.detached, true, "wireproxy.exe leaf binary may keep detached=true");
  });

  it("falls back to geoip=false on non-geoip TypeError during geoip launch resolution", async () => {
    resetCloakGeoipTelemetry();
    const seen = [];
    const res = await buildCloakLaunchOptionsSafe(
      async (params) => {
        seen.push(Boolean(params.geoip));
        if (params.geoip) {
          throw new TypeError("Cannot read properties of undefined (reading 'test')");
        }
        return { args: ["--ok"] };
      },
      { proxy: "http://127.0.0.1:19999", geoip: true, args: [] },
    );
    assert.deepEqual(seen, [true, false]);
    assert.deepEqual(res.args, ["--ok"]);
    assert.equal(getCloakGeoipTelemetry().errors, 1);
  });
});
