const fs = require("node:fs");
const path = require("node:path");
const { nativeExtensionsEnabled, extensionLaunchMode } = require("./extension-launch-mode.cjs");
const {
  listAllLaunchExtensions,
  installStoreExtension,
  installUnpackedExtension,
  parseStoreId,
  readManifestName,
  readManifestVersion,
  readManifestCreatedAt,
  readManifestUpdatedAt,
  removeCachedExtensions,
  resolveExtensionIconDataUri,
} = require("./webstore-extension.cjs");
const {
  resolveOperatorExtensionDir,
  getOperatorExtensionStatus,
  stageOperatorExtension,
  stageCookieBridgeExtension,
} = require("./native-extension-load.cjs");
const { workspaceExtensionDir, syncExtensionDirToCache } = require("./cookie-bridge-store.cjs");
const { defaultUserDataRoot } = require("./webstore-extension.cjs");

const {
  inspectMv3ServiceWorkerFleetHealth,
  invalidateExtensionSwHealthCache,
  formatSwHealthShortBadge,
} = require("./extension-sw-health.cjs");

const STATUS_CACHE_TTL_MS = 30_000;
let _statusCache = null;

function invalidateExtensionsStatusCache() {
  _statusCache = null;
  invalidateExtensionSwHealthCache();
}

function resolveRootDir(userDataRoot) {
  const raw = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
  return (typeof raw === "string" && raw.trim()) ? raw.trim() : defaultUserDataRoot();
}

function readReloadSignal(userDataRoot) {
  const mem = globalThis.__STEALTH_EXTENSION_RELOAD_SIGNAL__;
  if (mem && typeof mem === "object" && (Number(mem.reloadNonce || 0) > 0 || Number(mem.e0001ReloadNonce || 0) > 0 || Number(mem.e0002ReloadNonce || 0) > 0)) {
    return {
      reloadNonce: Number(mem.reloadNonce || 0),
      reloadTriggeredAt: mem.reloadTriggeredAt || null,
      e0001ReloadNonce: Number(mem.e0001ReloadNonce || 0),
      e0001ReloadTriggeredAt: mem.e0001ReloadTriggeredAt || null,
      e0002ReloadNonce: Number(mem.e0002ReloadNonce || 0),
      e0002ReloadTriggeredAt: mem.e0002ReloadTriggeredAt || null,
    };
  }
  const root = resolveRootDir(userDataRoot);
  const file = path.join(root, "extension-reload-signal.json");
  try {
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      const legacyNonce = Number(parsed?.reloadNonce || 0);
      const legacyAt = parsed?.reloadTriggeredAt || null;
      const e0001Nonce = Number(parsed?.e0001ReloadNonce ?? legacyNonce);
      const e0002Nonce = Number(parsed?.e0002ReloadNonce ?? legacyNonce);
      const signal = {
        reloadNonce: Math.max(legacyNonce, e0001Nonce, e0002Nonce),
        reloadTriggeredAt: legacyAt,
        e0001ReloadNonce: e0001Nonce,
        e0001ReloadTriggeredAt: parsed?.e0001ReloadTriggeredAt ?? (e0001Nonce > 0 ? legacyAt : null),
        e0002ReloadNonce: e0002Nonce,
        e0002ReloadTriggeredAt: parsed?.e0002ReloadTriggeredAt ?? (e0002Nonce > 0 ? legacyAt : null),
      };
      if (signal.reloadNonce > 0) {
        globalThis.__STEALTH_EXTENSION_RELOAD_SIGNAL__ = signal;
        globalThis.__STEALTH_EXTENSION_RELOAD_NONCE__ = signal.reloadNonce;
        globalThis.__STEALTH_EXTENSION_RELOAD_AT__ = signal.reloadTriggeredAt;
      }
      return signal;
    }
  } catch {
    /* ignore */
  }
  return {
    reloadNonce: 0,
    reloadTriggeredAt: null,
    e0001ReloadNonce: 0,
    e0001ReloadTriggeredAt: null,
    e0002ReloadNonce: 0,
    e0002ReloadTriggeredAt: null,
  };
}

