"use strict";

const assert = require("node:assert/strict");
const {
  DEFAULT_DEV_VAULT_EMAIL,
  isBlockedPlaceholderVaultEmail,
  isVaultDevScope,
  resolveDevVaultEmail,
  resolveVaultScopeEmail,
  setVaultHubLoginEmail,
  getVaultHubLoginEmail,
  lookupVaultUserIdByEmail,
} = require("./vault-user-scope.cjs");

function withEnv(key, value, fn) {
  const prev = process.env[key];
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
  try {
    return fn();
  } finally {
    if (prev === undefined) delete process.env[key];
    else process.env[key] = prev;
  }
}

withEnv("STEALTH_VAULT_SCOPE_EMAIL", undefined, () => {
  withEnv("STEALTH_VAULT_DEV_SCOPE", "1", () => {
    withEnv("STEALTH_PACKAGED", "1", () => {
      assert.equal(isVaultDevScope(), true);
      assert.equal(resolveVaultScopeEmail(), resolveDevVaultEmail());
      assert.match(resolveDevVaultEmail(), /@/);
      assert.equal(DEFAULT_DEV_VAULT_EMAIL, "czpgo@outlook.com");
    });
  });
});

withEnv("STEALTH_VAULT_SCOPE_EMAIL", undefined, () => {
  withEnv("STEALTH_VAULT_DEV_SCOPE", "0", () => {
    withEnv("STEALTH_PACKAGED", "1", () => {
      assert.equal(isVaultDevScope(), false);
      setVaultHubLoginEmail("x1e3@outlook.com");
      assert.equal(getVaultHubLoginEmail(), "x1e3@outlook.com");
      assert.equal(resolveVaultScopeEmail(), "x1e3@outlook.com");
      setVaultHubLoginEmail("denied@example.com");
      assert.equal(getVaultHubLoginEmail(), null);
      assert.equal(resolveVaultScopeEmail(), DEFAULT_DEV_VAULT_EMAIL);
      setVaultHubLoginEmail(null);
      assert.equal(resolveVaultScopeEmail(), DEFAULT_DEV_VAULT_EMAIL);
    });
  });
});

assert.equal(isBlockedPlaceholderVaultEmail("denied@example.com"), true);
assert.equal(isBlockedPlaceholderVaultEmail("czpgo@outlook.com"), false);
assert.rejects(
  () => lookupVaultUserIdByEmail({ url: "https://sb-api.infi28.com", key: "k" }, "denied@example.com"),
  /Blocked placeholder vault email/,
);

withEnv("STEALTH_VAULT_SCOPE_EMAIL", "tenant@example.com", () => {
  assert.equal(resolveVaultScopeEmail(), "tenant@example.com");
});

async function runDirectoryCacheTests() {
  const { clearVaultUserIdCache } = require("./vault-user-scope.cjs");
  clearVaultUserIdCache();
  const origFetch = global.fetch;
  let adminCalls = 0;
  global.fetch = async (url) => {
    adminCalls += 1;
    assert.match(String(url), /\/auth\/v1\/admin\/users/);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        users: [
          { id: "uid-alpha", email: "alpha@infi28.com" },
          { id: "uid-beta", email: "beta@infi28.com" },
        ],
      }),
    };
  };
  try {
    const cfg = { url: "https://mock-scope-cache.invalid", key: "test-key" };
    const [u1, u2] = await Promise.all([
      lookupVaultUserIdByEmail(cfg, "alpha@infi28.com"),
      lookupVaultUserIdByEmail(cfg, "beta@infi28.com"),
    ]);
    assert.equal(u1, "uid-alpha");
    assert.equal(u2, "uid-beta");
    assert.equal(adminCalls, 1, "Concurrent lookups for different emails must coalesce into 1 admin/users scan");
    const u3 = await lookupVaultUserIdByEmail(cfg, "beta@infi28.com");
    assert.equal(u3, "uid-beta");
    assert.equal(adminCalls, 1, "Cached directory map must satisfy subsequent lookups with 0 HTTP calls");
  } finally {
    global.fetch = origFetch;
    clearVaultUserIdCache();
  }
}

runDirectoryCacheTests().then(() => {
  console.log("vault-user-scope.test.cjs: ok");
});
