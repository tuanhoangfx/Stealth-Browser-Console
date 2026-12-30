/**
 * Shared Hub + P0020 Data Box Single-Sign-On (SSO) Bridge between E0001 Cookie Bridge and E0002 Browser Operator.
 *
 * Channels:
 *   1. Same-profile MV3 peer extension handshake (`chrome.runtime.sendMessage(peerId)` <-> `onMessageExternal`)
 *      with strict extension-ID whitelist (`E0001` <-> `E0002`). Works immediately in any open profile.
 *   2. Local authenticated P0003 Stealth Console loopback broker (`127.0.0.1:6003/api/extensions/sso-session`)
 *      so signing in once on any P0003 profile automatically signs in sibling extensions across profiles.
 */

export const STEALTH_SSO_SESSION_URL = "http://127.0.0.1:6003/api/extensions/sso-session";
export const STEALTH_P0003_SSO_STATUS_URL = "http://127.0.0.1:6003/api/extensions/p0003-sso-status";
export const STEALTH_P0003_AUTO_LOGIN_URL = "http://127.0.0.1:6003/api/extensions/p0003-auto-login";
export const STEALTH_EVENTS_URL = "http://127.0.0.1:6003/api/stealth/live-events";

export const KNOWN_EXTENSION_IDS = Object.freeze({
  E0001: Object.freeze([
    "ijncodjbkblhandnfedcblgbbfpggdgp",
    "kaaadageakdandpobcofplmfbjfjabdk",
    "ehlfggnaljhaehaaflmcojimgbolilcb",
  ]),
  E0002: Object.freeze([
    "ckalnmjdalpecadefcppeohmdgocgjlj",
    "kldoeipllnpkahkaceadgjpblglmdjck",
  ]),
});

const ALLOWED_PEER_EXTENSION_IDS = new Set([
  ...KNOWN_EXTENSION_IDS.E0001,
  ...KNOWN_EXTENSION_IDS.E0002,
]);

export function parseJwtClaims(token) {
  const s = String(token || "").trim();
  if (!s) return null;
  const parts = s.split(".");
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = JSON.parse(atob(padded));
    return json && typeof json === "object" ? json : null;
  } catch {
    return null;
  }
}

export function isPlausibleJwt(token) {
  const json = parseJwtClaims(token);
  return Boolean(json && (json.sub || json.role));
}

export function isJwtUnexpired(token, minRemainingSec = 60, nowSec = Math.floor(Date.now() / 1000)) {
  const json = parseJwtClaims(token);
  if (!json || !(json.sub || json.role)) return false;
  const exp = Number(json.exp || 0);
  if (!Number.isFinite(exp) || exp <= 0) return false;
  return exp - nowSec > minRemainingSec;
}

export function hasFreshDataPlane(bundle, minRemainingSec = 60) {
  return Boolean(bundle && typeof bundle === "object" && isJwtUnexpired(bundle?.data?.access_token, minRemainingSec));
}

export function isValidSsoBundle(bundle) {
  if (!bundle || typeof bundle !== "object") return false;
  const hasData = isPlausibleJwt(bundle?.data?.access_token);
  const hasIdentity = isPlausibleJwt(bundle?.identity?.access_token);
  return hasData || hasIdentity;
}

export function peerIdsForSelf(selfCode) {
  return selfCode === "E0001" ? KNOWN_EXTENSION_IDS.E0002 : KNOWN_EXTENSION_IDS.E0001;
}

function sendPeerExternalMessage(peerId, payload, timeoutMs = 900) {
  return new Promise((resolve) => {
    if (typeof chrome === "undefined" || !chrome?.runtime?.sendMessage) {
      resolve(null);
      return;
    }
    const selfId = String(chrome.runtime?.id || "").trim();
    if (!peerId || peerId === selfId) {
      resolve(null);
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);
    try {
      chrome.runtime.sendMessage(peerId, payload, (resp) => {
        void chrome.runtime?.lastError;
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(resp || null);
        }
      });
    } catch {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve(null);
      }
    }
  });
}

export async function pushSsoBundle({ selfCode, identity = null, data = null } = {}) {
  if (!isValidSsoBundle({ identity, data })) return { ok: false, skipped: true };
  const payload = {
    type: "HUB_EXT_SSO_PUSH",
    source: String(selfCode || "EXT"),
    updatedAt: new Date().toISOString(),
    identity: isPlausibleJwt(identity?.access_token) ? identity : null,
    data: isPlausibleJwt(data?.access_token) ? data : null,
  };
  const peers = peerIdsForSelf(selfCode);
  await Promise.allSettled([
    ...peers.map((peerId) => sendPeerExternalMessage(peerId, payload, 900)),
    fetch(STEALTH_SSO_SESSION_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(1400),
    }).catch(() => null),
  ]);
  return { ok: true };
}

