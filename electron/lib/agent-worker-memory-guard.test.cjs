"use strict";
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
    });
    assert.equal(res.ok, true);
    assert.deepEqual(closedIds, []);
  } finally {
    if (prevSkip === undefined) delete process.env.STEALTH_PAUSE_BULK_WORKERS;
    else process.env.STEALTH_PAUSE_BULK_WORKERS = prevSkip;
  }
});
