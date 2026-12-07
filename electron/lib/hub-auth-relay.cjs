"use strict";

const dns = require("node:dns");
const https = require("node:https");

const ALLOWED_HUB_AUTH_HOSTS = new Set([
  "hub-api.infi28.com",
  "hub-api.infi.io.vn",
  "api.infi28.com",
  "api.infi.io.vn",
  "sb-api.infi28.com",
  "sb-api.infi.io.vn",
  "infi28.com",
  "infi.io.vn",
]);

const TRANSIENT_GATEWAY_STATUSES = new Set([502, 503, 504, 520, 521, 522, 523, 524, 530]);
const DEFAULT_RELAY_TIMEOUT_MS = 12_000;
const DOH_TIMEOUT_MS = 4_000;
const DOH_CACHE_TTL_MS = 5 * 60 * 1000;

const dohCache = new Map();

function isAllowedHubAuthHost(hostname) {
  const host = String(hostname || "").trim().toLowerCase();
  if (!host) return false;
  if (ALLOWED_HUB_AUTH_HOSTS.has(host)) return true;
  return /^[a-z0-9-]+\.czpgo\.workers\.dev$/.test(host);
}

function buildRelayCandidateUrls(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || "").trim());
  } catch {
    return [];
  }
  if (parsed.protocol !== "https:" || !isAllowedHubAuthHost(parsed.hostname)) {
    return [];
  }

  const seen = new Set();
  const add = (url) => {
    if (url) seen.add(url);
  };
  const host = parsed.hostname.toLowerCase();
  const pathAndQuery = `${parsed.pathname}${parsed.search}`;

  add(parsed.toString());

  if (host.endsWith(".infi28.com")) {
    const ioHost = host.replace(/\.infi28\.com$/, ".infi.io.vn");
    add(`https://${ioHost}${pathAndQuery}`);
    add(`https://hub.czpgo.workers.dev/__infi_proxy/${host}${pathAndQuery}`);
  } else if (host.endsWith(".infi.io.vn")) {
    const comHost = host.replace(/\.infi\.io\.vn$/, ".infi28.com");
    add(`https://${comHost}${pathAndQuery}`);
    add(`https://hub.czpgo.workers.dev/__infi_proxy/${comHost}${pathAndQuery}`);
  } else if (host === "infi28.com" || host === "infi.io.vn") {
    const comHost = "infi28.com";
    const ioHost = "infi.io.vn";
    add(`https://${host === comHost ? ioHost : comHost}${pathAndQuery}`);
    add(`https://hub.czpgo.workers.dev/__infi_proxy/${comHost}${pathAndQuery}`);
  } else if (/\.czpgo\.workers\.dev$/.test(host) && parsed.pathname.startsWith("/__infi_proxy/")) {
    const rest = parsed.pathname.slice("/__infi_proxy/".length);
    const slashIdx = rest.indexOf("/");
    const proxiedHost = (slashIdx >= 0 ? rest.slice(0, slashIdx) : rest).toLowerCase();
    const proxiedPath = `${slashIdx >= 0 ? rest.slice(slashIdx) : "/"}${parsed.search}`;
    if (isAllowedHubAuthHost(proxiedHost)) {
      add(`https://${proxiedHost}${proxiedPath}`);
      if (proxiedHost.endsWith(".infi28.com")) {
        add(`https://${proxiedHost.replace(/\.infi28\.com$/, ".infi.io.vn")}${proxiedPath}`);
      }
    }
  }

  return Array.from(seen);
}

function sanitizeHeaders(rawHeaders) {
  const clean = {};
  if (!rawHeaders || typeof rawHeaders !== "object") return clean;
  for (const [k, v] of Object.entries(rawHeaders)) {
    const key = String(k || "").trim();
    const lower = key.toLowerCase();
    if (!key || v === undefined || v === null) continue;
    if (
      lower === "host" ||
      lower === "content-length" ||
      lower === "connection" ||
      lower === "origin" ||
      lower === "referer"
    ) {
      continue;
    }
    clean[key] = String(v);
  }
  return clean;
}

