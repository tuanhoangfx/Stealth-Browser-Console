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
} from "./supabase-config.js";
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
  extractMagicLinkFromMailContent,
  extractTotpSecretFromRaw,
  formatPlanDateDdMmYy as formatVaultPlanDateDdMmYy,
  generateStandardVaultPassword,
  resolveVaultRowScopeAndBrowser,
  resolveWebmailRecoveryUrl,
} from "./vault-plan-capture.js";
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

const STEALTH_API_BASE = "http://127.0.0.1:6003";
const STEALTH_EXT_API_URL = `${STEALTH_API_BASE}/api/extensions`;
const HOT_RELOAD_CHECK_MIN_MS = 5_000;
const STORAGE_RELOAD_NONCE = "e0002-stealth-reload-nonce-v1";
const STORAGE_E0002_AUTH_ORIGIN = "e0002-auth-origin-v1";
const PROFILE_DETECT_TTL_MS = 90_000;
const WHOAMI_SHORT_TTL_MS = 4_000;
const ASSIST_SWR_TTL_MS = 4_500;

let lastHotReloadCheckAt = 0;
let lastVeteransProbeAt = 0;
let veteransRedirectedInSession = false;
const vaultAssistSwrCache = new Map();
const vaultAssistInFlight = new Map();
let e0002SsoLoggedOutExplicitly = false;
let e0002LastSsoBootstrapAt = 0;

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
  vaultAssistSwrCache.clear();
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
    vaultAssistSwrCache.clear();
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
  for (const base of P0002_BASES) {
    try {
      const res = await fetch(`${base}${pathname}`, {
        ...options,
        headers: {
          "content-type": "application/json",
          ...(options.headers || {}),
        },
        signal: AbortSignal.timeout(options.timeoutMs || 12000),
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

async function checkAndHotReloadFromStealthConsole(force = false) {
  const now = Date.now();
  if (!force && now - lastHotReloadCheckAt < HOT_RELOAD_CHECK_MIN_MS) {
    return { ok: true, skipped: true };
  }
  lastHotReloadCheckAt = now;
  try {
    const res = await fetch(STEALTH_EXT_API_URL, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { ok: false, status: res.status };
    const data = await res.json();
    const currentVersion = chrome.runtime.getManifest?.()?.version || "0.0.0";
    const remoteReloadNonce = Number(data?.status?.reloadNonce || 0);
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
    if (nonceTriggered || compareSemver(newestRemote, currentVersion) > 0) {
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
        reason: nonceTriggered ? "reload-signal" : "version-bump",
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
        vaultAssistSwrCache.clear();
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
chrome.tabs?.onUpdated?.addListener?.((_tabId, changeInfo, tab) => {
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

/* ── Message Dispatcher ────────────────────────────────────────────────── */
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg !== "object") return false;

  if (msg.type === "CHECK_HOT_RELOAD") {
    checkAndHotReloadFromStealthConsole(true)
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
        vaultAssistSwrCache.clear();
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
      vaultAssistSwrCache.clear();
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
      void checkAndHotReloadFromStealthConsole();
      const verifyQuery = msg.verify ? "?verify=1" : "";
      const detectedProfile = await resolveActiveStealthProfile(sender, {
        force: Boolean(msg.verify || msg.probeNonce),
        probeNonce: msg.probeNonce || "",
      });
      const [planes, remote, stored] = await Promise.all([
        getStoredAuthPlanes({ refresh: true, sender, knownProfileCode: detectedProfile?.code || "" }),
        fetchP0002Json(`/api/stealth/captcha/config${verifyQuery}`, { timeoutMs: 8000 }),
        chrome.storage.local.get(null),
      ]);
      const authSummary = buildAuthStatusPayload(planes, detectedProfile);
      sendResponse({
        ...authSummary,
        remote,
        stored,
        activeTier: remote?.activeTier || stored.activeTier || "9router_vision",
      });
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
        ...(typeof msg.visionModel === "string" ? { visionModel: msg.visionModel.trim() } : {}),
        verify: true,
      };
      await chrome.storage.local.set({
        preferredProvider: payload.preferredProvider,
        ...(payload.capsolverApiKey !== undefined ? { capsolverApiKey: payload.capsolverApiKey } : {}),
        ...(payload.twocaptchaApiKey !== undefined ? { twocaptchaApiKey: payload.twocaptchaApiKey } : {}),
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
          lastSyncedAt: new Date().toISOString(),
        });
      }
      sendResponse({ ok: true, remote });
    })();
    return true;
  }

  if (msg.type === "E0002_SOLVE_CAPTCHA") {
    (async () => {
      const authCheck = await requireAuthenticatedDataSession();
      if (!authCheck.ok) {
        sendResponse({ ...authCheck, solved: false, reason: "auth_required" });
        return;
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
        "solvedCount",
        "recentSolves",
      ]);
      const pushSolveHistory = async (entry) => {
        const prev = Array.isArray(stored.recentSolves) ? stored.recentSolves : [];
        const next = [entry, ...prev].slice(0, 15);
        stored.recentSolves = next;
        await chrome.storage.local.set({ recentSolves: next });
      };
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
          provider: stored.preferredProvider || "auto",
        }),
        timeoutMs: 14000,
      });

      if (solvedRes && solvedRes.solved) {
        const atIso = new Date().toISOString();
        await chrome.storage.local.set({
          solvedCount: (Number(stored.solvedCount) || 0) + 1,
          lastSolvedAt: atIso,
          lastProvider: solvedRes.provider || "9router_vision",
        });
        await pushSolveHistory({
          at: atIso,
          provider: solvedRes.provider || "9router_vision",
          subType: msg.subType || "funcaptcha",
          action: solvedRes.action || "solve",
          durationMs: Number(solvedRes.durationMs) || Date.now() - t0,
          solved: true,
          reason: String(solvedRes.reason || "").slice(0, 120),
        });
        sendResponse(solvedRes);
        return;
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
            await pushSolveHistory({
              at: new Date().toISOString(),
              provider: "capsolver_direct",
              subType: msg.subType || "funcaptcha",
              action: "tile",
              durationMs,
              solved: true,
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

      await pushSolveHistory({
        at: new Date().toISOString(),
        provider: solvedRes?.provider || stored.preferredProvider || "auto",
        subType: msg.subType || "funcaptcha",
        action: "fail",
        durationMs: Number(solvedRes?.durationMs) || Date.now() - t0,
        solved: false,
        reason: String(solvedRes?.reason || "solver_unavailable").slice(0, 120),
      });
      sendResponse(solvedRes || { ok: false, solved: false, reason: "solver_unavailable" });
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
      vaultAssistSwrCache.clear();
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
      if (res?.ok) vaultAssistSwrCache.clear();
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
      if (res?.ok) vaultAssistSwrCache.clear();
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
  const detectedProfile = await resolveActiveStealthProfile(sender, {
    browserHint,
    probeNonce,
    force: Boolean(forceRefresh || probeNonce),
  });
  const profileCode = normalizeProfileCode(detectedProfile?.code || "");
  const planes = await getStoredAuthPlanes({
    refresh: true,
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
    if (vaultAssistInFlight.has(swrKey)) {
      return vaultAssistInFlight.get(swrKey);
    }
  }

  const computePromise = (async () => {
  try {
    await syncTotpClock();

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
      vaultAssistSwrCache.set(swrKey, {
        ts: Date.now(),
        payload: payloadOut,
        activeSecret: activeAccount?.secret || "",
      });
      if (vaultAssistSwrCache.size > 40) {
        const oldestKey = vaultAssistSwrCache.keys().next().value;
        if (oldestKey) vaultAssistSwrCache.delete(oldestKey);
      }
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

/* ── Universal Email OTP & Magic-Link Fetcher (P0011 Infi Mail + Origin-PG + tduymail) ── */
async function fetchInfixMailOtpWithCreds(
  emailCandidates,
  svcRegex,
  credsList,
  { serviceUrl = "", serviceName = "", dataAuth = null } = {},
) {
  const targets = Array.isArray(emailCandidates) ? emailCandidates : [emailCandidates];
  const infiTargets = targets.filter((e) =>
    /@(?:infi28\.com|elixcard\.com|infi28global\.com|infix1\.io\.vn|infi\.io\.vn|infimail\.com)$/i.test(e),
  );
  const queryMailboxes = infiTargets.length > 0 ? infiTargets : targets;

  // 1. P0011 Infi Mail REST endpoints (`https://mail.infi28.com`, `https://mail.elixcard.com`, `http://127.0.0.1:8787`)
  for (const cred of credsList) {
    if (!cred?.email || !cred?.password) continue;
    for (const mailBase of ["https://mail.infi28.com", "https://mail.elixcard.com", "http://127.0.0.1:8787"]) {
      try {
        const loginRes = await fetch(`${mailBase}/api/auth/login`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: cred.email, password: cred.password }),
          signal: AbortSignal.timeout(4000),
        });
        if (!loginRes.ok) continue;
        const loginJson = await loginRes.json().catch(() => ({}));
        const bearer = loginJson?.token || loginJson?.access_token;
        if (!bearer) continue;

        for (const mb of queryMailboxes) {
          // Fast-path `/api/otp?mailbox=...` (returns both `otp` and `magicLink` from P0011 D1)
          const fastRes = await fetch(`${mailBase}/api/otp?mailbox=${encodeURIComponent(mb)}`, {
            headers: { Authorization: `Bearer ${bearer}` },
            signal: AbortSignal.timeout(3500),
          }).catch(() => null);
          if (fastRes?.ok) {
            const fastJson = await fastRes.json().catch(() => ({}));
            const fastHay = `${fastJson?.from || ""} ${fastJson?.subject || ""}`;
            const fastOtp = fastJson?.otp && fastJson.otp !== "65279" ? String(fastJson.otp) : "";
            const fastLink = String(fastJson?.magicLink || "").trim();
            if ((fastOtp || fastLink) && (!svcRegex || !fastHay.trim() || svcRegex.test(fastHay) || fastLink)) {
              return {
                ok: true,
                otpCode: fastOtp || null,
                magicLink: fastLink || null,
                subject: fastJson?.subject || "",
                mailboxEmail: mb,
                webmailUrl: resolveWebmailRecoveryUrl(mb),
                source: "infi_mail_otp_api",
              };
            }
          }

          // Full message list fallback (`/api/messages` or `/api/emails`) for HTML anchor magic-link extraction
          for (const listPath of [
            `/api/emails?mailbox=${encodeURIComponent(mb)}`,
            `/api/messages?to=${encodeURIComponent(mb)}&limit=10`,
          ]) {
            const msgRes = await fetch(`${mailBase}${listPath}`, {
              headers: { Authorization: `Bearer ${bearer}` },
              signal: AbortSignal.timeout(4000),
            }).catch(() => null);
            if (!msgRes?.ok) continue;
            const msgJson = await msgRes.json().catch(() => ({}));
            const items = Array.isArray(msgJson?.emails)
              ? msgJson.emails
              : Array.isArray(msgJson?.items)
                ? msgJson.items
                : Array.isArray(msgJson)
                  ? msgJson
                  : [];
            for (const item of items) {
              const htmlBody = String(item?.html_body || item?.body_html || item?.html || "");
              const textBody = String(item?.text_body || item?.body_text || item?.snippet || "");
              const hay = `${item?.subject || ""} ${textBody} ${item?.from || item?.from_addr || ""}`;
              const extractedLink =
                String(item?.magic_link || item?.magicLink || "").trim() ||
                extractMagicLinkFromMailContent({
                  html: htmlBody,
                  text: `${item?.subject || ""}\n${textBody}`,
                  serviceUrl,
                  serviceName,
                });
              if (svcRegex && !svcRegex.test(hay) && !extractedLink) continue;
              const rawOtp = String(item?.otp_code || "");
              const otpMatch =
                rawOtp && rawOtp !== "65279" ? [null, rawOtp] : hay.match(/\b(\d{6})\b/);
              const cleanOtp = otpMatch?.[1] && otpMatch[1] !== "65279" ? otpMatch[1] : null;
              if (cleanOtp || extractedLink) {
                return {
                  ok: true,
                  otpCode: cleanOtp,
                  magicLink: extractedLink || null,
                  subject: item?.subject || "",
                  mailboxEmail: mb,
                  webmailUrl: resolveWebmailRecoveryUrl(mb),
                  source: "infi_mail",
                };
              }
            }
          }
        }
      } catch {
        /* try next endpoint */
      }
    }
  }

  // 2. Direct P0020 Data Box / Home Server `public.infix_emails` fallback (zero P0011 admin login needed when RLS allows)
  if (dataAuth?.access_token && dataAuth?.supabase_url && infiTargets.length > 0) {
    for (const mb of infiTargets) {
      try {
        const pgRes = await restGetJson(
          dataAuth,
          `infix_emails?select=id,from_addr,subject,otp_code,magic_link,received_at&mailbox_address=ilike.${encodeURIComponent(mb)}&order=received_at.desc&limit=8`,
          { timeoutMs: 3500 },
        );
        if (!pgRes.ok) continue;
        const rows = pgRes.data;
        for (const r of Array.isArray(rows) ? rows : []) {
          const hay = `${r?.from_addr || ""} ${r?.subject || ""}`;
          const otp = r?.otp_code && r.otp_code !== "65279" ? String(r.otp_code) : null;
          const mLink = String(r?.magic_link || "").trim() || null;
          if (!otp && !mLink) continue;
          if (svcRegex && hay.trim() && !svcRegex.test(hay) && !mLink) continue;
          return {
            ok: true,
            otpCode: otp,
            magicLink: mLink,
            subject: r?.subject || "",
            mailboxEmail: mb,
            webmailUrl: resolveWebmailRecoveryUrl(mb),
            source: "databox_infix_emails",
          };
        }
      } catch {
        /* ignore */
      }
    }
  }
  return null;
}

async function fetchVaultEmailOtpAssist({
  email = "",
  mailRecover = "",
  mailForward = "",
  service = "",
  url = "",
} = {}) {
  const authCheck = await requireAuthenticatedDataSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;

  const primaryEmail = String(email || "").trim().toLowerCase();
  const recoverEmail = String(mailRecover || "").trim().toLowerCase();
  const forwardEmail = String(mailForward || "").trim().toLowerCase();
  const targetEmail = recoverEmail || primaryEmail || forwardEmail;
  if (!targetEmail) return { ok: false, error: "missing_email" };

  const spec = (url ? detectServiceFromUrl(url) : null) || findServiceSpecByName(service);
  const svcRegex = spec?.otpRegex || /code|verify|verification|sign in|magic|confirm|login|otp/i;
  const svcLabel = spec?.service || service || "Service";

  // Gather user's own mailbox credentials & OWA forward targets from P0020 (`row_scope=eq.mail`)
  const candidateEmails = [...new Set([recoverEmail, forwardEmail, primaryEmail].filter(Boolean))];
  let mailPassword = "";
  const infiCreds = [];
  try {
    const inClause = candidateEmails.map((e) => `"${e}"`).join(",");
    const r = await restGetJson(
      dataAuth,
      `twofa_accounts?select=account,password,service,mail_recover,mail_forward&deleted_at=is.null&row_scope=eq.mail&account=in.(${encodeURIComponent(inClause)})&limit=10`,
      { timeoutMs: 4500 },
    );
    const rows = r.ok ? r.data : [];
    for (const row of Array.isArray(rows) ? rows : []) {
      const acc = String(row?.account || "").trim().toLowerCase();
      const pw = String(row?.password || "").trim();
      const fwd = String(row?.mail_forward || "").trim().toLowerCase();
      const rec = String(row?.mail_recover || "").trim().toLowerCase();
      if (fwd && !candidateEmails.includes(fwd)) candidateEmails.unshift(fwd);
      if (rec && !candidateEmails.includes(rec)) candidateEmails.push(rec);
      if (pw && (!mailPassword || acc === targetEmail)) mailPassword = pw;
      if (pw && /infi mail/i.test(String(row?.service || ""))) {
        infiCreds.push({ email: String(row.account).trim(), password: pw });
      }
    }
  } catch {
    /* ignore */
  }

  const runtimeCfg = await loadCheckoutRuntimeConfig().catch(() => null);
  if (runtimeCfg?.infixAdminEmail && runtimeCfg?.infixAdminPassword) {
    infiCreds.push({ email: runtimeCfg.infixAdminEmail, password: runtimeCfg.infixAdminPassword });
  }

  const hasInfiCandidate = candidateEmails.some((e) =>
    /@(?:infi28\.com|elixcard\.com|infi28global\.com|infix1\.io\.vn|infi\.io\.vn|infimail\.com)$/i.test(e),
  );
  const defaultWebmailUrl = resolveWebmailRecoveryUrl(candidateEmails[0] || targetEmail);

  if (hasInfiCandidate || infiCreds.length > 0) {
    if (/airwallex/i.test(svcLabel)) {
      try {
        const awxLocal = await fetch(
          `http://127.0.0.1:6027/api/airwallex/infix-otp?email=${encodeURIComponent(targetEmail)}`,
          { signal: AbortSignal.timeout(3000) },
        );
        if (awxLocal.ok) {
          const awxJson = await awxLocal.json().catch(() => ({}));
          const first = Array.isArray(awxJson?.matches)
            ? awxJson.matches.find((m) => m?.otpCode || m?.magicLink)
            : null;
          if (first?.otpCode || first?.magicLink) {
            return {
              ok: true,
              otpCode: first.otpCode ? String(first.otpCode) : null,
              magicLink: first.magicLink ? String(first.magicLink) : null,
              subject: first.subject || "",
              mailboxEmail: targetEmail,
              webmailUrl: defaultWebmailUrl,
              mailPassword,
              source: "p0026_infix",
            };
          }
        }
      } catch {
        /* ignore */
      }
    }
    const infiHit = await fetchInfixMailOtpWithCreds(candidateEmails, svcRegex, infiCreds, {
      serviceUrl: url,
      serviceName: svcLabel,
      dataAuth,
    });
    if (infiHit?.ok) {
      return { ...infiHit, mailPassword };
    }
  }

  try {
    const lkRes = await fetch(`https://www.tduymail.com/api/lookup?email=${encodeURIComponent(targetEmail)}`, {
      signal: AbortSignal.timeout(8000),
    });
    const lk = await lkRes.json().catch(() => ({}));
    if (!lk?.found) {
      return {
        ok: false,
        mailboxEmail: targetEmail,
        webmailUrl: defaultWebmailUrl,
        mailPassword,
        error: `No recent ${svcLabel} OTP or Magic Link found for ${targetEmail}.`,
      };
    }
    if (lk.kind === "gmail_script" && lk.redirect_url) {
      return {
        ok: false,
        kind: "gmail_script",
        redirectUrl: lk.redirect_url,
        webmailUrl: lk.redirect_url,
        mailboxEmail: targetEmail,
        mailPassword,
      };
    }
    if (!mailPassword) {
      return {
        ok: false,
        mailboxEmail: targetEmail,
        webmailUrl: defaultWebmailUrl,
        error: `Missing mailbox password in your P0020 account for ${targetEmail}.`,
      };
    }
    const loginRes = await fetch("https://www.tduymail.com/api/outlook/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: targetEmail, password: mailPassword }),
      credentials: "include",
      signal: AbortSignal.timeout(8000),
    });
    const loginJson = await loginRes.json().catch(() => ({}));
    if (!loginRes.ok || loginJson?.ok !== true) {
      return {
        ok: false,
        mailboxEmail: targetEmail,
        webmailUrl: defaultWebmailUrl,
        mailPassword,
        error: loginJson?.error || `tduymail login failed (HTTP ${loginRes.status}).`,
      };
    }

    const listRes = await fetch(
      `https://www.tduymail.com/api/outlook/mail?email=${encodeURIComponent(targetEmail)}`,
      { credentials: "include", signal: AbortSignal.timeout(8000) },
    );
    const listJson = listRes.ok ? await listRes.json().catch(() => ({})) : {};
    const msgs = Array.isArray(listJson?.emails) ? listJson.emails : [];
    for (const m of msgs.slice(0, 8)) {
      const hay = `${m?.from || ""} ${m?.subject || ""} ${m?.snippet || ""}`.toLowerCase();
      if (!svcRegex.test(hay)) continue;
      let rawHtml = "";
      let bodyText = `${m?.subject || ""} ${m?.snippet || ""}`;
      if (m?.id) {
        const detRes = await fetch(
          `https://www.tduymail.com/api/outlook/mail?email=${encodeURIComponent(targetEmail)}&id=${encodeURIComponent(m.id)}`,
          { credentials: "include", signal: AbortSignal.timeout(8000) },
        ).catch(() => null);
        if (detRes?.ok) {
          const det = await detRes.json().catch(() => null);
          rawHtml = String(det?.message?.bodyHtml || det?.bodyHtml || "");
          const strippedHtml = rawHtml.replace(/<[^>]+>/g, " ");
          bodyText = `${bodyText} ${det?.message?.bodyText || det?.text || ""} ${strippedHtml}`;
        }
      }
      const magicLink = extractMagicLinkFromMailContent({
        html: rawHtml,
        text: bodyText,
        serviceUrl: url,
        serviceName: svcLabel,
      });
      const match =
        bodyText.match(/(?:code|otp|verification|sign-in)[^\d]{0,40}(\d{6})\b/i) || bodyText.match(/\b(\d{6})\b/);
      if (match?.[1] || magicLink) {
        return {
          ok: true,
          otpCode: match?.[1] || null,
          magicLink: magicLink || null,
          subject: m?.subject || "",
          mailboxEmail: targetEmail,
          webmailUrl: defaultWebmailUrl,
          mailPassword,
          source: "tduymail",
        };
      }
    }
    return {
      ok: false,
      mailboxEmail: targetEmail,
      webmailUrl: defaultWebmailUrl,
      mailPassword,
      error: `No ${svcLabel} OTP or Magic Link email found yet for ${targetEmail}.`,
    };
  } catch (err) {
    return {
      ok: false,
      mailboxEmail: targetEmail,
      webmailUrl: defaultWebmailUrl,
      mailPassword,
      error: err?.message || String(err),
    };
  }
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