function triggerOpenProfilesExtensionReload(userDataRoot, options = {}) {
  const root = resolveRootDir(userDataRoot);
  const rawTarget = String(options?.target || "all").trim().toLowerCase();
  const target = rawTarget === "e0001" || rawTarget === "e0002" ? rawTarget : "all";
  const prev = readReloadSignal(root);
  const nowNonce = Date.now();
  const nowIso = new Date(nowNonce).toISOString();
  const bumpE0001 = target === "all" || target === "e0001";
  const bumpE0002 = target === "all" || target === "e0002";
  const signal = {
    reloadNonce: nowNonce,
    reloadTriggeredAt: nowIso,
    e0001ReloadNonce: bumpE0001 ? nowNonce : prev.e0001ReloadNonce,
    e0001ReloadTriggeredAt: bumpE0001 ? nowIso : prev.e0001ReloadTriggeredAt,
    e0002ReloadNonce: bumpE0002 ? nowNonce : prev.e0002ReloadNonce,
    e0002ReloadTriggeredAt: bumpE0002 ? nowIso : prev.e0002ReloadTriggeredAt,
  };
  globalThis.__STEALTH_EXTENSION_RELOAD_SIGNAL__ = signal;
  globalThis.__STEALTH_EXTENSION_RELOAD_NONCE__ = signal.reloadNonce;
  globalThis.__STEALTH_EXTENSION_RELOAD_AT__ = signal.reloadTriggeredAt;
  try {
    fs.mkdirSync(root, { recursive: true });
    fs.writeFileSync(path.join(root, "extension-reload-signal.json"), JSON.stringify(signal, null, 2), "utf8");
  } catch {
    /* best-effort */
  }

  let e0001Synced = false;
  if (bumpE0001) {
    try {
      const wsE0001 = workspaceExtensionDir();
      if (wsE0001) {
        syncExtensionDirToCache(wsE0001, root);
        const altRoot = path.resolve("D:/StealthBrowser");
        if (fs.existsSync(altRoot) && path.resolve(root).toLowerCase() !== altRoot.toLowerCase()) {
          syncExtensionDirToCache(wsE0001, altRoot);
        }
        stageCookieBridgeExtension(root, null);
        e0001Synced = true;
      }
    } catch {
      /* best-effort */
    }
  }

  let stagedOperator = null;
  if (bumpE0002) {
    try {
      stagedOperator = stageOperatorExtension(null);
    } catch {
      /* best-effort */
    }
  }
  invalidateExtensionsStatusCache();

  return {
    ok: true,
    target,
    reloadNonce: signal.reloadNonce,
    reloadTriggeredAt: signal.reloadTriggeredAt,
    e0001ReloadNonce: signal.e0001ReloadNonce,
    e0001ReloadTriggeredAt: signal.e0001ReloadTriggeredAt,
    e0002ReloadNonce: signal.e0002ReloadNonce,
    e0002ReloadTriggeredAt: signal.e0002ReloadTriggeredAt,
    e0001Synced,
    e0002Staged: Boolean(stagedOperator?.extId),
    status: getExtensionsStatus(root, { forceRefresh: true }),
  };
}

function buildExtensionActivityLog(ext, { cookieBridge, operatorExtension, reloadNonce, e0001ReloadNonce, e0002ReloadNonce }) {
  const isE0001 =
    ext.storeId === "kaaadageakdandpobcofplmfbjfjabdk" || /cookie bridge|e0001/i.test(String(ext.name || ""));
  const isE0002 =
    ext.localKey === "e0002-browser-operator" || /browser operator|e0002/i.test(String(ext.name || ""));
  const activeNonce = isE0001 ? (e0001ReloadNonce ?? reloadNonce) : isE0002 ? (e0002ReloadNonce ?? reloadNonce) : reloadNonce;
  const reloadSuffix = activeNonce ? ` · Reload #${String(activeNonce).slice(-6)}` : "";
  if (isE0001) {
    const ver = ext.version || cookieBridge?.stageVersion || cookieBridge?.manifestVersion || "latest";
    const staged = Boolean(cookieBridge?.manifestOk ?? true);
    const swHealth = cookieBridge?.swHealth || null;
    const swBadge = formatSwHealthShortBadge(swHealth);
    const dot = swHealth?.status === "needs-heal" ? "🟠" : "🟢";
    return {
      staged,
      autoPinned: true,
      swHealth,
      activityLog: `${dot} Staged v${ver}${swBadge} · Auto-Pinned${reloadSuffix}`,
    };
  }
  if (isE0002) {
    const ver = ext.version || operatorExtension?.stageVersion || operatorExtension?.manifestVersion || "latest";
    const staged = Boolean(operatorExtension?.manifestOk ?? true);
    const swHealth = operatorExtension?.swHealth || null;
    const swBadge = formatSwHealthShortBadge(swHealth);
    const dot = swHealth?.status === "needs-heal" ? "🟠" : "🟢";
    return {
      staged,
      autoPinned: true,
      swHealth,
      activityLog: `${dot} Staged v${ver}${swBadge} · Auto-Pinned${reloadSuffix}`,
    };
  }
  const ver = ext.version || "latest";
  return {
    staged: true,
    autoPinned: false,
    swHealth: null,
    activityLog: `📦 Cached v${ver} · Web Store Ready`,
  };
}

