const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { EventEmitter } = require("node:events");

function clearCaches() {
  const targets = [
    "./session-manager.cjs",
    "./cloak-browser-engine.cjs",
    "../db/profile-service.cjs",
    "../lib/net-port.cjs",
    "../lib/profile-browser-orphan.cjs",
    "../lib/profile-user-data-repair.cjs",
    "../lib/profile-window-title.cjs",
    "../lib/profile-taskbar-native.cjs",
    "../lib/agent-smoke-mode.cjs",
    "../lib/omnibox-search-guard.cjs",
  ];
  for (const rel of targets) {
    try {
      delete require.cache[require.resolve(rel)];
    } catch {
      /* ignore */
    }
  }
}

function loadWithMocks(rootDir) {
  clearCaches();
  const state = {
    sidecars: new Map(),
    alivePids: new Set(),
    nativeHeadedPids: new Map(),
    removedSidecars: [],
    statusChanges: [],
    reapCalls: [],
    killOrphanCalls: [],
    cdpVersions: new Map(),
    cdpConnectCalls: 0,
  };

  const installMock = (rel, exportsObj) => {
    const abs = require.resolve(rel);
    require.cache[abs] = { id: abs, filename: abs, loaded: true, exports: exportsObj };
  };

  installMock("./cloak-browser-engine.cjs", {
    profileDataDir: (root, id) => path.join(root, "profiles", String(id)),
    openPureHeadedProfile: async (profile, root, opts = {}) => {
      const dir = path.join(root, "profiles", String(profile.id));
      fs.mkdirSync(dir, { recursive: true });
      const pid = 55001;
      state.alivePids.add(pid);
      state.sidecars.set(dir, { pid, debugPort: Number(opts.debugPort) || 0, headless: false });
      return { pid, userDataDir: dir, debugPort: Number(opts.debugPort) || 0, pureHeaded: true };
    },
    openProfile: async (profile, root, opts = {}) => {
      if (typeof state.openProfileImpl === "function") {
        return state.openProfileImpl(profile, root, opts);
      }
      throw new Error("not expected");
    },
    applyHumanizeToContext: async () => true,
    closeContext: async () => {},
  });

  installMock("../db/profile-service.cjs", {
    touchLastOpened: () => {},
    setProfileStatus: (id, status, meta) => {
      state.statusChanges.push({ id, status, meta });
      return { id, status, ...(meta || {}) };
    },
    getProfile: (id) => ({ id, name: String(id) }),
    resolveProfileLaunchUrl: (url) => url || "https://example.com/",
    listActiveProfileIds: () => [],
  });

  installMock("../lib/net-port.cjs", {
    getFreePort: async () => 62001,
    fetchCdpVersion: async (port) => state.cdpVersions.get(Number(port)) || null,
    waitForCdp: async () => true,
  });

  installMock("../lib/profile-browser-orphan.cjs", {
    PROFILE_LOCK_FILES: ["SingletonLock", "lockfile"],
    focusProfileBrowserWindow: async () => ({ ok: true }),
    hasProfileBrowserProcess: async (dir) => Boolean(state.sidecars.get(dir)),
    killOrphanProfileBrowser: async (dir) => {
      state.killOrphanCalls.push(dir);
      state.sidecars.delete(dir);
    },
    listProfileBrowserPids: async () => [],
    readDevToolsActivePort: () => 0,
    resolveBrowserPidByDebugPort: async () => 0,
    findLiveHeadedBrowserPidNative: (dir) => state.nativeHeadedPids.get(dir) || 0,
    reapUntrackedHeadlessBrowsersNative: (opts) => {
      state.reapCalls.push(opts);
      return { scanned: 0, killed: 0, rootTrees: 0 };
    },
  });

  installMock("../lib/profile-user-data-repair.cjs", {
    repairProfileUserDataDir: async () => ({ repaired: false }),
    purgeProfileUserDataDir: async () => ({ purged: true }),
    removeStaleProfileLocks: () => {},
    writeSidecarPid: (dir, payload) => {
      state.sidecars.set(dir, payload);
    },
    readSidecarPid: (dir) => state.sidecars.get(dir) || null,
    removeSidecarPid: (dir) => {
      state.removedSidecars.push(dir);
      state.sidecars.delete(dir);
    },
    waitForProfileUnlock: async () => true,
  });

  installMock("../lib/profile-window-title.cjs", {
    applyProfileWindowTitle: async () => {},
    formatProfileWindowLabel: (p) => String(p?.name || p?.id || "0000"),
    scheduleProfileTaskbarBadgeApply: () => {},
    scheduleMissingBadgeSweep: () => {},
  });

  installMock("../lib/profile-taskbar-native.cjs", {
    ensureBadgeIcoFast: async () => {},
    startBrowserPidSidecarPoll: () => ({ cancel: () => {} }),
  });

  installMock("../lib/agent-smoke-mode.cjs", {
    isAgentSmokeLaunch: () => false,
  });

  installMock("../lib/omnibox-search-guard.cjs", {
    bindOmniboxSearchGuard: () => {},
  });

  const { SessionManager, isSidecarPidDefinitelyDead, isTransientProcessLaunchError } = require("./session-manager.cjs");
  return { SessionManager, isSidecarPidDefinitelyDead, isTransientProcessLaunchError, state, clearCaches };
}

