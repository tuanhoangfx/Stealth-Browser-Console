"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

test("ensureAgentWorkerDaemonRunning prefers non-blocking startHiddenDetachedProcessAsync when available", async () => {
  const prevSplit = process.env.STEALTH_ENABLE_SPLIT_WORKER_6004;
  const prevLockEnv = process.env.P0003_INSTALL_LOCK_FILE;
  process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 = "1";
  process.env.P0003_INSTALL_LOCK_FILE = path.join(__dirname, "__nonexistent_install_lock__.json");

  const winShellPath = path.resolve(__dirname, "..", "..", "..", "scripts", "lib", "win-shell-env.cjs");
  const proxyPath = require.resolve("./agent-worker-proxy.cjs");
  const origWinShell = require(winShellPath);

  let asyncCalled = 0;
  let syncCalled = 0;
  const mockWinShell = {
    ...origWinShell,
    startHiddenDetachedProcessAsync: async () => {
      asyncCalled += 1;
      return 43210;
    },
    startHiddenDetachedProcess: () => {
      syncCalled += 1;
      return 43210;
    },
  };

  delete require.cache[proxyPath];
  require.cache[winShellPath] = {
    id: winShellPath,
    filename: winShellPath,
    loaded: true,
    exports: mockWinShell,
  };

  try {
    const { ensureAgentWorkerDaemonRunning } = require(proxyPath);
    const ok = await ensureAgentWorkerDaemonRunning(59999, { maxWaitAttempts: 1 });
    assert.equal(ok, false);
    assert.equal(asyncCalled, 1);
    assert.equal(syncCalled, 0);

    // Verify concurrent ensureAgentWorkerDaemonRunning calls coalesce onto singleflight
    const [okA, okB, okC] = await Promise.all([
      ensureAgentWorkerDaemonRunning(59999, { maxWaitAttempts: 0 }),
      ensureAgentWorkerDaemonRunning(59999, { maxWaitAttempts: 0 }),
      ensureAgentWorkerDaemonRunning(59999, { maxWaitAttempts: 0 }),
    ]);
    assert.equal(okA, false);
    assert.equal(okB, false);
    assert.equal(okC, false);
    assert.equal(asyncCalled, 1);
  } finally {
    delete require.cache[proxyPath];
    delete require.cache[winShellPath];
    if (prevSplit === undefined) delete process.env.STEALTH_ENABLE_SPLIT_WORKER_6004;
    else process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 = prevSplit;
    if (prevLockEnv === undefined) delete process.env.P0003_INSTALL_LOCK_FILE;
    else process.env.P0003_INSTALL_LOCK_FILE = prevLockEnv;
  }
});

test("ensureAgentWorkerDaemonRunning skips spawning worker when install-P0003 lock is active", async () => {
  const fs = require("node:fs");
  const os = require("node:os");
  const prevSplit = process.env.STEALTH_ENABLE_SPLIT_WORKER_6004;
  const prevLock = process.env.P0003_INSTALL_LOCK_FILE;
  const tmpLock = path.join(os.tmpdir(), `p0003-lock-test-${process.pid}.json`);
  try {
    fs.writeFileSync(
      tmpLock,
      JSON.stringify({ code: "P0003", pid: process.pid, createdAt: new Date().toISOString() }),
      "utf8",
    );
    process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 = "1";
    process.env.P0003_INSTALL_LOCK_FILE = tmpLock;
    const { isP0003InstallLocked, ensureAgentWorkerDaemonRunning } = require("./agent-worker-proxy.cjs");
    assert.equal(isP0003InstallLocked(), true);
    assert.equal(await ensureAgentWorkerDaemonRunning(59998, { maxWaitAttempts: 0 }), false);
  } finally {
    try { fs.unlinkSync(tmpLock); } catch {}
    if (prevSplit === undefined) delete process.env.STEALTH_ENABLE_SPLIT_WORKER_6004;
    else process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 = prevSplit;
    if (prevLock === undefined) delete process.env.P0003_INSTALL_LOCK_FILE;
    else process.env.P0003_INSTALL_LOCK_FILE = prevLock;
  }
});

test("shouldOffloadAgentRequestToWorker keeps read-only GET /api/profiles on :6003 and offloads launch/cdp", () => {
  const prevSplit = process.env.STEALTH_ENABLE_SPLIT_WORKER_6004;
  const prevWorker = process.env.STEALTH_AGENT_WORKER;
  process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 = "1";
  delete process.env.STEALTH_AGENT_WORKER;
  try {
    const { shouldOffloadAgentRequestToWorker } = require("./agent-worker-proxy.cjs");
    assert.equal(
      shouldOffloadAgentRequestToWorker({
        apiPort: 6003,
        agentSmoke: true,
        method: "GET",
        urlPath: "/api/profiles",
        params: [],
        body: null,
        sessionManager: null,
      }),
      false,
    );
    assert.equal(
      shouldOffloadAgentRequestToWorker({
        apiPort: 6003,
        agentSmoke: true,
        method: "GET",
        urlPath: "/api/profiles/abc/cdp",
        params: ["/api/profiles/abc/cdp", "abc", "cdp"],
        body: null,
        sessionManager: null,
      }),
      true,
    );
    assert.equal(
      shouldOffloadAgentRequestToWorker({
        apiPort: 6003,
        agentSmoke: true,
        method: "POST",
        urlPath: "/api/profiles/open",
        params: [],
        body: { id: "abc" },
        sessionManager: null,
      }),
      true,
    );
    assert.equal(
      shouldOffloadAgentRequestToWorker({
        apiPort: 6003,
        agentSmoke: false,
        method: "POST",
        urlPath: "/api/profiles/abc/launch",
        params: ["/api/profiles/abc/launch", "abc", "launch"],
        body: { headless: true },
        sessionManager: null,
      }),
      true,
    );
    assert.equal(
      shouldOffloadAgentRequestToWorker({
        apiPort: 6003,
        agentSmoke: false,
        method: "POST",
        urlPath: "/api/profiles/abc/launch",
        params: ["/api/profiles/abc/launch", "abc", "launch"],
        body: { headless: false },
        sessionManager: null,
      }),
      false,
    );
  } finally {
    if (prevSplit === undefined) delete process.env.STEALTH_ENABLE_SPLIT_WORKER_6004;
    else process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 = prevSplit;
    if (prevWorker === undefined) delete process.env.STEALTH_AGENT_WORKER;
    else process.env.STEALTH_AGENT_WORKER = prevWorker;
  }
});

