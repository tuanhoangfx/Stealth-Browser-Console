"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  PRIORITY_TIERS,
  classifyHeadlessLaunchPriority,
  resolvePerCallerCapForTier,
  resolveIdleTtlForTier,
  HeadlessLaunchScheduler,
} = require("./headless-launch-scheduler.cjs");

test("classifyHeadlessLaunchPriority assigns critical/normal/background tiers accurately", () => {
  assert.equal(
    classifyHeadlessLaunchPriority({ callerId: "agent:g1-family-unlock-service" }).tier,
    PRIORITY_TIERS.CRITICAL,
  );
  assert.equal(
    classifyHeadlessLaunchPriority({ callerId: "agent:p0006-flow-0032" }).tier,
    PRIORITY_TIERS.CRITICAL,
  );
  assert.equal(
    classifyHeadlessLaunchPriority({ callerId: "agent:inline-1234" }).tier,
    PRIORITY_TIERS.CRITICAL,
  );
  assert.equal(
    classifyHeadlessLaunchPriority({ profile: { name: "9005" }, callerId: "agent:unknown" }).tier,
    PRIORITY_TIERS.CRITICAL,
  );
  assert.equal(
    classifyHeadlessLaunchPriority({ callerId: "agent:run-facebook-fleet-autologin" }).tier,
    PRIORITY_TIERS.BACKGROUND,
  );
  assert.equal(
    classifyHeadlessLaunchPriority({ callerId: "agent:run-muse-fleet-onboard-referral" }).tier,
    PRIORITY_TIERS.BACKGROUND,
  );
  assert.equal(
    classifyHeadlessLaunchPriority({ callerId: "agent:run-scheduler" }).tier,
    PRIORITY_TIERS.NORMAL,
  );
  assert.equal(
    classifyHeadlessLaunchPriority({ callerId: "agent:run-facebook-fleet-autologin", supportChatProtected: true }).tier,
    PRIORITY_TIERS.CRITICAL,
  );
});

test("HeadlessLaunchScheduler admits Tier 0 critical launches ahead of queued Tier 2 background sweeps", async () => {
  const scheduler = new HeadlessLaunchScheduler({ minGapMs: 25, agingMs: 60_000 });
  const admittedOrder = [];

  // Occupy the immediate slot first
  const first = await scheduler.acquire({ callerId: "agent:run-scheduler" });
  admittedOrder.push(`first:${first.tierName}`);

  const bg1 = scheduler.acquire({ callerId: "agent:run-facebook-fleet-autologin" }).then((r) => {
    admittedOrder.push(`bg1:${r.tierName}`);
  });
  const bg2 = scheduler.acquire({ callerId: "agent:run-muse-fleet-onboard-referral" }).then((r) => {
    admittedOrder.push(`bg2:${r.tierName}`);
  });
  const norm = scheduler.acquire({ callerId: "agent:run-scheduler" }).then((r) => {
    admittedOrder.push(`norm:${r.tierName}`);
  });
  const crit = scheduler.acquire({ callerId: "agent:g1-family-unlock-service" }).then((r) => {
    admittedOrder.push(`crit:${r.tierName}`);
  });

  await Promise.all([bg1, bg2, norm, crit]);
  assert.deepEqual(admittedOrder, [
    "first:normal",
    "crit:critical",
    "norm:normal",
    "bg1:background",
    "bg2:background",
  ]);
  const stats = scheduler.getStats();
  assert.equal(stats.totalAdmitted, 5);
  assert.equal(stats.admittedByTier.critical, 1);
  assert.equal(stats.admittedByTier.normal, 2);
  assert.equal(stats.admittedByTier.background, 2);
});

test("HeadlessLaunchScheduler promotes starved background waiters via aging", async () => {
  let fakeOffsetMs = 0;
  const scheduler = new HeadlessLaunchScheduler({
    minGapMs: 15,
    agingMs: 50,
    nowFn: () => Date.now() + fakeOffsetMs,
  });

  await scheduler.acquire({ callerId: "agent:inline" });
  const bgPromise = scheduler.acquire({ callerId: "agent:run-facebook-fleet-autologin" });
  // Jump virtual clock past 2x agingMs (agingMs clamped >= 1000ms) so background (2) ages -> critical (0)
  fakeOffsetMs += 2500;
  const critPromise = scheduler.acquire({ callerId: "agent:g1-family-unlock-service" });

  const order = [];
  await Promise.all([
    bgPromise.then((r) => order.push({ tag: "bg", promoted: r.promoted, eff: r.effectiveTier })),
    critPromise.then((r) => order.push({ tag: "crit", promoted: r.promoted, eff: r.effectiveTier })),
  ]);
  assert.equal(order[0].tag, "bg");
  assert.equal(order[0].promoted, true);
  assert.equal(order[0].eff, PRIORITY_TIERS.CRITICAL);
  assert.equal(scheduler.getStats().totalPromoted, 1);
});

test("resolvePerCallerCapForTier and resolveIdleTtlForTier protect Tier 0 burst while bounding Tier 2 background", () => {
  assert.equal(resolvePerCallerCapForTier(PRIORITY_TIERS.CRITICAL), 8);
  assert.equal(resolvePerCallerCapForTier(PRIORITY_TIERS.NORMAL), 8);
  assert.equal(resolvePerCallerCapForTier(PRIORITY_TIERS.BACKGROUND), 4);
  assert.equal(resolveIdleTtlForTier(PRIORITY_TIERS.CRITICAL, 180_000), 180_000);
  assert.equal(resolveIdleTtlForTier(PRIORITY_TIERS.BACKGROUND, 180_000), 90_000);
});