describe("SessionManager dead stealth-pid.json auto-pruning", () => {
  it("isSidecarPidDefinitelyDead distinguishes live, dead-with-native-child, and dead-orphan PIDs", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sidecar-dead-"));
    try {
      const { isSidecarPidDefinitelyDead } = loadWithMocks(tmp);
      const dir = path.join(tmp, "profiles", "p1");
      assert.equal(isSidecarPidDefinitelyDead(dir), false);

      assert.equal(
        isSidecarPidDefinitelyDead(dir, {
          readSidecarPidFn: () => ({ pid: 1234, headless: false }),
          isPidAliveFn: () => true,
          findLiveHeadedFn: () => 0,
        }),
        false,
      );

      assert.equal(
        isSidecarPidDefinitelyDead(dir, {
          readSidecarPidFn: () => ({ pid: 1234, headless: false }),
          isPidAliveFn: () => false,
          findLiveHeadedFn: () => 5678,
        }),
        false,
      );

      assert.equal(
        isSidecarPidDefinitelyDead(dir, {
          readSidecarPidFn: () => ({ pid: 1234, headless: false }),
          isPidAliveFn: () => false,
          findLiveHeadedFn: () => 0,
        }),
        true,
      );
    } finally {
      clearCaches();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("SessionManager prunes dead-PID headed session cleanly across listRunning and isRunning once past launch grace", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-prune-sm-"));
    const realDateNow = Date.now;
    let clockOffset = 0;
    Date.now = () => realDateNow() + clockOffset;
    const prevSmoke = process.env.STEALTH_AGENT_SMOKE;
    process.env.STEALTH_AGENT_SMOKE = "0";
    let sm = null;
    try {
      const { SessionManager, state } = loadWithMocks(tmp);
      sm = new SessionManager();
      sm.setUserDataRoot(tmp);

      // Launch headed pure/fast-spawn session whose PID in stealth-pid.json is nonexistent on OS
      const deadPid = 99999999;
      state.alivePids.add(deadPid);
      const res = await sm.launch({
        id: "0928-dead",
        name: "0928",
        proxy: "",
        humanize: false,
        headless: false,
      });
      assert.equal(res.ok, true);
      const dir = res.userDataDir;
      state.sidecars.set(dir, { pid: deadPid, debugPort: 53470, headless: false });

      // Inside launch grace: keep alive
      assert.equal(sm.listRunning().length, 1);
      assert.equal(sm.isRunning("0928-dead"), true);

      // Advance clock 60s past LAUNCH_GRACE_MS (45s) with dead PID (`ESRCH`)
      clockOffset = 60_000;
      const afterPrune = sm.listRunning();
      assert.equal(afterPrune.length, 0);
      assert.equal(sm.isRunning("0928-dead"), false);
      assert.equal(sm.isUserInteractiveSession("0928-dead"), false);
      assert.equal(state.removedSidecars.includes(dir), true);
      assert.ok(
        state.statusChanges.some((c) => c.id === "0928-dead" && c.status === "closed"),
        "expected closed status transition emitted",
      );
    } finally {
      Date.now = realDateNow;
      if (sm) await sm.closeAll().catch(() => {});
      if (prevSmoke === undefined) delete process.env.STEALTH_AGENT_SMOKE;
      else process.env.STEALTH_AGENT_SMOKE = prevSmoke;
      clearCaches();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("superseded legacy SessionManager skips untracked headless reap while active manager aggregates tracked targets", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sweep-agg-"));
    const prevIso = process.env.STEALTH_DEV_ISOLATED;
    process.env.STEALTH_DEV_ISOLATED = "0";
    delete globalThis.__STEALTH_SESSION_MANAGERS__;
    let legacySm = null;
    let unifiedSm = null;
    try {
      const { SessionManager, state } = loadWithMocks(tmp);
      legacySm = new SessionManager();
      legacySm.setUserDataRoot(tmp);
      legacySm._untrackedSweepSuperseded = true;

      unifiedSm = new SessionManager();
      unifiedSm.setUserDataRoot(tmp);
      const launchRes = await unifiedSm.launch({
        id: "0134-headless",
        name: "0134",
        proxy: "",
        humanize: false,
        headless: false,
      });
      assert.equal(launchRes.ok, true);

      // Legacy manager must NOT invoke reapUntrackedHeadlessBrowsersNative once superseded
      legacySm.reconcileActiveStatuses({ force: true });
      assert.equal(state.reapCalls.length, 0);

      // Active manager sweeps while aggregating tracked targets across all registered managers
      unifiedSm.reconcileActiveStatuses({ force: true });
      await new Promise((r) => setImmediate(r));
      assert.equal(state.reapCalls.length, 1);
      assert.ok(state.reapCalls[0].trackedIds.includes("0134-headless"));
      assert.ok(state.reapCalls[0].trackedDirs.includes(launchRes.userDataDir));
    } finally {
      if (legacySm) await legacySm.closeAll().catch(() => {});
      if (unifiedSm) await unifiedSm.closeAll().catch(() => {});
      delete globalThis.__STEALTH_SESSION_MANAGERS__;
      if (prevIso === undefined) delete process.env.STEALTH_DEV_ISOLATED;
      else process.env.STEALTH_DEV_ISOLATED = prevIso;
      clearCaches();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("close() preserves dead-inline/agent requests on 8997 Taskbar-adopted sessions unless explicitUserClose", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-taskbar-guard-"));
    let sm = null;
    try {
      const { SessionManager, state } = loadWithMocks(tmp);
      const dir = path.join(tmp, "profiles", "8997-taskbar");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "SingletonLock"), "lock");
      state.sidecars.set(dir, {
        pid: 55999,
        debugPort: 0,
        headless: false,
        launchedAt: Date.now(),
      });
      state.nativeHeadedPids.set(dir, 55999);
      sm = new SessionManager();
      sm.setUserDataRoot(tmp);
      assert.equal(sm.isUserInteractiveSession("8997-taskbar"), true);

      // Agent close attempt must skip
      const agentRes = await sm.close("8997-taskbar", { agentOnly: true, force: true });
      assert.equal(agentRes.skipped, "user_interactive_session");
      assert.equal(sm.isRunning("8997-taskbar"), true);
    } finally {
      if (sm) await sm.closeAll({ includeTaskbar: true }).catch(() => {});
      clearCaches();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("headed Run promotes/kills a headless sidecar orphan instead of attaching Playwright CDP as headed (#0139 RCA)", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-headless-to-headed-"));
    const prevSmoke = process.env.STEALTH_AGENT_SMOKE;
    process.env.STEALTH_AGENT_SMOKE = "0";
    let sm = null;
    try {
      const { SessionManager, state } = loadWithMocks(tmp);
      const dir = path.join(tmp, "profiles", "0139-orphan");
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, "SingletonLock"), "lock");
      state.sidecars.set(dir, {
        pid: 33780,
        debugPort: 52864,
        headless: true,
        launchedAt: Date.now(),
      });
      state.cdpVersions.set(52864, { Browser: "HeadlessChrome/146.0.7680.177" });

      sm = new SessionManager();
      sm.setUserDataRoot(tmp);
      const res = await sm.launch({
        id: "0139-orphan",
        name: "0139",
        proxy: "",
        humanize: false,
        headless: false,
      });
      assert.equal(res.ok, true);
      assert.equal(
        Boolean(res.pureHeaded || res.fastSpawnCdp),
        true,
        "Must spawn a fresh headed browser instead of attaching headless CDP",
      );
      assert.notEqual(res.debugPort, 52864, "Must not attach to the headless debugPort");
      assert.equal(res.headless, false);
      assert.equal(state.killOrphanCalls.includes(dir), true, "Must terminate headless orphan before headed launch");
    } finally {
      if (sm) await sm.closeAll().catch(() => {});
      if (prevSmoke === undefined) delete process.env.STEALTH_AGENT_SMOKE;
      else process.env.STEALTH_AGENT_SMOKE = prevSmoke;
      clearCaches();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("retries exitCode=21 / transient close in #launchOnce and exposes in-flight dir+port to getTrackedHeadlessSweepTargets", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-exit21-retry-"));
    const prevSmoke = process.env.STEALTH_AGENT_SMOKE;
    process.env.STEALTH_AGENT_SMOKE = "1";
    let sm = null;
    try {
      const { SessionManager, isTransientProcessLaunchError, state } = loadWithMocks(tmp);
      assert.equal(isTransientProcessLaunchError(new Error("process did exit: exitCode=21")), true);
      assert.equal(isTransientProcessLaunchError(new Error("Target page, context or browser has been closed")), true);
      assert.equal(isTransientProcessLaunchError(new Error("invalid proxy URL")), false);

      sm = new SessionManager();
      sm.setUserDataRoot(tmp);
      let openCalls = 0;
      let sweepDuringLaunch = null;
      state.openProfileImpl = async (profile, root, opts) => {
        openCalls += 1;
        sweepDuringLaunch = sm.getTrackedHeadlessSweepTargets();
        if (openCalls === 1) {
          throw new Error("browserType.launchPersistentContext: Failed to launch the browser process.\n[pid=9999] <process did exit: exitCode=21, signal=null>");
        }
        const dir = path.join(root, "profiles", String(profile.id));
        fs.mkdirSync(dir, { recursive: true });
        const { EventEmitter } = require("node:events");
        const fakePage = new EventEmitter();
        fakePage.url = () => "about:blank";
        fakePage.isClosed = () => false;
        const fakeCtx = new EventEmitter();
        fakeCtx.pages = () => [fakePage];
        fakeCtx.browser = () => ({ isConnected: () => true });
        fakeCtx.close = async () => {};
        return {
          context: fakeCtx,
          userDataDir: dir,
          debugPort: opts.debugPort || 62001,
          pid: 77777,
          headless: true,
        };
      };

      const res = await sm.launch({
        id: "retry-0219",
        name: "0219",
        proxy: "",
        humanize: false,
        headless: true,
      });
      assert.equal(openCalls, 2);
      assert.equal(res.ok, true);
      assert.ok(sweepDuringLaunch.trackedIds.includes("retry-0219"));
      assert.ok(sweepDuringLaunch.trackedPorts.includes(62001));
      assert.ok(sweepDuringLaunch.trackedDirs.some((d) => d.includes("retry-0219")));
    } finally {
      if (sm) await sm.closeAll().catch(() => {});
      if (prevSmoke === undefined) delete process.env.STEALTH_AGENT_SMOKE;
      else process.env.STEALTH_AGENT_SMOKE = prevSmoke;
      clearCaches();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
