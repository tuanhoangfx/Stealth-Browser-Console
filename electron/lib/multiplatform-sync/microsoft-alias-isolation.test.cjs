const test = require("node:test");
const assert = require("node:assert/strict");
const { buildProfileMicrosoftAliasEmails } = require("../stealth-multiplatform-sync.cjs");
const { buildP0020RowSnapshotAndPatch } = require("./p0020-snapshot-builder.cjs");

test("buildProfileMicrosoftAliasEmails isolates standalone Microsoft accounts sharing browser & recovery email (#0208)", () => {
  const rows = [
    {
      id: "anita-0208",
      service: "Outlook",
      account: "anitajudithxv7l@hotmail.com",
      password: "sharedOldPass1",
      mail_recover: "thelassone@outlook.com",
      stealth_snapshot: {
        standalone_microsoft_account: true,
        independent_service_alias: false,
        shared_microsoft_credential_primary: "anitajudithxv7l@hotmail.com",
        verified_aliases: ["anitajudithxv7l@hotmail.com"],
      },
    },
    {
      id: "e1c08-0208",
      service: "Outlook",
      account: "e1c08@outlook.com",
      password: "sharedOldPass1",
      mail_recover: "thelassone@outlook.com",
      stealth_snapshot: {
        standalone_microsoft_account: true,
        independent_service_alias: false,
        shared_microsoft_credential_primary: "e1c08@outlook.com",
        ms_graph_verified_account: "e1c08@outlook.com",
        verified_aliases: ["e1c08@outlook.com", "e2c08@outlook.com", "whaletrax8@hotmail.com"],
      },
    },
    {
      id: "e2c08-0208",
      service: "Outlook",
      account: "e2c08@outlook.com",
      password: "sharedOldPass1",
      mail_recover: "thelassone@outlook.com",
      stealth_snapshot: {
        standalone_microsoft_account: true,
        independent_service_alias: true,
        shared_microsoft_credential_primary: "e1c08@outlook.com",
        ms_graph_verified_account: "e1c08@outlook.com",
      },
    },
  ];

  // When browser session is anitajudithxv7l@hotmail.com, e1c08 & e2c08 MUST NOT be treated as aliases
  const forAnita = buildProfileMicrosoftAliasEmails(rows, "anitajudithxv7l@hotmail.com");
  assert.equal(forAnita.has("e1c08@outlook.com"), false);
  assert.equal(forAnita.has("e2c08@outlook.com"), false);

  // When browser session is e1c08@outlook.com, its verified Exchange alias e2c08 IS included, while anita is excluded
  const forE1 = buildProfileMicrosoftAliasEmails(rows, "e1c08@outlook.com");
  assert.equal(forE1.has("e1c08@outlook.com"), true);
  assert.equal(forE1.has("e2c08@outlook.com"), true);
  assert.equal(forE1.has("anitajudithxv7l@hotmail.com"), false);
});

test("buildP0020RowSnapshotAndPatch does not stamp foreign verified_microsoft_email onto standalone Outlook row", () => {
  const row = {
    id: "e1c08-0208",
    browser: "0208",
    service: "Outlook",
    account: "e1c08@outlook.com",
    status: "active",
    stealth_snapshot: {
      standalone_microsoft_account: true,
      independent_service_alias: false,
      shared_microsoft_credential_primary: "e1c08@outlook.com",
      ms_graph_verified_account: "e1c08@outlook.com",
      verified_microsoft_email: "e1c08@outlook.com",
    },
  };
  const { nextSnap } = buildP0020RowSnapshotAndPatch({
    row,
    svc: "Outlook",
    svcLower: "outlook",
    code: "0208",
    profileId: "prof-0208",
    source: "p0003_deferred_post_close",
    nowIso: "2026-12-15T12:55:00.000Z",
    match: { loggedIn: true, resultCode: "outlook_cookies", evidence: "ok", matchedNames: ["RPSSecAuth"] },
    curSnap: row.stealth_snapshot,
    targetStatus: "logged_in",
    cachedMicrosoftHttpVerify: { verifiedEmails: ["anitajudithxv7l@hotmail.com"] },
    pairs: [],
  });
  assert.equal(nextSnap.verified_microsoft_email, "e1c08@outlook.com");
});