function getExtensionsStatus(userDataRoot, options = {}) {
  const root = resolveRootDir(userDataRoot);
  const signal = readReloadSignal(root);
  const now = Date.now();
  if (
    !options.forceRefresh &&
    _statusCache &&
    _statusCache.root === root &&
    now - _statusCache.at < STATUS_CACHE_TTL_MS
  ) {
    const cachedWithSignal = (_statusCache.payload.cached || []).map((ext) => ({
      ...ext,
      ...buildExtensionActivityLog(ext, {
        cookieBridge: _statusCache.payload.cookieBridge,
        operatorExtension: _statusCache.payload.operatorExtension,
        reloadNonce: signal.reloadNonce,
      }),
    }));
    return {
      ..._statusCache.payload,
      cached: cachedWithSignal,
      reloadNonce: signal.reloadNonce,
      reloadTriggeredAt: signal.reloadTriggeredAt,
    };
  }

  if (options.forceRefresh) {
    invalidateExtensionSwHealthCache();
  }
  let cookieBridge = null;
  try {
    const { getCookieBridgeStatus } = require("./cookie-bridge-status.cjs");
    cookieBridge = getCookieBridgeStatus(root);
  } catch {
    /* ignore */
  }
  let operatorExtension = null;
  try {
    operatorExtension = getOperatorExtensionStatus(root);
  } catch {
    /* ignore */
  }
  try {
    const fleetSw = inspectMv3ServiceWorkerFleetHealth(root, {
      expectedE0001Version:
        cookieBridge?.stageVersion || cookieBridge?.manifestVersion || cookieBridge?.workspaceVersion || null,
      expectedE0002Version:
        operatorExtension?.stageVersion || operatorExtension?.manifestVersion || null,
    });
    if (cookieBridge && fleetSw?.e0001) cookieBridge.swHealth = fleetSw.e0001;
    if (operatorExtension && fleetSw?.e0002) operatorExtension.swHealth = fleetSw.e0002;
    const expectedVersions = {
      e0001:
        cookieBridge?.stageVersion || cookieBridge?.manifestVersion || cookieBridge?.workspaceVersion || "",
      e0002: operatorExtension?.stageVersion || operatorExtension?.manifestVersion || "",
    };
    const needsFleetHeal =
      (fleetSw?.e0001?.missingSwCount || 0) >= 2 ||
      (fleetSw?.e0002?.missingSwCount || 0) >= 2 ||
      (fleetSw?.e0001?.outdatedVersionCount || 0) > 0 ||
      (fleetSw?.e0002?.outdatedVersionCount || 0) > 0;
    if (needsFleetHeal && globalThis.__p0003SessionManager) {
      try {
        const { healRunningProfilesDeadServiceWorkers } = require("./extension-sw-healer.cjs");
        void healRunningProfilesDeadServiceWorkers({
          userDataRoot: root,
          sessionManager: globalThis.__p0003SessionManager,
          expectedVersions,
        }).catch(() => {});
      } catch {
        /* non-blocking auto-heal */
      }
    }
    maybeScheduleClosedSwAutoRepair({
      userDataRoot: root,
      fleetSw,
      expectedVersions,
    });
  } catch {
    /* best-effort */
  }
  const rawCached = listAllLaunchExtensions(root).map((ext) => ({
    ...ext,
    iconDataUri: resolveExtensionIconDataUri(ext.unpackedPath, 48) ?? undefined,
  }));
  const operatorDir = resolveOperatorExtensionDir();
  if (operatorDir && !rawCached.some((ext) => path.resolve(ext.unpackedPath) === path.resolve(operatorDir))) {
    rawCached.push({
      kind: "local",
      storeId: null,
      localKey: "e0002-browser-operator",
      unpackedPath: operatorDir,
      name: readManifestName(operatorDir),
      version: readManifestVersion(operatorDir),
      createdAt: readManifestCreatedAt(operatorDir),
      updatedAt: readManifestUpdatedAt(operatorDir),
      iconDataUri: resolveExtensionIconDataUri(operatorDir, 48) ?? undefined,
    });
  }
  const cached = rawCached.map((ext) => ({
    ...ext,
    ...buildExtensionActivityLog(ext, {
      cookieBridge,
      operatorExtension,
      reloadNonce: signal.reloadNonce,
      e0001ReloadNonce: signal.e0001ReloadNonce,
      e0002ReloadNonce: signal.e0002ReloadNonce,
    }),
  }));
  let vaultHealth = null;
  try {
    const { getVaultHealthTelemetry } = require("./profile-cookie-guard.cjs");
    vaultHealth = getVaultHealthTelemetry();
  } catch {
    /* non-fatal */
  }
  const payload = {
    launchMode: extensionLaunchMode(),
    nativeMode: nativeExtensionsEnabled(),
    cached,
    cookieBridge,
    operatorExtension,
    vaultHealth,
    reloadNonce: signal.reloadNonce,
    reloadTriggeredAt: signal.reloadTriggeredAt,
    e0001ReloadNonce: signal.e0001ReloadNonce,
    e0001ReloadTriggeredAt: signal.e0001ReloadTriggeredAt,
    e0002ReloadNonce: signal.e0002ReloadNonce,
    e0002ReloadTriggeredAt: signal.e0002ReloadTriggeredAt,
    webStoreInstallHint: "Paste any Chrome Web Store ID or URL.",
  };
  _statusCache = { root, at: now, payload };
  return payload;
}

