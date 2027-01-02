import { showToast } from "./toast.js";
import { COOKIE_BRAND_ICON_REGISTRY } from "./cookie-brand-icons.generated.js";
import {
  describeSiteClearTarget,
  evaluateOpenTabsSyncBlockForDomain,
  extractRegistrableDomain,
  isGoogleDomain,
  isGoogleOsidAppDomain,
  siteUrlForDomain,
} from "./domain-routes.js";
import {
  clearMultipleSitesCookies,
  clearSiteCookiesComplete,
  exportSiteCookiesForDirectory,
  getCurrentSiteCookieInfo,
  importSiteCookiesFromJsonForDirectory,
  listAllCookieSitesForDirectory,
} from "./site-cookie-cleaner.js";
import { bindingRoleInfo as resolveBindingRoleInfo } from "./route-access.js";
import {
  bindingRouteKey,
  fetchLiveTelemetryAccessible,
  pollRouteLiveTelemetryChange,
  requestRoutesReprobe,
} from "./vault-api.js";
import {
  bindHubWorkspaceUserModal,
  closeHubWorkspaceUserModal,
  mountHubExtensionApplyProgressModal,
  mountHubExtensionAuthGateModal,
  mountHubExtensionChrome,
  mountHubExtensionCookieImportModal,
  mountHubExtensionDirectoryTable,
  mountHubExtensionFilterBar,
  mountHubExtensionNewRouteModal,
  mountHubExtensionSettingsModal,
  mountHubExtensionTablePager,
  mountHubWorkspaceUserModal,
  openHubWorkspaceUserModal,
  populateHubWorkspaceUserModal,
  renderHubUserModalLog,
} from "./hub-workspace-user-modal.js";
import {
  COOKIE_BRIDGE_ROUTE_TABLE_COLUMN_HINTS,
  COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI,
  COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS,
} from "./hub-directory-column-hints.js";
import { HUB_ROUTE_STATUS_ICON_SVGS } from "./hub-route-status-icons.js";
import {
  hubDisplayEmail,
  hubWorkspaceIdentityLabel,
  isHubTechnicalAuthEmail,
  looksLikeEmail,
} from "./vendor/hub-identity/hub-login.js";
import {
  formatAuthGateError,
  formatSyncError,
  isAuthTransportError,
  isJwtExpired,
  parseApiErrorBody,
  probeExtensionHubEndpoints,
  probeExtensionMaintenanceBanner,
  refreshAuthIfNeeded,
  requestHubPasswordReset,
  shouldProbeExtensionHubAuth,
  signInWorkspaceDual,
  updateExtensionUserPassword,
  userHeaders,
  userProfileFieldsFromAuthUser,
} from "./auth-session.js";
import {
  fetchWorkspaceUserActivityLog,
  mergeUserActivityLogs,
  normalizeUserActivityLog,
  persistWorkspaceUserActivityLog,
  resolveHubUserModalProfile,
  updateWorkspaceOwnProfile,
} from "./hub-workspace-profile-role.js";
import { bindCookieSharePanel, cookieShareQueryForWeb } from "./cookie-share-panel.js";
import {
  applyMultipleVaultsDirectFromPopup,
  applyVaultDirectFromPopup,
  hydrateCloudVaultStatusDirect,
  readDirectPopupAuth,
  syncBindingDirectFromPopup,
  syncMultipleBindingsDirectFromPopup,
} from "./popup-direct-ops.js";
import {
  prepareActiveSessionRouteDraft,
  saveActiveSessionRouteDraft,
} from "./active-session-route.js";
import {
  applyHubUserZoomPct,
  HUB_USER_ZOOM_STEPS,
  hubUserZoomStepIndex,
  initHubUserZoom,
  readHubUserZoomPct,
} from "./hub-user-zoom-lite.js";

import {
  resolveExtensionRouteStatusDisplay,
} from "./hub-route-status-chip.js";
import {
  hydrateHubDomIcons,
  renderHubIconHtml,
} from "./hub-vanilla/hub-icon-hydration-vanilla.mjs";

initHubUserZoom();
bindHubUiZoomControl();

function bindHubUiZoomControl() {
  // Zoom state & controls are reactively managed by HubExtensionSettingsModal (`hub-ui-extension-runtime.mjs`)
  applyHubUserZoomPct(readHubUserZoomPct());
}

const sidebarRootEl = document.getElementById("hub-extension-sidebar-root");
const headerRootEl = document.getElementById("hub-extension-header-root");
const extensionLoginModal = document.getElementById("extension-login-modal");
const appShellEl = document.querySelector(".shell");

let chromeController = null;
let authGateController = null;
let loginModalResolver = null;
let sessionReadyCache = false;
let loginMode = "signin";
let loginBusyState = false;
let loginBusyLabel = "Signing in…";
let loginErrorText = "";
let loginDiagText = "";
let loginStatusBannerText = "";
let initialAuthPromptDone = false;
let currentChromeVersion = "";

let swDirectModeActive = false;
let swDirectReloading = false;

function setDirectModeActive(active) {
  const next = Boolean(active);
  if (swDirectModeActive === next && !swDirectReloading) {
    return;
  }
  swDirectModeActive = next;
  if (!next) swDirectReloading = false;
  syncExtensionChromeUi();
}

function reloadExtensionWorker() {
  if (!swDirectModeActive || swDirectReloading) return;
  swDirectReloading = true;
  syncExtensionChromeUi();
  showToast("Reloading Cookie Bridge worker...", "info", 3000);
  pushTabActivity("Reloading extension worker");
  window.setTimeout(() => {
    try {
      if (typeof chrome?.runtime?.reload === "function") {
        chrome.runtime.reload();
        return;
      }
      window.location.reload();
    } catch (err) {
      swDirectReloading = false;
      syncExtensionChromeUi();
      showToast(String(err), "error", 4000);
    }
  }, 80);
}

const routeFilterBarRootEl = document.getElementById("route-filter-bar-root");
const cookieFilterBarRootEl = document.getElementById("cookie-filter-bar-root");
let bulkRouteOpInFlight = false;
let createSessionRouteInFlight = false;
let lastRouteShownCount = 0;
let lastRouteTotalCount = 0;
let lastCookieShownCount = 0;
let lastCookieTotalCount = 0;
let routeFilterBarController = null;
let cookieFilterBarController = null;
let routeTableController = null;
let cookieTableController = null;
let routePagerController = null;
let cookiePagerController = null;
let settingsModalController = null;
let applyProgressController = null;
let cookieImportController = null;
let routeNewModalController = null;
const routeTablePagerEl = document.getElementById("route-table-pager");
const routeTableWrapEl = document.getElementById("route-table-wrap");
const applyProgressModal = document.getElementById("apply-progress-modal");
const tabPanelRoutesEl = document.getElementById("tab-panel-routes");
const tabPanelCookieEl = document.getElementById("tab-panel-cookie");
const cookieJarTableWrapEl = document.getElementById("cookie-table-wrap");
const cookieJarPagerEl = document.getElementById("cookie-jar-pager");
const cookieImportPanelEl = document.getElementById("cookie-import-panel");
const routeNewModalEl = document.getElementById("route-new-modal");
let pendingNewRouteDraft = null;
let pendingNewRouteAuth = null;
const settingsModalEl = document.getElementById("settings-modal");
const APPLY_LOCK_MIN_MS = 5000;
/** Max route rows in popup — sorted by latest sync (no table scroll). */
const MAX_VISIBLE_ROUTES = 8;
const MAX_VISIBLE_COOKIE_ROWS = 8;

let routePageIndex = 0;
let cookieJarPageIndex = 0;
let activeNavTab = "routes";
let activeTabDetectedDomain = "";
let clearSiteInFlight = false;
let cookieSiteItems = [];
let visibleCookieSiteDomains = [];
let selectedCookieSites = new Set();
let lastSelectedCookieSiteIndex = -1;
const cookieFilters = {
  query: "",
  platform: "all",
  tab: "all",
  sso: "all",
  cookies: "all",
};

let lastBindings = [];
let selectedNoteId = null;
let selectedNoteIds = new Set();
let visibleRouteNoteIds = [];
let lastSelectedRouteIndex = -1;
let isRouteDragging = false;
let lastBindingStatus = {};
let lastVaultOnServer = {};
let lastNoteSyncedAtByNoteId = {};
let lastRouteUserActivityByKey = {};
let lastBannerKey = "";
let lastRoutePullState = null;
let directDataPendingPromise = null;
let currentBrowserId = "";
let currentUserId = "";
let currentDataUserId = "";
let currentHubUserId = "";
let currentUserEmail = "";
let currentUserDisplayLabel = "";
let currentUserLoginId = "";
let currentUserFullName = "";
let currentUserPhone = "";
let currentUserZalo = "";
let currentUserTelegram = "";
let currentUserMeta = "";
let currentUserNotes = "";
let currentUserAvatarUrl = "";
let currentUserRole = "";
let currentUserProvider = "";
let currentUserCreatedAt = "";
let currentUserLastSignInAt = "";
let lastToolRelay = null;
let applyLockStartedAt = 0;
let applyStageTimers = [];
const ACTIVITY_RELATIVE_TICK_MS = 60_000;
let activityRelativeTickId = null;
const routeFilters = {
  query: "",
  platform: "all",
  role: "all",
  vault: "all",
  source: "all",
};

const ICONS = {
  ...HUB_ROUTE_STATUS_ICON_SVGS,
  access: '<svg viewBox="0 0 24 24"><path d="M9 12l2 2 4-4"/><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg>',
  chevron: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>',
  chevronRight: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  external: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7"/><path d="M21 3 10 14"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
  layers: '<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 18 9 5 9-5"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M12 13.5 20 5.5"/><path d="M17 5.5h3v3"/><path d="m16 8 2 2"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path d="m2 8 4 2 3-5 3 5 3-5 3 5 4-2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  stickyNote: '<svg viewBox="0 0 24 24"><path d="M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9Z"/><path d="M15 3v6h6"/></svg>',
  logout:
    '<svg viewBox="0 0 24 24"><path d="M10 17l-1 0a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4h1"/><path d="M15 7l5 5-5 5"/><path d="M20 12H10"/></svg>',
  route: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13.5 13.5 0 0 1 0 18"/><path d="M12 3a13.5 13.5 0 0 0 0 18"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6l-7-3Z"/></svg>',
  status: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
  sync: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-15.5-6.2L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.5 6.2L21 16"/><path d="M21 21v-5h-5"/></svg>',
  radio:
    '<svg viewBox="0 0 24 24"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  userPlus:
    '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M2 21a8 8 0 0 1 13-6"/><path d="M19 8v6"/><path d="M16 11h6"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  userRound:
    '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>',
  vault: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M12 9v6"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>',
  fileText:
    '<svg viewBox="0 0 24 24"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
  settings:
    '<svg viewBox="0 0 24 24"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.4 2.1L8.1 9.6a16 16 0 0 0 6.3 6.3l1.2-1.2a2 2 0 0 1 2.1-.4c.8.3 1.7.5 2.6.6A2 2 0 0 1 22 16.9Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
  fingerprint: '<svg viewBox="0 0 24 24"><path d="M12 10a4 4 0 0 1 4 4"/><path d="M12 6a8 8 0 0 1 8 8"/><path d="M12 14v4"/><path d="M8 10.2A4 4 0 0 0 8 18"/><path d="M4.6 9A8 8 0 0 0 6 20"/></svg>',
  gauge: '<svg viewBox="0 0 24 24"><path d="M12 14 16 8"/><path d="M4 14a8 8 0 1 1 16 0"/></svg>',
  message: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-8 8H5l-2 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z"/></svg>',
  trash:
    '<svg viewBox="0 0 24 24"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>',
  cookie:
    '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M11 17v.01"/><path d="M7 14v.01"/></svg>',
};

const THESVG_CDN = "https://cdn.jsdelivr.net/gh/glincker/thesvg@main/public/icons";

function platformValueForItem(item) {
  if (item.source?.slug) return item.source.slug;
  return (
    item.label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "other"
  );
}

function brandSrcForRegistryItem(item) {
  if (item.source.type === "thesvg") {
    return `${THESVG_CDN}/${item.source.slug}/default.svg`;
  }
  return item.source.extensionSrc || "";
}

function platformOptionForKey(platformKey) {
  const item = COOKIE_BRAND_ICON_REGISTRY.find((entry) => platformValueForItem(entry) === platformKey);
  if (item) {
    return {
      value: platformKey,
      label: item.label,
      brandSrc: brandSrcForRegistryItem(item),
    };
  }
  if (platformKey === "other") return { value: "other", label: "Other", icon: "route" };
  return { value: platformKey, label: platformKey, icon: "route" };
}

function enabledRouteBindings(bindings) {
  return (bindings || []).filter((b) => b.domain?.trim() && (b.syncId?.trim() || b.noteId?.trim()));
}

/** Platforms present on current routes only (not full registry). */
function buildPlatformFilterOptionsFromBindings(bindings) {
  const keys = new Set();
  for (const binding of enabledRouteBindings(bindings)) {
    keys.add(platformKeyForDomain(binding.domain));
  }
  return Array.from(keys)
    .map((key) => platformOptionForKey(key))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
}

/** P0020 cookie-stickers + packages/hub-ui hub-directory-stickers — do not fork. */
const FILTER_TRIGGER_EMOJI = {
  platform: "🔗\uFE0F",
  role: "🛡️",
  vault: "🗄️",
  source: "🔒",
};

const FILTER_OPTION_CATALOG = {
  role: [
    { value: "owner", label: "Owner", emoji: "🛡️" },
    { value: "source", label: "Source", emoji: "👤" },
    { value: "readonly", label: "Read-only", emoji: "🔒" },
  ],
  vault: [
    { value: "has-vault", label: "Has vault", emoji: "🗄️" },
    { value: "no-vault", label: "No vault", emoji: "⭕" },
  ],
  source: [
    { value: "locked", label: "Locked", emoji: "🔒" },
    { value: "owner", label: "Owner", emoji: "🛡️" },
    { value: "unset", label: "Unset", emoji: "⭕" },
  ],
};

function catalogOptionsForValues(catalog, values) {
  const wanted = new Set(values);
  return catalog.filter((option) => wanted.has(option.value));
}

function buildRoleFilterOptionsFromBindings(bindings) {
  const keys = new Set();
  for (const binding of enabledRouteBindings(bindings)) {
    keys.add(bindingRoleInfo(binding).roleFilter);
  }
  return catalogOptionsForValues(FILTER_OPTION_CATALOG.role, keys);
}

function buildVaultFilterOptionsFromBindings(bindings, vaultOnServer) {
  const keys = new Set();
  for (const binding of enabledRouteBindings(bindings)) {
    const key = bindingKey(binding);
    const vaultProbe = vaultOnServer?.[key] ?? vaultOnServer?.[binding.syncId] ?? {};
    keys.add(vaultProbe?.hasVault ? "has-vault" : "no-vault");
  }
  return catalogOptionsForValues(FILTER_OPTION_CATALOG.vault, keys);
}

function buildSourceFilterOptionsFromBindings(bindings) {
  const keys = new Set();
  for (const binding of enabledRouteBindings(bindings)) {
    keys.add(bindingRoleInfo(binding).sourceFilter);
  }
  return catalogOptionsForValues(FILTER_OPTION_CATALOG.source, keys);
}

function updateFilterOptions(filterKey, nextOptions) {
  const def = FILTER_DEFS[filterKey];
  if (!def) return;
  def.options = nextOptions;
  if (routeFilters[filterKey] !== "all") {
    const valid = new Set(nextOptions.map((option) => option.value));
    if (!valid.has(routeFilters[filterKey])) routeFilters[filterKey] = "all";
  }
}

function syncDynamicFilterOptions(bindings, vaultOnServer) {
  updateFilterOptions("platform", buildPlatformFilterOptionsFromBindings(bindings));
  updateFilterOptions("role", buildRoleFilterOptionsFromBindings(bindings));
  updateFilterOptions("vault", buildVaultFilterOptionsFromBindings(bindings, vaultOnServer ?? {}));
  updateFilterOptions("source", buildSourceFilterOptionsFromBindings(bindings));
}

function platformKeyForDomain(domain) {
  const host = String(domain || "")
    .replace(/^\./, "")
    .toLowerCase();
  for (const item of COOKIE_BRAND_ICON_REGISTRY) {
    if (new RegExp(item.match, "i").test(host)) return platformValueForItem(item);
  }
  return "other";
}

function filterOptionGlyph(option, def) {
  if (option?.brandSrc) {
    return `<img class="filter-brand-icon" src="${escapeHtml(option.brandSrc)}" alt="" />`;
  }
  const emoji = option?.emoji || def.triggerEmoji;
  if (emoji) {
    return `<span class="hub-filter-option-emoji" aria-hidden="true">${emoji}</span>`;
  }
  return icon(option?.icon || def.icon);
}

const FILTER_DEFS = {
  platform: {
    label: "Platform",
    triggerEmoji: FILTER_TRIGGER_EMOJI.platform,
    searchPlaceholder: "Search platform...",
    options: [],
  },
  role: {
    label: "Role",
    triggerEmoji: FILTER_TRIGGER_EMOJI.role,
    searchPlaceholder: "Search role...",
    options: [],
  },
  vault: {
    label: "Vault",
    triggerEmoji: FILTER_TRIGGER_EMOJI.vault,
    searchPlaceholder: "Search vault...",
    options: [],
  },
  source: {
    label: "Access",
    triggerEmoji: FILTER_TRIGGER_EMOJI.source,
    searchPlaceholder: "Search access...",
    options: [],
  },
};

function icon(name, className = "ui-icon", opts = {}) {
  return renderHubIconHtml(name, { className, svgIcons: ICONS, ...opts });
}

function siteIcon(domain) {
  const host = String(domain || "").replace(/^\./, "").toLowerCase();
  const hit = COOKIE_BRAND_ICON_REGISTRY.find((item) => new RegExp(item.match, "i").test(host));
  if (!hit) return null;
  const src =
    hit.source.type === "thesvg"
      ? `${THESVG_CDN}/${hit.source.slug}/default.svg`
      : hit.source.extensionSrc;
  return { label: hit.label, src };
}

function renderVersionMeta(version) {
  currentChromeVersion = version || chrome.runtime?.getManifest?.()?.version || window.E0001_BUILD?.version || "";
  syncExtensionChromeUi();
}

function hydrateStaticIcons() {
  hydrateHubDomIcons(document, { svgIcons: ICONS });
}

function renderHubResultCount(_badgeEl, _textEl, shown, total, unitLabel) {
  if (unitLabel === "routes") {
    lastRouteShownCount = shown;
    lastRouteTotalCount = total;
  } else if (unitLabel === "sites") {
    lastCookieShownCount = shown;
    lastCookieTotalCount = total;
  }
}

function activeRouteFilterCount() {
  let n = routeFilters.query.trim() ? 1 : 0;
  if (routeFilters.platform !== "all") n += 1;
  if (routeFilters.role !== "all") n += 1;
  if (routeFilters.vault !== "all") n += 1;
  if (routeFilters.source !== "all") n += 1;
  return n;
}

function selectedRouteBindings() {
  if (!selectedNoteIds.size) return [];
  return enabledRouteBindings(lastBindings).filter((b) => b.noteId && selectedNoteIds.has(b.noteId));
}

function buildRouteFilterBarProps() {
  const activeCount = activeRouteFilterCount();
  const selBindings = selectedRouteBindings();
  const selCount = selBindings.length;
  const syncableCount = selBindings.filter((b) => bindingSyncBlockInfo(b).canSync).length;
  const loggedOutBlocked = selBindings.find((b) => bindingSyncBlockInfo(b).tabLoggedOut);
  return {
    search: {
      id: "route-search",
      clearId: "route-search-clear",
      kbdId: "route-search-kbd",
      placeholder: "Search routes by title, domain, user...",
      value: routeFilters.query,
      onChange: (next) => {
        routeFilters.query = next || "";
        resetRoutePage();
        renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
      },
    },
    selectionBadge: {
      id: "route-selection-badge",
      selectedCount: selCount,
    },
    resultCount: {
      id: "route-count",
      textId: "route-count-text",
      iconName: "route",
      shown: lastRouteShownCount,
      total: lastRouteTotalCount,
      unitLabel: "routes",
    },
    filters: [
      { key: "platform", attrName: "data-filter", ...FILTER_DEFS.platform },
      { key: "role", attrName: "data-filter", ...FILTER_DEFS.role },
      { key: "vault", attrName: "data-filter", hidden: true, ...FILTER_DEFS.vault },
      { key: "source", attrName: "data-filter", hidden: true, ...FILTER_DEFS.source },
    ],
    filterValues: { ...routeFilters },
    onFilterChange: (key, value) => {
      routeFilters[key] = value || "all";
      resetRoutePage();
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    },
    resetButton: {
      id: "route-filter-reset-btn",
      countId: "route-filter-reset-count",
      activeCount,
      onReset: () => resetAllRouteFilters(),
    },
    bulkToolbarAriaLabel: "Bulk route actions",
    bulkActions: [
      {
        id: "route-new-session-btn",
        labelId: "route-new-session-label",
        className: "cookie-bulk-btn cookie-bulk-btn--new",
        iconName: "plus",
        label: createSessionRouteInFlight ? "Preparing..." : "New",
        disabled: bulkRouteOpInFlight || createSessionRouteInFlight,
        title: activeTabDetectedDomain
          ? `Review and save a cloud route for active tab (${activeTabDetectedDomain})`
          : "Review and save a cloud route for the active website tab and account",
        onClick: () => {
          void openNewRouteModalFromActiveSession();
        },
      },
      {
        id: "route-bulk-sync-btn",
        labelId: "route-bulk-sync-label",
        className: "cookie-bulk-btn cookie-bulk-btn--import",
        iconName: "sync",
        label: `Sync (${syncableCount})`,
        disabled: bulkRouteOpInFlight || createSessionRouteInFlight || syncableCount === 0,
        title:
          selCount > 0 && syncableCount === 0 && loggedOutBlocked
            ? bindingSyncBlockInfo(loggedOutBlocked).reason
            : "Sync selected writable routes to Cloud Vault",
        onClick: () => {
          void runBulkSyncSelectedRoutes();
        },
      },
      {
        id: "route-bulk-load-btn",
        labelId: "route-bulk-load-label",
        className: "cookie-bulk-btn cookie-bulk-btn--active",
        iconName: "download",
        label: `Load (${selCount})`,
        disabled: bulkRouteOpInFlight || createSessionRouteInFlight || selCount === 0,
        title: "Select one or more routes to load Cloud Vault cookies into browser",
        onClick: () => {
          void runBulkLoadSelectedRoutes();
        },
      },
    ],
  };
}

