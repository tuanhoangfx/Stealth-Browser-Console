"use strict";
/**
 * Server-level HTTP boundary guard for Customer Profiles `8000–8999` (`8xxx`).
 *
 * Enforces Standing Order (2026-11-06):
 *   Profiles `8000–8999` belong exclusively to customers and may only be managed
 *   interactively by the operator inside P0003 Desktop UI (Electron IPC).
 *   Every automated HTTP endpoint on `:6003` / `:6004` that targets an `8xxx` profile
 *   (by code, name, UUID, array of IDs, or numeric range) is rejected at the router
 *   boundary with HTTP 403 `customer_8xxx_forbidden`.
 */
const { extractProfileCode } = require("./profile-code.cjs");

const RESERVED_PROFILE_SUBPATHS = new Set([
  "ensure-agent-pool",
  "reset-defaults",
  "close",
  "stop",
  "backup-directory-status",
  "backup-directory-snapshot-bulk",
]);

const GLOBAL_READONLY_ROUTE_PREFIXES = [
  "system.",
  "settings.",
  "catalog.",
  "extensions.",
  "stealth-sync.",
  "billingVault.",
  "mobileStealth.",
  "mobileFarm.",
  "mobileSim.",
];

const GLOBAL_READONLY_ROUTE_IDS = new Set([
  "profiles.list",
  "sessions.list",
  "sessions.running",
  "sessions.closeAll",
  "events.recent",
  "runs.list",
  "jobs.list",
  "jobs.stats",
  "jobs.get",
  "jobs.events",
  "proxy.vpnPoolStatus",
  "proxy.vpnAcquire",
  "proxy.mobileRotate",
  "proxy.mobileStatus",
  "proxy.mobileEsim",
  "proxy.mobileWatchdogTick",
  "deferredQueue.status",
  "androidVault.profiles",
  "androidVault.neverPowerOffStatus",
]);

const BODY_SCALAR_KEYS = [
  "id",
  "profileId",
  "profile_id",
  "code",
  "browser",
  "name",
  "profileName",
  "profile_name",
  "sourceProfileId",
  "sourceProfileName",
];

const BODY_ARRAY_KEYS = ["ids", "profileIds", "names"];
const QUERY_KEYS = ["profile", "code", "profileId", "profile_id", "id"];

function isCustomer8xxxCode(raw) {
  const clean = String(raw ?? "")
    .trim()
    .replace(/^#/, "");
  if (!clean) return "";
  if (/^\d{1,4}$/.test(clean)) {
    const padded = clean.padStart(4, "0");
    return /^8\d{3}$/.test(padded) ? padded : "";
  }
  const m = clean.match(/^(\d{4})(?:\b|[-_])/);
  if (m && /^8\d{3}$/.test(m[1])) return m[1];
  return "";
}

function resolveCustomer8xxxCodeFromToken(rawToken, profileService) {
  const s = String(rawToken ?? "").trim();
  if (!s || RESERVED_PROFILE_SUBPATHS.has(s.toLowerCase())) return "";
  const direct = isCustomer8xxxCode(s);
  if (direct) return direct;
  if (!profileService) return "";
  try {
    const prof =
      (typeof profileService.getProfile === "function" && profileService.getProfile(s)) ||
      (typeof profileService.findProfileByName === "function" && profileService.findProfileByName(s));
    if (prof) {
      const code = extractProfileCode(prof.name || "", prof.id || "");
      const matched = isCustomer8xxxCode(code) || isCustomer8xxxCode(prof.name);
      if (matched) return matched;
    }
  } catch {
    /* ignore lookup errors */
  }
  return "";
}

function isGlobalExemptRoute(routeId = "", pathname = "") {
  const id = String(routeId || "");
  if (GLOBAL_READONLY_ROUTE_IDS.has(id)) return true;
  if (GLOBAL_READONLY_ROUTE_PREFIXES.some((prefix) => id.startsWith(prefix))) return true;
  if (pathname === "/api/health" || pathname === "/api/v1/health") return true;
  return false;
}

function inspectPayloadObjectFor8xxx(obj, profileService) {
  if (!obj || typeof obj !== "object") return "";
  for (const key of BODY_SCALAR_KEYS) {
    if (obj[key] !== undefined && obj[key] !== null && obj[key] !== "") {
      const hit = resolveCustomer8xxxCodeFromToken(obj[key], profileService);
      if (hit) return hit;
    }
  }
  for (const arrKey of BODY_ARRAY_KEYS) {
    if (Array.isArray(obj[arrKey])) {
      for (const item of obj[arrKey]) {
        const hit = resolveCustomer8xxxCodeFromToken(item, profileService);
        if (hit) return hit;
      }
    }
  }
  return "";
}

/**
 * Inspects an incoming HTTP route context and returns the offending `8xxx` code (or range)
 * if the request attempts to inspect, launch, close, attach CDP, or mutate a customer profile.
 */
function detectCustomer8xxxHttpViolation(route, ctx, profileService) {
  const routeId = String(route?.id || "");
  const pathname = String(
    ctx?.urlPath ||
      ctx?.pathname ||
      ctx?.url?.pathname ||
      String(ctx?.req?.url || "").split("?")[0] ||
      "",
  );
  if (isGlobalExemptRoute(routeId, pathname)) {
    // Even on profiles.list, block explicit single-customer `?code=8xxx` / `?name=8xxx` probes
    if (routeId === "profiles.list" && ctx?.query && typeof ctx.query.get === "function") {
      const explicitProbe = ctx.query.get("code") || ctx.query.get("name") || "";
      const hit = isCustomer8xxxCode(explicitProbe);
      if (hit) return hit;
    }
    return "";
  }

  const body = ctx?.body && typeof ctx.body === "object" ? ctx.body : null;

  // Range check on ensure-agent-pool
  if (routeId === "profiles.ensure-agent-pool" && body) {
    if (body.rangeStart !== undefined && body.rangeEnd !== undefined) {
      const start = Math.max(0, Number(body.rangeStart) || 0);
      const end = Math.max(start, Number(body.rangeEnd) || 0);
      if (start <= 8999 && end >= 8000) {
        return `${String(Math.max(8000, start)).padStart(4, "0")}-${String(Math.min(8999, end)).padStart(4, "0")}`;
      }
    }
  }

  // URL path param `/api/(v1/)?profiles/:target/...`
  const rawParam1 = ctx?.params?.[1] ? decodeURIComponent(String(ctx.params[1])) : "";
  if (rawParam1 && /^\/api\/(?:v1\/)?profiles\//.test(pathname)) {
    const hit = resolveCustomer8xxxCodeFromToken(rawParam1, profileService);
    if (hit) return hit;
  }

  // Body & nested job payload checks
  if (body) {
    const directHit = inspectPayloadObjectFor8xxx(body, profileService);
    if (directHit) return directHit;
    if (body.payload && typeof body.payload === "object") {
      const nestedHit = inspectPayloadObjectFor8xxx(body.payload, profileService);
      if (nestedHit) return nestedHit;
    }
  }

  // Query param checks
  const q = ctx?.query;
  if (q && typeof q.get === "function") {
    for (const qKey of QUERY_KEYS) {
      const val = q.get(qKey);
      if (val) {
        const hit = resolveCustomer8xxxCodeFromToken(val, profileService);
        if (hit) return hit;
      }
    }
  }

  return "";
}

module.exports = {
  isCustomer8xxxCode,
  resolveCustomer8xxxCodeFromToken,
  detectCustomer8xxxHttpViolation,
};