function nodeHttpsRequest({
  url,
  method = "GET",
  headers = {},
  body,
  timeoutMs = DEFAULT_RELAY_TIMEOUT_MS,
  connectHostOverride = null,
}) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const targetPort = parsed.port ? Number(parsed.port) : 443;
    const bodyBuf =
      body === undefined || body === null || method === "GET" || method === "HEAD"
        ? null
        : Buffer.isBuffer(body)
          ? body
          : Buffer.from(String(body), "utf8");

    const reqHeaders = { ...headers, Host: parsed.host };
    if (bodyBuf) {
      reqHeaders["Content-Length"] = String(bodyBuf.byteLength);
    }

    const req = https.request(
      {
        hostname: connectHostOverride || parsed.hostname,
        port: targetPort,
        path: `${parsed.pathname}${parsed.search}`,
        method,
        headers: reqHeaders,
        servername: parsed.hostname,
        family: 4,
        agent: false,
        timeout: timeoutMs,
        ...(connectHostOverride
          ? {
              lookup: (_h, _opts, cb) => cb(null, connectHostOverride, 4),
            }
          : {}),
      },
      (res) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          const respHeaders = {};
          for (const [hk, hv] of Object.entries(res.headers || {})) {
            if (Array.isArray(hv)) respHeaders[hk] = hv.join(", ");
            else if (hv !== undefined) respHeaders[hk] = String(hv);
          }
          resolve({
            status: res.statusCode || 500,
            headers: respHeaders,
            body: text,
          });
        });
      },
    );

    req.on("timeout", () => {
      req.destroy(new Error(`Hub auth HTTPS request timed out after ${timeoutMs}ms`));
    });
    req.on("error", reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

async function resolveIpv4ViaDoh(hostname, requestImpl = nodeHttpsRequest) {
  const host = String(hostname || "").trim().toLowerCase();
  if (!host) return null;
  const cached = dohCache.get(host);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.ip;
  }

  const endpoints = [
    {
      ip: "1.1.1.1",
      url: `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`,
    },
    {
      ip: "8.8.8.8",
      url: `https://dns.google/resolve?name=${encodeURIComponent(host)}&type=A`,
    },
  ];

  for (const ep of endpoints) {
    try {
      const res = await requestImpl({
        url: ep.url,
        method: "GET",
        headers: { Accept: "application/dns-json" },
        timeoutMs: DOH_TIMEOUT_MS,
        connectHostOverride: ep.ip,
      });
      if (res.status !== 200) continue;
      const parsed = JSON.parse(res.body || "{}");
      const answers = Array.isArray(parsed?.Answer) ? parsed.Answer : [];
      const hit = answers.find(
        (a) => a && Number(a.type) === 1 && typeof a.data === "string" && /^\d+\.\d+\.\d+\.\d+$/.test(a.data),
      );
      if (hit?.data) {
        dohCache.set(host, { ip: hit.data, expiresAt: Date.now() + DOH_CACHE_TTL_MS });
        return hit.data;
      }
    } catch {
      /* try next DoH resolver */
    }
  }
  return null;
}

function getElectronNetFetch() {
  try {
    const electron = require("electron");
    if (electron?.net && typeof electron.net.fetch === "function") {
      return electron.net.fetch.bind(electron.net);
    }
  } catch {
    /* non-electron test environment */
  }
  return null;
}

async function executeSingleUrl({
  url,
  method,
  headers,
  body,
  timeoutMs,
  netFetchImpl,
  httpsRequestImpl,
  dohResolverImpl,
}) {
  const errors = [];

  if (typeof netFetchImpl === "function") {
    try {
      const res = await netFetchImpl(url, {
        method,
        headers,
        body: method === "GET" || method === "HEAD" ? undefined : body,
        signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(timeoutMs) : undefined,
      });
      const text = await res.text();
      const respHeaders = {};
      res.headers?.forEach?.((v, k) => {
        respHeaders[k] = v;
      });
      return { status: res.status, headers: respHeaders, body: text, transport: "electron-net" };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  try {
    const direct = await httpsRequestImpl({ url, method, headers, body, timeoutMs });
    return { ...direct, transport: "node-https-ipv4" };
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  const parsed = new URL(url);
  const dohIp = await dohResolverImpl(parsed.hostname);
  if (dohIp) {
    try {
      const dohRes = await httpsRequestImpl({
        url,
        method,
        headers,
        body,
        timeoutMs,
        connectHostOverride: dohIp,
      });
      return { ...dohRes, transport: "node-https-doh" };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  throw new Error(errors.filter(Boolean).join(" | ") || "Hub auth relay request failed");
}

async function relayHubAuthRequest(payload = {}, deps = {}) {
  const rawUrl = String(payload?.url || "").trim();
  const method = String(payload?.method || "GET").trim().toUpperCase();
  const headers = sanitizeHeaders(payload?.headers);
  const body = payload?.body !== undefined ? payload.body : undefined;
  const timeoutMs = Math.max(2_000, Math.min(30_000, Number(payload?.timeoutMs) || DEFAULT_RELAY_TIMEOUT_MS));

  const candidates = buildRelayCandidateUrls(rawUrl);
  if (!candidates.length) {
    return {
      ok: false,
      status: 0,
      headers: {},
      body: "",
      error: "Blocked or invalid Hub auth relay URL",
    };
  }

  const netFetchImpl =
    deps.netFetch !== undefined ? deps.netFetch : getElectronNetFetch();
  const httpsRequestImpl = deps.httpsRequest || nodeHttpsRequest;
  const dohResolverImpl =
    deps.resolveDoh || ((hostname) => resolveIpv4ViaDoh(hostname, httpsRequestImpl));

  let lastGatewayResult = null;
  let lastError = null;

  for (const candidateUrl of candidates) {
    try {
      const res = await executeSingleUrl({
        url: candidateUrl,
        method,
        headers,
        body,
        timeoutMs,
        netFetchImpl,
        httpsRequestImpl,
        dohResolverImpl,
      });
      if (!TRANSIENT_GATEWAY_STATUSES.has(res.status)) {
        return {
          ok: true,
          status: res.status,
          headers: res.headers,
          body: res.body,
          transport: res.transport,
          url: candidateUrl,
        };
      }
      lastGatewayResult = res;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  if (lastGatewayResult) {
    return {
      ok: true,
      status: lastGatewayResult.status,
      headers: lastGatewayResult.headers,
      body: lastGatewayResult.body,
      transport: lastGatewayResult.transport,
    };
  }

  return {
    ok: false,
    status: 0,
    headers: {},
    body: "",
    error: lastError || "Failed to reach Tool Hub identity",
  };
}

function clearDohCache() {
  dohCache.clear();
}

module.exports = {
  ALLOWED_HUB_AUTH_HOSTS,
  buildRelayCandidateUrls,
  clearDohCache,
  isAllowedHubAuthHost,
  relayHubAuthRequest,
  resolveIpv4ViaDoh,
  sanitizeHeaders,
  // Keep dns import referenced for diagnostics if needed
  _dnsLookup: dns.lookup,
};
