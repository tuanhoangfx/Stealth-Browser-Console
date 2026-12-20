/**
 * Supabase Origin Normalization & Multi-Mirror Cloudflare Worker Failover for E0001 Cookie Bridge.
 * Mirrors E0002's `supabase-rest-client.js` & `@tool-workspace/hub-ui` `infi-mirror-failover.ts` SSOT
 * so legacy `*.infi.io.vn` stored sessions heal to `*.infi28.com` and recover cleanly from HTTP 530 / 502 / 504.
 */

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

const READ_FAILOVER_STATUS_SET = new Set([502, 503, 504, 520, 521, 522, 523, 524, 530]);
const WRITE_FAILOVER_STATUS_SET = new Set([502, 503, 521, 522, 523, 530]);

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

export function normalizeAuthPlaneOrigin(plane) {
  if (!plane?.supabase_url) return { plane: plane || null, changed: false };
  const nextUrl = normalizeSupabaseOrigin(plane.supabase_url);
  if (!nextUrl || nextUrl === plane.supabase_url) return { plane, changed: false };
  return { plane: { ...plane, supabase_url: nextUrl }, changed: true };
}

export function buildSupabaseFailoverUrls(rawUrl = "") {
  const s = String(rawUrl || "").trim();
  if (!s) return [];
  try {
    const parsed = new URL(s);
    const mappedHost = LEGACY_INFI_HOST_MAP[parsed.hostname.toLowerCase()] || parsed.hostname.toLowerCase();
    parsed.hostname = mappedHost;
    parsed.protocol = "https:";
    const primaryUrl = parsed.toString();
    const urls = [primaryUrl];
    if (mappedHost === "infi28.com" || mappedHost.endsWith(".infi28.com")) {
      const pathAndQuery = `${parsed.pathname || "/"}${parsed.search || ""}`;
      for (const mirror of WORKER_MIRROR_ORIGINS) {
        urls.push(`${mirror}/__infi_proxy/${mappedHost}${pathAndQuery}`);
      }
    }
    return [...new Set(urls)];
  } catch {
    return [s];
  }
}

export async function fetchWithSupabaseMirrorFailover(
  url,
  options = {},
  { timeoutMs = 8000, allowWriteRetry = true, fetchImpl = fetch } = {},
) {
  const candidates = buildSupabaseFailoverUrls(url);
  if (!candidates.length) {
    return fetchImpl(url, options);
  }
  const method = String(options?.method || "GET").toUpperCase();
  const isRead = method === "GET" || method === "HEAD" || method === "OPTIONS";
  const retryStatuses = isRead ? READ_FAILOVER_STATUS_SET : WRITE_FAILOVER_STATUS_SET;
  let lastRes = null;
  let lastErr = null;

  for (let i = 0; i < candidates.length; i += 1) {
    const target = candidates[i];
    if (options?.signal?.aborted) {
      if (lastErr) throw lastErr;
      if (lastRes) return lastRes;
      return fetchImpl(target, options);
    }
    const perAttemptMs = i === 0 ? timeoutMs : Math.min(timeoutMs, 4500);
    const ctrl = !options?.signal && typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), perAttemptMs) : null;
    try {
      const res = await fetchImpl(target, {
        ...options,
        ...(ctrl ? { signal: ctrl.signal } : {}),
      });
      if (res.ok) return res;
      lastRes = res;
      const canRetry = isRead || allowWriteRetry;
      if (!canRetry || !retryStatuses.has(res.status)) {
        return res;
      }
    } catch (err) {
      lastErr = err;
      if (!isRead && !allowWriteRetry) {
        throw err;
      }
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  if (lastRes) return lastRes;
  throw lastErr || new Error("Network error");
}
