"use strict";

const { describe, it, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const vaultUserScope = require("./vault-user-scope.cjs");
const broker = require("./p0003-extension-sso-broker.cjs");

function fakeJwt(payloadObj) {
  const h = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const p = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  return `${h}.${p}.sig`;
}

describe("p0003-extension-sso-broker", () => {
  beforeEach(() => {
    vaultUserScope.setVaultHubLoginEmail(null);
    broker.clearMintedP0003SsoCache();
  });

  it("allows only empty, extension, loopback, and file origins", () => {
    assert.equal(broker.isAllowedExtensionSsoOrigin({ headers: {} }), true);
    assert.equal(
      broker.isAllowedExtensionSsoOrigin({ headers: { origin: "chrome-extension://ckalnmjdalpecadefcppeohmdgocgjlj" } }),
      true,
    );
    assert.equal(broker.isAllowedExtensionSsoOrigin({ headers: { origin: "http://127.0.0.1:5175" } }), true);
    assert.equal(broker.isAllowedExtensionSsoOrigin({ headers: { origin: "http://localhost:3000" } }), true);
    assert.equal(broker.isAllowedExtensionSsoOrigin({ headers: { origin: "https://evil.example.com" } }), false);
    assert.equal(broker.isAllowedExtensionSsoOrigin({ headers: { origin: "http://192.168.1.5:6003" } }), false);
  });

  it("identifies Buyer 8000..8999 profile codes for isolation", () => {
    assert.equal(broker.isCustomer8xxxProfileCode("8001"), true);
    assert.equal(broker.isCustomer8xxxProfileCode("#8999"), true);
    assert.equal(broker.isCustomer8xxxProfileCode("8500 - buyer"), true);
    assert.equal(broker.isCustomer8xxxProfileCode("0065"), false);
    assert.equal(broker.isCustomer8xxxProfileCode("#9001"), false);
    assert.equal(broker.isCustomer8xxxProfileCode(""), false);
  });

  it("syncs renderer Hub auth and serves auto-login bundle without losing session", async () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sso-broker-"));
    const futureExp = Math.floor(Date.now() / 1000) + 3600;
    const identJwt = fakeJwt({ sub: "hub-u1", role: "authenticated", exp: futureExp });
    const dataJwt = fakeJwt({ sub: "data-u1", role: "authenticated", exp: futureExp });

    let savedShared = null;
    const writeSharedSso = (_root, payload) => {
      savedShared = payload;
    };
    const readSharedSso = () => (savedShared ? { source: savedShared.source, ...savedShared } : null);
    const clearSharedSso = () => {
      savedShared = null;
    };

    const syncRes = broker.syncP0003RendererAuth({
      userDataRoot: tmpRoot,
      body: {
        signedIn: true,
        hubEmail: "staff@infi28.com",
        identity: {
          access_token: identJwt,
          refresh_token: "ref-id",
          user_id: "hub-u1",
          user_email: "staff@infi28.com",
          user_display_label: "Staff A",
        },
        data: {
          access_token: dataJwt,
          refresh_token: "ref-dt",
          user_id: "data-u1",
          user_email: "staff@infi28.com",
          supabase_url: "https://sb-api.infi28.com",
        },
      },
      writeSharedSso,
      readSharedSso,
      clearSharedSso,
    });
    assert.equal(syncRes.ok, true);
    assert.equal(syncRes.accountEmail, "staff@infi28.com");

    const status = broker.getP0003SsoStatusSummary({ userDataRoot: tmpRoot, readSharedSso });
    assert.equal(status.hasP0003Account, true);
    assert.equal(status.accountEmail, "staff@infi28.com");
    assert.equal(status.displayLabel, "Staff A");
    assert.equal(status.hasIdentity, true);
    assert.equal(status.hasDataSession, true);

    const bundle = await broker.resolveOrMintP0003AutoLoginBundle({
      userDataRoot: tmpRoot,
      readSharedSso,
      writeSharedSso,
    });
    assert.equal(bundle.ok, true);
    assert.equal(bundle.accountEmail, "staff@infi28.com");
    assert.equal(bundle.data.access_token, dataJwt);
    assert.equal(bundle.identity.access_token, identJwt);

    // Explicit sign-out clears state and stops returning account
    const outRes = broker.syncP0003RendererAuth({
      userDataRoot: tmpRoot,
      body: { signedIn: false },
      writeSharedSso,
      readSharedSso,
      clearSharedSso,
    });
    assert.equal(outRes.cleared, true);
    assert.equal(savedShared, null);
  });

  it("blocks /api/extensions/p0003-auto-login when callerCode is empty while a customer 8xxx profile is open", async () => {
    const { buildExtensionRoutes } = require("../routes/extension-and-cookie-routes.cjs");
    const routes = buildExtensionRoutes({
      sessionManager: {
        listRunning: () => [{ id: "p-8001", name: "8001", headless: false }],
      },
      profileService: {},
      userDataRoot: () => os.tmpdir(),
      send: {
        json(res, status, body) {
          res.status = status;
          res.body = body;
          return res;
        },
      },
    });
    const autoLoginRoute = routes.find((r) => r.id === "extensions.p0003AutoLogin");
    assert.ok(autoLoginRoute, "extensions.p0003AutoLogin route must exist");

    const resUnverified = {};
    await autoLoginRoute.handler({ req: { headers: {} }, body: { profileCode: "" }, res: resUnverified });
    assert.equal(resUnverified.status, 403);
    assert.equal(resUnverified.body?.blocked, true);

    const resExplicit8xxx = {};
    await autoLoginRoute.handler({ req: { headers: {} }, body: { profileCode: "8500" }, res: resExplicit8xxx });
    assert.equal(resExplicit8xxx.status, 403);
    assert.equal(resExplicit8xxx.body?.blocked, true);
  });

  it("ignores denied@example.com in renderer SSO sync instead of poisoning active P0003 vault scope", () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-sso-denied-"));
    const deniedRes = broker.syncP0003RendererAuth({
      userDataRoot: tmpRoot,
      body: { signedIn: true, hubEmail: "denied@example.com" },
    });
    assert.equal(deniedRes.ok, false);
    assert.equal(vaultUserScope.getVaultHubLoginEmail(), null);
  });
});
