"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isCustomer8xxxCode,
  resolveCustomer8xxxCodeFromToken,
  detectCustomer8xxxHttpViolation,
} = require("./customer-8xxx-http-guard.cjs");

const fakeProfileService = {
  getProfile(id) {
    if (id === "uuid-8109") return { id: "uuid-8109", name: "8109" };
    if (id === "uuid-0408") return { id: "uuid-0408", name: "0408" };
    return null;
  },
  findProfileByName(name) {
    if (name === "8109") return { id: "uuid-8109", name: "8109" };
    if (name === "0408") return { id: "uuid-0408", name: "0408" };
    return null;
  },
};

test("isCustomer8xxxCode and resolveCustomer8xxxCodeFromToken detect 8000-8999 accurately", () => {
  assert.equal(isCustomer8xxxCode("8000"), "8000");
  assert.equal(isCustomer8xxxCode("#8999"), "8999");
  assert.equal(isCustomer8xxxCode("8109-pwa"), "8109");
  assert.equal(isCustomer8xxxCode("0800"), "");
  assert.equal(isCustomer8xxxCode("7999"), "");
  assert.equal(isCustomer8xxxCode("9000"), "");
  assert.equal(resolveCustomer8xxxCodeFromToken("uuid-8109", fakeProfileService), "8109");
  assert.equal(resolveCustomer8xxxCodeFromToken("uuid-0408", fakeProfileService), "");
  assert.equal(resolveCustomer8xxxCodeFromToken("reset-defaults", fakeProfileService), "");
});

test("detectCustomer8xxxHttpViolation blocks launch, close, cdp, open-url, patch, jobs, and range overlaps on 8xxx", () => {
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "profiles.launch" },
      { urlPath: "/api/profiles/uuid-8109/launch", params: [null, "uuid-8109"], body: {} },
      fakeProfileService,
    ),
    "8109",
  );
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "profiles.cdp" },
      { urlPath: "/api/profiles/8005/cdp", params: [null, "8005"], body: {} },
      fakeProfileService,
    ),
    "8005",
  );
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "automation.open-url" },
      { pathname: "/api/automation/open-url", body: { profileId: "uuid-8109", targetUrl: "https://google.com" } },
      fakeProfileService,
    ),
    "8109",
  );
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "profiles.reset-defaults" },
      { pathname: "/api/profiles/reset-defaults", body: { ids: ["uuid-0408", "uuid-8109"] } },
      fakeProfileService,
    ),
    "8109",
  );
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "jobs.enqueue" },
      { pathname: "/api/jobs", body: { type: "open-url", payload: { profile_name: "8250" } } },
      fakeProfileService,
    ),
    "8250",
  );
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "profiles.ensure-agent-pool" },
      { pathname: "/api/profiles/ensure-agent-pool", body: { rangeStart: 7990, rangeEnd: 8010 } },
      fakeProfileService,
    ),
    "8000-8010",
  );
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "profiles.list" },
      { pathname: "/api/profiles", query: new URLSearchParams("code=8109") },
      fakeProfileService,
    ),
    "8109",
  );

  // Non-8xxx profiles and global list endpoints pass cleanly
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "profiles.launch" },
      { pathname: "/api/profiles/uuid-0408/launch", params: [null, "uuid-0408"], body: {} },
      fakeProfileService,
    ),
    "",
  );
  assert.equal(
    detectCustomer8xxxHttpViolation(
      { id: "profiles.list" },
      { pathname: "/api/profiles", query: new URLSearchParams("limit=100") },
      fakeProfileService,
    ),
    "",
  );
});
