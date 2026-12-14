"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

describe("workspace-module-resolve", () => {
  it("resolves workspace scripts via TOOL_ROOT when invoked inside simulated packaged hot-patch directory", async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-ws-mod-resolve-"));
    try {
      const packagedHotLib = path.join(tmpRoot, "Program", "resources", "hot-patch", "electron", "lib");
      const mockToolRoot = path.join(tmpRoot, "WorkspaceTool");
      const targetModule = path.join(
        mockToolRoot,
        "P0002-Social-Hub",
        "server",
        "stealth-cdp",
        "00-core",
        "04-firebase-idp-and-automation-task.mjs",
      );
      fs.mkdirSync(packagedHotLib, { recursive: true });
      fs.mkdirSync(path.dirname(targetModule), { recursive: true });

      const helperDest = path.join(packagedHotLib, "workspace-module-resolve.cjs");
      fs.copyFileSync(path.join(__dirname, "workspace-module-resolve.cjs"), helperDest);
      fs.writeFileSync(targetModule, "export const marker = 'v1';\nexport async function runSingleAccountAutomationTask() { return { ok: true, ver: 'v1' }; }\n");

      const script = `
        process.env.TOOL_ROOT = ${JSON.stringify(mockToolRoot)};
        const { resolveWorkspaceFilePath, importWorkspaceModule } = require(${JSON.stringify(helperDest)});
        (async () => {
          const rel = ["P0002-Social-Hub", "server", "stealth-cdp", "00-core", "04-firebase-idp-and-automation-task.mjs"];
          const resolved = resolveWorkspaceFilePath(rel);
          const mod = await importWorkspaceModule(rel);
          const missing = await importWorkspaceModule(["P0002-Social-Hub", "does-not-exist.mjs"]);
          process.stdout.write("WS_RES_OUT:" + JSON.stringify({
            resolved,
            marker: mod && mod.marker,
            missing,
          }) + "\\n");
        })();
      `;
      const res = spawnSync(process.execPath, ["-e", script], { encoding: "utf8", windowsHide: true });
      assert.equal(res.status, 0, res.stderr || res.stdout);
      const line = String(res.stdout || "").split(/\r?\n/).find((l) => l.startsWith("WS_RES_OUT:")) || "";
      assert.ok(line, `missing output: stdout=${res.stdout} stderr=${res.stderr}`);
      const parsed = JSON.parse(line.slice("WS_RES_OUT:".length));
      assert.equal(path.resolve(parsed.resolved).toLowerCase(), path.resolve(targetModule).toLowerCase());
      assert.equal(parsed.marker, "v1");
      assert.equal(parsed.missing, null);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("busts ESM cache automatically when target mtimeMs updates cleanly", async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-ws-mod-mtime-"));
    try {
      const targetFile = path.join(tmpRoot, "P0002-Social-Hub", "sample.mjs");
      fs.mkdirSync(path.dirname(targetFile), { recursive: true });
      fs.writeFileSync(targetFile, "export const val = 1;\n");
      const { importWorkspaceModule } = require("./workspace-module-resolve.cjs");

      const m1 = await importWorkspaceModule(["P0002-Social-Hub", "sample.mjs"], { extraRoots: [tmpRoot] });
      assert.equal(m1.val, 1);

      fs.writeFileSync(targetFile, "export const val = 2;\n");
      const nextTime = new Date(Date.now() + 5000);
      fs.utimesSync(targetFile, nextTime, nextTime);
      const m2 = await importWorkspaceModule(["P0002-Social-Hub", "sample.mjs"], { extraRoots: [tmpRoot] });
      assert.equal(m2.val, 2);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
