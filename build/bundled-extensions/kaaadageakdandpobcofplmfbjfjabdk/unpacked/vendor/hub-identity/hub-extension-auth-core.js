/**
 * Canonical Dual-Plane Supabase + Cloudflare Worker Gateway Extension Auth SSOT (`E0001`, `E0002`).
 * Synced from `packages/hub-identity/e0001/hub-extension-auth-core.template.js` via `Tool/scripts/sync-hub-identity-vendor.cjs`.
 */

import {
  canonicalLoginId,
  hubDisplayEmail,
  isHubTechnicalAuthEmail,
  resolveHubLogin,
  sanitizeHubLoginInput,
} from "./hub-login.js";
import { signInWithHubPassword } from "./hub-auth-submit.js";
import { resolveHubLoginEmails } from "./hub-resolve-login.js";

export const AUTH_FETCH_TIMEOUT_MS = 16_000;
export const HUB_PASSWORD_RESET_REDIRECT = "https://infi28.com/";
export const HUB_AUTH_GATEWAY_SIGN_IN_URL = "https://api.infi28.com/hub/auth/sign-in";
export const HUB_AUTH_GATEWAY_SYNC_MIRROR_URL = "https://api.infi28.com/hub/auth/sync-mirror-password";
const HUB_AUTH_GATEWAY_SIGN_IN_FALLBACK_URLS = [
  HUB_AUTH_GATEWAY_SIGN_IN_URL,
  "https://api.infi28.net/hub/auth/sign-in",
  "https://hub.czpgo.workers.dev/__infi_proxy/api.infi28.com/hub/auth/sign-in",
  "https://databox.czpgo.workers.dev/__infi_proxy/api.infi28.com/hub/auth/sign-in",
];

function buildSupabaseAuthCandidateBases(supabaseUrl) {
  const clean = String(supabaseUrl ?? "").trim().replace(/\/$/, "");
  if (!clean) return [];
  const seen = new Set([clean]);
  if (/^https:\/\/hub-api\.infi28\.com$/i.test(clean)) {
    seen.add("https://hub-api.infi28.net");
    seen.add("https://hub.czpgo.workers.dev/__infi_proxy/hub-api.infi28.com");
    seen.add("https://databox.czpgo.workers.dev/__infi_proxy/hub-api.infi28.com");
  } else if (/^https:\/\/sb-api\.infi28\.com$/i.test(clean)) {
    seen.add("https://sb-api.infi28.net");
    seen.add("https://databox.czpgo.workers.dev/__infi_proxy/sb-api.infi28.com");
    seen.add("https://hub.czpgo.workers.dev/__infi_proxy/sb-api.infi28.com");
  }
  return Array.from(seen);
}

const INVALID_LOGIN = /invalid login credentials/i;
const EMPTY_AUTH_ERROR = /^(?:\{\}|\[\]|\[object Object\])$/i;
const HUB_SIGNIN_FAILED_MESSAGE = "Sign-in failed. Please try again.";
const HUB_SIGNUP_FAILED_MESSAGE =
  "Sign-up failed. Try a different User ID, or Sign In if this account already exists.";
const HUB_SIGNUP_ALREADY_REGISTERED_MESSAGE = "This User ID is already registered. Use Sign In.";
const GATEWAY_AUTH_STATUSES = new Set([502, 503, 504, 530]);
const AUTH_TRANSPORT_ERROR =
  /message port closed|receiving end does not exist|could not establish connection|asynchronous response by returning true|message channel closed|extension context invalidated/i;

export async function fetchWithTimeout(url, options = {}, timeoutMs = AUTH_FETCH_TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: ctrl.signal });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error(
        "Cannot reach Supabase Auth — request timed out. Check project status in Supabase Dashboard.",
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export function isJwtExpiredWithClock(auth, bufferSec = 60, nowMsFn = () => Date.now()) {
  if (!auth?.access_token) return true;
  const exp = Number(auth.expires_at);
  if (!exp) return false;
  return exp <= Math.floor(nowMsFn() / 1000) + bufferSec;
}

/**
 * JWT payload JSON — UTF-8 safe.
 * Bare `atob` + `JSON.parse` mojibakes Vietnamese `user_metadata.full_name` (Trần → Tráº§n).
 */
export function parseJwtPayload(accessToken) {
  try {
    const part = String(accessToken ?? "").split(".")[1];
    if (!part) return null;
    const pad = part.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (part.length % 4)) % 4);
    const binary = atob(pad);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder("utf-8").decode(bytes));
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function userIdFromJwt(accessToken) {
  return parseJwtPayload(accessToken)?.sub || null;
}

function emailFromJwt(accessToken) {
  return parseJwtPayload(accessToken)?.email || null;
}

