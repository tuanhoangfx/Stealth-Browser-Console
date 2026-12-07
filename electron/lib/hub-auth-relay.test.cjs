"use strict";

const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const {
  buildRelayCandidateUrls,
  clearDohCache,
  isAllowedHubAuthHost,
  relayHubAuthRequest,
} = require("./hub-auth-relay.cjs");

describe("hub-auth-relay", () => {
  beforeEach(() => {
    clearDohCache();
  });

  it("allowlists only Hub auth and czpgo mirror hosts", () => {
    assert.equal(isAllowedHubAuthHost("hub-api.infi28.com"), true);
    assert.equal(isAllowedHubAuthHost("api.infi.io.vn"), true);
    assert.equal(isAllowedHubAuthHost("hub.czpgo.workers.dev"), true);
    assert.equal(isAllowedHubAuthHost("evil.example.com"), false);
  });

  it("expands candidate URLs across infi28.com, infi.io.vn, and czpgo mirror", () => {
    assert.deepEqual(
      buildRelayCandidateUrls("https://hub-api.infi28.com/auth/v1/token?grant_type=password"),
      [
        "https://hub-api.infi28.com/auth/v1/token?grant_type=password",
        "https://hub-api.infi.io.vn/auth/v1/token?grant_type=password",
        "https://hub.czpgo.workers.dev/__infi_proxy/hub-api.infi28.com/auth/v1/token?grant_type=password",
      ],
    );
  });

  it("rejects non-allowlisted URLs without making network calls", async () => {
    const out = await relayHubAuthRequest({ url: "https://evil.example.com/steal", method: "POST" });
    assert.equal(out.ok, false);
    assert.equal(out.status, 0);
    assert.match(out.error, /Blocked or invalid/);
  });

  it("falls back from failed netFetch & system DNS to DoH IPv4 TLS transport", async () => {
    const calls = [];
    const out = await relayHubAuthRequest(
      {
        url: "https://hub-api.infi28.com/auth/v1/token?grant_type=password",
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "file://" },
        body: JSON.stringify({ email: "x1e3@outlook.com", password: "openQQ@2" }),
      },
      {
        netFetch: async () => {
          throw new Error("ERR_PROXY_CONNECTION_FAILED");
        },
        httpsRequest: async (opts) => {
          calls.push(opts);
          if (!opts.connectHostOverride) {
            throw new Error("getaddrinfo ENOTFOUND hub-api.infi28.com");
          }
          return {
            status: 200,
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ access_token: "doh-tok" }),
          };
        },
        resolveDoh: async () => "104.21.10.1",
      },
    );

    assert.equal(out.ok, true);
    assert.equal(out.status, 200);
    assert.equal(out.transport, "node-https-doh");
    assert.equal(JSON.parse(out.body).access_token, "doh-tok");
    assert.equal(calls.length, 2);
    assert.equal(calls[1].connectHostOverride, "104.21.10.1");
    assert.equal(calls[1].headers.Origin, undefined);
  });

  it("returns 400 Invalid login credentials immediately without trying alternate hosts", async () => {
    let attempts = 0;
    const out = await relayHubAuthRequest(
      {
        url: "https://hub-api.infi28.com/auth/v1/token?grant_type=password",
        method: "POST",
      },
      {
        netFetch: async () => {
          attempts += 1;
          return new Response(JSON.stringify({ error_description: "Invalid login credentials" }), {
            status: 400,
          });
        },
      },
    );
    assert.equal(out.ok, true);
    assert.equal(out.status, 400);
    assert.equal(attempts, 1);
  });

  it("fails over across candidates when primary returns HTTP 530", async () => {
    const visited = [];
    const out = await relayHubAuthRequest(
      {
        url: "https://hub-api.infi28.com/auth/v1/token?grant_type=password",
        method: "POST",
      },
      {
        netFetch: async (url) => {
          visited.push(url);
          if (visited.length < 3) {
            return new Response("error code: 1033", { status: 530 });
          }
          return new Response(JSON.stringify({ access_token: "mirror-ok" }), { status: 200 });
        },
      },
    );
    assert.equal(out.ok, true);
    assert.equal(out.status, 200);
    assert.equal(visited.length, 3);
    assert.match(visited[2], /hub\.czpgo\.workers\.dev\/__infi_proxy/);
  });
});