function syncRouteToolbarUi() {
  const props = buildRouteFilterBarProps();
  if (!routeFilterBarController) {
    routeFilterBarController = mountHubExtensionFilterBar(routeFilterBarRootEl, props);
  } else {
    routeFilterBarController.update(props);
  }
}

function resetAllRouteFilters() {
  routeFilters.query = "";
  routeFilters.platform = "all";
  routeFilters.role = "all";
  routeFilters.vault = "all";
  routeFilters.source = "all";
  resetRoutePage();
  renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
}

function initFilterDropdowns() {
  syncRouteToolbarUi();
}

applyProgressController = mountHubExtensionApplyProgressModal(applyProgressModal);

function setApplyLocked(locked, binding = null) {
  if (locked) {
    applyLockStartedAt = Date.now();
    const title = binding?.noteTitle || binding?.domain || "selected route";
    document.body.classList.add("is-apply-locked");
    applyProgressController?.open({
      title: "Applying cookies",
      subtitle: `${title} · keep the browser tab open for about 5 seconds.`,
      stage: "vault",
    });
    startApplyStageTimeline();
    return Promise.resolve();
  }
  const elapsed = Date.now() - applyLockStartedAt;
  const waitMs = Math.max(0, APPLY_LOCK_MIN_MS - elapsed);
  return new Promise((resolve) => {
    window.setTimeout(() => {
      document.body.classList.remove("is-apply-locked");
      applyProgressController?.close();
      clearApplyStageTimeline();
      resolve();
    }, waitMs);
  });
}

function clearApplyStageTimeline() {
  applyStageTimers.forEach((timer) => window.clearTimeout(timer));
  applyStageTimers = [];
}

function setApplyStage(stage) {
  applyProgressController?.setStage(stage);
}

function startApplyStageTimeline() {
  clearApplyStageTimeline();
  setApplyStage("vault");
  applyStageTimers = [
    window.setTimeout(() => setApplyStage("write"), 1100),
    window.setTimeout(() => setApplyStage("verify"), 3900),
    window.setTimeout(() => setApplyStage("done"), 5200),
  ];
}

function getSelectedBinding() {
  if (selectedNoteId) {
    const hit = lastBindings.find((b) => b.noteId === selectedNoteId);
    if (hit) return hit;
  }
  return lastBindings.find((b) => b.domain?.trim() && (b.syncId?.trim() || b.noteId?.trim()));
}

function setSelectedNoteId(noteId) {
  selectedNoteId = noteId || null;
  void chrome.storage.local.set({ [STORAGE_SELECTED_BINDING]: selectedNoteId }).catch(() => null);
  chrome.runtime.sendMessage({ type: "SET_SELECTED_BINDING", noteId: selectedNoteId }, () => {
    void chrome.runtime.lastError;
  });
}

function setPrimarySelectedNoteId(noteId) {
  selectedNoteId = noteId || null;
  void chrome.storage.local.set({ [STORAGE_SELECTED_BINDING]: selectedNoteId }).catch(() => null);
  chrome.runtime.sendMessage({ type: "SET_SELECTED_BINDING", noteId: selectedNoteId }, () => {
    void chrome.runtime.lastError;
  });
}

function routeAccessContext() {
  return {
    browserId: currentBrowserId,
    userId: currentDataUserId || currentUserId,
    dataUserId: currentDataUserId || currentUserId,
    hubIdentityUserId: currentHubUserId,
    userEmail: currentUserDisplayLabel || currentUserEmail,
  };
}

let openBrowserTabsSnapshot = [];
let openBrowserTabsSignature = "";

async function refreshOpenBrowserTabs({ rerender = false } = {}) {
  if (!chrome?.tabs?.query) return openBrowserTabsSnapshot;
  try {
    const tabs = await chrome.tabs.query({});
    const normalized = (Array.isArray(tabs) ? tabs : []).map((t) => ({
      id: t?.id ?? null,
      url: String(t?.url || t?.pendingUrl || "").trim(),
      active: Boolean(t?.active),
    }));
    const nextSig = normalized.map((t) => `${t.active ? "1" : "0"}:${t.url}`).join("\n");
    const changed = nextSig !== openBrowserTabsSignature;
    openBrowserTabsSnapshot = normalized;
    openBrowserTabsSignature = nextSig;
    if (rerender && changed && lastBindings.length) {
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    }
  } catch {
    /* ignore tabs query error */
  }
  return openBrowserTabsSnapshot;
}

window.__e0001RefreshOpenTabs = () => refreshOpenBrowserTabs({ rerender: true });

function bindingRoleInfo(binding) {
  return resolveBindingRoleInfo(binding, routeAccessContext());
}

function bindingSyncBlockInfo(binding) {
  const role = bindingRoleInfo(binding);
  if (!role.canSync) {
    return {
      canSync: false,
      tabLoggedOut: false,
      reason: role.syncDisabledReason || "This route only allows loading cookies.",
    };
  }
  const tabBlock = evaluateOpenTabsSyncBlockForDomain(binding?.domain, openBrowserTabsSnapshot);
  if (tabBlock.blocked) {
    return {
      canSync: false,
      tabLoggedOut: true,
      reason: tabBlock.reason,
    };
  }
  return {
    canSync: true,
    tabLoggedOut: false,
    reason: "Sync now",
  };
}

function openCookieShareOnWeb(binding) {
  const query = cookieShareQueryForWeb(binding);
  chrome.runtime.sendMessage({ type: "OPEN_TOOL_COOKIE", url: "prod", query }, (res) => {
    if (chrome.runtime.lastError || !res?.ok) {
      const prod = window.E0001_BUILD?.toolProd;
      if (prod) chrome.tabs.create({ url: `${prod}${prod.includes("?") ? "&" : "?"}${query}` });
    }
  });
}

const cookieSharePanel = bindCookieSharePanel({
  showToast,
  openOnWeb: openCookieShareOnWeb,
  currentLoginId: () => currentUserLoginId,
});


function formatVaultUser(probe, st) {
  const raw = probe?.updatedBy ?? st?.vaultUpdatedBy ?? null;
  if (!raw) return "—";
  const s = String(raw);
  if (s.length <= 28) return s;
  return `${s.slice(0, 26)}…`;
}

function shortId(id) {
  const s = String(id ?? "").trim();
  return s ? s.slice(0, 8) : "";
}

function formatRouteOwner(binding) {
  const ownerId = String(binding?.ownerUserId ?? "").trim();
  const ownerEmail = String(binding?.ownerUserEmail ?? "").trim();
  const label =
    ownerEmail
      ? ownerEmail
      : ownerId && currentUserId && ownerId === currentUserId
        ? currentUserDisplayLabel || currentUserEmail || shortId(ownerId)
        : ownerId
          ? shortId(ownerId)
          : binding?.accessRole === "owner" && (currentUserDisplayLabel || currentUserEmail)
            ? currentUserDisplayLabel || currentUserEmail
            : "—";
  return label;
}

function routeOwnerTitle(binding, vaultProbe, status, userActivity) {
  const parts = [];
  const ownerId = String(binding?.ownerUserId ?? "").trim();
  const ownerEmail = String(binding?.ownerUserEmail ?? "").trim();
  if (ownerEmail) parts.push(`Owner email: ${ownerEmail}`);
  if (ownerId) parts.push(`Owner: ${ownerId}`);
  const userSync =
    status?.userSyncedAt?.trim() ||
    userActivity?.lastSyncAt?.trim() ||
    null;
  if (userSync) parts.push(`Your last Sync: ${userSync}`);
  const userLoad = userActivity?.lastLoadAt?.trim();
  if (userLoad) parts.push(`Your last Load: ${userLoad}`);
  return parts.join(" · ");
}

function formatRouteUserCell(binding) {
  return `<span class="hub-directory-body-value">${escapeHtml(formatRouteOwner(binding))}</span>`;
}

const ACTIVITY_HOUR_MS = 60 * 60 * 1000;
const ACTIVITY_DAY_MS = 24 * ACTIVITY_HOUR_MS;

function parseActivityMs(iso) {
  if (!iso?.trim()) return null;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : null;
}

function activityAgeTone(ms) {
  const age = Math.max(0, Date.now() - ms);
  if (age <= ACTIVITY_HOUR_MS) return "fresh";
  if (age <= ACTIVITY_DAY_MS) return "recent";
  return "stale";
}

function activityHubToneClass(tone) {
  if (tone === "fresh") return "active";
  if (tone === "recent") return "idle";
  return "offline";
}

function formatActivityRelativeAge(ms) {
  const ageMs = Math.max(0, Date.now() - ms);
  const ageSec = Math.floor(ageMs / 1000);
  if (ageSec < 60) return "just now";
  const ageMin = Math.floor(ageSec / 60);
  if (ageMin < 60) return `${ageMin}m ago`;
  const ageHr = Math.floor(ageMin / 60);
  return `${ageHr}h ago`;
}

function formatActivityStaleLabel(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    const dd = String(d.getDate()).padStart(2, "0");
    const MM = String(d.getMonth() + 1).padStart(2, "0");
    const yy = String(d.getFullYear() % 100).padStart(2, "0");
    return `${dd}/${MM}/${yy}`;
  } catch {
    return String(iso).slice(0, 10);
  }
}

function formatActivityTimeLabel(iso) {
  const ms = parseActivityMs(iso);
  if (ms == null) return { label: "—", toneClass: "offline" };
  const tone = activityAgeTone(ms);
  const label = tone === "stale" ? formatActivityStaleLabel(iso) : formatActivityRelativeAge(ms);
  return {
    label,
    toneClass: activityHubToneClass(tone),
  };
}

function formatActivityTimeHtml(iso) {
  const { label, toneClass } = formatActivityTimeLabel(iso);
  if (label === "—") return "—";
  return `<span class="hub-directory-timestamp activity-time"><span class="activity-time-dot activity-time-dot--${toneClass}" aria-hidden="true"></span>${escapeHtml(label)}</span>`;
}

function ensureActivityRelativeTick() {
  if (activityRelativeTickId != null) return;
  activityRelativeTickId = setInterval(() => {
    if (document.hidden || !lastBindings.length) return;
    renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
  }, ACTIVITY_RELATIVE_TICK_MS);
}

function stopActivityRelativeTick() {
  if (activityRelativeTickId == null) return;
  clearInterval(activityRelativeTickId);
  activityRelativeTickId = null;
}

/** Synced column — cloud `notes.synced_at` (same as Cookie Bridge); vault time is separate metadata. */
function resolveSyncedDisplay(status, vaultProbe, noteSyncedAt, userActivity) {
  const iso =
    noteSyncedAt?.trim() ||
    status?.cloudSyncedAt?.trim() ||
    status?.userSyncedAt?.trim() ||
    userActivity?.ownerSyncAt?.trim() ||
    status?.pushedAt?.trim() ||
    "";
  return { iso, label: iso ? formatActivityTimeLabel(iso).label : "—" };
}