/** Persist HubWorkspaceUserModal profile fields from Supabase Auth user object and/or JWT. */
export function userProfileFieldsFromAuthUser(user, accessToken = null, fallbackLogin = "") {
  const jwt = accessToken ? parseJwtPayload(accessToken) : null;
  const umeta = {
    ...(jwt?.user_metadata && typeof jwt.user_metadata === "object" ? jwt.user_metadata : {}),
    ...(user?.user_metadata && typeof user.user_metadata === "object" ? user.user_metadata : {}),
  };
  const ameta = {
    ...(jwt?.app_metadata && typeof jwt.app_metadata === "object" ? jwt.app_metadata : {}),
    ...(user?.app_metadata && typeof user.app_metadata === "object" ? user.app_metadata : {}),
  };
  const role = ameta.role ?? umeta.role ?? null;
  const provider = ameta.provider ?? umeta.provider ?? null;
  const rawLogin = String(umeta.login_id ?? umeta.username ?? "").trim();
  const fallbackTrim = String(fallbackLogin ?? "").trim();
  const fallbackId =
    fallbackTrim && !fallbackTrim.includes("@") ? canonicalLoginId(fallbackTrim) || fallbackTrim : "";
  const loginId = rawLogin || fallbackId || "";
  const fullName = String(umeta.full_name ?? umeta.display_name ?? umeta.name ?? "").trim();
  const displayLabel = fullName || loginId || "";
  const phone = String(umeta.phone ?? user?.phone ?? "").trim();
  const rawAuthEmail = String(user?.email ?? jwt?.email ?? "").trim();
  const emailLabel = hubDisplayEmail({
    contactEmail: umeta.contact_email,
    profileEmail: umeta.email,
    authEmail: rawAuthEmail,
  });
  const createdAt = user?.created_at ?? jwt?.created_at ?? umeta.created_at ?? null;
  const lastSignInAt = user?.last_sign_in_at ?? jwt?.last_sign_in_at ?? umeta.last_sign_in_at ?? null;
  return {
    ...(role != null ? { user_role: String(role) } : {}),
    ...(provider != null ? { user_provider: String(provider) } : {}),
    ...(createdAt ? { user_created_at: String(createdAt) } : {}),
    ...(lastSignInAt ? { user_last_sign_in_at: String(lastSignInAt) } : {}),
    ...(loginId ? { user_login_id: loginId } : {}),
    ...(fullName ? { user_full_name: fullName } : {}),
    ...(displayLabel ? { user_display_label: displayLabel } : {}),
    ...(phone ? { user_phone: phone } : {}),
    ...(emailLabel ? { user_email_label: emailLabel } : {}),
  };
}

export function isHtmlErrorBody(text) {
  const s = String(text ?? "").trim();
  if (!s) return false;
  return (
    /^<!doctype html/i.test(s) ||
    /^<html[\s>]/i.test(s) ||
    /cloudflare\.com\/5xx-error-landing/i.test(s) ||
    /cf-error-details|cf-browser-status|cf-wrapper/i.test(s)
  );
}

export function formatGatewayAuthError(status) {
  const code = GATEWAY_AUTH_STATUSES.has(Number(status)) ? Number(status) : 504;
  return `Sign-in service is offline (HTTP ${code}). The system may be temporarily paused — wait a moment and try again.`;
}

function gatewayStatusFromText(text) {
  const s = String(text ?? "");
  const fromCf = s.match(/errorcode_(\d{3})/i)?.[1];
  if (fromCf && GATEWAY_AUTH_STATUSES.has(Number(fromCf))) return Number(fromCf);
  const fromHttp = s.match(/\b(502|503|504|530)\b/)?.[1];
  return fromHttp ? Number(fromHttp) : 0;
}

export function isAuthTransportError(raw) {
  return AUTH_TRANSPORT_ERROR.test(String(raw?.message ?? raw ?? ""));
}

export function createFormatAuthGateError({
  invalidCredentialsCopy = "Incorrect username/email/phone or password. Use the same credentials as Tool Hub (P0004).",
  networkErrorCopy = "Cannot reach Tool Hub or workspace data API (Home Server). Cloudflare tunnel or hub-api may be down — retry in a moment.",
  transportErrorCopy = "Sign-in was interrupted. Retry only if the sidebar does not show your user.",
} = {}) {
  return function formatAuthGateError(raw, intent = "signin") {
    const text = String(raw?.message ?? raw ?? "").trim();
    if (!text || EMPTY_AUTH_ERROR.test(text) || /^\d+$/.test(text)) {
      return intent === "signup" ? HUB_SIGNUP_FAILED_MESSAGE : HUB_SIGNIN_FAILED_MESSAGE;
    }
    const lower = text.toLowerCase();
    if (/already registered|already been registered|user already exists|email_exists|user_already_exists/.test(lower)) {
      return HUB_SIGNUP_ALREADY_REGISTERED_MESSAGE;
    }
    if (lower.includes("invalid login credentials")) {
      return invalidCredentialsCopy;
    }
    if (text === "Failed to fetch" || lower.includes("networkerror") || lower.includes("load failed")) {
      return networkErrorCopy;
    }
    if (
      isHtmlErrorBody(text) ||
      /cloudflare\.com\/5xx-error-landing|cf-browser-status|gateway timeout|errorcode_50[234]|errorcode_530/i.test(text)
    ) {
      return formatGatewayAuthError(gatewayStatusFromText(text) || 504);
    }
    if (isAuthTransportError(text)) {
      return transportErrorCopy;
    }
    if (text.length > 260) {
      return intent === "signup" ? HUB_SIGNUP_FAILED_MESSAGE : HUB_SIGNIN_FAILED_MESSAGE;
    }
    return text;
  };
}

