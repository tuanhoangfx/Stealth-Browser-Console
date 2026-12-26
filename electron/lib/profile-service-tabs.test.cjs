"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  listProfileBoundServiceTabs,
  openProfileServiceTab,
  parseServicesFromProfileNote,
} = require("./profile-service-tabs.cjs");

test("listProfileBoundServiceTabs merges vault, note, and cookie auth flags across normal and 8xxx profiles", async () => {
  const buyerRes = await listProfileBoundServiceTabs({
    browserCode: "8012",
    queryVaultFn: async () => [
      { id: "b1", service: "Google One", account: "buyer@gmail.com", status: "active", stealth_snapshot: { status: "logged_in" } },
    ],
  });
  assert.equal(buyerRes.ok, true);
  assert.equal(buyerRes.services.length > 0, true);
  assert.equal(buyerRes.services.some((s) => s.key === "google_one" || s.key === "gmail"), true);

  const res = await listProfileBoundServiceTabs({
    browserCode: "0348",
    profileNote: "[IG+Threads Warmed] @suabeo99451 · Avatar=Yes",
    cookieAuthFlags: { hasGoogleAuth: true, hasFacebookAuth: false },
    queryVaultFn: async () => [
      { id: "1", service: "Instagram", account: "suabeo99451", status: "active", stealth_snapshot: { status: "logged_in" } },
      { id: "2", service: "Claude", account: "suabeo@infi28.com", status: "active", stealth_snapshot: { status: "unknown" } },
    ],
  });

  assert.equal(res.ok, true);
  assert.deepEqual(
    res.services.map((s) => s.key),
    ["gmail", "instagram", "threads", "claude"],
  );
  const ig = res.services.find((s) => s.key === "instagram");
  assert.equal(ig.loggedIn, true);
  assert.equal(ig.account, "suabeo99451");
  assert.equal(ig.targetUrl, "https://www.instagram.com/");
  const gmail = res.services.find((s) => s.key === "gmail");
  assert.equal(gmail.loggedIn, true);

  const challengedG1 = await listProfileBoundServiceTabs({
    browserCode: "0085",
    queryVaultFn: async () => [
      { id: "g1", service: "Google One", account: "huynhhienyb@gmail.com", status: "checkpoint_qr", stealth_snapshot: { status: "quarantined_sms" } },
    ],
  });
  const g1Tab = challengedG1.services.find((s) => s.key === "google_one");
  assert.ok(g1Tab);
  assert.match(g1Tab.targetUrl, /^https:\/\/accounts\.google\.com\/ServiceLogin\?/);
  assert.match(g1Tab.targetUrl, /e0002_email=huynhhienyb%40gmail\.com/);
});

test("parseServicesFromProfileNote extracts bracketed service tags cleanly", () => {
  const parsed = parseServicesFromProfileNote(
    "[Facebook] 61597009807953 · Name: Mimi\n[Instagram] chau_dangan97588 · [vpn:US]",
  );
  assert.deepEqual(parsed, [
    { service: "Facebook", account: "61597009807953" },
    { service: "Instagram", account: "chau_dangan97588" },
  ]);
});

test("openProfileServiceTab opens foreground tab without mutating profile startupUrl", async () => {
  const profileRow = {
    id: "prof-0348",
    name: "0348",
    startupUrl: "https://www.google.com/",
    status: "running",
  };
  let gotoUrl = "";
  let focusedId = "";
  const events = [];
  const fakePage = {
    isClosed: () => false,
    url: () => "https://www.google.com/",
    bringToFront: async () => {},
    goto: async (u) => {
      gotoUrl = u;
    },
  };
  let newPageCreated = false;
  const fakeContext = {
    pages: () => [fakePage],
    newPage: async () => {
      newPageCreated = true;
      return {
        isClosed: () => false,
        url: () => "about:blank",
        bringToFront: async () => {},
        goto: async (u) => {
          gotoUrl = u;
        },
      };
    },
  };
  const out = await openProfileServiceTab(
    {
      profileService: {
        resolveProfileForLaunch: () => profileRow,
        getProfile: () => profileRow,
        appendProfileEvent: (id, ev) => events.push({ id, ...ev }),
      },
      sessionManager: {
        isRunning: () => true,
        listRunning: () => [{ id: "prof-0348", headless: false }],
        isUserInteractiveSession: () => true,
        ensureConnectedContext: async () => fakeContext,
        getContext: () => fakeContext,
        focusProfile: async (id) => {
          focusedId = id;
        },
      },
    },
    {
      id: "prof-0348",
      name: "0348",
      targetUrl: "https://www.instagram.com/",
      serviceLabel: "Instagram",
    },
  );
  assert.equal(out.ok, true);
  assert.equal(out.mode, "new_tab");
  assert.equal(newPageCreated, true);
  assert.equal(gotoUrl, "https://www.instagram.com/");
  assert.equal(focusedId, "prof-0348");
  assert.equal(profileRow.startupUrl, "https://www.google.com/");
  assert.equal(events.length, 1);
});
