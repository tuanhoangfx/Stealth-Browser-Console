"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const cp = require("node:child_process");
const fs = require("node:fs");

test("ensure-packaged-module-paths fallback injects windowsHide=true and forces detached=false for chrome-headless.exe", () => {
  if (process.platform !== "win32") return;
  const origFlags = {
    v1: cp.__windowsHideGuardInstalled,
    v2: cp.__windowsHideGuardV2Installed,
    spawn: cp.spawn,
    execFile: cp.execFile,
    exec: cp.exec,
    fork: cp.fork,
    spawnSync: cp.spawnSync,
    execFileSync: cp.execFileSync,
    execSync: cp.execSync,
    protoSpawn: cp.ChildProcess.prototype.spawn,
    existsSync: fs.existsSync,
  };

  let capturedOptions = null;
  cp.__windowsHideGuardInstalled = false;
  cp.__windowsHideGuardV2Installed = false;
  cp.ChildProcess.prototype.spawn = function mockProtoSpawn(options) {
    capturedOptions = options;
    return { pid: 12345, unref() {} };
  };
  // Force internal fallback path inside ensure-packaged-module-paths.cjs (as when preload file is missing).
  fs.existsSync = (p) =>
    String(p || "").toLowerCase().includes("preload-windows-hide.cjs") ? false : origFlags.existsSync.call(fs, p);

  const prevForce = process.env.FORCE_VISIBLE_CONSOLE;
  delete process.env.FORCE_VISIBLE_CONSOLE;

  try {
    delete require.cache[require.resolve("./ensure-packaged-module-paths.cjs")];
    require("./ensure-packaged-module-paths.cjs");

    cp.spawn("C:\\Users\\CzP\\.cloakbrowser\\chromium-146.0.7680.177.5\\chrome-headless.exe", ["--headless"], {
      detached: true,
      stdio: "ignore",
    });
    assert.ok(capturedOptions, "expected ChildProcess.prototype.spawn to receive normalized options");
    assert.equal(capturedOptions.windowsHide, true);
    assert.equal(capturedOptions.detached, false);

    capturedOptions = null;
    cp.spawn(process.execPath, ["-v"], { stdio: "ignore" });
    assert.ok(capturedOptions);
    assert.equal(capturedOptions.windowsHide, true);

    capturedOptions = null;
    cp.spawn(process.execPath, ["-v"], { windowsHide: false, stdio: "ignore" });
    assert.ok(capturedOptions);
    assert.equal(capturedOptions.windowsHide, false);
  } finally {
    if (prevForce !== undefined) process.env.FORCE_VISIBLE_CONSOLE = prevForce;
    fs.existsSync = origFlags.existsSync;
    cp.__windowsHideGuardInstalled = origFlags.v1;
    cp.__windowsHideGuardV2Installed = origFlags.v2;
    cp.spawn = origFlags.spawn;
    cp.execFile = origFlags.execFile;
    cp.exec = origFlags.exec;
    cp.fork = origFlags.fork;
    cp.spawnSync = origFlags.spawnSync;
    cp.execFileSync = origFlags.execFileSync;
    cp.execSync = origFlags.execSync;
    cp.ChildProcess.prototype.spawn = origFlags.protoSpawn;
  }
});