const CLOSED_SW_AUTO_REPAIR_COOLDOWN_MS = 10 * 60 * 1000;

function maybeScheduleClosedSwAutoRepair({
  userDataRoot,
  fleetSw = null,
  expectedVersions = {},
  nowMs = Date.now(),
  skipInTestContext = Boolean(process.env.NODE_TEST_CONTEXT),
  repairFn = null,
  invalidateFn = null,
  scheduleFn = setImmediate,
} = {}) {
  const hasMissingOrOutdatedClosedSw =
    Number(fleetSw?.e0001?.missingSwCount || 0) > 0 ||
    Number(fleetSw?.e0002?.missingSwCount || 0) > 0 ||
    Number(fleetSw?.e0001?.outdatedVersionCount || 0) > 0 ||
    Number(fleetSw?.e0002?.outdatedVersionCount || 0) > 0;
  if (!hasMissingOrOutdatedClosedSw || skipInTestContext) {
    return { scheduled: false, reason: hasMissingOrOutdatedClosedSw ? "test_context" : "healthy" };
  }
  const lastAt = Number(globalThis.__p0003LastClosedSwRepairAt || 0);
  if (lastAt > 0 && nowMs - lastAt <= CLOSED_SW_AUTO_REPAIR_COOLDOWN_MS) {
    return {
      scheduled: false,
      reason: "cooldown",
      remainingMs: CLOSED_SW_AUTO_REPAIR_COOLDOWN_MS - (nowMs - lastAt),
    };
  }
  globalThis.__p0003LastClosedSwRepairAt = nowMs;
  scheduleFn(() => {
    try {
      const repair =
        typeof repairFn === "function"
          ? repairFn
          : require("./extension-sw-healer.cjs").repairClosedProfilesSwPrefs;
      const invalidate =
        typeof invalidateFn === "function"
          ? invalidateFn
          : require("./extension-sw-health.cjs").invalidateExtensionSwHealthCache;
      const out = repair({
        userDataRoot,
        profileService: globalThis.__p0003ProfileService || null,
        expectedVersions,
        offset: 0,
        limit: 400,
      });
      if (out?.repaired > 0) invalidate();
    } catch {
      /* non-blocking closed SW auto-repair */
    }
  });
  return { scheduled: true };
}

module.exports = {
  getExtensionsStatus,
  invalidateExtensionsStatusCache,
  maybeScheduleClosedSwAutoRepair,
  triggerOpenProfilesExtensionReload,
  installStoreExtension,
  installUnpackedExtension,
  removeCachedExtensions,
  parseStoreId,
};
