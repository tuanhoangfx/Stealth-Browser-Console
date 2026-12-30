"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const {
  buildP0020RowSnapshotAndPatch,
  mergePreserveNewerForwardingSnapshot,
  normalizeFacebookDobToDdMmYyyy,
  extractFacebookBirthdayFromAboutText,
} = require("./p0020-snapshot-builder.cjs");
const {
  canPropagatePasswordBetweenServices,
} = require("./service-cookie-matchers.cjs");
const {
  filterActivityTargetRowsOnProfile,
} = require("./session-activity-logs.cjs");

test("flags password_reverify_needed when cookie promotes incorrect_info without fresh password verification", () => {
  const { nextSnap, patchBody } = buildP0020RowSnapshotAndPatch({
    row: {
      id: "row-1",
      account: "user@gmail.com",
      status: "incorrect_info",
      note: "Google: Mật khẩu không chính xác (Wrong password on #0135)\nMember since Sep 2026",
      stealth_checked_at: "2026-11-15T10:00:00.000Z",
      stealth_cookies: [],
    },
    svc: "Gmail",
    svcLower: "gmail",
    code: "0135",
    profileId: "prof-1",
    source: "p0003_deferred_post_close",
    nowIso: "2026-11-15T13:50:00.000Z",
    match: { loggedIn: true, resultCode: "google_cookies", matchedNames: ["SID", "LSID"] },
    curSnap: {
      status: "not_logged_in",
      result_code: "wrong_password",
      checked_at: "2026-11-15T10:00:00.000Z",
      password_verified_at: "2026-11-09T21:52:16.348Z",
    },
    targetStatus: "logged_in",
    rowStatusLower: "incorrect_info",
    pairs: [],
    vaultEntryCookies: [],
    needsRowStatusPromotion: true,
    hasStaleChallengeNoteWhenLoggedIn: true,
    existingRowNote: "Google: Mật khẩu không chính xác (Wrong password on #0135)\nMember since Sep 2026",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });

  assert.equal(patchBody.status, "active");
  assert.equal("updated_at" in patchBody, false);
  assert.equal(nextSnap.password_reverify_needed, true);
  assert.equal(nextSnap.password_reverify_reason, "cookie_promoted_from_wrong_password");
  assert.equal(nextSnap.password_reverify_flagged_at, "2026-11-15T13:50:00.000Z");
  assert.match(patchBody.note, /Cookie sống nhưng mật khẩu DB chưa xác minh lại/);
  assert.match(patchBody.note, /Member since Sep 2026/);
});

test("clears password_reverify_needed once password_verified_at is newer than flagged timestamp", () => {
  const { nextSnap, patchBody } = buildP0020RowSnapshotAndPatch({
    row: {
      id: "row-1",
      account: "user@gmail.com",
      status: "active",
      note: "⚠️ Cookie sống nhưng mật khẩu DB chưa xác minh lại — cần kiểm tra/đổi pass\nMember since Sep 2026",
      stealth_checked_at: "2026-11-15T13:50:00.000Z",
      stealth_cookies: [],
    },
    svc: "Gmail",
    svcLower: "gmail",
    code: "0135",
    profileId: "prof-1",
    source: "p0003_live_nav",
    nowIso: "2026-11-15T14:05:00.000Z",
    match: { loggedIn: true, resultCode: "google_cookies", matchedNames: ["SID", "LSID"] },
    curSnap: {
      status: "logged_in",
      result_code: "google_cookies",
      checked_at: "2026-11-15T13:50:00.000Z",
      password_reverify_needed: true,
      password_reverify_reason: "cookie_promoted_from_wrong_password",
      password_reverify_flagged_at: "2026-11-15T13:50:00.000Z",
      password_verified_at: "2026-11-15T14:00:00.000Z",
      password_verified_method: "manual_ui",
    },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "⚠️ Cookie sống nhưng mật khẩu DB chưa xác minh lại — cần kiểm tra/đổi pass\nMember since Sep 2026",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });

  assert.equal(nextSnap.password_reverify_needed, undefined);
  assert.equal(nextSnap.password_reverify_reason, undefined);
  assert.equal(nextSnap.password_reverify_flagged_at, undefined);
  assert.equal("updated_at" in patchBody, false);
  assert.doesNotMatch(patchBody.note, /Cookie sống nhưng mật khẩu DB/);
  assert.match(patchBody.note, /Member since Sep 2026/);
});

test("does not re-flag password_reverify_needed on active logged_in row when historical wrong-password note lingers after password_verified_at", () => {
  const { nextSnap, patchBody } = buildP0020RowSnapshotAndPatch({
    row: {
      id: "row-q1c88",
      account: "q1c88@outlook.com",
      status: "active",
      note: "📅 18/12/26 : ❌ Outlook rejected credentials during Auto-Login (wrong password on #0288)",
      stealth_checked_at: "2026-12-26T10:34:28.161Z",
      stealth_cookies: [],
    },
    svc: "Outlook",
    svcLower: "outlook",
    code: "0288",
    profileId: "prof-0288",
    source: "p0003_live_nav:outlook",
    nowIso: "2026-12-26T10:53:11.544Z",
    match: { loggedIn: true, resultCode: "outlook_cookies", matchedNames: ["RPSSecAuth"] },
    curSnap: {
      status: "logged_in",
      result_code: "outlook_cookies",
      checked_at: "2026-12-26T10:34:28.161Z",
      password_verified_at: "2026-12-26T10:28:23.433Z",
    },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote:
      "📅 18/12/26 : ❌ Outlook rejected credentials during Auto-Login (wrong password on #0288)",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });

  assert.equal(nextSnap.password_reverify_needed, undefined);
  assert.equal(patchBody.note, "");
});

test("clears stale skip_web_reconcile, cooldown_*, and oauth_only_web_changed when Google row promotes to logged_in", () => {
  const { nextSnap, patchBody } = buildP0020RowSnapshotAndPatch({
    row: {
      id: "row-1109",
      account: "flyff.bel13@gmail.com",
      status: "checkpoint_qr",
      note: "",
      stealth_cookies: [],
    },
    svc: "Gmail",
    svcLower: "gmail",
    code: "1109",
    profileId: "prof-1109",
    source: "p0003_live_nav",
    nowIso: "2026-12-04T10:15:00.000Z",
    match: { loggedIn: true, resultCode: "google_cookies", matchedNames: ["SID", "__Secure-1PSID"] },
    curSnap: {
      status: "quarantined_sms",
      result_code: "checkpoint_qr",
      skip_web_reconcile: true,
      sms_quarantined: true,
      auto_unlock_exhausted: true,
      cooldown_until: "2026-12-01T10:28:46.290Z",
      cooldown_tier: 1,
      cooldown_hours: 1,
      last_cooldown_reason: "incorrect_info",
      cockpit_auth_mode: "oauth_only_web_changed",
      ag_error_reason: "TOS_VIOLATION",
    },
    targetStatus: "logged_in",
    rowStatusLower: "checkpoint_qr",
    pairs: [],
    vaultEntryCookies: [],
    needsRowStatusPromotion: true,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });

  assert.equal(patchBody.status, "active");
  assert.equal(nextSnap.status, "logged_in");
  assert.equal(nextSnap.skip_web_reconcile, false);
  assert.equal(nextSnap.sms_quarantined, undefined);
  assert.equal(nextSnap.auto_unlock_exhausted, undefined);
  assert.equal(nextSnap.cooldown_until, undefined);
  assert.equal(nextSnap.cooldown_tier, undefined);
  assert.equal(nextSnap.cooldown_hours, undefined);
  assert.equal(nextSnap.last_cooldown_reason, undefined);
  assert.equal(nextSnap.cockpit_auth_mode, undefined);
  assert.equal(nextSnap.ag_error_reason, "TOS_VIOLATION");
});

