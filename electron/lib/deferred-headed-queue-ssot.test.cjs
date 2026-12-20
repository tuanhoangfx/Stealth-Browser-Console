"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-deferred-route-test-"));
process.env.STEALTH_DEFERRED_QUEUE_FILE = path.join(tmpDir, "deferred-user-headed-queue.json");

const { buildDeferredQueueRoutes } = require("../routes/deferred-queue-routes.cjs");

test("deferred-queue HTTP routes round-trip (enqueue, 8xxx allowed, reconcile, claim, complete)", () => {
  const headedSet = new Set(["0977"]);
  let lastStatus = 0;
  let lastJson = null;

  const routes = buildDeferredQueueRoutes({
    sessionManager: {
      listRunning: () =>
        [...headedSet].map((code) => ({
          id: `pid-${code}`,
          name: code,
          headless: false,
          shadowLane: false,
        })),
      isUserInteractiveSession: (id) => headedSet.has(String(id).replace(/^pid-/, "")),
    },
    profileService: {
      getProfile: (id) => {
        const clean = String(id).replace(/^pid-/, "");
        return /^\d{4}$/.test(clean) ? { id: `pid-${clean}`, name: clean } : null;
      },
      findProfileByName: (name) => (/^\d{4}$/.test(name) ? { id: `pid-${name}`, name } : null),
    },
    send: {
      json: (_res, code, body) => {
        lastStatus = code;
        lastJson = body;
      },
    },
  });

  const call = (method, urlPath, body = null) => {
    lastStatus = 0;
    lastJson = null;
    const u = new URL(urlPath, "http://127.0.0.1:6003");
    const route = routes.find((r) => r.method === method && r.pattern.test(u.pathname));
    assert.ok(route, `Missing route ${method} ${u.pathname}`);
    route.handler({
      req: { method, headers: {} },
      res: {},
      query: u.searchParams,
      params: u.pathname.match(route.pattern),
      body,
    });
    return { status: lastStatus, data: lastJson };
  };

  // Enqueue 8001 while closed -> ready_for_retry (8xxx allowed for direct headless retry)
  const r8001 = call("POST", "/api/automation/deferred-queue/enqueue", {
    code: "8001",
    taskType: "appeal-antigravity-tos",
  });
  assert.equal(r8001.status, 200);
  assert.equal(r8001.data.item.profileCode, "8001");
  const clean8001 = call("POST", "/api/automation/deferred-queue/complete", {
    id: r8001.data.item.id,
    ok: true,
    outcome: "verified_8001",
  });
  assert.equal(clean8001.status, 200);

  // Enqueue 0977 while headed -> pending_user_headed
  const rEnq = call("POST", "/api/automation/deferred-queue/enqueue", {
    code: "0977",
    account: "test@hotmail.com",
    taskType: "recover-gmail-2fa",
  });
  assert.equal(rEnq.status, 200);
  assert.equal(rEnq.data.item.status, "pending_user_headed");

  // User closes 0977 -> GET auto-reconciles to ready_for_retry
  headedSet.clear();
  const rGet = call("GET", "/api/automation/deferred-queue");
  assert.equal(rGet.status, 200);
  assert.equal(rGet.data.readyForRetryCount, 1);
  assert.equal(rGet.data.items[0].readyForAgentRetry, true);

  // Claim + Complete
  const rClaim = call("POST", "/api/automation/deferred-queue/claim", { owner: "test-worker" });
  assert.equal(rClaim.status, 200);
  assert.equal(rClaim.data.count, 1);

  const rDone = call("POST", "/api/automation/deferred-queue/complete", {
    id: rClaim.data.claimed[0].id,
    ok: true,
    outcome: "recovered",
  });
  assert.equal(rDone.status, 200);
  assert.equal(rDone.data.readyForRetryCount, 0);

  // awaitingUserOpen=true stays pending while closed until user opens and closes headed window
  headedSet.clear();
  const rAwaiting = call("POST", "/api/automation/deferred-queue/enqueue", {
    code: "0113",
    account: "linhngj47408820",
    taskType: "ig-recaptcha-headed",
    awaitingUserOpen: true,
  });
  assert.equal(rAwaiting.status, 200);
  assert.equal(rAwaiting.data.item.status, "pending_user_headed");
  assert.equal(rAwaiting.data.item.awaitingUserOpen, true);
  const rBeforeOpen = call("GET", "/api/automation/deferred-queue");
  assert.equal(rBeforeOpen.data.pendingWhileUserHeadedCount, 1);
  assert.equal(rBeforeOpen.data.readyForRetryCount, 0);

  // User opens headed window -> marks sawUserHeadedOpen=true while staying pending
  headedSet.add("0113");
  const rWhileOpen = call("GET", "/api/automation/deferred-queue");
  assert.equal(rWhileOpen.data.pendingWhileUserHeadedCount, 1);
  assert.equal(rWhileOpen.data.items[0].sawUserHeadedOpen, true);

  // User closes headed window -> auto-promotes to ready_for_retry and clears awaitingUserOpen/nextRetryAt
  headedSet.clear();
  const rAfterClose = call("GET", "/api/automation/deferred-queue");
  assert.equal(rAfterClose.data.pendingWhileUserHeadedCount, 0);
  assert.equal(rAfterClose.data.readyForRetryCount, 1);
  assert.equal(rAfterClose.data.items[0].awaitingUserOpen, false);
  assert.equal(rAfterClose.data.items[0].nextRetryAt, null);

  // Pre-hot-patch item (ready_for_retry + payload.awaitingUserOpen=true, missing top-level awaitingUserOpen)
  // self-upgrades on reconcile to pending_user_headed, then clears payload.awaitingUserOpen on open+close
  headedSet.clear();
  const preHotPatchRes = call("POST", "/api/automation/deferred-queue/enqueue", {
    code: "0127",
    account: "linhngnu5f97490",
    taskType: "ig-recaptcha-headed",
    isHeaded: false,
    nextRetryAt: Date.now() + 86_400_000,
    payload: { awaitingUserOpen: true },
  });
  assert.equal(preHotPatchRes.status, 200);
  const queuePath = process.env.STEALTH_DEFERRED_QUEUE_FILE;
  const diskStore = JSON.parse(fs.readFileSync(queuePath, "utf8"));
  const legacyItem = diskStore.items.find((it) => it.profileCode === "0127");
  legacyItem.status = "ready_for_retry";
  legacyItem.readyForAgentRetry = true;
  delete legacyItem.awaitingUserOpen;
  delete legacyItem.sawUserHeadedOpen;
  legacyItem.windowClosedAt = Date.now() - 1000;
  fs.writeFileSync(queuePath, JSON.stringify(diskStore, null, 2), "utf8");

  const rUpgraded = call("GET", "/api/automation/deferred-queue");
  const item127Upgraded = rUpgraded.data.items.find((it) => it.profileCode === "0127");
  assert.equal(item127Upgraded.status, "pending_user_headed");
  assert.equal(item127Upgraded.awaitingUserOpen, true);
  assert.equal(item127Upgraded.readyForAgentRetry, false);

  // Item with awaitingUserOpen=true on disk whose status leaked to ready_for_retry also demotes back to pending_user_headed
  const leakedStore = JSON.parse(fs.readFileSync(queuePath, "utf8"));
  const leakedItem = leakedStore.items.find((it) => it.profileCode === "0127");
  leakedItem.status = "ready_for_retry";
  leakedItem.readyForAgentRetry = true;
  leakedItem.awaitingUserOpen = true;
  leakedItem.sawUserHeadedOpen = false;
  fs.writeFileSync(queuePath, JSON.stringify(leakedStore, null, 2), "utf8");

  const rDemoted = call("GET", "/api/automation/deferred-queue");
  const item127Demoted = rDemoted.data.items.find((it) => it.profileCode === "0127");
  assert.equal(item127Demoted.status, "pending_user_headed");
  assert.equal(item127Demoted.awaitingUserOpen, true);
  assert.equal(item127Demoted.readyForAgentRetry, false);

  headedSet.add("0127");
  call("GET", "/api/automation/deferred-queue");
  headedSet.clear();
  const rAfter127Close = call("GET", "/api/automation/deferred-queue");
  const item127Closed = rAfter127Close.data.items.find((it) => it.profileCode === "0127");
  assert.equal(item127Closed.status, "ready_for_retry");
  assert.equal(item127Closed.awaitingUserOpen, false);
  assert.equal(item127Closed.payload.awaitingUserOpen, false);
  assert.equal(item127Closed.nextRetryAt, null);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
