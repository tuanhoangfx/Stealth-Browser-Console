"use strict";
/**
 * BrowserHub route registry — thin dispatcher & re-export facade.
 *
 * Core routes (system/runtime, profile lifecycle, cookie guard, multiplatform/mobile sync,
 * CDP/proxy/jobs, MV3 extensions) + domain plugins (`fb` / `meta`) are assembled into a
 * single ordered descriptor array consumed by `electron/api-server.cjs`.
 *
 * Route slices live under `./routes/*.cjs` (`electron/**` relative `require("./routes/...")`
 * for seamless Electron ASAR packaging and Zero-Restart hot-patch reloads).
 */
const path = require("node:path");

const { domainPlugins } = require("./automation/plugins.cjs");
const { isAgentSmokeLaunch } = require("./lib/agent-smoke-mode.cjs");

const ROUTES_DIR_SUFFIX = `${path.sep}electron${path.sep}routes${path.sep}`;

function evictRouteSliceCache() {
  try {
    for (const ck of Object.keys(require.cache || {})) {
      const norm = ck.replace(/\//g, path.sep);
      if (norm.toLowerCase().includes(ROUTES_DIR_SUFFIX.toLowerCase()) && norm.endsWith(".cjs")) {
        delete require.cache[ck];
      }
    }
  } catch {
    /* ignore */
  }
}

function normalizeRouteDescriptor(route) {
  if (!route || typeof route !== "object") return null;
  if (typeof route.pattern?.test === "function") return route;
  const raw =
    typeof route.pattern === "string" && route.pattern.trim()
      ? route.pattern.trim()
      : typeof route.path === "string" && route.path.trim()
        ? route.path.trim()
        : "";
  if (raw) {
    const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return { ...route, pattern: new RegExp(`^${escaped}$`) };
  }
  console.warn("[api-routes] Dropping route descriptor without pattern/path:", route?.id || route?.method || "unknown");
  return null;
}

/**
 * @param {{ sessionManager, profileService, jobQueue, userDataRoot, send }} services
 */
function buildRoutes(services) {
  const { sessionManager, profileService, jobQueue, userDataRoot, send } = services;
  global.__stealthSessionManager = sessionManager;
  global.__stealthJobQueue = jobQueue;

  evictRouteSliceCache();

  const {
    ELECTRON_DIR,
    PRODUCT_ROOT,
    refreshCoreRouteModuleCaches,
    startDevLiveVersionWatcher,
    createRouteRuntimeHelpers,
  } = require("./routes/http-helpers-and-guards.cjs");
  const { installUnifiedSessionManagerRuntime } = require("./routes/session-runtime-bridge.cjs");
  const { buildSystemAndRuntimeRoutes } = require("./routes/system-and-runtime-routes.cjs");
  const { buildProfileRoutes } = require("./routes/profile-routes.cjs");
  const {
    buildCookieGuardRoutes,
    buildExtensionRoutes,
  } = require("./routes/extension-and-cookie-routes.cjs");
  const {
    buildMobileAndStealthSyncRoutes,
    buildAndroidVaultRoutes,
  } = require("./routes/multiplatform-sync-routes.cjs");
  const {
    buildCdpProxyAndJobRoutes,
    buildJobEventsRoutes,
  } = require("./routes/session-and-cdp-routes.cjs");
  const { buildDeferredQueueRoutes } = require("./routes/deferred-queue-routes.cjs");
  const { buildMobileSimRoutes } = require("./routes/mobile-sim-routes.cjs");

  refreshCoreRouteModuleCaches({ profileService, userDataRoot });
  const lockGuards = installUnifiedSessionManagerRuntime({
    sessionManager,
    profileService,
    userDataRoot,
  });
  startDevLiveVersionWatcher(sessionManager);

  const runtimeHelpers = createRouteRuntimeHelpers({
    sessionManager,
    profileService,
    userDataRoot,
    send,
  });

  const deps = {
    sessionManager,
    profileService,
    jobQueue,
    userDataRoot,
    send,
    electronDir: ELECTRON_DIR,
    productRoot: PRODUCT_ROOT,
    lockGuards,
    runtimeHelpers,
  };

  const coreRoutes = [
    ...buildSystemAndRuntimeRoutes(deps),
    ...buildCookieGuardRoutes(deps),
    ...buildProfileRoutes(deps),
    ...buildMobileAndStealthSyncRoutes(deps),
    ...buildCdpProxyAndJobRoutes(deps),
    ...buildExtensionRoutes(deps),
    ...buildAndroidVaultRoutes(deps),
    ...buildJobEventsRoutes(deps),
    ...buildDeferredQueueRoutes(deps),
    ...buildMobileSimRoutes(deps),
  ];

  const { ensureProfileContext, resolveProfileId, jobRunners } = runtimeHelpers;
  const util = { ensureProfileContext, resolveProfileId };

  const smokeCtxMod = require("./lib/agent-smoke-context.cjs");
  const { detectCustomer8xxxHttpViolation } = require("./lib/customer-8xxx-http-guard.cjs");
  const allRoutes = [...coreRoutes, ...domainPlugins]
    .map(normalizeRouteDescriptor)
    .filter(Boolean)
    .map((route) => {
    if (typeof route?.handler !== "function") return route;
    const origHandler = route.handler;
    return {
      ...route,
      handler(ctx) {
        const forbidden8xxx = detectCustomer8xxxHttpViolation(route, ctx, profileService);
        if (forbidden8xxx) {
          return send.json(ctx.res, 403, {
            ok: false,
            skipped: "customer_8xxx_forbidden",
            error: `Customer 8xxx profiles (${forbidden8xxx}) are strictly off-limits to automated HTTP APIs.`,
            code: forbidden8xxx,
          });
        }
        const flag = Boolean(smokeCtxMod.parseAgentSmokeFlag(ctx?.req, ctx?.body) || isAgentSmokeLaunch());
        const callerId =
          typeof smokeCtxMod.parseAgentCallerId === "function"
            ? smokeCtxMod.parseAgentCallerId(ctx?.req, ctx?.body)
            : "";
        return smokeCtxMod.runWithAgentSmokeRequest(flag, () => origHandler(ctx), callerId);
      },
    };
  });

  return {
    routes: allRoutes,
    util,
    jobRunners,
  };
}

module.exports = { buildRoutes, normalizeRouteDescriptor };