test("hasMicrosoftUnverifiedAliasOrCooldownLock & shouldPreserveChallengedState block passive outlook_cookies promotion on unverified independent_service_alias or active cooldown (#0300 alfaromaikkus)", () => {
  const { shouldPreserveChallengedState } = require("./p0020-snapshot-builder.cjs");
  const { hasMicrosoftUnverifiedAliasOrCooldownLock } = require("./live-cdp-targets.cjs");

  const nowMs = Date.now();
  const futureCooldown = new Date(nowMs + 2 * 3600_000).toISOString();
  const recentOtpLimit = new Date(nowMs - 20 * 3600_000).toISOString();

  const alfaromaRowAlreadyPollutedActive = {
    id: "alfa-0300",
    browser: "0300",
    service: "Outlook",
    account: "alfaromaikkus@hotmail.com",
    status: "active",
    stealth_snapshot: {
      status: "logged_in",
      result_code: "outlook_cookies",
      independent_service_alias: true,
      shared_microsoft_credential_primary: "paleykenon3328@outlook.com",
      verified_microsoft_email: "paleykenon3328@outlook.com",
      password_reverify_needed: true,
      otp_rate_limited_at: recentOtpLimit,
      cooldown_until: futureCooldown,
    },
  };

  assert.equal(
    hasMicrosoftUnverifiedAliasOrCooldownLock(alfaromaRowAlreadyPollutedActive, {
      verifiedMsEmails: ["paleykenon3328@outlook.com"],
      nowMs,
    }),
    true,
  );
  assert.equal(
    shouldPreserveChallengedState(alfaromaRowAlreadyPollutedActive, true, {
      hasVerifiedMicrosoftAuth: true,
      verifiedMsEmails: ["paleykenon3328@outlook.com"],
    }),
    true,
  );

  // Also test without cooldown_until (pure independent_service_alias + check_mail + password_reverify_needed + missing msGraph)
  const independentReverifyRow = {
    id: "alfa-0300-2",
    browser: "0300",
    service: "Outlook",
    account: "alfaromaikkus@hotmail.com",
    status: "check_mail",
    stealth_snapshot: {
      status: "challenged",
      result_code: "otp_rate_limited_24h",
      independent_service_alias: true,
      password_reverify_needed: true,
    },
  };
  assert.equal(
    shouldPreserveChallengedState(independentReverifyRow, true, {
      hasVerifiedMicrosoftAuth: true,
      verifiedMsEmails: ["paleykenon3328@outlook.com"],
    }),
    true,
  );

  // Primary row WITH ms_graph_refresh_token whose email matches verifiedMsEmails is NOT locked
  const primaryVerifiedRow = {
    id: "paley-0300",
    browser: "0300",
    service: "Outlook",
    account: "paleykenon3328@outlook.com",
    status: "check_mail",
    stealth_snapshot: {
      status: "logged_in",
      independent_service_alias: true,
      ms_graph_refresh_token: "M.C536_valid_token",
    },
  };
  assert.equal(
    hasMicrosoftUnverifiedAliasOrCooldownLock(primaryVerifiedRow, {
      verifiedMsEmails: ["paleykenon3328@outlook.com"],
      nowMs,
    }),
    false,
  );

  // Foreign verifiedMsEmail must NOT be stamped into verified_microsoft_email for independent_service_alias without msGraph
  const { nextSnap } = buildP0020RowSnapshotAndPatch({
    row: alfaromaRowAlreadyPollutedActive,
    svc: "Outlook",
    svcLower: "outlook",
    code: "0300",
    profileId: "prof-0300",
    source: "p0003_window_close_sync",
    nowIso: new Date(nowMs).toISOString(),
    match: { loggedIn: true, resultCode: "outlook_cookies", evidence: "ok", matchedNames: ["__Host-MSAAUTH"] },
    curSnap: {
      independent_service_alias: true,
      shared_microsoft_credential_primary: "paleykenon3328@outlook.com",
    },
    targetStatus: "logged_in",
    cachedMicrosoftHttpVerify: { verifiedEmails: ["paleykenon3328@outlook.com"] },
    pairs: [],
  });
  assert.equal(nextSnap.verified_microsoft_email, undefined);

  // Live-verified wrong_password (relogin-outlook-accounts -> live_wrong_password) or foreign-email cookie must not promote incorrect_info back to active
  const liveWrongPwRow = {
    id: "zorea-4714",
    browser: "4714",
    service: "Outlook",
    account: "zoreaguinoni@hotmail.com",
    status: "incorrect_info",
    stealth_snapshot: {
      status: "not_logged_in",
      result_code: "wrong_password",
      password_reverify_needed: true,
      password_reverify_reason: "live_wrong_password",
      ms_graph_refresh_token: "M.C536_old_token",
    },
  };
  assert.equal(
    hasMicrosoftUnverifiedAliasOrCooldownLock(liveWrongPwRow, {
      verifiedMsEmails: ["zoreaguinoni@hotmail.com"],
      nowMs,
    }),
    true,
  );
  const crossCookieIncorrectRow = {
    id: "t1c46-0246",
    browser: "0246",
    service: "Outlook",
    account: "t1c46@outlook.com",
    status: "incorrect_info",
    stealth_snapshot: {
      status: "not_logged_in",
      result_code: "wrong_password",
      ms_graph_refresh_token: "M.C536_old_token",
    },
  };
  assert.equal(
    hasMicrosoftUnverifiedAliasOrCooldownLock(crossCookieIncorrectRow, {
      verifiedMsEmails: ["vinokristantoqokjow@hotmail.com"],
      nowMs,
    }),
    true,
  );
});
