"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  readActiveWorkerLocksSnapshot,
  drainReadyDeferredQueue,
} = require("./deferred-queue-drainer.cjs");

test("readActiveWorkerLocksSnapshot counts active locks, ignores dead/expired, and extracts script basenames", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "drainer-locks-"));
  try {
    const now = Date.now();
    fs.writeFileSync(
      path.join(tmp, "appeal-antigravity-tos-fleet.lock.json"),
      JSON.stringify({
        workerName: "appeal-antigravity-tos-fleet",
        pid: process.pid,
        countsTowardGlobalCap: true,
        expiresAt: now + 60_000,
        argv: ["E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\appeal-antigravity-tos-fleet.mjs", "--drain-deferred"],
      }),
    );
    fs.writeFileSync(
      path.join(tmp, "expired-worker.lock.json"),
      JSON.stringify({
        workerName: "expired-worker",
        pid: process.pid,
        countsTowardGlobalCap: true,
        expiresAt: now - 5_000,
        argv: ["E:\\Dev\\Tool\\scripts\\expired.mjs"],
      }),
    );
    fs.writeFileSync(
      path.join(tmp, "dead-worker.lock.json"),
      JSON.stringify({
        workerName: "dead-worker",
        pid: 99999999,
        countsTowardGlobalCap: true,
        expiresAt: now + 60_000,
        argv: ["E:\\Dev\\Tool\\scripts\\dead.mjs"],
      }),
    );

    const snap = readActiveWorkerLocksSnapshot(now, tmp);
    assert.equal(snap.globalCapActiveCount, 1);
    assert.equal(snap.activeWorkerNames.has("appeal-antigravity-tos-fleet"), true);
    assert.equal(snap.activeScriptBasenames.has("appeal-antigravity-tos-fleet.mjs"), true);
    assert.equal(snap.activeWorkerNames.has("expired-worker"), false);
    assert.equal(snap.activeWorkerNames.has("dead-worker"), false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("drainReadyDeferredQueue skips dispatch when worker lock already active or global cap reached", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "drainer-queue-"));
  try {
    const queuePath = path.join(tmp, "deferred-queue.json");
    const locksDir = path.join(tmp, "worker-locks");
    const cooldownPath = path.join(tmp, "cooldowns.json");
    fs.mkdirSync(locksDir, { recursive: true });
    const now = Date.now();

    fs.writeFileSync(
      queuePath,
      JSON.stringify({
        items: [
          {
            id: "item-1",
            profileCode: "0123",
            taskType: "appeal-antigravity-tos",
            status: "ready_for_retry",
            readyForAgentRetry: true,
            updatedAt: new Date(now).toISOString(),
          },
        ],
      }),
    );

    fs.writeFileSync(
      path.join(locksDir, "appeal-antigravity-tos-fleet.lock.json"),
      JSON.stringify({
        workerName: "appeal-antigravity-tos-fleet",
        pid: process.pid,
        countsTowardGlobalCap: true,
        expiresAt: now + 60_000,
        argv: ["E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\appeal-antigravity-tos-fleet.mjs", "--drain-deferred"],
      }),
    );

    const resSame = drainReadyDeferredQueue({
      dryRun: true,
      queuePath,
      locksDir,
      cooldownPath,
      skipHostPidFile: true,
    });
    assert.equal(resSame.ok, true);
    assert.equal(resSame.dispatched.length, 0);
    assert.equal(resSame.skippedCooldown.some((s) => s.reason === "worker_lock_already_active"), true);

    fs.unlinkSync(path.join(locksDir, "appeal-antigravity-tos-fleet.lock.json"));
    for (let i = 0; i < 12; i += 1) {
      fs.writeFileSync(
        path.join(locksDir, `worker-${i}.lock.json`),
        JSON.stringify({
          workerName: `worker-${i}`,
          pid: process.pid,
          countsTowardGlobalCap: true,
          expiresAt: now + 60_000,
          argv: [`E:\\Dev\\Tool\\scripts\\worker-${i}.mjs`],
        }),
      );
    }

    const resCap = drainReadyDeferredQueue({
      dryRun: true,
      queuePath,
      locksDir,
      cooldownPath,
      skipHostPidFile: true,
    });
    assert.equal(resCap.dispatched.length, 0);
    assert.equal(resCap.skippedCooldown.some((s) => s.reason === "global_worker_cap_reached"), true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