test("P0003 twofa_accounts REST/Supabase PATCH writers omit client batch-start updated_at", () => {
  const electronDir = path.resolve(__dirname, "..");
  const checks = [
    {
      rel: path.join("multiplatform-sync", "p0020-snapshot-builder.cjs"),
      anchor: "const patchBody = {",
      span: 320,
    },
    {
      rel: path.join("multiplatform-sync", "session-activity-logs.cjs"),
      anchor: "log_tip_at: at,",
      span: 160,
    },
    {
      rel: path.join("multiplatform-sync", "session-activity-logs.cjs"),
      anchor: "stealth_snapshot: nextSnap,\n            }),",
      span: 120,
    },
    {
      rel: path.join("multiplatform-sync", "p0020-fleet-healers.cjs"),
      anchor: "stealth_snapshot: nextSnap,\n            stealth_checked_at: nowIso,",
      span: 120,
    },
    {
      rel: "twofa-vault-bridge.cjs",
      anchor: "async function patchStealthSnapshotByAccountId",
      span: 520,
    },
    {
      rel: "twofa-vault-bridge.cjs",
      anchor: "async function patchMailAccountOutcome",
      span: 1700,
    },
    {
      rel: "billing-autofill-bridge.cjs",
      anchor: "async function syncChatGptPlusPlanByVerifiedEmail",
      span: 2400,
    },
  ];
  for (const { rel, anchor, span } of checks) {
    const src = fs.readFileSync(path.join(electronDir, rel), "utf8");
    const idx = src.indexOf(anchor);
    assert.notEqual(idx, -1, `missing anchor in ${rel}: ${anchor}`);
    const slice = src.slice(idx, idx + span);
    assert.equal(
      /\bupdated_at\s*:/.test(slice),
      false,
      `unexpected client updated_at property in ${rel}`,
    );
  }
});

test("mergePreserveNewerForwardingSnapshot preserves newer DB anti_spam_filter_enabled and forwarding fields across stale window close sync", () => {
  const staleNext = {
    source: "p0003_window_close_sync:elevenlabs",
    forwarding_mode: "permanent_gmail_server_side",
    forwarding_enabled: true,
    anti_spam_filter_enabled: false,
    forwarding_updated_at: "2026-11-17T11:24:20.471Z",
    pending_mail_forward: "c99@infi28.com",
  };
  const latestDb = {
    forwarding_mode: "permanent_gmail_server_side",
    forwarding_verified_server_side: true,
    forwarding_enabled: true,
    anti_spam_filter_enabled: true,
    anti_spam_filter_sentinel: "infi28_never_match_sentinel_999",
    forwarding_updated_at: "2026-11-17T11:26:36.434Z",
    forwarding_target: "c99@infi28.com",
  };
  const merged = mergePreserveNewerForwardingSnapshot(staleNext, latestDb);
  assert.equal(merged.anti_spam_filter_enabled, true);
  assert.equal(merged.anti_spam_filter_sentinel, "infi28_never_match_sentinel_999");
  assert.equal(merged.forwarding_updated_at, "2026-11-17T11:26:36.434Z");
  assert.equal(merged.source, "p0003_window_close_sync:elevenlabs");
  assert.equal("pending_mail_forward" in merged, false);
});

test("mergePreserveNewerForwardingSnapshot preserves google_recovery_email_verified and app_password even when forwarding_updated_at did not advance", () => {
  const closeSyncSnap = {
    source: "p0003_window_close_sync:gmail",
    forwarding_mode: "permanent_gmail_server_side",
    forwarding_enabled: true,
    anti_spam_filter_enabled: true,
    forwarding_updated_at: "2026-11-17T20:22:39.224Z",
  };
  const latestDb = {
    forwarding_mode: "permanent_gmail_server_side",
    forwarding_enabled: true,
    anti_spam_filter_enabled: true,
    forwarding_updated_at: "2026-11-17T20:22:39.224Z",
    google_recovery_email_verified: "c32@elixcard.com",
    google_recovery_email_verified_at: "2026-11-17T20:22:38.000Z",
    recovery_email_policy_unavailable: false,
    app_password: "abcd efgh ijkl mnop",
    imap_app_password: "abcdefghijklmnop",
    previous_password_backup: "oldPass@1",
  };
  const merged = mergePreserveNewerForwardingSnapshot(closeSyncSnap, latestDb);
  assert.equal(merged.google_recovery_email_verified, "c32@elixcard.com");
  assert.equal(merged.google_recovery_email_verified_at, "2026-11-17T20:22:38.000Z");
  assert.equal(merged.app_password, "abcd efgh ijkl mnop");
  assert.equal(merged.imap_app_password, "abcdefghijklmnop");
  assert.equal(merged.previous_password_backup, "oldPass@1");
  assert.equal(merged.source, "p0003_window_close_sync:gmail");
});

test("canPropagatePasswordBetweenServices keeps Google SSO (including Google Flow and Gmail Edu) isolated from Facebook, Muse, and ChatGPT", () => {
  assert.equal(canPropagatePasswordBetweenServices("Gmail", "Google One"), true);
  assert.equal(canPropagatePasswordBetweenServices("Gmail", "Google Flow"), true);
  assert.equal(canPropagatePasswordBetweenServices("Gmail", "Gmail Edu"), true);
  assert.equal(canPropagatePasswordBetweenServices("Gmail", "YouTube"), true);
  assert.equal(canPropagatePasswordBetweenServices("Facebook", "Gmail"), false);
  assert.equal(canPropagatePasswordBetweenServices("Muse", "Gmail"), false);
  assert.equal(canPropagatePasswordBetweenServices("Gmail", "Facebook"), false);
  assert.equal(canPropagatePasswordBetweenServices("ChatGPT", "Gmail"), false);
});

test("Facebook c_user auto-match never hijacks a row already assigned to another profile", () => {
  const syncSrc = fs.readFileSync(
    path.resolve(__dirname, "..", "stealth-multiplatform-sync.cjs"),
    "utf8",
  );
  const uidLookupIdx = syncSrc.indexOf("const fbUidUrl =");
  assert.notEqual(uidLookupIdx, -1, "missing Facebook c_user lookup in stealth-multiplatform-sync.cjs");
  const uidLookupSlice = syncSrc.slice(uidLookupIdx, uidLookupIdx + 900);
  assert.match(
    uidLookupSlice,
    /if\s*\(\s*!curBrowser\s*\|\|\s*curBrowser\.padStart\(4,\s*"0"\)\s*===\s*code\s*\)/,
    "Facebook c_user lookup must skip rows already assigned to a different browser profile",
  );

  const assignIdx = syncSrc.indexOf("const isFbLiveRebind =");
  assert.notEqual(assignIdx, -1, "missing isFbLiveRebind / needsBrowserAssignmentUpdate in stealth-multiplatform-sync.cjs");
  const assignSlice = syncSrc.slice(assignIdx, assignIdx + 850);
  assert.match(
    assignSlice,
    /svcLower\s*===\s*"facebook"\s*&&\s*hasVerifiedFacebookAuth[\s\S]*?match\.loggedIn\s*&&\s*\(!curRowBrowser\s*\|\|\s*isFbLiveRebind\)\s*&&/,
    "needsBrowserAssignmentUpdate must require !curRowBrowser across all non-Facebook services and gate isFbLiveRebind strictly to Facebook verified auth",
  );
});

