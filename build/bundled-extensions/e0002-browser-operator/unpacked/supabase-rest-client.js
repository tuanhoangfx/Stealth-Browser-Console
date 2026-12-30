/**
 * Unified User-Scoped Supabase REST & Stale-While-Revalidate (SWR) Cache Client for E0002.
 *
 * Shared across `background.js` domain modules (`bg-web-sheet.js`, `bg-checkout-vault.js`)
 * and `popup.js` Direct Mode fallback so queries, timeouts, auth headers, and SWR local caching
 * never diverge between the Service Worker and Extension UI.
 */

import { userHeaders } from "./auth-session.js";

const LEGACY_INFI_HOST_MAP = {
  "sb-api.infi.io.vn": "sb-api.infi28.com",
  "hub-api.infi.io.vn": "hub-api.infi28.com",
  "api.infi.io.vn": "api.infi28.com",
  "databox.infi.io.vn": "databox.infi28.com",
  "hub.infi.io.vn": "hub.infi28.com",
};

const WORKER_MIRROR_ORIGINS = [
  "https://databox.czpgo.workers.dev",
  "https://hub.czpgo.workers.dev",
  "https://crm.czpgo.workers.dev",
  "https://store.czpgo.workers.dev",
];

// Cloudflare/Edge statuses that can recover cleanly via sibling CF Worker mirrors
const READ_FAILOVER_STATUS_SET = new Set([502, 503, 504, 520, 521, 522, 523, 524, 530]);
// Pre-origin CF statuses safe even for idempotent writes (`infi-mirror-failover.ts` SSOT)
const WRITE_FAILOVER_STATUS_SET = new Set([502, 503, 521, 522, 523, 530]);

const STICKY_MIRROR_TTL_MS = 60_000;
const ORIGIN_DOWN_COOLDOWN_MS = 10_000;
const MAX_GET_FAILOVER_ATTEMPTS = 3;
let stickyHealthyOriginIdx = 0;
let stickyHealthyUntil = 0;
let originDownUntil = 0;
const inFlightRestGets = new Map();

export function resetRestClientStateForTests() {
  stickyHealthyOriginIdx = 0;
  stickyHealthyUntil = 0;
  originDownUntil = 0;
  inFlightRestGets.clear();
}

function cloneRestPayload(val) {
  if (!val || typeof val !== "object") return val;
  try {
    if (typeof structuredClone === "function") return structuredClone(val);
    return JSON.parse(JSON.stringify(val));
  } catch {
    return val;
  }
}