export async function broadcastSsoLogout({ selfCode } = {}) {
  const peers = peerIdsForSelf(selfCode);
  await Promise.allSettled([
    ...peers.map((peerId) =>
      sendPeerExternalMessage(peerId, { type: "HUB_EXT_SSO_LOGOUT", source: String(selfCode || "EXT") }, 900),
    ),
    fetch(STEALTH_SSO_SESSION_URL, {
      method: "DELETE",
      signal: AbortSignal.timeout(1400),
    }).catch(() => null),
  ]);
  return { ok: true };
}

export async function pullSsoBundleFromPeersOrStealth({ selfCode, requireFreshData = true } = {}) {
  const peers = peerIdsForSelf(selfCode);
  const peerResponses = await Promise.all(
    peers.map((peerId) =>
      sendPeerExternalMessage(
        peerId,
        { type: "HUB_EXT_SSO_PULL", source: String(selfCode || "EXT") },
        850,
      ),
    ),
  );
  for (let i = 0; i < peers.length; i += 1) {
    const resp = peerResponses[i];
    if (resp?.ok && resp?.hasSession && isValidSsoBundle(resp)) {
      if (requireFreshData && !hasFreshDataPlane(resp, 60)) continue;
      return {
        ok: true,
        channel: `peer:${peers[i]}`,
        source: resp.source || "peer",
        identity: resp.identity || null,
        data: resp.data || null,
      };
    }
  }

  try {
    const r = await fetch(STEALTH_SSO_SESSION_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(1100),
    });
    if (r.ok) {
      const body = await r.json().catch(() => null);
      if (body?.ok && body?.hasSession && isValidSsoBundle(body)) {
        if (!requireFreshData || hasFreshDataPlane(body, 60)) {
          return {
            ok: true,
            channel: "p0003_broker",
            source: body.source || "p0003",
            identity: body.identity || null,
            data: body.data || null,
          };
        }
      }
    }
  } catch {
    /* :6003 offline or older host */
  }

  return { ok: false };
}

export async function fetchP0003SsoStatus() {
  try {
    const r = await fetch(STEALTH_P0003_SSO_STATUS_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(1200),
    });
    if (!r.ok) return { ok: false, hasP0003Account: false };
    const body = await r.json().catch(() => null);
    if (!body?.ok) return { ok: false, hasP0003Account: false };
    return {
      ok: true,
      hasP0003Account: Boolean(body.hasP0003Account),
      accountEmail: String(body.accountEmail || "").trim(),
      displayLabel: String(body.displayLabel || "").trim(),
      hasIdentity: Boolean(body.hasIdentity),
      hasDataSession: Boolean(body.hasDataSession),
      canMintDataSession: Boolean(body.canMintDataSession),
    };
  } catch {
    return { ok: false, hasP0003Account: false };
  }
}

export async function requestP0003AutoLogin({ profileCode = "", accountEmail = "", tabs = null } = {}) {
  try {
    let cleanCode = String(profileCode || "").trim();
    let tabSnapshots = Array.isArray(tabs) ? tabs : null;
    if (!cleanCode && !tabSnapshots && typeof chrome !== "undefined" && chrome?.tabs?.query) {
      const rawTabs = await chrome.tabs.query({}).catch(() => []);
      if (Array.isArray(rawTabs) && rawTabs.length > 0) {
        tabSnapshots = rawTabs.map((t) => ({
          url: String(t?.url || t?.pendingUrl || ""),
          title: String(t?.title || ""),
        }));
      }
    }
    const r = await fetch(STEALTH_P0003_AUTO_LOGIN_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        profileCode: cleanCode,
        ...(tabSnapshots ? { tabs: tabSnapshots } : {}),
        ...(accountEmail ? { accountEmail: String(accountEmail).trim() } : {}),
      }),
      signal: AbortSignal.timeout(9000),
    });
    const body = await r.json().catch(() => null);
    if (!r.ok || !body?.ok || !isValidSsoBundle(body)) {
      return {
        ok: false,
        blocked: Boolean(body?.blocked || r.status === 403),
        error: String(body?.error || `HTTP ${r.status}`),
      };
    }
    return {
      ok: true,
      channel: "p0003_auto_login",
      source: body.source || "P0003",
      accountEmail: String(body.accountEmail || "").trim(),
      identity: body.identity || null,
      data: body.data || null,
    };
  } catch (err) {
    return { ok: false, error: err?.message || "P0003 auto-login unreachable" };
  }
}

