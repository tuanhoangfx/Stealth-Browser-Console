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

    // Protected user profiles (e.g. 0006) must not trigger non-interactive antigravity_appeal drain loops
    fs.writeFileSync(
      queuePath,
      JSON.stringify({
        items: [
          {
            id: "protected-0006",
            profileCode: "0006",
            taskType: "appeal-antigravity-tos",
            status: "ready_for_retry",
            readyForAgentRetry: true,
            updatedAt: new Date(now).toISOString(),
          },
        ],
      }),
    );
    const resProtectedOnly = drainReadyDeferredQueue({
      dryRun: true,
      queuePath,
      locksDir: path.join(tmp, "empty-locks"),
      cooldownPath,
      skipHostPidFile: true,
    });
    assert.equal(resProtectedOnly.dispatched.length, 0);
    assert.equal(
      resProtectedOnly.skippedCooldown.some((s) => s.reason === "protected_user_range_requires_manual"),
      true,
    );

    // Protected user profiles (0001..0021, 0059, 0069, 0120, 4220) must also be skipped for antigravity_cloud, gmail_recover_2fa, and daemon4_relogin
    fs.writeFileSync(
      queuePath,
      JSON.stringify({
        items: [
          {
            id: "protected-0059-ag",
            profileCode: "0059",
            taskType: "reconcile-cloud-ag",
            status: "ready_for_retry",
            readyForAgentRetry: true,
            updatedAt: new Date(now).toISOString(),
          },
          {
            id: "protected-0069-gmail",
            profileCode: "0069",
            taskType: "autologin-gmail",
            status: "ready_for_retry",
            readyForAgentRetry: true,
            updatedAt: new Date(now).toISOString(),
          },
          {
            id: "protected-0120-recover",
            profileCode: "0120",
            taskType: "recover-gmail-2fa",
            status: "ready_for_retry",
            readyForAgentRetry: true,
            updatedAt: new Date(now).toISOString(),
          },
        ],
      }),
    );
    const resProtectedDomains = drainReadyDeferredQueue({
      dryRun: true,
      queuePath,
      locksDir: path.join(tmp, "empty-locks"),
      cooldownPath,
      skipHostPidFile: true,
    });
    assert.equal(resProtectedDomains.dispatched.length, 0);
    assert.equal(
      resProtectedDomains.skippedCooldown.filter((s) => s.reason === "protected_user_range_requires_manual").length,
      3,
    );

    // When dryRun=false, protected items in skipProtectedUserCodes domains (including pending_user_headed)
    // must be automatically closed as protected_user_range_skipped so stale rows never linger.
    fs.writeFileSync(
      queuePath,
      JSON.stringify({
        items: [
          {
            id: "stale-0014-ag",
            profileCode: "0014",
            taskType: "reconcile-cloud-ag",
            status: "pending_user_headed",
            readyForAgentRetry: false,
            updatedAt: new Date(now).toISOString(),
          },
          {
            id: "stale-0059-gmail",
            profileCode: "0059",
            taskType: "autologin-gmail",
            status: "ready_for_retry",
            readyForAgentRetry: true,
            updatedAt: new Date(now).toISOString(),
          },
        ],
      }),
    );
    const resLiveProtectedClean = drainReadyDeferredQueue({
      dryRun: false,
      queuePath,
      locksDir: path.join(tmp, "empty-locks"),
      cooldownPath,
      skipHostPidFile: true,
    });
    assert.equal(resLiveProtectedClean.dispatched.length, 0);
    assert.equal(resLiveProtectedClean.settledProtected.length, 2);
    assert.equal(
      resLiveProtectedClean.settledProtected.every((x) => x.outcome === "protected_user_range_skipped"),
      true,
    );
    const cleanedStore = JSON.parse(fs.readFileSync(queuePath, "utf8"));
    assert.equal(cleanedStore.totalActiveCount, 0);
    assert.equal(cleanedStore.items.length, 0);

    // ig-recaptcha-headed and fb-captcha-headed route to dedicated drain domains and ignore 0001..0020
    const { classifyDomainForTaskType } = require("./deferred-queue-drainer.cjs");
    assert.equal(classifyDomainForTaskType("ig-recaptcha-headed"), "ig_password_standardize");
    assert.equal(classifyDomainForTaskType("fb-captcha-headed"), "fb_282_captcha_harvest");
    fs.writeFileSync(
      queuePath,
      JSON.stringify({
        items: [
          {
            id: "ig-0113",
            profileCode: "0113",
            taskType: "ig-recaptcha-headed",
            status: "ready_for_retry",
            readyForAgentRetry: true,
            updatedAt: new Date(now).toISOString(),
          },
          {
            id: "fb-0402",
            profileCode: "0402",
            taskType: "fb-captcha-headed",
            status: "ready_for_retry",
            readyForAgentRetry: true,
            updatedAt: new Date(now).toISOString(),
          },
        ],
      }),
    );
    const resManualHeadedDomains = drainReadyDeferredQueue({
      dryRun: true,
      queuePath,
      locksDir: path.join(tmp, "empty-locks"),
      cooldownPath,
      skipHostPidFile: true,
    });
    assert.equal(resManualHeadedDomains.dispatched.length, 2);
    assert.deepEqual(
      resManualHeadedDomains.dispatched.map((d) => `${d.domain}:${d.codes.join(",")}`),
      ["ig_password_standardize:0113", "fb_282_captcha_harvest:0402"],
    );
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
