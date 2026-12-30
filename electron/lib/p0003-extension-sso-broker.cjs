"use strict";
/**
 * P0003 -> E0001/E0002 Extension Auto-Login SSO Broker (`p0003-extension-sso-broker.cjs`).
 *
 * Bridges P0003 Stealth Browser Console's signed-in Hub account into dual-plane
 * extension sessions (`identity` on `hub-api.infi28.com` + `data` on `sb-api.infi28.com`)
 * with strict loopback/extension origin validation and Buyer `8xxx` profile isolation.
 */

const fs = require("node:fs");
const path = require("node:path");

const vaultUserScope = require("./vault-user-scope.cjs");
const { resolveVaultConfig } = require("./twofa-vault-bridge.cjs");

const CANONICAL_HUB_SUPABASE_URL = "https://hub-api.infi28.com";
const CANONICAL_DATABOX_SUPABASE_URL = "https://sb-api.infi28.com";
const DEFAULT_INFI_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsImlhdCI6MTc4MzYxOTY3NiwiZXhwIjoyMDk4OTc5Njc2LCJyb2xlIjoiYW5vbiJ9.RFnTkDdTay00QnuIgHwv334Br8BtbQliQJEl89OLgwg";

const P0003_SSO_CACHE_TTL_MS = 12 * 60_000;
const P0003_JWT_MIN_REMAINING_SEC = 180;

/** @type {{ email: string, expiresAtMs: number, identity: object|null, data: object|null } | null} */
let _mintedCache = null;
/** @type {boolean} */
let _explicitP0003SignedOut = false;

function resolveP0003StatePath(userDataRoot) {
  const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
  return path.join(String(root || "."), "p0003-extension-sso.json");
}

function isPlausibleJwtToken(token) {
  const s = String(token || "").trim();
  if (!s) return false;
  const parts = s.split(".");
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return Boolean(payload && (payload.sub || payload.role));
  } catch {
    return false;
  }
}

function getJwtRemainingSec(token, nowSec = Math.floor(Date.now() / 1000)) {
  const s = String(token || "").trim();
  if (!s) return 0;
  const parts = s.split(".");
  if (parts.length !== 3) return 0;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    const exp = Number(payload?.exp || 0);
    if (!Number.isFinite(exp) || exp <= 0) return 0;
    return exp - nowSec;
  } catch {
    return 0;
  }
}

/**
 * Only allow loopback desktop callers, Electron `file://`, Chrome extension origins,
 * or headerless internal requests (MV3 service workers / curl / Node tests).
 * Blocks arbitrary public `https://` web pages from hitting the SSO broker via CORS.
 */
