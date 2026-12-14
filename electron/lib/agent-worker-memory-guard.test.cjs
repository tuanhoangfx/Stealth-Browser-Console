"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  isCustomer8xxxProfileCode,
  isProtectedUserOrHeadedSession,
  runWorkerGuardSweep,
  getWorkerGuardState,
} = require("./agent-worker-memory-guard.cjs");

test("isCustomer8xxxProfileCode protects 8000-8999 only", () => {
  assert.equal(isCustomer8xxxProfileCode("8000"), true);
  assert.equal(isCustomer8xxxProfileCode("8999"), true);
  assert.equal(isCustomer8xxxProfileCode("0016"), false);
  assert.equal(isCustomer8xxxProfileCode("9001"), false);
});

test("runWorkerGuardSweep evicts idle headless reserved 0016 but protects headed 0018 and customer 8000", async () => {
  const now = Date.now();
  const oldTs = now - 600_000;
  const closedIds = [];
  const sessions = [
    {
      id: "id-0016",
      profileId: "id-0016",
      name: "0016",
      headless: true,
      shadowLane: false,
      callerId: "agent:run-scheduler",
      launchedAt: oldTs,
      lastActivityAt: oldTs,
      startedAt: new Date(oldTs).toISOString(),
      ramMb: 120,
    },
    {
      id: "id-0018",
      profileId: "id-0018",
      name: "0018",
      headless: true,
      shadowLane: false,
      callerId: "agent:run-scheduler",
      launchedAt: oldTs,
      lastActivityAt: oldTs,
      startedAt: new Date(oldTs).toISOString(),
      ramMb: 120,
    },
    {
      id: "id-8000",
      profileId: "id-8000",
      name: "8000",
      headless: true,
      shadowLane: false,
      callerId: "agent:inline",
      launchedAt: oldTs,
      lastActivityAt: oldTs,
      startedAt: new Date(oldTs).toISOString(),
      ramMb: 120,
    },
  ];

  const fakeSessionManager = {
    listRunning: () => sessions.filter((s) => !closedIds.includes(s.id)),
    isUserInteractiveSession: (id) => id === "id-0018",
    close: async (id) => {
      closedIds.push(id);
    },
    closeProfile: async (id) => {
      closedIds.push(id);
    },
  };

  assert.equal(
    isProtectedUserOrHeadedSession(fakeSessionManager, sessions[0], "id-0016", "0016"),
    false,
  );
  assert.equal(
    isProtectedUserOrHeadedSession(fakeSessionManager, sessions[1], "id-0018", "0018"),
    true,
  );
  assert.equal(
    isProtectedUserOrHeadedSession(fakeSessionManager, sessions[2], "id-8000", "8000"),
    true,
  );

  const stateBefore = getWorkerGuardState(fakeSessionManager);
  assert.equal(stateBefore.activeHeadlessSessions.some((s) => s.id === "id-0016"), true);

  const prevSkip = process.env.STEALTH_PAUSE_BULK_WORKERS;
  process.env.STEALTH_PAUSE_BULK_WORKERS = "1";
  try {
    const res = await runWorkerGuardSweep({
      sessionManager: fakeSessionManager,
      maxIdleMs: 180_000,
      maxRamMb: 32768,
      useWorkerThread: false,
      runUntrackedReap: false,
      skipDiskState: true,
    });
    assert.equal(res.ok, true);
    assert.deepEqual(closedIds, ["id-0016"]);
    assert.equal(res.evictedNow.some((e) => e.profileId === "id-0016" && e.reason === "idle_timeout"), true);
  } finally {
    if (prevSkip === undefined) delete process.env.STEALTH_PAUSE_BULK_WORKERS;
    else process.env.STEALTH_PAUSE_BULK_WORKERS = prevSkip;
  }
});

test("runWorkerGuardSweep never closes 8997 even when inlineCallerPid is dead", async () => {
  const oldTs = Date.now() - 600_000;
  const closedIds = [];
  const sessions = [
    {
      id: "id-8997",
      profileId: "id-8997",
      name: "8997",
      headless: true,
      shadowLane: false,
      callerId: "agent:inline-99999999",
      launchedAt: oldTs,
      lastActivityAt: oldTs,
      startedAt: new Date(oldTs).toISOString(),
      ramMb: 120,
    },
  ];
  const fakeSessionManager = {
    listRunning: () => sessions.filter((s) => !closedIds.includes(s.id)),
    isUserInteractiveSession: () => false,
    close: async (id) => {
      closedIds.push(id);
    },
  };
  const prevSkip = process.env.STEALTH_PAUSE_BULK_WORKERS;
  process.env.STEALTH_PAUSE_BULK_WORKERS = "1";
  try {
    const res = await runWorkerGuardSweep({
      sessionManager: fakeSessionManager,
      maxIdleMs: 180_000,
      maxRamMb: 32768,
      useWorkerThread: false,
      runUntrackedReap: false,
      skipDiskState: true,
    });
    assert.equal(res.ok, true);
    assert.deepEqual(closedIds, []);
  } finally {
    if (prevSkip === undefined) delete process.env.STEALTH_PAUSE_BULK_WORKERS;
    else process.env.STEALTH_PAUSE_BULK_WORKERS = prevSkip;
  }
});