test("ensureAgentWorkerDaemonRunning skips duplicate spawn when worker pid file points to live process", async () => {
  const fs = require("node:fs");
  const os = require("node:os");
  const prevSplit = process.env.STEALTH_ENABLE_SPLIT_WORKER_6004;
  const prevLock = process.env.P0003_INSTALL_LOCK_FILE;
  const testPort = 59997;
  const pidFile = path.join(os.tmpdir(), `stealth-agent-worker-${testPort}.pid`);
  process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 = "1";
  process.env.P0003_INSTALL_LOCK_FILE = path.join(__dirname, "__nonexistent_install_lock__.json");

  const winShellPath = path.resolve(__dirname, "..", "..", "..", "scripts", "lib", "win-shell-env.cjs");
  const proxyPath = require.resolve("./agent-worker-proxy.cjs");
  const origWinShell = require(winShellPath);
  let spawnCalls = 0;
  require.cache[winShellPath] = {
    id: winShellPath,
    filename: winShellPath,
    loaded: true,
    exports: {
      ...origWinShell,
      startHiddenDetachedProcessAsync: async () => {
        spawnCalls += 1;
        return 43210;
      },
      startHiddenDetachedProcess: () => {
        spawnCalls += 1;
        return 43210;
      },
    },
  };
  delete require.cache[proxyPath];

  try {
    fs.writeFileSync(pidFile, String(process.pid), "utf8");
    const { ensureAgentWorkerDaemonRunning } = require(proxyPath);
    const ok = await ensureAgentWorkerDaemonRunning(testPort, { maxWaitAttempts: 1 });
    assert.equal(ok, false);
    assert.equal(spawnCalls, 0);
  } finally {
    try { fs.unlinkSync(pidFile); } catch {}
    delete require.cache[proxyPath];
    delete require.cache[winShellPath];
    if (prevSplit === undefined) delete process.env.STEALTH_ENABLE_SPLIT_WORKER_6004;
    else process.env.STEALTH_ENABLE_SPLIT_WORKER_6004 = prevSplit;
    if (prevLock === undefined) delete process.env.P0003_INSTALL_LOCK_FILE;
    else process.env.P0003_INSTALL_LOCK_FILE = prevLock;
  }
});

test("tryKillConfirmedWedgedWorkerPid falls back to taskkill /F /PID when process.kill throws EPERM and unlinks pidFile", () => {
  if (process.platform !== "win32") return;
  const fs = require("node:fs");
  const os = require("node:os");
  const prevLock = process.env.P0003_INSTALL_LOCK_FILE;
  const testPort = 59996;
  const pidFile = path.join(os.tmpdir(), `stealth-agent-worker-${testPort}.pid`);
  process.env.P0003_INSTALL_LOCK_FILE = path.join(__dirname, "__nonexistent_install_lock__.json");
  try {
    fs.writeFileSync(pidFile, "99999123", "utf8");
    const { tryKillConfirmedWedgedWorkerPid } = require("./agent-worker-proxy.cjs");

    // Non-worker command line must be rejected safely
    assert.equal(
      tryKillConfirmedWedgedWorkerPid(testPort, {
        pidOverride: 99999123,
        readCmdLineFn: () => "notepad.exe",
      }),
      false,
    );

    let alive = true;
    const calls = [];
    const ok = tryKillConfirmedWedgedWorkerPid(testPort, {
      pidOverride: 99999123,
      readCmdLineFn: () => '"Stealth Browser Console.exe" E:\\Dev\\Tool\\P0003-Stealth-Browser-Console\\scripts\\stealth-agent-worker-daemon.cjs',
      isAliveFn: () => alive,
      killFn: () => {
        const err = new Error("operation not permitted");
        err.code = "EPERM";
        throw err;
      },
      spawnSyncFn: (cmd, args) => {
        calls.push([cmd, ...args]);
        alive = false;
        return { status: 0, stdout: "", stderr: "" };
      },
    });
    assert.equal(ok, true);
    assert.deepEqual(calls, [["taskkill", "/F", "/PID", "99999123"]]);
    assert.equal(fs.existsSync(pidFile), false);
  } finally {
    try { fs.unlinkSync(pidFile); } catch {}
    if (prevLock === undefined) delete process.env.P0003_INSTALL_LOCK_FILE;
    else process.env.P0003_INSTALL_LOCK_FILE = prevLock;
  }
});