function syncedSortMs(status, vaultProbe, noteSyncedAt, userActivity) {
  const iso = resolveSyncedDisplay(status, vaultProbe, noteSyncedAt, userActivity).iso;
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function resetRoutePage() {
  routePageIndex = 0;
}

function updateRoutePager(matchedCount) {
  const total = Number(matchedCount) || 0;
  const totalPages = total > 0 ? Math.ceil(total / MAX_VISIBLE_ROUTES) : 1;
  routePageIndex = Math.min(routePageIndex, Math.max(0, totalPages - 1));
  if (routeTablePagerEl) routeTablePagerEl.hidden = false;
  const rangeStart = total === 0 ? 0 : routePageIndex * MAX_VISIBLE_ROUTES + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(total, (routePageIndex + 1) * MAX_VISIBLE_ROUTES);
  const pagerProps = {
    pageIndex: routePageIndex,
    totalPages,
    rangeStart,
    rangeEnd,
    totalCount: total,
    pageSize: MAX_VISIBLE_ROUTES,
    ariaLabel: "Table pages",
    prevButtonId: "route-page-prev",
    nextButtonId: "route-page-next",
    labelElementId: "route-page-label",
    onPrev: () => {
      if (routePageIndex <= 0) return;
      routePageIndex -= 1;
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    },
    onNext: () => {
      if (routePageIndex >= totalPages - 1) return;
      routePageIndex += 1;
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    },
    onGoPage: (nextIdx) => {
      routePageIndex = Math.max(0, Math.min(totalPages - 1, nextIdx));
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    },
  };
  if (!routePagerController) {
    routePagerController = mountHubExtensionTablePager(routeTablePagerEl, pagerProps);
  } else {
    routePagerController.update(pagerProps);
  }
}

function toastOnce(key, text, type, durationMs) {
  if (!text) return;
  if (lastBannerKey === key) return;
  lastBannerKey = key;
  showToast(text, type, durationMs ?? 4200);
}

const TAB_ACTIVITY_MAX = 40;
const tabActivityLog = [];

function formatTabActivityClock(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
}

const USER_ACCOUNT_LOG_PREFIX = "e0001-user-account-log:";

function readUserAccountLogCache(userId) {
  const id = String(userId || "").trim();
  if (!id) return [];
  try {
    const raw = window.localStorage.getItem(`${USER_ACCOUNT_LOG_PREFIX}${id}`);
    return raw ? normalizeUserActivityLog(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function writeUserAccountLogCache(userId, entries) {
  const id = String(userId || "").trim();
  if (!id) return;
  try {
    window.localStorage.setItem(
      `${USER_ACCOUNT_LOG_PREFIX}${id}`,
      JSON.stringify(normalizeUserActivityLog(entries)),
    );
  } catch {
    /* ignore storage quota */
  }
}

let activeUserAccountLog = [];

function renderMergedUserAccountModalLog(userId) {
  const uid = String(userId || currentHubUserId || currentUserId || "").trim();
  const cached = uid ? readUserAccountLogCache(uid) : [];
  const base = cached.length ? mergeUserActivityLogs(cached, activeUserAccountLog) : activeUserAccountLog;
  const shown = base.length ? base : tabActivityLog;
  renderHubUserModalLog(shown, { escapeHtml });
}

async function hydrateCloudUserAccountLog(userId) {
  const uid = String(userId || currentHubUserId || currentUserId || "").trim();
  if (!uid) return;
  const cached = readUserAccountLogCache(uid);
  if (cached.length) {
    activeUserAccountLog = cached;
    renderMergedUserAccountModalLog(uid);
  }
  const { identity } = await readStoredHubIdentity();
  if (!identity?.access_token) return;
  const cloud = await fetchWorkspaceUserActivityLog(identity, uid);
  const merged = mergeUserActivityLogs(cached, cloud);
  if (merged.length) {
    activeUserAccountLog = merged;
    writeUserAccountLogCache(uid, merged);
    renderMergedUserAccountModalLog(uid);
  }
}

async function commitUserAccountAuditEntry(entry) {
  const uid = String(currentHubUserId || currentUserId || "").trim();
  if (!uid || !entry?.message) return;
  const prev = mergeUserActivityLogs(readUserAccountLogCache(uid), activeUserAccountLog);
  const optimistic = mergeUserActivityLogs(prev, [entry]);
  activeUserAccountLog = optimistic;
  writeUserAccountLogCache(uid, optimistic);
  renderMergedUserAccountModalLog(uid);
  const { identity } = await readStoredHubIdentity();
  if (!identity?.access_token) return;
  const res = await persistWorkspaceUserActivityLog(identity, uid, prev, entry);
  if (res?.ok && Array.isArray(res.next)) {
    activeUserAccountLog = res.next;
    writeUserAccountLogCache(uid, res.next);
    renderMergedUserAccountModalLog(uid);
  }
}

function renderTabActivityLog() {
  syncExtensionChromeUi();
  renderMergedUserAccountModalLog();
}

function pushTabActivity(message) {
  const text = String(message || "").trim();
  if (!text) return;
  tabActivityLog.unshift({ at: Date.now(), message: text });
  if (tabActivityLog.length > TAB_ACTIVITY_MAX) tabActivityLog.length = TAB_ACTIVITY_MAX;
  renderTabActivityLog();
}

function bindingKey(b) {
  return bindingRouteKey(b);
}

function readRouteStatus(bindingStatus, binding) {
  const key = bindingKey(binding);
  const legacy = binding?.noteId?.trim() || binding?.syncId?.trim() || "";
  if (!key) return {};
  return bindingStatus?.[key] ?? (legacy && legacy !== key ? bindingStatus?.[legacy] : null) ?? {};
}

function shortError(msg) {
  if (!msg) return "";
  const s = String(msg);
  if (s.length <= 140) return s;
  return `${s.slice(0, 140)}…`;
}

function routeDotTone(binding, status, vaultProbe) {
  if (status?.ok === false) return "error";
  if (binding?.sourceBrowserId) return "source";
  if (vaultProbe?.hasVault) return "ready";
  return "pending";
}

function routeSiteMarkerHtml(binding, status, vaultProbe) {
  const site = siteIcon(binding?.domain);
  const tone = routeDotTone(binding, status, vaultProbe);
  const title = site?.label || binding?.domain || "Route";
  const img = site
    ? `<img src="${escapeHtml(site.src)}" alt="${escapeHtml(site.label)}" loading="lazy" referrerpolicy="no-referrer" />`
    : icon("route");
  return `<span class="route-site-marker" title="${escapeHtml(title)}">${img}<span class="route-status-dot route-status-dot--${tone}"></span></span>`;
}

function attachRouteIconFallback(row) {
  row.querySelectorAll(".route-site-marker img").forEach((img) => {
    img.addEventListener(
      "error",
      () => {
        const marker = img.closest(".route-site-marker");
        if (!marker) return;
        img.remove();
        marker.insertAdjacentHTML("afterbegin", icon("route"));
      },
      { once: true },
    );
  });
}

function runApplyVaultForBinding(binding) {
  if (!binding) {
    showToast("Select a route in the table first.", "warn");
    return;
  }
  setSelectedNoteId(binding.noteId);
  void setApplyLocked(true, binding);

  const finishApplyUi = async (res) => {
    if (res?.ok) {
      const type = res.partial || res.failedNames?.length || res.warning ? "warn" : "success";
      const extra = res.warning ? ` ${res.warning}` : "";
      showToast(`${formatApplyResult(res)}${extra}`, type, 12000);
      pushTabActivity(`Load ${binding.noteTitle || binding.domain || "route"}`);
    } else {
      showToast(res?.error || res?.warning || "Failed to load cookies", "error", 12000);
      pushTabActivity(`Load failed: ${res?.error || res?.warning || "unknown"}`);
    }
    await setApplyLocked(false);
    refresh();
  };

  chrome.runtime.sendMessage({
    type: "LOCK_LOAD_COOKIE_TAB",
    domain: binding.domain,
    noteTitle: binding.noteTitle,
  }, (lockRes) => {
    const lockErr = chrome.runtime.lastError?.message;
    const lockOk = !lockErr && lockRes?.ok === true;
    const isGoogleOrOsid = isGoogleDomain(binding.domain) || isGoogleOsidAppDomain(binding.domain);
    const needsOpenSite = !lockOk || isGoogleOrOsid;
    const applyPayload = {
      type: "APPLY_VAULT_NOW",
      noteId: binding.noteId,
      bindingKey: bindingKey(binding),
      binding,
      clearBeforeLoad: !isGoogleOrOsid,
      openSite: needsOpenSite,
      refreshTab: true,
      confirmSession: true,
      vaultPassOverride: "",
    };

    const sendApply = (attempt) => {
      chrome.runtime.sendMessage(applyPayload, (res) => {
        const err = chrome.runtime.lastError?.message;
        if (err) {
          if (attempt < 1 && isAuthTransportError(err)) {
            window.setTimeout(() => sendApply(attempt + 1), 250);
            return;
          }
          if (isAuthTransportError(err)) {
            setDirectModeActive(true);
            void applyVaultDirectFromPopup(binding, {
              clearBeforeLoad: !isGoogleOrOsid,
              openSite: needsOpenSite,
              activateSite: true,
              vaultPassOverride: "",
            }).then(finishApplyUi);
            return;
          }
          void finishApplyUi({ ok: false, error: err });
          return;
        }
        if (!res) {
          setDirectModeActive(true);
          void applyVaultDirectFromPopup(binding, {
            clearBeforeLoad: !isGoogleOrOsid,
            openSite: needsOpenSite,
            activateSite: true,
            vaultPassOverride: "",
          }).then(finishApplyUi);
          return;
        }
        void finishApplyUi(res);
      });
    };

    if (lockErr && isAuthTransportError(lockErr)) {
      setDirectModeActive(true);
      void applyVaultDirectFromPopup(binding, {
        clearBeforeLoad: !isGoogleOrOsid,
        openSite: true,
        activateSite: true,
        vaultPassOverride: "",
      }).then(finishApplyUi);
      return;
    }

    chrome.runtime.sendMessage({ type: "REFRESH_SESSION" }, () => {
      void chrome.runtime.lastError;
      sendApply(0);
    });
  });
}

function syncAuthGateModalUi() {
  const props = {
    brandIconSrc: "icons/e0001.svg",
    title: "Welcome to Cookie Bridge",
    toolInfo: "E0001 · Cookie Bridge — cookie routes & vault sync",
    mode: loginMode,
    canDismiss: Boolean(activeNavTab === "cookie" || sessionReadyCache),
    busy: loginBusyState,
    busyLabel: loginBusyLabel,
    errorMessage: loginErrorText,
    diagMessage: loginDiagText,
    statusBannerMessage: loginStatusBannerText,
    onModeChange: (nextMode) => setLoginMode(nextMode),
    onDismiss: () => dismissLoginModal(),
    onClearMessage: () => clearLoginMessage(),
    onForgotPassword: (login) => {
      if (!login) {
        showLoginMessage("Enter your username, email, or phone first.");
        return;
      }
      setLoginBusy(true, "Sending reset link…");
      void requestHubPasswordReset(login)
        .then((msg) => showLoginMessage(msg))
        .catch((err) => showLoginMessage(formatAuthGateError(err)))
        .finally(() => setLoginBusy(false));
    },
    onSubmit: ({ login, password, mode, contactEmail }) => {
      if (!login || !password) return;
      if (mode === "signup" && !looksLikeEmail(login)) {
        if (!contactEmail || !looksLikeEmail(contactEmail) || isHubTechnicalAuthEmail(contactEmail)) {
          showLoginMessage("Enter a real contact email — @infix1.io.vn is retired.");
          return;
        }
      }
      clearLoginMessage();
      void submitExtensionLogin(login, password, mode, contactEmail).then((res) => {
        if (res?.ignored) return;
        if (res.ok) {
          completeLoginSuccess(res, login);
          return;
        }
        void readStoredHubIdentity().then(({ identity, auth }) => {
          if (identityIsLive(identity)) {
            applyIdentitySession(identity, auth);
            completeLoginSuccess(successFromIdentity(identity), login);
            return;
          }
          showLoginMessage(res.error);
        });
      });
    },
  };
  if (authGateController) {
    authGateController.update(props);
  } else {
    authGateController = mountHubExtensionAuthGateModal(extensionLoginModal, props);
  }
}

function setLoginMode(mode) {
  loginMode = mode === "signup" ? "signup" : "signin";
  syncAuthGateModalUi();
}

function isLoginModalOpen() {
  return Boolean(extensionLoginModal && !extensionLoginModal.hidden);
}

function updateAuthChrome(ready) {
  if (ready) {
    sessionReadyCache = true;
    appShellEl?.classList.remove("shell--auth-locked");
    if (isLoginModalOpen() && !loginModalResolver) hideLoginModal();
    syncAuthGateModalUi();
    return;
  }
  sessionReadyCache = false;
  if (activeNavTab === "cookie") {
    appShellEl?.classList.remove("shell--auth-locked");
    if (isLoginModalOpen()) hideLoginModal();
    syncAuthGateModalUi();
    return;
  }
  appShellEl?.classList.add("shell--auth-locked");
  syncAuthGateModalUi();
}

function switchNavTab(nextTab) {
  const tab = nextTab === "cookie" ? "cookie" : "routes";
  activeNavTab = tab;
  const isCookie = tab === "cookie";
  if (tabPanelRoutesEl) tabPanelRoutesEl.hidden = isCookie;
  if (tabPanelCookieEl) tabPanelCookieEl.hidden = !isCookie;
  syncExtensionChromeUi();
  if (isCookie) {
    hideLoginModal();
    appShellEl?.classList.remove("shell--auth-locked");
    void refreshCurrentSiteBar();
  } else {
    updateAuthChrome(sessionReadyCache);
    if (!sessionReadyCache) {
      void showLoginModal();
    }
  }
}

/** Unlock when Hub/Data Box session is live. Cookie tab runs without login; Routes tab requires login. */
function applySessionReadyFromStatus(data) {
  const ready = Boolean(data?.sessionReady);
  if (ready) {
    updateAuthChrome(true);
    initialAuthPromptDone = true;
    return true;
  }
  if (sessionReadyCache) {
    updateAuthChrome(true);
    return true;
  }
  updateAuthChrome(false);
  maybePromptLoginOnLoad(false);
  return false;
}

function hideLoginModal() {
  authGateController?.close();
  if (extensionLoginModal) extensionLoginModal.hidden = true;
  if (sessionReadyCache || activeNavTab === "cookie") {
    appShellEl?.classList.remove("shell--auth-locked");
  }
  loginBusyState = false;
  loginErrorText = "";
  loginDiagText = "";
  loginStatusBannerText = "";
  loginBannerProbeSeq += 1;
  loginDiagProbeSeq += 1;
  syncAuthGateModalUi();
}

function dismissLoginModal() {
  if (activeNavTab !== "cookie" && !sessionReadyCache) return;
  hideLoginModal();
  const done = loginModalResolver;
  loginModalResolver = null;
  done?.(false);
}

function ensureE0001PopupP0003SsoBar(p0003Status) {
  const modal = document.getElementById("extension-login-modal");
  if (!modal) return;
  const card = modal.querySelector(".hub-auth-card") || modal.firstElementChild;
  if (!card) return;
  let bar = document.getElementById("e0001-popup-p0003-sso-bar");
  const show = Boolean(p0003Status?.hasP0003Account && !p0003Status?.blocked8xxx);
  if (!show) {
    if (bar) bar.hidden = true;
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "e0001-popup-p0003-sso-bar";
    bar.style.cssText =
      "margin-top:10px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.16);display:flex;flex-direction:column;gap:6px;";
    bar.innerHTML =
      '<button type="button" id="e0001-popup-p0003-sso-btn" style="width:100%;height:34px;border-radius:8px;border:1px solid rgba(99,102,241,0.45);background:rgba(99,102,241,0.16);color:#c7d2fe;font-size:12px;font-weight:600;cursor:pointer;"></button>';
    card.appendChild(bar);
    const btn = document.getElementById("e0001-popup-p0003-sso-btn");
    btn?.addEventListener("click", () => {
      if (loginInFlight) return;
      setLoginBusy(true, "Signing in from P0003…");
      chrome.runtime.sendMessage({ type: "E0001_AUTH_SIGN_IN_WITH_P0003" }, (res) => {
        const err = chrome.runtime.lastError;
        if (err || !res?.ok) {
          setLoginBusy(false);
          showLoginMessage(err?.message || res?.error || "Could not sign in with P0003 account.");
          return;
        }
        completeLoginSuccess(res, res.userLoginId || res.userEmail || "P0003");
      });
    });
  }
  bar.hidden = false;
  const btn = document.getElementById("e0001-popup-p0003-sso-btn");
  if (btn) {
    const label = p0003Status.displayLabel || p0003Status.accountEmail || "P0003";
    btn.textContent = `Continue with P0003 (${label})`;
  }
}

function showLoginModal() {
  return new Promise((resolve) => {
    if (!extensionLoginModal) {
      resolve(false);
      return;
    }
    if (activeNavTab === "cookie") {
      resolve(false);
      return;
    }
    loginModalResolver = resolve;
    loginMode = "signin";
    loginErrorText = "";
    loginDiagText = "";
    loginStatusBannerText = "";
    syncAuthGateModalUi();
    authGateController?.open();
    appShellEl?.classList.add("shell--auth-locked");
    chrome.runtime.sendMessage({ type: "E0001_AUTH_P0003_STATUS" }, (p0003) => {
      if (!chrome.runtime.lastError && p0003) {
        ensureE0001PopupP0003SsoBar(p0003);
      }
    });
    const bannerSeq = ++loginBannerProbeSeq;
    void probeExtensionMaintenanceBanner()
      .then((status) => {
        if (
          bannerSeq !== loginBannerProbeSeq ||
          extensionLoginModal.hidden ||
          !status?.outage ||
          !status.message
        ) {
          return;
        }
        loginStatusBannerText = status.message;
        syncAuthGateModalUi();
      })
      .catch(() => {});
  });
}

let loginInFlight = false;
let loginDiagProbeSeq = 0;
let loginBannerProbeSeq = 0;
let adoptLoginFromStorage = null;

const STORAGE_IDENTITY = "e0001-hub-identity-v1";
const STORAGE_AUTH = "e0001-bridge-auth-v1";
const STORAGE_BINDINGS = "e0001-sync-bindings-v1";
const STORAGE_BINDING_STATUS = "e0001-binding-status-v1";
const STORAGE_SELECTED_BINDING = "e0001-selected-binding-v1";
const STORAGE_LAST_ROUTE_PULL = "e0001-last-route-pull";
const HUB_SIGNIN_FAILED_MESSAGE = "Sign-in failed. Please try again.";

function clearLoginMessage() {
  loginDiagProbeSeq += 1;
  loginErrorText = "";
  loginDiagText = "";
  syncAuthGateModalUi();
}

function setLoginBusy(busy, label) {
  loginBusyState = Boolean(busy);
  if (label) loginBusyLabel = label;
  if (busy) {
    loginDiagProbeSeq += 1;
    loginErrorText = "";
    loginDiagText = "";
  }
  syncAuthGateModalUi();
}

function showLoginMessage(text) {
  if (loginInFlight) return;
  loginBusyState = false;
  const raw = text == null ? "" : text;
  const message = String(raw).trim() === "" ? "" : formatAuthGateError(raw, loginMode);
  loginErrorText = message;
  loginDiagText = "";
  syncAuthGateModalUi();
  if (message && shouldProbeExtensionHubAuth(message)) {
    const seq = ++loginDiagProbeSeq;
    loginDiagText = "Checking hub-api vs api.infi28.com…";
    syncAuthGateModalUi();
    void probeExtensionHubEndpoints()
      .then((diag) => {
        if (seq !== loginDiagProbeSeq || !loginErrorText) return;
        loginDiagText = diag.summary;
        syncAuthGateModalUi();
      })
      .catch(() => {
        if (seq === loginDiagProbeSeq) {
          loginDiagText = "";
          syncAuthGateModalUi();
        }
      });
  }
}

function identityIsLive(identity) {
  return Boolean(identity?.access_token) && !isJwtExpired(identity);
}

function applyIdentitySession(identity, auth = null) {
  const src = identityIsLive(identity) ? identity : identityIsLive(auth) ? auth : null;
  if (!src) return false;
  sessionReadyCache = true;
  initialAuthPromptDone = true;
  const idClaims = identity?.access_token ? userProfileFieldsFromAuthUser(null, identity.access_token) : {};
  const authClaims = auth?.access_token ? userProfileFieldsFromAuthUser(null, auth.access_token) : {};
  const loginId = hubWorkspaceIdentityLabel({
    loginId:
      identity?.user_login_id ||
      idClaims.user_login_id ||
      auth?.user_login_id ||
      authClaims.user_login_id ||
      "",
    contactEmail: identity?.user_email_label || idClaims.user_email_label || auth?.user_email_label || "",
    authEmail: identity?.user_email || auth?.user_email || src.user_email || "",
  });
  const fullName =
    identity?.user_full_name ||
    idClaims.user_full_name ||
    auth?.user_full_name ||
    authClaims.user_full_name ||
    "";
  const emailLabel =
    identity?.user_email_label ||
    idClaims.user_email_label ||
    auth?.user_email_label ||
    authClaims.user_email_label ||
    hubDisplayEmail({ authEmail: identity?.user_email || auth?.user_email || src.user_email || "" });
  const displayLabel =
    identity?.user_display_label ||
    idClaims.user_display_label ||
    fullName ||
    loginId ||
    emailLabel ||
    "";
  applyHeaderUserFromStatus({
    sessionReady: true,
    hasJwt: true,
    browserId: "",
    userId: src.user_id || "",
    dataUserId: auth?.user_id || "",
    hubIdentityUserId: identity?.user_id || "",
    userEmail: emailLabel,
    userDisplayLabel: displayLabel,
    userLoginId: loginId,
    userFullName: fullName,
    userPhone: identity?.user_phone || idClaims.user_phone || auth?.user_phone || authClaims.user_phone || "",
    userRole: src.user_role || idClaims.user_role || authClaims.user_role || "",
    userProvider: src.user_provider || idClaims.user_provider || authClaims.user_provider || "",
    userCreatedAt: src.user_created_at || idClaims.user_created_at || authClaims.user_created_at || "",
    userLastSignInAt:
      src.user_last_sign_in_at || idClaims.user_last_sign_in_at || authClaims.user_last_sign_in_at || "",
  });
  updateAuthChrome(true);
  return true;
}

function readStoredHubIdentity() {
  return new Promise((resolve) => {
    chrome.storage.local.get([STORAGE_IDENTITY, STORAGE_AUTH], (items) => {
      resolve({
        identity: items?.[STORAGE_IDENTITY] ?? null,
        auth: items?.[STORAGE_AUTH] ?? null,
      });
    });
  });
}

function successFromIdentity(identity, extra = {}) {
  const claims = identity?.access_token ? userProfileFieldsFromAuthUser(null, identity.access_token) : {};
  const loginId = hubWorkspaceIdentityLabel({
    loginId: identity?.user_login_id || claims.user_login_id || "",
    contactEmail: identity?.user_email_label || claims.user_email_label || "",
    authEmail: identity?.user_email || "",
  });
  const emailLabel =
    identity?.user_email_label ||
    claims.user_email_label ||
    hubDisplayEmail({ authEmail: identity?.user_email || "" });
  const displayLabel =
    identity?.user_display_label ||
    claims.user_display_label ||
    identity?.user_full_name ||
    claims.user_full_name ||
    loginId ||
    emailLabel ||
    "";
  return {
    ok: true,
    adopted: true,
    userEmail: emailLabel,
    userDisplayLabel: displayLabel,
    userLoginId: loginId || null,
    userId: identity?.user_id || null,
    ...extra,
  };
}

function completeLoginSuccess(res, login) {
  hideLoginModal();
  setLoginBusy(false);
  sessionReadyCache = true;
  initialAuthPromptDone = true;
  updateAuthChrome(true);
  const pwEl = document.getElementById("extension-login-password");
  if (pwEl instanceof HTMLInputElement) {
    pwEl.value = "";
    pwEl.dispatchEvent(new Event("input", { bubbles: true }));
  }
  const done = loginModalResolver;
  loginModalResolver = null;
  done?.(true);
  const signedInLabel =
    hubWorkspaceIdentityLabel({
      loginId: res.userLoginId || login,
      contactEmail: res.userEmail,
      authEmail: res.userEmail,
    }) ||
    res.userDisplayLabel ||
    login;
  const displayNoticeLabel =
    res.userDisplayLabel && !isHubTechnicalAuthEmail(res.userDisplayLabel)
      ? res.userDisplayLabel
      : signedInLabel;
  const warnText = res.warning ? formatAuthGateError(res.warning, loginMode) : "";
  if (warnText && warnText !== HUB_SIGNIN_FAILED_MESSAGE) {
    showToast(`Signed in (Hub). ${warnText}`, "warn", 6000);
  } else {
    showToast(`Signed in as ${displayNoticeLabel}`, "success", 3200);
  }
  pushTabActivity(`Signed in as ${displayNoticeLabel}`);
  pullCloudRoutesThenPaint();
}

function submitExtensionLogin(login, password, mode = "signin", contactEmail = "") {
  return new Promise((resolve) => {
    if (loginInFlight) {
      resolve({ ok: false, ignored: true, error: "Sign-in already in progress." });
      return;
    }
    loginInFlight = true;
    setLoginBusy(true, mode === "signup" ? "Creating account…" : "Signing in…");
    const type = mode === "signup" ? "EXTENSION_SIGN_UP" : "EXTENSION_SIGN_IN";
    let done = false;
    const finish = (value) => {
      if (done) return;
      const settle = (next) => {
        if (done) return;
        done = true;
        loginInFlight = false;
        adoptLoginFromStorage = null;
        window.clearTimeout(timer);
        if (!next?.ok) setLoginBusy(false);
        resolve(next);
      };
      if (value?.ok) {
        settle(value);
        return;
      }
      void readStoredHubIdentity().then(({ identity }) => {
        if (identityIsLive(identity)) {
          settle(successFromIdentity(identity));
          return;
        }
        settle(value);
      });
    };
    adoptLoginFromStorage = (identity) => {
      if (!identityIsLive(identity)) return;
      finish(successFromIdentity(identity));
    };
    const timer = window.setTimeout(() => {
      finish({
        ok: false,
        error: "Login timed out — background did not respond. Please reload the extension and try again.",
      });
    }, 40_000);

    const runDirectPopupAuthFallback = () => {
      setDirectModeActive(true);
      void signInDirectInPopupFallback(login, password, mode)
        .then((fallbackRes) => finish(fallbackRes))
        .catch((fallbackErr) => finish({ ok: false, error: formatSyncError(fallbackErr) }));
    };

    const send = (attempt) => {
      chrome.runtime.sendMessage({ type, login, email: login, password, contactEmail }, (res) => {
        if (chrome.runtime.lastError) {
          const err = chrome.runtime.lastError.message;
          if (attempt < 1 && isAuthTransportError(err)) {
            window.setTimeout(() => send(attempt + 1), 280);
            return;
          }
          if (isAuthTransportError(err)) {
            runDirectPopupAuthFallback();
            return;
          }
          finish({ ok: false, error: err, transport: true });
          return;
        }
        if (!res) {
          runDirectPopupAuthFallback();
          return;
        }
        finish(res);
      });
    };
    send(0);
  });
}

async function waitForPendingDirectDataAuth(timeoutMs = 8_000) {
  if (!directDataPendingPromise) return null;
  let timer = null;
  try {
    const res = await Promise.race([
      directDataPendingPromise,
      new Promise((resolve) => {
        timer = window.setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
    return res?.session || null;
  } catch {
    return null;
  } finally {
    if (timer) window.clearTimeout(timer);
  }
}

function mergeResolvedProfileIntoSession(session, profile) {
  if (!session || !profile) return session;
  return {
    ...session,
    ...(profile.userLoginId ? { user_login_id: profile.userLoginId } : {}),
    ...(profile.userDisplayLabel ? { user_display_label: profile.userDisplayLabel } : {}),
    ...(profile.userFullName ? { user_full_name: profile.userFullName } : {}),
    ...(profile.userEmailLabel ? { user_email_label: profile.userEmailLabel } : {}),
    ...(profile.userPhone ? { user_phone: profile.userPhone } : {}),
    user_role: profile.userRole,
    user_provider: profile.userProvider,
    user_created_at: profile.userCreatedAt,
    user_last_sign_in_at: profile.userLastSignInAt,
  };
}

async function pullCloudRoutesDirectFromPopup(authOverride = null) {
  let rawAuth = authOverride || null;
  try {
    const stored = await chrome.storage.local.get([STORAGE_AUTH, STORAGE_BINDINGS]);
    rawAuth = rawAuth || stored?.[STORAGE_AUTH] || null;
    if ((!rawAuth?.access_token || isJwtExpired(rawAuth)) && directDataPendingPromise) {
      const pendingSession = await waitForPendingDirectDataAuth();
      if (pendingSession?.access_token) rawAuth = pendingSession;
    }
    const auth = rawAuth ? await refreshAuthIfNeeded(rawAuth, STORAGE_AUTH) : null;
    if (!auth?.supabase_url || !auth?.supabase_anon_key || !auth?.access_token || isJwtExpired(auth)) {
      const errMsg = "Data Box session is not ready for cloud routes.";
      const pullErrState = {
        at: new Date().toISOString(),
        ok: false,
        count: 0,
        source: "direct:popup",
        userId: null,
        error: errMsg,
      };
      lastRoutePullState = pullErrState;
      await chrome.storage.local.set({ [STORAGE_LAST_ROUTE_PULL]: pullErrState }).catch(() => null);
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
      return { ok: false, error: errMsg };
    }
    const base = String(auth.supabase_url).replace(/\/$/, "");
    const fetchWithBudget = async (url, init) => {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 8_000);
      try {
        return await fetch(url, { ...init, signal: ctrl.signal });
      } finally {
        window.clearTimeout(timer);
      }
    };
    let source = "rpc:v2";
    let res = await fetchWithBudget(`${base}/rest/v1/rpc/note_cookie_routes_accessible_v2`, {
      method: "POST",
      headers: userHeaders(auth, { "Content-Type": "application/json" }),
      body: "{}",
    });
    let text = await res.text();
    if (!res.ok && /Could not find|schema cache|PGRST202|404/i.test(text)) {
      source = "rpc:v1";
      res = await fetchWithBudget(`${base}/rest/v1/rpc/note_cookie_routes_accessible`, {
        method: "POST",
        headers: userHeaders(auth, { "Content-Type": "application/json" }),
        body: "{}",
      });
      text = await res.text();
    }
    if (!res.ok && /Could not find|schema cache|PGRST202|404/i.test(text)) {
      source = "table:current";
      res = await fetchWithBudget(
        `${base}/rest/v1/cookie_bridge_routes?select=id,user_id,note_id,sync_id,domain,note_title,enabled,source_browser_id,source_label,source_locked_at,updated_at&enabled=eq.true&order=updated_at.desc`,
        { headers: userHeaders(auth) },
      );
      text = await res.text();
    }
    if (!res.ok) {
      throw new Error(`cloud routes ${res.status}: ${parseApiErrorBody(text)}`);
    }
    const cloudRows = JSON.parse(text);
    const prev = Array.isArray(stored?.[STORAGE_BINDINGS]) ? stored[STORAGE_BINDINGS] : [];
    const byKey = new Map(
      prev.map((b) => [`${String(b?.noteId ?? "").trim()}:${String(b?.domain ?? "").trim()}`, b]),
    );
    const merged = [];
    for (const row of Array.isArray(cloudRows) ? cloudRows : []) {
      const noteId = String(row.note_id ?? "").trim();
      const domain = String(row.domain ?? "").trim();
      if (!noteId || !domain) continue;
      const local = byKey.get(`${noteId}:${domain}`);
      merged.push({
        syncId: String(row.sync_id ?? local?.syncId ?? "").trim(),
        noteId,
        pass: local?.pass ?? "",
        domain,
        requiresPass: false,
        noteTitle: String(row.note_title ?? local?.noteTitle ?? "").trim(),
        sourceBrowserId: String(row.source_browser_id ?? local?.sourceBrowserId ?? "").trim() || null,
        sourceLabel: String(row.source_label ?? local?.sourceLabel ?? "").trim() || null,
        ownerUserId: String(row.owner_user_id ?? row.user_id ?? local?.ownerUserId ?? "").trim() || null,
        ownerUserEmail: String(row.owner_email ?? local?.ownerUserEmail ?? "").trim() || null,
        accessRole: row.access_role === "member" ? "member" : "owner",
        canApply: row.can_apply !== false,
        canPublish: (row.can_publish ?? row.access_role !== "member") !== false,
        canManage: Boolean(row.can_manage ?? row.access_role !== "member"),
      });
    }
    const pullOkState = {
      at: new Date().toISOString(),
      ok: true,
      count: merged.length,
      source: `${source}:popup`,
      userId: auth.user_id ?? null,
      error: null,
    };
    lastRoutePullState = pullOkState;
    await chrome.storage.local.set({
      [STORAGE_BINDINGS]: merged,
      [STORAGE_LAST_ROUTE_PULL]: pullOkState,
    });
    await hydrateRoutesFromStorage();
    return { ok: true, count: merged.length };
  } catch (err) {
    const errMsg = formatSyncError(err);
    const pullErrState = {
      at: new Date().toISOString(),
      ok: false,
      count: 0,
      source: "direct:popup",
      userId: rawAuth?.user_id ?? null,
      error: errMsg,
    };
    lastRoutePullState = pullErrState;
    await chrome.storage.local.set({ [STORAGE_LAST_ROUTE_PULL]: pullErrState }).catch(() => null);
    renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    return { ok: false, error: errMsg };
  }
}

async function signInDirectInPopupFallback(login, password, mode = "signin") {
  const { identity, data, dataError, dataPending } = await signInWorkspaceDual(login, password, mode);
  lastBindings = [];
  lastBindingStatus = {};
  lastVaultOnServer = {};
  lastNoteSyncedAtByNoteId = {};
  lastRouteUserActivityByKey = {};
  lastRoutePullState = null;
  selectedNoteId = null;
  selectedNoteIds.clear();
  currentDataUserId = data?.user_id || "";
  if (!data) {
    await chrome.storage.local.remove([
      STORAGE_AUTH,
      STORAGE_BINDINGS,
      STORAGE_BINDING_STATUS,
      STORAGE_SELECTED_BINDING,
      STORAGE_LAST_ROUTE_PULL,
    ]);
  } else {
    await chrome.storage.local.remove([
      STORAGE_BINDINGS,
      STORAGE_BINDING_STATUS,
      STORAGE_SELECTED_BINDING,
      STORAGE_LAST_ROUTE_PULL,
    ]);
  }
  const writes = { [STORAGE_IDENTITY]: identity };
  if (data) writes[STORAGE_AUTH] = data;
  await chrome.storage.local.set(writes);
  applyIdentitySession(identity, data);
  renderBindingsTable([], {}, {});

  void resolveHubUserModalProfile(identity, data)
    .then(async (profile) => {
      if (!profile) return;
      const nextIdentity = mergeResolvedProfileIntoSession(identity, profile);
      const nextWrites = { [STORAGE_IDENTITY]: nextIdentity };
      if (data) {
        nextWrites[STORAGE_AUTH] = mergeResolvedProfileIntoSession(data, profile);
      }
      await chrome.storage.local.set(nextWrites);
      applyIdentitySession(nextIdentity, nextWrites[STORAGE_AUTH] || data);
    })
    .catch(() => null);

  if (dataPending) {
    const trackedPending = dataPending
      .then(async ({ session: pendingData, error: pendingError }) => {
        if (!pendingData) {
          const errMsg = pendingError || "Data Box session failed — re-link or sign in again.";
          const pullErrState = {
            at: new Date().toISOString(),
            ok: false,
            count: 0,
            source: "auth:dataPending",
            userId: null,
            error: errMsg,
          };
          lastRoutePullState = pullErrState;
          await chrome.storage.local.set({ [STORAGE_LAST_ROUTE_PULL]: pullErrState }).catch(() => null);
          renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
          if (pendingError) showToast(formatAuthGateError(pendingError), "warn", 6000);
          return { session: null, error: pendingError };
        }
        currentDataUserId = pendingData.user_id || "";
        await chrome.storage.local.set({ [STORAGE_AUTH]: pendingData });
        applyIdentitySession(identity, pendingData);
        await pullCloudRoutesDirectFromPopup(pendingData);
        const pendingProfile = await resolveHubUserModalProfile(identity, pendingData).catch(() => null);
        if (pendingProfile) {
          const storedData = mergeResolvedProfileIntoSession(pendingData, pendingProfile);
          await chrome.storage.local.set({ [STORAGE_AUTH]: storedData });
          applyIdentitySession(identity, storedData);
        }
        return { session: pendingData, error: null };
      })
      .catch(() => ({ session: null, error: null }))
      .finally(() => {
        if (directDataPendingPromise === trackedPending) {
          directDataPendingPromise = null;
        }
      });
    directDataPendingPromise = trackedPending;
  } else {
    directDataPendingPromise = null;
    if (data) void pullCloudRoutesDirectFromPopup(data);
  }

  return {
    ok: true,
    directFallback: true,
    userEmail:
      identity.user_email_label || hubDisplayEmail({ authEmail: identity.user_email }) || "",
    userLoginId: identity.user_login_id || null,
    userDisplayLabel:
      identity.user_display_label ||
      identity.user_login_id ||
      identity.user_email_label ||
      hubDisplayEmail({ authEmail: identity.user_email }) ||
      "",
    userId: identity.user_id,
    warning: data || (dataPending && !dataError)
      ? null
      : dataError ||
        "Signed in on Tool Hub. Cookie cloud sync needs Data Box when the project is active.",
  };
}

async function hydrateSessionFromStorage() {
  const items = await chrome.storage.local.get([STORAGE_IDENTITY, STORAGE_AUTH]);
  let identity = items?.[STORAGE_IDENTITY] ?? null;
  let auth = items?.[STORAGE_AUTH] ?? null;
  if (applyIdentitySession(identity, auth)) return true;
  const canRefreshIdentity = Boolean(identity?.refresh_token && isJwtExpired(identity));
  const canRefreshAuth = Boolean(auth?.refresh_token && isJwtExpired(auth));
  if (!canRefreshIdentity && !canRefreshAuth) return false;
  if (canRefreshIdentity) {
    identity = await refreshAuthIfNeeded(identity, STORAGE_IDENTITY);
  }
  if (canRefreshAuth) {
    auth = await refreshAuthIfNeeded(auth, STORAGE_AUTH);
  }
  return applyIdentitySession(identity, auth);
}

function hydrateRoutesFromStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(
      [STORAGE_BINDINGS, STORAGE_BINDING_STATUS, STORAGE_SELECTED_BINDING, STORAGE_LAST_ROUTE_PULL],
      (items) => {
        const list = Array.isArray(items?.[STORAGE_BINDINGS]) ? items[STORAGE_BINDINGS] : [];
        lastBindings = list;
        if (items?.[STORAGE_LAST_ROUTE_PULL] !== undefined) {
          lastRoutePullState = items[STORAGE_LAST_ROUTE_PULL] ?? null;
        }
        lastBindingStatus =
          items?.[STORAGE_BINDING_STATUS] && typeof items[STORAGE_BINDING_STATUS] === "object"
            ? items[STORAGE_BINDING_STATUS]
            : {};
        if (items?.[STORAGE_SELECTED_BINDING] !== undefined) {
          selectedNoteId = items[STORAGE_SELECTED_BINDING] || null;
        }
        renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
        if (list.length) {
          void hydrateCloudVaultStatusDirect(list)
            .then((cloud) => {
              if (cloud.browserId) currentBrowserId = cloud.browserId;
              if (cloud.vaultOnServer && Object.keys(cloud.vaultOnServer).length) {
                lastVaultOnServer = cloud.vaultOnServer;
              }
              if (cloud.noteSyncedAtByNoteId && Object.keys(cloud.noteSyncedAtByNoteId).length) {
                lastNoteSyncedAtByNoteId = cloud.noteSyncedAtByNoteId;
              }
              if (cloud.routeUserActivityByKey && Object.keys(cloud.routeUserActivityByKey).length) {
                lastRouteUserActivityByKey = cloud.routeUserActivityByKey;
              }
              if (cloud.bindingStatus && typeof cloud.bindingStatus === "object") {
                lastBindingStatus = cloud.bindingStatus;
              }
              renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
            })
            .catch(() => null);
        }
        resolve(list.length > 0);
      },
    );
  });
}

function maybePromptLoginOnLoad(ready) {
  if (ready) {
    initialAuthPromptDone = true;
    return;
  }
  if (activeNavTab === "cookie") {
    return;
  }
  if (!isLoginModalOpen()) {
    initialAuthPromptDone = true;
    void showLoginModal();
  }
}

function ensureSessionReady() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "GET_STATUS", light: true }, (data) => {
      if (chrome.runtime.lastError) {
        if (isAuthTransportError(chrome.runtime.lastError.message)) {
          setDirectModeActive(true);
          void hydrateSessionFromStorage().then((ready) => resolve(ready || sessionReadyCache));
          return;
        }
        resolve(false);
        return;
      }
      setDirectModeActive(false);
      if (data?.sessionReady) sessionReadyCache = true;
      if (data) applyHeaderUserFromStatus(data);
      resolve(Boolean(data?.sessionReady) || sessionReadyCache);
    });
  });
}

