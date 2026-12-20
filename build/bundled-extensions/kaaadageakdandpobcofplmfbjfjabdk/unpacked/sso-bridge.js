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

export const KNOWN_EXTENSION_IDS = Object.freeze({
  E0001: Object.freeze(["ijncodjbkblhandnfedcblgbbfpggdgp", "kaaadageakdandpobcofplmfbjfjabdk"]),
  E0002: Object.freeze(["ckalnmjdalpecadefcppeohmdgocgjlj"]),
});

const ALLOWED_PEER_EXTENSION_IDS = new Set([
  ...KNOWN_EXTENSION_IDS.E0001,
  ...KNOWN_EXTENSION_IDS.E0002,
]);

export function isPlausibleJwt(token) {
  const s = String(token || "").trim();
  if (!s) return false;
  const parts = s.split(".");
  if (parts.length !== 3) return false;
  try {
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = JSON.parse(atob(padded));
    return Boolean(json && (json.sub || json.role));
  } catch {
    return false;
  }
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

export async function pullSsoBundleFromPeersOrStealth({ selfCode } = {}) {
  const peers = peerIdsForSelf(selfCode);
  for (const peerId of peers) {
    const resp = await sendPeerExternalMessage(
      peerId,
      { type: "HUB_EXT_SSO_PULL", source: String(selfCode || "EXT") },
      850,
    );
    if (resp?.ok && resp?.hasSession && isValidSsoBundle(resp)) {
      return {
        ok: true,
        channel: `peer:${peerId}`,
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
        return {
          ok: true,
          channel: "p0003_broker",
          source: body.source || "p0003",
          identity: body.identity || null,
          data: body.data || null,
        };
      }
    }
  } catch {
    /* :6003 offline or older host */
  }

  return { ok: false };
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
