"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  resolveCookieTransferEcosystem,
  transferServiceCookiesBetweenProfiles,
} = require("./profile-cookie-transfer.cjs");

function buildMockDeps(overrides = {}) {
  const profileMap = {
    "0555": { id: "uuid-0555", name: "0555" },
    "0814": { id: "uuid-0814", name: "0814" },
  };
  return {
    profileService: {
      resolveProfileForLaunch: ({ name }) => profileMap[name] || null,
    },
    userDataRoot: "D:\\StealthBrowser",
    runningById: new Map(),
    extractCookiesImpl: () => ({
      ok: true,
      cookies: [
        { domain: ".google.com", name: "SID", value: "sid-val", path: "/", secure: true },
        { domain: ".google.com", name: "__Secure-1PSID", value: "psid-val", path: "/", secure: true },
        { domain: ".facebook.com", name: "c_user", value: "10001", path: "/", secure: true },
        { domain: "login.live.com", name: "RPSSecAuth", value: "ms-auth", path: "/", secure: true },
      ],
    }),
    injectCookiesImpl: (_dir, cookies) => ({ injectedCount: cookies.length }),
    ...overrides,
  };
}

describe("profile-cookie-transfer", () => {
  it("resolves google vs microsoft ecosystems cleanly", () => {
    assert.equal(resolveCookieTransferEcosystem("Gmail"), "google");
    assert.equal(resolveCookieTransferEcosystem("Google One"), "google");
    assert.equal(resolveCookieTransferEcosystem("Outlook"), "microsoft");
  });

  it("refuses and skips when source profile is open in User Headed mode", () => {
    let injectedCalled = false;
    const runningById = new Map([
      ["uuid-0555", { id: "uuid-0555", headless: false, userInteractiveHeaded: true }],
    ]);
    const res = transferServiceCookiesBetweenProfiles({
      ...buildMockDeps({
        runningById,
        injectCookiesImpl: () => {
          injectedCalled = true;
          return { injectedCount: 1 };
        },
      }),
      fromBrowser: "555",
      toBrowser: "0814",
      service: "Gmail",
    });
    assert.equal(res.ok, false);
    assert.equal(res.skipped, true);
    assert.equal(res.code, "source_profile_user_headed");
    assert.equal(injectedCalled, false);
  });

  it("blocks customer 8xxx profiles", () => {
    const res = transferServiceCookiesBetweenProfiles({
      ...buildMockDeps(),
      fromBrowser: "0555",
      toBrowser: "8109",
      service: "Gmail",
    });
    assert.equal(res.ok, false);
    assert.equal(res.code, "customer_8xxx_forbidden");
  });

  it("transfers only Google-ecosystem cookies and requires Google auth proof", () => {
    let capturedCookies = [];
    const res = transferServiceCookiesBetweenProfiles({
      ...buildMockDeps({
        injectCookiesImpl: (_dir, cookies) => {
          capturedCookies = cookies;
          return { injectedCount: cookies.length };
        },
      }),
      fromBrowser: "0555",
      toBrowser: "0814",
      service: "Google One",
      expectedAccount: "user@gmail.com",
    });
    assert.equal(res.ok, true);
    assert.equal(res.transferredCount, 2);
    assert.deepEqual(
      capturedCookies.map((c) => c.name),
      ["SID", "__Secure-1PSID"],
    );
  });

  it("skips cleanly when source profile lacks Google auth proof cookies", () => {
    const res = transferServiceCookiesBetweenProfiles({
      ...buildMockDeps({
        extractCookiesImpl: () => ({
          ok: true,
          cookies: [{ domain: ".google.com", name: "NID", value: "nid-only", path: "/" }],
        }),
      }),
      fromBrowser: "0555",
      toBrowser: "0814",
      service: "Gmail",
    });
    assert.equal(res.ok, false);
    assert.equal(res.skipped, true);
    assert.equal(res.code, "no_source_google_auth_cookies");
  });
});
