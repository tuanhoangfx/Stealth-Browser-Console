"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {
  enqueueExclusive,
  enqueuePooled,
  getTaskbarPinnedBrowserSignatures,
  isProtectedTaskbarPwaOrCustomerWindow,
  WORKER_POOL_SIZE,
} = require("./taskbar-apply-worker.cjs");

describe("enqueueExclusive", () => {
  it("runs overlapping jobs one after another", async () => {
    const order = [];
    const slow = enqueueExclusive(async () => {
      order.push("slow-start");
      await new Promise((r) => setTimeout(r, 40));
      order.push("slow-end");
      return "slow";
    });
    const fast = enqueueExclusive(async () => {
      order.push("fast");
      return "fast";
    });
    assert.deepEqual(await Promise.all([slow, fast]), ["slow", "fast"]);
    assert.deepEqual(order, ["slow-start", "slow-end", "fast"]);
  });

  it("does not drop a later job when the earlier one rejects", async () => {
    const first = enqueueExclusive(async () => {
      throw new Error("boom");
    });
    const second = enqueueExclusive(async () => "ok");
    await assert.rejects(first, /boom/);
    assert.equal(await second, "ok");
  });
});

describe("enqueuePooled", () => {
  it("exposes a pool larger than one worker", () => {
    assert.ok(WORKER_POOL_SIZE >= 2);
  });

  it("runs up to pool-size jobs overlapping", async () => {
    let concurrent = 0;
    let maxConcurrent = 0;
    const jobs = Array.from({ length: WORKER_POOL_SIZE }, () =>
      enqueuePooled(async () => {
        concurrent += 1;
        maxConcurrent = Math.max(maxConcurrent, concurrent);
        await new Promise((r) => setTimeout(r, 40));
        concurrent -= 1;
        return "ok";
      }),
    );
    assert.deepEqual(await Promise.all(jobs), Array(WORKER_POOL_SIZE).fill("ok"));
    assert.equal(maxConcurrent, WORKER_POOL_SIZE);
  });
});

describe("isProtectedTaskbarPwaOrCustomerWindow", () => {
  it("protects 8000-9999 customer and smoke pool codes from taskbar/monitor movement", () => {
    assert.equal(isProtectedTaskbarPwaOrCustomerWindow(0, "8000"), true);
    assert.equal(isProtectedTaskbarPwaOrCustomerWindow(0, "8999"), true);
    assert.equal(isProtectedTaskbarPwaOrCustomerWindow(0, "9991"), true);
    assert.equal(isProtectedTaskbarPwaOrCustomerWindow(0, "0244"), false);
  });

  it("protects profiles pinned in Windows User Pinned TaskBar (.lnk)", () => {
    const sigs = getTaskbarPinnedBrowserSignatures();
    assert.ok(sigs && sigs.dirs instanceof Set && sigs.codes instanceof Set);
    for (const code of sigs.codes) {
      assert.equal(isProtectedTaskbarPwaOrCustomerWindow(0, code), true);
    }
    for (const dirOrLeaf of sigs.dirs) {
      const fullCand = dirOrLeaf.includes("\\")
        ? dirOrLeaf
        : path.join("D:\\StealthBrowser\\profiles", dirOrLeaf);
      assert.equal(isProtectedTaskbarPwaOrCustomerWindow(0, "0123", fullCand), true);
    }
    const fakeDir = path.join(os.tmpdir(), "unpinned-profile-uuid-00000000");
    assert.equal(isProtectedTaskbarPwaOrCustomerWindow(0, "0244", fakeDir), false);
    void fs;
  });
});