/** Prompt sign-in inside extension when Tool session is missing. */
async function ensureSessionOrLogin() {
  if (await ensureSessionReady()) return true;
  const ok = await showLoginModal();
  if (!ok) {
    showToast("Sign in required to sync.", "warn", 4000);
    return false;
  }
  return ensureSessionReady();
}

function runSyncNowForBinding(binding) {
  if (!binding) {
    showToast("Select a route first.", "warn");
    return;
  }
  const syncInfo = bindingSyncBlockInfo(binding);
  if (!syncInfo.canSync) {
    showToast(syncInfo.reason || "This route only allows loading cookies.", "warn", 6500);
    return;
  }
  setSelectedNoteId(binding.noteId);

  const finishSyncUi = (res) => {
    if (res?.ok) {
      const syncedN = res.syncedCount ?? (typeof res.ok === "number" ? res.ok : 1);
      const totalN = res.total ?? 1;
      if (res.warning) showToast(res.warning, "warn", 9000);
      else if (res.partial) showToast(res.warning || "Partial sync — check vault.", "warn", 7000);
      else showToast(`Synced ${syncedN}/${totalN} route(s).`, "success");
      pushTabActivity(`Sync ${binding.noteTitle || binding.domain || "route"}`);
    } else {
      showToast(res?.error || res?.reason || "Sync failed", "error", 8000);
      pushTabActivity(`Sync failed: ${res?.error || res?.reason || "unknown"}`);
    }
    refresh();
  };

  void ensureSessionOrLogin().then((ready) => {
    if (!ready) return;
    const sendSync = (attempt) => {
      chrome.runtime.sendMessage(
        { type: "SYNC_NOW", bindingKey: bindingRouteKey(binding), binding },
        (res) => {
          const err = chrome.runtime.lastError?.message;
          if (err) {
            if (attempt < 1 && isAuthTransportError(err)) {
              window.setTimeout(() => sendSync(attempt + 1), 250);
              return;
            }
            if (isAuthTransportError(err)) {
              setDirectModeActive(true);
              void syncBindingDirectFromPopup(binding).then(finishSyncUi);
              return;
            }
            finishSyncUi({ ok: false, error: err });
            return;
          }
          if (!res) {
            setDirectModeActive(true);
            void syncBindingDirectFromPopup(binding).then(finishSyncUi);
            return;
          }
          finishSyncUi(res);
        },
      );
    };

    chrome.runtime.sendMessage({ type: "REFRESH_SESSION" }, () => {
      const refreshErr = chrome.runtime.lastError?.message;
      if (refreshErr && isAuthTransportError(refreshErr)) {
        setDirectModeActive(true);
        void syncBindingDirectFromPopup(binding).then(finishSyncUi);
        return;
      }
      sendSync(0);
    });
  });
}

let lastLiveTelemetryByNoteId = {};
const reprobeStateByNoteId = new Map();
const reprobeClearTimers = new Map();

function normalizeNoteKey(noteId) {
  return String(noteId || "").trim().toLowerCase();
}

function formatLiveTelemetrySummary(row) {
  if (!row) return "";
  const parts = [row.live ? "Live" : "Expired"];
  if (row.planType) parts.push(row.planType);
  if (typeof row.credits === "number" && Number.isFinite(row.credits)) {
    parts.push(`${row.credits} credits`);
  }
  if (!row.live && row.reason) parts.push(row.reason);
  return parts.join(" · ");
}

function setReprobeRouteState(noteKey, state) {
  if (!noteKey) return;
  const existingTimer = reprobeClearTimers.get(noteKey);
  if (existingTimer) {
    window.clearTimeout(existingTimer);
    reprobeClearTimers.delete(noteKey);
  }
  if (!state) {
    reprobeStateByNoteId.delete(noteKey);
  } else {
    reprobeStateByNoteId.set(noteKey, state);
  }
  if (lastBindings?.length) {
    renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
  }
}

async function runReprobeForBinding(binding) {
  const noteKey = normalizeNoteKey(binding?.noteId);
  if (!noteKey) {
    showToast("Route note ID missing.", "warn");
    return;
  }
  const activeState = reprobeStateByNoteId.get(noteKey);
  if (activeState && (activeState.phase === "queuing" || activeState.phase === "probing")) {
    return;
  }
  const ready = await ensureSessionOrLogin();
  if (!ready) return;

  const label = binding.noteTitle || binding.domain || "route";
  setReprobeRouteState(noteKey, {
    phase: "queuing",
    label: "Queuing",
    title: `Queuing live re-probe for ${label}...`,
  });

  try {
    const { auth } = await readDirectPopupAuth();
    let baselineVerifiedAt = lastLiveTelemetryByNoteId[noteKey]?.verifiedAt ?? null;
    if (!baselineVerifiedAt) {
      try {
        const snap = await fetchLiveTelemetryAccessible(auth, [noteKey]);
        const existing = snap.byNoteId?.[noteKey] || null;
        if (existing) {
          lastLiveTelemetryByNoteId[noteKey] = existing;
          baselineVerifiedAt = existing.verifiedAt || null;
        }
      } catch {
        // Proceed without baseline if telemetry snapshot fails.
      }
    }

    const res = await requestRoutesReprobe(auth, [
      { noteId: binding.noteId, domain: binding.domain },
    ]);
    setReprobeRouteState(noteKey, {
      phase: "probing",
      label: "Probing",
      title: `Waiting for live session & quota update (${label})...`,
    });
    if (res.queued > 0) {
      showToast(`Queued live re-probe for ${label}...`, "info", 3500);
      pushTabActivity(`Re-probe queued ${label}`);
    } else {
      showToast(`Re-probe already pending for ${label}, polling status...`, "info", 3500);
    }

    const pollRes = await pollRouteLiveTelemetryChange(auth, noteKey, {
      baselineVerifiedAt,
      timeoutMs: 18000,
      intervalMs: 1500,
    });
    if (pollRes.updated && pollRes.telemetry) {
      const telemetry = pollRes.telemetry;
      lastLiveTelemetryByNoteId[noteKey] = telemetry;
      const summary = formatLiveTelemetrySummary(telemetry);
      setReprobeRouteState(noteKey, {
        phase: telemetry.live ? "live" : "expired",
        label: telemetry.live ? "Live" : "Expired",
        title: `${summary}${telemetry.verifiedAt ? ` (${telemetry.verifiedAt})` : ""}`,
        verifiedAt: telemetry.verifiedAt || null,
      });
      showToast(`${label}: ${summary}`, telemetry.live ? "success" : "warn", 5500);
      pushTabActivity(`Re-probe ${label}: ${summary}`);
      refresh(null, { light: true });
      const clearTimer = window.setTimeout(() => {
        if (reprobeStateByNoteId.get(noteKey)?.verifiedAt === (telemetry.verifiedAt || null)) {
          setReprobeRouteState(noteKey, null);
        }
      }, 5000);
      reprobeClearTimers.set(noteKey, clearTimer);
    } else {
      setReprobeRouteState(noteKey, null);
      showToast(`Re-probe queued for ${label}; check P0020 or refresh shortly.`, "info", 4500);
      refresh(null, { light: true });
    }
  } catch (err) {
    setReprobeRouteState(noteKey, null);
    const msg = formatSyncError(err);
    showToast(msg || "Failed to queue live re-probe.", "error", 7000);
    pushTabActivity(`Re-probe failed: ${msg || "unknown"}`);
  }
}

function sendRuntimeMessageAsync(payload) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(payload, (res) => {
      const err = chrome.runtime.lastError?.message || null;
      resolve({ res: res ?? null, err });
    });
  });
}