export function normalizeSupabaseOrigin(rawUrl = "") {
  const trimmed = String(rawUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const mappedHost = LEGACY_INFI_HOST_MAP[parsed.hostname.toLowerCase()];
    if (mappedHost) {
      parsed.hostname = mappedHost;
      parsed.protocol = "https:";
      return parsed.toString().replace(/\/+$/, "");
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

export function buildSupabaseRestFailoverUrls(dataAuth, relativePath) {
  const cleanPath = String(relativePath || "").replace(/^\/+/, "");
  const normalizedBase = normalizeSupabaseOrigin(dataAuth?.supabase_url || "");
  if (!normalizedBase) return [];
  const urls = [`${normalizedBase}/rest/v1/${cleanPath}`];
  try {
    const parsed = new URL(normalizedBase);
    const host = parsed.hostname.toLowerCase();
    if (host === "infi28.com" || host.endsWith(".infi28.com")) {
      const netHost = host.replace(/\.infi28\.com$/, ".infi28.net");
      urls.push(`${WORKER_MIRROR_ORIGINS[0]}/__infi_proxy/${host}/rest/v1/${cleanPath}`);
      urls.push(`${parsed.protocol}//${netHost}/rest/v1/${cleanPath}`);
      for (const mirror of WORKER_MIRROR_ORIGINS.slice(1)) {
        urls.push(`${mirror}/__infi_proxy/${host}/rest/v1/${cleanPath}`);
      }
    }
  } catch {
    /* ignore malformed custom URL */
  }
  return [...new Set(urls)];
}

async function restRequestWithFailover(
  dataAuth,
  relativePath,
  { method = "GET", body = undefined, timeoutMs = 5500, headers = {}, allowWriteRetry = false } = {},
) {
  if (!dataAuth?.supabase_url || !dataAuth?.access_token) {
    return { ok: false, status: 401, data: null, error: "Sign in required." };
  }
  const isReadMethod = method === "GET" || method === "HEAD";
  if (isReadMethod && originDownUntil > Date.now()) {
    return {
      ok: false,
      status: 503,
      data: null,
      error: "P0020 backend busy — retrying shortly",
      circuitOpen: true,
    };
  }
  const rawCandidates = buildSupabaseRestFailoverUrls(dataAuth, relativePath);
  const useStickyFirst =
    isReadMethod &&
    stickyHealthyOriginIdx > 0 &&
    stickyHealthyOriginIdx < rawCandidates.length &&
    Date.now() < stickyHealthyUntil;
  const orderIndices = rawCandidates.map((_, idx) => idx);
  if (useStickyFirst) {
    orderIndices.splice(orderIndices.indexOf(stickyHealthyOriginIdx), 1);
    orderIndices.unshift(stickyHealthyOriginIdx);
  }
  const cappedIndices = isReadMethod ? orderIndices.slice(0, MAX_GET_FAILOVER_ATTEMPTS) : orderIndices;
  const retryStatuses = isReadMethod ? READ_FAILOVER_STATUS_SET : WRITE_FAILOVER_STATUS_SET;
  let lastResult = { ok: false, status: 0, data: null, error: "Network error" };
  let allRetryableOriginErrors = true;

  for (let attempt = 0; attempt < cappedIndices.length; attempt += 1) {
    const originIdx = cappedIndices[attempt];
    const targetUrl = rawCandidates[originIdx];
    const perAttemptTimeout = attempt === 0 ? timeoutMs : Math.min(timeoutMs, 2800);
    try {
      const res = await fetch(targetUrl, {
        method,
        headers: userHeaders(dataAuth, headers),
        ...(body !== undefined ? { body: typeof body === "string" ? body : JSON.stringify(body ?? {}) } : {}),
        signal: AbortSignal.timeout(perAttemptTimeout),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        originDownUntil = 0;
        if (originIdx > 0 && isReadMethod) {
          stickyHealthyOriginIdx = originIdx;
          stickyHealthyUntil = Date.now() + STICKY_MIRROR_TTL_MS;
        } else if (originIdx === 0 && stickyHealthyOriginIdx > 0) {
          stickyHealthyOriginIdx = 0;
          stickyHealthyUntil = 0;
        }
        return { ok: true, status: res.status, data, error: "" };
      }
      lastResult = { ok: false, status: res.status, data, error: `HTTP ${res.status}` };
      if (!retryStatuses.has(res.status)) allRetryableOriginErrors = false;
      const canRetryMethod = isReadMethod || allowWriteRetry;
      if (!canRetryMethod || !retryStatuses.has(res.status)) {
        return lastResult;
      }
    } catch (err) {
      lastResult = {
        ok: false,
        status: 0,
        data: null,
        error: err?.message || String(err),
      };
      if (!isReadMethod && !allowWriteRetry) {
        return lastResult;
      }
    }
  }
  if (isReadMethod && allRetryableOriginErrors && cappedIndices.length > 0) {
    originDownUntil = Date.now() + ORIGIN_DOWN_COOLDOWN_MS;
  }
  return lastResult;
}

export async function restGetJson(dataAuth, relativePath, { timeoutMs = 5500, headers = {} } = {}) {
  const hasCustomHeaders = headers && Object.keys(headers).length > 0;
  if (!hasCustomHeaders && dataAuth?.access_token) {
    const dedupKey = `${dataAuth.user_id || "anon"}|${String(dataAuth.access_token).slice(-12)}|${relativePath}`;
    const existing = inFlightRestGets.get(dedupKey);
    if (existing) {
      return cloneRestPayload(await existing);
    }
    const reqPromise = restRequestWithFailover(dataAuth, relativePath, {
      method: "GET",
      timeoutMs,
      headers,
    });
    inFlightRestGets.set(dedupKey, reqPromise);
    try {
      return cloneRestPayload(await reqPromise);
    } finally {
      if (inFlightRestGets.get(dedupKey) === reqPromise) {
        inFlightRestGets.delete(dedupKey);
      }
    }
  }
  return restRequestWithFailover(dataAuth, relativePath, { method: "GET", timeoutMs, headers });
}

export async function restPostJson(dataAuth, relativePath, body, { timeoutMs = 5500, headers = {} } = {}) {
  return restRequestWithFailover(dataAuth, relativePath, {
    method: "POST",
    body: body ?? {},
    timeoutMs,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    allowWriteRetry: true,
  });
}

export async function restPatchJson(dataAuth, relativePath, body, { timeoutMs = 5500, headers = {} } = {}) {
  return restRequestWithFailover(dataAuth, relativePath, {
    method: "PATCH",
    body: body ?? {},
    timeoutMs,
    headers: {
      "Content-Type": "application/json",
      Prefer: "return=minimal",
      ...headers,
    },
    allowWriteRetry: true,
  });
}

export async function swrCacheGet(storageKey, cacheKey, ttlMs = 15 * 60_000) {
  try {
    const wrap = await chrome.storage?.local?.get?.([storageKey]);
    const bucket = wrap?.[storageKey];
    const hit = bucket && typeof bucket === "object" ? bucket[cacheKey] : null;
    if (!hit || typeof hit !== "object") return { hit: null, fresh: false };
    const ageMs = Date.now() - Number(hit.syncedAt || 0);
    return {
      hit,
      fresh: Number.isFinite(ageMs) && ageMs >= 0 && ageMs < ttlMs,
    };
  } catch {
    return { hit: null, fresh: false };
  }
}

export async function swrCacheSet(storageKey, cacheKey, payload, { aliasKey = "", maxEntries = 8 } = {}) {
  try {
    const prevWrap = (await chrome.storage?.local?.get?.([storageKey]).catch(() => ({}))) || {};
    const prevBucket =
      prevWrap?.[storageKey] && typeof prevWrap[storageKey] === "object" ? prevWrap[storageKey] : {};
    const nextBucket = {
      ...prevBucket,
      [cacheKey]: payload,
    };
    if (aliasKey) {
      nextBucket[aliasKey] = payload;
    }
    const entries = Object.entries(nextBucket)
      .sort((a, b) => Number(b[1]?.syncedAt || 0) - Number(a[1]?.syncedAt || 0))
      .slice(0, maxEntries);
    await chrome.storage?.local?.set?.({
      [storageKey]: Object.fromEntries(entries),
    });
  } catch {
    /* ignore storage write errors */
  }
}