export function isAllowedPeerExtensionId(senderId = "") {
  return ALLOWED_PEER_EXTENSION_IDS.has(String(senderId || "").trim().toLowerCase());
}

export function registerSsoExternalListener({
  selfCode,
  readCurrentBundle,
  applyIncomingBundle,
  applyIncomingLogout,
} = {}) {
  if (typeof chrome === "undefined" || !chrome?.runtime?.onMessageExternal?.addListener) {
    return false;
  }
  chrome.runtime.onMessageExternal.addListener((msg, sender, sendResponse) => {
    if (!isAllowedPeerExtensionId(sender?.id)) return false;
    if (!msg || typeof msg !== "object") return false;

    if (msg.type === "HUB_EXT_SSO_PULL") {
      Promise.resolve(readCurrentBundle?.())
        .then((bundle) => {
          const valid = isValidSsoBundle(bundle);
          sendResponse({
            ok: true,
            hasSession: valid,
            source: selfCode,
            identity: valid ? bundle.identity || null : null,
            data: valid ? bundle.data || null : null,
          });
        })
        .catch(() => sendResponse({ ok: false, hasSession: false }));
      return true;
    }

    if (msg.type === "HUB_EXT_SSO_PUSH") {
      if (!isValidSsoBundle(msg)) {
        sendResponse({ ok: false, error: "invalid_sso_bundle" });
        return false;
      }
      Promise.resolve(applyIncomingBundle?.({ identity: msg.identity || null, data: msg.data || null, source: msg.source }))
        .then(() => sendResponse({ ok: true, accepted: true }))
        .catch((err) => sendResponse({ ok: false, error: String(err?.message || err) }));
      return true;
    }

    if (msg.type === "HUB_EXT_SSO_LOGOUT") {
      Promise.resolve(applyIncomingLogout?.({ source: msg.source }))
        .then(() => sendResponse({ ok: true, cleared: true }))
        .catch(() => sendResponse({ ok: false }));
      return true;
    }

    return false;
  });
  return true;
}

/**
 * Subscribe to P0003 loopback SSE `/api/stealth/live-events` (`topic === "p0003-auth"`) so extensions
 * auto-switch active accounts live whenever P0003 signs in, switches account, or signs out.
 */
export function startStealthAuthSseWatcher({ onAuthEvent } = {}) {
  if (typeof chrome === "undefined" || !chrome?.runtime?.id || typeof onAuthEvent !== "function") {
    return () => {};
  }
  let stopped = false;
  let retryTimer = null;
  let abortCtrl = null;
  let backoffMs = 2000;

  const scheduleReconnect = () => {
    if (stopped || retryTimer) return;
    const wait = backoffMs;
    backoffMs = Math.min(30_000, Math.round(backoffMs * 1.6));
    retryTimer = setTimeout(() => {
      retryTimer = null;
      void connectLoop();
    }, wait);
  };

  async function connectLoop() {
    if (stopped) return;
    abortCtrl = new AbortController();
    try {
      const res = await fetch(STEALTH_EVENTS_URL, {
        headers: { accept: "text/event-stream" },
        cache: "no-store",
        signal: abortCtrl.signal,
      });
      if (!res.ok || !res.body) {
        scheduleReconnect();
        return;
      }
      backoffMs = 2000;
      void fetchP0003SsoStatus()
        .then((st) => {
          if (stopped || !st?.ok) return;
          if (st.hasP0003Account && st.accountEmail) {
            return onAuthEvent({
              topic: "p0003-auth",
              signedIn: true,
              accountEmail: st.accountEmail,
              reconcile: true,
            });
          }
          if (!st.hasP0003Account) {
            return onAuthEvent({
              topic: "p0003-auth",
              signedIn: false,
              reconcile: true,
            });
          }
        })
        .catch(() => {});
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (!stopped) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let idx = buf.indexOf("\n\n");
        while (idx !== -1) {
          const frame = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          idx = buf.indexOf("\n\n");
          for (const line of frame.split(/\r?\n/)) {
            if (!line.startsWith("data:")) continue;
            try {
              const evt = JSON.parse(line.slice(5).trim());
              if (evt?.topic === "p0003-auth") {
                Promise.resolve(onAuthEvent(evt)).catch(() => {});
              }
            } catch {
              /* skip malformed frame */
            }
          }
        }
      }
    } catch {
      /* :6003 offline or aborted */
    } finally {
      abortCtrl = null;
      if (!stopped) scheduleReconnect();
    }
  }

  void connectLoop();
  return () => {
    stopped = true;
    if (retryTimer) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    try {
      abortCtrl?.abort();
    } catch {
      /* ignore */
    }
  };
}
