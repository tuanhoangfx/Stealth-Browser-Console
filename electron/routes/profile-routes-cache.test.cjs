"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

const { buildProfileRoutes } = require("./profile-routes.cjs");

function createMockRes() {
  return {
    statusCode: 0,
    headers: {},
    bodyBuf: null,
    writableEnded: false,
    destroyed: false,
    writeHead(code, headers) {
      this.statusCode = code;
      this.headers = headers || {};
    },
    end(payload) {
      this.bodyBuf = Buffer.isBuffer(payload) ? payload : Buffer.from(String(payload || ""), "utf8");
      this.writableEnded = true;
    },
  };
}

test("GET /api/profiles caches pre-serialized Buffer with CORS, invalidates on revision bump, and supports ?running=1 and ?code=", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "profile-routes-cache-"));
  try {
    let liteRev = 1;
    let listLiteCalls = 0;
    let status0016 = "closed";
    const dbRows = [
      { id: "id-0016", name: "0016", status: "closed", note: "n16" },
      { id: "id-9001", name: "9001", status: "closed", note: "n9001" },
    ];
    const runningSessions = [
      { id: "id-9001", profileId: "id-9001", name: "9001", headless: true, debugPort: 51111 },
    ];

    const send = {
      json(res, statusCode, data) {
        const body = JSON.stringify(data);
        res.writeHead(statusCode, {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        });
        res.end(body);
      },
      rawJsonBuffer(res, statusCode, buf) {
        res.writeHead(statusCode, {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Content-Length": buf.length,
        });
        res.end(buf);
      },
    };

    const routes = buildProfileRoutes({
      sessionManager: {
        reconcileActiveStatuses: () => false,
        listRunning: () => runningSessions,
      },
      profileService: {
        listProfilesLite: () => {
          listLiteCalls += 1;
          return [
            { id: "id-0016", name: "0016", status: status0016 },
            { id: "id-9001", name: "9001", status: "running" },
          ];
        },
        getProfilesLiteRevision: () => liteRev,
        getProfile: (id) => dbRows.find((r) => r.id === id) || null,
        findProfilesByName: (name) => dbRows.filter((r) => r.name === name),
      },
      jobQueue: {},
      userDataRoot: tmpDir,
      send,
      lockGuards: {
        isCodePriorityLocked: () => false,
        readActivePriorityLockedCodes: () => new Set(),
      },
      runtimeHelpers: {
        patchProfileHandler: () => {},
      },
    });

    const listRoute = routes.find((r) => r.id === "profiles.list");
    assert.ok(listRoute);

    // 1. First full-catalog call hits DB once and caches Buffer
    const res1 = createMockRes();
    await listRoute.handler({ res: res1, query: new URLSearchParams("localOnly=1") });
    assert.equal(res1.statusCode, 200);
    assert.equal(res1.headers["Access-Control-Allow-Origin"], "*");
    assert.equal(listLiteCalls, 1);

    // 2. Second full-catalog call hits Buffer cache (listLiteCalls stays 1)
    const res2 = createMockRes();
    await listRoute.handler({ res: res2, query: new URLSearchParams("localOnly=1") });
    assert.equal(res2.statusCode, 200);
    assert.equal(res2.headers["Access-Control-Allow-Origin"], "*");
    assert.equal(listLiteCalls, 1);

    // 3. Revision bump invalidates Buffer cache immediately
    status0016 = "opening";
    liteRev += 1;
    const res3 = createMockRes();
    await listRoute.handler({ res: res3, query: new URLSearchParams("localOnly=1") });
    assert.equal(listLiteCalls, 2);
    const parsed3 = JSON.parse(res3.bodyBuf.toString("utf8"));
    assert.equal(parsed3.profiles.find((p) => p.id === "id-0016")?.status, "opening");

    // 4. ?running=1 fast-path bypasses full catalog
    const resRunning = createMockRes();
    await listRoute.handler({ res: resRunning, query: new URLSearchParams("localOnly=1&running=1") });
    assert.equal(listLiteCalls, 2);
    const parsedRun = JSON.parse(resRunning.bodyBuf.toString("utf8"));
    assert.equal(parsedRun.profiles.length, 1);
    assert.equal(parsedRun.profiles[0].name, "9001");

    // 5. ?code=16 fast-path pads to 0016 and bypasses full catalog
    const resCode = createMockRes();
    await listRoute.handler({ res: resCode, query: new URLSearchParams("localOnly=1&code=16") });
    assert.equal(listLiteCalls, 2);
    const parsedCode = JSON.parse(resCode.bodyBuf.toString("utf8"));
    assert.equal(parsedCode.profiles.length, 1);
    assert.equal(parsedCode.profiles[0].id, "id-0016");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
