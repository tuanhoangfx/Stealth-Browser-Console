/**
 * E0002 Browser Operator — Background Service Worker (MV3 ES Module).
 *
 * Responsibilities:
 * 1. Mandatory Dual-Plane Login (Tool Hub Identity + P0020 Data Box RLS `auth.uid() = user_id`).
 * 2. Automatic P0003 Stealth Browser Active Profile Detection (`#0001`..`#9999`) via `:6003`
 *    (`/api/extensions/whoami` + `/api/sessions/running` read-only `/json/list` tab-set & zero-width nonce match)
 *    with per-profile `--user-data-dir` persistence (`STORAGE_E0002_DETECTED_PROFILE`).
 * 3. Universal Service Detection & Zero-Select Vault Credential / TOTP 2FA / Email OTP / Session Sync
 *    strictly scoped to the signed-in user's P0020 `twofa_accounts`.
 */

import {
  STORAGE_E0002_DATA_AUTH,
  STORAGE_E0002_DETECTED_PROFILE,
  STORAGE_E0002_HUB_IDENTITY,
  STORAGE_E0002_NEWTAB_MODE,
} from "./supabase-config.js";
import { isHeadlessOrBuyerProfileCode } from "./newtab.js";
import {
  formatAuthGateError,
  isJwtExpired,
  parseApiErrorBody,
  refreshAuthIfNeeded,
  requestHubPasswordReset,
  signInWorkspaceDual,
  updateExtensionUserPassword,
  userHeaders,
} from "./auth-session.js";
import {
  fetchWorkspaceUserActivityLog,
  persistWorkspaceUserActivityLog,
  resolveHubUserModalProfile,
  updateWorkspaceOwnProfile,
} from "./hub-workspace-profile-role.js";
import {
  generateTotpCode,
  hasSyncedTotpClock,
  normalizeTotpSecret,
  syncTotpClock,
  totpSecondsRemaining,
} from "./totp-clock.js";
import {
  createStealthProfileDetector,
  isCustomer8xxxProfileCode,
} from "./hub-vanilla/dist/hub-stealth-profile-detect.mjs";
import {
  SERVICE_CATALOG,
  detectServiceFromUrl,
  doesRowMatchServiceSpec,
  normalizeProfileCode,
} from "./service-catalog.js";
import {
  broadcastSsoLogout,
  fetchP0003SsoStatus,
  pullSsoBundleFromPeersOrStealth,
  pushSsoBundle,
  registerSsoExternalListener,
  requestP0003AutoLogin,
  startStealthAuthSseWatcher,
} from "./sso-bridge.js";
import {
  buildServiceQuotaPayload,
  extractTotpSecretFromRaw,
  formatPlanDateDdMmYy as formatVaultPlanDateDdMmYy,
  generateStandardVaultPassword,
  resolveVaultRowScopeAndBrowser,
  resolveWebmailRecoveryUrl,
} from "./vault-plan-capture.js";
import { fetchVaultEmailOtpCore } from "./bg-mail-otp.js";
import { runUnifiedApiGraphPlanAndFaultCheck as runUnifiedPlanCheckCore } from "./bg-quota-probe.js";
import {
  loadUserWebSheetDirectory,
  recordUserWebSheetOpen,
  toggleUserWebSheetPin,
} from "./bg-web-sheet.js";
import {
  normalizeSupabaseOrigin,
  restGetJson,
  restPatchJson,
  restPostJson,
} from "./supabase-rest-client.js";
import {
  resolveCheckoutCardForTab as resolveCheckoutCardCore,
  syncChatGptPlusPlanToDatabox as syncChatGptPlusPlanCore,
} from "./bg-checkout-vault.js";
import {
  extractSheeridEmailVerificationLink as extractSheeridLinkFromMail,
  markEduClaimedInDatabox as markEduClaimedCore,
  parseStudentRosterText,
  resolveStudentAssistForTab as resolveStudentAssistCore,
} from "./bg-student-vault.js";

const STEALTH_API_BASE = "http://127.0.0.1:6003";
const STEALTH_EXT_API_URL = `${STEALTH_API_BASE}/api/extensions`;
const HOT_RELOAD_CHECK_MIN_MS = 5_000;
const STORAGE_RELOAD_NONCE = "e0002-stealth-reload-nonce-v1";
const STORAGE_E0002_AUTH_ORIGIN = "e0002-auth-origin-v1";
const PROFILE_DETECT_TTL_MS = 90_000;
const WHOAMI_SHORT_TTL_MS = 4_000;
const ASSIST_SWR_TTL_MS = 6_000;
const SESSION_ASSIST_CACHE_KEY = "e0002-assist-swr-v1";
const SESSION_ASSIST_SWR_TTL_MS = 10_000;

let lastHotReloadCheckAt = 0;
let hotReloadInFlight = null;
let lastVeteransProbeAt = 0;
let veteransRedirectedInSession = false;
const vaultAssistSwrCache = new Map();
const vaultAssistInFlight = new Map();
let e0002SsoLoggedOutExplicitly = false;
let e0002LastSsoBootstrapAt = 0;

function clearVaultAssistCache() {
  vaultAssistSwrCache.clear();
  try {
    chrome.storage?.session?.remove?.([SESSION_ASSIST_CACHE_KEY]).catch?.(() => {});
  } catch {
    /* ignore */
  }
}

async function readSessionAssistCache(swrKey) {
  try {
    const store = chrome.storage?.session;
    if (!store?.get) return null;
    const bag = await store.get([SESSION_ASSIST_CACHE_KEY]);
    const map = bag?.[SESSION_ASSIST_CACHE_KEY];
    const hit = map && typeof map === "object" ? map[swrKey] : null;
    if (!hit || !hit.payload || Date.now() - Number(hit.ts || 0) >= SESSION_ASSIST_SWR_TTL_MS) {
      return null;
    }
    return hit;
  } catch {
    return null;
  }
}

async function writeSessionAssistCache(swrKey, entry) {
  try {
    const store = chrome.storage?.session;
    if (!store?.get || !store?.set) return;
    const bag = await store.get([SESSION_ASSIST_CACHE_KEY]).catch(() => ({}));
    const prev = bag?.[SESSION_ASSIST_CACHE_KEY] && typeof bag[SESSION_ASSIST_CACHE_KEY] === "object"
      ? { ...bag[SESSION_ASSIST_CACHE_KEY] }
      : {};
    const now = Date.now();
    for (const [k, v] of Object.entries(prev)) {
      if (!v || now - Number(v.ts || 0) >= SESSION_ASSIST_SWR_TTL_MS) {
        delete prev[k];
      }
    }
    const keys = Object.keys(prev);
    if (keys.length >= 12) {
      delete prev[keys[0]];
    }
    // Keep session cache lightweight & never store raw Base32 TOTP secret in storage.session
    prev[swrKey] = { ts: entry.ts, payload: entry.payload, activeSecret: "" };
    await store.set({ [SESSION_ASSIST_CACHE_KEY]: prev });
  } catch {
    /* ignore */
  }
}

const stealthProfileDetector = createStealthProfileDetector({
  stealthApiBase: STEALTH_API_BASE,
  storageKey: STORAGE_E0002_DETECTED_PROFILE,
  ttlMs: PROFILE_DETECT_TTL_MS,
  whoamiShortTtlMs: WHOAMI_SHORT_TTL_MS,
});

export async function resolveActiveStealthProfile(sender = null, options = {}) {
  return stealthProfileDetector.resolveActiveStealthProfile(sender, options);
}

async function applyResolvedSsoBundle(bundle, { sender = null } = {}) {
  const writes = {};
  if (bundle?.identity?.access_token) writes[STORAGE_E0002_HUB_IDENTITY] = bundle.identity;
  if (bundle?.data?.access_token) writes[STORAGE_E0002_DATA_AUTH] = bundle.data;
  if (!writes[STORAGE_E0002_DATA_AUTH]) return null;
  if (bundle?.source === "P0003" || bundle?.channel === "p0003_auto_login") {
    writes[STORAGE_E0002_AUTH_ORIGIN] = "p0003";
  }
  await chrome.storage.local.set(writes);
  e0002SsoLoggedOutExplicitly = false;
  clearVaultAssistCache();
  void syncTotpClock(true);
  const detectedProfile = await resolveActiveStealthProfile(sender).catch(() => null);
  void broadcastAuthStateToOpenTabs(true, detectedProfile);
  return {
    dataAuth: writes[STORAGE_E0002_DATA_AUTH],
    identityAuth: writes[STORAGE_E0002_HUB_IDENTITY] || null,
    detectedProfile,
  };
}

async function scrubLeakedP0003SsoIf8xxx(profileCode) {
  if (!isCustomer8xxxProfileCode(profileCode)) return false;
  const st = await chrome.storage.local.get([STORAGE_E0002_AUTH_ORIGIN]).catch(() => ({}));
  if (st?.[STORAGE_E0002_AUTH_ORIGIN] === "p0003") {
    clearVaultAssistCache();
    await chrome.storage.local.remove([
      STORAGE_E0002_DATA_AUTH,
      STORAGE_E0002_HUB_IDENTITY,
      STORAGE_E0002_AUTH_ORIGIN,
      "aiAuthActiveByService",
      "cursorActiveEmail",
      "cursorActiveBrowser",
      "lastAutoSyncedPlusKey",
    ]);
    return true;
  }
  return false;
}

async function tryBootstrapE0002SsoIfUnsigned({ force = false, sender = null, knownProfileCode = "" } = {}) {
  if (e0002SsoLoggedOutExplicitly && !force) return false;
  const cooldownMs = force ? 0 : 2_000;
  if (!force && Date.now() - e0002LastSsoBootstrapAt < cooldownMs) return false;
  e0002LastSsoBootstrapAt = Date.now();

  const cachedWrap = await chrome.storage.local.get([STORAGE_E0002_DETECTED_PROFILE]).catch(() => ({}));
  const cachedCode =
    cachedWrap?.[STORAGE_E0002_DETECTED_PROFILE]?.profileCode ||
    stealthProfileDetector.getLastCachedProfile()?.profileCode ||
    "";
  const cleanKnown = normalizeProfileCode(knownProfileCode || "");
  if (isCustomer8xxxProfileCode(cleanKnown || cachedCode)) {
    await scrubLeakedP0003SsoIf8xxx(cleanKnown || cachedCode);
    return false;
  }

  const detected = cleanKnown
    ? { profileCode: cleanKnown, code: cleanKnown }
    : await resolveActiveStealthProfile(sender, { force: Boolean(force) }).catch(() => null);
  const profileCode = String(detected?.profileCode || cachedCode || "").trim();
  if (isCustomer8xxxProfileCode(profileCode)) {
    await scrubLeakedP0003SsoIf8xxx(profileCode);
    return false;
  }

  let pulled = await pullSsoBundleFromPeersOrStealth({ selfCode: "E0002", requireFreshData: true }).catch(() => null);
  if (!pulled?.ok || !pulled.data?.access_token || isJwtExpired(pulled.data)) {
    pulled = await requestP0003AutoLogin({ profileCode }).catch(() => null);
  }
  if (!pulled?.ok || !pulled.data?.access_token) return false;

  const applied = await applyResolvedSsoBundle(pulled, { sender });
  return Boolean(applied);
}

/* ── Auth & Session Helpers (Mandatory Login Gate + E0001/P0003 SSO) ───── */
async function getStoredAuthPlanes({ refresh = true, allowSsoBootstrap = true, sender = null, knownProfileCode = "" } = {}) {
  let stored = await chrome.storage.local
    .get([STORAGE_E0002_DATA_AUTH, STORAGE_E0002_HUB_IDENTITY])
    .catch(() => ({}));
  let dataAuth = stored?.[STORAGE_E0002_DATA_AUTH] || null;
  let identityAuth = stored?.[STORAGE_E0002_HUB_IDENTITY] || null;
  if (!dataAuth?.access_token && allowSsoBootstrap) {
    const bootstrapped = await tryBootstrapE0002SsoIfUnsigned({
      force: Boolean(knownProfileCode),
      sender,
      knownProfileCode,
    });
    if (bootstrapped) {
      stored = await chrome.storage.local
        .get([STORAGE_E0002_DATA_AUTH, STORAGE_E0002_HUB_IDENTITY])
        .catch(() => ({}));
      dataAuth = stored?.[STORAGE_E0002_DATA_AUTH] || null;
      identityAuth = stored?.[STORAGE_E0002_HUB_IDENTITY] || null;
    }
  }
  const migratePlaneOrigin = (plane) => {
    if (!plane?.supabase_url) return { plane, changed: false };
    const nextUrl = normalizeSupabaseOrigin(plane.supabase_url);
    if (!nextUrl || nextUrl === plane.supabase_url) return { plane, changed: false };
    return { plane: { ...plane, supabase_url: nextUrl }, changed: true };
  };
  const migData = migratePlaneOrigin(dataAuth);
  const migIdent = migratePlaneOrigin(identityAuth);
  dataAuth = migData.plane;
  identityAuth = migIdent.plane;
  if (migData.changed || migIdent.changed) {
    const patchStorage = {};
    if (migData.changed && dataAuth) patchStorage[STORAGE_E0002_DATA_AUTH] = dataAuth;
    if (migIdent.changed && identityAuth) patchStorage[STORAGE_E0002_HUB_IDENTITY] = identityAuth;
    await chrome.storage.local.set(patchStorage).catch(() => {});
  }
  if (refresh) {
    [dataAuth, identityAuth] = await Promise.all([
      dataAuth ? refreshAuthIfNeeded(dataAuth, STORAGE_E0002_DATA_AUTH) : Promise.resolve(null),
      identityAuth ? refreshAuthIfNeeded(identityAuth, STORAGE_E0002_HUB_IDENTITY) : Promise.resolve(null),
    ]);
  }
  let dataReady = Boolean(dataAuth?.access_token && !isJwtExpired(dataAuth));
  if (!dataReady && allowSsoBootstrap) {
    const bootstrappedAfterRefresh = await tryBootstrapE0002SsoIfUnsigned({
      force: Boolean(knownProfileCode),
      sender,
      knownProfileCode,
    });
    if (bootstrappedAfterRefresh) {
      stored = await chrome.storage.local
        .get([STORAGE_E0002_DATA_AUTH, STORAGE_E0002_HUB_IDENTITY])
        .catch(() => ({}));
      dataAuth = stored?.[STORAGE_E0002_DATA_AUTH] || null;
      identityAuth = stored?.[STORAGE_E0002_HUB_IDENTITY] || null;
      dataReady = Boolean(dataAuth?.access_token && !isJwtExpired(dataAuth));
    }
  }
  const identityReady = Boolean(identityAuth?.access_token && !isJwtExpired(identityAuth));
  const sessionReady = dataReady;
  return {
    sessionReady,
    dataReady,
    identityReady,
    dataAuth: dataReady ? dataAuth : null,
    identityAuth: identityReady ? identityAuth : identityAuth || null,
  };
}

function buildAuthStatusPayload(planes, detectedProfile = null, profileModal = null) {
  const idAuth = planes?.identityAuth || null;
  const dtAuth = planes?.dataAuth || null;
  const userId = dtAuth?.user_id || idAuth?.user_id || "";
  const hubIdentityUserId = profileModal?.hubIdentityUserId || idAuth?.user_id || userId || "";
  const userLoginId =
    profileModal?.userLoginId || idAuth?.user_login_id || dtAuth?.user_login_id || "";
  const userFullName =
    profileModal?.userFullName || idAuth?.user_full_name || dtAuth?.user_full_name || "";
  const userEmail =
    profileModal?.userEmailLabel ||
    idAuth?.user_email_label ||
    dtAuth?.user_email_label ||
    idAuth?.user_email ||
    dtAuth?.user_email ||
    "";
  const userDisplayLabel =
    profileModal?.userDisplayLabel ||
    userFullName ||
    userLoginId ||
    (userEmail && !userEmail.endsWith("@auth.infi.internal") ? userEmail.split("@")[0] : "") ||
    "";
  return {
    ok: true,
    sessionReady: Boolean(planes?.sessionReady),
    authRequired: !planes?.sessionReady,
    version: chrome.runtime.getManifest?.()?.version || "0.0.0",
    userId,
    dataUserId: dtAuth?.user_id || "",
    hubIdentityUserId,
    userLoginId,
    userDisplayLabel,
    userFullName,
    userEmail,
    userPhone: profileModal?.userPhone || idAuth?.user_phone || dtAuth?.user_phone || "",
    userZalo: profileModal?.userZalo || idAuth?.user_zalo || "",
    userTelegram: profileModal?.userTelegram || idAuth?.user_telegram || "",
    userMeta: profileModal?.userMeta || idAuth?.user_meta || "",
    userNotes: profileModal?.userNotes ?? idAuth?.user_notes ?? "",
    userAvatarUrl: profileModal?.userAvatarUrl || idAuth?.user_avatar_url || "",
    userRole: profileModal?.userRole || idAuth?.user_role || dtAuth?.user_role || "user",
    userProvider: profileModal?.userProvider || idAuth?.user_provider || dtAuth?.user_provider || "email",
    userCreatedAt: profileModal?.userCreatedAt || idAuth?.user_created_at || dtAuth?.user_created_at || "",
    userLastSignInAt:
      profileModal?.userLastSignInAt || idAuth?.user_last_sign_in_at || dtAuth?.user_last_sign_in_at || "",
    detectedProfile: detectedProfile || null,
  };
}

async function requireAuthenticatedDataSession() {
  const planes = await getStoredAuthPlanes({ refresh: true });
  if (!planes.sessionReady || !planes.dataAuth?.access_token) {
    return {
      ok: false,
      authRequired: true,
      error: "Sign in to E0002 to use Browser Operator and sync with your P0020 account.",
    };
  }
  return {
    ok: true,
    authRequired: false,
    dataAuth: planes.dataAuth,
    identityAuth: planes.identityAuth,
  };
}

