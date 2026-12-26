#!/usr/bin/env node
/**
 * Multi-profile & Cross-Origin Auth Isolation E2E Smoke via P0003 Headless Stealth (:6003).
 *
 * Verifies inside real Chromium headless ephemeral contexts:
 * 1. Exact `installMirrorSupabaseStorageIsolation` script from `agent-personal-mirror-100xx.cjs`
 *    strips cloned `0001–0020` auth keys on `10001–10020` mirror load while keeping non-auth
 *    prefs intact and preserving subsequent mirror-local sign-ins (`__p0003_mirror_isolated=1`).
 * 2. `Tool/P0004-Tool-Hub/public/hub-identity-bridge.html` rejects stale `expires_at` overwrites
 *    for the same user (`staleSkipped: true`) across sibling contexts while allowing newer tokens.
 * 3. Live P0003 `:6003` `/api/extensions/sso-session` exposes zero non-`p0003-sso` refresh_tokens.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { cdpEvaluate, openStealthCdpSession } from "../../scripts/lib/stealth-cdp-session.mjs";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const devRoot = path.resolve(__dirname, "../../..");

const { installMirrorSupabaseStorageIsolation } = require(
  path.join(devRoot, "Tool/P0003-Stealth-Browser-Console/electron/lib/agent-personal-mirror-100xx.cjs"),
);
const bridgeHtml = fs.readFileSync(
  path.join(devRoot, "Tool/P0004-Tool-Hub/public/hub-identity-bridge.html"),
  "utf8",
);

function captureIsolationInitScriptSource() {
  let captured = null;
  const ok = installMirrorSupabaseStorageIsolation(
    { addInitScript: (fn) => { captured = fn; } },
    "10001",
  );
  assert.equal(ok, true, "installMirrorSupabaseStorageIsolation must attach for mirror 10001");
  assert.equal(typeof captured, "function");
  return `(${captured.toString()})();`;
}

async function startFixtureServer() {
  const server = http.createServer((req, res) => {
    const reqPath = String(req.url || "/").split("?")[0];
    if (reqPath === "/hub-identity-bridge.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(bridgeHtml);
      return;
    }
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end("<!doctype html><html><head><title>Auth Smoke</title></head><body><h1>OK</h1></body></html>");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(() => resolve())),
  };
}

async function main() {
  // 1. Live P0003 :6003 SSO hygiene check
  const ssoRes = await fetch("http://127.0.0.1:6003/api/extensions/sso-session", {
    signal: AbortSignal.timeout(5000),
  });
  assert.equal(ssoRes.ok, true, "P0003 :6003 /api/extensions/sso-session must respond 200");
  const ssoJson = await ssoRes.json();
  for (const planeName of ["identity", "data"]) {
    const plane = ssoJson?.[planeName];
    if (plane && plane.user_provider !== "p0003-sso") {
      assert.equal(
        String(plane.refresh_token || ""),
        "",
        `P0003 shared SSO ${planeName} must not leak live non-p0003-sso refresh_token`,
      );
    }
  }

  const fixture = await startFixtureServer();
  const isoSource = captureIsolationInitScriptSource();
  let cdp = null;
  let cdpBridge = null;

  try {
    // 2. Context A: simulate cloned 0001 -> 10001 localStorage state before mirror isolation runs
    cdp = await openStealthCdpSession("9991", {
      ephemeral: true,
      targetUrl: `${fixture.baseUrl}/`,
      localStorageSeed: {
        "x1z10:hub-identity-v2": JSON.stringify({ access_token: "jwt-0001", refresh_token: "rt-0001", user_id: "u1", expires_at: 2000 }),
        "p0005:crm-session-v2": JSON.stringify({ access_token: "crm-0001", refresh_token: "rt-crm-0001" }),
        "sb-hub-api-auth-token": JSON.stringify({ access_token: "sb-0001", refresh_token: "rt-sb-0001" }),
        "user-pref:theme": "dark",
      },
    });
    const seedCheckUrl = `${fixture.baseUrl}/`;
    await cdp.send("Page.navigate", { url: seedCheckUrl });
    await new Promise((r) => setTimeout(r, 400));

    // Attach exact mirror initScript and reload to verify cloned auth tokens are wiped once while prefs stay
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: isoSource });
    await cdp.send("Page.reload", { ignoreCache: true });
    await new Promise((r) => setTimeout(r, 500));

    const afterIsolation = await cdpEvaluate(
      cdp.send,
      `({
        hub: localStorage.getItem("x1z10:hub-identity-v2"),
        crm: localStorage.getItem("p0005:crm-session-v2"),
        sb: localStorage.getItem("sb-hub-api-auth-token"),
        pref: localStorage.getItem("user-pref:theme"),
        marker: localStorage.getItem("__p0003_mirror_isolated"),
      })`,
    );
    assert.equal(afterIsolation.hub, null, "mirror must strip cloned x1z10:hub-identity-v2");
    assert.equal(afterIsolation.crm, null, "mirror must strip cloned p0005:crm-session-v2");
    assert.equal(afterIsolation.sb, null, "mirror must strip cloned sb-hub-api-auth-token");
    assert.equal(afterIsolation.pref, "dark", "mirror must keep non-auth user preferences");
    assert.equal(afterIsolation.marker, "1", "mirror must stamp __p0003_mirror_isolated");

    // Sign in inside mirror locally and reload: marker prevents second wipe
    await cdpEvaluate(
      cdp.send,
      `localStorage.setItem("x1z10:hub-identity-v2", JSON.stringify({ access_token: "jwt-10001", refresh_token: "rt-10001" }))`,
    );
    await cdp.send("Page.reload", { ignoreCache: true });
    await new Promise((r) => setTimeout(r, 400));
    const afterOwnLogin = await cdpEvaluate(
      cdp.send,
      `localStorage.getItem("x1z10:hub-identity-v2")`,
    );
    assert.match(String(afterOwnLogin || ""), /jwt-10001/, "mirror-own login must survive subsequent reloads");

    // 3. Context B: real Chromium iframe postMessage test against hub-identity-bridge.html
    cdpBridge = await openStealthCdpSession("9991", {
      ephemeral: true,
      targetUrl: `${fixture.baseUrl}/`,
    });
    await cdp.send("Page.navigate", { url: "about:blank" }).catch(() => null);
    await cdpBridge.send("Page.navigate", { url: `${fixture.baseUrl}/` });
    await new Promise((r) => setTimeout(r, 400));

    const bridgeResult = await cdpEvaluate(
      cdpBridge.send,
      `(async () => {
        const TYPE = "x1z10:hub-identity-bridge-v1";
        const frame = document.createElement("iframe");
        frame.src = "/hub-identity-bridge.html";
        document.body.appendChild(frame);
        await new Promise((resolve) => {
          frame.addEventListener("load", resolve, { once: true });
        });
        const rpc = (msg) => new Promise((resolve) => {
          const onMsg = (ev) => {
            if (ev.data && ev.data.type === TYPE && ev.data.action && ev.data.action.endsWith("-result")) {
              window.removeEventListener("message", onMsg);
              resolve(ev.data);
            }
          };
          window.addEventListener("message", onMsg);
          frame.contentWindow.postMessage({ type: TYPE, ...msg }, location.origin);
        });
        await rpc({ action: "clear" });
        const freshSet = await rpc({ action: "set", snapshot: { access_token: "fresh-t", refresh_token: "r2", user_id: "u-admin", expires_at: 5000 } });
        const staleSet = await rpc({ action: "set", snapshot: { access_token: "stale-t", refresh_token: "r1", user_id: "u-admin", expires_at: 3000 } });
        const got = await rpc({ action: "get" });
        return { freshSet, staleSet, got };
      })()`,
    );
    assert.equal(bridgeResult?.freshSet?.ok, true);
    assert.equal(bridgeResult?.staleSet?.staleSkipped, true, "bridge must reject stale same-user expires_at overwrite");
    assert.equal(bridgeResult?.got?.snapshot?.access_token, "fresh-t");

    console.log(
      JSON.stringify(
        {
          ok: true,
          ssoHygieneChecked: true,
          mirrorIsolationVerified: afterIsolation,
          bridgeStaleGuardVerified: {
            staleSkipped: bridgeResult?.staleSet?.staleSkipped,
            keptToken: bridgeResult?.got?.snapshot?.access_token,
          },
        },
        null,
        2,
      ),
    );
  } finally {
    await cdpBridge?.close().catch(() => null);
    await cdp?.close().catch(() => null);
    await fixture.close().catch(() => null);
  }
}

await main();