export function shouldProbeExtensionHubAuth(message) {
  const lower = String(message ?? "").toLowerCase();
  if (!lower) return false;
  return /offline|paused|unavailable|cannot reach|timed out|timeout|network error|failed to fetch|tunnel|cloudflare|hub-api|http (?:429|5\d\d)/.test(
    lower,
  );
}

async function readExtensionMaintenancePayload(res) {
  try {
    const ct = String(res.headers?.get?.("content-type") ?? "").toLowerCase();
    if (ct && !ct.includes("json")) return null;
    const payload = await res.clone().json().catch(() => null);
    if (!payload || typeof payload !== "object") return null;
    const explicit = String(payload.maintenanceMessage ?? "").trim();
    if (explicit) return explicit;
    if (payload.maintenance === true || payload.ok === false) {
      const msg = String(payload.message ?? payload.error ?? "").trim();
      if (msg) return msg;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export async function probeExtensionMaintenanceBanner(fetchImpl = fetch) {
  const fetchProbe = async (url) => {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
    try {
      const res = await fetchImpl(url, { method: "GET", signal: ctrl?.signal });
      const maintenanceMessage = await readExtensionMaintenancePayload(res);
      return { res, maintenanceMessage };
    } catch {
      return null;
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  };

  const gateway = await fetchProbe("https://api.infi28.com/health");
  if (gateway?.maintenanceMessage) {
    return {
      outage: true,
      httpStatus: gateway.res.status,
      message: gateway.maintenanceMessage,
    };
  }

  let lastOutageStatus = null;
  let lastMaintenanceMsg = null;
  for (const url of [
    "https://hub-api.infi28.com/auth/v1/health",
    "https://hub.czpgo.workers.dev/__infi_proxy/hub-api.infi28.com/auth/v1/health",
  ]) {
    const probed = await fetchProbe(url);
    if (!probed) return null;
    if (probed.maintenanceMessage) {
      return {
        outage: true,
        httpStatus: probed.res.status,
        message: probed.maintenanceMessage,
      };
    }
    if (probed.res.ok || (probed.res.status >= 200 && probed.res.status < 500)) {
      return null;
    }
    if (GATEWAY_AUTH_STATUSES.has(probed.res.status) || probed.res.status >= 500) {
      lastOutageStatus = probed.res.status;
      lastMaintenanceMsg = probed.maintenanceMessage;
    }
  }
  if (lastOutageStatus !== null) {
    return {
      outage: true,
      httpStatus: lastOutageStatus,
      message:
        lastMaintenanceMsg ||
        `Tool Hub system is temporarily paused or offline (HTTP ${lastOutageStatus}). Sign-in may be unavailable.`,
    };
  }
  return null;
}

export async function probeExtensionHubEndpoints(fetchImpl = fetch) {
  const targets = [
    { id: "hubApi", label: "hub-api.infi28.com", url: "https://hub-api.infi28.com/auth/v1/health" },
    { id: "apiGateway", label: "api.infi28.com", url: "https://api.infi28.com/health" },
    { id: "hubMirrorNet", label: "hub-api.infi28.net", url: "https://hub-api.infi28.net/auth/v1/health" },
    {
      id: "hubWorker",
      label: "hub.czpgo.workers.dev",
      url: "https://hub.czpgo.workers.dev/__infi_proxy/hub-api.infi28.com/auth/v1/health",
    },
  ];
  const probeOne = async (target) => {
    const started = Date.now();
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 3500) : null;
    try {
      const res = await fetchImpl(target.url, { method: "GET", signal: ctrl?.signal });
      let detail = `HTTP ${res.status}`;
      let maintenanceMessage = null;
      if (String(res.headers?.get?.("content-type") ?? "").toLowerCase().includes("json")) {
        const payload = await res.clone().json().catch(() => null);
        if (payload?.maintenanceMessage) {
          maintenanceMessage = String(payload.maintenanceMessage).trim();
          detail = maintenanceMessage;
        }
      }
      return {
        id: target.id,
        label: target.label,
        ok: res.status >= 200 && res.status < 500 && !maintenanceMessage,
        status: res.status,
        detail,
        ms: Date.now() - started,
      };
    } catch (err) {
      return {
        id: target.id,
        label: target.label,
        ok: false,
        status: 0,
        detail: err?.name === "AbortError" ? "Timeout" : err?.message || "Failed to fetch",
        ms: Date.now() - started,
      };
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  };
  const primary = await Promise.all(targets.slice(0, 2).map(probeOne));
  const checks = primary.some((c) => c.ok) ? primary : [...primary, ...(await Promise.all(targets.slice(2).map(probeOne)))];
  return {
    ok: checks.some((c) => c.ok),
    summary: checks.map((c) => `${c.label}: ${c.detail}`).join(" · "),
    checks,
  };
}

export function parseApiErrorBody(text) {
  const raw = String(text ?? "");
  if (isHtmlErrorBody(raw)) return "";
  try {
    const j = JSON.parse(raw);
    return j.message || j.error_description || j.msg || (typeof j.error === "string" ? j.error : "") || "";
  } catch {
    return raw.length > 180 ? "" : raw;
  }
}

function sessionFromGrantedPayload(data, config, fallbackEmail, fallbackLogin = "") {
  const now = Math.floor(Date.now() / 1000);
  const access_token = data.access_token;
  const user = data.user ?? null;
  return {
    access_token,
    refresh_token: data.refresh_token,
    expires_at: data.expires_at ?? now + (data.expires_in ?? 3600),
    supabase_url: String(config.supabase_url ?? "").replace(/\/$/, ""),
    supabase_anon_key: config.supabase_anon_key,
    user_id: user?.id ?? userIdFromJwt(access_token),
    user_email: user?.email ?? emailFromJwt(access_token) ?? fallbackEmail,
    ...userProfileFieldsFromAuthUser(user, access_token, fallbackLogin),
  };
}

function isGatewayUnavailableError(message) {
  const text = String(message ?? "");
  return (
    GATEWAY_AUTH_STATUSES.has(gatewayStatusFromText(text)) ||
    /sign-in service is offline|failed to fetch|timed out|aborted/i.test(text)
  );
}

/** Fallback only — P0005/P0020 grant hub-api first; Worker is the slow/530 path. */
async function signInViaHubGateway(loginInput, password, config) {
  let lastError = null;
  for (let i = 0; i < HUB_AUTH_GATEWAY_SIGN_IN_FALLBACK_URLS.length; i += 1) {
    const gatewayUrl = HUB_AUTH_GATEWAY_SIGN_IN_FALLBACK_URLS[i];
    const hasMore = i < HUB_AUTH_GATEWAY_SIGN_IN_FALLBACK_URLS.length - 1;
    try {
      const res = await fetchWithTimeout(
        gatewayUrl,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ login: loginInput, password }),
        },
        i === 0 ? 10_000 : 6_000,
      );
      const text = await res.text();
      if (isHtmlErrorBody(text) || GATEWAY_AUTH_STATUSES.has(res.status)) {
        lastError = formatGatewayAuthError(res.status);
        if (hasMore) continue;
        return { session: null, error: lastError };
      }
      if (res.status === 404 && hasMore) {
        lastError = `Sign-in failed (${res.status})`;
        continue;
      }
      let payload = null;
      try {
        payload = JSON.parse(text);
      } catch {
        return { session: null, error: parseApiErrorBody(text) || `Sign-in failed (${res.status})` };
      }
      if (!res.ok || !payload?.ok || !payload?.session?.access_token) {
        return {
          session: null,
          error: payload?.error || parseApiErrorBody(text) || `Sign-in failed (${res.status})`,
        };
      }
      return {
        session: sessionFromGrantedPayload(
          payload.session,
          config,
          payload.authEmail || loginInput,
          loginInput,
        ),
        error: null,
      };
    } catch (err) {
      lastError = err?.message ?? String(err);
      if (hasMore) continue;
      return { session: null, error: lastError };
    }
  }
  return { session: null, error: lastError || HUB_SIGNIN_FAILED_MESSAGE };
}

export async function signUpWithPassword(email, password, config, resolved = null) {
  const supabase_url = String(config?.supabase_url ?? config?.url ?? "").replace(/\/$/, "");
  const supabase_anon_key = config?.supabase_anon_key ?? config?.anonKey ?? "";
  if (!supabase_url || !supabase_anon_key) {
    throw new Error("Supabase is not configured.");
  }
  const url = `${supabase_url}/auth/v1/signup`;
  const body = { email: String(email).trim(), password };
  if (resolved?.loginId) {
    body.data = {
      full_name: resolved.loginId,
      login_id: resolved.loginId,
    };
  }
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: {
      apikey: supabase_anon_key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(parseApiErrorBody(text) || `Sign-up failed (${res.status})`);
  }
  const data = JSON.parse(text);
  if (data.access_token) {
    const now = Math.floor(Date.now() / 1000);
    const access_token = data.access_token;
    return {
      access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at ?? now + (data.expires_in ?? 3600),
      supabase_url,
      supabase_anon_key,
      user_id: data.user?.id ?? userIdFromJwt(access_token),
      user_email: data.user?.email ?? emailFromJwt(access_token) ?? String(email).trim(),
      ...userProfileFieldsFromAuthUser(data.user, access_token, resolved?.loginId ?? ""),
    };
  }
  return null;
}

/** Direct GoTrue `grant_type=password` first, falling back to `.infi28.net` / `*.czpgo.workers.dev` and `signInViaHubGateway` on 5xx/timeout/network errors. */
export async function signInWithPassword(email, password, config) {
  const supabase_url = String(config?.supabase_url ?? config?.url ?? "").replace(/\/$/, "");
  const supabase_anon_key = config?.supabase_anon_key ?? config?.anonKey ?? "";
  if (!supabase_url || !supabase_anon_key) {
    throw new Error("Supabase is not configured.");
  }
  const plane = { supabase_url, supabase_anon_key };
  const emailTrim = String(email).trim();
  const candidateBases = buildSupabaseAuthCandidateBases(supabase_url);
  let lastErr = null;
  for (let i = 0; i < candidateBases.length; i += 1) {
    const candidateBase = candidateBases[i];
    const url = `${candidateBase}/auth/v1/token?grant_type=password`;
    try {
      const res = await fetchWithTimeout(
        url,
        {
          method: "POST",
          headers: {
            apikey: supabase_anon_key,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: emailTrim, password }),
        },
        i === 0 ? AUTH_FETCH_TIMEOUT_MS : 6_000,
      );
      const text = await res.text();
      if (!res.ok) {
        if (GATEWAY_AUTH_STATUSES.has(res.status)) {
          lastErr = new Error(formatGatewayAuthError(res.status));
          if (i < candidateBases.length - 1) continue;
          throw lastErr;
        }
        throw new Error(parseApiErrorBody(text) || `Sign-in failed (${res.status})`);
      }
      const data = JSON.parse(text);
      if (!data?.access_token) throw new Error("No Hub session returned.");
      return sessionFromGrantedPayload(data, plane, emailTrim);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      lastErr = err instanceof Error ? err : new Error(msg);
      if (!INVALID_LOGIN.test(msg) && isGatewayUnavailableError(msg) && i < candidateBases.length - 1) {
        continue;
      }
      break;
    }
  }
  const msg = lastErr?.message || HUB_SIGNIN_FAILED_MESSAGE;
  if (
    !/hub-api\.infi/i.test(supabase_url) ||
    INVALID_LOGIN.test(msg) ||
    !isGatewayUnavailableError(msg)
  ) {
    throw lastErr instanceof Error ? lastErr : new Error(msg);
  }
  const viaGateway = await signInViaHubGateway(emailTrim, password, plane);
  if (viaGateway.session) return viaGateway.session;
  throw new Error(viaGateway.error || msg);
}