async function broadcastAuthStateToOpenTabs(sessionReady, detectedProfile = null) {
  try {
    const tabs = await chrome.tabs.query({});
    for (const tab of Array.isArray(tabs) ? tabs : []) {
      if (typeof tab?.id !== "number") continue;
      chrome.tabs
        .sendMessage(tab.id, {
          type: "E0002_AUTH_STATE_CHANGED",
          sessionReady: Boolean(sessionReady),
          detectedProfile: detectedProfile || null,
        })
        .catch(() => {});
    }
  } catch {
    /* ignore */
  }
}

/* ── P0003 Active Profile Auto-Detection delegated to @tool-workspace/hub-ui SSOT ── */

/* ── Local Helper Endpoints (P0002 / P0026 / P0003 Hot-Reload) ─────────── */
const P0026_BASES = [
  "http://127.0.0.1:6027",
  "http://localhost:6027",
  "https://gen.elixcard.com",
];
const P0002_BASES = [
  "http://127.0.0.1:3002",
  "http://localhost:3002",
  "http://127.0.0.1:5174",
  "http://100.88.80.113:8814",
];

async function loadCheckoutRuntimeConfig() {
  try {
    const url = chrome.runtime.getURL("checkout-runtime.local.json");
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) return await res.json();
  } catch {
    /* optional local file */
  }
  return null;
}

async function fetchP0026Json(pathname, options = {}) {
  const runtimeCfg = await loadCheckoutRuntimeConfig().catch(() => null);
  const stored = await chrome.storage.local.get(["elixcardToken"]).catch(() => ({}));
  const token = String(runtimeCfg?.elixcardToken || stored?.elixcardToken || "").trim();
  for (const base of P0026_BASES) {
    try {
      const res = await fetch(`${base}${pathname}`, {
        ...options,
        headers: {
          "content-type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
        signal: AbortSignal.timeout(options.timeoutMs || 3000),
      });
      if (res.ok) return await res.json();
    } catch {
      /* try next endpoint */
    }
  }
  return null;
}

async function fetchP0002Json(pathname, options = {}) {
  const perAttemptTimeoutMs = Math.max(800, Math.min(Number(options.timeoutMs || 3500), 8000));
  const deadline = options.totalBudgetMs ? Date.now() + Math.max(800, Number(options.totalBudgetMs)) : Infinity;
  for (const base of P0002_BASES) {
    const remaining = deadline - Date.now();
    if (remaining <= 200) break;
    const isRemote = base.includes("100.88.80.113");
    const baseTimeout = isRemote ? Math.min(perAttemptTimeoutMs, 3000) : perAttemptTimeoutMs;
    const stepTimeout = Math.max(300, Math.min(baseTimeout, remaining));
    try {
      const res = await fetch(`${base}${pathname}`, {
        ...options,
        headers: {
          "content-type": "application/json",
          ...(options.headers || {}),
        },
        signal: AbortSignal.timeout(stepTimeout),
      });
      if (res.ok) return await res.json();
    } catch {
      /* try next port */
    }
  }
  return null;
}

async function syncSolverConfigFromServer() {
  const remote = await fetchP0002Json("/api/stealth/captcha/config");
  const currentVersion = chrome.runtime.getManifest?.()?.version || "0.0.0";
  const baseState = {
    operator: "e0002",
    version: currentVersion,
    preferredProvider: remote?.preferredProvider || "auto",
    activeTier: remote?.activeTier || "9router_vision",
    nineRouterReady: remote?.nineRouter?.ready !== false,
    nineRouterModel: remote?.nineRouter?.visionModel || "chat-default",
    capsolverConfigured: Boolean(remote?.capsolver?.configured),
    capsolverBalance: remote?.capsolver?.balance ?? null,
    twocaptchaConfigured: Boolean(remote?.twocaptcha?.configured),
    twocaptchaBalance: remote?.twocaptcha?.balance ?? null,
    omocaptchaConfigured: Boolean(remote?.omocaptcha?.configured),
    omocaptchaBalance: remote?.omocaptcha?.balance ?? null,
    yescaptchaConfigured: Boolean(remote?.yescaptcha?.configured),
    yescaptchaBalance: remote?.yescaptcha?.balance ?? null,
    yescaptchaPoints: remote?.yescaptcha?.balancePoints ?? null,
    serverStats: remote?.stats || null,
    lastSyncedAt: new Date().toISOString(),
  };
  await chrome.storage.local.set(baseState);
  return { remote, local: baseState };
}

function compareSemver(a, b) {
  const pa = String(a || "")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b || "")
    .replace(/^v/i, "")
    .split(".")
    .map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return da > db ? 1 : -1;
  }
  return 0;
}

async function checkAndHotReloadFromStealthConsole(force = false, { explicitNonceReload = false } = {}) {
  const now = Date.now();
  if (!force && now - lastHotReloadCheckAt < HOT_RELOAD_CHECK_MIN_MS) {
    return { ok: true, skipped: true };
  }
  if (hotReloadInFlight) return hotReloadInFlight;
  lastHotReloadCheckAt = now;
  hotReloadInFlight = (async () => {
  try {
    const res = await fetch(STEALTH_EXT_API_URL, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, status: res.status };
    const data = await res.json();
    const currentVersion = chrome.runtime.getManifest?.()?.version || "0.0.0";
    const remoteReloadNonce = Number(data?.status?.e0002ReloadNonce ?? data?.status?.reloadNonce ?? 0);
    const stored = await chrome.storage.local.get(STORAGE_RELOAD_NONCE);
    const prevReloadNonce = Number(stored?.[STORAGE_RELOAD_NONCE] || 0);
    let nonceTriggered = false;
    if (remoteReloadNonce > 0) {
      if (prevReloadNonce === 0) {
        await chrome.storage.local.set({ [STORAGE_RELOAD_NONCE]: remoteReloadNonce });
      } else if (remoteReloadNonce > prevReloadNonce) {
        await chrome.storage.local.set({ [STORAGE_RELOAD_NONCE]: remoteReloadNonce });
        nonceTriggered = true;
      }
    }
    const op = data?.status?.operatorExtension;
    const cachedEntry = Array.isArray(data?.status?.cached)
      ? data.status.cached.find(
          (e) => e?.localKey === "e0002-browser-operator" || /e0002/i.test(String(e?.name || "")),
        )
      : null;
    const candidates = [op?.stageVersion, op?.manifestVersion, cachedEntry?.version].filter(Boolean);
    let newestRemote = currentVersion;
    for (const ver of candidates) {
      if (compareSemver(ver, newestRemote) > 0) newestRemote = ver;
    }
    const versionUpgraded = compareSemver(newestRemote, currentVersion) > 0;
    const shouldReload = versionUpgraded || (explicitNonceReload && nonceTriggered);
    if (shouldReload) {
      if (remoteReloadNonce > 0) {
        await chrome.storage.local.set({ [STORAGE_RELOAD_NONCE]: remoteReloadNonce });
      }
      setTimeout(() => {
        try {
          chrome.runtime.reload();
        } catch {
          /* ignore */
        }
      }, 150);
      return {
        ok: true,
        reloading: true,
        reason: versionUpgraded ? "version-bump" : "reload-signal",
        from: currentVersion,
        to: newestRemote,
      };
    }
    return {
      ok: true,
      reloading: false,
      version: currentVersion,
      remoteVersion: newestRemote,
      reloadNonce: remoteReloadNonce,
    };
  } catch {
    return { ok: false, offline: true };
  }
  })();
  try {
    return await hotReloadInFlight;
  } finally {
    hotReloadInFlight = null;
  }
}

/* ── Authenticated Veterans Claim Auto-Nav (Strictly User-Scoped) ──────── */
async function autoNavigatePendingVeteransClaim({ force = false } = {}) {
  const now = Date.now();
  if (!force && now - lastVeteransProbeAt < 12_000) return { ok: true, throttled: true };
  lastVeteransProbeAt = now;

  const authCheck = await requireAuthenticatedDataSession();
  if (!authCheck.ok) {
    return { ok: false, authRequired: true };
  }
  const { dataAuth } = authCheck;

  try {
    const tabs = await chrome.tabs.query({});
    const tabList = Array.isArray(tabs) ? tabs : [];
    if (tabList.length === 0) return { ok: false, reason: "no_tabs" };
    const alreadyOnCheckout = tabList.some((t) =>
      /chatgpt\.com\/(veterans-claim|checkout\/)/i.test(String(t?.url || "")),
    );
    const sessRes = await fetch("https://chatgpt.com/api/auth/session", {
      credentials: "include",
      signal: AbortSignal.timeout(4000),
    });
    if (!sessRes.ok) return { ok: false, reason: "no_session" };
    const sess = await sessRes.json().catch(() => null);
    const token = sess?.accessToken;
    const email = String(sess?.user?.email || "").trim().toLowerCase();
    if (!token || !email) return { ok: false, reason: "not_logged_in" };

    const acctRes = await fetch("https://chatgpt.com/backend-api/accounts/check/v4-2023-04-27", {
      headers: { authorization: `Bearer ${token}` },
      credentials: "include",
      signal: AbortSignal.timeout(4500),
    });
    if (!acctRes.ok) return { ok: false, reason: `acct_http_${acctRes.status}` };
    const acctData = await acctRes.json().catch(() => null);
    const accounts = acctData?.accounts || {};
    const defAcct = accounts.default || Object.values(accounts)[0] || {};
    const entitlement = defAcct?.entitlement || {};
    const planType = String(entitlement.subscription_plan || defAcct?.structure?.plan_type || "free").toLowerCase();
    const hasActiveSub = Boolean(entitlement.has_active_subscription) || planType.includes("plus");
    const expiresAt = entitlement.expires_at || null;

    if (hasActiveSub) {
      const syncedFlag = `plus:${dataAuth.user_id}:${email}`;
      const st = await chrome.storage.local.get(["lastAutoSyncedPlusKey"]).catch(() => ({}));
      if (st?.lastAutoSyncedPlusKey !== syncedFlag) {
        const syncRes = await syncChatGptPlusPlanToDatabox({
          email,
          planType: "plus",
          hasActiveSubscription: true,
          expiresAt,
          cardAlias: "visa-5623",
        });
        if (syncRes?.ok) {
          await chrome.storage.local.set({ lastAutoSyncedPlusKey: syncedFlag });
        }
      }
      return { ok: true, activeSub: true, email };
    }

    if (alreadyOnCheckout || veteransRedirectedInSession) {
      return { ok: true, activeSub: false, alreadyOnCheckout, veteransRedirectedInSession };
    }

    let dynamicPendingFromP0020 = false;
    try {
      const pRes = await restGetJson(
        dataAuth,
        `twofa_accounts?select=id,account,plan_package,plan_status&deleted_at=is.null&service=eq.ChatGPT&account=ilike.${encodeURIComponent(email)}&limit=5`,
        { timeoutMs: 4000 },
      );
      if (pRes.ok) {
        const rows = pRes.data;
        const exactRow = (Array.isArray(rows) ? rows : []).find(
          (r) => String(r?.account || "").trim().toLowerCase() === email,
        );
        if (exactRow) {
          const pStatus = String(exactRow.plan_status || "").trim().toLowerCase();
          const pPkg = String(exactRow.plan_package || "").trim();
          if (pStatus === "active") {
            veteransRedirectedInSession = true;
            return { ok: true, activeSub: false, p0020ActiveAutoCleared: true, email };
          }
          if (/1y|1\s*năm|12\s*m|veterans|rau muống luộc/i.test(pPkg) && pStatus !== "active") {
            dynamicPendingFromP0020 = true;
          }
        }
      }
    } catch {
      /* ignore */
    }

    if (!dynamicPendingFromP0020) {
      return { ok: true, activeSub: false, matchedPending: false };
    }

    const candidateTab =
      tabList.find((t) =>
        /^https?:\/\/(www\.)?google\.com|^https?:\/\/chatgpt\.com|^about:blank|^chrome:\/\/newtab/i.test(
          String(t?.url || ""),
        ),
      ) || tabList[0];

    if (typeof candidateTab?.id === "number") {
      veteransRedirectedInSession = true;
      await chrome.tabs.update(candidateTab.id, { url: "https://chatgpt.com/veterans-claim" });
      return { ok: true, redirectedTabId: candidateTab.id, email };
    }
  } catch {
    /* ignore */
  }
  return { ok: false };
}