test("normalizeFacebookDobToDdMmYyyy converts unambiguous dates and preserves ambiguous D/M vs M/D dates", () => {
  assert.equal(normalizeFacebookDobToDdMmYyyy("1998-09-18"), "18/09/1998");
  assert.equal(normalizeFacebookDobToDdMmYyyy("1/25/01"), "25/01/2001");
  assert.equal(normalizeFacebookDobToDdMmYyyy("25/1/1995"), "25/01/1995");
  assert.equal(normalizeFacebookDobToDdMmYyyy("5.5.1993"), "05/05/1993");
  assert.equal(normalizeFacebookDobToDdMmYyyy("17/11/1995"), "17/11/1995");
  // Ambiguous short date must remain untouched rather than guessing DD/MM vs MM/DD
  assert.equal(normalizeFacebookDobToDdMmYyyy("1/11/92"), "1/11/92");
  // Reject impossible calendar day (Feb 30)
  assert.equal(normalizeFacebookDobToDdMmYyyy("1995-02-30"), "1995-02-30");

  const { patchBody } = buildP0020RowSnapshotAndPatch({
    row: {
      id: "row-fb-dob",
      account: "1001276236",
      status: "active",
      fb_dob: "1995-11-17",
      stealth_cookies: [],
    },
    svc: "Facebook",
    svcLower: "facebook",
    code: "0003",
    profileId: "prof-3",
    source: "p0003_live_nav",
    nowIso: "2026-11-21T06:00:00.000Z",
    match: { loggedIn: true, resultCode: "facebook_cookies", matchedNames: ["c_user", "xs"] },
    curSnap: { status: "logged_in", account: "1001276236" },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal(patchBody.fb_dob, "17/11/1995");
});

test("extractFacebookBirthdayFromAboutText parses VI and EN Facebook /me/about_contact_and_basic_info birthday blocks", () => {
  assert.equal(
    extractFacebookBirthdayFromAboutText("Thông tin cơ bản\n7 tháng 11\nNgày sinh\n1995\nNăm sinh"),
    "07/11/1995",
  );
  assert.equal(
    extractFacebookBirthdayFromAboutText("Basic info\nAugust 6, 1991\nBirthday\nMale"),
    "06/08/1991",
  );
  assert.equal(
    extractFacebookBirthdayFromAboutText("Basic info\n8 June\nBirthday\n1991\nBirth year"),
    "08/06/1991",
  );
  assert.equal(extractFacebookBirthdayFromAboutText("Basic info\nNovember 7\nBirthday\nFemale"), "");
});

test("buildP0020RowSnapshotAndPatch clears stale mail_checking = ❌ Skipped on active Gmail & non-Mail rows", () => {
  const { patchBody: activeMailPatch } = buildP0020RowSnapshotAndPatch({
    svc: "Gmail",
    svcLower: "gmail",
    match: {
      loggedIn: true,
      resultCode: "inbox_ok",
      matchedNames: ["SID", "HSID"],
      accountEmail: "th.moonlight143@gmail.com",
      note: "Verified Gmail inbox",
      evidence: "mail.google.com inbox active on #0030",
    },
    row: {
      id: "row-gmail-0030",
      service: "Gmail",
      account: "th.moonlight143@gmail.com",
      status: "active",
      mail_checking: "❌ Skipped",
      stealth_snapshot: { status: "logged_in", result_code: "inbox_ok" },
      stealth_cookies: [],
    },
    curSnap: { status: "logged_in", result_code: "inbox_ok" },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    code: "0030",
    profileId: "prof-0030",
    source: "p0003_live_nav:gmail",
    nowIso: "2026-11-21T11:50:00.000Z",
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal(activeMailPatch.mail_checking, "✅ Checked");

  const { patchBody: servicePatch } = buildP0020RowSnapshotAndPatch({
    svc: "Google One",
    svcLower: "google one",
    match: {
      loggedIn: true,
      resultCode: "google_cookies",
      matchedNames: ["SID", "HSID"],
      accountEmail: "th.moonlight143@gmail.com",
      note: "Logged in Google One",
      evidence: "one.google.com active",
    },
    row: {
      id: "row-g1-0030",
      service: "Google One",
      account: "th.moonlight143@gmail.com",
      status: "active",
      mail_checking: "❌ Skipped",
      stealth_snapshot: { status: "logged_in" },
      stealth_cookies: [],
    },
    curSnap: { status: "logged_in" },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    code: "0030",
    profileId: "prof-0030",
    source: "p0003_live_nav:google",
    nowIso: "2026-11-21T11:50:00.000Z",
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal(servicePatch.mail_checking, null);
});

test("preserves and saves canonical .google.com stealth_cookies for Google rows while rejecting regional ccTLD duplicates", () => {
  const { resolveServiceMatcher } = require("./service-cookie-matchers.cjs");
  const gmailMatcher = resolveServiceMatcher("Gmail");
  assert.equal(gmailMatcher.match(".google.com", "SID"), true);
  assert.equal(gmailMatcher.match("accounts.google.com", "__Secure-1PSID"), true);
  assert.equal(gmailMatcher.match(".google.com.vn", "SID"), false);
  assert.equal(gmailMatcher.match(".google.ar", "SAPISID"), false);

  const canonicalCookies = [
    { domain: ".google.com", name: "SID", value: "canon-sid-value-123456" },
    { domain: ".google.com", name: "SAPISID", value: "canon-sapisid-value-123456" },
  ];
  const mixedPairs = [
    ...canonicalCookies,
    { domain: ".google.com.vn", name: "SID", value: "vn-sid-value-999" },
    { domain: ".google.com.hk", name: "HSID", value: "hk-hsid-value-999" },
  ];

  // 1) Never wipes existing Google stealth_cookies to null when closing with empty pairs
  const { patchBody: preservePatch } = buildP0020RowSnapshotAndPatch({
    svc: "Google One",
    svcLower: "google one",
    match: { loggedIn: true, resultCode: "google_cookies", matchedNames: ["SID", "SAPISID"] },
    row: {
      id: "row-g1-0852",
      service: "Google One",
      account: "chino884@gmail.com",
      status: "active",
      stealth_snapshot: { status: "logged_in" },
      stealth_cookies: canonicalCookies,
    },
    curSnap: { status: "logged_in" },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    code: "0852",
    profileId: "prof-0852",
    source: "p0003_live_nav:google",
    nowIso: "2026-11-27T09:00:00.000Z",
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal("stealth_cookies" in preservePatch, false);

  // 2) Writes canonical .google.com cookies & cookie_telemetry when fresh pairs arrive (stripping .google.com.vn/.hk)
  const { nextSnap: freshSnap, patchBody: freshPatch } = buildP0020RowSnapshotAndPatch({
    svc: "Gmail",
    svcLower: "gmail",
    match: { loggedIn: true, resultCode: "google_cookies", matchedNames: ["SID", "SAPISID"] },
    row: {
      id: "row-gm-0004",
      service: "Gmail",
      account: "nguyenluongthaimkt@gmail.com",
      status: "active",
      stealth_snapshot: { status: "logged_in" },
      stealth_cookies: [{ domain: ".google.com.vn", name: "SID", value: "old-cctld-123" }],
    },
    curSnap: { status: "logged_in" },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: mixedPairs,
    vaultEntryCookies: [],
    code: "0004",
    profileId: "prof-0004",
    source: "p0003_live_nav:google",
    nowIso: "2026-11-27T09:05:00.000Z",
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: true,
    needsBrowserAssignmentUpdate: false,
  });
  assert.ok(Array.isArray(freshPatch.stealth_cookies));
  assert.equal(freshPatch.stealth_cookies.length, 2);
  assert.equal(freshPatch.stealth_cookies.every((c) => c.domain === ".google.com"), true);
  assert.equal(freshSnap.cookie_telemetry?.cookie_count, 2);
});

test("buildP0020RowSnapshotAndPatch refreshes CapCut Team Pro fields from verifiedCapcutSubscription", () => {
  const { nextSnap } = buildP0020RowSnapshotAndPatch({
    svc: "CapCut",
    svcLower: "capcut",
    match: { loggedIn: true, resultCode: "capcut_passport_account_info_api", matchedNames: ["sid_tt"] },
    row: {
      id: "row-cc-0201",
      service: "CapCut",
      account: "c0201@infi28.com",
      status: "active",
      stealth_snapshot: {
        status: "logged_in",
        is_vip: false,
        vip_source: 0,
        has_team_pro: false,
        capcut_space_id: "7673756557959528468",
      },
    },
    curSnap: {
      status: "logged_in",
      is_vip: false,
      vip_source: 0,
      has_team_pro: false,
      capcut_space_id: "7673756557959528468",
    },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    code: "0786",
    profileId: "prof-0786",
    source: "p0003_live_nav:capcut",
    nowIso: "2026-12-02T15:20:00.000Z",
    verifiedCapcutConnectsCount: 1,
    verifiedCapcutSubscription: {
      hasPersonalPro: false,
      hasTeamPro: true,
      isVip: true,
      vipSource: 11,
      probeSource: "team_pro",
      spaceId: "7577002716333948944",
      teamExpiresAt: "2027-01-02T09:01:44.000Z",
    },
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal(nextSnap.is_vip, true);
  assert.equal(nextSnap.vip_source, 11);
  assert.equal(nextSnap.has_team_pro, true);
  assert.equal(nextSnap.capcut_probe_source, "team_pro");
  assert.equal(nextSnap.capcut_space_id, "7577002716333948944");
  assert.equal(nextSnap.team_expires_at, "2027-01-02T09:01:44.000Z");
  assert.equal(nextSnap.capcut_team_expires_at, "2027-01-02T09:01:44.000Z");
  assert.equal(nextSnap.passport_connects_count, 1);
});

test("verifyRowPlatformAndAiSession & syncProfilePlatformsToP0020IfChanged never promote disable or deactivated ChatGPT rows to active on cookie-only or mismatch", async () => {
  const { syncProfilePlatformsToP0020IfChanged } = require("../stealth-multiplatform-sync.cjs");
  const patchedPayloads = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url || "");
    const method = String(init.method || "GET").toUpperCase();
    if (u.includes("/auth/v1/admin/users")) {
      return new Response(
        JSON.stringify({ users: [{ id: "u1", email: "czpgo@outlook.com" }] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (u.includes("/rest/v1/twofa_accounts") && method === "GET") {
      return new Response(
        JSON.stringify([
          {
            id: "5805426a-df75-415f-b04e-8ecbac14e085",
            service: "ChatGPT",
            browser: "0152",
            account: "c0152@infi28.com",
            status: "error",
            quota_status: "deactivated",
            note: "04/12/26 : [Warranty Live Probe 2026-12-04: chatgpt_account_deactivated]",
            stealth_snapshot: { status: "not_logged_in", result_code: "account_mismatch" },
            stealth_cookies: [],
          },
          {
            id: "row-cg-disable",
            service: "ChatGPT",
            browser: "0152",
            account: "disabled0152@infi28.com",
            status: "disable",
            note: "",
            stealth_snapshot: { status: "disabled", result_code: "account_disabled_banned" },
            stealth_cookies: [],
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (u.includes("chatgpt.com/api/auth/session")) {
      // Simulate Cloudflare 403 / unverified HTTP session while another account's cookie sits on disk
      return new Response("Just a moment...", { status: 403 });
    }
    if (u.includes("/rest/v1/twofa_accounts") && method === "PATCH") {
      patchedPayloads.push(JSON.parse(String(init.body || "{}")));
      return new Response("", { status: 204 });
    }
    return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const prevUrl = process.env.DATABOX_SUPABASE_URL;
  const prevKey = process.env.DATABOX_SUPABASE_SERVICE_ROLE;
  process.env.DATABOX_SUPABASE_URL = "https://mock.databox.local";
  process.env.DATABOX_SUPABASE_SERVICE_ROLE = "mock-service-role";
  try {
    await syncProfilePlatformsToP0020IfChanged({
      profileCode: "0152",
      profileId: "prof-0152",
      source: "p0003_live_nav",
      pairs: [
        { name: "__Secure-next-auth.session-token", value: "eyJ" + "a".repeat(520), domain: ".chatgpt.com", path: "/" },
      ],
    });
    for (const body of patchedPayloads) {
      assert.notEqual(body.status, "active", "Must never promote deactivated or disable ChatGPT rows to active");
    }
  } finally {
    globalThis.fetch = origFetch;
    if (prevUrl === undefined) delete process.env.DATABOX_SUPABASE_URL;
    else process.env.DATABOX_SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.DATABOX_SUPABASE_SERVICE_ROLE;
    else process.env.DATABOX_SUPABASE_SERVICE_ROLE = prevKey;
  }
});

test("probeChatGptSessionAndMfaHttp & syncProfilePlatformsToP0020IfChanged reject HTTP 200 /api/auth/session when /mfa_info returns 401 token_revoked or deactivated", async () => {
  const { syncProfilePlatformsToP0020IfChanged } = require("../stealth-multiplatform-sync.cjs");
  const { probeChatGptSessionAndMfaHttp } = require("./p0020-row-verifier.cjs");
  const mockFetchRevoked = async (url) => {
    const u = String(url || "");
    if (u.includes("chatgpt.com/api/auth/session")) {
      return new Response(
        JSON.stringify({ user: { id: "user-4099", email: "qzx4099@outlook.com" }, accessToken: "tok-revoked" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (u.includes("chatgpt.com/backend-api/accounts/mfa_info")) {
      return new Response(JSON.stringify({ detail: { code: "token_revoked" } }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response("{}", { status: 200 });
  };
  const revokedRes = await probeChatGptSessionAndMfaHttp("__Secure-next-auth.session-token.0=abc", mockFetchRevoked);
  assert.equal(revokedRes?.ok, true);
  assert.equal(revokedRes?.loggedIn, false);
  assert.equal(revokedRes?.tokenRevoked, true);
  assert.equal(revokedRes?.resultCode, "SESSION_EXPIRED_OR_REVOKED");

  const origFetch = globalThis.fetch;
  const patchedPayloads = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url || "");
    const decoded = decodeURIComponent(u);
    const method = String(init.method || "GET").toUpperCase();
    if (u.includes("/auth/v1/admin/users")) {
      return new Response(
        JSON.stringify({ users: [{ id: "u1", email: "czpgo@outlook.com" }] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (u.includes("/rest/v1/twofa_accounts") && method === "GET") {
      if (decoded.includes("browser=in.") || decoded.includes("browser=eq.4099")) {
        return new Response(
          JSON.stringify([
            {
              id: "482f64e8-7724-4a4e-bc20-352fdf8fbb20",
              service: "ChatGPT",
              browser: "4099",
              account: "qzx4099@outlook.com",
              status: "active",
              note: "",
              stealth_snapshot: { status: "logged_in", logged_in: true, result_code: "chatgpt_api_auth_session", session_token: "old" },
              stealth_cookies: [],
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
    }
    if (u.includes("chatgpt.com/api/auth/session") || u.includes("chatgpt.com/backend-api/accounts/mfa_info")) {
      return mockFetchRevoked(url);
    }
    if (u.includes("/rest/v1/twofa_accounts") && method === "PATCH") {
      patchedPayloads.push(JSON.parse(String(init.body || "{}")));
      return new Response("", { status: 204 });
    }
    return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const prevUrl = process.env.DATABOX_SUPABASE_URL;
  const prevKey = process.env.DATABOX_SUPABASE_SERVICE_ROLE;
  process.env.DATABOX_SUPABASE_URL = "https://mock.databox.local";
  process.env.DATABOX_SUPABASE_SERVICE_ROLE = "mock-service-role";
  try {
    await syncProfilePlatformsToP0020IfChanged({
      userDataDir: "",
      profileCode: "4099",
      profileId: "prof-4099",
      source: "p0003_live_nav",
      liveCdp: true,
      cookiePairs: [
        { name: "__Secure-next-auth.session-token.0", value: "eyJ" + "b".repeat(520), domain: ".chatgpt.com", path: "/" },
      ],
    });
    assert.ok(patchedPayloads.length >= 1, "Expected PATCH demoting token_revoked ChatGPT row");
    const lastPatch = patchedPayloads[patchedPayloads.length - 1];
    assert.equal(lastPatch.stealth_snapshot?.logged_in, false);
    assert.equal(lastPatch.stealth_snapshot?.status, "not_logged_in");
    assert.equal(lastPatch.stealth_snapshot?.result_code, "SESSION_EXPIRED_OR_REVOKED");
  } finally {
    globalThis.fetch = origFetch;
    if (prevUrl === undefined) delete process.env.DATABOX_SUPABASE_URL;
    else process.env.DATABOX_SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.DATABOX_SUPABASE_SERVICE_ROLE;
    else process.env.DATABOX_SUPABASE_SERVICE_ROLE = prevKey;
  }
});

test("buildP0020RowSnapshotAndPatch prunes stale needs_password_standardization on terminal or already-standardized rows", () => {
  const stdBuilt = buildP0020RowSnapshotAndPatch({
    row: {
      id: "ig-std-1",
      service: "Instagram",
      account: "emily.hoang96575",
      password: "openAB@2",
      status: "active",
      stealth_snapshot: { needs_password_standardization: true },
    },
    svc: "Instagram",
    svcLower: "instagram",
    code: "0293",
    profileId: "p-0293",
    source: "p0003_window_close_sync",
    nowIso: "2026-12-14T04:15:00.000Z",
    match: { loggedIn: false, resultCode: "login_page", matchedNames: [] },
    curSnap: { needs_password_standardization: true },
    targetStatus: "not_logged_in",
    fbForcedOverride: null,
    gcpLiveRestriction: null,
    targetGcpStatus: null,
    targetMailCloud: null,
    isLiveWindow: false,
    cleanDebugPort: null,
    rowStatusLower: "active",
    gmailRestriction54Lifted: false,
    rowRestrictionAppliesToService: false,
    pairs: [],
    vaultEntryCookies: [],
    aiUidSpec: null,
    verifiedAiServerUid: null,
    verifiedAiMethod: null,
    verifiedElevenLabsOnboarding: null,
    verifiedCapcutConnectsCount: null,
    verifiedCapcutSubscription: null,
    cachedGoogleHttpVerify: null,
    cachedMicrosoftHttpVerify: null,
    hasVerifiedGoogleLiveTab: false,
    hasVerifiedFacebookAuth: false,
    hasVerifiedTikTokAuth: false,
    cachedTikTokHttpVerify: null,
    hasVerifiedTwitterAuth: false,
    cachedTwitterHttpVerify: null,
    hasVerifiedInstagramAuth: false,
    cachedInstagramHttpVerify: null,
    hasVerifiedThreadsAuth: false,
    cachedThreadsHttpVerify: null,
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal("needs_password_standardization" in stdBuilt.nextSnap, false);

  const terminalBuilt = buildP0020RowSnapshotAndPatch({
    row: {
      id: "th-app-1",
      service: "Threads",
      account: "olivia_miller99140",
      password: "OldPassword!1",
      status: "appeal",
      stealth_snapshot: { needs_password_standardization: true },
    },
    svc: "Threads",
    svcLower: "threads",
    code: "0167",
    profileId: "p-0167",
    source: "p0003_window_close_sync",
    nowIso: "2026-12-14T04:15:00.000Z",
    match: { loggedIn: false, resultCode: "login_page", matchedNames: [] },
    curSnap: { needs_password_standardization: true },
    targetStatus: "challenged",
    fbForcedOverride: null,
    gcpLiveRestriction: null,
    targetGcpStatus: null,
    targetMailCloud: null,
    isLiveWindow: false,
    cleanDebugPort: null,
    rowStatusLower: "appeal",
    gmailRestriction54Lifted: false,
    rowRestrictionAppliesToService: false,
    pairs: [],
    vaultEntryCookies: [],
    aiUidSpec: null,
    verifiedAiServerUid: null,
    verifiedAiMethod: null,
    verifiedElevenLabsOnboarding: null,
    verifiedCapcutConnectsCount: null,
    verifiedCapcutSubscription: null,
    cachedGoogleHttpVerify: null,
    cachedMicrosoftHttpVerify: null,
    hasVerifiedGoogleLiveTab: false,
    hasVerifiedFacebookAuth: false,
    hasVerifiedTikTokAuth: false,
    cachedTikTokHttpVerify: null,
    hasVerifiedTwitterAuth: false,
    cachedTwitterHttpVerify: null,
    hasVerifiedInstagramAuth: false,
    cachedInstagramHttpVerify: null,
    hasVerifiedThreadsAuth: false,
    cachedThreadsHttpVerify: null,
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal("needs_password_standardization" in terminalBuilt.nextSnap, false);
});

test("Proposal 1 (CS00922/timofutbol RCA): hasPlanDowngradeErrorLock blocks Free/unhealthy error rows from promoting back to active", () => {
  const { hasPlanDowngradeErrorLock, shouldPreserveChallengedState } = require("./p0020-snapshot-builder.cjs");
  const claudeFreeErrorRow = {
    id: "bd732444-6a1c-4d17-ae6e-d38e2bfa2131",
    service: "Claude",
    account: "timofutbol@gmail.com",
    status: "error",
    plan_package: null,
    note: "[Auto-Care Live Probe 2026-12-14: claude_downgraded_free]",
    quota_snapshot: {
      platform: "claude",
      planStatus: "Free",
      liveProbeHealthy: false,
      liveProbeReason: "claude_downgraded_free",
    },
    stealth_snapshot: {
      status: "logged_in",
      ai_workspace: { plan: "Free", isPaid: false },
    },
  };
  assert.equal(hasPlanDowngradeErrorLock(claudeFreeErrorRow, "claude"), true);
  assert.equal(shouldPreserveChallengedState(claudeFreeErrorRow, true, {}), true);

  const built = buildP0020RowSnapshotAndPatch({
    row: claudeFreeErrorRow,
    svc: "Claude",
    svcLower: "claude",
    code: "0166",
    profileId: "prof-166",
    source: "p0003_deferred_post_close",
    nowIso: "2026-12-14T10:13:11.763Z",
    match: { loggedIn: true, resultCode: "claude_api_organizations", matchedNames: ["sessionKey"] },
    curSnap: claudeFreeErrorRow.stealth_snapshot,
    targetStatus: "logged_in",
    rowStatusLower: "error",
    pairs: [],
    vaultEntryCookies: [],
    needsRowStatusPromotion: true,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: claudeFreeErrorRow.note,
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal("status" in built.patchBody, false);

  const paidHealthyRow = {
    ...claudeFreeErrorRow,
    status: "error",
    plan_package: "Claude Pro 1m",
    note: "01/12/26 : 💎 Plan - Claude Pro 1m",
    quota_snapshot: { platform: "claude", planStatus: "Active", liveProbeHealthy: true },
    stealth_snapshot: { status: "logged_in", ai_workspace: { plan: "Pro", isPaid: true } },
  };
  assert.equal(hasPlanDowngradeErrorLock(paidHealthyRow, "claude"), false);

  const paidHealthyWithStaleProbeNote = {
    ...paidHealthyRow,
    note: "[Auto-Care Live Probe 2026-12-14: claude_downgraded_free]\n01/12/26 : 💎 Plan - Claude Pro 1m",
  };
  assert.equal(hasPlanDowngradeErrorLock(paidHealthyWithStaleProbeNote, "claude"), false);
});

test("Claude /restricted open appeal detection (pankhurstborelli65 #0902): promotes check_mail/disable -> appeal with TS ref & preserves recovery proof keys", async () => {
  const { verifyClaudeCookiesLiveViaHttp } = require("./http-cookie-verifiers.cjs");
  const { mergePreserveNewerForwardingSnapshot } = require("./p0020-snapshot-builder.cjs");
  const fakeCookies = [{ name: "sessionKey", value: "sk-ant-sid01-testtoken123456789", domain: ".claude.ai" }];

  const openAppealRes = await verifyClaudeCookiesLiveViaHttp(fakeCookies, 3000, async (url) => {
    if (String(url).includes("/api/organizations")) {
      return {
        status: 403,
        ok: false,
        json: async () => ({ error: { details: { error_code: "account_banned" } } }),
      };
    }
    if (String(url).includes("/api/account/current_appeal")) {
      return {
        status: 200,
        ok: true,
        json: async () => ({ status: "open", created_at: "2026-12-15T11:02:25.326637Z" }),
      };
    }
    if (String(url).includes("/api/account/standing")) {
      return {
        status: 200,
        ok: true,
        json: async () => ({
          standing: "bad_standing",
          restored_by_appeal: false,
          ts_reference: "TS-01a25efb-f1b6-76fe-9104-211a98c3e97b",
        }),
      };
    }
    return { status: 404, ok: false, json: async () => null };
  });
  assert.equal(openAppealRes.appealSubmitted, true);
  assert.equal(openAppealRes.status, "challenged");
  assert.equal(openAppealRes.rowStatus, "appeal");
  assert.equal(openAppealRes.resultCode, "disabled_appeal_submitted");
  assert.equal(openAppealRes.tsReference, "TS-01a25efb-f1b6-76fe-9104-211a98c3e97b");

  const unappealedRes = await verifyClaudeCookiesLiveViaHttp(fakeCookies, 3000, async (url) => {
    if (String(url).includes("/api/organizations")) {
      return { status: 403, ok: false, json: async () => ({ error: { message: "account_banned" } }) };
    }
    return { status: 404, ok: false, json: async () => null };
  });
  assert.equal(unappealedRes.appealSubmitted, undefined);
  assert.equal(unappealedRes.status, "challenged");
  assert.equal(unappealedRes.rowStatus, "disable");
  assert.equal(unappealedRes.resultCode, "account_disabled_banned");

  for (const prevStatus of ["check_mail", "disable"]) {
    const row = {
      id: "8f62270b-38f5-4d7d-8509-e846ff646358",
      service: "Claude",
      account: "pankhurstborelli65@outlook.com",
      status: prevStatus,
      note: "08/12/26 : 💎 Plan - Claude Pro 1m",
      stealth_cookies: fakeCookies,
      stealth_snapshot: { status: "challenged", result_code: "login_page" },
    };
    const built = buildP0020RowSnapshotAndPatch({
      row,
      svc: "Claude",
      svcLower: "claude",
      code: "0902",
      profileId: "prof-0902",
      source: "p0003_live_window_sync",
      nowIso: "2026-12-15T11:08:00Z",
      match: { loggedIn: false, resultCode: openAppealRes.resultCode, matchedNames: [] },
      curSnap: row.stealth_snapshot,
      targetStatus: openAppealRes.status,
      fbForcedOverride: openAppealRes,
      rowStatusLower: prevStatus,
      pairs: [],
      vaultEntryCookies: fakeCookies,
      existingRowNote: row.note,
    });
    assert.equal(built.patchBody.status, "appeal");
    assert.equal(built.nextSnap.appeal_submitted, true);
    assert.equal(built.nextSnap.result_code, "disabled_appeal_submitted");
    assert.equal(built.nextSnap.appeal_reference, "TS-01a25efb-f1b6-76fe-9104-211a98c3e97b");
    assert.equal(built.nextSnap.specific_label, "disabled_appeal_submitted");
  }

  const rejectedAppealRes = await verifyClaudeCookiesLiveViaHttp(fakeCookies, 3000, async (url) => {
    if (String(url).includes("/api/organizations")) {
      return { status: 403, ok: false, json: async () => ({ error: { details: { error_code: "account_banned" } } }) };
    }
    if (String(url).includes("/api/account/current_appeal")) {
      return { status: 200, ok: true, json: async () => ({ status: "rejected" }) };
    }
    if (String(url).includes("/api/account/standing")) {
      return {
        status: 200,
        ok: true,
        json: async () => ({ standing: "bad_standing", restored_by_appeal: false, ts_reference: "TS-9999" }),
      };
    }
    return { status: 404, ok: false, json: async () => null };
  });
  assert.equal(rejectedAppealRes.appealRejected, true);
  assert.equal(rejectedAppealRes.rowStatus, "disable");
  assert.equal(rejectedAppealRes.resultCode, "appeal_rejected");

  const rejectedBuilt = buildP0020RowSnapshotAndPatch({
    row: {
      id: "8f62270b-38f5-4d7d-8509-e846ff646358",
      service: "Claude",
      account: "pankhurstborelli65@outlook.com",
      status: "appeal",
      note: "08/12/26 : 💎 Plan - Claude Pro 1m",
      stealth_cookies: fakeCookies,
      stealth_snapshot: { status: "challenged", result_code: "disabled_appeal_submitted", appeal_submitted: true, appeal_reference: "TS-9999" },
    },
    svc: "Claude",
    svcLower: "claude",
    code: "0902",
    profileId: "prof-0902",
    source: "p0003_live_window_sync",
    nowIso: "2026-12-15T12:00:00Z",
    match: { loggedIn: false, resultCode: rejectedAppealRes.resultCode, matchedNames: [] },
    curSnap: { status: "challenged", result_code: "disabled_appeal_submitted", appeal_submitted: true, appeal_reference: "TS-9999" },
    targetStatus: rejectedAppealRes.status,
    fbForcedOverride: rejectedAppealRes,
    rowStatusLower: "appeal",
    pairs: [],
    vaultEntryCookies: fakeCookies,
    existingRowNote: "08/12/26 : 💎 Plan - Claude Pro 1m",
  });
  assert.equal(rejectedBuilt.patchBody.status, "disable");
  assert.equal(rejectedBuilt.nextSnap.appeal_submitted, false);
  assert.equal(rejectedBuilt.nextSnap.appeal_rejected, true);
  assert.equal(rejectedBuilt.nextSnap.result_code, "appeal_rejected");
  assert.deepEqual(rejectedBuilt.patchBody.stealth_cookies, []);

  // Preserve & enrich Claude stealth_cookies with cf_clearance on open appeal (so P0020 re-probes don't hit Cloudflare 403)
  const { SERVICE_COOKIE_MATCHERS } = require("./service-cookie-matchers.cjs");
  assert.equal(SERVICE_COOKIE_MATCHERS.claude.match(".claude.ai", "cf_clearance", "cf-tok"), false);
  assert.equal(SERVICE_COOKIE_MATCHERS.claude.match(".claude.ai", "cf_clearance"), true);
  const fullClaudeDiskPairs = [
    { name: "sessionKey", value: "sk-ant-sid01-testtoken123456789", domain: ".claude.ai", path: "/" },
    { name: "lastActiveOrg", value: "d8ba2f64-ed92-4406-9143-2426d0f84055", domain: ".claude.ai", path: "/" },
    { name: "cf_clearance", value: "CvOfr29uL1-test-clearance", domain: ".claude.ai", path: "/" },
  ];
  const openAppealWithCfBuilt = buildP0020RowSnapshotAndPatch({
    row: {
      id: "c24d1fb4-8d83-46c5-892d-9f957630cf60",
      service: "Claude",
      account: "carmendudleyz82137@outlook.kr",
      status: "active",
      note: "08/12/26 : 💎 Plan - Claude Ultra 1m",
      stealth_cookies: fakeCookies,
      stealth_snapshot: { status: "logged_in", result_code: "claude_api_organizations" },
    },
    svc: "Claude",
    svcLower: "claude",
    code: "1093",
    profileId: "prof-1093",
    source: "p0003_live_nav",
    nowIso: "2026-12-16T06:55:00Z",
    match: { loggedIn: false, resultCode: openAppealRes.resultCode, matchedNames: [] },
    curSnap: { status: "logged_in", result_code: "claude_api_organizations" },
    targetStatus: openAppealRes.status,
    fbForcedOverride: openAppealRes,
    rowStatusLower: "active",
    pairs: fullClaudeDiskPairs,
    vaultEntryCookies: [],
    existingRowNote: "08/12/26 : 💎 Plan - Claude Ultra 1m",
  });
  assert.equal(openAppealWithCfBuilt.patchBody.status, "appeal");
  assert.equal(
    openAppealWithCfBuilt.patchBody.stealth_cookies.some((c) => c.name === "cf_clearance" && c.value === "CvOfr29uL1-test-clearance"),
    true,
  );
  assert.equal(
    openAppealWithCfBuilt.patchBody.stealth_cookies.some((c) => c.name === "sessionKey"),
    true,
  );

  const { classifyClaudeLiveCdpTargets } = require("./live-cdp-targets.cjs");
  const submitState = classifyClaudeLiveCdpTargets([
    { url: "https://claude.ai/restricted/submit", title: "Claude" },
  ]);
  assert.equal(submitState?.restricted, true);
  assert.equal(submitState?.hasAppealSubmitTab, true);
});

test("filterActivityTargetRowsOnProfile blocks cross-account Google One Family activity logs when meta.account mismatches profile", () => {
  const profile0009Rows = [
    { id: "acc-0009-g1", service: "Google One", account: "gopremium159@gmail.com" },
    { id: "acc-0009-gm", service: "Gmail", account: "gopremium159@gmail.com" },
  ];
  const blocked = filterActivityTargetRowsOnProfile(profile0009Rows, {
    source: "g1-family-invite",
    text: "Manager plan revoked (15 GB) on barbol85@gmail.com — skipping invite",
    meta: { service: "Google One", account: "barbol85@gmail.com" },
  });
  assert.deepEqual(blocked, []);

  // Legitimate invite from #0171 manager to a customer member email (meta.account === manager) still targets #0171
  const profile0171Rows = [
    { id: "acc-0171-g1", service: "Google One", account: "manuallesperance324@gmail.com" },
  ];
  const allowed = filterActivityTargetRowsOnProfile(profile0171Rows, {
    source: "g1-family-invite",
    text: "Sent fresh invite to buyer@gmail.com (Share ON)",
    meta: { service: "Google One", account: "manuallesperance324@gmail.com" },
  });
  assert.equal(allowed.length, 1);
  assert.equal(allowed[0].id, "acc-0171-g1");
});

test("mergePreserveNewerForwardingSnapshot preserves newer user_set_password and credential timestamps against stale p0003_deferred_post_close", () => {
  const stalePostCloseSnap = {
    status: "logged_in",
    source: "p0003_deferred_post_close:grok",
    checked_at: "2026-12-16T15:55:01.160Z",
    user_set_password: "c69@infi28.com",
    user_set_password_at: "2026-12-16T15:53:25Z",
    password_verified_at: "2026-12-16T15:51:21Z",
    password_verified_method: "old_probe",
    password_reverify_needed: true,
    password_reverify_reason: "cookie_promoted_from_wrong_password",
    password_reverify_flagged_at: "2026-12-16T15:52:00Z",
  };
  const liveDbSnap = {
    status: "logged_in",
    user_set_password: "openPZ@22222",
    user_set_password_at: "2026-12-16T15:53:35Z",
    password_set_in_browser: true,
    password_verified_at: "2026-12-16T15:54:00Z",
    password_verified_method: "manual_ui",
    previous_password_backup: "c69@infi28.com",
  };
  const merged = mergePreserveNewerForwardingSnapshot(stalePostCloseSnap, liveDbSnap);
  assert.equal(merged.user_set_password, "openPZ@22222");
  assert.equal(merged.user_set_password_at, "2026-12-16T15:53:35Z");
  assert.equal(merged.password_set_in_browser, true);
  assert.equal(merged.password_verified_at, "2026-12-16T15:54:00Z");
  assert.equal(merged.password_verified_method, "manual_ui");
  assert.equal(merged.password_reverify_needed, undefined);
  assert.equal(merged.password_reverify_reason, undefined);
  assert.equal(merged.password_reverify_flagged_at, undefined);
  assert.equal(merged.previous_password_backup, "c69@infi28.com");
  assert.equal(merged.checked_at, "2026-12-16T15:55:01.160Z");
});

test("shouldPreserveChallengedState & syncProfilePlatformsToP0020IfChanged never flip incorrect_info live_wrong_password Outlook rows back to active on p0003_deferred_post_close", async () => {
  const { shouldPreserveChallengedState } = require("./p0020-snapshot-builder.cjs");
  const { syncProfilePlatformsToP0020IfChanged } = require("../stealth-multiplatform-sync.cjs");
  const wrongPwRow = {
    id: "622b31b2-768b-43ab-ad8d-af717500010c",
    service: "Outlook",
    browser: "4714",
    account: "zoreaguinoni@hotmail.com",
    status: "incorrect_info",
    stealth_snapshot: {
      status: "not_logged_in",
      result_code: "wrong_password",
      password_reverify_needed: true,
      password_reverify_reason: "live_wrong_password",
      password_reverify_flagged_at: "2026-12-26T11:58:47.274Z",
    },
    stealth_cookies: [],
  };
  assert.equal(
    shouldPreserveChallengedState(wrongPwRow, true, {
      hasVerifiedMicrosoftAuth: true,
      verifiedMsEmails: ["zoreaguinoni@hotmail.com"],
    }),
    true,
  );
  assert.equal(
    shouldPreserveChallengedState(
      {
        ...wrongPwRow,
        stealth_snapshot: { ...wrongPwRow.stealth_snapshot, result_code: "password_rejected" },
      },
      true,
      {
        hasVerifiedMicrosoftAuth: true,
        verifiedMsEmails: ["zoreaguinoni@hotmail.com"],
      },
    ),
    true,
  );

  const patchedPayloads = [];
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const u = String(url || "");
    const method = String(init.method || "GET").toUpperCase();
    if (u.includes("/auth/v1/admin/users")) {
      return new Response(
        JSON.stringify({ users: [{ id: "u1", email: "czpgo@outlook.com" }] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    if (u.includes("/rest/v1/twofa_accounts") && method === "GET") {
      return new Response(JSON.stringify([wrongPwRow]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (u.includes("outlook.live.com") || u.includes("login.live.com") || u.includes("substrate.office.com")) {
      return new Response(JSON.stringify({ EmailAddress: "zoreaguinoni@hotmail.com" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (u.includes("/rest/v1/twofa_accounts") && method === "PATCH") {
      patchedPayloads.push(JSON.parse(String(init.body || "{}")));
      return new Response("", { status: 204 });
    }
    return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const prevUrl = process.env.DATABOX_SUPABASE_URL;
  const prevKey = process.env.DATABOX_SUPABASE_SERVICE_ROLE;
  process.env.DATABOX_SUPABASE_URL = "https://mock.databox.local";
  process.env.DATABOX_SUPABASE_SERVICE_ROLE = "mock-service-role";
  try {
    const syncRes = await syncProfilePlatformsToP0020IfChanged({
      profileCode: "4714",
      profileId: "27a70075-ceb8-4ece-bd4e-df68934788f3",
      source: "p0003_deferred_post_close",
      cookiePairs: [
        { name: "__Host-MSAAUTH", value: "11-M.C525_fake_token_value", domain: "login.live.com", path: "/" },
        { name: "WLSSC", value: "fake_wlssc_token", domain: ".live.com", path: "/" },
      ],
    });
    assert.equal(patchedPayloads.length, 0, "Must never PATCH incorrect_info live_wrong_password row back to active");
    assert.equal(syncRes.patchedCount, 0);
  } finally {
    globalThis.fetch = origFetch;
    if (prevUrl === undefined) delete process.env.DATABOX_SUPABASE_URL;
    else process.env.DATABOX_SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.DATABOX_SUPABASE_SERVICE_ROLE;
    else process.env.DATABOX_SUPABASE_SERVICE_ROLE = prevKey;
  }
});

test("shouldSkipStealthP0020Patch strips unchanged mail_forward/status and suppresses redundant heartbeat within 4h", () => {
  const { shouldSkipStealthP0020Patch } = require("../stealth-multiplatform-sync.cjs");
  const nowMs = Date.parse("2026-12-29T12:00:00.000Z");
  const latestRow = {
    status: "active",
    browser: "0022",
    note: "",
    mail_forward: "c22@infi28.com",
    stealth_status: "logged_in",
    stealth_checked_at: "2026-12-29T10:30:00.000Z",
    updated_at: "2026-12-29T10:30:00.000Z",
    stealth_cookies: [
      { domain: ".google.com", name: "SID", value: "abc", path: "/" },
      { domain: ".google.com", name: "LSID", value: "def", path: "/" },
    ],
    stealth_snapshot: {
      v: 1,
      status: "logged_in",
      result_code: "authenticated_session",
      checked_at: "2026-12-29T10:30:00.000Z",
    },
  };

  const patchSame = {
    status: "active",
    browser: "0022",
    mail_forward: "c22@infi28.com",
    stealth_status: "logged_in",
    stealth_checked_at: "2026-12-29T12:00:00.000Z",
    stealth_cookies: [
      { domain: ".google.com", name: "LSID", value: "def", path: "/" },
      { domain: ".google.com", name: "SID", value: "abc", path: "/" },
    ],
    stealth_snapshot: {
      v: 1,
      status: "logged_in",
      result_code: "authenticated_session",
      checked_at: "2026-12-29T12:00:00.000Z",
      evidence: "live refresh",
    },
  };
  assert.equal(shouldSkipStealthP0020Patch(latestRow, patchSame, { nowMs }), true);
  assert.equal("mail_forward" in patchSame, false);

  const patchChangedFwd = {
    ...patchSame,
    mail_forward: "c99@infi28.com",
  };
  assert.equal(shouldSkipStealthP0020Patch(latestRow, patchChangedFwd, { nowMs }), false);
  assert.equal(patchChangedFwd.mail_forward, "c99@infi28.com");

  const staleNowMs = Date.parse("2026-12-29T15:00:00.000Z");
  assert.equal(shouldSkipStealthP0020Patch(latestRow, { ...patchSame, mail_forward: "c22@infi28.com" }, { nowMs: staleNowMs }), false);
});

test("buildP0020RowSnapshotAndPatch purges stale firebase_refresh_token on ElevenLabs account_mismatch and rejects cross-email tokens", () => {
  const { nextSnap: mismatchSnap } = buildP0020RowSnapshotAndPatch({
    svc: "ElevenLabs",
    svcLower: "elevenlabs",
    match: {
      loggedIn: false,
      resultCode: "account_mismatch",
      actualAccount: "hannelorecleveland98@gmail.com",
    },
    row: {
      id: "row-el-0166",
      service: "ElevenLabs",
      account: "p166@elixcard.com",
      status: "active",
      stealth_snapshot: {
        status: "logged_in",
        firebase_refresh_token: "AMf-stale-foreign-token-0138",
        elevenlabs_email_verified: true,
      },
    },
    curSnap: {
      status: "logged_in",
      firebase_refresh_token: "AMf-stale-foreign-token-0138",
      elevenlabs_email_verified: true,
    },
    targetStatus: "not_logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    code: "0166",
    profileId: "c636b61f-d0f5-4643-89a8-9bb798651723",
    source: "p0003_window_close_sync:elevenlabs",
    nowIso: "2026-12-29T13:10:00.000Z",
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal(mismatchSnap.firebase_refresh_token, undefined);
  assert.equal(mismatchSnap.elevenlabs_email_verified, undefined);

  const { nextSnap: staleVerifiedEmailSnap } = buildP0020RowSnapshotAndPatch({
    svc: "ElevenLabs",
    svcLower: "elevenlabs",
    aiUidSpec: { key: "xi_user_id", method: "elevenlabs_v1_user_api" },
    match: { loggedIn: true, resultCode: "elevenlabs_v1_user_api", matchedNames: ["LocalStorage:elevenlabs.io"] },
    row: {
      id: "row-el-migrated-0167",
      service: "ElevenLabs",
      account: "p167@elixcard.com",
      status: "active",
      stealth_snapshot: {
        status: "logged_in",
        verified_email: "oldowner@gmail.com",
        elevenlabs_email_verified: true,
        elevenlabs_verified_at: "2026-12-20T00:00:00.000Z",
      },
    },
    curSnap: {
      status: "logged_in",
      verified_email: "oldowner@gmail.com",
      elevenlabs_email_verified: true,
      elevenlabs_verified_at: "2026-12-20T00:00:00.000Z",
    },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    code: "0167",
    profileId: "c636b61f-d0f5-4643-89a8-9bb798651724",
    source: "p0003_window_close_sync:elevenlabs",
    nowIso: "2026-12-30T18:20:00.000Z",
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal(staleVerifiedEmailSnap.elevenlabs_email_verified, undefined);
  assert.equal(staleVerifiedEmailSnap.elevenlabs_verified_at, undefined);
  assert.equal(staleVerifiedEmailSnap.verified_email, undefined);

  const { nextSnap: foreignTokSnap } = buildP0020RowSnapshotAndPatch({
    svc: "ElevenLabs",
    svcLower: "elevenlabs",
    aiUidSpec: { key: "xi_user_id", method: "elevenlabs_v1_user_api" },
    match: {
      loggedIn: true,
      resultCode: "elevenlabs_session",
      matchedNames: ["LocalStorage:elevenlabs.io"],
      accountEmail: "hannelorecleveland98@gmail.com",
      firebaseRefreshToken: "AMf-wrong-email-rt",
    },
    row: {
      id: "row-el-0166",
      service: "ElevenLabs",
      account: "p166@elixcard.com",
      status: "active",
      stealth_snapshot: { status: "logged_in", xi_user_id: "user_166" },
    },
    curSnap: { status: "logged_in", xi_user_id: "user_166" },
    targetStatus: "logged_in",
    rowStatusLower: "active",
    pairs: [],
    vaultEntryCookies: [],
    code: "0166",
    profileId: "c636b61f-d0f5-4643-89a8-9bb798651723",
    source: "p0003_window_close_sync:elevenlabs",
    nowIso: "2026-12-29T13:10:00.000Z",
    needsRowStatusPromotion: false,
    hasStaleChallengeNoteWhenLoggedIn: false,
    existingRowNote: "",
    hasFreshDecryptedPairs: false,
    needsBrowserAssignmentUpdate: false,
  });
  assert.equal(foreignTokSnap.firebase_refresh_token, undefined);
});

test("shouldPreserveChallengedState protects Muse CCV checkpoint and Hacked Appeal rows from disk cookie scan demotion/promotion", () => {
  const { shouldPreserveChallengedState } = require("./p0020-snapshot-builder.cjs");
  const ccvRow = {
    id: "muse-0271",
    service: "Muse",
    browser: "0271",
    status: "appeal",
    plan_status: "Appeal",
    plan_issue: "CCV Checkpoint (checkpointRequired)",
    stealth_snapshot: {
      status: "appeal",
      logged_in: false,
      result_code: "muse_ccv_checkpoint_required",
      upstream_reason: "checkpointRequired",
    },
  };
  assert.equal(shouldPreserveChallengedState(ccvRow, true, {}), true);
  assert.equal(shouldPreserveChallengedState(ccvRow, false, {}), true);
  assert.equal(
    shouldPreserveChallengedState({ ...ccvRow, status: "check_mail" }, false, {}),
    true,
  );
  assert.equal(
    shouldPreserveChallengedState(
      {
        id: "muse-0346-appeal",
        service: "Muse",
        status: "appeal",
        plan_status: "Appeal",
        plan_issue: "Hacked Appeal",
        stealth_snapshot: { result_code: "recovery_appeal_submitted" },
      },
      true,
      {},
    ),
    true,
  );
});

test("resolveAndDedupeFacebookRowsForProfileSync reuses existing cross-user_id Facebook row in dev scope and prevents duplicate POST", async () => {
  const { resolveAndDedupeFacebookRowsForProfileSync } = require("../stealth-multiplatform-sync.cjs");
  const methods = [];
  const canonicalRow = {
    id: "584637e0-4726-4391-b69c-ec5a43474174",
    user_id: "1011b7b2-fead-4458-9d1d-eed51f7c53e0",
    service: "Facebook",
    account: "100022112238274",
    browser: "2385",
    status: "active",
  };
  const mockFetch = async (url, init = {}) => {
    const method = String(init.method || "GET").toUpperCase();
    methods.push(`${method}:${url}`);
    if (method === "GET" && String(url).includes("user_id=eq.")) {
      return { ok: true, status: 200, json: async () => [] };
    }
    if (method === "GET") {
      return { ok: true, status: 200, json: async () => [canonicalRow] };
    }
    return { ok: false, status: 500, json: async () => ({}) };
  };

  // Dev scope attaches the existing row instead of POSTing a duplicate
  const devRows = [];
  const devRes = await resolveAndDedupeFacebookRowsForProfileSync({
    rows: devRows,
    cfg: { url: "https://example.invalid" },
    headers: {},
    selectCols: "id,user_id,service,account,browser,status",
    userId: "a11815e4-e5e7-49c6-872b-b083c6a987a8",
    code: "2385",
    inClause: '"2385"',
    liveFbCUser: "100022112238274",
    liveFbHasPlaintextXs: true,
    isDevScope: true,
    pairs: [],
    fetchFn: mockFetch,
    verifyFbFn: async () => ({ loggedIn: true }),
  });
  assert.equal(devRes.created, false);
  assert.equal(devRows.length, 1);
  assert.equal(devRows[0].id, canonicalRow.id);
  assert.equal(methods.some((m) => m.startsWith("POST:")), false);

  // Strict non-dev tenant scope never peeks across other user_ids
  const strictRows = [];
  const strictRes = await resolveAndDedupeFacebookRowsForProfileSync({
    rows: strictRows,
    cfg: { url: "https://example.invalid" },
    headers: {},
    selectCols: "id,user_id,service,account,browser,status",
    userId: "tenant-user-id",
    code: "2385",
    inClause: '"2385"',
    liveFbCUser: "100022112238274",
    liveFbHasPlaintextXs: true,
    isDevScope: false,
    pairs: [],
    fetchFn: mockFetch,
    verifyFbFn: async () => ({ loggedIn: false }),
  });
  assert.equal(strictRes.created, false);
  assert.equal(strictRows.length, 0);
});
