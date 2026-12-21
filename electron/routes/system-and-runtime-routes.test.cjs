"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const os = require("node:os");
const path = require("node:path");
const fs = require("node:fs");

function withMockedElectron(mockElectron, fn) {
  const origLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === "electron") return mockElectron;
    return origLoad.call(this, request, parent, isMain);
  };
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      Module._load = origLoad;
    });
}

function createFakeWindow({ execResults = [false], loading = false, crashed = false, visible = true } = {}) {
  let idx = 0;
  let destroyed = false;
  const handlers = {};
  const win = {
    webContents: {
      isDestroyed: () => destroyed,
      isLoading: () => (typeof loading === "function" ? loading(idx) : loading),
      isCrashed: () => crashed,
      executeJavaScript: async () => {
        const val = execResults[Math.min(idx, execResults.length - 1)];
        idx += 1;
        if (val instanceof Error) throw val;
        return val;
      },
      on: () => {},
      reloadIgnoringCache: () => {},
    },
    isDestroyed: () => destroyed,
    isVisible: () => visible,
    isMinimized: () => false,
    isMaximized: () => false,
    restore: () => {},
    unmaximize: () => {},
    setBounds: () => {},
    setAlwaysOnTop: () => {},
    setIcon: () => {},
    setTitle: () => {},
    setSkipTaskbar: () => {},
    show: () => {},
    maximize: () => {},
    focus: () => {},
    moveTop: () => {},
    on: (ev, cb) => {
      handlers[ev] = cb;
    },
    loadFile: async () => {},
    destroy: () => {
      destroyed = true;
    },
  };
  Object.setPrototypeOf(win, {
    destroy() {
      destroyed = true;
    },
  });
  return win;
}

function findHotReloadHandler(productRoot, electronDir) {
  delete require.cache[require.resolve("./system-and-runtime-routes.cjs")];
  const { buildSystemAndRuntimeRoutes } = require("./system-and-runtime-routes.cjs");
  const routes = buildSystemAndRuntimeRoutes({
    sessionManager: { listRunning: () => [] },
    profileService: {},
    userDataRoot: () => productRoot,
    send: {
      json: (res, status, data) => {
        res.statusCode = status;
        res.body = data;
      },
    },
    electronDir,
    productRoot,
    lockGuards: { readPriorityLocks: () => ({}), writePriorityLocks: () => {} },
    runtimeHelpers: { screenshotsRoot: () => productRoot },
  });
  const route = routes.find((r) => r.id === "system.hotReload");
  assert.ok(route, "system.hotReload route must exist");
  return route.handler;
}

test("healWindowPreloadIfBroken recreates broken window with sandbox: false", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-heal-preload-"));
  const distDir = path.join(tmpDir, "dist");
  const electronDir = path.join(tmpDir, "electron");
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(electronDir, { recursive: true });
  fs.writeFileSync(path.join(distDir, "index.html"), "<!doctype html><html></html>", "utf8");
  fs.writeFileSync(path.join(electronDir, "preload.cjs"), "", "utf8");
  fs.writeFileSync(path.join(tmpDir, "package.json"), JSON.stringify({ version: "9.2.707" }), "utf8");

  const createdOpts = [];
  const brokenWin = createFakeWindow({ execResults: [false, false], loading: false });
  const windows = [brokenWin];

  class FakeBrowserWindow {
    constructor(opts) {
      createdOpts.push(opts);
      const nw = createFakeWindow({ execResults: [true], loading: false });
      windows.push(nw);
      return nw;
    }
    static getAllWindows() {
      return windows;
    }
  }

  const mockElectron = {
    app: {
      isPackaged: true,
      getVersion: () => "9.2.699",
      on: () => {},
      emit: () => {},
    },
    BrowserWindow: FakeBrowserWindow,
    screen: {
      getCursorScreenPoint: () => ({ x: 100, y: 100 }),
      getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1040 } }),
      getAllDisplays: () => [],
    },
  };

  try {
    await withMockedElectron(mockElectron, async () => {
      const handler = findHotReloadHandler(tmpDir, electronDir);
      const res = {};
      await handler({ body: { showWindow: true }, res });
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.healedPreloadWindow, true);
      assert.equal(createdOpts.length, 1);
      assert.equal(createdOpts[0].webPreferences.sandbox, false, "healed window must keep sandbox: false for preload require()");
      assert.equal(createdOpts[0].webPreferences.contextIsolation, true);
      assert.equal(createdOpts[0].webPreferences.nodeIntegration, false);
    });
  } finally {
    try {
      require("../db/init.cjs").closeDatabase?.();
    } catch {
      /* ignore */
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("healWindowPreloadIfBroken skips recreate on transient preload probe failure or while loading", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-heal-skip-"));
  const distDir = path.join(tmpDir, "dist");
  const electronDir = path.join(tmpDir, "electron");
  fs.mkdirSync(distDir, { recursive: true });
  fs.mkdirSync(electronDir, { recursive: true });
  fs.writeFileSync(path.join(distDir, "index.html"), "<!doctype html><html></html>", "utf8");
  fs.writeFileSync(path.join(electronDir, "preload.cjs"), "", "utf8");
  fs.writeFileSync(path.join(tmpDir, "package.json"), JSON.stringify({ version: "9.2.707" }), "utf8");

  const createdOpts = [];
  const winTransient = createFakeWindow({ execResults: [new Error("busy"), true], loading: false });
  const winLoading = createFakeWindow({ execResults: [false, false], loading: true });
  let windows = [winTransient];

  class FakeBrowserWindow {
    constructor(opts) {
      createdOpts.push(opts);
      const nw = createFakeWindow({ execResults: [true], loading: false });
      windows.push(nw);
      return nw;
    }
    static getAllWindows() {
      return windows;
    }
  }

  const mockElectron = {
    app: {
      isPackaged: true,
      getVersion: () => "9.2.699",
      on: () => {},
      emit: () => {},
    },
    BrowserWindow: FakeBrowserWindow,
    screen: {
      getCursorScreenPoint: () => ({ x: 100, y: 100 }),
      getPrimaryDisplay: () => ({ workArea: { x: 0, y: 0, width: 1920, height: 1040 } }),
      getAllDisplays: () => [],
    },
  };

  try {
    await withMockedElectron(mockElectron, async () => {
      const handler = findHotReloadHandler(tmpDir, electronDir);
      const res1 = {};
      await handler({ body: { showWindow: true }, res: res1 });
      assert.equal(res1.body.healedPreloadWindow, undefined);
      assert.equal(createdOpts.length, 0, "transient probe error recovered on retry must not recreate window");

      windows = [winLoading];
      const res2 = {};
      await handler({ body: { showWindow: true }, res: res2 });
      assert.equal(res2.body.healedPreloadWindow, undefined);
      assert.equal(createdOpts.length, 0, "actively loading window must not be destroyed/recreated");
    });
  } finally {
    try {
      require("../db/init.cjs").closeDatabase?.();
    } catch {
      /* ignore */
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