void checkAndHotReloadFromStealthConsole();
void syncTotpClock();
void resolveActiveStealthProfile();
void getStoredAuthPlanes({ refresh: true, allowSsoBootstrap: true });
void autoNavigatePendingVeteransClaim();
startStealthAuthSseWatcher({
  async onAuthEvent(evt) {
    const detected = await resolveActiveStealthProfile().catch(() => null);
    const profileCode = String(detected?.profileCode || detected?.code || "").trim();
    if (isCustomer8xxxProfileCode(profileCode)) return;
    const stored = await chrome.storage.local
      .get([STORAGE_E0002_DATA_AUTH, STORAGE_E0002_AUTH_ORIGIN])
      .catch(() => ({}));
    const curData = stored?.[STORAGE_E0002_DATA_AUTH] || null;
    const authOrigin = String(stored?.[STORAGE_E0002_AUTH_ORIGIN] || "").trim();
    const curEmail = String(curData?.user_email || curData?.user_email_label || "").trim().toLowerCase();
    const nextEmail = String(evt?.accountEmail || "").trim().toLowerCase();

    if (evt?.signedIn === false) {
      if (authOrigin === "p0003" && curData?.access_token) {
        clearVaultAssistCache();
        await chrome.storage.local.remove([
          STORAGE_E0002_DATA_AUTH,
          STORAGE_E0002_HUB_IDENTITY,
          STORAGE_E0002_AUTH_ORIGIN,
          "aiAuthActiveByService",
          "cursorActiveEmail",
          "cursorActiveBrowser",
          "lastAutoSyncedPlusKey",
        ]);
        void broadcastAuthStateToOpenTabs(false, detected);
      }
      return;
    }

    if (evt?.signedIn === true && nextEmail) {
      const tokenInvalid = !curData?.access_token || isJwtExpired(curData);
      const shouldSwitchP0003Account = authOrigin !== "manual" && curEmail && curEmail !== nextEmail;
      const shouldBootUnsigned = tokenInvalid && !e0002SsoLoggedOutExplicitly;
      if (!shouldSwitchP0003Account && !shouldBootUnsigned) return;
      const bundle = await requestP0003AutoLogin({ profileCode, accountEmail: nextEmail }).catch(() => null);
      if (bundle?.ok && bundle.data?.access_token) {
        await applyResolvedSsoBundle(bundle);
      }
    }
  },
});
registerSsoExternalListener({
  selfCode: "E0002",
  async readCurrentBundle() {
    const planes = await getStoredAuthPlanes({ refresh: false, allowSsoBootstrap: false });
    return { identity: planes.identityAuth, data: planes.dataAuth };
  },
  async applyIncomingBundle({ identity, data, source }) {
    e0002SsoLoggedOutExplicitly = false;
    const writes = {};
    if (identity?.access_token) writes[STORAGE_E0002_HUB_IDENTITY] = identity;
    if (data?.access_token) writes[STORAGE_E0002_DATA_AUTH] = data;
    if (!Object.keys(writes).length) return;
    if (source === "P0003") writes[STORAGE_E0002_AUTH_ORIGIN] = "p0003";
    else writes[STORAGE_E0002_AUTH_ORIGIN] = "peer";
    await chrome.storage.local.set(writes);
    const detectedProfile = await resolveActiveStealthProfile().catch(() => null);
    void broadcastAuthStateToOpenTabs(Boolean(data?.access_token), detectedProfile);
  },
  async applyIncomingLogout() {
    e0002SsoLoggedOutExplicitly = true;
    await chrome.storage.local.remove([
      STORAGE_E0002_DATA_AUTH,
      STORAGE_E0002_HUB_IDENTITY,
      "aiAuthActiveByService",
      "cursorActiveEmail",
      "cursorActiveBrowser",
      "lastAutoSyncedPlusKey",
    ]);
    const detectedProfile = await resolveActiveStealthProfile().catch(() => null);
    void broadcastAuthStateToOpenTabs(false, detectedProfile);
  },
});
setInterval(() => {
  void checkAndHotReloadFromStealthConsole();
}, 15_000);
chrome.tabs?.onActivated?.addListener?.(() => {
  void checkAndHotReloadFromStealthConsole();
});
chrome.commands?.onCommand?.addListener?.(async (command, tab) => {
  if (command !== "toggle-floating-hud") return;
  let targetTabId = tab?.id;
  if (typeof targetTabId !== "number") {
    const activeTabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => []);
    targetTabId = activeTabs?.[0]?.id;
  }
  if (typeof targetTabId === "number") {
    chrome.tabs.sendMessage(targetTabId, { type: "E0002_TOGGLE_HUD_SHORTCUT" }, () => {
      void chrome.runtime.lastError;
    });
  }
});
async function maybeRedirectChromeNewTab(tab) {
  const tabId = tab?.id;
  if (typeof tabId !== "number") return false;
  const rawUrl = String(tab?.pendingUrl || tab?.url || "").trim();
  if (!/^chrome:\/\/newtab\/?(?:$|[?#])/i.test(rawUrl)) return false;
  try {
    const st = await chrome.storage.local.get([
      STORAGE_E0002_NEWTAB_MODE,
      STORAGE_E0002_DETECTED_PROFILE,
    ]);
    const mode = String(st?.[STORAGE_E0002_NEWTAB_MODE] || "directory").trim().toLowerCase();
    const profCode = String(
      stealthProfileDetector.getLastCachedProfile()?.code ||
        st?.[STORAGE_E0002_DETECTED_PROFILE]?.code ||
        st?.[STORAGE_E0002_DETECTED_PROFILE]?.profileCode ||
        "",
    ).trim();
    if (mode === "google" || isHeadlessOrBuyerProfileCode(profCode)) {
      return false;
    }
    const targetUrl = chrome.runtime.getURL("popup.html?newtab=1#operators");
    await chrome.tabs.update(tabId, { url: targetUrl });
    return true;
  } catch {
    return false;
  }
}

chrome.tabs?.onCreated?.addListener?.((tab) => {
  void maybeRedirectChromeNewTab(tab);
});

chrome.tabs?.onUpdated?.addListener?.((_tabId, changeInfo, tab) => {
  if (changeInfo?.url && /^chrome:\/\/newtab\/?(?:$|[?#])/i.test(String(changeInfo.url))) {
    void maybeRedirectChromeNewTab(tab);
  }
  if (
    changeInfo?.status === "complete" &&
    !veteransRedirectedInSession &&
    /^https?:\/\/(www\.)?google\.com|^https?:\/\/chatgpt\.com|^chrome:\/\/newtab/i.test(String(tab?.url || ""))
  ) {
    void autoNavigatePendingVeteransClaim();
  }
});

chrome.runtime.onInstalled.addListener(() => {
  const currentVersion = chrome.runtime.getManifest?.()?.version || "0.0.0";
  chrome.storage.local.set({ operator: "e0002", version: currentVersion, installedAt: new Date().toISOString() });
  void syncSolverConfigFromServer();
  void resolveActiveStealthProfile(null, { force: true }).then(() =>
    getStoredAuthPlanes({ refresh: true, allowSsoBootstrap: true }),
  );
});

chrome.runtime.onStartup?.addListener(() => {
  void syncSolverConfigFromServer();
  void syncTotpClock(true);
  void checkAndHotReloadFromStealthConsole(true);
  void resolveActiveStealthProfile(null, { force: true }).then(() =>
    getStoredAuthPlanes({ refresh: true, allowSsoBootstrap: true }),
  );
  void autoNavigatePendingVeteransClaim({ force: true });
});

async function captureSenderTabBase64(sender) {
  try {
    const windowId = sender?.tab?.windowId ?? chrome.windows.WINDOW_ID_CURRENT;
    const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
    if (typeof dataUrl === "string" && dataUrl.includes("base64,")) {
      return dataUrl.split("base64,")[1];
    }
  } catch {
    /* tab not active or capture unavailable */
  }
  return "";
}

let telemetryFlushPromise = null;
async function flushPendingCaptchaTelemetry(extraEvents = []) {
  try {
    if (extraEvents.length > 0) {
      const state = await chrome.storage.local.get(["pendingTelemetryEvents"]);
      const queued = Array.isArray(state.pendingTelemetryEvents) ? state.pendingTelemetryEvents : [];
      const merged = [...queued, ...extraEvents].slice(-40);
      await chrome.storage.local.set({ pendingTelemetryEvents: merged });
    }
    if (telemetryFlushPromise) {
      await telemetryFlushPromise.catch(() => null);
    }
    const latestBefore = await chrome.storage.local.get(["pendingTelemetryEvents"]);
    const pending = Array.isArray(latestBefore.pendingTelemetryEvents) ? latestBefore.pendingTelemetryEvents : [];
    if (pending.length === 0) return { ok: true, flushedCount: 0 };
    const batch = pending.slice(0, 25);
    telemetryFlushPromise = fetchP0002Json("/api/stealth/captcha/telemetry", {
      method: "POST",
      body: JSON.stringify({ events: batch }),
      timeoutMs: 3500,
    }).catch(() => null);
    const res = await telemetryFlushPromise;
    telemetryFlushPromise = null;
    if (res && res.ok) {
      const latestAfter = await chrome.storage.local.get(["pendingTelemetryEvents"]);
      const latestArr = Array.isArray(latestAfter.pendingTelemetryEvents) ? latestAfter.pendingTelemetryEvents : [];
      await chrome.storage.local.set({ pendingTelemetryEvents: latestArr.slice(batch.length) });
      return { ok: true, flushedCount: batch.length };
    }
    return { ok: false, flushedCount: 0 };
  } catch {
    telemetryFlushPromise = null;
    return { ok: false, flushedCount: 0 };
  }
}

/* ── Message Dispatcher ────────────────────────────────────────────────── */
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg !== "object") return false;

  if (msg.type === "CHECK_HOT_RELOAD") {
    checkAndHotReloadFromStealthConsole(true, { explicitNonceReload: Boolean(msg.explicit) })
      .then((r) => sendResponse(r))
      .catch((e) => sendResponse({ ok: false, error: String(e) }));
    return true;
  }

  /* ── Auth & Hub User Account Modal RPCs ── */
  if (msg.type === "E0002_AUTH_GET_STATUS" || msg.type === "E0002_GET_STATUS") {
    (async () => {
      const [planes, detectedProfile] = await Promise.all([
        getStoredAuthPlanes({ refresh: true }),
        resolveActiveStealthProfile(sender, { force: Boolean(msg.refreshProfile) }),
      ]);
      let profileModal = null;
      if (planes.sessionReady && msg.enrichProfile && planes.identityAuth) {
        profileModal = await resolveHubUserModalProfile(planes.identityAuth, planes.dataAuth).catch(() => null);
      }
      sendResponse(buildAuthStatusPayload(planes, detectedProfile, profileModal));
    })();
    return true;
  }

  if (msg.type === "E0002_AUTH_P0003_STATUS") {
    (async () => {
      const [p0003Status, detectedProfile] = await Promise.all([
        fetchP0003SsoStatus(),
        resolveActiveStealthProfile(sender).catch(() => null),
      ]);
      const blocked8xxx = isCustomer8xxxProfileCode(detectedProfile?.profileCode || "");
      sendResponse({
        ...p0003Status,
        blocked8xxx,
        profileCode: detectedProfile?.profileCode || "",
      });
    })();
    return true;
  }

  if (msg.type === "E0002_AUTH_SIGN_IN_WITH_P0003") {
    (async () => {
      const detectedProfile = await resolveActiveStealthProfile(sender, { force: true }).catch(() => null);
      const profileCode = String(detectedProfile?.profileCode || "").trim();
      if (isCustomer8xxxProfileCode(profileCode)) {
        sendResponse({ ok: false, blocked: true, error: "Auto-login is disabled on customer 8xxx profiles." });
        return;
      }
      const bundle = await requestP0003AutoLogin({ profileCode });
      if (!bundle?.ok || !bundle.data?.access_token) {
        sendResponse({ ok: false, error: bundle?.error || "Sign in to P0003 Stealth Browser Console first." });
        return;
      }
      const applied = await applyResolvedSsoBundle(bundle, { sender });
      if (!applied) {
        sendResponse({ ok: false, error: "Could not apply P0003 SSO bundle." });
        return;
      }
      const enrichedIdentity =
        applied.identityAuth ||
        {
          ...(applied.dataAuth || {}),
          user_provider: "p0003-sso",
        };
      void pushSsoBundle({ selfCode: "E0002", identity: enrichedIdentity, data: applied.dataAuth });
      const profileModal = await resolveHubUserModalProfile(enrichedIdentity, applied.dataAuth).catch(() => null);
      sendResponse(
        buildAuthStatusPayload(
          { sessionReady: true, dataAuth: applied.dataAuth, identityAuth: enrichedIdentity },
          applied.detectedProfile,
          profileModal,
        ),
      );
    })();
    return true;
  }

  if (msg.type === "E0002_AUTH_SIGN_IN") {
    (async () => {
      const mode = msg.mode === "signup" ? "signup" : "signin";
      const login = String(msg.login || "").trim();
      const password = String(msg.password || "");
      const contactEmail = String(msg.contactEmail || "").trim();
      if (!login || !password) {
        sendResponse({ ok: false, error: "Enter your username/email/phone and password." });
        return;
      }
      try {
        const signed = await signInWorkspaceDual(login, password, mode);
        const profileModal = await resolveHubUserModalProfile(signed.identity, signed.data).catch(() => null);
        const enrichedIdentity = {
          ...signed.identity,
          ...(profileModal?.userRole ? { user_role: profileModal.userRole } : {}),
          ...(profileModal?.userLoginId ? { user_login_id: profileModal.userLoginId } : {}),
          ...(profileModal?.userFullName ? { user_full_name: profileModal.userFullName } : {}),
          ...(profileModal?.userDisplayLabel ? { user_display_label: profileModal.userDisplayLabel } : {}),
          ...(profileModal?.userEmailLabel || contactEmail
            ? { user_email_label: profileModal?.userEmailLabel || contactEmail }
            : {}),
          ...(profileModal?.userPhone ? { user_phone: profileModal.userPhone } : {}),
          ...(profileModal?.userZalo ? { user_zalo: profileModal.userZalo } : {}),
          ...(profileModal?.userTelegram ? { user_telegram: profileModal.userTelegram } : {}),
          ...(profileModal?.userMeta ? { user_meta: profileModal.userMeta } : {}),
          ...(profileModal?.userNotes !== undefined ? { user_notes: profileModal.userNotes } : {}),
          ...(profileModal?.userAvatarUrl ? { user_avatar_url: profileModal.userAvatarUrl } : {}),
        };
        await chrome.storage.local.set({
          [STORAGE_E0002_HUB_IDENTITY]: enrichedIdentity,
          [STORAGE_E0002_DATA_AUTH]: signed.data,
          [STORAGE_E0002_AUTH_ORIGIN]: "manual",
        });
        e0002SsoLoggedOutExplicitly = false;
        clearVaultAssistCache();
        void pushSsoBundle({ selfCode: "E0002", identity: enrichedIdentity, data: signed.data });
        void syncTotpClock(true);
        const detectedProfile = await resolveActiveStealthProfile(sender, { force: true });
        void broadcastAuthStateToOpenTabs(true, detectedProfile);
        sendResponse({
          ...buildAuthStatusPayload(
            { sessionReady: true, dataAuth: signed.data, identityAuth: enrichedIdentity },
            detectedProfile,
            profileModal,
          ),
          timing: signed.timing,
        });
      } catch (err) {
        sendResponse({
          ok: false,
          error: formatAuthGateError(err, mode),
        });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_AUTH_FORGOT_PASSWORD") {
    (async () => {
      const message = await requestHubPasswordReset(msg.login || "");
      sendResponse({ ok: true, message });
    })();
    return true;
  }

  if (msg.type === "E0002_AUTH_LOG_OUT") {
    (async () => {
      e0002SsoLoggedOutExplicitly = true;
      clearVaultAssistCache();
      stealthProfileDetector.invalidateDetectedProfileCache();
      void broadcastSsoLogout({ selfCode: "E0002" });
      await chrome.storage.local.remove([
        STORAGE_E0002_DATA_AUTH,
        STORAGE_E0002_HUB_IDENTITY,
        STORAGE_E0002_AUTH_ORIGIN,
        "aiAuthActiveByService",
        "cursorActiveEmail",
        "cursorActiveBrowser",
        "lastAutoSyncedPlusKey",
      ]);
      const detectedProfile = await resolveActiveStealthProfile(sender);
      void broadcastAuthStateToOpenTabs(false, detectedProfile);
      sendResponse({ ok: true, sessionReady: false, authRequired: true, detectedProfile });
    })();
    return true;
  }

  if (msg.type === "E0002_AUTH_UPDATE_PROFILE") {
    (async () => {
      const planes = await getStoredAuthPlanes({ refresh: true });
      if (!planes.identityAuth?.access_token) {
        sendResponse({ ok: false, message: "Sign in to Tool Hub first." });
        return;
      }
      const userId = planes.identityAuth.user_id;
      const res = await updateWorkspaceOwnProfile(planes.identityAuth, userId, msg.patch || {});
      if (res.ok) {
        const nextIdentity = {
          ...planes.identityAuth,
          ...(msg.patch?.fullName !== undefined ? { user_full_name: String(msg.patch.fullName || "").trim() } : {}),
          ...(msg.patch?.phone !== undefined ? { user_phone: String(msg.patch.phone || "").trim() } : {}),
          ...(msg.patch?.zalo !== undefined ? { user_zalo: String(msg.patch.zalo || "").trim() } : {}),
          ...(msg.patch?.telegram !== undefined ? { user_telegram: String(msg.patch.telegram || "").trim() } : {}),
          ...(msg.patch?.meta !== undefined ? { user_meta: String(msg.patch.meta || "").trim() } : {}),
          ...(msg.patch?.notes !== undefined ? { user_notes: String(msg.patch.notes || "") } : {}),
        };
        await chrome.storage.local.set({ [STORAGE_E0002_HUB_IDENTITY]: nextIdentity });
        if (msg.logEntry) {
          const existing = await fetchWorkspaceUserActivityLog(nextIdentity, userId);
          await persistWorkspaceUserActivityLog(nextIdentity, userId, existing, msg.logEntry);
        }
      }
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_AUTH_CHANGE_PASSWORD") {
    (async () => {
      const planes = await getStoredAuthPlanes({ refresh: true });
      const res = await updateExtensionUserPassword(msg.newPassword, {
        identity: planes.identityAuth,
        auth: planes.dataAuth,
        loginId: planes.identityAuth?.user_login_id || "",
      });
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_AUTH_GET_ACTIVITY_LOG") {
    (async () => {
      const planes = await getStoredAuthPlanes({ refresh: true });
      if (!planes.identityAuth?.access_token) {
        sendResponse({ ok: false, entries: [] });
        return;
      }
      const entries = await fetchWorkspaceUserActivityLog(planes.identityAuth, planes.identityAuth.user_id);
      sendResponse({ ok: true, entries });
    })();
    return true;
  }

  if (msg.type === "E0002_DETECT_STEALTH_PROFILE") {
    (async () => {
      const detectedProfile = await resolveActiveStealthProfile(sender, {
        force: Boolean(msg.force),
        probeNonce: msg.probeNonce || "",
        browserHint: msg.browserHint || "",
      });
      sendResponse({ ok: Boolean(detectedProfile?.code), detectedProfile });
    })();
    return true;
  }

  /* ── Solver Status & Captcha Solving (Gated by Login) ── */
  if (msg.type === "E0002_GET_SOLVER_STATUS") {
    (async () => {
      try {
        void checkAndHotReloadFromStealthConsole();
        void flushPendingCaptchaTelemetry();
        const verifyQuery = msg.verify ? "?verify=1" : "";
        const detectedProfile = await resolveActiveStealthProfile(sender, {
          force: Boolean(msg.verify || msg.probeNonce),
          probeNonce: msg.probeNonce || "",
        }).catch(() => null);
        const [planes, remote, stored] = await Promise.all([
          getStoredAuthPlanes({ refresh: true, sender, knownProfileCode: detectedProfile?.code || "" }),
          fetchP0002Json(`/api/stealth/captcha/config${verifyQuery}`, { timeoutMs: 1800, totalBudgetMs: 2600 }).catch(() => null),
          chrome.storage.local.get(null).catch(() => ({})),
        ]);
        const authSummary = buildAuthStatusPayload(planes, detectedProfile);
        sendResponse({
          ...authSummary,
          remote,
          stored,
          localKindStats: stored?.solverKindStats || {},
          activeTier: remote?.activeTier || stored?.activeTier || "9router_vision",
        });
      } catch (err) {
        const stored = await chrome.storage.local.get(null).catch(() => ({}));
        sendResponse({
          ok: false,
          sessionReady: Boolean(stored?.[STORAGE_E0002_DATA_AUTH]?.access_token),
          authRequired: !stored?.[STORAGE_E0002_DATA_AUTH]?.access_token,
          version: chrome.runtime.getManifest?.()?.version || "0.0.0",
          remote: null,
          stored,
          activeTier: stored?.activeTier || "9router_vision",
          error: String(err?.message || err),
        });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_SAVE_SOLVER_CONFIG") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      const payload = {
        preferredProvider: msg.preferredProvider || "auto",
        ...(typeof msg.capsolverApiKey === "string" ? { capsolverApiKey: msg.capsolverApiKey.trim() } : {}),
        ...(typeof msg.twocaptchaApiKey === "string" ? { twocaptchaApiKey: msg.twocaptchaApiKey.trim() } : {}),
        ...(typeof msg.omocaptchaApiKey === "string" ? { omocaptchaApiKey: msg.omocaptchaApiKey.trim() } : {}),
        ...(typeof msg.anticaptchaApiKey === "string" ? { anticaptchaApiKey: msg.anticaptchaApiKey.trim() } : {}),
        ...(typeof msg.yescaptchaApiKey === "string" ? { yescaptchaApiKey: msg.yescaptchaApiKey.trim() } : {}),
        ...(typeof msg.visionModel === "string" ? { visionModel: msg.visionModel.trim() } : {}),
        verify: true,
      };
      await chrome.storage.local.set({
        preferredProvider: payload.preferredProvider,
        ...(payload.capsolverApiKey !== undefined ? { capsolverApiKey: payload.capsolverApiKey } : {}),
        ...(payload.twocaptchaApiKey !== undefined ? { twocaptchaApiKey: payload.twocaptchaApiKey } : {}),
        ...(payload.omocaptchaApiKey !== undefined ? { omocaptchaApiKey: payload.omocaptchaApiKey } : {}),
        ...(payload.anticaptchaApiKey !== undefined ? { anticaptchaApiKey: payload.anticaptchaApiKey } : {}),
        ...(payload.yescaptchaApiKey !== undefined ? { yescaptchaApiKey: payload.yescaptchaApiKey } : {}),
      });
      const remote = await fetchP0002Json("/api/stealth/captcha/config", {
        method: "POST",
        body: JSON.stringify(payload),
        timeoutMs: 10000,
      });
      if (remote) {
        await chrome.storage.local.set({
          activeTier: remote.activeTier,
          capsolverConfigured: Boolean(remote.capsolver?.configured),
          capsolverBalance: remote.capsolver?.balance ?? null,
          twocaptchaConfigured: Boolean(remote.twocaptcha?.configured),
          twocaptchaBalance: remote.twocaptcha?.balance ?? null,
          omocaptchaConfigured: Boolean(remote.omocaptcha?.configured),
          omocaptchaBalance: remote.omocaptcha?.balance ?? null,
          anticaptchaConfigured: Boolean(remote.anticaptcha?.configured),
          anticaptchaBalance: remote.anticaptcha?.balance ?? null,
          yescaptchaConfigured: Boolean(remote.yescaptcha?.configured),
          yescaptchaBalance: remote.yescaptcha?.balance ?? null,
          yescaptchaPoints: remote.yescaptcha?.balancePoints ?? null,
          lastSyncedAt: new Date().toISOString(),
        });
      }
      sendResponse({ ok: true, remote });
    })();
    return true;
  }

  if (msg.type === "E0002_FLUSH_CAPTCHA_TELEMETRY") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      sendResponse(await flushPendingCaptchaTelemetry());
    })();
    return true;
  }

  const recordSolverMetric = async (storedObj, { provider, kind, action, solved, durationMs, reason = "", reasonUrl = "", syncRemote = true }) => {
    const cleanKind = String(kind || "captcha").toLowerCase().trim() || "captcha";
    const cleanProv = String(provider || "solver").toLowerCase().trim() || "solver";
    const dur = Math.max(0, Math.round(Number(durationMs) || 0));
    const atIso = new Date().toISOString();
    const prevRecent = Array.isArray(storedObj.recentSolves) ? storedObj.recentSolves : [];
    const entry = {
      at: atIso,
      provider: cleanProv,
      subType: cleanKind,
      action: String(action || (solved ? "solve" : "fail")),
      durationMs: dur,
      solved: Boolean(solved),
      reason: String(reason || "").slice(0, 120),
      ...(reasonUrl ? { url: String(reasonUrl).slice(0, 260) } : {}),
    };
    const nextRecent = [entry, ...prevRecent].slice(0, 20);
    const kindStats = storedObj.solverKindStats && typeof storedObj.solverKindStats === "object" ? { ...storedObj.solverKindStats } : {};
    const prevKind = kindStats[cleanKind] && typeof kindStats[cleanKind] === "object" ? kindStats[cleanKind] : { attempts: 0, successes: 0, totalDurationMs: 0, byProvider: {} };
    const byProv = prevKind.byProvider && typeof prevKind.byProvider === "object" ? { ...prevKind.byProvider } : {};
    const prevP = byProv[cleanProv] && typeof byProv[cleanProv] === "object" ? byProv[cleanProv] : { attempts: 0, successes: 0, totalDurationMs: 0 };
    byProv[cleanProv] = {
      attempts: (Number(prevP.attempts) || 0) + 1,
      successes: (Number(prevP.successes) || 0) + (solved ? 1 : 0),
      totalDurationMs: (Number(prevP.totalDurationMs) || 0) + dur,
    };
    kindStats[cleanKind] = {
      attempts: (Number(prevKind.attempts) || 0) + 1,
      successes: (Number(prevKind.successes) || 0) + (solved ? 1 : 0),
      totalDurationMs: (Number(prevKind.totalDurationMs) || 0) + dur,
      lastProvider: solved ? cleanProv : prevKind.lastProvider || cleanProv,
      lastSolvedAt: solved ? atIso : prevKind.lastSolvedAt || null,
      byProvider: byProv,
    };
    storedObj.recentSolves = nextRecent;
    storedObj.solverKindStats = kindStats;
    const patch = { recentSolves: nextRecent, solverKindStats: kindStats };
    if (solved) {
      storedObj.solvedCount = (Number(storedObj.solvedCount) || 0) + 1;
      patch.solvedCount = storedObj.solvedCount;
      patch.lastSolvedAt = atIso;
      patch.lastProvider = cleanProv;
    }
    await chrome.storage.local.set(patch);
    if (syncRemote) {
      void flushPendingCaptchaTelemetry([entry]);
    }
  };

  if (msg.type === "E0002_SOLVE_CAPTCHA") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        const detected = await resolveActiveStealthProfile(sender).catch(() => null);
        if (isCustomer8xxxProfileCode(detected?.code)) {
          sendResponse({ ...authCheck, solved: false, reason: "auth_required" });
          return;
        }
      }

      let imageBase64 = String(msg.imageBase64 || "").trim();
      if (!imageBase64) {
        imageBase64 = await captureSenderTabBase64(sender);
      }
      if (!imageBase64) {
        sendResponse({ ok: false, solved: false, reason: "no_image_captured" });
        return;
      }

      const stored = await chrome.storage.local.get([
        "preferredProvider",
        "capsolverApiKey",
        "yescaptchaApiKey",
        "omocaptchaApiKey",
        "solvedCount",
        "recentSolves",
        "solverKindStats",
      ]);
      const challengeKind = String(msg.kind || msg.subType || "funcaptcha");
      const t0 = Date.now();
      const solvedRes = await fetchP0002Json("/api/stealth/captcha/solve", {
        method: "POST",
        body: JSON.stringify({
          imageBase64,
          question: msg.question || "Solve this security puzzle step.",
          tileCount: msg.tileCount || 6,
          viewportWidth: msg.viewportWidth || 1366,
          viewportHeight: msg.viewportHeight || 768,
          subType: msg.subType || "funcaptcha",
          kind: challengeKind,
          provider: stored.preferredProvider || "auto",
        }),
        timeoutMs: 14000,
      });

      if (solvedRes && solvedRes.solved) {
        await recordSolverMetric(stored, {
          provider: solvedRes.provider || "9router_vision",
          kind: challengeKind,
          action: solvedRes.action || "solve",
          solved: true,
          durationMs: Number(solvedRes.durationMs) || Date.now() - t0,
          reason: solvedRes.reason || "",
          syncRemote: false,
        });
        sendResponse(solvedRes);
        return;
      }

      if (stored.yescaptchaApiKey) {
        try {
          const cleanImg = imageBase64.replace(/^data:image\/[^;]+;base64,/, "");
          const isHcap = msg.subType === "canvas" || msg.subType === "hcaptcha";
          const isRecap = msg.subType === "recaptcha";
          const task =
            msg.subType === "text" || msg.subType === "text_ocr"
              ? { type: "ImageToTextTask", body: cleanImg }
              : isHcap
                ? { type: "HCaptchaClassification", queries: [cleanImg], question: msg.question || "Click the matching image" }
                : isRecap
                  ? { type: "ReCaptchaV2Classification", image: cleanImg, question: msg.question || "" }
                  : { type: "FunCaptchaClassification", images: [cleanImg], question: msg.question || "Pick the matching tile" };
          const yesRes = await fetch("https://api.yescaptcha.com/createTask", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ clientKey: stored.yescaptchaApiKey, task }),
            signal: AbortSignal.timeout(9000),
          });
          let yesBody = await yesRes.json().catch(() => null);
          if (yesBody?.errorId === 0 && yesBody?.taskId && !yesBody?.solution) {
            for (let poll = 0; poll < 6; poll += 1) {
              await new Promise((r) => setTimeout(r, 1200));
              const pollRes = await fetch("https://api.yescaptcha.com/getTaskResult", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ clientKey: stored.yescaptchaApiKey, taskId: yesBody.taskId }),
                signal: AbortSignal.timeout(5000),
              });
              const pollBody = await pollRes.json().catch(() => null);
              if (pollBody?.status === "ready" && pollBody?.solution) {
                yesBody = pollBody;
                break;
              }
              if (pollBody?.errorId && pollBody.errorId !== 0) break;
            }
          }
          const objs = Array.isArray(yesBody?.solution?.objects) ? yesBody.solution.objects : [];
          if (yesBody?.errorId === 0 && (objs.length > 0 || yesBody?.solution?.text)) {
            const durationMs = Date.now() - t0;
            const out = yesBody.solution.text
              ? { ok: true, solved: true, provider: "yescaptcha_direct", action: "text", value: String(yesBody.solution.text).trim(), durationMs }
              : { ok: true, solved: true, provider: "yescaptcha_direct", action: "tile", tileIndex: Number(objs[0]), tileIndices: objs.map(Number), objects: objs, durationMs };
            await recordSolverMetric(stored, {
              provider: "yescaptcha_direct",
              kind: challengeKind,
              action: out.action,
              solved: true,
              durationMs,
              reason: `Direct ${task.type}`,
            });
            sendResponse(out);
            return;
          }
        } catch {
          /* ignore */
        }
      }

      if (stored.omocaptchaApiKey && /^tiktok_|^slider_puzzle$/i.test(challengeKind)) {
        try {
          const cleanImg = imageBase64.replace(/^data:image\/[^;]+;base64,/, "");
          const omoType =
            challengeKind === "tiktok_whirl"
              ? "TiktokRotateWebTask"
              : challengeKind === "tiktok_3d"
                ? "Tiktok3DSelectObjectWebTask"
                : "TiktokSliderWebTask";
          const omoTask =
            omoType === "TiktokRotateWebTask"
              ? { type: omoType, imageBase64s: [cleanImg] }
              : omoType === "Tiktok3DSelectObjectWebTask"
                ? { type: omoType, imageBase64: cleanImg, widthView: msg.viewportWidth || 340, heightView: msg.viewportHeight || 212 }
                : { type: omoType, imageBase64: cleanImg, widthView: msg.viewportWidth || 340 };
          const cRes = await fetch("https://api.omocaptcha.com/v2/createTask", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ clientKey: stored.omocaptchaApiKey, task: omoTask }),
            signal: AbortSignal.timeout(8000),
          });
          const cBody = await cRes.json().catch(() => null);
          if (cBody?.errorId === 0 && cBody?.taskId) {
            for (let poll = 0; poll < 6; poll += 1) {
              await new Promise((r) => setTimeout(r, 1500));
              const pRes = await fetch("https://api.omocaptcha.com/v2/getTaskResult", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ clientKey: stored.omocaptchaApiKey, taskId: cBody.taskId }),
                signal: AbortSignal.timeout(5000),
              });
              const pBody = await pRes.json().catch(() => null);
              if (pBody?.status === "ready" && pBody?.solution) {
                const sol = pBody.solution;
                const durationMs = Date.now() - t0;
                const out =
                  omoType === "Tiktok3DSelectObjectWebTask"
                    ? {
                        ok: true,
                        solved: true,
                        provider: "omocaptcha_direct",
                        action: "click",
                        points: [
                          ...(sol.pointA ? [{ x: Number(sol.pointA.x), y: Number(sol.pointA.y) }] : []),
                          ...(sol.pointB ? [{ x: Number(sol.pointB.x), y: Number(sol.pointB.y) }] : []),
                        ],
                        durationMs,
                      }
                    : omoType === "TiktokRotateWebTask"
                      ? {
                          ok: true,
                          solved: true,
                          provider: "omocaptcha_direct",
                          action: "rotate",
                          angleDeg: Number(sol.rotate ?? sol.angle ?? 0),
                          offsetPx: Number(sol.end?.x ?? sol.distance ?? 0),
                          durationMs,
                        }
                      : {
                          ok: true,
                          solved: true,
                          provider: "omocaptcha_direct",
                          action: "slide",
                          offsetPx: Number(sol.end?.x ?? sol.distance ?? sol.x ?? 0),
                          durationMs,
                        };
                await recordSolverMetric(stored, {
                  provider: "omocaptcha_direct",
                  kind: challengeKind,
                  action: out.action,
                  solved: true,
                  durationMs,
                  reason: `Direct ${omoType}`,
                });
                sendResponse(out);
                return;
              }
              if (pBody?.errorId && pBody.errorId !== 0) break;
            }
          }
        } catch {
          /* ignore */
        }
      }

      if (stored.capsolverApiKey) {
        try {
          const capRes = await fetch("https://api.capsolver.com/createTask", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              clientKey: stored.capsolverApiKey,
              task: {
                type: "FunCaptchaClassification",
                images: [imageBase64.replace(/^data:image\/[^;]+;base64,/, "")],
                question: msg.question || "Pick the matching tile",
              },
            }),
          });
          const capBody = await capRes.json();
          if (capBody && capBody.errorId === 0 && capBody.solution) {
            const objs = Array.isArray(capBody.solution.objects) ? capBody.solution.objects : [];
            const durationMs = Date.now() - t0;
            await recordSolverMetric(stored, {
              provider: "capsolver_direct",
              kind: challengeKind,
              action: "tile",
              solved: true,
              durationMs,
              reason: "Direct CapSolver fallback",
            });
            sendResponse({
              ok: true,
              solved: true,
              provider: "capsolver_direct",
              action: "tile",
              tileIndex: objs.length > 0 ? Number(objs[0]) : null,
              objects: objs,
              durationMs,
            });
            return;
          }
        } catch {
          /* ignore */
        }
      }

      await recordSolverMetric(stored, {
        provider: solvedRes?.provider || stored.preferredProvider || "auto",
        kind: challengeKind,
        action: "fail",
        solved: false,
        durationMs: Number(solvedRes?.durationMs) || Date.now() - t0,
        reason: String(solvedRes?.reason || "solver_unavailable").slice(0, 120),
      });
      sendResponse(solvedRes || { ok: false, solved: false, reason: "solver_unavailable" });
    })();
    return true;
  }

  if (msg.type === "E0002_SOLVE_CAPTCHA_TOKEN") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        const detected = await resolveActiveStealthProfile(sender).catch(() => null);
        if (isCustomer8xxxProfileCode(detected?.code)) {
          sendResponse({ ...authCheck, solved: false, reason: "auth_required" });
          return;
        }
      }
      const kind = String(msg.kind || "recaptcha").toLowerCase().trim();
      const isV3 = kind.includes("recaptcha_v3") || kind === "v3";
      const isEnterprise = !isV3 && (kind.includes("enterprise") || Boolean(msg.isEnterprise));
      const websiteURL = String(msg.websiteURL || sender?.tab?.url || "").trim();
      const websiteKey = String(msg.websiteKey || msg.captchaId || msg.gt || "").trim();
      const isGeeTest = kind.includes("geetest");
      const isAwsWaf = kind.includes("awswaf") || kind.includes("aws_waf");
      if ((!websiteKey && !isAwsWaf) || !websiteURL) {
        sendResponse({ ok: false, solved: false, reason: "missing_sitekey_or_url" });
        return;
      }
      const stored = await chrome.storage.local.get([
        "yescaptchaApiKey",
        "omocaptchaApiKey",
        "solvedCount",
        "recentSolves",
        "solverKindStats",
      ]);
      const tReq0 = Date.now();
      const remoteRes = await fetchP0002Json("/api/stealth/captcha/solve-token", {
        method: "POST",
        body: JSON.stringify({
          kind,
          isEnterprise,
          action: msg.action || "",
          minScore: msg.minScore || undefined,
          enterprisePayload: msg.enterprisePayload || undefined,
          websiteURL,
          websiteKey,
          funcaptchaApiJSSubdomain: msg.funcaptchaApiJSSubdomain || "",
          captchaId: msg.captchaId || "",
          gt: msg.gt || "",
          challenge: msg.challenge || "",
          geetestApiServerSubdomain: msg.geetestApiServerSubdomain || "",
          awsKey: msg.awsKey || "",
          awsValue: msg.awsValue || "",
          context: msg.context || "",
          iv: msg.iv || "",
        }),
        timeoutMs: 35000,
      });
      if (remoteRes && remoteRes.solved) {
        await recordSolverMetric(stored, {
          provider: remoteRes.provider || "p0002_token",
          kind,
          action: "token",
          solved: true,
          durationMs: Number(remoteRes.durationMs) || Date.now() - tReq0,
          reason: remoteRes.method || kind,
          reasonUrl: websiteURL,
          syncRemote: false,
        });
        sendResponse(remoteRes);
        return;
      }
      // Direct YesCaptcha / OmoCaptcha fallback if Social Hub servers are unreachable
      const directAttempts = [];
      if (stored.yescaptchaApiKey) {
        let task;
        if (kind.includes("turnstile")) {
          task = { type: "TurnstileTaskProxyless", websiteURL, websiteKey };
        } else if (kind.includes("hcaptcha")) {
          task = { type: "HCaptchaTaskProxyless", websiteURL, websiteKey };
        } else if (kind.includes("funcaptcha") || kind.includes("arkose")) {
          task = { type: "FunCaptchaTaskProxyLess", websiteURL, websitePublicKey: websiteKey };
        } else if (isGeeTest) {
          task =
            kind.includes("v4") || msg.captchaId
              ? { type: "GeeTestV4TaskProxyless", websiteURL, captchaId: msg.captchaId || websiteKey }
              : {
                  type: "GeeTestTaskProxyless",
                  websiteURL,
                  gt: msg.gt || websiteKey,
                  challenge: String(msg.challenge || "").trim(),
                  ...(msg.geetestApiServerSubdomain ? { geetestApiServerSubdomain: msg.geetestApiServerSubdomain } : {}),
                };
        } else if (isAwsWaf) {
          task = {
            type: "AwsWafTaskProxyless",
            websiteURL,
            ...(msg.awsKey ? { awsKey: msg.awsKey } : {}),
            ...(msg.awsValue ? { awsValue: msg.awsValue } : {}),
            ...(msg.context ? { context: msg.context } : {}),
            ...(msg.iv ? { iv: msg.iv } : {}),
          };
        } else if (isV3) {
          task = {
            type: "RecaptchaV3TaskProxyless",
            websiteURL,
            websiteKey,
            pageAction: String(msg.action || "submit").trim() || "submit",
            minScore: Number(msg.minScore) || 0.7,
          };
        } else if (isEnterprise) {
          task = {
            type: "RecaptchaV2EnterpriseTaskProxyless",
            websiteURL,
            websiteKey,
            ...(msg.enterprisePayload ? { enterprisePayload: msg.enterprisePayload } : {}),
          };
        } else {
          task = { type: "NoCaptchaTaskProxyless", websiteURL, websiteKey };
        }
        directAttempts.push({ name: "yescaptcha_direct", base: "https://api.yescaptcha.com", key: stored.yescaptchaApiKey, task });
      }
      if (stored.omocaptchaApiKey && (kind.includes("recaptcha") || kind.includes("turnstile")) && !isEnterprise && !isV3) {
        const task = kind.includes("turnstile")
          ? { type: "TurnstileTask", websiteURL, websiteKey }
          : { type: "RecaptchaV2TokenTask", websiteURL, websiteKey };
        directAttempts.push({ name: "omocaptcha_direct", base: "https://api.omocaptcha.com/v2", key: stored.omocaptchaApiKey, task });
      }
      for (const att of directAttempts) {
        const t0 = Date.now();
        try {
          const cRes = await fetch(`${att.base}/createTask`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ clientKey: att.key, task: att.task }),
            signal: AbortSignal.timeout(8000),
          });
          const cBody = await cRes.json().catch(() => null);
          if (cBody?.errorId === 0 && cBody.taskId) {
            for (let poll = 0; poll < 8; poll += 1) {
              await new Promise((r) => setTimeout(r, 2200));
              const pRes = await fetch(`${att.base}/getTaskResult`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ clientKey: att.key, taskId: cBody.taskId }),
                signal: AbortSignal.timeout(6000),
              });
              const pBody = await pRes.json().catch(() => null);
              const sol = pBody?.solution || null;
              const token = String(
                sol?.gRecaptchaResponse ||
                  sol?.token ||
                  sol?.cookie ||
                  sol?.captcha_output ||
                  sol?.pass_token ||
                  sol?.validate ||
                  sol?.seccode ||
                  "",
              ).trim() || (sol?.lot_number || sol?.challenge ? JSON.stringify(sol) : "");
              if (pBody?.status === "ready" && token) {
                const dur = Date.now() - t0;
                await recordSolverMetric(stored, {
                  provider: att.name,
                  kind,
                  action: "token",
                  solved: true,
                  durationMs: dur,
                  reason: `Direct ${att.task.type}`,
                });
                sendResponse({
                  ok: true,
                  solved: true,
                  provider: att.name,
                  method: `${att.name}_${att.task.type}`,
                  token,
                  solution: sol,
                  durationMs: dur,
                });
                return;
              }
            }
          }
          await recordSolverMetric(stored, {
            provider: att.name,
            kind,
            action: "fail",
            solved: false,
            durationMs: Date.now() - t0,
            reason: cBody?.errorCode || "task_failed",
          });
        } catch (err) {
          await recordSolverMetric(stored, {
            provider: att.name,
            kind,
            action: "fail",
            solved: false,
            durationMs: Date.now() - t0,
            reason: String(err?.message || "request_failed"),
          });
        }
      }
      sendResponse(remoteRes || { ok: false, solved: false, reason: "token_solver_unavailable" });
    })();
    return true;
  }

  if (msg.type === "E0002_INVOKE_PAGE_CALLBACK") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse({ ok: false, reason: "auth_required" });
        return;
      }
      const tabId = typeof sender?.tab?.id === "number" ? sender.tab.id : await resolveSenderOrActiveTabId(sender);
      const frameId = typeof sender?.frameId === "number" ? sender.frameId : undefined;
      const token = String(msg.token || "").slice(0, 16384);
      const kind = String(msg.kind || "").slice(0, 48);
      const solution = msg.solution && typeof msg.solution === "object" ? msg.solution : null;
      const safeNames = (Array.isArray(msg.callbackNames) ? msg.callbackNames : [])
        .map((n) => String(n || "").trim())
        .filter((n) => /^[A-Za-z_$][A-Za-z0-9_$.]{0,80}$/.test(n))
        .slice(0, 16);
      if (typeof tabId !== "number" || !chrome.scripting?.executeScript) {
        sendResponse({ ok: false, reason: "scripting_unavailable" });
        return;
      }
      try {
        const execRes = await chrome.scripting.executeScript({
          target: typeof frameId === "number" ? { tabId, frameIds: [frameId] } : { tabId },
          world: "MAIN",
          func: (tok, names, widgetKind, solObj) => {
            const invoked = [];
            for (const name of Array.isArray(names) ? names : []) {
              const parts = String(name || "").split(".").filter(Boolean);
              if (parts.length === 0) continue;
              let ctxObj = window;
              for (let i = 0; i < parts.length - 1; i += 1) {
                ctxObj = ctxObj?.[parts[i]];
                if (!ctxObj) break;
              }
              const fn = ctxObj?.[parts[parts.length - 1]];
              if (typeof fn === "function") {
                try {
                  fn.call(ctxObj, solObj && (widgetKind.includes("geetest") || widgetKind.includes("awswaf")) ? solObj : tok, tok);
                  invoked.push(name);
                } catch {
                  /* ignore page callback error */
                }
              }
            }
            if (widgetKind.includes("recaptcha") && window.___grecaptcha_cfg?.clients) {
              try {
                const clients = Object.values(window.___grecaptcha_cfg.clients);
                const seenFns = new Set();
                const walkClient = (node, depth = 0) => {
                  if (!node || typeof node !== "object" || depth > 4) return;
                  for (const [k, v] of Object.entries(node)) {
                    if (k === "callback" && typeof v === "function" && !seenFns.has(v)) {
                      seenFns.add(v);
                      try {
                        v(tok);
                        invoked.push("grecaptcha.client.callback");
                      } catch {
                        /* ignore */
                      }
                    } else if (v && typeof v === "object" && !Array.isArray(v)) {
                      walkClient(v, depth + 1);
                    }
                  }
                };
                clients.forEach((c) => walkClient(c, 0));
              } catch {
                /* ignore */
              }
            }
            try {
              window.dispatchEvent(
                new CustomEvent("e0002:captcha-token", {
                  detail: { token: tok, kind: widgetKind || "", solution: solObj || null },
                }),
              );
            } catch {
              /* ignore */
            }
            return { invoked };
          },
          args: [token, safeNames, kind, solution],
        });
        const firstResult = Array.isArray(execRes) && execRes[0]?.result ? execRes[0].result : { invoked: [] };
        sendResponse({ ok: true, invoked: firstResult.invoked || [] });
      } catch (err) {
        sendResponse({ ok: false, reason: String(err?.message || err || "execute_failed") });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_INSTALL_RECAPTCHA_EXEC_HOOK") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        const detected = await resolveActiveStealthProfile(sender).catch(() => null);
        if (isCustomer8xxxProfileCode(detected?.code)) {
          sendResponse({ ok: false, reason: "auth_required" });
          return;
        }
      }
      const tabId = typeof sender?.tab?.id === "number" ? sender.tab.id : await resolveSenderOrActiveTabId(sender);
      const frameId = typeof sender?.frameId === "number" ? sender.frameId : undefined;
      if (typeof tabId !== "number" || !chrome.scripting?.executeScript) {
        sendResponse({ ok: false, reason: "scripting_unavailable" });
        return;
      }
      try {
        const resArr = await chrome.scripting.executeScript({
          target: typeof frameId === "number" ? { tabId, frameIds: [frameId] } : { tabId },
          world: "MAIN",
          func: () => {
            if (window.__e0002GrecapExecHooked) return { ok: true, already: true };
            window.__e0002GrecapExecHooked = true;
            const wrapExecFn = (targetObj, isEnt) => {
              if (!targetObj || typeof targetObj.execute !== "function" || targetObj.execute.__e0002Wrapped) return false;
              const origExec = targetObj.execute.bind(targetObj);
              const wrapped = function (siteKey, opts) {
                const cleanKey = String(siteKey || "").trim();
                const action = String(opts?.action || "submit").trim() || "submit";
                if (!cleanKey) return origExec(siteKey, opts);
                return new Promise((resolve, reject) => {
                  const callId = `e0002_gr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
                  const onResp = (ev) => {
                    const d = ev?.data;
                    if (
                      ev?.source !== window ||
                      !d ||
                      d.source !== "e0002-cs" ||
                      d.type !== "E0002_GRECAP_EXECUTE_RESPONSE" ||
                      d.callId !== callId
                    ) {
                      return;
                    }
                    window.removeEventListener("message", onResp);
                    clearTimeout(timer);
                    if (d.solved && d.token) {
                      resolve(String(d.token));
                      return;
                    }
                    Promise.resolve(origExec(siteKey, opts)).then(resolve, reject);
                  };
                  const timer = setTimeout(() => {
                    window.removeEventListener("message", onResp);
                    Promise.resolve(origExec(siteKey, opts)).then(resolve, reject);
                  }, 36000);
                  window.addEventListener("message", onResp);
                  window.postMessage(
                    {
                      source: "e0002-main",
                      type: "E0002_GRECAP_EXECUTE_REQUEST",
                      callId,
                      sitekey: cleanKey,
                      action,
                      isEnterprise: Boolean(isEnt),
                    },
                    "*",
                  );
                });
              };
              wrapped.__e0002Wrapped = true;
              try {
                targetObj.execute = wrapped;
              } catch {
                try {
                  Object.defineProperty(targetObj, "execute", { value: wrapped, configurable: true, writable: true });
                } catch {
                  return false;
                }
              }
              return true;
            };
            const tryAttachAll = () => {
              let count = 0;
              if (window.grecaptcha) {
                if (wrapExecFn(window.grecaptcha, false)) count += 1;
                if (window.grecaptcha.enterprise && wrapExecFn(window.grecaptcha.enterprise, true)) count += 1;
              }
              return count;
            };
            const immediate = tryAttachAll();
            let polls = 0;
            const interval = setInterval(() => {
              polls += 1;
              tryAttachAll();
              if (polls >= 24) clearInterval(interval);
            }, 250);
            return { ok: true, immediate };
          },
        });
        sendResponse({ ok: true, ...(resArr?.[0]?.result || {}) });
      } catch (err) {
        sendResponse({ ok: false, reason: String(err?.message || err || "hook_failed") });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_REPORT_CAPTCHA_DISCOVERY") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        const detected = await resolveActiveStealthProfile(sender).catch(() => null);
        if (isCustomer8xxxProfileCode(detected?.code)) {
          sendResponse({ ok: false, reason: "auth_required" });
          return;
        }
      }
      const discoveries = Array.isArray(msg.discoveries) ? msg.discoveries.slice(0, 20) : [msg];
      const remote = await fetchP0002Json("/api/stealth/captcha/discovery", {
        method: "POST",
        body: JSON.stringify({ discoveries, forcePgSync: Boolean(msg.forcePgSync) }),
        timeoutMs: 6000,
      }).catch(() => null);
      sendResponse(remote || { ok: false, storedLocally: false });
    })();
    return true;
  }

  /* ── Checkout Card Vault & ChatGPT Plan Sync (User-Scoped P0020) ── */
  if (
    msg.type === "E0002_GET_CHECKOUT_CARD" ||
    msg.type === "E0002_ROTATE_CHECKOUT_CARD" ||
    msg.type === "E0002_SELECT_CHECKOUT_CARD" ||
    msg.type === "E0002_EXECUTE_CHECKOUT_AUTOFILL"
  ) {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      const rotate = msg.type === "E0002_ROTATE_CHECKOUT_CARD" || Boolean(msg.rotate);
      const selectAlias = msg.type === "E0002_SELECT_CHECKOUT_CARD" ? String(msg.alias || "").trim() : "";
      const broadcastFill =
        msg.type === "E0002_SELECT_CHECKOUT_CARD"
          ? msg.autofill !== false
          : msg.type !== "E0002_GET_CHECKOUT_CARD";
      const forceRefresh = Boolean(msg.forceRefresh);
      const resolved = await resolveCheckoutCardForTab({
        rotate,
        selectAlias,
        forceRefresh,
        dataAuth: authCheck.dataAuth,
      });
      if (!resolved.ok) {
        sendResponse(resolved);
        return;
      }
      if (broadcastFill) {
        const targetTabId = await resolveSenderOrActiveTabId(sender);
        if (typeof targetTabId === "number") {
          try {
            await chrome.tabs.sendMessage(targetTabId, {
              type: "E0002_FILL_CHECKOUT_FRAME",
              cardPayload: resolved,
            });
          } catch {
            /* frame listener may not be mounted yet */
          }
        }
      }
      sendResponse({
        ok: true,
        alias: resolved.alias,
        last4: resolved.last4,
        bankName: resolved.bankName,
        maskedCard: resolved.maskedCard,
        cardCount: resolved.cardCount,
        activeIndex: resolved.activeIndex,
        cards: resolved.cards || [],
      });
    })();
    return true;
  }

  if (msg.type === "E0002_REPORT_CARD_DECLINE") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      const alias = String(msg.alias || "").trim().toLowerCase();
      const declineCode = String(msg.declineCode || msg.reason || "generic_decline").trim();
      if (alias) {
        const stored = await chrome.storage.local.get(["checkoutDeclinedAliases"]);
        const list = Array.isArray(stored.checkoutDeclinedAliases) ? stored.checkoutDeclinedAliases : [];
        if (!list.includes(alias)) {
          list.push(alias);
          await chrome.storage.local.set({ checkoutDeclinedAliases: list.slice(-50) });
        }
        try {
          await fetch(`${STEALTH_API_BASE}/api/billing-vault/report-card-outcome`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ alias, outcome: "card_declined", declineCode }),
            signal: AbortSignal.timeout(2500),
          });
        } catch {
          /* ignore */
        }
        const last4Match = alias.match(/(\d{4})$/);
        await fetchP0026Json("/api/cards/checkout-outcome", {
          method: "POST",
          body: JSON.stringify({
            platform: "stripe",
            platforms: ["stripe", "chatgpt"],
            cardNumber: String(msg.cardNumber || (last4Match ? last4Match[1] : "")),
            outcome: "fail",
            status: "rejected",
            lastCode: declineCode,
            autoRotateAirwallex: true,
          }),
          timeoutMs: 2500,
        });
      }
      sendResponse({ ok: true, declinedAlias: alias, declineCode });
    })();
    return true;
  }

  if (msg.type === "E0002_SYNC_CHATGPT_PLUS_PLAN") {
    (async () => {
      const res = await syncChatGptPlusPlanToDatabox(msg);
      if (res?.ok && !res?.skippedProtectedPlan) {
        if (msg.cardAlias) {
          try {
            await fetch(`${STEALTH_API_BASE}/api/billing-vault/report-card-outcome`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                alias: String(msg.cardAlias).trim().toLowerCase(),
                outcome: "trial_claimed",
                claimedBy: String(msg.email || "").trim().toLowerCase(),
              }),
              signal: AbortSignal.timeout(2500),
            });
          } catch {
            /* ignore */
          }
        }
        const last4Match = String(msg.cardAlias || "").match(/(\d{4})$/);
        const cardNum = String(msg.cardNumber || (last4Match ? last4Match[1] : ""));
        await fetchP0026Json("/api/cards/checkout-outcome", {
          method: "POST",
          body: JSON.stringify({
            platform: "stripe",
            platforms: ["stripe", "chatgpt"],
            cardNumber: cardNum,
            outcome: "ok",
            status: "live",
            lastCode: "CHATGPT_TRIAL_CLAIMED",
            skipVaultPatch: !cardNum,
            autoRotateAirwallex: Boolean(cardNum),
            telegramMessage: `✅ [E0002 Checkout] Activated ${res.planPackage || "ChatGPT Plus 1y"} (${res.planDays || "365"}d) for ${msg.email} (#${res.browser || "----"}) via card ${msg.cardAlias || "visa-5623"} → P0020 Active`,
          }),
          timeoutMs: 3000,
        });
      }
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_NOTIFY_CHECKOUT_CAPTCHA") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      const last4Match = String(msg.cardAlias || "").match(/(\d{4})$/);
      const res = await fetchP0026Json("/api/cards/checkout-outcome", {
        method: "POST",
        body: JSON.stringify({
          platform: "stripe",
          platforms: ["stripe", "chatgpt"],
          cardNumber: last4Match ? last4Match[1] : "5623",
          outcome: "neutral",
          lastCode: "HCAPTCHA_HUMAN_CLICK_REQUIRED",
          skipVaultPatch: true,
          autoRotateAirwallex: false,
          telegramMessage: `⏸️ [E0002 Checkout] Card ${msg.cardAlias || "visa-5623"} approved on ${msg.url || "veterans-claim"} — waiting for 1 human click on hCaptcha checkbox`,
        }),
        timeoutMs: 3000,
      });
      sendResponse({ ok: Boolean(res?.ok), ...(res || {}) });
    })();
    return true;
  }

  /* ── Airwallex Onboarding & ElixCard Sync (User-Scoped + Profile Auto-Matched) ── */
  if (msg.type === "E0002_AIRWALLEX_GET_SIGNUP_ASSIST") {
    (async () => {
      const res = await resolveAirwallexSignupAssist(msg.email, sender);
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_AIRWALLEX_FETCH_OTP") {
    (async () => {
      const res = await fetchVaultEmailOtpAssist({
        email: msg.email,
        service: "Airwallex",
        url: sender?.tab?.url || "https://www.airwallex.com/",
      });
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_AIRWALLEX_SAVE_API_KEYS") {
    (async () => {
      const res = await saveAirwallexApiKeysAssist(msg);
      sendResponse(res);
    })();
    return true;
  }

  /* ── Universal Vault Assist, Zero-Select Auto-Fill, TOTP & Session Sync ── */
  if (
    msg.type === "E0002_VAULT_GET_ASSIST" ||
    msg.type === "E0002_AI_AUTH_GET_ASSIST" ||
    msg.type === "E0002_CURSOR_GET_ASSIST"
  ) {
    (async () => {
      try {
        const res = await resolveVaultAssistForTab({
          url: msg.url || sender?.tab?.url || "",
          service: msg.service || "",
          explicitEmail: msg.email || "",
          browserHint: msg.browserHint || "",
          probeNonce: msg.probeNonce || "",
          forceRefresh: Boolean(msg.forceRefresh),
          sender,
        });
        sendResponse(res);
      } catch (err) {
        sendResponse({
          ok: false,
          authRequired: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_VAULT_GENERATE_TOTP") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      await syncTotpClock();
      let secret = String(msg.secret || "").trim();
      if (!secret && msg.accountId) {
        try {
          const r = await restGetJson(
            authCheck.dataAuth,
            `twofa_accounts?select=id,secret&deleted_at=is.null&id=eq.${encodeURIComponent(msg.accountId)}&limit=1`,
            { timeoutMs: 4000 },
          );
          const rows = r.ok ? r.data : [];
          secret = String(rows?.[0]?.secret || "").trim();
        } catch {
          secret = "";
        }
      }
      const totpCode = await generateTotpCode(secret);
      if (!totpCode) {
        sendResponse({ ok: false, error: "No valid 2FA TOTP secret stored for this account in P0020." });
        return;
      }
      const remSec = totpSecondsRemaining();
      sendResponse({
        ok: true,
        totpCode,
        code: totpCode,
        totpRemainingSec: remSec,
        remainingSec: remSec,
      });
    })();
    return true;
  }

  if (
    msg.type === "E0002_VAULT_SET_ACTIVE" ||
    msg.type === "E0002_AI_AUTH_SET_ACTIVE" ||
    msg.type === "E0002_CURSOR_SET_ACTIVE_EMAIL"
  ) {
    (async () => {
      const service = String(msg.service || "Cursor").trim() || "Cursor";
      const email = String(msg.email || "").trim().toLowerCase();
      const browser = normalizeProfileCode(msg.browser || "");
      const accountId = String(msg.accountId || "").trim();
      if (email || accountId) {
        const stored = await chrome.storage.local.get(["aiAuthActiveByService"]).catch(() => ({}));
        const nextMap = {
          ...(stored.aiAuthActiveByService && typeof stored.aiAuthActiveByService === "object"
            ? stored.aiAuthActiveByService
            : {}),
          [service]: { email, browser, accountId, manualAt: Date.now() },
        };
        const patch = { aiAuthActiveByService: nextMap };
        if (service === "Cursor") {
          patch.cursorActiveEmail = email;
          patch.cursorActiveBrowser = browser;
        }
        await chrome.storage.local.set(patch);
      }
      clearVaultAssistCache();
      sendResponse({ ok: true, service, email, browser, accountId });
    })();
    return true;
  }

  if (
    msg.type === "E0002_VAULT_FETCH_OTP" ||
    msg.type === "E0002_AI_AUTH_FETCH_OTP" ||
    msg.type === "E0002_CURSOR_FETCH_OTP"
  ) {
    (async () => {
      const res = await fetchVaultEmailOtpAssist({
        email: msg.email,
        mailRecover: msg.mailRecover,
        mailForward: msg.mailForward,
        service: msg.service || "",
        url: msg.url || sender?.tab?.url || "",
      });
      sendResponse(res);
    })();
    return true;
  }

  if (
    msg.type === "E0002_VAULT_SYNC_SESSION" ||
    msg.type === "E0002_AI_AUTH_SYNC_SESSION" ||
    msg.type === "E0002_CURSOR_SYNC_SESSION"
  ) {
    (async () => {
      const res = await syncServiceSessionToDatabox({
        ...msg,
        sender,
      });
      if (res?.ok) clearVaultAssistCache();
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_VAULT_UPSERT_CREDENTIAL") {
    (async () => {
      const res = await upsertVaultCredentialToDatabox({
        ...msg,
        sender,
      });
      if (res?.ok) clearVaultAssistCache();
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_VAULT_GENERATE_STD_PASSWORD") {
    const password = generateStandardVaultPassword(msg.service || "");
    sendResponse({ ok: true, password, service: msg.service || "" });
    return false;
  }

  if (msg.type === "E0002_VAULT_SCAN_TAB_QR") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      try {
        if (typeof BarcodeDetector === "undefined") {
          sendResponse({ ok: false, error: "BarcodeDetector API unavailable in this browser runtime." });
          return;
        }
        let dataUrl = String(msg.imageDataUrl || "").trim();
        if (!dataUrl) {
          const b64 = await captureSenderTabBase64(sender);
          if (b64) dataUrl = `data:image/png;base64,${b64}`;
        }
        if (!dataUrl) {
          sendResponse({ ok: false, error: "Could not capture visible tab image for QR scan." });
          return;
        }
        const imgResp = await fetch(dataUrl);
        const blob = await imgResp.blob();
        const bitmap = await createImageBitmap(blob);
        const detector = new BarcodeDetector({ formats: ["qr_code"] });
        const codes = await detector.detect(bitmap);
        bitmap.close?.();
        for (const item of Array.isArray(codes) ? codes : []) {
          const rawValue = String(item?.rawValue || "").trim();
          const secret = extractTotpSecretFromRaw(rawValue);
          if (secret) {
            const totpCode = await generateTotpCode(secret);
            sendResponse({
              ok: true,
              rawValue,
              secret,
              totpCode,
              totpRemainingSec: totpSecondsRemaining(),
            });
            return;
          }
        }
        sendResponse({ ok: false, error: "No 2FA TOTP QR code found on visible screen." });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || String(err) });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_WEB_SHEET_GET") {
    (async () => {
      try {
        const res = await loadUserWebSheetDirectory(
          {
            sheetId: msg.sheetId || "",
            forceRefresh: Boolean(msg.forceRefresh),
          },
          { requireSession: requireAuthenticatedDataSession },
        );
        sendResponse(res || { ok: false, error: "Empty response from Web Sheet loader." });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_WEB_SHEET_TOGGLE_PIN") {
    (async () => {
      try {
        const res = await toggleUserWebSheetPin(
          { url: msg.url || "" },
          { requireSession: requireAuthenticatedDataSession },
        );
        sendResponse(res || { ok: false, error: "Could not toggle Web Sheet pin." });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_WEB_SHEET_RECORD_OPEN") {
    (async () => {
      try {
        const res = await recordUserWebSheetOpen(
          { urls: Array.isArray(msg.urls) ? msg.urls : [msg.url || ""] },
          { requireSession: requireAuthenticatedDataSession },
        );
        sendResponse(res || { ok: false, error: "Could not record Web Sheet open." });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_VAULT_CHECK_PLAN_AND_HEALTH") {
    (async () => {
      const res = await runUnifiedApiGraphPlanAndFaultCheck({
        ...msg,
        sender,
      });
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_VAULT_RUN_ACTION") {
    (async () => {
      const ALLOWED_ACTIONS = new Set([
        "reauth_session_sso",
        "rotate_password_logout_sessions",
        "link_standalone_password",
        "enroll_2fa_totp",
        "probe_quota",
        "harvest_api_key",
        "submit_appeal",
        "recheck_appeals",
      ]);
      const action = String(msg.action || "").trim();
      if (!ALLOWED_ACTIONS.has(action)) {
        sendResponse({ ok: false, error: `Unsupported P0020 action: ${action}` });
        return;
      }
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      const code = normalizeProfileCode(msg.code || msg.browser || "");
      const payload = {
        action,
        rowId: msg.rowId || null,
        code,
        service: String(msg.service || "").trim(),
        account: String(msg.account || "").trim(),
        ...(msg.password ? { password: String(msg.password) } : {}),
        ...(action === "rotate_password_logout_sessions" ? { retentionHoldDays: 7 } : {}),
      };
      try {
        const res = await fetch(`${STEALTH_API_BASE}/api/stealth/profiles/run-account-automation`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(95_000),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok || !body) {
          sendResponse({
            ok: false,
            action,
            error: String(body?.error || body?.message || `P0003 automation HTTP ${res.status}`),
          });
          return;
        }
        clearVaultAssistCache();
        sendResponse({
          ok: Boolean(body.ok),
          action,
          rowId: body.rowId || payload.rowId,
          code: body.code || code,
          message: String(body.message || body.error || (body.ok ? "Completed." : "Action failed.")),
          blocked: Boolean(body.blocked),
          blockedReason: body.blockedReason || "",
          passwordSet: Boolean(body.passwordSet),
          finalPassword: body.finalPassword || "",
          totpEnrolled: Boolean(body.totpEnrolled),
          totpSecret: body.totpSecret || "",
          serviceApiKey: body.serviceApiKey || "",
          accountStatus: body.accountStatus || "",
          planLabel: body.planPackage || body.planTier || "",
          restored: Boolean(body.restored),
          lastRunRecord: body.lastRunRecord || null,
        });
      } catch (err) {
        sendResponse({
          ok: false,
          action,
          error: `P0003 :6003 unreachable (${err?.message || err}). Ensure Stealth Browser Console is running.`,
        });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_STUDENT_GET_ASSIST") {
    (async () => {
      const res = await resolveStudentAssistCore(msg, {
        requireSession: () => getStoredAuthPlanes({ refresh: true, allowSsoBootstrap: true, sender }).then((p) =>
          p?.sessionReady && p?.dataAuth?.access_token
            ? { ok: true, dataAuth: p.dataAuth }
            : { ok: false, authRequired: true, error: "Sign in to E0002 extension first." },
        ),
        resolveProfile: async () => {
          const tabId = sender?.tab?.id;
          let probeNonce = "";
          if (typeof tabId === "number" && chrome?.tabs?.sendMessage) {
            const randBits = Array.from({ length: 10 }, () => (Math.random() < 0.5 ? "\u200C" : "\u200D")).join("");
            probeNonce = `\u200B${randBits}\u200B`;
            await new Promise((r) => {
              try {
                chrome.tabs.sendMessage(tabId, { type: "E0002_STAMP_TITLE_NONCE", nonce: probeNonce }, { frameId: 0 }, () => {
                  void chrome.runtime.lastError;
                  r();
                });
              } catch {
                r();
              }
            });
            await new Promise((r) => setTimeout(r, 90));
          }
          try {
            return await resolveActiveStealthProfile(sender, {
              force: true,
              probeNonce,
              browserHint: msg.browserHint || "",
            });
          } finally {
            if (typeof tabId === "number" && probeNonce && chrome?.tabs?.sendMessage) {
              try {
                chrome.tabs.sendMessage(tabId, { type: "E0002_CLEAR_TITLE_NONCE", nonce: probeNonce }, { frameId: 0 }, () => {
                  void chrome.runtime.lastError;
                });
              } catch {
                /* ignore */
              }
            }
          }
        },
      });
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_STUDENT_POLL_EMAIL") {
    (async () => {
      const res = await fetchVaultEmailOtpAssist({
        email: msg.email,
        mailRecover: msg.mailRecover || "",
        mailForward: msg.mailForward || "",
        mailPassword: msg.password || "",
        service: "SheerID",
        url: msg.url || "https://services.sheerid.com/",
      });
      const verifyUrl = extractSheeridLinkFromMail(res?.magicLink || res?.verifyUrl || "");
      sendResponse({
        ...res,
        verifyUrl,
        webmailUrl: res?.webmailUrl || msg.webmailUrl || "",
        ok: Boolean(res?.ok && verifyUrl),
      });
    })();
    return true;
  }

  if (msg.type === "E0002_STUDENT_MARK_EDU_USED") {
    (async () => {
      const res = await markEduClaimedCore(msg, {
        requireSession: requireAuthenticatedDataSession,
      });
      sendResponse(res);
    })();
    return true;
  }

  if (msg.type === "E0002_STUDENT_SAVE_ROSTER") {
    (async () => {
      try {
        const parsed = parseStudentRosterText(msg.rawText || "");
        await chrome.storage.local.set({
          e0002StudentRoster: parsed,
          ...(msg.resetUsed ? { e0002UsedRosterEmails: [] } : {}),
        });
        sendResponse({ ok: true, count: parsed.length, students: parsed.slice(0, 5) });
      } catch (err) {
        sendResponse({ ok: false, error: String(err?.message || err) });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_STUDENT_CLEAR_ROSTER") {
    (async () => {
      try {
        await chrome.storage.local.remove(["e0002StudentRoster", "e0002UsedRosterEmails"]);
        sendResponse({ ok: true, count: 0 });
      } catch (err) {
        sendResponse({ ok: false, error: String(err?.message || err) });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_SCAN_ACTIVE_TAB_CONTROLS") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      const tabId = typeof msg.tabId === "number" ? msg.tabId : await resolveSenderOrActiveTabId(sender);
      if (typeof tabId !== "number") {
        sendResponse({ ok: false, error: "No active tab found." });
        return;
      }
      try {
        const res = await chrome.tabs.sendMessage(tabId, {
          type: "E0002_SCAN_PAGE_CONTROLS",
          maxNodes: msg.maxNodes,
        });
        sendResponse(res || { ok: false, error: "Page operator not mounted on this tab." });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    })();
    return true;
  }

  if (msg.type === "E0002_RUN_ACTIVE_TAB_BATCH") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse(authCheck);
        return;
      }
      const tabId = typeof msg.tabId === "number" ? msg.tabId : await resolveSenderOrActiveTabId(sender);
      if (typeof tabId !== "number") {
        sendResponse({ ok: false, error: "No active tab found." });
        return;
      }
      try {
        const res = await chrome.tabs.sendMessage(tabId, {
          type: "E0002_RUN_SAFE_BATCH",
          steps: Array.isArray(msg.steps) ? msg.steps : [],
        });
        sendResponse(res || { ok: false, error: "Page operator not mounted on this tab." });
      } catch (err) {
        sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
      }
    })();
    return true;
  }

  return false;
});

/* ── Checkout Card Vault & User-Scoped ChatGPT Plan Sync (`bg-checkout-vault.js`) ── */
async function resolveSenderOrActiveTabId(sender) {
  if (typeof sender?.tab?.id === "number") return sender.tab.id;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (Array.isArray(tabs) && typeof tabs[0]?.id === "number") {
      return tabs[0].id;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function resolveCheckoutCardForTab({ rotate = false, selectAlias = "", forceRefresh = false, dataAuth = null } = {}) {
  return resolveCheckoutCardCore({
    rotate,
    selectAlias,
    forceRefresh,
    dataAuth,
    fetchP0026Json,
    stealthApiBase: STEALTH_API_BASE,
  });
}

function syncChatGptPlusPlanToDatabox(msg = {}) {
  return syncChatGptPlusPlanCore(msg, { requireSession: requireAuthenticatedDataSession });
}

/* ── Airwallex Signup & Vault Key Sync (User-Scoped + Profile Auto-Matched) */
async function resolveAirwallexSignupAssist(emailInput = "", sender = null) {
  const authCheck = await requireAuthenticatedDataSession();
  const detectedProfile = await resolveActiveStealthProfile(sender);
  if (!authCheck.ok) {
    return { ...authCheck, detectedProfile };
  }
  const { dataAuth } = authCheck;
  const cleanEmail = String(emailInput || "").trim().toLowerCase();
  const profileCode = detectedProfile?.code || "";

  try {
    const res = await restGetJson(
      dataAuth,
      "twofa_accounts?select=id,account,password,browser&deleted_at=is.null&service=eq.Airwallex&order=browser.asc&limit=30",
      { timeoutMs: 4000 },
    );
    if (res.ok) {
      const rows = res.data;
      const list = Array.isArray(rows) ? rows : [];
      const byProfile = profileCode
        ? list.find((r) => normalizeProfileCode(r?.browser) === profileCode)
        : null;
      const byEmail = cleanEmail
        ? list.find((r) => String(r?.account || "").trim().toLowerCase() === cleanEmail)
        : null;
      const match = byProfile || byEmail || list[0];
      if (match) {
        return {
          ok: true,
          email: match.account || cleanEmail,
          firstName: "ElixCard",
          lastName: "Operations",
          businessName: "ElixCard Cloud",
          password: match.password || "",
          browser: normalizeProfileCode(match.browser) || profileCode,
          detectedProfile,
          autoMatched: Boolean(byProfile),
          accounts: list.map((r) => ({
            id: r.id,
            email: String(r.account || "").trim(),
            browser: normalizeProfileCode(r.browser),
          })),
        };
      }
    }
  } catch {
    /* fall through */
  }

  return {
    ok: true,
    email: cleanEmail || "c16@elixcard.com",
    firstName: "ElixCard",
    lastName: "Operations",
    businessName: "ElixCard Cloud",
    password: "",
    browser: profileCode || "6016",
    detectedProfile,
  };
}

async function saveAirwallexApiKeysAssist(msg = {}) {
  const authCheck = await requireAuthenticatedDataSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;

  const payload = {
    envMode: msg.envMode === "production" ? "production" : "sandbox",
    email: String(msg.email || "").trim().toLowerCase(),
    clientId: String(msg.clientId || "").trim(),
    apiKey: String(msg.apiKey || "").trim(),
    autoBootstrap: msg.autoBootstrap !== false,
  };
  if (!payload.clientId || !payload.apiKey) {
    return { ok: false, error: "Client ID and API Key are required." };
  }

  const runtimeCfg = await loadCheckoutRuntimeConfig();
  const stored = await chrome.storage.local.get(["elixcardToken"]);
  const token = String(runtimeCfg?.elixcardToken || stored.elixcardToken || "").trim();

  const targets = [
    { url: "http://127.0.0.1:6027/api/airwallex/vault-save", headers: { "content-type": "application/json" } },
    ...(token
      ? [
          {
            url: "https://gen.elixcard.com/api/airwallex/vault-save",
            headers: { "content-type": "application/json", Authorization: `Bearer ${token}` },
          },
        ]
      : []),
  ];

  for (const t of targets) {
    try {
      const res = await fetch(t.url, {
        method: "POST",
        headers: t.headers,
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.ok) return json;
      }
    } catch {
      /* try next target */
    }
  }

  try {
    const findRes = await restGetJson(
      dataAuth,
      `twofa_accounts?select=id,stealth_snapshot&deleted_at=is.null&service=eq.Airwallex&account=ilike.${encodeURIComponent(payload.email)}&limit=1`,
      { timeoutMs: 4000 },
    );
    const rows = findRes.ok ? findRes.data : [];
    const row = Array.isArray(rows) ? rows[0] : null;
    if (row?.id) {
      const prevSnap = row.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : {};
      const patchRes = await restPatchJson(
        dataAuth,
        `twofa_accounts?id=eq.${encodeURIComponent(row.id)}`,
        {
          service_uid: payload.clientId,
          status: "active",
          stealth_snapshot: {
            ...prevSnap,
            airwallex: {
              ...(prevSnap.airwallex || {}),
              env: payload.envMode,
              client_id: payload.clientId,
              has_api_key: true,
              api_key_tail: payload.apiKey.slice(-6),
              updated_at: new Date().toISOString(),
            },
          },
          updated_at: new Date().toISOString(),
        },
        { timeoutMs: 4500 },
      );
      if (patchRes.ok) {
        return { ok: true, verified: false, savedToDataboxOnly: true };
      }
    }
  } catch {
    /* ignore */
  }

  return { ok: false, error: "Could not reach local ElixCard (:6027) or P0020 Vault." };
}

/* ── Universal Service + P0003 Active Profile Zero-Select Vault Resolver ── */
const VAULT_ROW_SELECT =
  "id,browser,service,account,service_uid,password,secret,backup_code,mail_recover,mail_forward,mail_google,status,quota_status,plan_package,plan_status,ownership,stealth_snapshot,row_scope";

function findServiceSpecByName(serviceName = "") {
  const clean = String(serviceName || "").trim().toLowerCase();
  if (!clean) return null;
  return (
    SERVICE_CATALOG.find(
      (entry) =>
        entry.service.toLowerCase() === clean ||
        (entry.aliases || []).some((a) => String(a).toLowerCase() === clean),
    ) || {
      service: String(serviceName).trim(),
      aliases: [String(serviceName).trim()],
      isKnownCatalog: false,
      otpRegex: /verification|security|code|otp|sign in/i,
    }
  );
}

function mapVaultRowToAssistAccount(row, { mailPwByEmail, gmailMasterOnProfile, serviceSpec }) {
  const rawAccount = String(row?.account || "").trim();
  const accountLower = rawAccount.toLowerCase();
  const snap = row?.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : {};
  let password = String(row?.password || "");
  let rawSecret = String(row?.secret || "");

  // Standing Order §8: ONLY Google ecosystem apps (@gmail.com) inherit Gmail master credentials on the same profile.
  // Independent platforms (Cursor, ChatGPT, Claude, ElevenLabs, Grok, CapCut, etc.) NEVER inherit Gmail password.
  if (
    serviceSpec?.googleEcosystem &&
    gmailMasterOnProfile &&
    (!accountLower || accountLower.endsWith("@gmail.com") || accountLower === gmailMasterOnProfile.accountLower)
  ) {
    if (!password && gmailMasterOnProfile.password) password = gmailMasterOnProfile.password;
    if (!rawSecret && gmailMasterOnProfile.secret) rawSecret = gmailMasterOnProfile.secret;
  }

  const cleanSecret = normalizeTotpSecret(rawSecret);
  const mailRecover = String(row?.mail_recover || "").trim().toLowerCase();
  const mailForward = String(row?.mail_forward || "").trim().toLowerCase();
  const mailGoogle = String(row?.mail_google || snap?.verified_mail_google || "").trim().toLowerCase();
  const effectiveMailbox = mailRecover || mailForward || accountLower;
  const mailPw =
    mailPwByEmail.get(accountLower) ||
    (mailRecover ? mailPwByEmail.get(mailRecover) : "") ||
    (mailForward ? mailPwByEmail.get(mailForward) : "") ||
    (mailGoogle ? mailPwByEmail.get(mailGoogle) : "") ||
    "";

  return {
    id: row.id,
    service: String(row.service || serviceSpec?.service || ""),
    browser: normalizeProfileCode(row.browser),
    account: rawAccount,
    accountLower,
    serviceUid: String(row.service_uid || "").trim(),
    password,
    hasPassword: Boolean(password),
    backupPassword: String(snap.previous_password_backup || ""),
    hasTotp: Boolean(cleanSecret),
    secret: cleanSecret,
    backupCode: String(row.backup_code || "").trim(),
    mailRecover,
    mailForward,
    mailGoogle,
    mailGooglePassword: mailGoogle ? mailPwByEmail.get(mailGoogle) || "" : "",
    webmailUrl: resolveWebmailRecoveryUrl(effectiveMailbox),
    mailPassword: mailPw,
    status: String(row.status || ""),
    quotaStatus: String(row.quota_status || ""),
    planPackage: row.plan_package || null,
    planStatus: row.plan_status || null,
    ownership: String(row.ownership || ""),
    autoTaskLastRuns:
      snap.auto_task_last_runs && typeof snap.auto_task_last_runs === "object" ? snap.auto_task_last_runs : {},
    autoTaskSchedules: (() => {
      const base =
        snap.auto_task_schedules && typeof snap.auto_task_schedules === "object" ? { ...snap.auto_task_schedules } : {};
      const legacySched = typeof snap.scheduled_rotation_at === "string" ? snap.scheduled_rotation_at.trim() : "";
      if (legacySched) {
        if (!base.rotate_password_logout_sessions) base.rotate_password_logout_sessions = legacySched;
        if (!base.link_standalone_password) base.link_standalone_password = legacySched;
        if (!base.enroll_2fa_totp) base.enroll_2fa_totp = legacySched;
      }
      return base;
    })(),
  };
}

async function resolveVaultAssistForTab({
  url = "",
  service = "",
  explicitEmail = "",
  browserHint = "",
  probeNonce = "",
  forceRefresh = false,
  sender = null,
} = {}) {
  const [detectedProfile, fastPlanes] = await Promise.all([
    resolveActiveStealthProfile(sender, {
      browserHint,
      probeNonce,
      force: Boolean(forceRefresh || probeNonce),
    }),
    getStoredAuthPlanes({
      refresh: true,
      allowSsoBootstrap: false,
      sender,
    }),
  ]);
  const profileCode = normalizeProfileCode(detectedProfile?.code || "");
  const planes =
    fastPlanes.sessionReady && fastPlanes.dataAuth?.access_token
      ? fastPlanes
      : await getStoredAuthPlanes({
          refresh: true,
          allowSsoBootstrap: true,
          sender,
          knownProfileCode: profileCode,
        });
  void checkAndHotReloadFromStealthConsole();

  const serviceSpec = (url ? detectServiceFromUrl(url) : null) || findServiceSpecByName(service || "Cursor");
  const canonicalService = serviceSpec?.service || String(service || "Vault");

  if (!planes.sessionReady || !planes.dataAuth?.access_token) {
    return {
      ok: false,
      authRequired: true,
      service: canonicalService,
      isKnownCatalog: Boolean(serviceSpec?.isKnownCatalog),
      detectedProfile,
      profileCode,
      accounts: [],
      activeAccount: null,
      error: "Sign in to E0002 to sync and auto-fill from your P0020 account.",
    };
  }

  const { dataAuth } = planes;
  const authSummary = buildAuthStatusPayload(planes, detectedProfile);
  const cleanHintEmail = String(explicitEmail || "").trim().toLowerCase();
  const swrKey = `${dataAuth.user_id || ""}|${canonicalService}|${profileCode}|${cleanHintEmail}`;

  const hydrateCachedTotp = async (cached) => {
    if (!cached?.payload) return null;
    const payload = { ...cached.payload, detectedProfile, profileCode, cachedAssist: true };
    if (cached.activeSecret && payload.activeAccount?.hasTotp) {
      const totpCode = await generateTotpCode(cached.activeSecret);
      const totpRemainingSec = totpSecondsRemaining();
      payload.activeAccount = { ...payload.activeAccount, totpCode, totpRemainingSec };
      payload.accounts = (payload.accounts || []).map((a) =>
        a.id === payload.activeAccount.id ? { ...a, totpCode, totpRemainingSec } : a,
      );
    }
    return payload;
  };

  if (!forceRefresh && !probeNonce) {
    const cached = vaultAssistSwrCache.get(swrKey);
    if (cached && Date.now() - cached.ts < ASSIST_SWR_TTL_MS) {
      const fresh = await hydrateCachedTotp(cached);
      if (fresh) return fresh;
    }
    const sessionHit = await readSessionAssistCache(swrKey);
    if (sessionHit) {
      vaultAssistSwrCache.set(swrKey, sessionHit);
      const fresh = await hydrateCachedTotp(sessionHit);
      if (fresh) return fresh;
    }
    if (vaultAssistInFlight.has(swrKey)) {
      return vaultAssistInFlight.get(swrKey);
    }
  }

  const computePromise = (async () => {
  try {
    if (hasSyncedTotpClock()) {
      void syncTotpClock();
    } else {
      await Promise.race([
        syncTotpClock(),
        new Promise((resolve) => setTimeout(resolve, 800)),
      ]);
    }

    // Query 1: All rows bound to the currently open P0003 profile (`browser` exact match, padded or unpadded)
    const profileVariants = profileCode
      ? [...new Set([profileCode, String(Number(profileCode)), `#${profileCode}`, `#${Number(profileCode)}`])]
      : [];
    const profileInClause = profileVariants.map((v) => `"${v}"`).join(",");

    const profileRowsPromise = profileCode
      ? restGetJson(
          dataAuth,
          `twofa_accounts?select=${VAULT_ROW_SELECT}&deleted_at=is.null&browser=in.(${encodeURIComponent(profileInClause)})&limit=50`,
          { timeoutMs: 5500 },
        )
      : Promise.resolve({ ok: true, data: [] });

    // Query 2: User's vault rows for this service (for fallback/override if profile has multiple or 0 bound rows)
    const serviceAliases = [...new Set((serviceSpec?.aliases || [canonicalService]).filter(Boolean))];
    const svcInClause = serviceAliases.map((s) => `"${s.replace(/"/g, "")}"`).join(",");
    const serviceRowsPromise =
      serviceSpec?.isKnownCatalog || service
        ? restGetJson(
            dataAuth,
            `twofa_accounts?select=${VAULT_ROW_SELECT}&deleted_at=is.null&service=in.(${encodeURIComponent(svcInClause)})&order=browser.asc&limit=160`,
            { timeoutMs: 5500 },
          )
        : Promise.resolve({ ok: true, data: [] });

    const [profileRes, serviceRes] = await Promise.all([profileRowsPromise, serviceRowsPromise]);
    if (!profileRes.ok && !serviceRes.ok) {
      return {
        ok: false,
        authRequired: false,
        userDisplayLabel: authSummary.userDisplayLabel,
        userLoginId: authSummary.userLoginId,
        userRole: authSummary.userRole,
        service: canonicalService,
        isKnownCatalog: Boolean(serviceSpec?.isKnownCatalog),
        detectedProfile,
        profileCode,
        accounts: [],
        activeAccount: null,
        error: `Could not query P0020 Vault (${profileRes.error || serviceRes.error || "network"}).`,
      };
    }
    const profileRows = profileRes.ok && Array.isArray(profileRes.data) ? profileRes.data : [];
    const serviceRows = serviceRes.ok && Array.isArray(serviceRes.data) ? serviceRes.data : [];

    // Extract mailbox passwords available on this profile (plus targeted mail lookup for matched service emails)
    const mailPwByEmail = new Map();
    let gmailMasterOnProfile = null;
    for (const r of profileRows) {
      const em = String(r?.account || "").trim().toLowerCase();
      const pw = String(r?.password || "").trim();
      const svcLow = String(r?.service || "").trim().toLowerCase();
      if (
        em &&
        pw &&
        (r?.row_scope === "mail" || /^(?:gmail|acc gmail|outlook|hotmail|infi mail|temp mail|yahoo|icloud)$/i.test(svcLow))
      ) {
        if (!mailPwByEmail.has(em) || /infi mail|temp mail/i.test(svcLow)) {
          mailPwByEmail.set(em, pw);
        }
      }
      if ((svcLow === "gmail" || svcLow === "acc gmail") && em) {
        gmailMasterOnProfile = {
          account: r.account,
          accountLower: em,
          password: pw,
          secret: String(r.secret || ""),
        };
      }
    }

    // Match rows on the active P0003 profile against the current website service
    const matchedOnProfile = profileRows.filter((r) => doesRowMatchServiceSpec(r?.service, serviceSpec));

    // Merge candidate rows (profile matches FIRST, then non-8xxx service rows from user's vault)
    const mergedById = new Map();
    for (const r of matchedOnProfile) {
      if (r?.id) mergedById.set(r.id, r);
    }
    for (const r of serviceRows) {
      if (!r?.id || mergedById.has(r.id)) continue;
      const rowCode = normalizeProfileCode(r.browser);
      const brNum = Number(rowCode) || 0;
      // Never expose 8000-8999 customer rows outside their own exact profile
      if (brNum >= 8000 && brNum < 9000 && rowCode !== profileCode) continue;
      mergedById.set(r.id, r);
    }

    const candidateRows = [...mergedById.values()];

    // Fetch linked mail password for top candidate & linked mail_google if not already in profileRows
    const primaryEmailCandidate = String(matchedOnProfile[0]?.account || candidateRows[0]?.account || "")
      .trim()
      .toLowerCase();
    const primaryGoogleMailCandidate = String(
      matchedOnProfile[0]?.mail_google ||
        matchedOnProfile[0]?.stealth_snapshot?.verified_mail_google ||
        candidateRows[0]?.mail_google ||
        candidateRows[0]?.stealth_snapshot?.verified_mail_google ||
        "",
    )
      .trim()
      .toLowerCase();
    const missingMailQueries = [primaryEmailCandidate, primaryGoogleMailCandidate].filter(
      (em, idx, arr) => em && em.includes("@") && !mailPwByEmail.has(em) && arr.indexOf(em) === idx,
    );
    if (missingMailQueries.length > 0) {
      try {
        const mailFilter =
          missingMailQueries.length === 1
            ? `account=ilike.${encodeURIComponent(missingMailQueries[0])}`
            : `account=in.(${encodeURIComponent(missingMailQueries.map((v) => `"${v.replace(/"/g, "")}"`).join(","))})`;
        const mRes = await restGetJson(
          dataAuth,
          `twofa_accounts?select=account,password,service&deleted_at=is.null&row_scope=eq.mail&${mailFilter}&limit=8`,
          { timeoutMs: 3500 },
        );
        const mRows = mRes.ok ? mRes.data : [];
        for (const m of Array.isArray(mRows) ? mRows : []) {
          const em = String(m?.account || "").trim().toLowerCase();
          const pw = String(m?.password || "").trim();
          if (em && pw) mailPwByEmail.set(em, pw);
        }
      } catch {
        /* ignore */
      }
    }

    const mappedAccounts = candidateRows.map((r) =>
      mapVaultRowToAssistAccount(r, { mailPwByEmail, gmailMasterOnProfile, serviceSpec }),
    );

    const preferredServices = Array.isArray(serviceSpec?.preferredServices)
      ? serviceSpec.preferredServices.map((s) => String(s || "").trim().toLowerCase()).filter(Boolean)
      : [canonicalService.toLowerCase()];
    const pickPreferredAccount = (rowsList) => {
      if (!Array.isArray(rowsList) || rowsList.length === 0) return null;
      for (const prefSvc of preferredServices) {
        const hitActive = rowsList.find(
          (a) => a.service.toLowerCase() === prefSvc && a.status === "active" && (a.password || a.hasTotp),
        );
        if (hitActive) return hitActive;
        const hitAny = rowsList.find((a) => a.service.toLowerCase() === prefSvc);
        if (hitAny) return hitAny;
      }
      return (
        rowsList.find((a) => a.status === "active" && (a.password || a.hasTotp)) ||
        rowsList[0]
      );
    };

    const preferredProfileMatch = pickPreferredAccount(
      matchedOnProfile.map((r) => ({ ...r, service: String(r?.service || "") })),
    );
    const effectiveServiceName =
      preferredProfileMatch?.service ||
      matchedOnProfile[0]?.service ||
      (serviceSpec?.isKnownCatalog ? canonicalService : mappedAccounts[0]?.service || canonicalService);

    // Zero-Select Auto-Match Resolution Order:
    // 1. Explicit URL hint (`?e0002_email=...`)
    // 2. Exact P0003 Active Profile match (`account.browser === profileCode`) — ZERO USER SELECTION NEEDED!
    // 3. Stored manual override ONLY if it belongs to this same profile (or when profileCode is undetected)
    // 4. Single account in user's P0020 vault for this service
    const cleanExplicitEmail = String(explicitEmail || "").trim().toLowerCase();
    const storedActiveWrap = await chrome.storage.local
      .get(["aiAuthActiveByService", "cursorActiveEmail"])
      .catch(() => ({}));
    const savedEntry =
      storedActiveWrap?.aiAuthActiveByService?.[effectiveServiceName] ||
      storedActiveWrap?.aiAuthActiveByService?.[canonicalService] ||
      null;

    let activeAccount = null;
    let autoMatchReason = "";

    if (cleanExplicitEmail) {
      activeAccount = mappedAccounts.find((a) => a.accountLower === cleanExplicitEmail) || null;
      if (activeAccount) autoMatchReason = "url_hint";
    }

    if (!activeAccount && profileCode) {
      const profileMatches = mappedAccounts.filter((a) => a.browser === profileCode);
      if (profileMatches.length > 0) {
        // If user manually picked between 2 accounts ON THIS SAME PROFILE, honor it; otherwise prefer primary/active
        if (savedEntry?.accountId) {
          activeAccount = profileMatches.find((a) => a.id === savedEntry.accountId) || null;
        }
        if (!activeAccount && savedEntry?.email && (!savedEntry.browser || savedEntry.browser === profileCode)) {
          activeAccount = profileMatches.find((a) => a.accountLower === savedEntry.email) || null;
        }
        if (!activeAccount) {
          activeAccount = pickPreferredAccount(profileMatches);
        }
        autoMatchReason = "profile_exact";
      }
    }

    if (!activeAccount && savedEntry?.email && (!profileCode || !savedEntry.browser || savedEntry.browser === profileCode)) {
      activeAccount = mappedAccounts.find((a) => a.accountLower === savedEntry.email) || null;
      if (activeAccount) autoMatchReason = "manual_override";
    }

    if (!activeAccount && mappedAccounts.length === 1 && !profileCode) {
      activeAccount = mappedAccounts[0];
      autoMatchReason = "single_vault_account";
    }

    let totpCode = null;
    let totpRemainingSec = null;
    if (activeAccount?.hasTotp && activeAccount.secret) {
      totpCode = await generateTotpCode(activeAccount.secret);
      totpRemainingSec = totpSecondsRemaining();
    }

    const activeAccountOut = activeAccount
      ? {
          ...activeAccount,
          totpCode,
          totpRemainingSec,
        }
      : null;

    // Strip raw base32 secrets from unselected list items sent to content script DOM
    const safeList = mappedAccounts.map(({ secret: _sec, ...rest }) =>
      activeAccountOut && rest.id === activeAccountOut.id
        ? { ...rest, totpCode, totpRemainingSec }
        : rest,
    );

    const payloadOut = {
      ok: true,
      authRequired: false,
      userDisplayLabel: authSummary.userDisplayLabel,
      userLoginId: authSummary.userLoginId,
      userRole: authSummary.userRole,
      service: effectiveServiceName,
      isKnownCatalog: Boolean(serviceSpec?.isKnownCatalog),
      hasProfileBoundService: matchedOnProfile.length > 0,
      detectedProfile,
      profileCode,
      autoMatched: autoMatchReason === "profile_exact" || autoMatchReason === "single_vault_account" || autoMatchReason === "url_hint",
      autoMatchReason,
      activeEmail: activeAccountOut?.account || "",
      activeAccountId: activeAccountOut?.id || "",
      activeAccount: activeAccountOut,
      accounts: safeList,
    };
    if (profileCode && !detectedProfile?.stale && !detectedProfile?.ambiguous) {
      const cacheEntry = {
        ts: Date.now(),
        payload: payloadOut,
        activeSecret: activeAccount?.secret || "",
      };
      vaultAssistSwrCache.set(swrKey, cacheEntry);
      if (vaultAssistSwrCache.size > 40) {
        const oldestKey = vaultAssistSwrCache.keys().next().value;
        if (oldestKey) vaultAssistSwrCache.delete(oldestKey);
      }
      void writeSessionAssistCache(swrKey, cacheEntry);
    }
    return payloadOut;
  } catch (err) {
    return {
      ok: false,
      authRequired: false,
      service: canonicalService,
      detectedProfile,
      profileCode,
      accounts: [],
      activeAccount: null,
      error: err?.message || String(err),
    };
  }
  })();

  if (!forceRefresh && !probeNonce) {
    vaultAssistInFlight.set(swrKey, computePromise);
    computePromise.finally(() => {
      if (vaultAssistInFlight.get(swrKey) === computePromise) {
        vaultAssistInFlight.delete(swrKey);
      }
    });
  }
  return computePromise;
}

/* ── Universal Email OTP & Magic-Link Fetcher (delegated to `./bg-mail-otp.js`) ── */
function fetchVaultEmailOtpAssist(params = {}) {
  return fetchVaultEmailOtpCore(params, {
    requireSession: requireAuthenticatedDataSession,
    findServiceSpecByName,
    loadCheckoutRuntimeConfig,
  });
}

/* ── Vault Capture Bar Upsert & Deep Multi-Service Session/Quota Sync ──── */
async function upsertVaultCredentialToDatabox(msg = {}) {
  const authCheck = await requireAuthenticatedDataSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;
  if (!dataAuth?.user_id) {
    return { ok: false, error: "Authenticated user_id missing from Data Box session." };
  }

  const detectedProfile = await resolveActiveStealthProfile(msg.sender);
  const spec = (msg.url ? detectServiceFromUrl(msg.url) : null) || findServiceSpecByName(msg.service || "");
  const service = String(msg.service || spec?.service || "").trim();
  const account = String(msg.account || msg.email || "").trim();
  const password = String(msg.password ?? "").trim();
  const totpSecret = extractTotpSecretFromRaw(msg.secret || msg.totpSecret || "");
  const explicitAccountId = String(msg.accountId || "").trim();

  if (!service) return { ok: false, error: "Could not determine service name for Vault save." };
  if (!account) return { ok: false, error: "Account / email / username is required to save to P0020." };
  if (!password && !totpSecret) {
    return { ok: false, error: "Enter a password or 2FA secret to save to P0020." };
  }

  const { rowScope, safeBrowser, blocked7xxxMail } = resolveVaultRowScopeAndBrowser({
    service,
    browserCode: msg.browser || detectedProfile?.code || "",
  });

  try {
    const relPath = explicitAccountId
      ? `twofa_accounts?select=id,service,account,password,secret,browser,ownership,stealth_snapshot&deleted_at=is.null&id=eq.${encodeURIComponent(explicitAccountId)}&service=eq.${encodeURIComponent(service)}&limit=1`
      : `twofa_accounts?select=id,service,account,password,secret,browser,ownership,stealth_snapshot&deleted_at=is.null&service=eq.${encodeURIComponent(service)}&account=ilike.${encodeURIComponent(account)}&limit=10`;

    const findRes = await restGetJson(dataAuth, relPath, { timeoutMs: 5000 });
    const rows = findRes.ok ? findRes.data : [];
    const list = Array.isArray(rows) ? rows : [];

    const existing =
      (explicitAccountId && list[0]) ||
      (safeBrowser && list.find((r) => normalizeProfileCode(r?.browser) === safeBrowser)) ||
      list.find((r) => !normalizeProfileCode(r?.browser)) ||
      (!safeBrowser ? list[0] : null) ||
      null;

    const nowIso = new Date().toISOString();

    if (existing?.id) {
      const prevSnap =
        existing.stealth_snapshot && typeof existing.stealth_snapshot === "object"
          ? existing.stealth_snapshot
          : {};
      const prevPw = String(existing.password || "").trim();
      const prevSec = String(existing.secret || "").trim();
      const pwChanged = Boolean(password && password !== prevPw);
      const secChanged = Boolean(totpSecret && totpSecret !== prevSec);

      const nextSnap = {
        ...prevSnap,
        status: "logged_in",
        logged_in: true,
        captured_via: "e0002_vault_capture_bar",
        checked_at: nowIso,
        last_synced_at: nowIso,
        ...(pwChanged && prevPw ? { previous_password_backup: prevPw } : {}),
        ...(pwChanged ? { user_set_password: password, password_verified_at: nowIso } : {}),
        ...(secChanged && prevSec ? { previous_totp_secret_backup: prevSec } : {}),
      };

      const patchBody = {
        ...(pwChanged ? { password } : {}),
        ...(secChanged ? { secret: totpSecret } : {}),
        ...(!normalizeProfileCode(existing.browser) && safeBrowser ? { browser: safeBrowser } : {}),
        status: "active",
        stealth_snapshot: nextSnap,
        stealth_checked_at: nowIso,
        updated_at: nowIso,
      };

      // Mục 12 (`account-ops-sop.md`): Always lock PATCH by BOTH `id` and `service`
      const patchRes = await restPatchJson(
        dataAuth,
        `twofa_accounts?id=eq.${encodeURIComponent(existing.id)}&service=eq.${encodeURIComponent(existing.service || service)}`,
        patchBody,
        { timeoutMs: 5000 },
      );
      if (!patchRes.ok) {
        const errDetail = patchRes.data?.message || patchRes.data?.error || patchRes.error || "";
        return { ok: false, error: `P0020 update failed (${patchRes.status}): ${errDetail}` };
      }

      const finalBrowser = normalizeProfileCode(existing.browser) || safeBrowser;
      const stored = await chrome.storage.local.get(["aiAuthActiveByService"]).catch(() => ({}));
      await chrome.storage.local.set({
        aiAuthActiveByService: {
          ...(stored.aiAuthActiveByService || {}),
          [service]: {
            email: String(existing.account || account).toLowerCase(),
            browser: finalBrowser,
            accountId: existing.id,
            manualAt: Date.now(),
          },
        },
      });

      return {
        ok: true,
        action: "updated",
        id: existing.id,
        service: existing.service || service,
        account: existing.account || account,
        browser: finalBrowser,
        passwordUpdated: pwChanged,
        secretUpdated: secChanged,
        blocked7xxxMail,
      };
    }

    // Insert brand-new `(Service, Account, Profile #XXXX)` row for this signed-in user
    // Note: `row_scope` & `stealth_status` are GENERATED ALWAYS columns in Postgres — never include them in INSERT/PATCH.
    const insertBody = {
      user_id: dataAuth.user_id,
      service,
      account,
      password: password || "",
      ...(totpSecret ? { secret: totpSecret } : {}),
      ...(safeBrowser ? { browser: safeBrowser } : {}),
      status: "active",
      ownership: "own",
      stealth_snapshot: {
        status: "logged_in",
        logged_in: true,
        captured_via: "e0002_vault_capture_bar",
        captured_at: nowIso,
        checked_at: nowIso,
      },
      stealth_checked_at: nowIso,
      updated_at: nowIso,
    };

    const insRes = await restPostJson(dataAuth, "twofa_accounts", insertBody, {
      timeoutMs: 5500,
      headers: { Prefer: "return=representation" },
    });
    if (!insRes.ok) {
      const errDetail = insRes.data?.message || insRes.data?.error || insRes.error || "";
      return { ok: false, error: `P0020 insert failed (${insRes.status}): ${errDetail}` };
    }
    const created = Array.isArray(insRes.data) ? insRes.data[0] : insRes.data;
    const createdId = String(created?.id || "");
    const stored = await chrome.storage.local.get(["aiAuthActiveByService"]).catch(() => ({}));
    await chrome.storage.local.set({
      aiAuthActiveByService: {
        ...(stored.aiAuthActiveByService || {}),
        [service]: {
          email: account.toLowerCase(),
          browser: safeBrowser,
          accountId: createdId,
          manualAt: Date.now(),
        },
      },
    });

    return {
      ok: true,
      action: "inserted",
      id: createdId,
      service,
      account,
      browser: safeBrowser,
      passwordUpdated: Boolean(password),
      secretUpdated: Boolean(totpSecret),
      blocked7xxxMail,
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

async function syncServiceSessionToDatabox(msg = {}) {
  const authCheck = await requireAuthenticatedDataSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;

  const service = String(msg.service || "Cursor").trim() || "Cursor";
  const accountId = String(msg.accountId || "").trim();
  const email = String(
    msg.email || msg.me?.email || msg.user?.email || msg.session?.user?.email || "",
  )
    .trim()
    .toLowerCase();
  if (!accountId && !email) {
    return { ok: false, error: `missing_${service.toLowerCase()}_account_identifier` };
  }
  if (service === "Cursor" && !msg.usage?.membershipType && !msg.genericSessionSync) {
    return { ok: false, error: "missing_cursor_session_or_usage" };
  }

  try {
    const detectedProfile = await resolveActiveStealthProfile(msg.sender);
    const profileCode = normalizeProfileCode(msg.browser || detectedProfile?.code || "");

    const relPath = accountId
      ? `twofa_accounts?select=id,browser,service,account,password,ownership,plan_package,plan_status,plan_expires_at,stealth_snapshot&deleted_at=is.null&id=eq.${encodeURIComponent(accountId)}&limit=1`
      : `twofa_accounts?select=id,browser,service,account,password,ownership,plan_package,plan_status,plan_expires_at,stealth_snapshot&deleted_at=is.null&service=eq.${encodeURIComponent(service)}&account=ilike.${encodeURIComponent(email)}&limit=5`;

    const findRes = await restGetJson(dataAuth, relPath, { timeoutMs: 5000 });
    const rows = findRes.ok ? findRes.data : [];
    const list = Array.isArray(rows) ? rows : [];
    const targetRow =
      (accountId && list[0]) ||
      (profileCode && list.find((r) => normalizeProfileCode(r?.browser) === profileCode)) ||
      list.find((r) => String(r?.account || "").trim().toLowerCase() === email) ||
      null;

    if (!targetRow?.id) {
      return { ok: false, error: `${service.toLowerCase()}_account_not_found_in_your_p0020 (${email || accountId})` };
    }

    const brNum = Number(String(targetRow.browser || "").replace(/\D/g, "")) || 0;
    const isCustomer8xxx = brNum >= 8000 && brNum < 9000;
    const ownLow = String(targetRow.ownership || "").toLowerCase();

    const now = new Date();
    const nowIso = now.toISOString();
    const quotaBuilt = buildServiceQuotaPayload(targetRow.service || service, msg, nowIso);
    const prevSnap =
      targetRow.stealth_snapshot && typeof targetRow.stealth_snapshot === "object"
        ? targetRow.stealth_snapshot
        : {};

    const nextSnap = {
      ...prevSnap,
      status: quotaBuilt.accountDeactivated ? "disabled" : "logged_in",
      logged_in: !quotaBuilt.accountDeactivated,
      result_code: "e0002_operator_synced",
      checked_at: nowIso,
      last_synced_at: nowIso,
      ...(service === "Cursor" && msg.me?.sub ? { cursor_user_id: msg.me.sub } : {}),
      ...(service === "ElevenLabs" && msg.refreshToken ? { firebase_refresh_token: String(msg.refreshToken) } : {}),
      ai_workspace: {
        ...(prevSnap.ai_workspace && typeof prevSnap.ai_workspace === "object" ? prevSnap.ai_workspace : {}),
        ...quotaBuilt.wsExtra,
        harvestedAt: nowIso,
      },
    };

    const verifiedPw = String(msg.verifiedPassword || "").trim();
    const shouldUpdatePw = Boolean(
      !isCustomer8xxx &&
        verifiedPw &&
        verifiedPw !== String(targetRow.password || "").trim() &&
        !["buyer", "sell"].includes(ownLow),
    );
    if (shouldUpdatePw) {
      nextSnap.previous_password_backup =
        String(targetRow.password || "") || prevSnap.previous_password_backup || "";
      nextSnap.user_set_password = verifiedPw;
      nextSnap.password_set_in_browser = true;
      nextSnap.password_verified_method = "e0002_operator_assist";
      nextSnap.password_verified_at = nowIso;
    }

    // Mục 5 (`account-ops-sop.md`): Sync personal `plan_package` / `plan_status` / `plan_expires_at` safely
    const planFields = {};
    if (quotaBuilt.canWritePersonalPlan && !isCustomer8xxx && !["buyer", "partner"].includes(ownLow)) {
      const existingPkg = String(targetRow.plan_package || "").trim();
      const hasCustomProtectedSuffix =
        /(?:\s-\s(?:CzP|Agent|\d{3})|\b1y\b|\b12m\b)/i.test(existingPkg) ||
        (/\b(?:team\s*premium|team\s*standard|claude\s*team|max\s*\d*x?|ultra|enterprise)\b/i.test(existingPkg) &&
          !/\b(?:max|ultra|enterprise)\b/i.test(String(quotaBuilt.planLabel || "")));
      if (quotaBuilt.isPaidPersonalPlan) {
        if (!hasCustomProtectedSuffix || String(targetRow.plan_status || "").toLowerCase() !== "active") {
          planFields.plan_package = quotaBuilt.planLabel;
          planFields.plan_date = formatVaultPlanDateDdMmYy(now);
        }
        planFields.plan_tier = quotaBuilt.tierLabel || "Pro";
        planFields.plan_status = "Active";
        if (quotaBuilt.planExpiresAt) {
          planFields.plan_expires_at = quotaBuilt.planExpiresAt;
        }
      } else if (
        quotaBuilt.planStatus === "Free" &&
        existingPkg &&
        !/^(?:free|normal|none|—|-)$/i.test(existingPkg) &&
        ownLow !== "sell"
      ) {
        planFields.plan_status = "Expired";
      }
    }

    // Note: `stealth_status` & `row_scope` are GENERATED ALWAYS columns in `public.twofa_accounts` —
    // update `stealth_snapshot.status` instead and never write generated columns directly.
    const patchBody = {
      ...(shouldUpdatePw ? { password: verifiedPw } : {}),
      status: quotaBuilt.accountDeactivated ? "disable" : "active",
      ...planFields,
      ...(quotaBuilt.hasQuotaTelemetry
        ? {
            quota_status: quotaBuilt.quotaStatus || "ok",
            quota_snapshot: quotaBuilt.quotaSnapshot,
            quota_checked_at: nowIso,
          }
        : {}),
      stealth_snapshot: nextSnap,
      stealth_checked_at: nowIso,
      updated_at: nowIso,
    };

    // Mục 12 (`account-ops-sop.md`): Lock PATCH by both `id` and `service`
    const patchRes = await restPatchJson(
      dataAuth,
      `twofa_accounts?id=eq.${encodeURIComponent(targetRow.id)}&service=eq.${encodeURIComponent(targetRow.service || service)}`,
      patchBody,
      { timeoutMs: 5000 },
    );
    if (!patchRes.ok) {
      const errDetail = patchRes.data?.message || patchRes.data?.hint || patchRes.data?.error || "";
      return {
        ok: false,
        error: errDetail
          ? `databox_patch_http_${patchRes.status}: ${errDetail}`
          : `databox_patch_http_${patchRes.status}`,
      };
    }
    return {
      ok: true,
      service: targetRow.service || service,
      id: targetRow.id,
      browser: normalizeProfileCode(targetRow.browser) || profileCode,
      email: targetRow.account || email,
      planLabel: quotaBuilt.planLabel || targetRow.plan_package || "Logged In",
      planStatus: quotaBuilt.planStatus || targetRow.plan_status || "Active",
      planExpiresAt: quotaBuilt.planExpiresAt || targetRow.plan_expires_at || null,
      quotaStatus: quotaBuilt.quotaStatus || "ok",
      membershipType: quotaBuilt.planLabel || "Logged In",
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}

/* ── P0020 `Sheet -> Web` delegating to `./bg-web-sheet.js` ── */

/* ── Unified API / MS Graph / P0020 Quota-Probe (:5198) -> `./bg-quota-probe.js` ── */
function runUnifiedApiGraphPlanAndFaultCheck(msg = {}) {
  return runUnifiedPlanCheckCore(msg, {
    requireSession: requireAuthenticatedDataSession,
    resolveActiveStealthProfile,
    findServiceSpecByName,
  });
}