function isAllowedExtensionSsoOrigin(req) {
  const rawOrigin = String(req?.headers?.origin || "").trim();
  if (!rawOrigin || rawOrigin === "null") return true;
  if (/^chrome-extension:\/\/[a-z0-9]{16,64}$/i.test(rawOrigin)) return true;
  if (/^file:\/\//i.test(rawOrigin)) return true;
  try {
    const parsed = new URL(rawOrigin);
    if (
      parsed.protocol === "http:" &&
      (parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost" || parsed.hostname === "[::1]")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function isCustomer8xxxProfileCode(rawCode) {
  const s = String(rawCode || "").trim();
  if (!s) return false;
  const match = s.match(/^#?(\d{4,5})\b/);
  if (!match?.[1]) return false;
  const num = Number(match[1]);
  return Number.isFinite(num) && num >= 8000 && num <= 8999;
}

function normalizeEmailCandidate(raw) {
  const s = String(raw || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "";
  if (vaultUserScope.isBlockedPlaceholderVaultEmail?.(s)) return "";
  return s;
}

function formatSupabaseVerifySession(verifyBody, { canonicalUrl, anonKey, fallbackEmail = "" } = {}) {
  const token = String(verifyBody?.access_token || "").trim();
  if (!isPlausibleJwtToken(token)) return null;
  const user = verifyBody?.user && typeof verifyBody.user === "object" ? verifyBody.user : {};
  const meta = user.user_metadata && typeof user.user_metadata === "object" ? user.user_metadata : {};
  const appMeta = user.app_metadata && typeof user.app_metadata === "object" ? user.app_metadata : {};
  const userEmail = normalizeEmailCandidate(user.email || fallbackEmail);
  const fullName = String(meta.full_name || meta.name || "").trim();
  const loginId = String(meta.login_id || meta.username || "").trim();
  return {
    access_token: token,
    refresh_token: String(verifyBody?.refresh_token || "").trim(),
    expires_at: Number(verifyBody?.expires_at || 0) || undefined,
    expires_in: Number(verifyBody?.expires_in || 0) || undefined,
    token_type: String(verifyBody?.token_type || "bearer"),
    supabase_url: canonicalUrl,
    supabase_anon_key: anonKey || DEFAULT_INFI_SUPABASE_ANON_KEY,
    user_id: String(user.id || "").trim(),
    user_email: userEmail,
    user_role: String(appMeta.role || meta.role || "user").trim(),
    user_provider: "p0003-sso",
    ...(loginId ? { user_login_id: loginId } : {}),
    ...(fullName ? { user_full_name: fullName } : {}),
    ...(fullName || loginId ? { user_display_label: fullName || loginId } : {}),
    ...(userEmail ? { user_email_label: userEmail } : {}),
    ...(user.created_at ? { user_created_at: user.created_at } : {}),
    ...(user.last_sign_in_at ? { user_last_sign_in_at: user.last_sign_in_at } : {}),
  };
}

async function mintSupabaseSessionViaAdmin({
  url,
  serviceRoleKey,
  anonKey = DEFAULT_INFI_SUPABASE_ANON_KEY,
  canonicalUrl,
  email,
  fetchImpl = fetch,
} = {}) {
  const base = String(url || "").trim().replace(/\/+$/, "");
  const key = String(serviceRoleKey || "").trim();
  const normalizedEmail = normalizeEmailCandidate(email);
  if (!base || !key || !normalizedEmail) return null;

  try {
    const linkRes = await fetchImpl(`${base}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ type: "magiclink", email: normalizedEmail }),
      signal: AbortSignal.timeout(8000),
    });
    if (!linkRes.ok) return null;
    const linkJson = await linkRes.json().catch(() => null);
    const tokenHash = String(linkJson?.hashed_token || linkJson?.properties?.hashed_token || "").trim();
    if (!tokenHash) return null;

    const verifyRes = await fetchImpl(`${base}/auth/v1/verify`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: String(anonKey || key).trim(),
      },
      body: JSON.stringify({ type: "magiclink", token_hash: tokenHash }),
      signal: AbortSignal.timeout(8000),
    });
    if (!verifyRes.ok) return null;
    const verifyBody = await verifyRes.json().catch(() => null);
    return formatSupabaseVerifySession(verifyBody, {
      canonicalUrl: canonicalUrl || base,
      anonKey: anonKey || DEFAULT_INFI_SUPABASE_ANON_KEY,
      fallbackEmail: normalizedEmail,
    });
  } catch {
    return null;
  }
}

function readP0003SsoState(userDataRoot) {
  try {
    const fp = resolveP0003StatePath(userDataRoot);
    if (!fs.existsSync(fp)) return null;
    const parsed = JSON.parse(fs.readFileSync(fp, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function writeP0003SsoState(userDataRoot, state = {}) {
  try {
    const fp = resolveP0003StatePath(userDataRoot);
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    const tmp = `${fp}.tmp-${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(state), { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmp, fp);
  } catch {
    /* ignore write error */
  }
}

function clearP0003SsoState(userDataRoot) {
  _mintedCache = null;
  try {
    const fp = resolveP0003StatePath(userDataRoot);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch {
    /* ignore */
  }
}

function clearMintedP0003SsoCache() {
  _mintedCache = null;
}

function syncP0003RendererAuth({ userDataRoot, body = {}, writeSharedSso, clearSharedSso, readSharedSso } = {}) {
  if (body?.signedIn === false) {
    _explicitP0003SignedOut = true;
    clearP0003SsoState(userDataRoot);
    const shared = typeof readSharedSso === "function" ? readSharedSso(userDataRoot) : null;
    if (shared?.source === "P0003" && typeof clearSharedSso === "function") {
      clearSharedSso(userDataRoot);
    }
    return { ok: true, signedIn: false, cleared: true };
  }

  _explicitP0003SignedOut = false;
  const identity = isPlausibleJwtToken(body?.identity?.access_token) ? body.identity : null;
  const data = isPlausibleJwtToken(body?.data?.access_token) ? body.data : null;
  const hubEmail = normalizeEmailCandidate(
    body?.hubEmail || body?.accountEmail || identity?.user_email || identity?.user_email_label || data?.user_email,
  );
  if (!hubEmail && !identity && !data) {
    return { ok: false, error: "Missing active P0003 Hub session or email." };
  }
  if (hubEmail) {
    vaultUserScope.setVaultHubLoginEmail(hubEmail);
  }
  const prevState = readP0003SsoState(userDataRoot) || {};
  const nextIdentity = identity || (prevState.hubEmail === hubEmail ? prevState.identity : null) || null;
  const nextData = data || (prevState.hubEmail === hubEmail ? prevState.data : null) || null;

  writeP0003SsoState(userDataRoot, {
    hubEmail,
    identity: nextIdentity,
    data: nextData,
    updatedAt: new Date().toISOString(),
  });
  _mintedCache = null;

  if ((nextIdentity || nextData) && typeof writeSharedSso === "function") {
    writeSharedSso(userDataRoot, {
      source: "P0003",
      identity: nextIdentity,
      data: nextData,
    });
  }
  return {
    ok: true,
    signedIn: true,
    accountEmail: hubEmail,
    hasIdentity: Boolean(nextIdentity?.access_token),
    hasDataSession: Boolean(nextData?.access_token),
  };
}

function resolveActiveP0003AccountEmail({ userDataRoot, readSharedSso, explicitEmail = "" } = {}) {
  if (_explicitP0003SignedOut) return "";
  const explicit = normalizeEmailCandidate(explicitEmail);
  if (explicit) return explicit;

  const liveHub = normalizeEmailCandidate(vaultUserScope.getVaultHubLoginEmail());
  if (liveHub) return liveHub;

  const state = readP0003SsoState(userDataRoot);
  const stateEmail = normalizeEmailCandidate(
    state?.hubEmail || state?.identity?.user_email || state?.data?.user_email,
  );
  if (stateEmail) return stateEmail;

  const shared = typeof readSharedSso === "function" ? readSharedSso(userDataRoot) : null;
  if (shared?.source === "P0003") {
    const sharedEmail = normalizeEmailCandidate(
      shared?.identity?.user_email || shared?.identity?.user_email_label || shared?.data?.user_email,
    );
    if (sharedEmail) return sharedEmail;
  }

  if (vaultUserScope.isVaultDevScope()) {
    return normalizeEmailCandidate(vaultUserScope.resolveDevVaultEmail());
  }

  const forced = normalizeEmailCandidate(process.env.STEALTH_VAULT_SCOPE_EMAIL);
  if (forced) return forced;

  return "";
}

function getP0003SsoStatusSummary({ userDataRoot, readSharedSso } = {}) {
  const email = resolveActiveP0003AccountEmail({ userDataRoot, readSharedSso });
  if (!email) {
    return {
      ok: true,
      hasP0003Account: false,
      accountEmail: "",
      displayLabel: "",
      hasIdentity: false,
      hasDataSession: false,
      canMintDataSession: false,
    };
  }
  const state = readP0003SsoState(userDataRoot);
  const shared = typeof readSharedSso === "function" ? readSharedSso(userDataRoot) : null;
  const vaultCfg = resolveVaultConfig();
  const ident = state?.identity || (shared?.source === "P0003" ? shared.identity : null);
  const dat = state?.data || (shared?.source === "P0003" ? shared.data : null);
  const displayLabel = String(
    ident?.user_display_label || ident?.user_full_name || ident?.user_login_id || email.split("@")[0] || email,
  ).trim();
  const cachedReady = Boolean(
    _mintedCache &&
      _mintedCache.email === email &&
      _mintedCache.expiresAtMs > Date.now() &&
      isPlausibleJwtToken(_mintedCache.data?.access_token),
  );
  return {
    ok: true,
    hasP0003Account: true,
    accountEmail: email,
    displayLabel,
    hasIdentity: isPlausibleJwtToken(ident?.access_token) || getJwtRemainingSec(_mintedCache?.identity?.access_token) > 60,
    hasDataSession:
      cachedReady ||
      getJwtRemainingSec(dat?.access_token) > P0003_JWT_MIN_REMAINING_SEC,
    canMintDataSession: Boolean(vaultCfg?.url && vaultCfg?.key),
  };
}

async function resolveOrMintP0003AutoLoginBundle({
  userDataRoot,
  readSharedSso,
  writeSharedSso,
  explicitEmail = "",
  fetchImpl = fetch,
} = {}) {
  const email = resolveActiveP0003AccountEmail({ userDataRoot, readSharedSso, explicitEmail });
  if (!email) {
    return { ok: false, error: "Sign in to P0003 Stealth Browser Console first." };
  }

  const now = Date.now();
  if (
    _mintedCache &&
    _mintedCache.email === email &&
    _mintedCache.expiresAtMs > now &&
    getJwtRemainingSec(_mintedCache.data?.access_token) > P0003_JWT_MIN_REMAINING_SEC
  ) {
    return {
      ok: true,
      source: "P0003",
      accountEmail: email,
      identity: _mintedCache.identity,
      data: _mintedCache.data,
      cached: true,
    };
  }

  const state = readP0003SsoState(userDataRoot);
  const shared = typeof readSharedSso === "function" ? readSharedSso(userDataRoot) : null;

  let identity = null;
  for (const candidate of [state?.identity, shared?.identity]) {
    if (
      candidate &&
      normalizeEmailCandidate(candidate.user_email || candidate.user_email_label) === email &&
      getJwtRemainingSec(candidate.access_token) > P0003_JWT_MIN_REMAINING_SEC
    ) {
      identity = candidate;
      break;
    }
  }

  let data = null;
  for (const candidate of [state?.data, shared?.data]) {
    if (
      candidate &&
      normalizeEmailCandidate(candidate.user_email || candidate.user_email_label) === email &&
      getJwtRemainingSec(candidate.access_token) > P0003_JWT_MIN_REMAINING_SEC
    ) {
      data = candidate;
      break;
    }
  }

  if (!data) {
    const vaultCfg = resolveVaultConfig();
    const anonKey =
      String(vaultUserScope.readEnvValue?.("DATABOX_SUPABASE_ANON_KEY") || "").trim() ||
      DEFAULT_INFI_SUPABASE_ANON_KEY;
    if (vaultCfg?.url && vaultCfg?.key) {
      data = await mintSupabaseSessionViaAdmin({
        url: vaultCfg.url,
        serviceRoleKey: vaultCfg.key,
        anonKey,
        canonicalUrl: CANONICAL_DATABOX_SUPABASE_URL,
        email,
        fetchImpl,
      });
    }
  }

  if (!identity) {
    const hubUrl = String(vaultUserScope.readEnvValue?.("HUB_SUPABASE_URL") || CANONICAL_HUB_SUPABASE_URL).trim();
    const hubServiceKey = String(vaultUserScope.readEnvValue?.("HUB_SUPABASE_SERVICE_ROLE") || "").trim();
    const hubAnonKey =
      String(vaultUserScope.readEnvValue?.("HUB_SUPABASE_ANON_KEY") || "").trim() ||
      DEFAULT_INFI_SUPABASE_ANON_KEY;
    if (hubUrl && hubServiceKey) {
      identity = await mintSupabaseSessionViaAdmin({
        url: hubUrl,
        serviceRoleKey: hubServiceKey,
        anonKey: hubAnonKey,
        canonicalUrl: CANONICAL_HUB_SUPABASE_URL,
        email,
        fetchImpl,
      });
    }
  }

  if (!data?.access_token) {
    return {
      ok: false,
      error: `Could not resolve Workspace data session for P0003 account ${email}. Re-sign in to P0003 once to sync both planes.`,
    };
  }

  _mintedCache = {
    email,
    expiresAtMs: now + P0003_SSO_CACHE_TTL_MS,
    identity: identity || null,
    data,
  };

  writeP0003SsoState(userDataRoot, {
    hubEmail: email,
    identity: identity || null,
    data,
    updatedAt: new Date().toISOString(),
  });
  if (typeof writeSharedSso === "function") {
    writeSharedSso(userDataRoot, {
      source: "P0003",
      identity: identity || null,
      data,
    });
  }

  return {
    ok: true,
    source: "P0003",
    accountEmail: email,
    identity: identity || null,
    data,
    cached: false,
  };
}

module.exports = {
  CANONICAL_HUB_SUPABASE_URL,
  CANONICAL_DATABOX_SUPABASE_URL,
  isAllowedExtensionSsoOrigin,
  isCustomer8xxxProfileCode,
  isPlausibleJwtToken,
  getJwtRemainingSec,
  mintSupabaseSessionViaAdmin,
  syncP0003RendererAuth,
  resolveActiveP0003AccountEmail,
  getP0003SsoStatusSummary,
  resolveOrMintP0003AutoLoginBundle,
  clearP0003SsoState,
  clearMintedP0003SsoCache,
};