async function runBulkSyncSelectedRoutes() {
  if (bulkRouteOpInFlight) return;
  const selected = selectedRouteBindings();
  const targets = selected.filter((b) => bindingSyncBlockInfo(b).canSync);
  if (!targets.length) {
    const loggedOutBlocked = selected.find((b) => bindingSyncBlockInfo(b).tabLoggedOut);
    if (loggedOutBlocked) {
      showToast(bindingSyncBlockInfo(loggedOutBlocked).reason, "warn", 6500);
    } else {
      showToast("Select one or more writable routes to sync.", "warn");
    }
    return;
  }
  const ready = await ensureSessionReady();
  if (!ready) return;

  bulkRouteOpInFlight = true;
  syncRouteToolbarUi();
  showToast(`Syncing ${targets.length} selected route(s)...`, "info", 4000);

  try {
    let summary = null;
    if (swDirectModeActive) {
      summary = await syncMultipleBindingsDirectFromPopup(targets);
    } else {
      const refreshPing = await sendRuntimeMessageAsync({ type: "REFRESH_SESSION" });
      if (refreshPing.err && isAuthTransportError(refreshPing.err)) {
        setDirectModeActive(true);
        summary = await syncMultipleBindingsDirectFromPopup(targets);
      } else {
        let okCount = 0;
        let skippedCount = 0;
        let failCount = 0;
        const warnings = [];
        const errors = [];
        for (let i = 0; i < targets.length; i += 1) {
          const b = targets[i];
          const { res, err } = await sendRuntimeMessageAsync({
            type: "SYNC_NOW",
            noteId: b.noteId,
            bindingKey: bindingKey(b),
            binding: b,
          });
          if ((err && isAuthTransportError(err)) || (!err && !res)) {
            setDirectModeActive(true);
            const rest = await syncMultipleBindingsDirectFromPopup(targets.slice(i));
            okCount += Number(rest.syncedCount || 0);
            skippedCount += Number(rest.skippedCount || 0);
            failCount += Number(rest.failCount || 0);
            if (rest.warning) warnings.push(rest.warning);
            if (rest.error) errors.push(rest.error);
            break;
          }
          if (!err && res?.ok) {
            setDirectModeActive(false);
            if (res.partial && res.warning && /Guard:|Skipped/i.test(res.warning)) {
              skippedCount += 1;
            } else {
              okCount += 1;
            }
            if (res.warning) warnings.push(`${b.noteTitle || b.domain}: ${res.warning}`);
          } else {
            failCount += 1;
            errors.push(`${b.noteTitle || b.domain}: ${err || res?.error || "Sync failed"}`);
          }
        }
        const warningText = [...warnings, ...errors].slice(0, 3).join(" · ") || null;
        summary = {
          ok: okCount > 0 || (skippedCount > 0 && failCount === 0),
          syncedCount: okCount,
          skippedCount,
          failCount,
          total: targets.length,
          partial: failCount > 0 || skippedCount > 0 || warnings.length > 0,
          warning: warningText,
          error: okCount === 0 && skippedCount === 0 ? errors[0] || "Bulk sync failed." : null,
        };
      }
    }

    if (summary?.ok) {
      if (summary.partial && summary.warning) {
        showToast(
          `Synced ${summary.syncedCount}/${summary.total} route(s) · ${summary.warning}`,
          "warn",
          8000,
        );
      } else {
        showToast(`Synced ${summary.syncedCount}/${summary.total} route(s).`, "success");
      }
      pushTabActivity(`Bulk synced ${summary.syncedCount}/${summary.total} route(s)`);
    } else {
      showToast(summary?.error || "Bulk sync failed.", "error", 9000);
      pushTabActivity(`Bulk sync failed: ${summary?.error || "unknown"}`);
    }
  } finally {
    bulkRouteOpInFlight = false;
    syncRouteToolbarUi();
    refresh();
  }
}

async function runBulkLoadSelectedRoutes() {
  if (bulkRouteOpInFlight) return;
  const targets = selectedRouteBindings();
  if (!targets.length) {
    showToast("Select one or more routes to load.", "warn");
    return;
  }
  const ready = await ensureSessionReady();
  if (!ready) return;

  bulkRouteOpInFlight = true;
  syncRouteToolbarUi();
  showToast(`Loading vaults for ${targets.length} selected route(s)...`, "info", 4000);

  try {
    let summary = null;
    if (swDirectModeActive) {
      summary = await applyMultipleVaultsDirectFromPopup(targets);
    } else {
      const refreshPing = await sendRuntimeMessageAsync({ type: "REFRESH_SESSION" });
      if (refreshPing.err && isAuthTransportError(refreshPing.err)) {
        setDirectModeActive(true);
        summary = await applyMultipleVaultsDirectFromPopup(targets);
      } else {
        let appliedRoutes = 0;
        let appliedCookies = 0;
        let failCount = 0;
        const warnings = [];
        const errors = [];
        for (let i = 0; i < targets.length; i += 1) {
          const b = targets[i];
          const { res, err } = await sendRuntimeMessageAsync({
            type: "APPLY_VAULT_NOW",
            noteId: b.noteId,
            bindingKey: bindingKey(b),
            binding: b,
            clearBeforeLoad: !(isGoogleDomain(b.domain) || isGoogleOsidAppDomain(b.domain)),
            openSite: false,
            refreshTab: true,
            confirmSession: false,
            vaultPassOverride: "",
          });
          if ((err && isAuthTransportError(err)) || (!err && !res)) {
            setDirectModeActive(true);
            const rest = await applyMultipleVaultsDirectFromPopup(targets.slice(i));
            appliedRoutes += Number(rest.appliedRoutes || 0);
            appliedCookies += Number(rest.appliedCookies || 0);
            failCount += Number(rest.failCount || 0);
            if (rest.warning) warnings.push(rest.warning);
            if (rest.error) errors.push(rest.error);
            break;
          }
          if (!err && res?.ok) {
            setDirectModeActive(false);
            appliedRoutes += 1;
            appliedCookies += Number(res.applied || 0);
            if (res.warning) warnings.push(`${b.noteTitle || b.domain}: ${res.warning}`);
          } else {
            failCount += 1;
            errors.push(`${b.noteTitle || b.domain}: ${err || res?.error || "Load failed"}`);
          }
        }
        const warningText = [...warnings, ...errors].slice(0, 3).join(" · ") || null;
        summary = {
          ok: appliedRoutes > 0,
          appliedRoutes,
          appliedCookies,
          failCount,
          total: targets.length,
          partial: failCount > 0 || warnings.length > 0,
          warning: warningText,
          error: appliedRoutes === 0 ? errors[0] || "Bulk load failed." : null,
        };
      }
    }

    if (summary?.ok) {
      if (summary.partial && summary.warning) {
        showToast(
          `Loaded ${summary.appliedRoutes}/${summary.total} route(s) (${summary.appliedCookies} cookies) · ${summary.warning}`,
          "warn",
          8000,
        );
      } else {
        showToast(
          `Loaded ${summary.appliedRoutes}/${summary.total} route(s) (${summary.appliedCookies} cookies).`,
          "success",
        );
      }
      pushTabActivity(`Bulk loaded ${summary.appliedRoutes}/${summary.total} route(s)`);
    } else {
      showToast(summary?.error || "Bulk load failed.", "error", 9000);
      pushTabActivity(`Bulk load failed: ${summary?.error || "unknown"}`);
    }
  } finally {
    bulkRouteOpInFlight = false;
    syncRouteToolbarUi();
    refresh();
  }
}

async function syncSingleBindingSmart(binding) {
  if (!swDirectModeActive) {
    const { res, err } = await sendRuntimeMessageAsync({
      type: "SYNC_NOW",
      noteId: binding.noteId,
      bindingKey: bindingKey(binding),
      binding,
    });
    if ((err && isAuthTransportError(err)) || (!err && !res)) {
      setDirectModeActive(true);
      return syncBindingDirectFromPopup(binding);
    }
    if (err) return { ok: false, error: err };
    setDirectModeActive(false);
    return res;
  }
  return syncBindingDirectFromPopup(binding);
}

function setNewRouteModalStatus(text = "", isError = false) {
  routeNewModalController?.setStatus(text, isError);
}

function closeNewRouteModal() {
  pendingNewRouteDraft = null;
  pendingNewRouteAuth = null;
  routeNewModalController?.close();
}

routeNewModalController = mountHubExtensionNewRouteModal(routeNewModalEl, {
  onClose: () => {
    pendingNewRouteDraft = null;
    pendingNewRouteAuth = null;
  },
  onSubmit: ({ title, domain }) => {
    void runSubmitNewRouteModal(title, domain);
  },
});

async function openNewRouteModalFromActiveSession() {
  if (createSessionRouteInFlight || bulkRouteOpInFlight) return;
  const ready = await ensureSessionOrLogin();
  if (!ready) return;

  createSessionRouteInFlight = true;
  syncRouteToolbarUi();

  try {
    let { auth } = await readDirectPopupAuth();
    if (!auth?.supabase_url || !auth?.access_token) {
      await sendRuntimeMessageAsync({ type: "REFRESH_SESSION" });
      ({ auth } = await readDirectPopupAuth());
    }
    if (!auth?.supabase_url || !auth?.access_token) {
      showToast(
        "Data Box cloud session is missing. Sign out and sign in again to create routes.",
        "error",
        6000,
      );
      return;
    }

    if (!lastBindings.length) {
      const cached = await chrome.storage.local.get(STORAGE_BINDINGS).catch(() => ({}));
      if (Array.isArray(cached?.[STORAGE_BINDINGS]) && cached[STORAGE_BINDINGS].length) {
        lastBindings = cached[STORAGE_BINDINGS];
      }
    }

    const draft = await prepareActiveSessionRouteDraft({
      auth: { ...auth, user_role: auth.user_role || currentUserRole },
      bindings: lastBindings,
      bindingStatus: lastBindingStatus,
      canSyncFn: (b) => bindingRoleInfo(b).canSync,
      brandRegistry: COOKIE_BRAND_ICON_REGISTRY,
    });

    if (!draft?.ok) {
      showToast(draft?.error || "Unable to inspect active tab for new route.", "error", 6500);
      pushTabActivity(`New route check failed: ${draft?.error || "unknown"}`);
      return;
    }

    pendingNewRouteDraft = draft;
    pendingNewRouteAuth = auth;
    const parts = [
      draft.platformLabel || draft.host || "Site",
      `${draft.cookieCount ?? 0} cookies`,
    ];
    if (draft.accountIdentity) parts.push(draft.accountIdentity);
    if (draft.existingBinding) {
      parts.push("Matches existing route — Save updates & syncs");
    } else {
      parts.push("Click Save to create & sync");
    }
    routeNewModalController?.open({
      heading: draft.existingBinding ? "Update Existing Cloud Route" : "New Cloud Route",
      detectedMeta: parts.join(" · "),
      isExistingMatch: Boolean(draft.existingBinding),
      title: draft.noteTitle || "",
      domain: draft.canonicalDomain || "",
    });
  } finally {
    createSessionRouteInFlight = false;
    syncRouteToolbarUi();
  }
}

async function runSubmitNewRouteModal(rawTitle, rawDomain) {
  if (!pendingNewRouteDraft || !pendingNewRouteAuth || createSessionRouteInFlight) return;
  const editedTitle = String(rawTitle ?? "").trim();
  const editedDomain = String(rawDomain ?? "").trim();
  if (!editedTitle) {
    setNewRouteModalStatus("Enter a route title before saving.", true);
    document.getElementById("route-new-title-input")?.focus();
    return;
  }
  if (!editedDomain) {
    setNewRouteModalStatus("Enter a target domain (e.g. .flow.google.com).", true);
    document.getElementById("route-new-domain-input")?.focus();
    return;
  }

  createSessionRouteInFlight = true;
  syncRouteToolbarUi();
  routeNewModalController?.setBusy(true);
  setNewRouteModalStatus("Saving route & syncing cookies to Cloud Vault...");

  try {
    const res = await saveActiveSessionRouteDraft({
      auth: { ...pendingNewRouteAuth, user_role: pendingNewRouteAuth.user_role || currentUserRole },
      draft: pendingNewRouteDraft,
      noteTitleOverride: editedTitle,
      domainOverride: editedDomain,
      syncBindingFn: async (targetBinding) => {
        const existsIdx = lastBindings.findIndex(
          (b) => b.noteId === targetBinding.noteId && b.domain === targetBinding.domain,
        );
        if (existsIdx < 0) {
          lastBindings = [targetBinding, ...lastBindings];
        } else {
          lastBindings = [
            targetBinding,
            ...lastBindings.filter((_, idx) => idx !== existsIdx),
          ];
        }
        await chrome.storage.local
          .set({
            [STORAGE_BINDINGS]: lastBindings,
            [STORAGE_SELECTED_BINDING]: targetBinding.noteId,
          })
          .catch(() => null);
        return syncSingleBindingSmart(targetBinding);
      },
    });

    if (!res?.ok) {
      routeNewModalController?.setBusy(false);
      setNewRouteModalStatus(res?.error || "Unable to save cloud route.", true);
      pushTabActivity(`New route failed: ${res?.error || "unknown"}`);
      return;
    }

    closeNewRouteModal();
    const createdBinding = res.binding;
    resetAllRouteFilters();
    if (createdBinding?.noteId) {
      selectedNoteIds = new Set([createdBinding.noteId]);
      setPrimarySelectedNoteId(createdBinding.noteId);
    }
    await hydrateRoutesFromStorage();
    void refreshCurrentSiteBar();

    const syncOk = res.syncResult?.ok !== false;
    const syncWarn = res.syncResult?.warning || (!syncOk ? res.syncResult?.error : "");
    const actionLabel = res.created ? "Created & synced" : "Synced existing route";
    if (!syncOk) {
      showToast(
        `Created route "${res.noteTitle}", but vault sync reported: ${syncWarn || "check cookies"}`,
        "warn",
        7500,
      );
    } else if (syncWarn) {
      showToast(`${actionLabel} "${res.noteTitle}" · ${syncWarn}`, "warn", 6500);
    } else {
      showToast(`${actionLabel} "${res.noteTitle}" (${res.cookieCount} cookies).`, "success", 5000);
    }
    pushTabActivity(`${actionLabel}: ${res.noteTitle}`);
    refresh(null, { requestTool: false, light: true });
  } finally {
    createSessionRouteInFlight = false;
    routeNewModalController?.setBusy(false);
    syncRouteToolbarUi();
  }
}

function openSiteForDomain(domain) {
  if (!domain) return;
  chrome.runtime.sendMessage({ type: "OPEN_BINDING_SITE", domain }, (res) => {
    const err = chrome.runtime.lastError?.message;
    if (!err && res?.ok) {
      showToast("Opened site — sign in if needed, then click Sync.", "info");
      return;
    }
    if ((err && isAuthTransportError(err)) || !res) {
      chrome.tabs
        .create({ url: siteUrlForDomain(domain), active: true })
        .then(() => showToast("Opened site — sign in if needed, then click Sync.", "info"))
        .catch((tabErr) => showToast(String(tabErr), "error"));
      return;
    }
    showToast(err || res?.error || "Unable to open site.", "error");
  });
}

const COOKIE_FILTER_DEFS = {
  platform: {
    label: "Platform",
    triggerEmoji: "🧩",
    searchPlaceholder: "Search platform...",
    options: [],
  },
  tab: {
    label: "Status",
    triggerEmoji: "🚦",
    searchPlaceholder: "Search status or scope...",
    options: [
      { value: "active", label: "Active Tab", emoji: "🟢" },
      { value: "open", label: "Open Tab", emoji: "📑" },
      { value: "jar", label: "Stored Jar", emoji: "🗄️" },
      { value: "signed-in", label: "Signed-in Session", emoji: "🔐" },
      { value: "multi", label: "Multi-Domain SSO", emoji: "🔗\uFE0F" },
      { value: "httponly", label: "Has HttpOnly", emoji: "🔒" },
      { value: "empty", label: "Clean (0)", emoji: "⭕" },
    ],
  },
  sso: {
    label: "Scope",
    triggerEmoji: "🔗\uFE0F",
    searchPlaceholder: "Search SSO scope...",
    options: [
      { value: "multi", label: "Multi-Domain SSO", emoji: "🔗\uFE0F" },
      { value: "single", label: "Single Domain", emoji: "📄" },
    ],
  },
  cookies: {
    label: "Cookies",
    triggerEmoji: "🍪",
    searchPlaceholder: "Search cookie state...",
    options: [
      { value: "signed-in", label: "Signed-in Session", emoji: "🟢" },
      { value: "has-cookies", label: "Has Cookies (>0)", emoji: "🍪" },
      { value: "empty", label: "Clean (0)", emoji: "⭕" },
      { value: "httponly", label: "Has HttpOnly", emoji: "🔒" },
      { value: "chips", label: "Has CHIPS", emoji: "🧩" },
    ],
  },
};

function buildCookiePlatformOptions(sites) {
  const keys = new Set();
  for (const s of sites || []) {
    if (s?.domain) keys.add(platformKeyForDomain(s.domain));
  }
  return Array.from(keys)
    .map((key) => platformOptionForKey(key))
    .sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
}

function syncCookieDynamicFilterOptions(sites) {
  const nextPlatforms = buildCookiePlatformOptions(sites);
  const def = COOKIE_FILTER_DEFS.platform;
  def.options = nextPlatforms;
  if (cookieFilters.platform !== "all") {
    const valid = new Set(nextPlatforms.map((o) => o.value));
    if (!valid.has(cookieFilters.platform)) cookieFilters.platform = "all";
  }
}

function activeCookieFilterCount() {
  let n = cookieFilters.query.trim() ? 1 : 0;
  if (cookieFilters.platform !== "all") n += 1;
  if (cookieFilters.tab !== "all") n += 1;
  if (cookieFilters.sso !== "all") n += 1;
  if (cookieFilters.cookies !== "all") n += 1;
  return n;
}

function hasActiveCookieFilters() {
  return activeCookieFilterCount() > 0;
}

