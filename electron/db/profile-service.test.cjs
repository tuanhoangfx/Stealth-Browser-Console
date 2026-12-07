const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
delete process.env.STEALTH_AGENT_SMOKE;
delete process.env.STEALTH_HEADLESS_SMOKE;
delete process.env.ANTIGRAVITY_AGENT;
delete process.env.CLAUDECODE;
delete process.env.CODEX_SANDBOX;
const { openDatabase, closeDatabase } = require("./init.cjs");
const profileService = require("./profile-service.cjs");

async function main() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "stealth-db-test-"));
  try {
    await openDatabase(tmpRoot);
    const created = profileService.createProfile({ name: "8802", note: "test" });
    if (!created?.id) throw new Error("createProfile failed");
    const listed = profileService.listProfiles();
    if (listed.length !== 1) throw new Error(`expected 1 profile, got ${listed.length}`);
    profileService.updateProfile(created.id, { status: "running" });
    const updated = profileService.getProfile(created.id);
    if (updated?.status !== "running") throw new Error("updateProfile failed");

    const withUrl = profileService.updateProfile(created.id, { startupUrl: "google.com" });
    if (withUrl?.startupUrl !== "https://google.com/") throw new Error("startupUrl coerce/save failed");
    const rejected = profileService.updateProfile(created.id, { startupUrl: "not a url!" });
    if (rejected?.startupUrl !== "https://google.com/") {
      throw new Error("invalid phrase should not overwrite startup URL");
    }
    const cleared = profileService.updateProfile(created.id, { startupUrl: "" });
    if (cleared?.startupUrl !== "https://www.google.com/") {
      throw new Error("empty startup should default to Google home");
    }
    const touched = profileService.touchLastOpened(created.id);
    if (!touched?.lastOpenedAt) throw new Error("touchLastOpened failed");
    const blank = profileService.updateProfile(created.id, { startupUrl: "about:blank" });
    if (blank?.startupUrl !== "about:blank") throw new Error("about:blank save failed");
    const intranet = profileService.updateProfile(created.id, { startupUrl: "check" });
    if (intranet?.startupUrl !== "http://check/") throw new Error("single-label host should coerce to http://check/");

    const local = profileService.createProfile({ name: "0012", proxy: "http://local:1", note: "local" });
    const foreignBundle = profileService.exportProfilesBundle();
    foreignBundle.profiles = [
      {
        ...foreignBundle.profiles[0],
        id: "foreign-uuid-not-local",
        name: "0012",
        proxy: "http://remote:9",
        note: "remote",
      },
    ];
    const byName = profileService.importProfilesBundle(foreignBundle, { merge: true, matchBy: "name" });
    if (byName.updated !== 1 || byName.imported !== 1) throw new Error("import by name should update existing");
    const merged = profileService.getProfile(local.id);
    if (merged?.id !== local.id) throw new Error("import by name must keep local UUID");
    if (merged?.proxy !== "http://remote:9" || merged?.note !== "remote") {
      throw new Error("import by name should merge metadata onto local profile");
    }

    foreignBundle.profiles[0].startupUrl = "https://example.com/login";
    foreignBundle.profiles[0].platform = "macos";
    foreignBundle.profiles[0].timezone = "America/Los_Angeles";
    const byName2 = profileService.importProfilesBundle(foreignBundle, { merge: true, matchBy: "name" });
    if (byName2.updated !== 1) throw new Error("import should update extended fields");
    const merged2 = profileService.getProfile(local.id);
    if (merged2?.startupUrl !== "https://example.com/login" || merged2?.platform !== "macos") {
      throw new Error("import should merge startupUrl and platform");
    }

    profileService.insertRun({
      id: "run-1",
      profileId: created.id,
      workflow: "open-url",
      targetUrl: "https://example.com",
      status: "success",
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs: 100,
      logsJson: "[]"
    });
    const runs = profileService.listRuns(10);
    if (runs.length !== 1) throw new Error("insertRun/listRuns failed");

    profileService.setProfileStatus(created.id, "running");
    profileService.setProfileStatus(created.id, "closed", { reason: "window-closed" });
    profileService.updateProfile(created.id, { note: "event-test" });
    const events = profileService.listProfileEvents(created.id, 20);
    if (events.length < 3) throw new Error(`profile_events expected >=3, got ${events.length}`);
    const closeEv = events.find((e) => e.eventType === "close");
    if (!closeEv?.message?.includes("window-closed")) {
      throw new Error(`close reason missing in message: ${closeEv?.message}`);
    }
    if (profileService.formatProfileStatusMessage("closed", "profile_close") !== "Profile closed (profile_close)") {
      throw new Error("formatProfileStatusMessage failed");
    }

    const fpNoise = profileService.createProfile({ name: "0448", note: "fp-noise" });
    profileService.updateProfile(fpNoise.id, { fingerprintSeed: 1231477890 });
    const exact = profileService.createProfile({ name: "1477", note: "exact" });
    const page = profileService.listProfilesPage({ search: "1477", limit: 50 });
    const names = page.profiles.map((p) => p.name);
    if (!names.includes("1477") || names.includes("0448")) {
      throw new Error(`numeric search expected only 1477, got: ${names.join(", ")}`);
    }

    const bulkByNames = profileService.createProfilesBulkByNames({
      names: ["0009", "0011", "0009", "2211", "0022"],
      defaults: { note: "bulk" },
    });
    if (bulkByNames.created !== 4 || bulkByNames.skippedExisting !== 0 || bulkByNames.duplicateInput !== 1) {
      throw new Error(`bulk create by names unexpected summary: ${JSON.stringify(bulkByNames)}`);
    }

    profileService.createProfile({ name: "0015", note: "existing-code" });
    const bulkByRange = profileService.createProfilesBulkByRange({
      start: 9,
      end: 16,
      pad: 4,
      defaults: { note: "range" },
    });
    if (bulkByRange.createdNames.includes("0015") || bulkByRange.createdNames.includes("0011")) {
      throw new Error(`bulk range should skip existing numeric codes: ${bulkByRange.createdNames.join(", ")}`);
    }
    if (!bulkByRange.createdNames.includes("0016")) {
      throw new Error(`bulk range should create 0016, got: ${bulkByRange.createdNames.join(", ")}`);
    }

    const staticProf = profileService.createProfile({ name: "0099", proxy: "http://static:8080", staticIp: true });
    if (staticProf?.staticIp !== true) {
      throw new Error(`expected staticIp=true on create, got ${staticProf?.staticIp}`);
    }
    const closedStatic = profileService.setProfileStatus(staticProf.id, "closed", { reason: "test-close-static" });
    if (closedStatic?.proxy !== "http://static:8080") {
      throw new Error(`expected staticIp=true profile to keep proxy on close, got ${closedStatic?.proxy}`);
    }
    const unpinnedProf = profileService.updateProfile(staticProf.id, {
      staticIp: false,
      proxy: "surfshark://HK",
      timezone: "Asia/Hong_Kong",
      locale: "zh-HK",
    });
    if (unpinnedProf?.staticIp !== false) {
      throw new Error(`expected staticIp=false after update, got ${unpinnedProf?.staticIp}`);
    }
    const closedUnpinned = profileService.setProfileStatus(staticProf.id, "closed", { reason: "test-close-unpinned" });
    if (closedUnpinned?.proxy !== "" || closedUnpinned?.timezone !== "" || closedUnpinned?.locale !== "") {
      throw new Error(
        `expected staticIp=false profile to reset proxy/timezone/locale to Local IP on close, got ${JSON.stringify(closedUnpinned)}`,
      );
    }
    profileService.updateProfile(staticProf.id, {
      proxy: "http://127.0.0.1:54321",
      staticIp: true,
      timezone: "Asia/Hong_Kong",
      locale: "zh-HK",
    });
    const swept = profileService.sweepUnpinnedClosedProfileProxies();
    if (swept < 1) {
      throw new Error(`expected sweepUnpinnedClosedProfileProxies to clean ephemeral 127.0.0.1 proxy, got ${swept}`);
    }
    const afterSweep = profileService.getProfile(staticProf.id);
    if (
      afterSweep?.proxy !== "" ||
      afterSweep?.staticIp !== false ||
      afterSweep?.timezone !== "" ||
      afterSweep?.locale !== ""
    ) {
      throw new Error(`expected swept ephemeral proxy to reset to Local IP, got ${JSON.stringify(afterSweep)}`);
    }

    // Explicit headless=false must never be tagged Headless by recent headless map or agent smoke env
    const p8000 = profileService.createProfile({ name: "8000", headless: false });
    const prevRecent = globalThis.__STEALTH_RECENT_HEADLESS_PROFILE_IDS__;
    const prevSmokeEnv = process.env.STEALTH_AGENT_SMOKE;
    try {
      globalThis.__STEALTH_RECENT_HEADLESS_PROFILE_IDS__ = new Map([[p8000.id, Date.now()]]);
      process.env.STEALTH_AGENT_SMOKE = "1";
      profileService.setProfileStatus(p8000.id, "running", { headless: false });
      const ev8000 = profileService.listProfileEvents(p8000.id, 5);
      const launch8000 = ev8000.find((e) => e.eventType === "launch");
      if (!launch8000 || /Headless|👻/i.test(launch8000.message || "")) {
        throw new Error(`explicit headless=false launch mislabeled: ${launch8000?.message}`);
      }
    } finally {
      globalThis.__STEALTH_RECENT_HEADLESS_PROFILE_IDS__ = prevRecent;
      if (prevSmokeEnv === undefined) delete process.env.STEALTH_AGENT_SMOKE;
      else process.env.STEALTH_AGENT_SMOKE = prevSmokeEnv;
    }

    // Reset to defaults must also restore startup_url to https://www.google.com/ and skip 8xxx on mass reset
    const customUrlProf = profileService.createProfile({
      name: "0188",
      proxy: "http://1.2.3.4:8080",
      staticIp: true,
      startupUrl: "https://www.instagram.com/",
      extensionOverrides: { surfshark: true },
    });
    const resetRes = profileService.bulkUpdateProfiles([customUrlProf.id], { resetToDefaults: true });
    if (resetRes.count !== 1) throw new Error(`expected reset count=1, got ${resetRes.count}`);
    const afterReset = profileService.getProfile(customUrlProf.id);
    if (
      afterReset?.startupUrl !== "https://www.google.com/" ||
      afterReset?.proxy !== "" ||
      afterReset?.staticIp !== false ||
      Object.keys(afterReset?.extensionOverrides || {}).length !== 0
    ) {
      throw new Error(`expected resetToDefaults to restore google.com & clear overrides, got ${JSON.stringify(afterReset)}`);
    }
    profileService.updateProfile(p8000.id, { startupUrl: "https://custom.customer.example/" });
    profileService.bulkUpdateProfiles([], { resetToDefaults: true });
    if (profileService.getProfile(p8000.id)?.startupUrl !== "https://custom.customer.example/") {
      throw new Error("mass resetToDefaults with empty ids must not touch customer 8xxx profiles");
    }

    console.log("profile-service.test: ok");
  } finally {
    closeDatabase();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
