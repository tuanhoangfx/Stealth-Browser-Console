"use strict";

const dns = require("node:dns");
const https = require("node:https");

const DEFAULT_HUB_AUTH_RELAY_CHANNEL = "hubAuth:fetch";
const DEFAULT_HUB_AUTH_DIAGNOSE_CHANNEL = "hubAuth:diagnose";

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

async function runSingleDiagnosticProbe(id, label, fn) {
  const started = Date.now();
  try {
    const out = await fn();
    return {
      id,
      label,
      ok: Boolean(out.ok),
      status: out.status ?? 0,
      detail: out.detail || (out.ok ? "OK" : "Failed"),
      ms: Date.now() - started,
    };
  } catch (err) {
    return {
      id,
      label,
      ok: false,
      status: 0,
      detail: err instanceof Error ? err.message : String(err),
      ms: Date.now() - started,
    };
  }
}

/** Probe direct HTTPS, Electron net/proxy stack, legacy .infi.io.vn, CF mirror, and 1.1.1.1 DoH. */
async function diagnoseHubNetwork(deps = {}) {
  const timeoutMs = Math.max(1500, Math.min(8000, Number(deps.timeoutMs) || 4500));
  const netFetchImpl =
    deps.netFetch !== undefined ? deps.netFetch : getElectronNetFetch();
  const httpsRequestImpl = deps.httpsRequest || nodeHttpsRequest;
  const dohResolverImpl =
    deps.resolveDoh || ((hostname) => resolveIpv4ViaDoh(hostname, httpsRequestImpl));

  const probes = [
    runSingleDiagnosticProbe("hubApiDirect", "hub-api.infi28.com (Direct IPv4)", async () => {
      const res = await httpsRequestImpl({
        url: "https://hub-api.infi28.com/auth/v1/health",
        method: "GET",
        timeoutMs,
      });
      return {
        ok: res.status >= 200 && res.status < 500,
        status: res.status,
        detail: `HTTP ${res.status}`,
      };
    }),
    runSingleDiagnosticProbe("apiResolveDirect", "api.infi28.com (User ID API)", async () => {
      const res = await httpsRequestImpl({
        url: "https://api.infi28.com/hub/auth/resolve-login",
        method: "OPTIONS",
        timeoutMs,
      });
      return {
        ok: res.status >= 200 && res.status < 500,
        status: res.status,
        detail: `HTTP ${res.status}`,
      };
    }),
    runSingleDiagnosticProbe("czpgoMirror", "hub.czpgo.workers.dev (CF Mirror)", async () => {
      const res = await httpsRequestImpl({
        url: "https://hub.czpgo.workers.dev/__infi_proxy/hub-api.infi28.com/auth/v1/health",
        method: "GET",
        timeoutMs,
      });
      return {
        ok: res.status >= 200 && res.status < 500,
        status: res.status,
        detail: `HTTP ${res.status}`,
      };
    }),
    runSingleDiagnosticProbe("dohCloudflare", "DoH 1.1.1.1 -> hub-api.infi28.com", async () => {
      const ip = await dohResolverImpl("hub-api.infi28.com");
      return {
        ok: Boolean(ip),
        status: ip ? 200 : 0,
        detail: ip ? `Resolved ${ip}` : "DoH lookup failed",
      };
    }),
  ];

  if (typeof netFetchImpl === "function") {
    probes.unshift(
      runSingleDiagnosticProbe("electronNet", "System Proxy / Chromium Net", async () => {
        const res = await netFetchImpl("https://hub-api.infi28.com/auth/v1/health", {
          method: "GET",
          signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(timeoutMs) : undefined,
        });
        return {
          ok: res.status >= 200 && res.status < 500,
          status: res.status,
          detail: `HTTP ${res.status}`,
        };
      }),
    );
  }

  const checks = await Promise.all(probes);
  const byId = Object.fromEntries(checks.map((c) => [c.id, c]));
  const anyReachable = checks.some((c) => c.id !== "dohCloudflare" && c.ok);
  let summary = "All Hub identity checks passed.";
  if (!anyReachable && !byId.dohCloudflare?.ok) {
    summary = "Offline or network firewall blocks HTTPS + DoH — check internet connection.";
  } else if (byId.electronNet && !byId.electronNet.ok && byId.hubApiDirect?.ok) {
    summary = "System proxy/Chromium net failed, but direct IPv4 relay is reachable.";
  } else if (!byId.hubApiDirect?.ok && byId.czpgoMirror?.ok) {
    summary = "Direct hub-api.infi28.com failed — Cloudflare mirror is reachable.";
  } else if (!byId.hubApiDirect?.ok && !byId.czpgoMirror?.ok && byId.dohCloudflare?.ok) {
    summary = "System DNS blocked — DoH 1.1.1.1 fallback is available.";
  } else if (!anyReachable) {
    summary = "Hub identity endpoints unreachable from this device.";
  }

  return {
    ok: anyReachable || Boolean(byId.dohCloudflare?.ok),
    summary,
    checks,
    checkedAt: new Date().toISOString(),
  };
}

/** Register canonical `hubAuth:fetch` & `hubAuth:diagnose` IPC handlers idempotently on Electron main process. */
function registerHubAuthRelayIpc(ipcMain, channel = DEFAULT_HUB_AUTH_RELAY_CHANNEL) {
  if (!ipcMain || typeof ipcMain.handle !== "function") return false;
  const resetAndHandle = (ch, handler) => {
    try {
      if (typeof ipcMain.removeHandler === "function") {
        ipcMain.removeHandler(ch);
      }
    } catch {
      /* ignore */
    }
    ipcMain.handle(ch, handler);
  };
  resetAndHandle(channel, async (_event, payload = {}) => relayHubAuthRequest(payload));
  resetAndHandle(DEFAULT_HUB_AUTH_DIAGNOSE_CHANNEL, async () => diagnoseHubNetwork());
  return true;
}

/** Create preload bridge helper `{ hubAuthFetch, hubAuthDiagnose }` matching `@tool-workspace/hub-ui`. */
function createPreloadHubAuthBridge(ipcRenderer, channel = DEFAULT_HUB_AUTH_RELAY_CHANNEL) {
  return {
    hubAuthFetch: (payload) => ipcRenderer.invoke(channel, payload),
    hubAuthDiagnose: () => ipcRenderer.invoke(DEFAULT_HUB_AUTH_DIAGNOSE_CHANNEL),
  };
}

function clearDohCache() {
  dohCache.clear();
}

module.exports = {
  ALLOWED_HUB_AUTH_HOSTS,
  DEFAULT_HUB_AUTH_DIAGNOSE_CHANNEL,
  DEFAULT_HUB_AUTH_RELAY_CHANNEL,
  buildRelayCandidateUrls,
  clearDohCache,
  createPreloadHubAuthBridge,
  diagnoseHubNetwork,
  isAllowedHubAuthHost,
  registerHubAuthRelayIpc,
  relayHubAuthRequest,
  resolveIpv4ViaDoh,
  sanitizeHeaders,
  _dnsLookup: dns.lookup,
};