test("runWorkerGuardSweep enforces background Tier 2 cap=4 & earlier idle eviction while protecting Tier 0 critical", async () => {
  const now = Date.now();
  const bgIdleTs = now - 110_000; // >90s Tier 2 idle TTL, <180s Tier 0/1 TTL
  const closedIds = [];
  const sessions = [
    // 1. Tier 0 critical idle 110s -> MUST survive (<180s)
    {
      id: "id-crit-1",
      profileId: "id-crit-1",
      name: "1001",
      headless: true,
      shadowLane: false,
      callerId: "agent:g1-family-unlock-service",
      launchedAt: bgIdleTs,
      lastActivityAt: bgIdleTs,
      startedAt: new Date(bgIdleTs).toISOString(),
      ramMb: 120,
    },
    // 2. Tier 2 background idle 110s -> MUST evict (>90s)
    {
      id: "id-bg-idle",
      profileId: "id-bg-idle",
      name: "1002",
      headless: true,
      shadowLane: false,
      callerId: "agent:run-facebook-fleet-autologin",
      launchedAt: bgIdleTs,
      lastActivityAt: bgIdleTs,
      startedAt: new Date(bgIdleTs).toISOString(),
      ramMb: 120,
    },
    // 3..7. Five active Tier 2 background sessions from same caller (<90s idle) -> oldest 1 evicted to enforce cap=4
    ...Array.from({ length: 5 }, (_, idx) => {
      const ts = now - (50_000 - idx * 5_000);
      return {
        id: `id-bg-cap-${idx}`,
        profileId: `id-bg-cap-${idx}`,
        name: String(1010 + idx),
        headless: true,
        shadowLane: false,
        callerId: "agent:run-muse-fleet-onboard-referral",
        launchedAt: ts,
        lastActivityAt: ts,
        startedAt: new Date(ts).toISOString(),
        ramMb: 120,
      };
    }),
  ];

  const fakeSessionManager = {
    listRunning: () => sessions.filter((s) => !closedIds.includes(s.id)),
    isUserInteractiveSession: () => false,
    getLaunchSchedulerStats: () => ({ queued: 0, totalAdmitted: 7 }),
    close: async (id) => {
      closedIds.push(id);
    },
    closeProfile: async (id) => {
      closedIds.push(id);
    },
  };

  const prevSkip = process.env.STEALTH_PAUSE_BULK_WORKERS;
  process.env.STEALTH_PAUSE_BULK_WORKERS = "1";
  try {
    const res = await runWorkerGuardSweep({
      sessionManager: fakeSessionManager,
      maxIdleMs: 180_000,
      maxRamMb: 32768,
      useWorkerThread: false,
      runUntrackedReap: false,
      skipDiskState: true,
    });
    assert.equal(res.ok, true);
    assert.equal(closedIds.includes("id-crit-1"), false, "Tier 0 critical session at 110s must not be idle-evicted");
    assert.equal(closedIds.includes("id-bg-idle"), true, "Tier 2 background session >90s idle must be evicted");
    assert.equal(closedIds.includes("id-bg-cap-0"), true, "oldest Tier 2 background session above cap=4 must be evicted");
    assert.equal(closedIds.includes("id-bg-cap-4"), false, "newest Tier 2 sessions within cap=4 must stay running");
    assert.deepEqual(res.launchScheduler, { queued: 0, totalAdmitted: 7 });
  } finally {
    if (prevSkip === undefined) delete process.env.STEALTH_PAUSE_BULK_WORKERS;
    else process.env.STEALTH_PAUSE_BULK_WORKERS = prevSkip;
  }
});

test("runWorkerGuardSweep honors active cross-process locks via isolated crossProcessLockDirs", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "stealth-guard-lock-test-"));
  const now = Date.now();
  const bgIdleTs = now - 110_000;
  const closedIds = [];
  fs.writeFileSync(
    path.join(tmpDir, "active-agent-locks.json"),
    JSON.stringify({
      locks: {
        "1002": { expiresAt: now + 60_000, pid: process.pid },
      },
    }),
    "utf8",
  );
  const sessions = [
    {
      id: "id-bg-locked",
      profileId: "id-bg-locked",
      name: "1002",
      headless: true,
      shadowLane: false,
      callerId: "agent:run-facebook-fleet-autologin",
      launchedAt: bgIdleTs,
      lastActivityAt: bgIdleTs,
      startedAt: new Date(bgIdleTs).toISOString(),
      ramMb: 120,
    },
    {
      id: "id-bg-unlocked",
      profileId: "id-bg-unlocked",
      name: "1003",
      headless: true,
      shadowLane: false,
      callerId: "agent:run-facebook-fleet-autologin",
      launchedAt: bgIdleTs,
      lastActivityAt: bgIdleTs,
      startedAt: new Date(bgIdleTs).toISOString(),
      ramMb: 120,
    },
  ];
  const fakeSessionManager = {
    listRunning: () => sessions.filter((s) => !closedIds.includes(s.id)),
    isUserInteractiveSession: () => false,
    close: async (id) => {
      closedIds.push(id);
    },
  };
  const prevSkip = process.env.STEALTH_PAUSE_BULK_WORKERS;
  process.env.STEALTH_PAUSE_BULK_WORKERS = "1";
  try {
    const res = await runWorkerGuardSweep({
      sessionManager: fakeSessionManager,
      maxIdleMs: 180_000,
      maxRamMb: 32768,
      useWorkerThread: false,
      runUntrackedReap: false,
      skipDiskState: true,
      crossProcessLockDirs: [tmpDir],
    });
    assert.equal(res.ok, true);
    assert.deepEqual(closedIds, ["id-bg-unlocked"]);
  } finally {
    if (prevSkip === undefined) delete process.env.STEALTH_PAUSE_BULK_WORKERS;
    else process.env.STEALTH_PAUSE_BULK_WORKERS = prevSkip;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