async function trySignInWithPassword(authEmail, password, config) {
  try {
    const session = await signInWithPassword(authEmail, password, config);
    return { session, error: null };
  } catch (err) {
    return { session: null, error: err?.message ?? String(err) };
  }
}

function dataMirrorEmail(_login, extraAuthEmails = []) {
  return extraAuthEmails.find(Boolean) || "";
}

export async function syncMirrorPasswordOnGateway({ mirrorEmail, password, loginInput }) {
  const email = String(mirrorEmail ?? "").trim().toLowerCase();
  if (!email || !password || String(password).length < 6) {
    return { ok: false, error: "Invalid mirror email or password." };
  }
  try {
    const res = await fetchWithTimeout(
      HUB_AUTH_GATEWAY_SYNC_MIRROR_URL,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mirrorEmail: email,
          password,
          ...(loginInput ? { login: String(loginInput).trim() } : {}),
        }),
      },
      10_000,
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.error || `HTTP ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err?.message ?? String(err) };
  }
}

async function mirrorDataBoxSignUp(login, password, dataConfig, resolved, extraAuthEmails) {
  const primaryEmail = dataMirrorEmail(login, extraAuthEmails);
  if (!primaryEmail) {
    return { session: null, error: "Username sign-in requires resolve-login." };
  }
  const synced = await syncMirrorPasswordOnGateway({
    mirrorEmail: primaryEmail,
    password,
    loginInput: login,
  });
  if (synced.ok) {
    const retried = await trySignInWithPassword(primaryEmail, password, dataConfig);
    if (retried.session) return retried;
  }
  try {
    const mirrored = await signUpWithPassword(primaryEmail, password, dataConfig, resolved);
    if (mirrored) return { session: mirrored, error: null };
    return { session: null, error: "Data Box mirror sign-up returned no session." };
  } catch (err) {
    return { session: null, error: err?.message ?? String(err) };
  }
}

async function authenticateDataBoxSession(loginInput, password, mode, dataConfig, resolved, options = {}) {
  const login = sanitizeHubLoginInput(loginInput);
  const { extraAuthEmails = [], resolveLookup = "skipped" } = options;

  if (mode === "signup") {
    const primaryEmail = dataMirrorEmail(login, extraAuthEmails);
    if (!primaryEmail) {
      return { session: null, error: "Username sign-in requires resolve-login." };
    }
    const signedUp = await signUpWithPassword(primaryEmail, password, dataConfig, resolved);
    if (signedUp) return { session: signedUp, error: null };
    return trySignInWithPassword(primaryEmail, password, dataConfig);
  }

  const attempt = async (authEmail) => {
    const result = await trySignInWithPassword(authEmail, password, dataConfig);
    return {
      data: { session: result.session },
      error: result.error ? new Error(result.error) : null,
    };
  };

  const signIn = await signInWithHubPassword(login, attempt, "signin", {
    extraAuthEmails,
    resolveLookup,
  });
  if (!signIn.error && signIn.data?.session) {
    return { session: signIn.data.session, error: null };
  }

  const lastError = signIn.error?.message ?? null;
  return {
    session: null,
    error: lastError ?? "Data Box sign-in failed.",
    needsMirrorSignUp: Boolean(lastError && INVALID_LOGIN.test(lastError)),
  };
}

export function createExtensionAuthSessionKit({
  identityUrl,
  identityAnonKey,
  dataUrl,
  dataAnonKey,
  defaultIdentityStorageKey,
  defaultAuthStorageKey,
  hubFirst = false,
  requireDataSession = false,
  requireUserJwtForHeaders = false,
  missingUserJwtError = "Sign in to access Data Box.",
  nowMsFn = () => Date.now(),
  invalidCredentialsCopy,
  networkErrorCopy,
  transportErrorCopy,
}) {
  const formatAuthGateError = createFormatAuthGateError({
    invalidCredentialsCopy,
    networkErrorCopy,
    transportErrorCopy,
  });

  function isJwtExpired(auth, bufferSec = 60) {
    return isJwtExpiredWithClock(auth, bufferSec, nowMsFn);
  }

  function userHeaders(auth, extra = {}) {
    if (requireUserJwtForHeaders) {
      const token = String(auth?.access_token || "").trim();
      const anonKey = auth?.supabase_anon_key || dataAnonKey;
      if (!token) {
        throw new Error(missingUserJwtError);
      }
      return {
        apikey: anonKey,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
        ...extra,
      };
    }
    const token = auth?.access_token || auth.supabase_anon_key;
    return {
      apikey: auth.supabase_anon_key,
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      ...extra,
    };
  }

  async function refreshAuthIfNeeded(auth, storageKey) {
    if (!auth?.refresh_token || !auth?.supabase_url || !auth?.supabase_anon_key) {
      return auth;
    }
    if (!isJwtExpired(auth)) return auth;

    const candidateBases = buildSupabaseAuthCandidateBases(auth.supabase_url);
    for (let i = 0; i < candidateBases.length; i += 1) {
      const url = `${candidateBases[i]}/auth/v1/token?grant_type=refresh_token`;
      const hasMore = i < candidateBases.length - 1;
      try {
        const res = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: {
              apikey: auth.supabase_anon_key,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ refresh_token: auth.refresh_token }),
          },
          i === 0 ? 10_000 : 5_000,
        );
        if (!res.ok) {
          if (hasMore && GATEWAY_AUTH_STATUSES.has(res.status)) continue;
          return auth;
        }
        const data = await res.json();
        const now = Math.floor(Date.now() / 1000);
        const updated = {
          ...auth,
          access_token: data.access_token,
          refresh_token: data.refresh_token ?? auth.refresh_token,
          expires_at: data.expires_at ?? now + (data.expires_in ?? 3600),
          ...userProfileFieldsFromAuthUser(data.user, data.access_token, auth.user_login_id ?? ""),
        };
        if (storageKey && globalThis.chrome?.storage?.local?.set) {
          await chrome.storage.local.set({ [storageKey]: updated });
        }
        return updated;
      } catch {
        if (hasMore) continue;
        return auth;
      }
    }
    return auth;
  }

  async function requestHubPasswordReset(loginInput) {
    const login = sanitizeHubLoginInput(loginInput);
    const resolved = resolveHubLogin(login);
    if (!resolved.isEmailLogin || isHubTechnicalAuthEmail(resolved.authEmail)) {
      return "Link email on Tool Hub (Account), or ask an admin to reset your password.";
    }
    const candidateBases = buildSupabaseAuthCandidateBases(identityUrl);
    let lastErr = null;
    for (let i = 0; i < candidateBases.length; i += 1) {
      const url = `${candidateBases[i]}/auth/v1/recover`;
      const hasMore = i < candidateBases.length - 1;
      try {
        const res = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: {
              apikey: identityAnonKey,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              email: resolved.authEmail,
              gotrue_meta_security: {},
              redirect_to: HUB_PASSWORD_RESET_REDIRECT,
            }),
          },
          i === 0 ? AUTH_FETCH_TIMEOUT_MS : 6_000,
        );
        const text = await res.text();
        if (!res.ok) {
          if (hasMore && GATEWAY_AUTH_STATUSES.has(res.status)) continue;
          return formatAuthGateError(
            parseApiErrorBody(text) || formatGatewayAuthError(res.status) || `Password reset failed (${res.status})`,
          );
        }
        return "Check your inbox for a Hub password reset link.";
      } catch (err) {
        lastErr = err;
        if (hasMore) continue;
        return formatAuthGateError(err);
      }
    }
    return formatAuthGateError(lastErr || new Error("Password reset failed."));
  }

  async function updateExtensionUserPassword(
    newPassword,
    {
      identity,
      auth,
      loginId,
      identityStorageKey = defaultIdentityStorageKey,
      authStorageKey = defaultAuthStorageKey,
    } = {},
  ) {
    const pwd = String(newPassword ?? "").trim();
    if (pwd.length < 6) {
      return { ok: false, message: "Password must be at least 6 characters." };
    }
    const liveIdentity = await refreshAuthIfNeeded(identity, identityStorageKey);
    if (!liveIdentity?.access_token) {
      return { ok: false, message: "Hub session expired. Sign out and sign in again." };
    }
    const hubTargetUrl = `${String(liveIdentity.supabase_url || identityUrl).replace(/\/$/, "")}/auth/v1/user`;
    const hubKey = liveIdentity.supabase_anon_key || identityAnonKey;
    const hubRes = await fetchWithTimeout(hubTargetUrl, {
      method: "PUT",
      headers: {
        apikey: hubKey,
        Authorization: `Bearer ${liveIdentity.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password: pwd }),
    });
    const hubText = await hubRes.text();
    if (!hubRes.ok) {
      return {
        ok: false,
        message: formatAuthGateError(parseApiErrorBody(hubText) || `Unable to update password (${hubRes.status})`),
      };
    }
    const liveAuth = await refreshAuthIfNeeded(auth, authStorageKey);
    let dataUpdated = false;
    if (liveAuth?.access_token) {
      const dataTargetUrl = `${String(liveAuth.supabase_url || dataUrl).replace(/\/$/, "")}/auth/v1/user`;
      const dKey = liveAuth.supabase_anon_key || dataAnonKey;
      const dataRes = await fetchWithTimeout(dataTargetUrl, {
        method: "PUT",
        headers: {
          apikey: dKey,
          Authorization: `Bearer ${liveAuth.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password: pwd }),
      }).catch(() => null);
      dataUpdated = Boolean(dataRes?.ok);
    }
    if (!dataUpdated) {
      const mirrorEmail = liveAuth?.user_email || liveIdentity?.user_email || "";
      const loginInput = loginId || liveIdentity?.user_login_id || mirrorEmail;
      if (mirrorEmail) {
        await syncMirrorPasswordOnGateway({ mirrorEmail, password: pwd, loginInput });
      }
    }
    return { ok: true, message: "Password updated." };
  }

  async function signInWorkspaceDual(loginInput, password, mode = "signin") {
    const t0 = Date.now();
    const login = sanitizeHubLoginInput(loginInput);
    const resolved = resolveHubLogin(login);

    const identityConfig = {
      supabase_url: identityUrl,
      supabase_anon_key: identityAnonKey,
    };
    const dataConfig = {
      supabase_url: dataUrl,
      supabase_anon_key: dataAnonKey,
    };

    const identityAttempt = async (authEmail) => {
      if (mode === "signup") {
        const signedUp = await signUpWithPassword(authEmail, password, identityConfig, resolved);
        if (signedUp) return { data: { session: signedUp }, error: null };
        const fallback = await trySignInWithPassword(authEmail, password, identityConfig);
        return {
          data: { session: fallback.session },
          error: fallback.error ? new Error(fallback.error) : null,
        };
      }
      const result = await trySignInWithPassword(authEmail, password, identityConfig);
      return {
        data: { session: result.session },
        error: result.error ? new Error(result.error) : null,
      };
    };

    let extraAuthEmails = [];
    let resolveLookup = "skipped";
    if (mode === "signin") {
      const lookup = await resolveHubLoginEmails(login);
      extraAuthEmails = lookup.emails;
      resolveLookup = lookup.lookup;
    }
    const resolveMs = Date.now() - t0;

    const tIdentityStart = Date.now();
    const tDataStart = Date.now();
    let identityResult;
    let dataSession = null;
    let dataError = null;
    let dataPending = null;
    let identityMs = 0;
    let dataMs = 0;

    if (mode === "signin" && hubFirst) {
      const planeOptions = { extraAuthEmails, resolveLookup };
      const identityPromise = signInWithHubPassword(login, identityAttempt, mode, planeOptions).then(
        (r) => {
          identityMs = Date.now() - tIdentityStart;
          return r;
        },
      );
      const dataPromise = authenticateDataBoxSession(
        login,
        password,
        mode,
        dataConfig,
        resolved,
        planeOptions,
      ).then((r) => {
        dataMs = Date.now() - tDataStart;
        return r;
      });
      identityResult = await identityPromise;
      dataPending = dataPromise.then(async (dataRes) => {
        let session = dataRes.session;
        let error = dataRes.error;
        if (dataRes.needsMirrorSignUp && !session) {
          const mirrorEmails = extraAuthEmails.length
            ? extraAuthEmails
            : [identityResult?.authEmail || identityResult?.data?.session?.user_email].filter(Boolean);
          const mirrored = await mirrorDataBoxSignUp(login, password, dataConfig, resolved, mirrorEmails);
          session = mirrored.session;
          error = mirrored.session ? null : (mirrored.error ?? error);
        }
        return { session, error, dataMs: Date.now() - tDataStart };
      });
    } else if (mode === "signin") {
      const planeOptions = { extraAuthEmails, resolveLookup };
      const [idRes, rawDataRes] = await Promise.all([
        signInWithHubPassword(login, identityAttempt, mode, planeOptions).then((r) => {
          identityMs = Date.now() - tIdentityStart;
          return r;
        }),
        authenticateDataBoxSession(login, password, mode, dataConfig, resolved, planeOptions).then((r) => {
          dataMs = Date.now() - tDataStart;
          return r;
        }),
      ]);
      identityResult = idRes;
      dataSession = rawDataRes.session;
      dataError = rawDataRes.error;
      if (!identityResult.error && identityResult.data?.session && rawDataRes.needsMirrorSignUp && !dataSession) {
        const mirrorEmails = extraAuthEmails.length
          ? extraAuthEmails
          : [identityResult.authEmail || identityResult.data.session.user_email].filter(Boolean);
        const mirrored = await mirrorDataBoxSignUp(login, password, dataConfig, resolved, mirrorEmails);
        dataSession = mirrored.session;
        dataError = mirrored.session ? null : (mirrored.error ?? dataError);
        dataMs = Date.now() - tDataStart;
      }
    } else {
      identityResult = await signInWithHubPassword(login, identityAttempt, mode);
      identityMs = Date.now() - tIdentityStart;
      const mirrorEmails = [identityResult.authEmail || resolved.authEmail].filter(Boolean);
      const dataRes = await authenticateDataBoxSession(login, password, mode, dataConfig, resolved, {
        extraAuthEmails: mirrorEmails,
      });
      dataMs = Date.now() - tDataStart;
      dataSession = dataRes.session;
      dataError = dataRes.error;
    }

    if (identityResult.error) throw identityResult.error;
    const rawIdentity = identityResult.data?.session;
    if (!rawIdentity) {
      throw new Error(
        mode === "signup" ? "Check your email to confirm sign-up on Tool Hub." : "No Hub session returned.",
      );
    }
    const fallbackLogin = resolved?.loginId || (!login.includes("@") ? canonicalLoginId(login) || login : "");
    const identity =
      fallbackLogin && !rawIdentity.user_login_id
        ? {
            ...rawIdentity,
            user_login_id: fallbackLogin,
            user_display_label: rawIdentity.user_display_label || fallbackLogin,
          }
        : rawIdentity;

    if (dataSession && fallbackLogin && !dataSession.user_login_id) {
      dataSession = {
        ...dataSession,
        user_login_id: fallbackLogin,
        user_display_label: dataSession.user_display_label || fallbackLogin,
      };
    }

    if (requireDataSession && !dataSession?.access_token) {
      throw new Error(dataError || "Could not establish P0020 Data Box session for this user.");
    }

    const wrappedDataPending = dataPending
      ? dataPending.then((res) =>
          res?.session && fallbackLogin && !res.session.user_login_id
            ? {
                ...res,
                session: {
                  ...res.session,
                  user_login_id: fallbackLogin,
                  user_display_label: res.session.user_display_label || fallbackLogin,
                },
              }
            : res,
        )
      : null;

    return {
      identity,
      data: dataSession,
      dataError,
      ...(hubFirst ? { dataPending: wrappedDataPending } : {}),
      resolved,
      timing: {
        totalMs: Date.now() - t0,
        resolveMs,
        identityMs,
        dataMs,
        resolveLookup,
        parallel: mode === "signin",
        ...(hubFirst ? { hubFirst: true } : {}),
      },
    };
  }

  return {
    formatAuthGateError,
    isJwtExpired,
    userHeaders,
    refreshAuthIfNeeded,
    requestHubPasswordReset,
    updateExtensionUserPassword,
    signInWorkspaceDual,
  };
}
