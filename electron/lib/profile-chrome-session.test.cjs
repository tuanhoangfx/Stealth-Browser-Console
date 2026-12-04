"use strict";
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { readJson } = require("./profile-chrome-json.cjs");
const { markProfileChromeCleanExit } = require("./profile-chrome-session.cjs");

describe("profile-chrome-session Monitor 1 preservation", () => {
  it("parses UTF-8 BOM Preferences without wiping content", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stealth-prefs-bom-"));
    try {
      const pf = path.join(tmp, "Default", "Preferences");
      fs.mkdirSync(path.dirname(pf), { recursive: true });
      const initial = {
        profile: { exit_type: "Crashed" },
        browser: {
          window_placement: {
            left: 0,
            top: 0,
            right: 1920,
            bottom: 1050,
            maximized: true,
            work_area_left: 0,
            work_area_top: 0,
            work_area_right: 1920,
            work_area_bottom: 1050,
          },
        },
        keep_me: "intact",
      };
      fs.writeFileSync(pf, `\uFEFF${JSON.stringify(initial)}`, "utf8");
      const parsed = readJson(pf);
      assert.equal(parsed?.keep_me, "intact");

      markProfileChromeCleanExit(tmp);
      const after = readJson(pf);
      assert.equal(after?.keep_me, "intact");
      assert.equal(after?.profile?.exit_type, "Normal");
      assert.equal(after?.browser?.window_placement?.work_area_left, 0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("never overwrites existing Monitor 1 window_placement to Monitor 2 on close or non-forced launch", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stealth-prefs-mon1-"));
    try {
      const pf = path.join(tmp, "Default", "Preferences");
      fs.mkdirSync(path.dirname(pf), { recursive: true });
      fs.writeFileSync(
        pf,
        JSON.stringify({
          profile: { exit_type: "Crashed" },
          browser: {
            window_placement: {
              left: 0,
              top: 0,
              right: 1920,
              bottom: 1050,
              maximized: true,
              work_area_left: 0,
              work_area_top: 0,
              work_area_right: 1920,
              work_area_bottom: 1050,
            },
          },
        }),
        "utf8",
      );

      // 1) Session close / headless cleanup (no targetWorkArea)
      const r1 = markProfileChromeCleanExit(tmp);
      assert.equal(r1.ok, true);
      assert.equal(readJson(pf).browser.window_placement.work_area_left, 0);

      // 2) Pre-launch with global auto-secondary (x=1920), no explicit per-profile secondary override
      const r2 = markProfileChromeCleanExit(tmp, {
        targetWorkArea: { x: 1920, y: 0, width: 1920, height: 1050 },
        profileCode: "0244",
        explicitProfileMonitor: false,
      });
      assert.equal(r2.preservedPrimaryMonitor, true);
      assert.equal(readJson(pf).browser.window_placement.work_area_left, 0);
      assert.equal(readJson(pf).browser.window_placement.left, 0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("applies Monitor 2 targetWorkArea for brand-new unpinned profiles without prior Monitor 1 placement", () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stealth-prefs-new-"));
    try {
      const r = markProfileChromeCleanExit(tmp, {
        targetWorkArea: { x: 1920, y: 0, width: 1920, height: 1050 },
        profileCode: "0244",
      });
      assert.equal(r.ok, true);
      assert.equal(r.preservedPrimaryMonitor, false);
      const pf = path.join(tmp, "Default", "Preferences");
      assert.equal(readJson(pf).browser.window_placement.work_area_left, 1920);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