function cookieSiteMatchesFilters(site) {
  if (cookieFilters.platform !== "all" && platformKeyForDomain(site.domain) !== cookieFilters.platform) {
    return false;
  }
  if (cookieFilters.tab !== "all") {
    if (cookieFilters.tab === "active" && !site.isActiveTab) return false;
    if (cookieFilters.tab === "open" && !site.isOpenTab) return false;
    if (cookieFilters.tab === "jar" && site.isOpenTab) return false;
    if (cookieFilters.tab === "signed-in" && !site.isAuthenticated) return false;
    if (cookieFilters.tab === "multi" && !site.isMultiSso) return false;
    if (cookieFilters.tab === "httponly" && site.httpOnlyCount <= 0) return false;
    if (cookieFilters.tab === "empty" && site.cookieCount > 0) return false;
  }
  if (cookieFilters.sso !== "all") {
    if (cookieFilters.sso === "multi" && !site.isMultiSso) return false;
    if (cookieFilters.sso === "single" && site.isMultiSso) return false;
  }
  if (cookieFilters.cookies !== "all") {
    if (cookieFilters.cookies === "signed-in" && !site.isAuthenticated) return false;
    if (cookieFilters.cookies === "has-cookies" && site.cookieCount <= 0) return false;
    if (cookieFilters.cookies === "empty" && site.cookieCount > 0) return false;
    if (cookieFilters.cookies === "httponly" && site.httpOnlyCount <= 0) return false;
    if (cookieFilters.cookies === "chips" && site.chipsCount <= 0) return false;
  }
  const q = cookieFilters.query.trim().toLowerCase();
  if (!q) return true;
  const hay = [
    site.domain,
    site.displayDomain,
    site.familyLabel,
    site.sessionHint,
    site.openTabTitle,
    ...(site.scopes || []),
    ...(site.cookieNames || []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

function updateCookieJarPager(totalItems) {
  if (!cookieJarPagerEl) return;
  const pageCount = Math.max(1, Math.ceil(totalItems / MAX_VISIBLE_COOKIE_ROWS));
  if (cookieJarPageIndex >= pageCount) cookieJarPageIndex = Math.max(0, pageCount - 1);
  const startIdx = totalItems > 0 ? cookieJarPageIndex * MAX_VISIBLE_COOKIE_ROWS + 1 : 0;
  const endIdx = Math.min(totalItems, (cookieJarPageIndex + 1) * MAX_VISIBLE_COOKIE_ROWS);
  const pagerProps = {
    pageIndex: cookieJarPageIndex,
    totalPages: pageCount,
    rangeStart: startIdx,
    rangeEnd: endIdx,
    totalCount: totalItems,
    pageSize: MAX_VISIBLE_COOKIE_ROWS,
    ariaLabel: "Cookie pages",
    prevButtonId: "cookie-page-prev",
    nextButtonId: "cookie-page-next",
    labelElementId: "cookie-page-label",
    onPrev: () => {
      if (cookieJarPageIndex <= 0) return;
      cookieJarPageIndex -= 1;
      renderCookieJarTable();
    },
    onNext: () => {
      if (cookieJarPageIndex >= pageCount - 1) return;
      cookieJarPageIndex += 1;
      renderCookieJarTable();
    },
    onGoPage: (nextIdx) => {
      cookieJarPageIndex = Math.max(0, Math.min(pageCount - 1, nextIdx));
      renderCookieJarTable();
    },
  };
  if (!cookiePagerController) {
    cookiePagerController = mountHubExtensionTablePager(cookieJarPagerEl, pagerProps);
  } else {
    cookiePagerController.update(pagerProps);
  }
}

function formatSiteMaxExpiryLabel(site) {
  if (!site.cookieCount) return "—";
  const expirySec =
    typeof site.effectiveExpirySec === "number"
      ? site.effectiveExpirySec
      : site.maxExpirySec;
  if (typeof expirySec !== "number") return "Session";
  const ms = expirySec * 1000;
  const diffHours = Math.round((ms - Date.now()) / (1000 * 60 * 60));
  if (diffHours <= 0) return "Expired";
  if (diffHours < 48) return `${diffHours}h`;
  const diffDays = Math.round(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d`;
  if (diffDays < 365) return `${Math.round(diffDays / 30)}mo`;
  return `${(diffDays / 365).toFixed(1)}y`;
}

function formatSiteExpiryTitle(site) {
  if (!site.cookieCount) return "No cookies stored";
  const parts = [];
  if (typeof site.authExpirySec === "number") {
    parts.push(`Auth / HttpOnly expires: ${new Date(site.authExpirySec * 1000).toLocaleString()}`);
  }
  if (typeof site.maxExpirySec === "number") {
    parts.push(`Max cookie expires: ${new Date(site.maxExpirySec * 1000).toLocaleString()}`);
  }
  if (site.sessionCount > 0) {
    parts.push(`${site.sessionCount} session cookie(s) (clear on browser exit)`);
  }
  return parts.join(" · ") || "Session cookies only";
}

function formatCompactSsoScopeLabel(site) {
  if (!site.isMultiSso) return "Single";
  const raw = String(site.familyLabel || "")
    .replace(/\s+SSO$/i, "")
    .trim();
  if (!raw) return `${site.scopes.length} SSO`;
  if (/outlook|microsoft|live/i.test(raw)) return "Microsoft";
  if (/claude|anthropic/i.test(raw)) return "Claude";
  if (/chatgpt|openai/i.test(raw)) return "OpenAI";
  if (/facebook|meta/i.test(raw)) return "Meta";
  if (/twitter|\bx\b/i.test(raw)) return "X / Twitter";
  const firstSegment = raw.split(/\s*\/\s*/)[0].trim();
  return firstSegment.length <= 10 ? firstSegment : `${site.scopes.length} SSO`;
}

function cookieSiteStatusDisplay(site) {
  if (site.isActiveTab) {
    return { label: "Active", tone: "ok", icon: "check", title: `Currently active tab (${site.domain})` };
  }
  if (site.isOpenTab) {
    return { label: "Open", tone: "ready", icon: "route", title: `Open in ${site.openTabCount || 1} browser tab(s)` };
  }
  if (site.cookieCount > 0) {
    return { label: "Stored", tone: "warn", icon: "vault", title: `${site.cookieCount} cookie(s) stored in browser jar` };
  }
  return { label: "Clean", tone: "pending", icon: "clock", title: "0 cookies stored" };
}

function buildCookieFilterBarProps() {
  const selCount = selectedCookieSites.size;
  const activeFilterN = activeCookieFilterCount();
  return {
    search: {
      id: "cookie-jar-search",
      clearId: "cookie-jar-search-clear",
      kbdId: "cookie-jar-search-kbd",
      placeholder: "Search sites by domain, SSO family, cookie name...",
      value: cookieFilters.query,
      onChange: (next) => {
        cookieFilters.query = next || "";
        cookieJarPageIndex = 0;
        renderCookieJarTable();
      },
    },
    selectionBadge: {
      id: "cookie-bulk-selection-badge",
      selectedCount: selCount,
    },
    resultCount: {
      id: "cookie-jar-count",
      textId: "cookie-jar-count-text",
      iconName: "cookie",
      shown: lastCookieShownCount,
      total: lastCookieTotalCount,
      unitLabel: "sites",
    },
    filters: [
      { key: "platform", attrName: "data-cookie-filter", extraClassName: "cookie-filter-dd", ...COOKIE_FILTER_DEFS.platform },
      { key: "tab", attrName: "data-cookie-filter", extraClassName: "cookie-filter-dd", ...COOKIE_FILTER_DEFS.tab },
      { key: "sso", attrName: "data-cookie-filter", extraClassName: "cookie-filter-dd", hidden: true, ...COOKIE_FILTER_DEFS.sso },
      { key: "cookies", attrName: "data-cookie-filter", extraClassName: "cookie-filter-dd", hidden: true, ...COOKIE_FILTER_DEFS.cookies },
    ],
    filterValues: { ...cookieFilters },
    onFilterChange: (key, value) => {
      cookieFilters[key] = value || "all";
      cookieJarPageIndex = 0;
      renderCookieJarTable();
    },
    resetButton: {
      id: "cookie-filter-reset-btn",
      countId: "cookie-filter-reset-count",
      activeCount: activeFilterN,
      onReset: () => {
        cookieFilters.query = "";
        cookieFilters.platform = "all";
        cookieFilters.tab = "all";
        cookieFilters.sso = "all";
        cookieFilters.cookies = "all";
        cookieJarPageIndex = 0;
        renderCookieJarTable();
      },
    },
    bulkToolbarAriaLabel: "Bulk site cookie actions",
    bulkActions: [
      {
        id: "cookie-bulk-import-btn",
        className: "cookie-bulk-btn cookie-bulk-btn--import",
        iconName: "save",
        label: "Import",
        title: "Import or update cookies from Cookie-Editor JSON or name=value header",
        onClick: () => {
          const firstSelected = selectedCookieSites.size === 1 ? [...selectedCookieSites][0] : "";
          openCookieImportModal(firstSelected || activeTabDetectedDomain);
        },
      },
      {
        id: "cookie-bulk-clear-selected-btn",
        labelId: "cookie-bulk-clear-selected-label",
        className: "cookie-bulk-btn cookie-bulk-btn--danger",
        iconName: "trash",
        label: `Clear (${selCount})`,
        disabled: clearSiteInFlight || selCount === 0,
        title: "Select one or more sites in the table to clear their cookies & web storage",
        onClick: () => {
          void runBulkClearSelectedSites();
        },
      },
      {
        id: "cookie-bulk-clear-active-btn",
        labelId: "cookie-bulk-clear-active-label",
        className: "cookie-bulk-btn cookie-bulk-btn--active",
        iconName: "bolt",
        label: activeTabDetectedDomain ? "Clear" : "Clear Active",
        disabled: clearSiteInFlight || !activeTabDetectedDomain,
        title: activeTabDetectedDomain
          ? `Clear all cookies & web storage for active tab (${activeTabDetectedDomain})`
          : "Open a web tab to clear its cookies",
        domainBadge: {
          id: "cookie-bulk-clear-active-domain",
          text: activeTabDetectedDomain || "",
          hidden: !activeTabDetectedDomain,
        },
        onClick: () => {
          void runClearSiteCookies(activeTabDetectedDomain);
        },
      },
    ],
  };
}

function syncCookieSelectAllAndBulkUi() {
  const props = buildCookieFilterBarProps();
  if (!cookieFilterBarController) {
    cookieFilterBarController = mountHubExtensionFilterBar(cookieFilterBarRootEl, props);
  } else {
    cookieFilterBarController.update(props);
  }
}

const COOKIE_JAR_TABLE_COLUMNS = [
  { key: "route", label: "Site", colClassName: "col-route", emoji: "🌐" },
  { key: "status", label: "Status", colClassName: "col-status", emoji: "🚦" },
  { key: "actions", label: "Actions", colClassName: "col-actions", emoji: "⚡" },
  { key: "cookies", label: "Cookies", colClassName: "col-cookies", emoji: "🍪" },
  { key: "sso", label: "Scope", colClassName: "col-sso", emoji: "🔗" },
  { key: "loaded", label: "Expires", colClassName: "col-loaded", emoji: "⏱️" },
];

function renderCookieJarTable() {
  if (!cookieJarTableWrapEl) return;
  syncCookieDynamicFilterOptions(cookieSiteItems);
  const filtered = cookieSiteItems.filter((site) => cookieSiteMatchesFilters(site));

  updateCookieJarPager(filtered.length);
  const start = cookieJarPageIndex * MAX_VISIBLE_COOKIE_ROWS;
  const visible = filtered.slice(start, start + MAX_VISIBLE_COOKIE_ROWS);
  visibleCookieSiteDomains = visible.map((s) => s.domain);

  renderHubResultCount(null, null, filtered.length, cookieSiteItems.length, "sites");
  syncCookieSelectAllAndBulkUi();

  const selectedVisible = visibleCookieSiteDomains.filter((d) => selectedCookieSites.has(d));
  const allSelected =
    visibleCookieSiteDomains.length > 0 && selectedVisible.length === visibleCookieSiteDomains.length;
  const indeterminate =
    selectedVisible.length > 0 && selectedVisible.length < visibleCookieSiteDomains.length;

  const tableRows = visible.map((site) => {
    const isSelected = selectedCookieSites.has(site.domain);
    const brand = siteIcon(site.domain);
    const dotTone = site.isActiveTab ? "source" : site.isOpenTab ? "ready" : "pending";
    const statusDisplay = cookieSiteStatusDisplay(site);
    const cookieCellTitle = site.cookieNames?.length
      ? `${site.cookieCount} cookies (${site.httpOnlyCount} HttpOnly, ${site.secureCount} Secure, ${site.sessionCount} Session, ${site.chipsCount} CHIPS): ${site.cookieNames.slice(0, 12).join(", ")}`
      : "0 cookies in jar";
    const ssoLabel = formatCompactSsoScopeLabel(site);
    const ssoTitle = site.isMultiSso
      ? `${site.familyLabel ? `${site.familyLabel} — ` : ""}Clears across related SSO domains: ${site.scopes.map((s) => s.replace(/^\./, "")).join(", ")}`
      : `Single site scope: ${site.domain}`;
    const ssoBadgeClass = site.isMultiSso
      ? "cookie-site-sso-badge"
      : "cookie-site-sso-badge cookie-site-sso-badge--single";

    return {
      id: site.domain,
      selected: isSelected,
      selectAriaLabel: `Select ${site.domain}`,
      checkboxClassName: "cookie-site-select",
      checkboxDataAttrs: {
        "data-site-domain": site.domain,
      },
      cells: {
        route: {
          kind: "route-title",
          marker: {
            title: brand?.label || site.domain || "Site",
            brandSrc: brand?.src || null,
            brandLabel: brand?.label || "",
            fallbackIconName: "cookie",
            dotTone,
          },
          label: site.domain,
          labelTitle: site.openTabTitle ? `${site.domain} — ${site.openTabTitle}` : site.domain,
          uidBadge: site.sessionHint
            ? { text: site.sessionHint, title: `Detected session: ${site.sessionHint}` }
            : null,
          openButton: {
            title: `Open ${site.domain}`,
            onClick: () => openSiteForDomain(site.domain),
          },
        },
        status: {
          kind: "status",
          label: statusDisplay.label,
          tone: statusDisplay.tone,
          iconName: statusDisplay.icon,
          title: statusDisplay.title,
        },
        actions: {
          kind: "actions",
          buttons: [
            {
              key: "copy",
              className: "route-action cookie-site-copy",
              iconName: "copy",
              label: "Copy",
              disabled: site.cookieCount <= 0,
              title: `Export Cookie-Editor JSON for ${site.domain}`,
              onClick: () => {
                void runExportSiteCookies(site.domain);
              },
            },
            {
              key: "update",
              className: "route-action cookie-site-update",
              iconName: "save",
              label: "Update",
              title: `Import or update cookies (JSON or header) for ${site.domain}`,
              onClick: () => openCookieImportModal(site.domain),
            },
            {
              key: "clear",
              className: "route-action cookie-site-clear",
              iconName: "trash",
              label: "Clear",
              disabled: clearSiteInFlight,
              title: `Clear all cookies & web storage for ${site.domain}`,
              onClick: () => {
                void runClearSiteCookies(site.domain);
              },
            },
          ],
        },
        cookies: {
          kind: "cookie-pair",
          cellTitle: cookieCellTitle,
          left: { label: "Jar", count: site.cookieCount },
          right: {
            label: "HO",
            count: site.httpOnlyCount,
            title: `${site.httpOnlyCount} HttpOnly cookie(s)`,
          },
        },
        sso: {
          kind: "badge",
          text: ssoLabel,
          badgeClassName: ssoBadgeClass,
          badgeTitle: ssoTitle,
        },
        loaded: {
          kind: "text",
          tdClassName: "col-loaded loaded-cell",
          cellTitle: formatSiteExpiryTitle(site),
          text: formatSiteMaxExpiryLabel(site),
        },
      },
    };
  });

  const tableProps = {
    tableId: "cookie-jar-table",
    tableClassName:
      "routes-table cookie-jar-table hub-users-table hub-users-table--cookie-sites hub-users-table--directory",
    tbodyId: "cookie-jar-body",
    selectAllId: "cookie-select-all",
    selectAllAriaLabel: "Select all sites",
    allSelected,
    indeterminate,
    columns: COOKIE_JAR_TABLE_COLUMNS,
    rows: tableRows,
    padToRowCount: MAX_VISIBLE_COOKIE_ROWS,
    maxFiveActive: visible.length > 0,
    emptyId: "cookie-jar-empty",
    showEmpty: visible.length === 0,
    emptyLines: [
      cookieSiteItems.length
        ? "No sites match your search or filters."
        : "No cookies or open websites found in browser jar.",
    ],
    onToggleSelectAll: (checked) => {
      const next = new Set(selectedCookieSites);
      if (checked) {
        for (const dom of visibleCookieSiteDomains) next.add(dom);
      } else {
        for (const dom of visibleCookieSiteDomains) next.delete(dom);
      }
      selectedCookieSites = next;
      renderCookieJarTable();
    },
    onToggleRow: (domain, rowIndex, checked, shiftKey) => {
      const next = new Set(selectedCookieSites);
      if (shiftKey && lastSelectedCookieSiteIndex >= 0) {
        const sIdx = Math.min(lastSelectedCookieSiteIndex, rowIndex);
        const eIdx = Math.max(lastSelectedCookieSiteIndex, rowIndex);
        for (const dom of visibleCookieSiteDomains.slice(sIdx, eIdx + 1)) next.add(dom);
      } else if (checked) {
        next.add(domain);
      } else {
        next.delete(domain);
      }
      selectedCookieSites = next;
      lastSelectedCookieSiteIndex = rowIndex;
      renderCookieJarTable();
    },
  };

  if (cookieTableController) {
    cookieTableController.update(tableProps);
  } else {
    cookieTableController = mountHubExtensionDirectoryTable(cookieJarTableWrapEl, tableProps);
  }
}

async function refreshCurrentSiteBar() {
  void refreshOpenBrowserTabs({ rerender: true });
  try {
    const dir = await listAllCookieSitesForDirectory();
    if (dir?.ok) {
      activeTabDetectedDomain = String(dir.activeTabDomain || "").trim();
      cookieSiteItems = Array.isArray(dir.sites) ? dir.sites : [];
      const validSet = new Set(cookieSiteItems.map((s) => s.domain));
      selectedCookieSites = new Set([...selectedCookieSites].filter((d) => validSet.has(d)));
      syncRouteToolbarUi();
      renderCookieJarTable();
      return;
    }
  } catch {
    // Fallback below
  }
  try {
    const info = await getCurrentSiteCookieInfo("");
    if (info?.ok) {
      activeTabDetectedDomain = String(info.activeTabDomain || info.targetDomain || "").trim();
    }
  } catch {
    /* ignore */
  }
  renderCookieJarTable();
}

async function runClearSiteCookies(overrideDomain = "") {
  if (clearSiteInFlight) return;
  const rawTarget = String(overrideDomain || activeTabDetectedDomain || "").trim();
  const targetDomain = extractRegistrableDomain(rawTarget) || rawTarget;
  if (!targetDomain) {
    showToast("Select a site in the table or open a website tab first.", "warn", 4000);
    return;
  }
  clearSiteInFlight = true;
  syncCookieSelectAllAndBulkUi();

  let res = null;
  try {
    res = await clearSiteCookiesComplete(targetDomain, {
      clearStorage: true,
      reloadTabs: true,
    });
  } catch (err) {
    res = { ok: false, error: err?.message || String(err) };
  }

  clearSiteInFlight = false;
  if (!res?.ok) {
    const errMsg = res?.error || "Failed to clear site cookies";
    showToast(errMsg, "error", 5000);
    void refreshCurrentSiteBar();
    return;
  }
  const removed = Number(res.removed ?? 0);
  const remaining = Number(res.remaining ?? 0);
  const tabsReloaded = Number(res.tabsReloaded ?? 0);
  const scopeSummary =
    Array.isArray(res.scopes) && res.scopes.length > 1
      ? ` (${res.scopes.length} SSO domains)`
      : "";
  const reloadSummary = tabsReloaded > 0 ? ` · reloaded ${tabsReloaded} tab(s)` : "";
  const tone = remaining === 0 ? "success" : "warn";
  showToast(
    `Cleared ${removed} cookie(s) + web storage for ${res.targetDomain || targetDomain}${scopeSummary}${reloadSummary}.`,
    tone,
    5500,
  );
  pushTabActivity(`Cleared ${removed} cookies for ${res.targetDomain || targetDomain}`);
  selectedCookieSites.delete(targetDomain);
  await refreshCurrentSiteBar();
  refresh(null, { requestTool: false, light: true });
}

async function runBulkClearSelectedSites() {
  if (clearSiteInFlight) return;
  const targets = [...selectedCookieSites];
  if (!targets.length) {
    showToast("Select at least one site row to clear.", "warn", 3200);
    return;
  }
  clearSiteInFlight = true;
  syncCookieSelectAllAndBulkUi();

  let res = null;
  try {
    res = await clearMultipleSitesCookies(targets, {
      clearStorage: true,
      reloadTabs: true,
    });
  } catch (err) {
    res = { ok: false, error: err?.message || String(err) };
  }

  clearSiteInFlight = false;
  if (!res?.ok) {
    showToast(res?.error || "Failed to clear selected sites.", "error", 5000);
    void refreshCurrentSiteBar();
    return;
  }
  selectedCookieSites.clear();
  showToast(
    `Cleared ${res.removed ?? 0} cookie(s) across ${res.clearedSitesCount ?? targets.length} site(s).`,
    "success",
    5500,
  );
  pushTabActivity(`Bulk cleared ${res.clearedSitesCount ?? targets.length} site(s) (${res.removed ?? 0} cookies)`);
  await refreshCurrentSiteBar();
  refresh(null, { requestTool: false, light: true });
}

async function runExportSiteCookies(domain) {
  try {
    const out = await exportSiteCookiesForDirectory(domain, { includeSsoScope: true });
    if (!out?.ok || !out.json) {
      showToast(out?.error || "Failed to export site cookies.", "error", 4500);
      return;
    }
    await navigator.clipboard.writeText(out.json);
    const scopeNote = Array.isArray(out.scopes) && out.scopes.length > 1 ? ` (${out.scopes.length} SSO domains)` : "";
    showToast(`Copied ${out.count} cookie(s) as JSON for ${out.domain}${scopeNote}.`, "success", 4200);
    pushTabActivity(`Exported ${out.count} cookies for ${out.domain}`);
  } catch (err) {
    showToast(err?.message || "Clipboard copy failed.", "error", 4500);
  }
}

function setCookieImportStatus(msg = "", isError = false) {
  cookieImportController?.setStatus(msg, isError);
}

cookieImportController = mountHubExtensionCookieImportModal(cookieImportPanelEl, {
  onSubmit: ({ domain, rawJson, replaceExisting }) => {
    void runSubmitCookieImportModal(domain, rawJson, replaceExisting);
  },
});

function openCookieImportModal(domain = "") {
  const prefill = String(domain || activeTabDetectedDomain || "").trim();
  cookieImportController?.open({ domain: prefill });
}

function closeCookieImportModal() {
  cookieImportController?.close();
}

async function runSubmitCookieImportModal(domainArg, rawJsonArg, replaceExistingArg) {
  const domain = String(domainArg ?? "").trim();
  const rawJson = String(rawJsonArg ?? "").trim();
  const replaceExisting = Boolean(replaceExistingArg);
  if (!rawJson) {
    setCookieImportStatus("Paste Cookie-Editor JSON or a name=value cookie string first.", true);
    document.getElementById("cookie-import-textarea")?.focus();
    return;
  }
  cookieImportController?.setBusy(true);
  setCookieImportStatus("Applying cookies to browser jar...");
  try {
    const res = await importSiteCookiesFromJsonForDirectory(domain, rawJson, {
      replaceExisting,
      reloadTabs: true,
    });
    if (!res?.ok) {
      const failSample = res?.failedNames?.length ? ` (${res.failedNames.slice(0, 4).join(", ")})` : "";
      setCookieImportStatus(`Failed to apply cookies${failSample}. Check domain and JSON format.`, true);
      return;
    }
    const reloadNote = res.tabsReloaded > 0 ? ` · reloaded ${res.tabsReloaded} tab(s)` : "";
    showToast(
      `Applied ${res.applied}/${res.total} cookie(s) for ${res.domain || domain || "site"}${reloadNote}.`,
      res.failed > 0 ? "warn" : "success",
      5000,
    );
    pushTabActivity(`Updated ${res.applied}/${res.total} cookies for ${res.domain || domain || "site"}`);
    closeCookieImportModal();
    await refreshCurrentSiteBar();
    refresh(null, { requestTool: false, light: true });
  } catch (err) {
    setCookieImportStatus(err?.message || String(err), true);
  } finally {
    cookieImportController?.setBusy(false);
  }
}

function bindCurrentSiteCleanerBar() {
  syncCookieSelectAllAndBulkUi();
}

function routeMatchesFilters(binding, status, vaultProbe) {
  const query = routeFilters.query.trim().toLowerCase();
  const role = bindingRoleInfo(binding);
  const vaultState = vaultProbe?.hasVault ? "has-vault" : "no-vault";
  if (routeFilters.platform !== "all" && platformKeyForDomain(binding.domain) !== routeFilters.platform) {
    return false;
  }
  if (routeFilters.role !== "all" && role.roleFilter !== routeFilters.role) return false;
  if (routeFilters.vault !== "all" && vaultState !== routeFilters.vault) return false;
  if (routeFilters.source !== "all" && role.sourceFilter !== routeFilters.source) return false;
  if (!query) return true;
  const haystack = [
    binding.domain,
    binding.noteTitle,
    binding.noteId,
    binding.syncId,
    binding.ownerUserEmail,
    binding.ownerUserId,
    lastNoteSyncedAtByNoteId[binding.noteId],
    status?.cloudSyncedAt,
    status?.pushedAt,
    vaultProbe?.updatedAt,
    status?.loadedAt,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
}

const ROUTE_TABLE_COLUMNS = [
  { key: "route", label: "Route", colClassName: "col-route", emoji: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.route, iconName: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS.route, hintKey: "route" },
  { key: "actions", label: "Actions", colClassName: "col-actions", emoji: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.actions, iconName: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS.actions, hintKey: "actions" },
  { key: "synced", label: "Synced", colClassName: "col-synced", emoji: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.synced, iconName: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS.synced, hintKey: "synced" },
  { key: "loaded", label: "Loaded", colClassName: "col-loaded", emoji: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.loaded, iconName: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS.loaded, hintKey: "loaded" },
  { key: "status", label: "Status", colClassName: "col-status", emoji: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.status, iconName: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS.status, hintKey: "status" },
  { key: "user", label: "User", colClassName: "col-user", emoji: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.user, iconName: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS.user, hintKey: "user" },
  { key: "cookies", label: "Cookies", colClassName: "col-cookies", emoji: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.cookies, iconName: COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS.cookies, hintKey: "cookies" },
];

function renderBindingsTable(bindings, bindingStatus, vaultOnServer) {
  if (!routeTableWrapEl) return;
  syncDynamicFilterOptions(bindings, vaultOnServer);
  const enabled = enabledRouteBindings(bindings);
  lastBindingStatus = bindingStatus ?? {};
  lastVaultOnServer = vaultOnServer ?? {};

  if (selectedNoteId && !enabled.some((b) => b.noteId === selectedNoteId)) {
    selectedNoteId = null;
    selectedNoteIds.clear();
    void chrome.storage.local.set({ [STORAGE_SELECTED_BINDING]: null }).catch(() => null);
    chrome.runtime.sendMessage({ type: "SET_SELECTED_BINDING", noteId: null }, () => {
      void chrome.runtime.lastError;
    });
  }

  const rows = enabled.filter((binding) => {
    const key = bindingKey(binding);
    const st = readRouteStatus(bindingStatus, binding);
    const vaultProbe = vaultOnServer?.[key] ?? vaultOnServer?.[binding.syncId] ?? {};
    return routeMatchesFilters(binding, st, vaultProbe);
  });

  const sortedRows = [...rows].sort((a, b) => {
    const keyA = bindingKey(a);
    const keyB = bindingKey(b);
    const stA = readRouteStatus(bindingStatus, a);
    const stB = readRouteStatus(bindingStatus, b);
    const vaultA = vaultOnServer?.[keyA] ?? vaultOnServer?.[a.syncId] ?? {};
    const vaultB = vaultOnServer?.[keyB] ?? vaultOnServer?.[b.syncId] ?? {};
    const actA =
      lastRouteUserActivityByKey[keyA] ?? lastRouteUserActivityByKey[bindingRouteKey(a)] ?? null;
    const actB =
      lastRouteUserActivityByKey[keyB] ?? lastRouteUserActivityByKey[bindingRouteKey(b)] ?? null;
    return (
      syncedSortMs(stB, vaultB, lastNoteSyncedAtByNoteId[b.noteId], actB) -
      syncedSortMs(stA, vaultA, lastNoteSyncedAtByNoteId[a.noteId], actA)
    );
  });

  const matchedCount = sortedRows.length;
  updateRoutePager(matchedCount);
  const pageStart = routePageIndex * MAX_VISIBLE_ROUTES;
  const visibleRows = sortedRows.slice(pageStart, pageStart + MAX_VISIBLE_ROUTES);

  visibleRouteNoteIds = visibleRows.map((row) => row.noteId).filter(Boolean);
  selectedNoteIds = new Set([...selectedNoteIds].filter((id) => visibleRouteNoteIds.includes(id)));
  if (selectedNoteId && !selectedNoteIds.has(selectedNoteId)) {
    selectedNoteId = selectedNoteIds.values().next().value || null;
  }

  let emptyLines = ["No routes yet.", "Open Tool → Cookie sync to add routes."];
  if (!visibleRows.length) {
    if (enabled.length) {
      emptyLines = ["No routes match search or filters."];
    } else if (lastRoutePullState?.ok === false && lastRoutePullState?.error) {
      emptyLines = ["Unable to load cloud routes.", shortError(lastRoutePullState.error)];
    } else if (
      (sessionReadyCache || currentUserLoginId || currentHubUserId) &&
      !currentDataUserId &&
      !directDataPendingPromise
    ) {
      emptyLines = [
        "Data Box session is not linked.",
        "Sign Out and Sign In again, or open Tool → Cookie sync.",
      ];
    }
  }
  renderHubResultCount(null, null, matchedCount, enabled.length, "routes");
  syncRouteToolbarUi();
  renderHeaderCenterStats(enabled, lastBindingStatus);

  const selectedVisible = visibleRouteNoteIds.filter((id) => selectedNoteIds.has(id));
  const allSelected =
    visibleRouteNoteIds.length > 0 && selectedVisible.length === visibleRouteNoteIds.length;
  const indeterminate =
    selectedVisible.length > 0 && selectedVisible.length < visibleRouteNoteIds.length;

  const tableRows = visibleRows.map((b, idx) => {
    const key = bindingKey(b);
    const st = readRouteStatus(bindingStatus, b);
    const isSelected = Boolean(b.noteId && selectedNoteIds.has(b.noteId));
    const reprobeEntry = b.noteId ? reprobeStateByNoteId.get(normalizeNoteKey(b.noteId)) : null;
    let statusDisplay = resolveExtensionRouteStatusDisplay(st);
    if (reprobeEntry) {
      if (reprobeEntry.phase === "queuing" || reprobeEntry.phase === "probing") {
        statusDisplay = {
          label: reprobeEntry.label,
          tone: "pending",
          icon: "loader",
          title: reprobeEntry.title,
        };
      } else if (reprobeEntry.phase === "live") {
        statusDisplay = {
          label: "Live",
          tone: "ok",
          icon: "check",
          title: reprobeEntry.title,
        };
      } else if (reprobeEntry.phase === "expired") {
        statusDisplay = {
          label: "Expired",
          tone: "error",
          icon: "alertTriangle",
          title: reprobeEntry.title,
        };
      }
    }
    const isReprobing =
      reprobeEntry?.phase === "queuing" || reprobeEntry?.phase === "probing";
    const noteLabel = b.noteTitle?.trim() || (b.noteId ? `${b.noteId.slice(0, 8)}…` : "—");
    const host = b.domain.replace(/^\./, "");
    const vaultProbe = vaultOnServer?.[key] ?? vaultOnServer?.[b.syncId] ?? {};
    const userActivity =
      lastRouteUserActivityByKey[key] ?? lastRouteUserActivityByKey[bindingRouteKey(b)] ?? null;
    const userTitle = routeOwnerTitle(b, vaultProbe, st, userActivity) || formatVaultUser(vaultProbe, st);
    const roleInfo = bindingRoleInfo(b);
    const syncInfo = bindingSyncBlockInfo(b);
    const vaultN = vaultProbe?.hasVault ? vaultProbe.cookieCount : null;
    const lineN = typeof st.cookies === "number" ? st.cookies : typeof st.lines === "number" ? st.lines : null;
    const loadedTime = formatActivityTimeLabel(st.loadedAt);
    const synced = resolveSyncedDisplay(
      st,
      vaultProbe,
      lastNoteSyncedAtByNoteId[b.noteId],
      userActivity,
    );
    const syncedTime = synced.iso ? formatActivityTimeLabel(synced.iso) : { label: "—", toneClass: "offline" };
    const siteBrand = siteIcon(b?.domain);
    const dotTone = routeDotTone(b, st, vaultProbe);
    const spaIdentityLabel =
      typeof st.storageEmail === "string" && st.storageEmail.trim()
        ? st.storageEmail.trim()
        : typeof st.storageUid === "string" && st.storageUid.trim()
          ? `UID ${st.storageUid.trim().slice(0, 10)}`
          : "";
    const storageN = typeof st.storageCount === "number" && st.storageCount > 0 ? st.storageCount : 0;

    const actionButtons = [
      {
        key: "sync",
        className: `route-action route-sync${syncInfo.tabLoggedOut ? " route-sync--tab-logged-out" : ""}`,
        iconName: "sync",
        label: "Sync",
        disabled: !syncInfo.canSync,
        title: syncInfo.reason,
        onClick: () => runSyncNowForBinding(b),
      },
      {
        key: "load",
        className: "route-action route-load",
        iconName: "download",
        label: "Load",
        onClick: () => runApplyVaultForBinding(b),
      },
      {
        key: "reprobe",
        className: `route-action route-reprobe${isReprobing ? " is-probing" : ""}`,
        iconName: isReprobing ? "loader" : "radio",
        label: "",
        disabled: !b.noteId || isReprobing,
        title: isReprobing
          ? reprobeEntry.title
          : b.noteId
            ? "Re-probe live session & quota"
            : "Missing note ID",
        onClick: () => void runReprobeForBinding(b),
      },
    ];
    if (roleInfo.ownsRoute && b.noteId) {
      actionButtons.push({
        key: "share",
        className: "route-action route-share",
        iconName: "userPlus",
        label: "Share",
        title: "Share Username",
        onClick: () => {
          void cookieSharePanel.open(b);
        },
      });
    }

    let trTitle = "";
    if (st.ok && st.empty) {
      trTitle = "Open ↗, log in, then Sync now.";
    } else if (st.ok === false && st.error) {
      trTitle = st.error;
    }

    return {
      id: b.noteId || `${key}-${idx}`,
      selected: isSelected,
      selectAriaLabel: `Select ${noteLabel}`,
      trTitle: trTitle || undefined,
      checkboxClassName: "route-select",
      cells: {
        route: {
          kind: "route-title",
          marker: {
            title: siteBrand?.label || b?.domain || "Route",
            brandSrc: siteBrand?.src || null,
            brandLabel: siteBrand?.label || "",
            fallbackIconName: "route",
            dotTone,
          },
          label: noteLabel,
          uidBadge: spaIdentityLabel
            ? { text: spaIdentityLabel, title: `SPA Auth Session: ${spaIdentityLabel}` }
            : null,
          openButton: {
            title: `Open ${host}`,
            onClick: () => openSiteForDomain(b.domain),
          },
        },
        actions: {
          kind: "actions",
          buttons: actionButtons,
        },
        synced: {
          kind: "timestamp",
          tdClassName: "col-synced synced-cell",
          label: syncedTime.label,
          toneClass: syncedTime.toneClass,
        },
        loaded: {
          kind: "timestamp",
          tdClassName: "col-loaded loaded-cell",
          label: loadedTime.label,
          toneClass: loadedTime.toneClass,
        },
        status: {
          kind: "status",
          label: statusDisplay.label,
          tone: statusDisplay.tone,
          iconName: statusDisplay.icon,
          title: statusDisplay.title,
        },
        user: {
          kind: "text",
          tdClassName: "col-user synced-at",
          cellTitle: userTitle,
          text: formatRouteOwner(b),
          spanClassName: "hub-directory-body-value",
        },
        cookies: {
          kind: "cookie-pair",
          left: {
            label: "Jar",
            count: `${lineN ?? "—"}${storageN > 0 ? "+SPA" : ""}`,
            title:
              storageN > 0
                ? `Includes ${storageN} SPA auth storage items (IndexedDB / localStorage)`
                : undefined,
          },
          right: {
            label: "Vault",
            count: vaultN ?? "—",
          },
        },
      },
    };
  });

  const tableProps = {
    tableClassName:
      "routes-table hub-users-table hub-users-table--cookie-routes hub-users-table--directory",
    tbodyId: "bindings-body",
    selectAllId: "route-select-all",
    selectAllAriaLabel: "Select all routes",
    allSelected,
    indeterminate,
    columns: ROUTE_TABLE_COLUMNS,
    columnHints: COOKIE_BRIDGE_ROUTE_TABLE_COLUMN_HINTS,
    renderHintIcon: (name, cls) => icon(name, cls),
    rows: tableRows,
    padToRowCount: MAX_VISIBLE_ROUTES,
    maxFiveActive: visibleRows.length > 0,
    emptyId: "empty",
    showEmpty: visibleRows.length === 0,
    emptyLines,
    onToggleSelectAll: (checked) => {
      if (checked) selectedNoteIds = new Set(visibleRouteNoteIds);
      else selectedNoteIds = new Set();
      setPrimarySelectedNoteId([...selectedNoteIds][0] || null);
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    },
    onToggleRow: (_rowId, rowIndex, checked, shiftKey) => {
      const targetBinding = visibleRows[rowIndex];
      if (!targetBinding?.noteId) return;
      const next = new Set(selectedNoteIds);
      if (shiftKey && lastSelectedRouteIndex >= 0) {
        const start = Math.min(lastSelectedRouteIndex, rowIndex);
        const end = Math.max(lastSelectedRouteIndex, rowIndex);
        for (const id of visibleRouteNoteIds.slice(start, end + 1)) next.add(id);
      } else if (checked) {
        next.add(targetBinding.noteId);
      } else {
        next.delete(targetBinding.noteId);
      }
      selectedNoteIds = next;
      lastSelectedRouteIndex = rowIndex;
      setPrimarySelectedNoteId(checked ? targetBinding.noteId : [...next][0] || null);
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    },
  };

  if (routeTableController) {
    routeTableController.update(tableProps);
  } else {
    routeTableController = mountHubExtensionDirectoryTable(routeTableWrapEl, tableProps);
  }
  ensureActivityRelativeTick();
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function applyHeaderUserFromStatus(data) {
  if (!data) return;
  if (data.browserId) currentBrowserId = data.browserId;
  if (data.userId !== undefined) currentUserId = data.userId || "";
  if (data.dataUserId !== undefined) currentDataUserId = data.dataUserId || data.userId || "";
  if (data.hubIdentityUserId !== undefined) currentHubUserId = data.hubIdentityUserId || "";
  if (data.userEmail !== undefined) currentUserEmail = data.userEmail || "";
  if (data.userLoginId !== undefined) currentUserLoginId = data.userLoginId || "";
  if (data.userFullName !== undefined) currentUserFullName = data.userFullName || "";
  if (data.userPhone !== undefined) currentUserPhone = data.userPhone || "";
  if (data.userZalo !== undefined) currentUserZalo = data.userZalo || "";
  if (data.userTelegram !== undefined) currentUserTelegram = data.userTelegram || "";
  if (data.userMeta !== undefined) currentUserMeta = data.userMeta || "";
  if (data.userNotes !== undefined) currentUserNotes = data.userNotes || "";
  if (data.userAvatarUrl !== undefined) currentUserAvatarUrl = data.userAvatarUrl || "";
  if (data.userDisplayLabel !== undefined || data.userLoginId !== undefined || data.userEmail !== undefined) {
    currentUserDisplayLabel =
      data.userDisplayLabel || data.userLoginId || currentUserEmail || "";
  }
  if (data.userRole !== undefined) currentUserRole = data.userRole || "";
  if (data.userProvider !== undefined) currentUserProvider = data.userProvider || "";
  if (data.userCreatedAt !== undefined) currentUserCreatedAt = data.userCreatedAt || "";
  if (data.userLastSignInAt !== undefined) currentUserLastSignInAt = data.userLastSignInAt || "";
  syncExtensionChromeUi();
}

/** Sidebar User row — Username only (never display name / opaque auth email). */
function sidebarUsernameLabel() {
  const resolved = hubWorkspaceIdentityLabel({
    loginId: currentUserLoginId,
    contactEmail: currentUserEmail,
    authEmail: currentUserEmail,
  });
  return resolved || "User";
}

function cachedUserModalData() {
  return {
    userEmail: currentUserEmail,
    userDisplayLabel: currentUserDisplayLabel,
    userLoginId: currentUserLoginId,
    userFullName: currentUserFullName,
    userPhone: currentUserPhone,
    userZalo: currentUserZalo,
    userTelegram: currentUserTelegram,
    userMeta: currentUserMeta,
    userNotes: currentUserNotes,
    userAvatarUrl: currentUserAvatarUrl,
    userId: currentHubUserId || currentUserId,
    userRole: currentUserRole,
    userProvider: currentUserProvider,
    userCreatedAt: currentUserCreatedAt,
    userLastSignInAt: currentUserLastSignInAt,
  };
}

function renderStatus(data) {
  if (data?.routeCloudPull || data?.lastRoutePull) {
    lastRoutePullState = data.routeCloudPull || data.lastRoutePull;
  }
  if (data?.light) {
    applyHeaderUserFromStatus(data);
    renderVersionMeta(data?.version);
    applySessionReadyFromStatus(data);
    if (Array.isArray(data.bindingList) && (data.bindingList.length || !lastBindings.length)) {
      lastBindings = data.bindingList;
      if (data.bindingStatus && typeof data.bindingStatus === "object") {
        lastBindingStatus = data.bindingStatus;
      }
      if (data.selectedNoteId !== undefined) selectedNoteId = data.selectedNoteId || null;
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    }
    return;
  }
  const list = data?.bindingList ?? [];
  lastBindings = list;
  lastNoteSyncedAtByNoteId =
    data?.noteSyncedAtByNoteId && typeof data.noteSyncedAtByNoteId === "object"
      ? data.noteSyncedAtByNoteId
      : {};
  lastRouteUserActivityByKey =
    data?.routeUserActivityByKey && typeof data.routeUserActivityByKey === "object"
      ? data.routeUserActivityByKey
      : {};
  if (data?.selectedNoteId !== undefined) {
    selectedNoteId = data.selectedNoteId || null;
  }
  const ready = Boolean(data?.sessionReady);
  const hasBindings = Boolean(data?.hasBindings ?? list.length > 0);
  const hasSupabase = Boolean(data?.hasSupabase);
  const firstErr = Object.values(data?.bindingStatus ?? {}).find((s) => s?.ok === false)?.error;
  const schemaOk = data?.schemaOk !== false;

  if (data?.sessionExpired) {
    if (!firstErr) {
      toastOnce("jwt", "JWT expired — re-link the extension in Tool.", "warn");
    }
  } else if (hasBindings && !hasSupabase) {
    if (!firstErr) {
      toastOnce("link", "Extension must be linked in Tool → Cookie sync.", "warn");
    }
  } else if (hasBindings && !ready) {
    if (!firstErr) {
      toastOnce("signin", "Sign in on Tool → Cookie Bridge tab, then Refresh in User modal.", "warn");
    }
  }

  applyHeaderUserFromStatus(data);

  renderVersionMeta(data?.version);
  renderBindingsTable(list, data?.bindingStatus ?? {}, data?.vaultOnServer ?? {});

  if (!schemaOk && !data?.sessionExpired && data?.hasSupabase) {
    toastOnce("schema", "Database schema incomplete — run APPLY_FIX_V_NOTE_DROP.sql on Supabase.", "error");
  } else if (data?.displayWarning) {
    toastOnce("warn", data.displayWarning, "warn");
  } else if (firstErr) {
    toastOnce("sync-err", shortError(firstErr), "error");
  }

  applySessionReadyFromStatus(data);
}

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const userModalEl = document.getElementById("user-modal");

function withModalIcons(data) {
  return {
    ...(data || {}),
    renderIconHtml: (name, className = "ui-icon", opts = {}) => icon(name, className, opts),
    workspaceNote:
      "Workspace data syncs per signed-in user on the Home Server data API. Role syncs from Tool Hub when signed in.",
  };
}

function openUserModal() {
  if (!userModalEl) return;
  openHubWorkspaceUserModal(userModalEl);
  populateHubWorkspaceUserModal(withModalIcons(cachedUserModalData()));
  renderTabActivityLog();
  void hydrateCloudUserAccountLog(currentHubUserId || currentUserId);
  chrome.runtime.sendMessage({ type: "GET_STATUS", light: true }, (data) => {
    if (chrome.runtime.lastError || !data) return;
    applyHeaderUserFromStatus(data);
    populateHubWorkspaceUserModal(withModalIcons(data));
    void hydrateCloudUserAccountLog(data.hubIdentityUserId || data.userId);
  });
}

function refreshSessionFromTool() {
  requestToolRelay().then((relay) => {
    window.setTimeout(() => {
      refresh((data) => {
        populateHubWorkspaceUserModal(withModalIcons(data));
        if (data?.userId || data?.userDisplayLabel || data?.userEmail) {
          showToast("Session and routes refreshed from Tool tab.", "success", 3200);
        } else if (relay?.ok) {
          showToast("Requested Tool session — if still empty, sign in on Cookie Bridge tab.", "warn", 5000);
        } else {
          showToast(
            "Open Cookie Bridge (databox.infi28.com/cookie), sign in, then open User again.",
            "warn",
            6500,
          );
        }
      }, { requestTool: false, pullRoutes: true });
    }, 400);
  });
}

function closeUserModal() {
  closeHubWorkspaceUserModal(userModalEl);
}

function doLogout() {
  closeUserModal();
  currentUserId = "";
  currentDataUserId = "";
  currentHubUserId = "";
  currentUserEmail = "";
  currentUserDisplayLabel = "";
  currentUserLoginId = "";
  currentUserFullName = "";
  currentUserPhone = "";
  currentUserRole = "";
  currentUserProvider = "";
  currentUserCreatedAt = "";
  currentUserLastSignInAt = "";
  currentUserZalo = "";
  currentUserTelegram = "";
  currentUserMeta = "";
  currentUserNotes = "";
  currentUserAvatarUrl = "";
  lastBindings = [];
  lastBindingStatus = {};
  lastVaultOnServer = {};
  lastNoteSyncedAtByNoteId = {};
  lastRouteUserActivityByKey = {};
  lastRoutePullState = null;
  directDataPendingPromise = null;
  selectedNoteId = null;
  selectedNoteIds.clear();
  sessionReadyCache = false;
  initialAuthPromptDone = false;
  renderBindingsTable([], {}, {});
  updateAuthChrome(false);
  syncExtensionChromeUi();
  populateHubWorkspaceUserModal(withModalIcons({}));
  void showLoginModal();
  chrome.runtime.sendMessage({ type: "LOG_OUT" }, (res) => {
    if (chrome.runtime.lastError) {
      const errMsg = chrome.runtime.lastError.message;
      if (isAuthTransportError(errMsg)) {
        void chrome.storage.local
          .remove([
            STORAGE_AUTH,
            STORAGE_IDENTITY,
            STORAGE_BINDINGS,
            STORAGE_SELECTED_BINDING,
            "e0001-last-sync",
            STORAGE_LAST_ROUTE_PULL,
          ])
          .then(() => showToast("Logged out.", "success", 2500));
        pushTabActivity("Signed out");
        return;
      }
      showToast(errMsg, "warn", 4000);
    } else if (!res?.ok) {
      showToast(res?.error || "Log out failed", "warn", 4000);
    } else {
      showToast("Logged out.", "success", 2500);
    }
    pushTabActivity("Signed out");
    refresh(null, { requestTool: false, light: true });
  });
}

function requestToolRelay() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "REQUEST_TOOL_BINDINGS" }, (res) => {
      lastToolRelay = chrome.runtime.lastError ? { ok: false, error: chrome.runtime.lastError.message } : (res ?? null);
      resolve(lastToolRelay);
    });
  });
}

function pullCloudRoutesThenPaint(done) {
  const send = (attempt) => {
    chrome.runtime.sendMessage({ type: "PULL_CLOUD_ROUTES" }, () => {
      const err = chrome.runtime.lastError?.message;
      if (err && isAuthTransportError(err)) {
        if (attempt < 1) {
          window.setTimeout(() => send(attempt + 1), 280);
          return;
        }
        setDirectModeActive(true);
        void pullCloudRoutesDirectFromPopup().finally(() => refresh(done, { light: true }));
        return;
      }
      refresh(done, { light: true });
    });
  };
  send(0);
}

function refresh(done, opts = {}) {
  void refreshOpenBrowserTabs({ rerender: true });
  const payload =
    opts.light === true
      ? { type: "GET_STATUS", light: true }
      : { type: "GET_STATUS", pullRoutes: opts.pullRoutes === true };
  const send = (attempt) => {
    chrome.runtime.sendMessage(payload, (data) => {
      const err = chrome.runtime.lastError?.message;
      if (err) {
        if (attempt < 2 && isAuthTransportError(err)) {
          window.setTimeout(() => send(attempt + 1), 280);
          return;
        }
        if (isAuthTransportError(err)) {
          setDirectModeActive(true);
          renderVersionMeta(window.E0001_BUILD?.version);
          void hydrateSessionFromStorage()
            .then(async (ready) => {
              maybePromptLoginOnLoad(ready || sessionReadyCache);
              const hasLocalRoutes = await hydrateRoutesFromStorage();
              if (ready && (!hasLocalRoutes || opts.light !== true || opts.pullRoutes === true)) {
                await pullCloudRoutesDirectFromPopup().catch(() => null);
              }
              return hasLocalRoutes;
            })
            .finally(() => done?.(null));
          return;
        }
        showToast(err, "error");
        done?.(null);
        return;
      }
      if (data) {
        setDirectModeActive(false);
      }
      renderStatus(data);
      done?.(data);
    });
  };
  if (opts.requestTool === true) {
    requestToolRelay().then(() => window.setTimeout(() => send(0), 250));
    return;
  }
  send(0);
}

window.addEventListener("keydown", (event) => {
  const liveCookieSearchEl = document.getElementById("cookie-jar-search");
  const liveRouteSearchEl = document.getElementById("route-search");
  if (event.key === "Escape") {
    const active = document.activeElement;
    if (active === liveCookieSearchEl && cookieFilters.query) {
      cookieFilters.query = "";
      cookieJarPageIndex = 0;
      renderCookieJarTable();
      return;
    }
    if (active === liveRouteSearchEl && routeFilters.query) {
      routeFilters.query = "";
      resetRoutePage();
      renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
      return;
    }
    closeNewRouteModal();
    closeCookieImportModal();
    closeUserModal();
    closeSettingsModal();
    if (extensionLoginModal && !extensionLoginModal.hidden) {
      dismissLoginModal();
    }
    return;
  }
  const focusActiveSearch = () => {
    if (activeNavTab === "cookie") {
      liveCookieSearchEl?.focus();
      liveCookieSearchEl?.select();
    } else {
      liveRouteSearchEl?.focus();
      liveRouteSearchEl?.select();
    }
  };
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    focusActiveSearch();
    return;
  }
  if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.toLowerCase() === "f") {
    const active = document.activeElement;
    const inEditable =
      active instanceof HTMLInputElement ||
      active instanceof HTMLTextAreaElement ||
      active instanceof HTMLSelectElement ||
      Boolean(active?.isContentEditable);
    const anyModalOpen =
      (routeNewModalEl && !routeNewModalEl.hidden) ||
      (cookieImportPanelEl && !cookieImportPanelEl.hidden) ||
      (userModalEl && !userModalEl.hidden) ||
      (settingsModalEl && !settingsModalEl.hidden) ||
      isLoginModalOpen();
    if (!inEditable && !anyModalOpen) {
      event.preventDefault();
      focusActiveSearch();
      return;
    }
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a") {
    const active = document.activeElement;
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) return;
    if (activeNavTab === "cookie") {
      if (!visibleCookieSiteDomains.length) return;
      event.preventDefault();
      for (const dom of visibleCookieSiteDomains) selectedCookieSites.add(dom);
      lastSelectedCookieSiteIndex = visibleCookieSiteDomains.length - 1;
      renderCookieJarTable();
      showToast(`Selected ${visibleCookieSiteDomains.length} site(s).`, "info", 2200);
      return;
    }
    if (!visibleRouteNoteIds.length) return;
    event.preventDefault();
    selectedNoteIds = new Set(visibleRouteNoteIds);
    lastSelectedRouteIndex = visibleRouteNoteIds.length - 1;
    setPrimarySelectedNoteId(visibleRouteNoteIds[0]);
    renderBindingsTable(lastBindings, lastBindingStatus, lastVaultOnServer);
    showToast(`Selected ${visibleRouteNoteIds.length} route(s).`, "info", 2200);
  }
});

window.addEventListener("mouseup", () => {
  isRouteDragging = false;
});

mountHubWorkspaceUserModal(userModalEl);
hydrateStaticIcons();
initFilterDropdowns();
bindCurrentSiteCleanerBar();
refreshCurrentSiteBar();
setLoginMode("signin");
hydrateSessionFromStorage()
  .then((restored) => {
    if (restored) pushTabActivity("Session restored");
    return hydrateRoutesFromStorage();
  })
  .finally(() => {
    if (sessionReadyCache || currentUserDisplayLabel) updateAuthChrome(true);
    refresh(null, { light: true });
    refreshCurrentSiteBar();
    chrome.storage.local.get(STORAGE_AUTH, (items) => {
      if (items?.[STORAGE_AUTH]?.access_token) {
        pullCloudRoutesThenPaint();
      } else if (sessionReadyCache && directDataPendingPromise) {
        pullCloudRoutesThenPaint();
      }
    });
  });

let storageRefreshTimer = null;
function scheduleStorageRefresh() {
  if (storageRefreshTimer) window.clearTimeout(storageRefreshTimer);
  storageRefreshTimer = window.setTimeout(() => {
    storageRefreshTimer = null;
    void hydrateRoutesFromStorage();
    refresh(null, { requestTool: false, light: true });
  }, 400);
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (loginInFlight) {
    const nextIdentity = changes[STORAGE_IDENTITY]?.newValue;
    if (identityIsLive(nextIdentity)) {
      applyIdentitySession(nextIdentity, changes[STORAGE_AUTH]?.newValue ?? null);
      adoptLoginFromStorage?.(nextIdentity);
    }
    return;
  }
  scheduleStorageRefresh();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") refresh(null, { requestTool: false, light: true });
});

let openTabSyncRefreshTimer = null;
function scheduleOpenTabSyncRefresh() {
  if (openTabSyncRefreshTimer) window.clearTimeout(openTabSyncRefreshTimer);
  openTabSyncRefreshTimer = window.setTimeout(() => {
    openTabSyncRefreshTimer = null;
    void refreshOpenBrowserTabs({ rerender: true });
  }, 120);
}
chrome.tabs?.onUpdated?.addListener((_tabId, changeInfo) => {
  if (changeInfo?.url || changeInfo?.status === "complete") {
    scheduleOpenTabSyncRefresh();
  }
});
chrome.tabs?.onActivated?.addListener(() => {
  scheduleOpenTabSyncRefresh();
});
chrome.tabs?.onRemoved?.addListener(() => {
  scheduleOpenTabSyncRefresh();
});

function openCookieBridgeWebSettings(event) {
  event?.preventDefault();
  const local = window.E0001_BUILD?.toolLocal;
  chrome.runtime.sendMessage({ type: "OPEN_TOOL_COOKIE", url: "prod" }, (res) => {
    if (chrome.runtime.lastError || !res?.ok) {
      const prod = window.E0001_BUILD?.toolProd;
      if (prod) chrome.tabs.create({ url: prod });
      else if (local) chrome.tabs.create({ url: local });
    }
  });
}

settingsModalController = mountHubExtensionSettingsModal(settingsModalEl, {
  webSectionTocLabel: "Web Tool",
  webSectionHeading: "Cookie Bridge Web",
  webSectionDescription: "Manage cloud routes, vault sync passwords, and user sharing in Data Box.",
  openWebButtonLabel: "Open Cookie Bridge Web",
  onOpenWeb: () => openCookieBridgeWebSettings(),
});

function openSettingsModal(event) {
  event?.preventDefault();
  if (!settingsModalEl || !settingsModalController) {
    openCookieBridgeWebSettings(event);
    return;
  }
  settingsModalController.open();
}

function closeSettingsModal() {
  settingsModalController?.close();
}

function openCookieBridgeInFullTab() {
  const tabUrl =
    typeof chrome !== "undefined" && chrome.runtime?.getURL
      ? chrome.runtime.getURL("popup.html?mode=tab")
      : "popup.html?mode=tab";
  if (typeof chrome !== "undefined" && chrome.tabs?.create) {
    chrome.tabs.create({ url: tabUrl }, () => {
      window.close();
    });
    return;
  }
  window.open(tabUrl, "_blank", "noopener,noreferrer");
}

function openUserFromChrome() {
  const cachedReady = Boolean(
    sessionReadyCache || currentUserId || currentUserDisplayLabel || currentUserEmail,
  );
  if (cachedReady) {
    openUserModal();
    return;
  }
  void ensureSessionReady().then((ready) => {
    if (ready) {
      openUserModal();
      return;
    }
    void showLoginModal().then((ok) => {
      if (ok) openUserModal();
    });
  });
}

function computeHeaderCenterStats(bindings = enabledRouteBindings(lastBindings), bindingStatus = lastBindingStatus) {
  const list = Array.isArray(bindings) ? bindings : [];
  let ready = 0;
  for (const binding of list) {
    const st = readRouteStatus(bindingStatus, binding);
    if (st?.ok) ready += 1;
  }
  const routeEmoji = COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.route;
  const readyEmoji = COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI.status;
  return [
    { title: "Routes", emoji: routeEmoji, value: list.length },
    { title: "Ready", emoji: readyEmoji, value: ready },
  ];
}

function renderHeaderCenterStats() {
  syncExtensionChromeUi();
}

function syncExtensionChromeUi() {
  const isCookie = activeNavTab === "cookie";
  const hasUser = Boolean(
    currentUserId || currentUserLoginId || currentUserDisplayLabel || currentUserEmail,
  );
  const logEntries = tabActivityLog.map((row) => ({
    time: formatTabActivityClock(row.at),
    message: row.message,
  }));
  const version =
    currentChromeVersion ||
    chrome.runtime?.getManifest?.()?.version ||
    window.E0001_BUILD?.version ||
    "";

  const sidebarProps = {
    ariaLabel: "Cookie Bridge navigation",
    brandIconSrc: "icons/e0001.svg",
    brandTitle: "Cookie Bridge",
    navItems: [
      { id: "sidebar-nav-routes", key: "routes", label: "Routes", iconName: "route" },
      { id: "sidebar-nav-cookie", key: "cookie", label: "Cookie", iconName: "cookie" },
    ],
    activeNavKey: activeNavTab,
    onSelectNav: (key) => switchNavTab(key),
    userChip: {
      label: sidebarUsernameLabel(),
      roleKey: hasUser ? currentUserRole : "user",
      avatarUrl: hasUser ? currentUserAvatarUrl : "",
      linked: hasUser,
      onOpenUser: () => openUserFromChrome(),
    },
    logItems: logEntries,
    logEmptyText: "No tab activity yet.",
    onOpenSettings: () => openSettingsModal(),
  };

  const headerProps = {
    tabTitle: isCookie ? "Cookie" : "Routes",
    tabIconName: isCookie ? "cookie" : "route",
    version,
    buildUpdated: window.E0001_BUILD?.updated ?? null,
    centerStatsAriaLabel: "Routes summary",
    centerStats: computeHeaderCenterStats(),
    directMode: {
      active: swDirectModeActive,
      reloading: swDirectReloading,
      title:
        "Direct Mode active (MV3 worker offline — Sync & Load still work). Click to reload extension worker.",
      onReload: () => reloadExtensionWorker(),
    },
    logItems: logEntries,
    logEmptyText: "No tab activity yet.",
    openTabTitle: "Open Cookie Bridge in full browser tab",
    settingsTitle: "Settings — open Cookie Bridge on Web",
    onOpenTab: () => openCookieBridgeInFullTab(),
    onOpenSettings: () => openSettingsModal(),
  };

  if (chromeController) {
    chromeController.update({ sidebar: sidebarProps, header: headerProps });
  } else {
    chromeController = mountHubExtensionChrome({
      sidebarEl: sidebarRootEl,
      headerEl: headerRootEl,
      sidebar: sidebarProps,
      header: headerProps,
    });
  }
}

bindHubWorkspaceUserModal({
  modalEl: userModalEl,
  onClose: () => closeUserModal(),
  onRefresh: () => refreshSessionFromTool(),
  onSignOut: () => doLogout(),
  onSave: async ({ pendingPassword, profilePatch }) => {
    const pwd = String(pendingPassword || "").trim();
    const patch = profilePatch && typeof profilePatch === "object" ? profilePatch : null;
    const profileDirty = Boolean(
      patch &&
        ((patch.username !== undefined && patch.username !== currentUserLoginId) ||
          (patch.contactEmail !== undefined && patch.contactEmail !== currentUserEmail) ||
          (patch.avatarUrl !== undefined && patch.avatarUrl !== currentUserAvatarUrl) ||
          patch.fullName !== currentUserFullName ||
          patch.phone !== currentUserPhone ||
          patch.zalo !== (currentUserZalo || currentUserPhone) ||
          patch.telegram !== currentUserTelegram ||
          patch.meta !== currentUserMeta ||
          patch.notes !== currentUserNotes),
    );
    if (!pwd && !profileDirty) {
      showToast("No pending changes.", "success", 2000);
      return;
    }
    if (pwd && pwd.length < 6) {
      showToast("Password must be at least 6 characters.", "error", 4500);
      return;
    }
    const saveBtn = document.getElementById("user-modal-save");
    saveBtn?.setAttribute("disabled", "");
    saveBtn?.classList.add("hub-tool-detail-modal__confirm--disabled");
    const { identity, auth } = await readStoredHubIdentity();

    if (profileDirty && patch) {
      const targetUserId = currentHubUserId || identity?.user_id || currentUserId;
      const profRes = await updateWorkspaceOwnProfile(identity, targetUserId, patch);
      if (!profRes.ok) {
        saveBtn?.removeAttribute("disabled");
        saveBtn?.classList.remove("hub-tool-detail-modal__confirm--disabled");
        showToast(profRes.message || "Unable to save profile.", "error", 5000);
        return;
      }
      const changes = [];
      const diffField = (field, before, after) => {
        const b = String(before || "").trim();
        const a = String(after || "").trim();
        if (b !== a) changes.push({ field, before: b, after: a });
      };
      if (patch.username !== undefined && patch.username) {
        diffField("username", currentUserLoginId, patch.username);
        currentUserLoginId = patch.username;
      }
      if (patch.contactEmail !== undefined) {
        diffField("email", currentUserEmail, patch.contactEmail);
        currentUserEmail = patch.contactEmail;
      }
      if (patch.avatarUrl !== undefined) {
        diffField("avatar", currentUserAvatarUrl ? "photo" : "", patch.avatarUrl ? "photo" : "");
        currentUserAvatarUrl = patch.avatarUrl;
      }
      diffField("fullName", currentUserFullName, patch.fullName);
      diffField("phone", currentUserPhone, patch.phone);
      diffField("zalo", currentUserZalo || currentUserPhone, patch.zalo);
      diffField("telegram", currentUserTelegram, patch.telegram);
      diffField("meta", currentUserMeta, patch.meta);
      diffField("note", currentUserNotes, patch.notes);
      currentUserFullName = patch.fullName;
      currentUserPhone = patch.phone;
      currentUserZalo = patch.zalo;
      currentUserTelegram = patch.telegram;
      currentUserMeta = patch.meta;
      currentUserNotes = patch.notes;
      applyHeaderUserFromStatus({ sessionReady: true });
      populateHubWorkspaceUserModal(cachedUserModalData());
      pushTabActivity("Profile updated");
      if (changes.length) {
        const summary = changes
          .map((c) => `${c.field}: ${c.before || "—"} → ${c.after || "—"}`)
          .join(" · ");
        await commitUserAccountAuditEntry({
          at: new Date().toISOString(),
          message: summary,
          changes,
        });
      }
    }

    if (pwd) {
      const res = await updateExtensionUserPassword(pwd, {
        identity,
        auth,
        loginId: currentUserLoginId,
        identityStorageKey: STORAGE_IDENTITY,
        authStorageKey: STORAGE_AUTH,
      });
      if (!res.ok) {
        saveBtn?.removeAttribute("disabled");
        saveBtn?.classList.remove("hub-tool-detail-modal__confirm--disabled");
        showToast(res.message || "Unable to save password.", "error", 5000);
        return;
      }
      if (userModalEl) delete userModalEl.dataset.pendingPassword;
      const pwdEl = document.getElementById("user-field-password");
      if (pwdEl) {
        pwdEl.textContent = "New password (min 6 characters)";
        pwdEl.classList.add("hub-adm-click-edit__text--empty");
      }
      pushTabActivity("Password changed");
      await commitUserAccountAuditEntry({
        at: new Date().toISOString(),
        message: "Password changed",
        changes: [{ field: "password", before: "••••••••", after: "••••••••" }],
      });
    }

    renderTabActivityLog();
    showToast(pwd && !profileDirty ? "Password updated." : "Profile saved.", "success", 3200);
  },
});

renderVersionMeta(chrome.runtime?.getManifest?.()?.version);
syncAuthGateModalUi();

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopActivityRelativeTick();
  else if (lastBindings.length) ensureActivityRelativeTick();
});
window.addEventListener("pagehide", stopActivityRelativeTick);

function formatApplyResult(res) {
  const n = res.applied ?? 0;
  const t = res.total ?? res.decrypted ?? n;
  const failed = res.failedNames ?? [];
  let msg = `Loaded ${n}/${t} cookies from vault`;
  if (res.jarAfter != null) msg += ` · jar ${res.jarAfter}`;
  if (failed.length) msg += ` — failed: ${failed.slice(0, 6).join(", ")}`;
  if (res.vaultStale) msg += " — re-sync on source browser (vault mismatch)";
  if (res.tabsRefreshed > 0) msg += ` · refreshed ${res.tabsRefreshed} tab(s)`;
  else if (n > 0) msg += " — site tab ready";
  return msg;
}

function runApplyVault() {
  runApplyVaultForBinding(getSelectedBinding());
}

// Manual-only policy: no ?auto=sync|apply-vault from URL (use Sync / Load buttons per route).
