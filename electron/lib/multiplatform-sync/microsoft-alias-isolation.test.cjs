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
