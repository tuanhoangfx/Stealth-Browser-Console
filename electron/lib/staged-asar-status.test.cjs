"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  getStagedAsarPromotionStatus,
  readAsarPackageVersionFast,
  scheduleStagedAsarSwapAndRelaunch,
} = require("./staged-asar-status.cjs");

function buildMinimalAsar(targetPath, version) {
  const pkgContent = Buffer.from(JSON.stringify({ name: "stealth-browser-console", version }), "utf8");
  const hdrJson = Buffer.from(
    JSON.stringify({
      files: {
        "package.json": {
          size: pkgContent.length,
          offset: "0",
        },
      },
    }),
    "utf8",
  );
  const alignedJsonLen = hdrJson.length + ((4 - (hdrJson.length % 4)) % 4);
  const hdrPadded = Buffer.alloc(alignedJsonLen, 0x20);
  hdrJson.copy(hdrPadded);
  const headerSize = 8 + alignedJsonLen;
  const prefix = Buffer.alloc(16);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(headerSize, 4);
  prefix.writeUInt32LE(headerSize - 4, 8);
  prefix.writeUInt32LE(hdrJson.length, 12);
  fs.writeFileSync(targetPath, Buffer.concat([prefix, hdrPadded, pkgContent]));
}

test("getStagedAsarPromotionStatus flags early/expired states and blocks safe restart when headed sessions are open", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stealth-staged-status-"));
  const resDir = path.join(tmp, "resources");
  const hpDir = path.join(resDir, "hot-patch");
  fs.mkdirSync(hpDir, { recursive: true });
  try {
    buildMinimalAsar(path.join(resDir, "app.asar"), "9.2.628");
    assert.equal(readAsarPackageVersionFast(path.join(resDir, "app.asar")), "9.2.628");

    buildMinimalAsar(path.join(resDir, "app.asar.staged"), "9.2.639");
    fs.writeFileSync(
      path.join(resDir, "app.asar.staged.sha256.json"),
      JSON.stringify({ version: "9.2.639", stagedAt: "2026-12-08T10:00:00.000Z" }),
      "utf8",
    );
    fs.writeFileSync(path.join(hpDir, "package.json"), JSON.stringify({ version: "9.2.639" }), "utf8");

    const nowMs = Date.parse("2026-12-08T10:45:00.000Z"); // 45m old -> earlyIdle true when headed=0, early(2h) false

    const busyStatus = getStagedAsarPromotionStatus({
      resourcesDir: resDir,
      minStagedBytes: 32,
      nowMs,
      isWorker: false,
      sessionManager: {
        listRunning: () => [
          { id: "p1", name: "8001", headless: false },
          { id: "p2", name: "9901", headless: true },
        ],
      },
    });
    assert.equal(busyStatus.baseAsarVersion, "9.2.628");
    assert.equal(busyStatus.stagedVersion, "9.2.639");
    assert.equal(busyStatus.hotPatchVersion, "9.2.639");
    assert.equal(busyStatus.restartPendingForStagedAsar, true);
    assert.equal(busyStatus.activeHeadedCount, 1);
    assert.equal(busyStatus.activeHeadlessCount, 1);
    assert.equal(busyStatus.idleHeadedProfiles, false);
    assert.equal(busyStatus.stagedPendingEarlyIdle, false);
    assert.equal(busyStatus.canSafeRestart, false);

    const idleStatus = getStagedAsarPromotionStatus({
      resourcesDir: resDir,
      minStagedBytes: 32,
      nowMs,
      isWorker: false,
      sessionManager: {
        listRunning: () => [{ id: "p2", name: "9901", headless: true }],
      },
    });
    assert.equal(idleStatus.idleHeadedProfiles, true);
    assert.equal(idleStatus.idleAllProfiles, false);
    assert.equal(idleStatus.stagedPendingEarlyIdle, true);
    assert.equal(idleStatus.stagedPendingEarly, false);
    assert.equal(idleStatus.stagedPendingExpired, false);
    assert.equal(idleStatus.canSafeRestart, true);

    // Same version ("9.2.639" == "9.2.639") with different SHA-256 hashes
    buildMinimalAsar(path.join(resDir, "app.asar"), "9.2.639");
    fs.writeFileSync(
      path.join(resDir, "app.asar.staged.sha256.json"),
      JSON.stringify({
        version: "9.2.639",
        sha256: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        baseAsarSha256: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
        stagedAt: "2026-12-08T10:00:00.000Z",
      }),
      "utf8",
    );
    const sameVerOff = getStagedAsarPromotionStatus({ resourcesDir: resDir, minStagedBytes: 32, nowMs });
    assert.equal(sameVerOff.stagedSameVersionHashDiff, true);
    assert.equal(sameVerOff.hasPendingStagedUpdate, true);
    assert.equal(sameVerOff.restartPendingForStagedAsar, false);

    const sameVerOn = getStagedAsarPromotionStatus({
      resourcesDir: resDir,
      minStagedBytes: 32,
      nowMs,
      includeSameVersionHashDiff: true,
    });
    assert.equal(sameVerOn.restartPendingForStagedAsar, true);
    assert.equal(sameVerOn.canSafeRestart, true);

    const lagged = getStagedAsarPromotionStatus({
      resourcesDir: resDir,
      minStagedBytes: 32,
      nowMs,
      installedExeVersionOverride: "9.2.610.0",
    });
    assert.equal(lagged.installedExeVersion, "9.2.610.0");
    assert.equal(lagged.binaryTargetVersion, "9.2.639");
    assert.equal(lagged.binaryVersionLag, true);

    const synced = getStagedAsarPromotionStatus({
      resourcesDir: resDir,
      minStagedBytes: 32,
      nowMs,
      installedExeVersionOverride: "9.2.639.0",
    });
    assert.equal(synced.binaryVersionLag, false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test("scheduleStagedAsarSwapAndRelaunch spawns nodew with windowsHide: true before GUI exe relaunch", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stealth-staged-spawn-"));
  const resDir = path.join(tmp, "resources");
  fs.mkdirSync(resDir, { recursive: true });
  const fakeNodew = path.join(tmp, "nodew.exe");
  const fakeExe = path.join(tmp, "Stealth Browser Console.exe");
  fs.writeFileSync(fakeNodew, "", "utf8");
  fs.writeFileSync(fakeExe, "", "utf8");
  buildMinimalAsar(path.join(resDir, "app.asar"), "9.2.628");
  buildMinimalAsar(path.join(resDir, "app.asar.staged"), "9.2.639");

  let captured = null;
  try {
    const res = scheduleStagedAsarSwapAndRelaunch({
      parentPid: 12345,
      resourcesDir: resDir,
      exePath: fakeExe,
      nodewExe: fakeNodew,
      spawnFn: (bin, args, opts) => {
        captured = { bin, args, opts };
        return { on() {}, unref() {} };
      },
    });
    assert.equal(res.scheduled, true);
    assert.equal(captured.bin, fakeNodew);
    assert.equal(captured.opts.windowsHide, true);
    assert.equal(captured.opts.stdio, "ignore");
    assert.match(captured.args[1], /Stealth Browser Console\.exe/);
    assert.match(captured.args[1], /relaunchTarget/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
