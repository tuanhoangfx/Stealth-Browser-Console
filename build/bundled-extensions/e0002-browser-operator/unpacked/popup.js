import {
  buildHubDirectoryProfileHintContent,
  HUB_ACTIVITY_AGE_HINT_LINES,
} from "./hub-directory-column-hints.js";
import { showToast } from "./toast.js";
import { HUB_ROUTE_STATUS_ICON_SVGS } from "./hub-route-status-icons.js";
import {
  bindHubWorkspaceUserModal,
  closeHubWorkspaceUserModal,
  formatP0020ActionLastRunMeta,
  formatP0020ActionScheduleMeta,
  getE0002ShortcutCatalog,
  isMacOsPlatform,
  mountHubExtensionAuthGateModal,
  mountHubExtensionChrome,
  mountHubExtensionDirectoryTable,
  mountHubExtensionFilterBar,
  mountHubExtensionSelectDropdown,
  mountHubExtensionSettingsModal,
  mountHubExtensionTablePager,
  mountHubWorkspaceUserModal,
  openHubWorkspaceUserModal,
  P0020_CORE_ACTION_META,
  populateHubWorkspaceUserModal,
  renderHubUserModalLog,
  resolveE0002P0020ActionCatalog,
  splitHubShortcutKeys,
} from "./hub-workspace-user-modal.js";
import {
  hydrateHubDomIcons,
  renderHubIconHtml,
} from "./hub-vanilla/hub-icon-hydration-vanilla.mjs";
import {
  applyHubUserZoomPct,
  HUB_USER_ZOOM_STEPS,
  hubUserZoomStepIndex,
  initHubUserZoom,
  readHubUserZoomPct,
} from "./hub-user-zoom-lite.js";
import {
  STORAGE_E0002_DATA_AUTH,
  STORAGE_E0002_DETECTED_PROFILE,
  STORAGE_E0002_HUB_IDENTITY,
  STORAGE_E0002_NEWTAB_MODE,
} from "./supabase-config.js";
import {
  hubWorkspaceIdentityLabel,
  isHubTechnicalAuthEmail,
  looksLikeEmail,
} from "./vendor/hub-identity/hub-login.js";
import {
  formatAuthGateError,
  probeExtensionHubEndpoints,
  probeExtensionMaintenanceBanner,
  requestHubPasswordReset,
  shouldProbeExtensionHubAuth,
  signInWorkspaceDual,
} from "./auth-session.js";
import { createWebTabController } from "./popup-web-tab.js";
import { detectServiceFromUrl, normalizeProfileCode } from "./service-catalog.js";
import { probeActiveBrowserTab as probeActiveBrowserTabShared } from "./hub-vanilla/dist/hub-stealth-profile-detect.mjs";
import { generateStandardVaultPassword } from "./vault-plan-capture.js";

const P0002_BASES = [
  window.E0002_BUILD?.socialHubApi || "http://127.0.0.1:3002",
  window.E0002_BUILD?.socialHubWeb || "http://127.0.0.1:5174",
  "http://100.88.80.113:8814",
];

const ACTIVITY_HOUR_MS = 3600_000;
const ACTIVITY_DAY_MS = 86400_000;

const ICONS = {
  ...HUB_ROUTE_STATUS_ICON_SVGS,
  access: '<svg viewBox="0 0 24 24"><path d="M9 12l2 2 4-4"/><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg>',
  chevron: '<svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>',
  chevronRight: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path d="m2 8 4 2 3-5 3 5 3-5 3 5 4-2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/></svg>',
  external: '<svg viewBox="0 0 24 24"><path d="M14 3h7v7"/><path d="M21 3 10 14"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
  fingerprint: '<svg viewBox="0 0 24 24"><path d="M12 10a4 4 0 0 1 4 4"/><path d="M12 6a8 8 0 0 1 8 8"/><path d="M12 14v4"/><path d="M8 10.2A4 4 0 0 0 8 18"/><path d="M4.6 9A8 8 0 0 0 6 20"/></svg>',
  gauge: '<svg viewBox="0 0 24 24"><path d="M12 14 16 8"/><path d="M4 14a8 8 0 1 1 16 0"/></svg>',
  key: '<svg viewBox="0 0 24 24"><circle cx="8" cy="15" r="4"/><path d="M12 13.5 20 5.5"/><path d="M17 5.5h3v3"/><path d="m16 8 2 2"/></svg>',
  layers: '<svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 18 9 5 9-5"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  logout: '<svg viewBox="0 0 24 24"><path d="M10 17l-1 0a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4h1"/><path d="M15 7l5 5-5 5"/><path d="M20 12H10"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  message: '<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-8 8H5l-2 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.4 2.1L8.1 9.6a16 16 0 0 0 6.3 6.3l1.2-1.2a2 2 0 0 1 2.1-.4c.8.3 1.7.5 2.6.6A2 2 0 0 1 22 16.9Z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
  route: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13.5 13.5 0 0 1 0 18"/><path d="M12 3a13.5 13.5 0 0 0 0 18"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6l-7-3Z"/></svg>',
  status: '<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>',
  stickyNote: '<svg viewBox="0 0 24 24"><path d="M15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9Z"/><path d="M15 3v6h6"/></svg>',
  sync: '<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 0 0-15.5-6.2L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 15.5 6.2L21 16"/><path d="M21 21v-5h-5"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
  userPlus: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4"/><path d="M2 21a8 8 0 0 1 13-6"/><path d="M19 8v6"/><path d="M16 11h6"/></svg>',
  userRound: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></svg>',
  vault: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M12 9v6"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  tag: '<svg viewBox="0 0 24 24"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/></svg>',
  fileText:
    '<svg viewBox="0 0 24 24"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>',
  settings:
    '<svg viewBox="0 0 24 24"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/></svg>',
};

const OPERATOR_COLUMN_HEADER_EMOJI = {
  operator: "🧩",
  actions: "▶️",
  status: "🚦",
  scope: "🎯",
  metrics: "📊",
  synced: "🔄",
};

const OPERATOR_COLUMN_HINTS = {
  operator: {
    title: "Operator Module",
    description: "In-page MV3 content script or background P0020 Vault / Multi-Source Solver module.",
    optionsLabel: "Badges",
    lines: [
      { emoji: "🔐", label: "Vault Auto-Fill", detail: "Zero-select Mail, Password, TOTP & Email OTP" },
      { emoji: "🏷️", label: "Tab pill", detail: "Highlights module active on current browser tab" },
    ],
  },
  actions: {
    title: "Action",
    description: "Trigger auto-fill on active tab, run solver self-test, or configure module.",
    optionsLabel: "Actions",
    lines: [
      { icon: "bolt", toneClass: "hint-tone-accent", label: "Trigger / Test", detail: "Run operator immediately on active tab" },
      { icon: "external", toneClass: "hint-tone-accent", label: "Open / Vault", detail: "Open platform URL or switch to Vault tab" },
      { icon: "sync", toneClass: "hint-tone-accent", label: "Refresh / Sync", detail: "Refresh live telemetry from P0020 / P0003" },
    ],
  },
  status: {
    title: "Status",
    description: "Live readiness of each Browser Operator subsystem.",
    optionsLabel: "States",
    lines: [
      { icon: "check", toneClass: "hint-tone-ok", label: "OK", detail: "Signed in, injected & ready for auto-fill" },
      { icon: "scan", toneClass: "hint-tone-ready", label: "Ready", detail: "Standby fallback until remote check completes" },
      { icon: "alertTriangle", toneClass: "hint-tone-error", label: "Locked", detail: "Sign in to E0002 to unlock P0020 sync" },
    ],
  },
  scope: {
    title: "Match Scope",
    description: "Manifest URL match patterns and frame injection scope (Top frame vs All frames).",
    optionsLabel: "Hover cell",
    lines: [
      { icon: "link", toneClass: "hint-tone-accent", label: "Pattern", detail: "Hover any truncated row cell to inspect full scope" },
    ],
  },
  metrics: buildHubDirectoryProfileHintContent({
    title: "Metrics",
    scopeIntro: "Active P0003 profile code, matched P0020 service slot, or Multi-Source Captcha Solver pool.",
  }),
  synced: {
    title: "Last Updated",
    description: "Most recent status sync with P0020 Data Box, P0003 Stealth (:6003), or Social Hub (:3002).",
    optionsLabel: "Activity age",
    lines: HUB_ACTIVITY_AGE_HINT_LINES,
  },
};

function formatRelativeAge(tsMs) {
  if (!Number.isFinite(tsMs) || tsMs <= 0) return "Just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function formatExactTimestampCompact(tsMs) {
  const d = Number.isFinite(tsMs) && tsMs > 0 ? new Date(tsMs) : new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)}`;
}

function resolveTimestampToneClass(tsMs) {
  if (!Number.isFinite(tsMs) || tsMs <= 0) return "active";
  const ageMs = Math.max(0, Date.now() - tsMs);
  if (ageMs <= 3600_000) return "active";
  if (ageMs <= 86400_000) return "idle";
  return "offline";
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function icon(name, className = "ui-icon", opts = {}) {
  return renderHubIconHtml(name, { className, svgIcons: ICONS, ...opts });
}

function hydrateStaticIcons() {
  hydrateHubDomIcons(document, { svgIcons: ICONS });
}

initHubUserZoom();
applyHubUserZoomPct(readHubUserZoomPct());

/* ── DOM Elements ──────────────────────────────────────────────────────── */
const appShellEl = document.querySelector(".shell");
const sidebarRootEl = document.getElementById("hub-extension-sidebar-root");
const headerRootEl = document.getElementById("hub-extension-header-root");

const tabPanelOperators = document.getElementById("tab-panel-operators");
const tabPanelWeb = document.getElementById("tab-panel-web");
const tabPanelVault = document.getElementById("tab-panel-vault");
const tabPanelSolver = document.getElementById("tab-panel-solver");

const operatorFilterBarRootEl = document.getElementById("operator-filter-bar-root");
const operatorTableWrapEl = document.getElementById("operator-table-wrap");
const operatorTablePagerEl = document.getElementById("operator-table-pager");
const webFilterBarRootEl = document.getElementById("web-filter-bar-root");
const webTableWrapEl = document.getElementById("web-table-wrap");
const webTablePagerEl = document.getElementById("web-table-pager");
let chromeController = null;
let authGateController = null;
let operatorFilterBarController = null;
let operatorTableController = null;
let operatorPagerController = null;
let settingsModalController = null;
const MAX_VISIBLE_OPERATORS = 8;
let operatorPageIndex = 0;

const webTabController = createWebTabController({
  webFilterBarRootEl,
  webTableWrapEl,
  webTablePagerEl,
  storageDataAuthKey: STORAGE_E0002_DATA_AUTH,
  getSessionReady: () => sessionReadyCache,
  getActiveTabInfo: () => activeTabInfo,
  getDetectedProfileCode: () => detectedProfileState.code || "",
  getActiveScreen: () => activeScreen,
  sendRuntimeMessage: (msg) => sendRuntimeMessage(msg),
  enforceAuthGateChrome: (ready) => enforceAuthGateChrome(ready),
  readLocalStorageSafe: (keys) => readLocalStorageSafe(keys),
  pushActivityLog: (entry) => pushActivityLog(entry),
  showToast,
  icon: (name, cls) => icon(name, cls),
  setCenterStats: (stats) => {
    currentHeaderCenterStats = stats;
    syncExtensionChromeUi();
  },
});
const renderWebTable = () => webTabController.renderWebTable();
const loadWebSheetDirectory = (opts) => webTabController.loadWebSheetDirectory(opts);

const vaultProfileBadge = document.getElementById("vaultProfileBadge");
const vaultServiceValue = document.getElementById("vaultServiceValue");
const vaultMatchedValue = document.getElementById("vaultMatchedValue");
const vaultAutoMatchPill = document.getElementById("vaultAutoMatchPill");
const vaultAccountSelect = document.getElementById("vaultAccountSelect");
const vaultAccountDdRoot = document.getElementById("vault-account-dd-root");
const vaultDetailBox = document.getElementById("vaultDetailBox");
const vaultStatusMsg = document.getElementById("vaultStatusMsg");
const vaultCopyEmailBtn = document.getElementById("vaultCopyEmailBtn");
const vaultCopyPassBtn = document.getElementById("vaultCopyPassBtn");
const vaultCopyTotpBtn = document.getElementById("vaultCopyTotpBtn");
const vaultCopyTotpLabel = document.getElementById("vaultCopyTotpLabel");
const vaultMagicLinkBtn = document.getElementById("vaultMagicLinkBtn");
const vaultOpenMailBtn = document.getElementById("vaultOpenMailBtn");
const vaultCheckPlanGraphBtn = document.getElementById("vaultCheckPlanGraphBtn");
const vaultAutofillTabBtn = document.getElementById("vaultAutofillTabBtn");
const vaultP0020ActionSelect = document.getElementById("vaultP0020ActionSelect");
const vaultP0020ActionDdRoot = document.getElementById("vault-p0020-action-dd-root");
const vaultRunP0020ActionBtn = document.getElementById("vaultRunP0020ActionBtn");
const vaultCaptureAccountInput = document.getElementById("vaultCaptureAccountInput");
const vaultCapturePassInput = document.getElementById("vaultCapturePassInput");
const vaultCaptureSecretInput = document.getElementById("vaultCaptureSecretInput");
const vaultCaptureMsg = document.getElementById("vaultCaptureMsg");
const vaultCaptureGenPwBtn = document.getElementById("vaultCaptureGenPwBtn");
const vaultCaptureGenPwLabel = document.getElementById("vaultCaptureGenPwLabel");
const vaultCaptureScanQrBtn = document.getElementById("vaultCaptureScanQrBtn");
const vaultCaptureSaveBtn = document.getElementById("vaultCaptureSaveBtn");

const activeTierBadge = document.getElementById("activeTierBadge");
const nineRouterInfo = document.getElementById("nineRouterInfo");
const solvedStats = document.getElementById("solvedStats");
const providerSelect = document.getElementById("providerSelect");
const solverProviderDdRoot = document.getElementById("solver-provider-dd-root");
let vaultAccountDdController = null;
let vaultP0020ActionDdController = null;
let solverProviderDdController = null;

const SOLVER_PROVIDER_OPTIONS = [
  {
    value: "auto",
    label: "Auto Waterfall (Multi-Source → Vision AI)",
    emoji: "⚡",
    badge: "Recommended",
    badgeTone: "emerald",
  },
  {
    value: "9router_vision",
    label: "9Router Vision AI Only",
    emoji: "🤖",
    badge: "$0 Included",
    badgeTone: "emerald",
  },
  {
    value: "omocaptcha",
    label: "OmoCaptcha API (FunCaptcha / TikTok / Grid)",
    emoji: "🛡️",
    badge: "VN API",
    badgeTone: "indigo",
  },
  {
    value: "capsolver",
    label: "CapSolver Commercial API",
    emoji: "🔑",
    badge: "API Key",
    badgeTone: "indigo",
  },
  {
    value: "2captcha",
    label: "2Captcha Commercial API",
    emoji: "🔐",
    badge: "API Key",
    badgeTone: "indigo",
  },
  {
    value: "anticaptcha",
    label: "Anti-Captcha API",
    emoji: "⚙️",
    badge: "API Key",
    badgeTone: "indigo",
  },
  {
    value: "yescaptcha",
    label: "YesCaptcha API",
    emoji: "🌐",
    badge: "API Key",
    badgeTone: "indigo",
  },
];

function syncSolverProviderDropdownUi() {
  const val = providerSelect?.value || "auto";
  const props = {
    id: "solver-provider-dd",
    value: val,
    options: SOLVER_PROVIDER_OPTIONS,
    triggerEmoji: "🛡️",
    searchable: false,
    ariaLabel: "Preferred Captcha Solver Provider",
    onChange: (nextVal) => {
      if (providerSelect) {
        providerSelect.value = nextVal;
        providerSelect.dispatchEvent(new Event("change", { bubbles: true }));
      }
      syncSolverProviderDropdownUi();
    },
  };
  if (solverProviderDdController) {
    solverProviderDdController.update(props);
  } else {
    solverProviderDdController = mountHubExtensionSelectDropdown(solverProviderDdRoot, props);
  }
}
const omocaptchaKeyInput = document.getElementById("omocaptchaKey");
const capsolverKeyInput = document.getElementById("capsolverKey");
const twocaptchaKeyInput = document.getElementById("twocaptchaKey");
const anticaptchaKeyInput = document.getElementById("anticaptchaKey");
const yescaptchaKeyInput = document.getElementById("yescaptchaKey");
const solverReadyProvidersBadge = document.getElementById("solverReadyProvidersBadge");
const solverSupportedTypesInfo = document.getElementById("solverSupportedTypesInfo");
const solverBreakdownGrid = document.getElementById("solverBreakdownGrid");
const solverRefreshBalancesBtn = document.getElementById("solverRefreshBalancesBtn");
const solverAdaptiveMatrixCard = document.getElementById("solverAdaptiveMatrixCard");
const solverAdaptiveMatrixBody = document.getElementById("solverAdaptiveMatrixBody");
const solverAdaptiveStrategyBadge = document.getElementById("solverAdaptiveStrategyBadge");
const solverRecentSolvesCard = document.getElementById("solverRecentSolvesCard");
const solverRecentSolvesList = document.getElementById("solverRecentSolvesList");
const solverAvgLatencyBadge = document.getElementById("solverAvgLatencyBadge");
const saveBtn = document.getElementById("saveBtn");
const testBtn = document.getElementById("testBtn");
const statusMsg = document.getElementById("statusMsg");

const extensionLoginModal = document.getElementById("extension-login-modal");
const userModalEl = document.getElementById("user-modal");
const settingsModal = document.getElementById("settings-modal");

function parseScreenFromHash(rawHash) {
  const h = String(rawHash || "").replace(/^#/, "").trim().toLowerCase();
  return h === "web" || h === "solver" || h === "vault" || h === "operators" ? h : "";
}

/* ── State ─────────────────────────────────────────────────────────────── */
let activeScreen = parseScreenFromHash(window.location?.hash) || "operators";
let newTabModeState = "directory";
let swDirectModeActive = false;
let swDirectReloading = false;
let sessionReadyCache = false;
let loginMode = "signin";
let loginInFlight = false;
let loginBannerProbeSeq = 0;
let loginDiagProbeSeq = 0;
let loginBusyLabel = "Signing in…";
let loginErrorText = "";
let loginDiagText = "";
let loginStatusBannerText = "";
let currentSidebarTierLabel = "Vision AI";
let currentHeaderCenterStats = [];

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

let detectedProfileState = { code: "", name: "", id: "" };
let latestVaultAssist = {
  service: "",
  accounts: [],
  activeAccount: null,
  autoMatched: false,
};

let latestSolverState = {
  remote: null,
  stored: {},
  activeTier: "9router_vision",
  lastCheckedAt: Date.now(),
};
const selectedOperatorIds = new Set();
let lastClickedIndex = -1;
const activityLogEntries = [];
let activeTabInfo = {
  id: null,
  url: "",
  host: "",
};

const operatorFilters = {
  query: "",
  platform: "all",
  status: "all",
};

const FILTER_DEFS = {
  platform: {
    label: "Platform",
    triggerEmoji: "🏷️",
    searchPlaceholder: "Search platform...",
    options: [
      { value: "vault", label: "P0020 Vault", emoji: "🔐" },
      { value: "solver", label: "Multi-Solver Captcha", emoji: "🛡️" },
      { value: "facebook", label: "Facebook", emoji: "📘" },
      { value: "checkout", label: "Stripe / Checkout", emoji: "💳" },
      { value: "muse", label: "Muse AI", emoji: "🎬" },
    ],
  },
  status: {
    label: "Status",
    triggerEmoji: "🚦",
    searchPlaceholder: "Search status...",
    options: [
      { value: "ok", label: "OK", emoji: "✅" },
      { value: "ready", label: "Ready", emoji: "⚡" },
    ],
  },
};

/* ── Direct Mode & Worker Messaging ────────────────────────────────────── */
function isWorkerTransportError(errMessage) {
  const msg = String(errMessage || "");
  return /Receiving end does not exist|Could not establish connection|Extension context invalidated|message port closed/i.test(
    msg,
  );
}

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
  showToast("Reloading E0002 extension worker…", "info", 2200);
  setTimeout(() => {
    try {
      chrome.runtime.reload();
    } catch {
      swDirectReloading = false;
      syncExtensionChromeUi();
    }
  }, 80);
}

function sendRuntimeMessage(payload, timeoutMs = 8000) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({ __transportError: "Worker response timeout" });
    }, Math.max(1500, timeoutMs));
    try {
      chrome.runtime.sendMessage(payload, (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        const lastErr = chrome.runtime?.lastError;
        if (lastErr) {
          resolve({ __transportError: String(lastErr.message || lastErr) });
          return;
        }
        resolve(res ?? { __transportError: "Empty worker response" });
      });
    } catch (err) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ __transportError: String(err?.message || err) });
    }
  });
}

async function fetchP0002JsonDirect(pathname, options = {}) {
  for (const base of P0002_BASES) {
    try {
      const res = await fetch(`${base}${pathname}`, {
        ...options,
        headers: {
          "content-type": "application/json",
          ...(options.headers || {}),
        },
        signal: AbortSignal.timeout(options.timeoutMs || 6000),
      });
      if (res.ok) return await res.json();
    } catch {
      /* try next port */
    }
  }
  return null;
}

async function readLocalStorageSafe(keys = null) {
  try {
    return (await chrome.storage?.local?.get(keys)) || {};
  } catch {
    return {};
  }
}

async function writeLocalStorageSafe(patch) {
  try {
    await chrome.storage?.local?.set(patch);
  } catch {
    /* ignore */
  }
}

/* ── Mandatory Hub + Data Box Login Gate & User Account Modal ──────────── */
function sidebarUsernameLabel() {
  const resolved = hubWorkspaceIdentityLabel({
    loginId: currentUserLoginId,
    contactEmail: currentUserEmail,
    authEmail: currentUserEmail,
  });
  return resolved || currentUserDisplayLabel || (sessionReadyCache ? "User" : "Sign In");
}

function applyHeaderUserFromStatus(data) {
  if (!data) return;
  if (data.detectedProfile?.code) {
    detectedProfileState = {
      code: normalizeProfileCode(data.detectedProfile.code),
      name: String(data.detectedProfile.name || data.detectedProfile.code),
      id: String(data.detectedProfile.id || ""),
    };
  }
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
    currentUserDisplayLabel = data.userDisplayLabel || data.userLoginId || currentUserEmail || "";
  }
  if (data.userRole !== undefined) currentUserRole = data.userRole || "";
  if (data.userProvider !== undefined) currentUserProvider = data.userProvider || "";
  if (data.userCreatedAt !== undefined) currentUserCreatedAt = data.userCreatedAt || "";
  if (data.userLastSignInAt !== undefined) currentUserLastSignInAt = data.userLastSignInAt || "";

  const ready = data.sessionReady !== undefined ? Boolean(data.sessionReady) : sessionReadyCache;
  if (data.sessionReady !== undefined) sessionReadyCache = ready;
  syncExtensionChromeUi();
}

function syncAuthGateModalUi() {
  const props = {
    brandIconSrc: "icons/e0002.svg",
    title: "Welcome to Browser Operator",
    toolInfo: "E0002 · Browser Operator — P0020 vault auto-fill & P0003 sync",
    mode: loginMode,
    canDismiss: Boolean(sessionReadyCache),
    busy: loginInFlight,
    busyLabel: loginBusyLabel,
    errorMessage: loginErrorText,
    diagMessage: loginDiagText,
    statusBannerMessage: loginStatusBannerText,
    onModeChange: (nextMode) => setLoginMode(nextMode),
    onDismiss: () => {
      if (sessionReadyCache) hideLoginModal();
    },
    onClearMessage: () => clearLoginMessage(),
    onForgotPassword: (login) => {
      if (!login) {
        showLoginMessage("Enter your username, email, or phone first.");
        return;
      }
      setLoginBusy(true, "Sending reset link…");
      void sendRuntimeMessage({ type: "E0002_AUTH_FORGOT_PASSWORD", login })
        .then((res) => {
          if (res && !res.__transportError && res.message) {
            showLoginMessage(res.message);
            return;
          }
          return requestHubPasswordReset(login).then((msg) => showLoginMessage(msg));
        })
        .finally(() => setLoginBusy(false));
    },
    onSubmit: ({ login, password, mode, contactEmail }) => {
      if (mode === "signup" && !looksLikeEmail(login)) {
        if (!contactEmail || !looksLikeEmail(contactEmail) || isHubTechnicalAuthEmail(contactEmail)) {
          showLoginMessage("Enter a valid contact email.");
          return;
        }
      }
      void submitLoginForm(login, password, mode, contactEmail);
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

function clearLoginMessage() {
  loginDiagProbeSeq += 1;
  loginErrorText = "";
  loginDiagText = "";
  syncAuthGateModalUi();
}

function setLoginBusy(busy, label = "Signing in…") {
  loginInFlight = busy;
  loginBusyLabel = label;
  if (busy) {
    loginDiagProbeSeq += 1;
    loginErrorText = "";
    loginDiagText = "";
  }
  syncAuthGateModalUi();
}

function showLoginMessage(text) {
  const formatted = formatAuthGateError(text, loginMode);
  loginErrorText = formatted;
  loginDiagText = "";
  syncAuthGateModalUi();
  if (shouldProbeExtensionHubAuth(formatted)) {
    const seq = ++loginDiagProbeSeq;
    void probeExtensionHubEndpoints()
      .then((diag) => {
        if (seq !== loginDiagProbeSeq) return;
        loginDiagText = diag.summary;
        syncAuthGateModalUi();
      })
      .catch(() => {});
  }
}

function ensurePopupP0003SsoBar(p0003Status) {
  const modal = document.getElementById("extension-login-modal");
  if (!modal) return;
  const card = modal.querySelector(".hub-auth-card") || modal.firstElementChild;
  if (!card) return;
  let bar = document.getElementById("e0002-popup-p0003-sso-bar");
  const show = Boolean(p0003Status?.hasP0003Account && !p0003Status?.blocked8xxx);
  if (!show) {
    if (bar) bar.hidden = true;
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "e0002-popup-p0003-sso-bar";
    bar.style.cssText =
      "margin-top:10px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.16);display:flex;flex-direction:column;gap:6px;";
    bar.innerHTML =
      '<button type="button" id="e0002-popup-p0003-sso-btn" style="width:100%;height:34px;border-radius:8px;border:1px solid rgba(99,102,241,0.45);background:rgba(99,102,241,0.16);color:#c7d2fe;font-size:12px;font-weight:600;cursor:pointer;"></button>';
    card.appendChild(bar);
    const btn = document.getElementById("e0002-popup-p0003-sso-btn");
    btn?.addEventListener("click", async () => {
      if (loginInFlight) return;
      setLoginBusy(true, "Signing in from P0003…");
      try {
        const res = await sendRuntimeMessage({ type: "E0002_AUTH_SIGN_IN_WITH_P0003" });
        if (!res || res.__transportError || !res.ok) {
          showLoginMessage(res?.error || "Could not sign in with P0003 account.");
          return;
        }
        applyHeaderUserFromStatus(res);
        enforceAuthGateChrome(true);
        showToast(`Signed in from P0003 as ${sidebarUsernameLabel()}.`, "success", 2600);
        pushActivityLog(`Auto-signed in from P0003 (${sidebarUsernameLabel()})`);
        await Promise.all([loadSolverStatus(false), loadVaultAssistForActiveTab()]);
      } finally {
        setLoginBusy(false);
      }
    });
  }
  bar.hidden = false;
  const btn = document.getElementById("e0002-popup-p0003-sso-btn");
  if (btn) {
    const label = p0003Status.displayLabel || p0003Status.accountEmail || "P0003";
    btn.textContent = `Continue with P0003 (${label})`;
  }
}

function showLoginModal() {
  if (!extensionLoginModal) return;
  loginMode = "signin";
  loginErrorText = "";
  loginDiagText = "";
  loginStatusBannerText = "";
  syncAuthGateModalUi();
  authGateController?.open();
  appShellEl?.classList.add("shell--auth-locked");
  void sendRuntimeMessage({ type: "E0002_AUTH_P0003_STATUS" }).then((p0003) => {
    if (p0003 && !p0003.__transportError) ensurePopupP0003SsoBar(p0003);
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
}

function hideLoginModal() {
  authGateController?.close();
  if (extensionLoginModal) extensionLoginModal.hidden = true;
  if (sessionReadyCache) {
    appShellEl?.classList.remove("shell--auth-locked");
  }
  loginInFlight = false;
  loginErrorText = "";
  loginDiagText = "";
  loginStatusBannerText = "";
  loginBannerProbeSeq += 1;
  syncAuthGateModalUi();
}

function enforceAuthGateChrome(ready) {
  sessionReadyCache = Boolean(ready);
  if (sessionReadyCache) {
    appShellEl?.classList.remove("shell--auth-locked");
    hideLoginModal();
  } else {
    appShellEl?.classList.add("shell--auth-locked");
    showLoginModal();
  }
}

async function submitLoginForm(login, password, mode, contactEmail) {
  if (loginInFlight) return;
  setLoginBusy(true, mode === "signup" ? "Creating account…" : "Signing in…");
  try {
    const res = await sendRuntimeMessage({
      type: "E0002_AUTH_SIGN_IN",
      login,
      password,
      mode,
      contactEmail,
    });
    if (res && !res.__transportError) {
      setDirectModeActive(false);
      if (!res.ok) {
        showLoginMessage(res.error || "Sign-in failed.");
        return;
      }
      const pwEl = document.getElementById("extension-login-password");
      if (pwEl instanceof HTMLInputElement) pwEl.value = "";
      applyHeaderUserFromStatus(res);
      enforceAuthGateChrome(true);
      showToast(`Signed in as ${sidebarUsernameLabel()} — synced with P0020.`, "success", 2600);
      pushActivityLog(`Signed in as ${sidebarUsernameLabel()}`);
      await Promise.all([loadSolverStatus(false), loadVaultAssistForActiveTab()]);
      return;
    }

    // Direct Mode sign-in fallback when worker is suspended
    setDirectModeActive(true);
    const directSigned = await signInWorkspaceDual(login, password, mode);
    await writeLocalStorageSafe({
      [STORAGE_E0002_HUB_IDENTITY]: directSigned.identity,
      [STORAGE_E0002_DATA_AUTH]: directSigned.data,
    });
    const pwEl = document.getElementById("extension-login-password");
    if (pwEl instanceof HTMLInputElement) pwEl.value = "";
    applyHeaderUserFromStatus({
      sessionReady: true,
      userId: directSigned.data?.user_id || directSigned.identity?.user_id,
      hubIdentityUserId: directSigned.identity?.user_id,
      userLoginId: directSigned.identity?.user_login_id || login,
      userDisplayLabel: directSigned.identity?.user_display_label || login,
      userEmail: directSigned.identity?.user_email_label || directSigned.identity?.user_email || "",
      userRole: directSigned.identity?.user_role || "user",
    });
    enforceAuthGateChrome(true);
    showToast(`Signed in via Direct Mode (${sidebarUsernameLabel()}).`, "success", 2600);
    pushActivityLog(`Signed in via Direct Mode (${sidebarUsernameLabel()})`);
    await Promise.all([loadSolverStatus(false), loadVaultAssistForActiveTab()]);
  } catch (err) {
    showLoginMessage(err);
  } finally {
    setLoginBusy(false);
  }
}

function cachedUserModalData() {
  return {
    userId: currentHubUserId || currentUserId,
    userEmail: currentUserEmail,
    userEmailLabel: currentUserEmail,
    userDisplayLabel: currentUserDisplayLabel,
    userLoginId: currentUserLoginId,
    userFullName: currentUserFullName,
    userPhone: currentUserPhone,
    userZalo: currentUserZalo,
    userTelegram: currentUserTelegram,
    userMeta: currentUserMeta,
    userNotes: currentUserNotes,
    userAvatarUrl: currentUserAvatarUrl,
    userRole: currentUserRole || "user",
    userProvider: currentUserProvider || "email",
    userCreatedAt: currentUserCreatedAt,
    userLastSignInAt: currentUserLastSignInAt,
    hasJwt: sessionReadyCache,
    sessionReady: sessionReadyCache,
    renderIconHtml: (name, className = "ui-icon", opts = {}) => icon(name, className, opts),
    workspaceNote:
      "E0002 syncs credentials, 2FA TOTP, Email OTP, and live sessions strictly with your signed-in P0020 Data Box account.",
  };
}

async function hydrateUserModalActivityLog() {
  const res = await sendRuntimeMessage({ type: "E0002_AUTH_GET_ACTIVITY_LOG" });
  const cloudEntries = Array.isArray(res?.entries) ? res.entries : [];
  renderHubUserModalLog(cloudEntries);
}

function openUserModal() {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  if (!userModalEl) return;
  closeFilterDropdowns();
  closeHeaderPanels();
  openHubWorkspaceUserModal(userModalEl);
  populateHubWorkspaceUserModal(cachedUserModalData());
  void hydrateUserModalActivityLog();
  void sendRuntimeMessage({ type: "E0002_AUTH_GET_STATUS", enrichProfile: true }).then((res) => {
    if (res && !res.__transportError && res.ok) {
      applyHeaderUserFromStatus(res);
      populateHubWorkspaceUserModal(cachedUserModalData());
    }
  });
}

function closeUserModal() {
  if (!userModalEl) return;
  closeHubWorkspaceUserModal(userModalEl);
}

async function performLogout() {
  closeUserModal();
  currentUserId = "";
  currentDataUserId = "";
  currentHubUserId = "";
  currentUserEmail = "";
  currentUserDisplayLabel = "";
  currentUserLoginId = "";
  currentUserFullName = "";
  currentUserPhone = "";
  currentUserZalo = "";
  currentUserTelegram = "";
  currentUserMeta = "";
  currentUserNotes = "";
  currentUserAvatarUrl = "";
  currentUserRole = "";
  latestVaultAssist = { service: "", accounts: [], activeAccount: null, autoMatched: false };

  enforceAuthGateChrome(false);
  applyHeaderUserFromStatus({ sessionReady: false, userId: "", userLoginId: "", userDisplayLabel: "", userEmail: "" });
  renderVaultPanel();
  renderOperatorTable();

  const res = await sendRuntimeMessage({ type: "E0002_AUTH_LOG_OUT" });
  if (res?.__transportError) {
    await chrome.storage?.local?.remove?.([
      STORAGE_E0002_DATA_AUTH,
      STORAGE_E0002_HUB_IDENTITY,
      "aiAuthActiveByService",
      "cursorActiveEmail",
      "cursorActiveBrowser",
    ]);
  }
  showToast("Signed out of E0002.", "success", 2200);
  pushActivityLog("Signed out");
}

if (userModalEl) {
  mountHubWorkspaceUserModal(userModalEl);
  bindHubWorkspaceUserModal({
    modalEl: userModalEl,
    onClose: () => closeUserModal(),
    onRefresh: () => {
      void sendRuntimeMessage({ type: "E0002_AUTH_GET_STATUS", enrichProfile: true, refreshProfile: true }).then(
        (res) => {
          if (res && !res.__transportError && res.ok) {
            applyHeaderUserFromStatus(res);
            populateHubWorkspaceUserModal(cachedUserModalData());
            showToast("Account & P0003 profile synced.", "success", 2200);
          }
        },
      );
    },
    onSignOut: () => {
      void performLogout();
    },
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
        showToast("No pending changes.", "info", 2000);
        return;
      }
      if (pwd && pwd.length < 6) {
        showToast("Password must be at least 6 characters.", "error", 3500);
        return;
      }
      if (profileDirty && patch) {
        const res = await sendRuntimeMessage({
          type: "E0002_AUTH_UPDATE_PROFILE",
          patch,
          logEntry: { at: new Date().toISOString(), message: "Updated profile from E0002" },
        });
        if (!res?.ok) {
          showToast(res?.message || "Profile update failed.", "error", 3800);
          return;
        }
        if (patch.username) currentUserLoginId = patch.username;
        if (patch.contactEmail !== undefined) currentUserEmail = patch.contactEmail;
        if (patch.avatarUrl !== undefined) currentUserAvatarUrl = patch.avatarUrl;
        currentUserFullName = patch.fullName;
        currentUserPhone = patch.phone;
        currentUserZalo = patch.zalo;
        currentUserTelegram = patch.telegram;
        currentUserMeta = patch.meta;
        currentUserNotes = patch.notes;
      }
      if (pwd) {
        const pwRes = await sendRuntimeMessage({
          type: "E0002_AUTH_CHANGE_PASSWORD",
          newPassword: pwd,
        });
        if (!pwRes?.ok) {
          showToast(pwRes?.message || "Password update failed.", "error", 3800);
          return;
        }
        delete userModalEl.dataset.pendingPassword;
      }
      applyHeaderUserFromStatus({ sessionReady: true });
      populateHubWorkspaceUserModal(cachedUserModalData());
      void hydrateUserModalActivityLog();
      showToast("Account updated.", "success", 2600);
    },
  });
}

/* ── Log & Chrome Sync (Mounted via @tool-workspace/hub-ui HubExtensionAppShell) ── */
function syncExtensionChromeUi() {
  const solveLines = collectRecentSolveLogLines();
  const combinedLogs = [...solveLines, ...activityLogEntries].slice(0, 25);
  const logBtnTitle =
    solveLines.length > 0 ? `Activity & Captcha log (${solveLines.length} recent solves)` : "Log";
  const hasUser = Boolean(
    sessionReadyCache &&
      (currentUserId || currentUserLoginId || currentUserDisplayLabel || currentUserEmail),
  );
  const tabTitle =
    activeScreen === "web"
      ? "Web"
      : activeScreen === "vault"
        ? "Vault"
        : activeScreen === "solver"
          ? "Solver"
          : "Operators";
  const tabIconName =
    activeScreen === "web"
      ? "route"
      : activeScreen === "vault"
        ? "key"
        : activeScreen === "solver"
          ? "shield"
          : "layers";
  const manifestVer =
    chrome.runtime?.getManifest?.()?.version || window.E0002_BUILD?.version || "0.1.40";

  const sidebarProps = {
    ariaLabel: "Browser Operator navigation",
    brandIconSrc: "icons/e0002.svg",
    brandTitle: "Operator",
    navItems: [
      { id: "sidebar-nav-operators", key: "operators", label: "Operators", iconName: "layers" },
      { id: "sidebar-nav-web", key: "web", label: "Web", iconName: "route" },
      { id: "sidebar-nav-vault", key: "vault", label: "Vault", iconName: "key" },
      { id: "sidebar-nav-solver", key: "solver", label: "Solver", iconName: "shield" },
    ],
    activeNavKey: activeScreen,
    onSelectNav: (key) => switchScreen(key),
    userChip: {
      label: hasUser ? sidebarUsernameLabel() : "Sign In",
      roleKey: hasUser ? currentUserRole : "user",
      avatarUrl: hasUser ? currentUserAvatarUrl : "",
      linked: hasUser,
      onOpenUser: () => openUserModal(),
    },
    extraFooterItems: [],
    logItems: combinedLogs,
    logEmptyText: "No operator activity yet.",
    logButtonTitle: logBtnTitle,
    onOpenSettings: () => openSettingsModal(),
  };

  const headerProps = {
    tabTitle,
    tabIconName,
    version: manifestVer,
    buildUpdated: window.E0002_BUILD?.updated ?? null,
    centerStatsAriaLabel: "Operator summary",
    centerStats: currentHeaderCenterStats,
    directMode: {
      active: swDirectModeActive,
      reloading: swDirectReloading,
      title:
        "Direct Mode active (MV3 worker offline — local solver & P0020 API still work). Click to reload extension worker.",
      onReload: () => reloadExtensionWorker(),
    },
    logItems: combinedLogs,
    logEmptyText: "No operator activity yet.",
    logButtonTitle: logBtnTitle,
    openTabTitle: "Open Browser Operator in full browser tab",
    settingsTitle: "Settings — display zoom & preferences",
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

function pushActivityLog(text) {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  activityLogEntries.unshift(`${hh}:${mm}:${ss} · ${text}`);
  if (activityLogEntries.length > 25) activityLogEntries.length = 25;
  renderLogPanels();
}

function formatSolveHistoryLine(entry) {
  if (!entry || typeof entry !== "object") return "";
  let hhmmss = "--:--:--";
  if (entry.at) {
    const d = new Date(entry.at);
    if (!Number.isNaN(d.getTime())) {
      hhmmss = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
    }
  }
  const provider = String(entry.provider || "solver");
  const subType = String(entry.subType || "captcha");
  const outcome =
    entry.solved === false && entry.reason
      ? `fail:${entry.reason}`
      : String(entry.action || (entry.solved ? "solved" : "checked"));
  const dur = Number(entry.durationMs || 0);
  return `${hhmmss} · [${provider}] ${subType} → ${outcome} (${dur}ms)`;
}

function getMergedRecentSolves(limit = 15) {
  const remoteList = Array.isArray(latestSolverState.remote?.stats?.recentSolves)
    ? latestSolverState.remote.stats.recentSolves
    : [];
  const storedList = Array.isArray(latestSolverState.stored?.recentSolves)
    ? latestSolverState.stored.recentSolves
    : [];
  const seen = new Set();
  const merged = [];
  for (const item of [...remoteList, ...storedList]) {
    if (!item || typeof item !== "object") continue;
    const dedupKey = `${item.at || ""}:${item.provider || ""}:${item.action || ""}`;
    if (seen.has(dedupKey)) continue;
    seen.add(dedupKey);
    merged.push(item);
  }
  merged.sort((a, b) => (Date.parse(b.at || "") || 0) - (Date.parse(a.at || "") || 0));
  return merged.slice(0, limit);
}

function collectRecentSolveLogLines() {
  return getMergedRecentSolves(15)
    .map((entry) => formatSolveHistoryLine(entry))
    .filter(Boolean);
}

function renderLogPanels() {
  syncExtensionChromeUi();
}

/* ── Vault Tab & Active Tab Auto-Fill Probe ────────────────────────────── */
function renderVaultPanel() {
  const profCode = detectedProfileState.code;
  if (vaultProfileBadge) {
    vaultProfileBadge.textContent = profCode ? `#${profCode} · Stealth` : "Standalone";
    vaultProfileBadge.className = profCode ? "solver-tier-badge" : "solver-tier-badge solver-tier-badge--warn";
  }

  const detectedSpec = detectServiceFromUrl(activeTabInfo.url);
  const svcName = latestVaultAssist.service || detectedSpec?.service || (activeTabInfo.host || "No Service Tab");
  if (vaultServiceValue) {
    vaultServiceValue.textContent = svcName;
  }
  if (vaultCaptureGenPwLabel) {
    vaultCaptureGenPwLabel.textContent = /^(?:chatgpt|openai)$/i.test(svcName)
      ? "Gen openXX@22222"
      : "Gen openXX@2";
  }

  const acct = latestVaultAssist.activeAccount;
  if (vaultCaptureAccountInput && !vaultCaptureAccountInput.value.trim() && acct?.account) {
    vaultCaptureAccountInput.value = acct.account;
  }
  if (vaultMatchedValue) {
    vaultMatchedValue.textContent = acct
      ? `#${acct.browser || profCode || "----"} · ${acct.account || acct.serviceUid}`
      : profCode
        ? `No ${svcName} on #${profCode}`
        : "No slot matched";
  }

  if (vaultAutoMatchPill) {
    vaultAutoMatchPill.textContent = latestVaultAssist.autoMatched && acct ? "Zero-Select Auto" : "Manual / Standby";
    vaultAutoMatchPill.className =
      latestVaultAssist.autoMatched && acct ? "solver-tier-badge" : "solver-tier-badge solver-tier-badge--warn";
  }

  if (vaultAccountSelect) {
    const list = Array.isArray(latestVaultAssist.accounts) ? latestVaultAssist.accounts : [];
    vaultAccountSelect.innerHTML = "";
    const first = document.createElement("option");
    first.value = "";
    first.textContent = list.length
      ? `-- ${svcName} Vault (${list.length}) --`
      : `-- No ${svcName} rows in your P0020 --`;
    vaultAccountSelect.appendChild(first);
    for (const item of list) {
      const opt = document.createElement("option");
      opt.value = item.id || item.account;
      const tag = profCode && item.browser === profCode ? " [Auto · Profile Match]" : "";
      opt.textContent = `#${item.browser || "----"} · ${item.account || item.serviceUid}${tag}`;
      vaultAccountSelect.appendChild(opt);
    }
    if (acct) {
      vaultAccountSelect.value = acct.id || acct.account;
    }
  }

  if (vaultAccountDdRoot) {
    const list = Array.isArray(latestVaultAssist.accounts) ? latestVaultAssist.accounts : [];
    const selectedVal = acct ? acct.id || acct.account : "";
    const ddOptions = list.map((item) => {
      const val = item.id || item.account;
      const isProfileMatch = Boolean(profCode && item.browser === profCode);
      return {
        value: val,
        label: `#${item.browser || "----"} · ${item.account || item.serviceUid}`,
        emoji: isProfileMatch ? "🎯" : "🔐",
        badge: isProfileMatch ? "Auto Match" : item.planPackage || item.status || "",
        badgeTone: isProfileMatch ? "emerald" : "indigo",
      };
    });
    const placeholderText = list.length
      ? `${svcName} Vault (${list.length} slots)`
      : `No ${svcName} slots in your P0020`;
    const ddProps = {
      id: "vault-account-dd",
      value: selectedVal,
      options: ddOptions,
      placeholder: placeholderText,
      searchPlaceholder: `Search ${svcName} accounts or #profile…`,
      triggerEmoji: "🔐",
      searchable: ddOptions.length >= 2,
      disabled: ddOptions.length === 0,
      ariaLabel: "Matched P0020 Account",
      onChange: (nextVal) => {
        if (vaultAccountSelect) {
          vaultAccountSelect.value = nextVal;
          vaultAccountSelect.dispatchEvent(new Event("change", { bubbles: true }));
        }
      },
    };
    if (vaultAccountDdController) {
      vaultAccountDdController.update(ddProps);
    } else {
      vaultAccountDdController = mountHubExtensionSelectDropdown(vaultAccountDdRoot, ddProps);
    }
  }

  if (vaultDetailBox) {
    if (!acct) {
      vaultDetailBox.textContent = profCode
        ? `Profile #${profCode} is active, and E0002 is synced to your P0020 account (${sidebarUsernameLabel()}). Open any bound service login tab to auto-fill credentials immediately.`
        : `Signed in as ${sidebarUsernameLabel()}. Open a P0003 Stealth Browser profile tab to auto-match its bound P0020 service credentials.`;
    } else {
      const maskedPw = acct.password ? `${acct.password.slice(0, 3)}••••••` : "(none)";
      const totpInfo = acct.hasTotp
        ? `${acct.totpCode || "ready"}${acct.totpRemainingSec ? ` (${acct.totpRemainingSec}s)` : ""}`
        : "Not configured";
      const metaById = new Map(P0020_CORE_ACTION_META.map((m) => [m.id, m]));
      const schedEntries = Object.entries(acct.autoTaskSchedules || {}).filter(([, v]) => Boolean(v));
      const runEntries = Object.entries(acct.autoTaskLastRuns || {}).filter(([, v]) => v && typeof v === "object" && v.at);
      const schedSummary = schedEntries.length
        ? schedEntries
            .slice(0, 2)
            .map(([k, v]) => {
              const label = metaById.get(k)?.label || k.replace(/_/g, " ");
              const parsed = formatP0020ActionScheduleMeta(v);
              return parsed ? `${label} (${parsed.badge})` : `${label} (${String(v).slice(0, 10)})`;
            })
            .join(", ")
        : "";
      const latestRun = runEntries.sort((a, b) => (Date.parse(b[1].at || "") || 0) - (Date.parse(a[1].at || "") || 0))[0];
      const latestRunMeta = latestRun ? formatP0020ActionLastRunMeta(latestRun[1]) : null;
      const latestRunTxt = latestRun
        ? `${metaById.get(latestRun[0])?.label || latestRun[0].replace(/_/g, " ")} · ${latestRunMeta ? latestRunMeta.text : latestRun[1].ok === false ? "ERR" : "OK"}`
        : "";
      const p0020AutoSummary = [schedSummary ? `Auto: ${schedSummary}` : "", latestRunTxt ? `Last: ${latestRunTxt}` : ""]
        .filter(Boolean)
        .join(" | ");
      vaultDetailBox.innerHTML = [
        `<div class="vault-detail-row"><span class="vault-detail-row__key">Service · Profile</span><span class="vault-detail-row__val">${escapeHtml(acct.service || svcName)} · #${escapeHtml(acct.browser || profCode || "----")}</span></div>`,
        `<div class="vault-detail-row"><span class="vault-detail-row__key">Account</span><span class="vault-detail-row__val">${escapeHtml(acct.account || acct.serviceUid)}</span></div>`,
        `<div class="vault-detail-row"><span class="vault-detail-row__key">Password</span><span class="vault-detail-row__val">${escapeHtml(maskedPw)}</span></div>`,
        `<div class="vault-detail-row"><span class="vault-detail-row__key">2FA TOTP · Plan</span><span class="vault-detail-row__val">${escapeHtml(`${totpInfo} · ${acct.planPackage || acct.status || "active"}`)}</span></div>`,
        ...(p0020AutoSummary
          ? [`<div class="vault-detail-row"><span class="vault-detail-row__key">P0020 Actions</span><span class="vault-detail-row__val">${escapeHtml(p0020AutoSummary)}</span></div>`]
          : []),
      ].join("");
    }
  }

  if (vaultCopyTotpBtn) {
    vaultCopyTotpBtn.disabled = !acct?.hasTotp;
    if (vaultCopyTotpLabel) {
      vaultCopyTotpLabel.textContent = acct?.hasTotp && acct.totpCode ? `2FA ${acct.totpCode}` : "Copy 2FA";
    }
  }
  if (vaultCopyEmailBtn) vaultCopyEmailBtn.disabled = !acct;
  if (vaultCopyPassBtn) vaultCopyPassBtn.disabled = !acct?.password;

  if (vaultP0020ActionDdRoot) {
    const actionCatalog = resolveE0002P0020ActionCatalog({
      activeAccount: acct,
      fallbackService: svcName,
      fallbackProfileCode: profCode,
    });
    const currentAct =
      vaultP0020ActionSelect?.value && actionCatalog.some((a) => a.id === vaultP0020ActionSelect.value && !a.disabled)
        ? vaultP0020ActionSelect.value
        : actionCatalog.find((a) => a.id === "probe_quota" && !a.disabled)?.id || actionCatalog[0]?.id || "probe_quota";
    if (vaultP0020ActionSelect) vaultP0020ActionSelect.value = currentAct;
    const actDdProps = {
      id: "vault-p0020-action-dd",
      value: currentAct,
      options: actionCatalog.map((a) => ({
        value: a.id,
        label: a.label,
        emoji: a.emoji || "⚡",
        badge: a.disabled ? a.disabledBadge || "Blocked" : a.lastRunText || a.scheduleBadge || "",
        badgeTone: a.disabled ? "amber" : "indigo",
        disabled: Boolean(a.disabled),
        title: a.hint || a.label,
      })),
      searchable: false,
      triggerEmoji: "⚡",
      disabled: !acct,
      ariaLabel: "P0020 Account Action",
      onChange: (nextVal) => {
        if (vaultP0020ActionSelect) vaultP0020ActionSelect.value = nextVal;
      },
    };
    if (vaultP0020ActionDdController) vaultP0020ActionDdController.update(actDdProps);
    else vaultP0020ActionDdController = mountHubExtensionSelectDropdown(vaultP0020ActionDdRoot, actDdProps);
  }
  if (vaultRunP0020ActionBtn) vaultRunP0020ActionBtn.disabled = !acct;
}

function buildPopupZeroWidthNonce() {
  const bits = Math.floor(Math.random() * 4096)
    .toString(2)
    .padStart(12, "0");
  return (
    "\u200B" +
    bits
      .split("")
      .map((b) => (b === "1" ? "\u200D" : "\u200C"))
      .join("") +
    "\u200B"
  );
}

async function detectPopupProfileWithNonce() {
  const nonce = buildPopupZeroWidthNonce();
  const prevTitle = document.title;
  document.title = `${prevTitle}${nonce}`;
  await new Promise((r) => setTimeout(r, 80));
  try {
    const res = await sendRuntimeMessage({
      type: "E0002_DETECT_STEALTH_PROFILE",
      force: true,
      probeNonce: nonce,
    });
    return res && !res.__transportError ? res.detectedProfile || null : null;
  } finally {
    document.title = prevTitle;
  }
}

async function loadVaultAssistForActiveTab({ forceRefresh = false } = {}) {
  if (!sessionReadyCache) return;
  const spec = detectServiceFromUrl(activeTabInfo.url);
  let res = await sendRuntimeMessage({
    type: "E0002_VAULT_GET_ASSIST",
    url: activeTabInfo.url || "",
    service: spec?.service || "",
    forceRefresh,
  });
  if (
    res &&
    !res.__transportError &&
    !res.authRequired &&
    (!res.detectedProfile?.code || res.detectedProfile?.ambiguous || res.detectedProfile?.stale)
  ) {
    const nonceProf = await detectPopupProfileWithNonce();
    if (nonceProf?.code) {
      res = await sendRuntimeMessage({
        type: "E0002_VAULT_GET_ASSIST",
        url: activeTabInfo.url || "",
        service: spec?.service || "",
        browserHint: nonceProf.code,
        forceRefresh: true,
      });
    }
  }
  if (res && !res.__transportError) {
    if (res.authRequired) {
      enforceAuthGateChrome(false);
      return;
    }
    if (res.detectedProfile?.code) {
      detectedProfileState = {
        code: normalizeProfileCode(res.detectedProfile.code),
        name: String(res.detectedProfile.name || res.detectedProfile.code),
        id: String(res.detectedProfile.id || ""),
      };
    }
    latestVaultAssist = {
      service: res.service || spec?.service || "",
      accounts: Array.isArray(res.accounts) ? res.accounts : [],
      activeAccount: res.activeAccount || null,
      autoMatched: Boolean(res.autoMatched),
    };
    renderVaultPanel();
    renderOperatorTable();
  }
}

/* ── Active Tab Probe & Operator Directory Rows ────────────────────────── */
function doesOperatorMatchUrl(opId, urlStr) {
  const url = String(urlStr || "").trim();
  if (!url) return false;
  if (opId === "vault-auth-autofill") {
    const spec = detectServiceFromUrl(url);
    if (!spec) return false;
    // Let dedicated Facebook / Muse / Stripe operators float above generic Vault row on their non-auth routes
    if (/^https?:\/\/([^/]+\.)?facebook\.com\/groups(\/|$)/i.test(url)) return false;
    return Boolean(spec.isKnownCatalog && (spec.isAuthRoute || spec.isAuthedDashboard || latestVaultAssist.activeAccount));
  }
  if (opId === "muse-scan-approval") {
    return /^https?:\/\/([^/]+\.)?muse\.ai(\/|$)/i.test(url);
  }
  if (opId === "facebook-group-join") {
    return /^https?:\/\/([^/]+\.)?facebook\.com\/groups(\/|$)/i.test(url);
  }
  if (opId === "facebook-auth-2fa") {
    return /facebook\.com|accounts\.google\.com|arkoselabs\.com|funcaptcha\.com|recaptcha\.net|google\.com\/recaptcha/i.test(
      url,
    );
  }
  if (opId === "captcha-vision-solver") {
    return /arkoselabs\.com|funcaptcha\.com|recaptcha\.net|google\.com\/recaptcha|hcaptcha\.com|facebook\.com\/(checkpoint|two_step_verification)/i.test(
      url,
    );
  }
  if (opId === "stripe-checkout-autofill") {
    return /chatgpt\.com|openai\.com|stripe\.com|pay\.google\.com|elevenlabs\.io/i.test(url);
  }
  if (opId === "sheerid-student-autofill") {
    return /sheerid\.com|elevenlabs\.io/i.test(url);
  }
  return false;
}

async function probeActiveBrowserTab() {
  try {
    const info = await probeActiveBrowserTabShared();
    activeTabInfo = {
      id: typeof info?.id === "number" ? info.id : null,
      url: String(info?.url || ""),
      host: String(info?.host || ""),
    };
    renderOperatorTable();
    renderVaultPanel();
    void loadVaultAssistForActiveTab();
  } catch {
    /* ignore active tab probe failure */
  }
  return activeTabInfo;
}

async function triggerOperatorOnActiveTab(opId) {
  if (!opId) return;
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  const tabId = activeTabInfo.id;
  if (typeof tabId !== "number" || !chrome?.tabs?.sendMessage) {
    if (opId === "captcha-vision-solver") {
      await runVisionSelfTest();
      return;
    }
    if (opId === "vault-auth-autofill") {
      switchScreen("vault");
      return;
    }
    showToast("No matching active tab available.", "warn", 2400);
    return;
  }

  const res = await new Promise((resolve) => {
    try {
      chrome.tabs.sendMessage(tabId, { type: "E0002_TRIGGER_OPERATOR", operatorId: opId }, (reply) => {
        const lastErr = chrome.runtime?.lastError;
        if (lastErr) {
          resolve({ ok: false, error: String(lastErr.message || lastErr) });
          return;
        }
        resolve(reply || { ok: true });
      });
    } catch (err) {
      resolve({ ok: false, error: String(err?.message || err) });
    }
  });

  if (res && res.ok !== false) {
    const detail = res.matchedAccount
      ? `auto-filled ${res.matchedAccount}`
      : res.triggered
        ? "action dispatched"
        : "scanned page";
    const msg = `Triggered ${opId} on ${activeTabInfo.host || "tab"} (${detail}).`;
    showToast(msg, "success", 2500);
    pushActivityLog(msg);
    return;
  }

  if (opId === "captcha-vision-solver") {
    await runVisionSelfTest();
    return;
  }
  const warnMsg = `Trigger ${opId}: ${res?.error || "content script not ready — reload tab"}`;
  showToast(warnMsg, "warn", 2800);
  pushActivityLog(warnMsg);
}

function buildOperatorRows() {
  const remote = latestSolverState.remote;
  const stored = latestSolverState.stored || {};
  const tier = remote?.activeTier || latestSolverState.activeTier || "9router_vision";
  const nineReady = remote ? remote?.nineRouter?.ready !== false : stored.nineRouterReady !== false;
  const visionModel = remote?.nineRouter?.visionModel || stored.nineRouterModel || "chat-default";
  const totalSolved = Number(remote?.stats?.totalSolved ?? stored.solvedCount ?? 0);
  const syncedIso = remote ? new Date().toISOString() : stored.lastSyncedAt || "";
  const syncedMs = syncedIso ? Date.parse(syncedIso) : latestSolverState.lastCheckedAt || Date.now();
  const syncedLabel = formatRelativeAge(syncedMs);
  const syncedExact = formatExactTimestampCompact(syncedMs);
  const syncedToneClass = resolveTimestampToneClass(syncedMs);

  let tierShort = "9Router AI";
  if (tier === "capsolver") {
    const bal = remote?.capsolver?.balance ?? stored.capsolverBalance;
    tierShort = bal != null ? `CapSolver $${Number(bal).toFixed(2)}` : "CapSolver";
  } else if (tier === "2captcha") {
    const bal = remote?.twocaptcha?.balance ?? stored.twocaptchaBalance;
    tierShort = bal != null ? `2Captcha $${Number(bal).toFixed(2)}` : "2Captcha";
  } else if (tier === "omocaptcha") {
    const bal = remote?.omocaptcha?.balance ?? stored.omocaptchaBalance;
    tierShort = bal != null ? `OmoCaptcha $${Number(bal).toFixed(2)}` : "OmoCaptcha";
  } else if (tier === "anticaptcha") {
    const bal = remote?.anticaptcha?.balance ?? stored.anticaptchaBalance;
    tierShort = bal != null ? `Anti-Captcha $${Number(bal).toFixed(2)}` : "Anti-Captcha";
  } else if (tier === "yescaptcha") {
    const bal = remote?.yescaptcha?.balance ?? stored.yescaptchaBalance;
    tierShort = bal != null ? `YesCaptcha $${Number(bal).toFixed(2)}` : "YesCaptcha";
  }

  const readyProviders = Array.isArray(remote?.readyProviders) ? remote.readyProviders : [];
  const poolBadge = readyProviders.length > 1 ? ` (${readyProviders.length} ready)` : "";
  const profTag = detectedProfileState.code ? `Profile ${detectedProfileState.code}` : "Auto-Profile";
  const vaultAcct = latestVaultAssist.activeAccount;
  const vaultMetrics = vaultAcct
    ? `${profTag} · ${vaultAcct.service} (${vaultAcct.account})`
    : `${profTag} · Zero-Select P0020`;

  const baseRows = [
    {
      id: "vault-auth-autofill",
      emoji: "🔐",
      name: "P0020 Vault Auto-Fill",
      platform: "vault",
      statusKey: "ok",
      statusDisplay: {
        label: "OK",
        tone: "ok",
        icon: "check",
        title: "Zero-select auto-fill by open P0003 profile + active service synced with your signed-in P0020 account",
      },
      scope: "https://*/* · P0003 profile match",
      metrics: vaultMetrics,
      synced: syncedLabel,
      primaryAction: { id: "open-vault", label: "Vault", icon: "key", primary: true },
      secondaryAction: { id: "verify-status", label: "Sync", icon: "sync" },
    },
    {
      id: "captcha-vision-solver",
      emoji: "🛡️",
      name: "Multi-Solver Captcha",
      platform: "solver",
      statusKey: nineReady || tier !== "9router_vision" ? "ok" : "ready",
      statusDisplay:
        nineReady || tier !== "9router_vision"
          ? {
              label: "OK",
              tone: "ok",
              icon: "check",
              title: `Active solver tier: ${tier} (${visionModel})${readyProviders.length ? ` · Ready: ${readyProviders.join(", ")}` : ""}`,
            }
          : {
              label: "Ready",
              tone: "ready",
              icon: "scan",
              title: "Standby local fallback — waiting for Social Hub or 9Router Vision AI",
            },
      scope: "arkose · recaptcha · hcaptcha · tiktok · ocr",
      metrics: `${tierShort}${poolBadge} · ${totalSolved} solved`,
      synced: syncedLabel,
      primaryAction: { id: "test-solver", label: "Test", icon: "bolt", primary: true },
      secondaryAction: { id: "open-solver", label: "Config", icon: "settings" },
    },
    {
      id: "facebook-auth-2fa",
      emoji: "📘",
      name: "Facebook Auth & 2FA",
      platform: "facebook",
      statusKey: "ok",
      statusDisplay: {
        label: "OK",
        tone: "ok",
        icon: "check",
        title: "content-fb-auth.js active across facebook.com, accounts.google.com & captcha frames",
      },
      scope: "*.facebook.com · all frames",
      metrics: "2FA + Checkpoint 956/282",
      synced: syncedLabel,
      primaryAction: {
        id: "open-url",
        url: "https://www.facebook.com/",
        label: "Open",
        icon: "external",
        primary: true,
      },
      secondaryAction: { id: "verify-status", label: "Verify", icon: "sync" },
    },
    {
      id: "facebook-group-join",
      emoji: "👥",
      name: "Facebook Group Join",
      platform: "facebook",
      statusKey: "ok",
      statusDisplay: {
        label: "OK",
        tone: "ok",
        icon: "check",
        title: "content-groups.js active on facebook.com/groups/*",
      },
      scope: "facebook.com/groups/*",
      metrics: "Auto-join & Group Feed",
      synced: syncedLabel,
      primaryAction: {
        id: "open-url",
        url: "https://www.facebook.com/groups/feed/",
        label: "Open",
        icon: "external",
        primary: true,
      },
      secondaryAction: { id: "verify-status", label: "Verify", icon: "sync" },
    },
    {
      id: "muse-scan-approval",
      emoji: "🎬",
      name: "Muse Scan Approval",
      platform: "muse",
      statusKey: "ok",
      statusDisplay: {
        label: "OK",
        tone: "ok",
        icon: "check",
        title: "content-muse.js active on muse.ai/*",
      },
      scope: "https://muse.ai/*",
      metrics: "Auto-approve scan prompt",
      synced: syncedLabel,
      primaryAction: {
        id: "open-url",
        url: "https://muse.ai/",
        label: "Open",
        icon: "external",
        primary: true,
      },
      secondaryAction: { id: "verify-status", label: "Verify", icon: "sync" },
    },
    {
      id: "stripe-checkout-autofill",
      emoji: "💳",
      name: "Stripe & Checkout Autofill",
      platform: "checkout",
      statusKey: "ok",
      statusDisplay: {
        label: "OK",
        tone: "ok",
        icon: "check",
        title: "content-checkout.js active across chatgpt.com, stripe.com, pay.google.com & elevenlabs.io (all frames)",
      },
      scope: "chatgpt.com · stripe.com · all frames",
      metrics: "User Card Vault + Plus Sync",
      synced: syncedLabel,
      primaryAction: {
        id: "open-url",
        url: "https://chatgpt.com/veterans-claim",
        label: "Open",
        icon: "external",
        primary: true,
      },
      secondaryAction: { id: "verify-status", label: "Verify", icon: "sync" },
    },
    {
      id: "sheerid-student-autofill",
      emoji: "🎓",
      name: "SheerID Student Autofill",
      platform: "checkout",
      statusKey: "ok",
      statusDisplay: {
        label: "OK",
        tone: "ok",
        icon: "check",
        title: "content-sheerid-student.js active on *.sheerid.com (all frames) — stops before Turnstile",
      },
      scope: "services.sheerid.com · all frames",
      metrics: "Biometric + .edu Pre-fill",
      synced: syncedLabel,
      primaryAction: {
        id: "open-url",
        url: "https://elevenlabs.io/app/home?studentProgram=true&platform=creative",
        label: "Open",
        icon: "external",
        primary: true,
      },
      secondaryAction: { id: "verify-status", label: "Verify", icon: "sync" },
    },
  ];

  return baseRows
    .map((row, idx) => {
      const matchedActiveTab = doesOperatorMatchUrl(row.id, activeTabInfo.url);
      return {
        ...row,
        syncedExact,
        syncedToneClass,
        _order: idx,
        matchedActiveTab,
        primaryAction: matchedActiveTab
          ? { id: "trigger-tab", opId: row.id, label: "Trigger", icon: "bolt", primary: true }
          : row.primaryAction,
      };
    })
    .sort((a, b) => {
      if (a.matchedActiveTab !== b.matchedActiveTab) return a.matchedActiveTab ? -1 : 1;
      return a._order - b._order;
    });
}

function getFilteredOperatorRows() {
  const all = buildOperatorRows();
  const q = operatorFilters.query.trim().toLowerCase();
  const filtered = all.filter((row) => {
    if (operatorFilters.platform !== "all" && row.platform !== operatorFilters.platform) return false;
    if (operatorFilters.status !== "all" && row.statusKey !== operatorFilters.status) return false;
    if (q) {
      const hay = `${row.name} ${row.scope} ${row.metrics} ${row.platform}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  return { all, filtered };
}

function activeOperatorFilterCount() {
  let n = operatorFilters.query.trim() ? 1 : 0;
  if (operatorFilters.platform !== "all") n += 1;
  if (operatorFilters.status !== "all") n += 1;
  return n;
}

function buildOperatorFilterDefs() {
  return ["platform", "status"].map((key) => {
    const def = FILTER_DEFS[key];
    return {
      key,
      attrName: "data-op-filter",
      extraClassName: "operator-filter-dd",
      label: def.label,
      searchPlaceholder: def.searchPlaceholder,
      triggerEmoji: def.triggerEmoji,
      options: def.options,
    };
  });
}

function syncOperatorToolbarUi(filtered, all) {
  const activeCount = activeOperatorFilterCount();
  const selCount = selectedOperatorIds.size;

  const filterBarProps = {
    search: {
      id: "operator-search",
      clearId: "operator-search-clear",
      kbdId: "operator-search-kbd",
      placeholder: "Search operators by name, scope, metrics...",
      value: operatorFilters.query,
      onChange: (next) => {
        operatorFilters.query = next;
        operatorPageIndex = 0;
        renderOperatorTable();
        renderLogPanels();
      },
    },
    selectionBadge: {
      id: "operator-selection-badge",
      selectedCount: selCount,
    },
    resultCount: {
      id: "operator-count",
      textId: "operator-count-text",
      iconName: "layers",
      shown: filtered.length,
      total: all.length,
      unitLabel: "operators",
    },
    filters: buildOperatorFilterDefs(),
    filterValues: { ...operatorFilters },
    onFilterChange: (key, val) => {
      operatorFilters[key] = val || "all";
      operatorPageIndex = 0;
      renderOperatorTable();
      renderLogPanels();
    },
    resetButton: {
      id: "operator-filter-reset-btn",
      countId: "operator-filter-reset-count",
      activeCount,
      onReset: () => resetAllOperatorFilters(),
    },
    bulkToolbarAriaLabel: "Operator toolbar actions",
    bulkActions: [
      {
        id: "operator-bulk-verify-btn",
        labelId: "operator-bulk-verify-label",
        className: "cookie-bulk-btn cookie-bulk-btn--import",
        iconName: "sync",
        label: "Refresh",
        title: "Refresh P0003 active profile, P0020 Vault & Multi-Source Solver status",
        onClick: () => {
          void loadSolverStatus(true, true);
        },
      },
      {
        id: "operator-bulk-test-btn",
        labelId: "operator-bulk-test-label",
        className: "cookie-bulk-btn cookie-bulk-btn--active",
        iconName: "FlaskConical",
        label: "Test Solver",
        title: "Run Multi-Source Captcha Solver diagnostic self-test",
        onClick: () => {
          void runVisionSelfTest();
        },
      },
    ],
  };

  if (operatorFilterBarController) {
    operatorFilterBarController.update(filterBarProps);
  } else {
    operatorFilterBarController = mountHubExtensionFilterBar(operatorFilterBarRootEl, filterBarProps);
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / MAX_VISIBLE_OPERATORS));
  if (operatorPageIndex >= totalPages) operatorPageIndex = totalPages - 1;
  if (operatorPageIndex < 0) operatorPageIndex = 0;
  const rangeStart = filtered.length === 0 ? 0 : operatorPageIndex * MAX_VISIBLE_OPERATORS + 1;
  const rangeEnd =
    filtered.length === 0
      ? 0
      : Math.min((operatorPageIndex + 1) * MAX_VISIBLE_OPERATORS, filtered.length);

  const pagerProps = {
    pageIndex: operatorPageIndex,
    totalPages,
    rangeStart,
    rangeEnd,
    totalCount: filtered.length,
    pageSize: MAX_VISIBLE_OPERATORS,
    ariaLabel: "Table pages",
    prevButtonId: "operator-page-prev",
    nextButtonId: "operator-page-next",
    labelElementId: "operator-page-label",
    onPrev: () => {
      if (operatorPageIndex > 0) {
        operatorPageIndex -= 1;
        renderOperatorTable();
      }
    },
    onNext: () => {
      if (operatorPageIndex + 1 < totalPages) {
        operatorPageIndex += 1;
        renderOperatorTable();
      }
    },
    onGoPage: (nextIdx) => {
      const clamped = Math.max(0, Math.min(totalPages - 1, Number(nextIdx || 0)));
      if (clamped !== operatorPageIndex) {
        operatorPageIndex = clamped;
        renderOperatorTable();
      }
    },
  };

  if (operatorPagerController) {
    operatorPagerController.update(pagerProps);
  } else {
    operatorPagerController = mountHubExtensionTablePager(operatorTablePagerEl, pagerProps);
  }
}

const OPERATOR_TABLE_COLUMNS = [
  { key: "operator", label: "Operator", colClassName: "col-operator", emoji: OPERATOR_COLUMN_HEADER_EMOJI.operator, hintKey: "operator" },
  { key: "actions", label: "Action", colClassName: "col-actions", emoji: OPERATOR_COLUMN_HEADER_EMOJI.actions, hintKey: "actions" },
  { key: "status", label: "Status", colClassName: "col-status", emoji: OPERATOR_COLUMN_HEADER_EMOJI.status, hintKey: "status" },
  { key: "scope", label: "Scope", colClassName: "col-scope", emoji: OPERATOR_COLUMN_HEADER_EMOJI.scope, hintKey: "scope" },
  { key: "metrics", label: "Metrics", colClassName: "col-metrics", emoji: OPERATOR_COLUMN_HEADER_EMOJI.metrics, hintKey: "metrics" },
  { key: "synced", label: "Update", colClassName: "col-synced", emoji: OPERATOR_COLUMN_HEADER_EMOJI.synced, hintKey: "synced" },
];

function executeOperatorAction(actionSpec, opId) {
  const action = actionSpec?.id;
  if (action === "trigger-tab") {
    void triggerOperatorOnActiveTab(actionSpec.opId || opId);
  } else if (action === "open-vault") {
    switchScreen("vault");
  } else if (action === "test-solver") {
    void runVisionSelfTest();
  } else if (action === "open-solver") {
    switchScreen("solver");
  } else if (action === "verify-status") {
    void loadSolverStatus(true, true);
  } else if (action === "open-url") {
    const url = actionSpec.url;
    if (url) {
      pushActivityLog(`Opened ${url}`);
      try {
        chrome.tabs.create({ url });
      } catch {
        window.open(url, "_blank");
      }
    }
  }
}

function renderOperatorTable() {
  const { all, filtered } = getFilteredOperatorRows();
  syncOperatorToolbarUi(filtered, all);
  const pageItems = filtered.slice(
    operatorPageIndex * MAX_VISIBLE_OPERATORS,
    (operatorPageIndex + 1) * MAX_VISIBLE_OPERATORS,
  );

  const okCount = all.filter((r) => r.statusKey === "ok").length;
  currentHeaderCenterStats = [
    ...(detectedProfileState.code
      ? [{ title: "Profile", emoji: "🖥️", value: detectedProfileState.code }]
      : []),
    { title: "Operators", emoji: "🚦", value: `${okCount}/${all.length}` },
  ];
  syncExtensionChromeUi();

  const allSelected = filtered.length > 0 && filtered.every((r) => selectedOperatorIds.has(r.id));
  const someSelected = filtered.some((r) => selectedOperatorIds.has(r.id));

  const tableRows = pageItems.map((row, idx) => {
    const absIdx = operatorPageIndex * MAX_VISIBLE_OPERATORS + idx;
    const checked = selectedOperatorIds.has(row.id);
    return {
      id: row.id,
      selected: checked,
      selectAriaLabel: `Select ${row.name}`,
      trClassName: `route-row${row.matchedActiveTab ? " route-row--active-tab" : ""}`,
      selectedTrClassName: "is-selected",
      trDataAttrs: {
        "data-op-id": row.id,
        "data-row-idx": absIdx,
      },
      checkboxClassName: "operator-row-cb",
      checkboxDataAttrs: {
        "data-op-id": row.id,
      },
      cells: {
        operator: {
          kind: "operator-title",
          cellTitle: row.name,
          emoji: row.emoji,
          name: row.name,
          activeTabPill: row.matchedActiveTab
            ? {
                label: "Tab",
                title: `Matches current tab (${activeTabInfo.host || "active page"})`,
              }
            : null,
        },
        actions: {
          kind: "actions",
          wrapClassName: "operator-row-actions",
          buttons: [
            {
              key: "primary",
              className: `operator-action-btn${row.primaryAction.primary ? " operator-action-btn--primary" : ""}`,
              iconName: row.primaryAction.icon,
              label: row.primaryAction.label,
              dataAttrs: {
                "data-op-action": row.primaryAction.id,
                "data-op-target": row.id,
                ...(row.primaryAction.url ? { "data-op-url": row.primaryAction.url } : {}),
              },
              onClick: () => executeOperatorAction(row.primaryAction, row.id),
            },
            {
              key: "secondary",
              className: "operator-action-btn",
              iconName: row.secondaryAction.icon,
              label: row.secondaryAction.label,
              dataAttrs: {
                "data-op-action": row.secondaryAction.id,
              },
              onClick: () => executeOperatorAction(row.secondaryAction, row.id),
            },
          ],
        },
        status: {
          kind: "status",
          label: row.statusDisplay.label,
          tone: row.statusDisplay.tone,
          iconName: row.statusDisplay.icon,
          title: row.statusDisplay.title,
          popoverContent: {
            title: `${row.name} · ${row.statusDisplay.label}`,
            description: row.statusDisplay.title,
            optionsLabel: "Status",
            lines: [
              { icon: "check", toneClass: "hint-tone-ok", label: "OK", detail: "Active & synced with P0020 / P0003" },
              { icon: "scan", toneClass: "hint-tone-ready", label: "Ready", detail: "Standby fallback until remote check passes" },
            ],
          },
        },
        scope: {
          kind: "text",
          cellTitle: row.scope,
          popoverTitle: `${row.name} · Scope`,
          text: row.scope,
          spanClassName: "hub-users-directory-body-text operator-cell-text",
        },
        metrics: {
          kind: "text",
          cellTitle: row.metrics,
          popoverTitle: `${row.name} · Metrics`,
          text: row.metrics,
          spanClassName: "hub-users-directory-body-text operator-cell-text",
        },
        synced: {
          kind: "timestamp",
          cellTitle: `${row.synced} (${row.syncedExact})`,
          popoverTitle: `Update · ${row.syncedExact}`,
          popoverAlways: true,
          label: row.synced,
          toneClass: row.syncedToneClass,
          popoverContent: {
            title: `Last Updated · ${row.syncedExact}`,
            description: `Relative age: ${row.synced} · Synced with P0020 Data Box & P0003 Stealth.`,
            optionsLabel: "Activity age",
            lines: HUB_ACTIVITY_AGE_HINT_LINES,
          },
        },
      },
    };
  });

  const tableProps = {
    tableId: "operator-table",
    tableClassName:
      "routes-table hub-users-table hub-users-table--cookie-routes hub-users-table--operators hub-users-table--directory",
    tbodyId: "operator-body",
    selectAllId: "operator-select-all",
    selectAllAriaLabel: "Select all operators",
    selectCellLabelClassName: "hub-users-select-cell",
    allSelected,
    indeterminate: !allSelected && someSelected,
    columns: OPERATOR_TABLE_COLUMNS,
    columnHints: OPERATOR_COLUMN_HINTS,
    renderHintIcon: (name, cls) => icon(name, cls),
    rows: tableRows,
    maxFiveActive: true,
    selectOnRowClick: true,
    emptyId: "operator-empty",
    showEmpty: tableRows.length === 0,
    emptyLines: [
      "No matching operators.",
      "Clear filters to view all active browser operator modules.",
    ],
    onToggleSelectAll: (checked) => {
      const { filtered: currentFiltered } = getFilteredOperatorRows();
      if (checked) {
        for (const r of currentFiltered) selectedOperatorIds.add(r.id);
      } else {
        for (const r of currentFiltered) selectedOperatorIds.delete(r.id);
      }
      renderOperatorTable();
      renderLogPanels();
    },
    onToggleRow: (rowId, pageRowIdx, shouldSelect, shiftKey) => {
      const absIdx = operatorPageIndex * MAX_VISIBLE_OPERATORS + pageRowIdx;
      if (shiftKey && lastClickedIndex >= 0 && Number.isFinite(absIdx)) {
        const { filtered: currentFiltered } = getFilteredOperatorRows();
        const [lo, hi] = [Math.min(lastClickedIndex, absIdx), Math.max(lastClickedIndex, absIdx)];
        for (let i = lo; i <= hi; i += 1) {
          if (currentFiltered[i]) {
            if (shouldSelect) selectedOperatorIds.add(currentFiltered[i].id);
            else selectedOperatorIds.delete(currentFiltered[i].id);
          }
        }
      } else if (shouldSelect) {
        selectedOperatorIds.add(rowId);
      } else {
        selectedOperatorIds.delete(rowId);
      }
      lastClickedIndex = absIdx;
      renderOperatorTable();
      renderLogPanels();
    },
  };

  if (operatorTableController) {
    operatorTableController.update(tableProps);
  } else {
    operatorTableController = mountHubExtensionDirectoryTable(operatorTableWrapEl, tableProps);
  }
}

/* ── Filter Dropdowns (Mounted via @tool-workspace/hub-ui HubExtensionFilterBar) ── */
function closeFilterDropdowns() {
  document.body.classList.remove("body--filter-dd-open");
}

function resetAllOperatorFilters() {
  operatorFilters.query = "";
  operatorFilters.platform = "all";
  operatorFilters.status = "all";
  operatorPageIndex = 0;
  renderOperatorTable();
  renderLogPanels();
}

/* ── P0020 `Sheet -> Web` delegating to `./popup-web-tab.js` (`webTabController`) ── */

/* ── Solver Status & Actions ───────────────────────────────────────────── */
function renderSolverStatus(res) {
  const remote = res?.remote ?? null;
  const stored = res?.stored || {};
  const tier = remote?.activeTier || res?.activeTier || stored.activeTier || "9router_vision";

  latestSolverState = {
    remote,
    stored,
    activeTier: tier,
    lastCheckedAt: Date.now(),
  };

  if (activeTierBadge) {
    if (tier === "capsolver") {
      const bal = remote?.capsolver?.balance ?? stored.capsolverBalance;
      activeTierBadge.textContent = bal != null ? `CapSolver ($${Number(bal).toFixed(2)})` : "CapSolver Active";
      activeTierBadge.className = "solver-tier-badge";
      currentSidebarTierLabel = "CapSolver";
    } else if (tier === "2captcha") {
      const bal = remote?.twocaptcha?.balance ?? stored.twocaptchaBalance;
      activeTierBadge.textContent = bal != null ? `2Captcha ($${Number(bal).toFixed(2)})` : "2Captcha Active";
      activeTierBadge.className = "solver-tier-badge";
      currentSidebarTierLabel = "2Captcha";
    } else if (tier === "omocaptcha") {
      const bal = remote?.omocaptcha?.balance ?? stored.omocaptchaBalance;
      activeTierBadge.textContent = bal != null ? `OmoCaptcha ($${Number(bal).toFixed(2)})` : "OmoCaptcha Active";
      activeTierBadge.className = "solver-tier-badge";
      currentSidebarTierLabel = "OmoCaptcha";
    } else if (tier === "anticaptcha") {
      const bal = remote?.anticaptcha?.balance ?? stored.anticaptchaBalance;
      activeTierBadge.textContent = bal != null ? `Anti-Captcha ($${Number(bal).toFixed(2)})` : "Anti-Captcha Active";
      activeTierBadge.className = "solver-tier-badge";
      currentSidebarTierLabel = "Anti-Captcha";
    } else if (tier === "yescaptcha") {
      const bal = remote?.yescaptcha?.balance ?? stored.yescaptchaBalance;
      activeTierBadge.textContent = bal != null ? `YesCaptcha ($${Number(bal).toFixed(2)})` : "YesCaptcha Active";
      activeTierBadge.className = "solver-tier-badge";
      currentSidebarTierLabel = "YesCaptcha";
    } else if (tier === "9router_vision") {
      activeTierBadge.textContent = "9Router Vision AI";
      activeTierBadge.className = "solver-tier-badge";
      currentSidebarTierLabel = "Vision AI";
    } else {
      activeTierBadge.textContent = "Standby";
      activeTierBadge.className = "solver-tier-badge solver-tier-badge--warn";
      currentSidebarTierLabel = "Standby";
    }
  }

  const readyList = Array.isArray(remote?.readyProviders) ? remote.readyProviders : [];
  if (solverReadyProvidersBadge) {
    solverReadyProvidersBadge.textContent = readyList.length > 0 ? `${readyList.length} Sources Ready` : "Multi-Tier";
  }
  if (solverSupportedTypesInfo && Array.isArray(remote?.supportedKinds) && remote.supportedKinds.length > 0) {
    solverSupportedTypesInfo.textContent = `Supported: ${remote.supportedKinds.join(" · ")}`;
  }

  if (nineRouterInfo) {
    if (remote?.nineRouter?.ready) {
      nineRouterInfo.textContent = `${remote.nineRouter.visionModel} ($0 Included)`;
      nineRouterInfo.style.color = "#6ee7b7";
    } else if (!remote && stored.nineRouterReady !== false) {
      nineRouterInfo.textContent = `${stored.nineRouterModel || "chat-default"} (Local)`;
      nineRouterInfo.style.color = "#93c5fd";
    } else {
      nineRouterInfo.textContent = "Offline";
      nineRouterInfo.style.color = "#fcd34d";
    }
  }

  if (solvedStats) {
    const totalSolved = Number(remote?.stats?.totalSolved ?? stored.solvedCount ?? 0);
    const totalAttempts = Number(remote?.stats?.totalAttempts ?? totalSolved);
    solvedStats.textContent = `${totalSolved} solved (${totalAttempts} runs)`;
  }

  if (providerSelect) {
    if (remote?.preferredProvider) providerSelect.value = remote.preferredProvider;
    else if (stored.preferredProvider) providerSelect.value = stored.preferredProvider;
  }
  syncSolverProviderDropdownUi();

  if (omocaptchaKeyInput && remote?.omocaptcha?.maskedKey && !omocaptchaKeyInput.value) {
    const balTxt = typeof remote.omocaptcha.balance === "number" ? ` ($${Number(remote.omocaptcha.balance).toFixed(2)})` : "";
    omocaptchaKeyInput.placeholder = `Saved: ${remote.omocaptcha.maskedKey}${balTxt}`;
  }
  if (capsolverKeyInput && remote?.capsolver?.maskedKey && !capsolverKeyInput.value) {
    capsolverKeyInput.placeholder = `Saved: ${remote.capsolver.maskedKey}`;
  }
  if (twocaptchaKeyInput && remote?.twocaptcha?.maskedKey && !twocaptchaKeyInput.value) {
    twocaptchaKeyInput.placeholder = `Saved: ${remote.twocaptcha.maskedKey}`;
  }
  if (anticaptchaKeyInput && remote?.anticaptcha?.maskedKey && !anticaptchaKeyInput.value) {
    anticaptchaKeyInput.placeholder = `Saved: ${remote.anticaptcha.maskedKey}`;
  }
  if (yescaptchaKeyInput && remote?.yescaptcha?.maskedKey && !yescaptchaKeyInput.value) {
    yescaptchaKeyInput.placeholder = `Saved: ${remote.yescaptcha.maskedKey}`;
  }

  renderSolverBreakdownAndMatrix(remote, stored);
  renderOperatorTable();
  renderVaultPanel();
  renderLogPanels();
}

const SOLVER_BREAKDOWN_SPECS = [
  { id: "omocaptcha", remoteKey: "omocaptcha", label: "OmoCaptcha", emoji: "⚡", defaultCost: 0.0006, defaultRate: 92 },
  { id: "9router_vision", remoteKey: "nineRouter", label: "9Router Vision", emoji: "🤖", defaultCost: 0, defaultRate: 88 },
  { id: "capsolver", remoteKey: "capsolver", label: "CapSolver", emoji: "🔑", defaultCost: 0.0008, defaultRate: 94 },
  { id: "2captcha", remoteKey: "twocaptcha", label: "2Captcha", emoji: "🔐", defaultCost: 0.0025, defaultRate: 86 },
  { id: "anticaptcha", remoteKey: "anticaptcha", label: "Anti-Captcha", emoji: "⚙️", defaultCost: 0.002, defaultRate: 85 },
  { id: "yescaptcha", remoteKey: "yescaptcha", label: "YesCaptcha", emoji: "🌐", defaultCost: 0.0012, defaultRate: 89 },
];

const SOLVER_MATRIX_KINDS = [
  { key: "funcaptcha", label: "FunCaptcha / Arkose", fallback: "9router_vision" },
  { key: "recaptcha", label: "reCAPTCHA v2", fallback: "omocaptcha" },
  { key: "recaptcha_v3", label: "reCAPTCHA v3 Action", fallback: "yescaptcha" },
  { key: "recaptcha_enterprise", label: "reCAPTCHA Enterprise", fallback: "yescaptcha" },
  { key: "turnstile", label: "Cloudflare Turnstile", fallback: "omocaptcha" },
  { key: "hcaptcha", label: "hCaptcha Token", fallback: "yescaptcha" },
  { key: "geetest", label: "GeeTest v3", fallback: "yescaptcha" },
  { key: "geetest_v4", label: "GeeTest v4", fallback: "yescaptcha" },
  { key: "awswaf", label: "AWS WAF Token", fallback: "yescaptcha" },
  { key: "canvas", label: "hCaptcha Canvas", fallback: "9router_vision" },
  { key: "tiktok_whirl", label: "TikTok Whirl / 3D", fallback: "omocaptcha" },
  { key: "slider_puzzle", label: "Slider Puzzle", fallback: "omocaptcha" },
  { key: "text_ocr", label: "Text / Image OCR", fallback: "9router_vision" },
  { key: "vision_fallback", label: "Vision AI Fallback", fallback: "9router_vision" },
];

function renderSolverBreakdownAndMatrix(remote, stored = {}) {
  if (solverBreakdownGrid) {
    solverBreakdownGrid.innerHTML = SOLVER_BREAKDOWN_SPECS.map((spec) => {
      const meta = remote?.[spec.remoteKey] || null;
      const isRouter = spec.id === "9router_vision";
      const ready = Boolean(meta?.ready ?? (isRouter && stored.nineRouterReady !== false));
      const configured = Boolean(meta?.configured ?? (isRouter || stored[`${spec.remoteKey}ApiKey`]));
      const bal = typeof meta?.balance === "number" ? meta.balance : typeof stored[`${spec.remoteKey}Balance`] === "number" ? stored[`${spec.remoteKey}Balance`] : null;
      const valid = meta?.valid;
      const costPerSolve = Number(meta?.costUsdPerSolve ?? spec.defaultCost);
      const ratePct = Number(meta?.successRatePct ?? spec.defaultRate);
      const successes = Number(meta?.successes ?? (isRouter ? stored.solvedCount ?? 0 : 0));

      let stateClass = "solver-breakdown-card--unset";
      let balLabel = "Unset";
      if (isRouter) {
        stateClass = ready ? "solver-breakdown-card--ready" : "solver-breakdown-card--revoked";
        balLabel = ready ? "$0 Included" : "Offline";
      } else if (valid === false || (typeof bal === "number" && bal <= 0)) {
        stateClass = "solver-breakdown-card--revoked";
        balLabel = bal === 0 ? "$0.00 (Empty)" : "Revoked / Invalid";
      } else if (typeof bal === "number") {
        stateClass = ready ? "solver-breakdown-card--ready" : "solver-breakdown-card--unset";
        balLabel = `$${bal.toFixed(bal < 1 ? 3 : 2)}`;
      } else if (configured) {
        stateClass = "solver-breakdown-card--ready";
        balLabel = "Configured";
      }

      const costText = costPerSolve === 0 ? "$0/solve" : `$${costPerSolve.toFixed(4)}/s`;
      const avgLat = Number(meta?.avgLatencyMs || 0);
      const latTxt = avgLat > 0 ? ` · ${avgLat >= 1000 ? `${(avgLat / 1000).toFixed(1)}s` : `${avgLat}ms`}` : "";
      const ptsVal = Number(meta?.balancePoints ?? (spec.id === "yescaptcha" ? stored.yescaptchaPoints : null));
      if (spec.id === "yescaptcha" && typeof bal === "number" && bal > 0 && Number.isFinite(ptsVal) && ptsVal > 0) {
        balLabel = `$${bal.toFixed(2)} · ${(ptsVal / 1000).toFixed(1)}k pts`;
      }
      const needsTopUp = !isRouter && (valid === false || (typeof bal === "number" && bal < 0.25) || !configured);
      const topUpHref = !isRouter && needsTopUp && meta?.topUpUrl ? String(meta.topUpUrl) : "";
      const topUpHtml = topUpHref
        ? `<a class="solver-topup-pill" href="${escapeHtml(topUpHref)}" target="_blank" rel="noopener noreferrer" title="Open ${escapeHtml(spec.label)} billing / QR top-up">Top Up</a>`
        : "";
      const metaLine = `${ratePct.toFixed(0)}% OK · ${costText} · ${successes} solved${latTxt}`;
      return `<div class="solver-breakdown-card ${stateClass}" data-provider="${escapeHtml(spec.id)}">
        <div class="solver-breakdown-card__head"><span>${spec.emoji} ${escapeHtml(spec.label)}</span>${topUpHtml}</div>
        <div class="solver-breakdown-card__bal">${escapeHtml(balLabel)}</div>
        <div class="solver-breakdown-card__meta" title="${escapeHtml(metaLine)}">${escapeHtml(metaLine)}</div>
      </div>`;
    }).join("");
  }

  const recentSolves = getMergedRecentSolves(12);
  if (solverAvgLatencyBadge) {
    const remoteAvg = Number(remote?.stats?.avgLatencyMs || 0);
    const sampleDurs = recentSolves.map((s) => Number(s?.durationMs || 0)).filter((n) => n > 0);
    const effAvg =
      remoteAvg > 0
        ? remoteAvg
        : sampleDurs.length > 0
          ? Math.round(sampleDurs.reduce((a, b) => a + b, 0) / sampleDurs.length)
          : 0;
    solverAvgLatencyBadge.textContent = effAvg > 0 ? `Avg ${effAvg >= 1000 ? `${(effAvg / 1000).toFixed(2)}s` : `${effAvg}ms`}` : "Avg — ms";
  }
  if (solverRecentSolvesList) {
    if (recentSolves.length === 0) {
      solverRecentSolvesList.innerHTML =
        '<div class="solver-recent-row"><span class="solver-recent-row__main">No recent captcha solves recorded yet.</span><span class="solver-recent-row__meta">—</span></div>';
    } else {
      solverRecentSolvesList.innerHTML = recentSolves
        .map((entry) => {
          const ok = entry.solved !== false;
          const statusGlyph = ok ? "✅" : "⚠️";
          const prov = String(entry.provider || "solver");
          const kind = String(entry.subType || "captcha");
          const outcome = !ok && entry.reason ? String(entry.reason) : String(entry.action || "solved");
          const dur = Number(entry.durationMs || 0);
          const timeTs = entry.at ? Date.parse(entry.at) : 0;
          const agoTxt = timeTs > 0 ? formatRelativeAge(timeTs) : "recent";
          const mainTxt = `${statusGlyph} [${prov}] ${kind} -> ${outcome}`;
          const metaTxt = `${dur > 0 ? `${dur}ms · ` : ""}${agoTxt}`;
          return `<div class="solver-recent-row ${ok ? "solver-recent-row--ok" : "solver-recent-row--fail"}" title="${escapeHtml(`${mainTxt} (${metaTxt})`)}">
            <span class="solver-recent-row__main">${escapeHtml(mainTxt)}</span>
            <span class="solver-recent-row__meta">${escapeHtml(metaTxt)}</span>
          </div>`;
        })
        .join("");
    }
  }

  const matrix = remote?.adaptiveRouting?.routingMatrix || null;
  const localKindStats = stored?.solverKindStats && typeof stored.solverKindStats === "object" ? stored.solverKindStats : {};
  if (solverAdaptiveStrategyBadge) {
    solverAdaptiveStrategyBadge.textContent = remote?.adaptiveRouting?.strategy ? "Cost × Success × Latency" : "Local Telemetry Fallback";
  }
  if (solverAdaptiveMatrixBody) {
    solverAdaptiveMatrixBody.innerHTML = SOLVER_MATRIX_KINDS.map((entry) => {
      const plan = matrix?.[entry.key] || null;
      const locStat = localKindStats[entry.key] || null;
      const locAtt = Number(locStat?.attempts || 0);
      const locSucc = Number(locStat?.successes || 0);
      const remAtt = Number(plan?.measuredAttempts || 0);
      const remSucc = Number(plan?.measuredSuccesses || 0);
      const totAtt = locAtt + remAtt;
      const totSucc = locSucc + remSucc;
      let recId = String(plan?.recommendedProvider || entry.fallback || "9router_vision");
      if (!plan && locStat?.lastProvider) {
        const cleanLast = String(locStat.lastProvider).replace(/_direct$/, "");
        if (SOLVER_BREAKDOWN_SPECS.some((s) => s.id === cleanLast)) recId = cleanLast;
      }
      const recSpec = SOLVER_BREAKDOWN_SPECS.find((s) => s.id === recId) || SOLVER_BREAKDOWN_SPECS[1];
      const measuredPct = totAtt > 0 ? Math.round((totSucc / totAtt) * 100) : null;
      const ratePct =
        measuredPct !== null
          ? `${measuredPct}% (${totSucc}/${totAtt})`
          : plan?.successRatePct != null
            ? `${Number(plan.successRatePct).toFixed(0)}%`
            : `${recSpec.defaultRate}%`;
      const locAvgMs = locAtt > 0 && locStat?.totalDurationMs > 0 ? Math.round(locStat.totalDurationMs / locAtt) : 0;
      const latTag = locAvgMs > 0 ? ` · ${locAvgMs}ms` : "";
      const costVal = Number(plan?.costUsdPerSolve ?? recSpec.defaultCost);
      const costTag = costVal === 0 ? "$0" : `$${costVal.toFixed(4)}`;
      const fallbackOrder = Array.isArray(plan?.topOrder) && plan.topOrder.length > 0 ? plan.topOrder.join(" -> ") : recId;
      return `<div class="solver-matrix-row" data-kind="${escapeHtml(entry.key)}" title="${escapeHtml(`Order: ${fallbackOrder}${totAtt > 0 ? ` · Measured: ${totSucc}/${totAtt} OK` : ""}`)}">
        <span class="solver-matrix-row__kind">${escapeHtml(entry.label)}</span>
        <span class="solver-matrix-row__plan">${recSpec.emoji} ${escapeHtml(recSpec.label)} · ${escapeHtml(ratePct)}${escapeHtml(latTag)} · ${escapeHtml(costTag)}</span>
      </div>`;
    }).join("");
  }

  const coverageAudit = remote?.coverageAudit || null;
  const coverageBadge = document.getElementById("solverCoverageBadge");
  const advisorListEl = document.getElementById("solverAdvisorList");
  const discoveryListEl = document.getElementById("solverDiscoveryGapsList");
  if (coverageBadge) {
    if (coverageAudit) {
      coverageBadge.textContent = `${coverageAudit.integratedCount || 14}/${coverageAudit.catalogTotal || 23} Covered · ${coverageAudit.learnedRouteCount || 0} Learned`;
    } else {
      coverageBadge.textContent = "14 Core Types · Local";
    }
  }
  if (advisorListEl) {
    const recs = Array.isArray(coverageAudit?.purchaseRecommendations) ? coverageAudit.purchaseRecommendations : [];
    if (recs.length === 0) {
      advisorListEl.innerHTML =
        '<div class="solver-recent-row solver-recent-row--ok"><span class="solver-recent-row__main">Active keys cover all detected challenges (9Router Vision covers custom visuals at $0).</span><span class="solver-recent-row__meta">Optimal</span></div>';
    } else {
      advisorListEl.innerHTML = recs
        .map((rec) => {
          const prio = rec.priority === "high" ? "High ROI" : rec.priority === "medium" ? "Recommended" : "Optional";
          const actionLabel = rec.action === "top_up" ? "Top Up" : "Buy Key";
          const href = String(rec.action === "top_up" ? rec.topUpUrl || rec.registerUrl : rec.registerUrl || rec.topUpUrl || "");
          const cta = href
            ? `<a class="solver-topup-pill" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(actionLabel)} $${Number(rec.estimatedTopUpUsd || 5)}</a>`
            : "";
          const unlocks = Array.isArray(rec.unlocksVendors) ? rec.unlocksVendors.slice(0, 3).join(", ") : "";
          const mainTxt = `${rec.label} (${prio}) -> Unlocks: ${unlocks || "Extended types"}`;
          return `<div class="solver-recent-row ${rec.priority === "high" ? "solver-recent-row--fail" : ""}" title="${escapeHtml(`${rec.reason || mainTxt}`)}">
            <span class="solver-recent-row__main">${escapeHtml(mainTxt)}</span>
            <span class="solver-recent-row__meta">${cta || escapeHtml(prio)}</span>
          </div>`;
        })
        .join("");
    }
  }
  if (discoveryListEl) {
    const gaps = Array.isArray(coverageAudit?.discoveredGaps) ? coverageAudit.discoveredGaps : [];
    if (gaps.length === 0) {
      discoveryListEl.innerHTML =
        '<div class="solver-recent-row"><span class="solver-recent-row__main">No unintegrated anti-bot signatures detected yet. Auto-scanner active on all tabs.</span><span class="solver-recent-row__meta">Listening</span></div>';
    } else {
      discoveryListEl.innerHTML = gaps
        .slice(0, 8)
        .map((g) => {
          const stTxt =
            g.status === "learned_vision"
              ? "Learned (Vision)"
              : g.status === "promoted_route"
                ? "Auto-Promoted"
                : g.status === "needs_api_key"
                  ? `Need ${g.recommendedProvider || "API"}`
                  : "Detected";
          const mainTxt = `[${g.sampleHost || "site"}] ${g.label} (${g.seenCount || 1}x)`;
          const rowCls = g.status === "learned_vision" || g.status === "promoted_route" ? "solver-recent-row--ok" : g.status === "needs_api_key" ? "solver-recent-row--fail" : "";
          return `<div class="solver-recent-row ${rowCls}" title="${escapeHtml(`${mainTxt} · Task: ${g.recommendedTaskType || "Vision"}`)}">
            <span class="solver-recent-row__main">${escapeHtml(mainTxt)}</span>
            <span class="solver-recent-row__meta">${escapeHtml(stTxt)}</span>
          </div>`;
        })
        .join("");
    }
  }
}

async function loadSolverStatus(verify = false, notifyToast = false) {
  let res = await sendRuntimeMessage({ type: "E0002_GET_SOLVER_STATUS", verify });
  if (
    res &&
    !res.__transportError &&
    (!res.detectedProfile?.code || res.detectedProfile?.ambiguous || res.detectedProfile?.stale)
  ) {
    const nonce = buildPopupZeroWidthNonce();
    const prevTitle = document.title;
    document.title = `${prevTitle}${nonce}`;
    await new Promise((r) => setTimeout(r, 80));
    const retryRes = await sendRuntimeMessage({
      type: "E0002_GET_SOLVER_STATUS",
      verify: true,
      probeNonce: nonce,
    });
    document.title = prevTitle;
    if (retryRes && !retryRes.__transportError && retryRes.detectedProfile?.code) {
      res = retryRes;
    }
  }
  if (res && !res.__transportError) {
    setDirectModeActive(false);
    const ready = res.sessionReady !== undefined ? Boolean(res.sessionReady) : true;
    applyHeaderUserFromStatus({ ...res, sessionReady: ready });
    enforceAuthGateChrome(ready);
    renderSolverStatus(res);
    if (ready && verify) {
      await loadVaultAssistForActiveTab();
    }
    if (notifyToast && ready) {
      const profNote = detectedProfileState.code ? ` · Profile #${detectedProfileState.code}` : "";
      showToast(`Verified status (${res.activeTier || "9router_vision"}${profNote}).`, "success", 2400);
      pushActivityLog(`Verified status via worker (${res.activeTier || "9router_vision"}${profNote})`);
    }
    return;
  }

  if (isWorkerTransportError(res?.__transportError) || res?.__transportError) {
    setDirectModeActive(true);
    const verifyQuery = verify ? "?verify=1" : "";
    const [remote, stored] = await Promise.all([
      fetchP0002JsonDirect(`/api/stealth/captcha/config${verifyQuery}`, { timeoutMs: 5000 }),
      readLocalStorageSafe(null),
    ]);
    const storedDataAuth = stored?.[STORAGE_E0002_DATA_AUTH] || null;
    const storedIdAuth = stored?.[STORAGE_E0002_HUB_IDENTITY] || null;
    const storedProf = stored?.[STORAGE_E0002_DETECTED_PROFILE] || null;
    const ready = Boolean(storedDataAuth?.access_token);
    applyHeaderUserFromStatus({
      sessionReady: ready,
      userId: storedDataAuth?.user_id || storedIdAuth?.user_id || "",
      userLoginId: storedIdAuth?.user_login_id || storedDataAuth?.user_login_id || "",
      userDisplayLabel: storedIdAuth?.user_display_label || storedDataAuth?.user_display_label || "",
      userEmail: storedIdAuth?.user_email_label || storedIdAuth?.user_email || "",
      userRole: storedIdAuth?.user_role || "user",
      detectedProfile: storedProf,
    });
    enforceAuthGateChrome(ready);
    const activeTier = remote?.activeTier || stored.activeTier || "9router_vision";
    renderSolverStatus({ ok: true, remote, stored, activeTier });
    if (statusMsg) statusMsg.textContent = "Direct Mode active (local solver & P0020 API ready).";
    if (notifyToast) {
      showToast(`Verified via Direct Mode (${activeTier}).`, "info", 2600);
    }
    pushActivityLog(`Direct Mode status loaded (${activeTier})`);
  }
}

async function saveSolverConfiguration() {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  if (!providerSelect) return;
  if (statusMsg) statusMsg.textContent = "Saving & verifying solver keys…";
  const payload = {
    type: "E0002_SAVE_SOLVER_CONFIG",
    preferredProvider: providerSelect.value,
  };
  if (omocaptchaKeyInput?.value.trim()) payload.omocaptchaApiKey = omocaptchaKeyInput.value.trim();
  if (capsolverKeyInput?.value.trim()) payload.capsolverApiKey = capsolverKeyInput.value.trim();
  if (twocaptchaKeyInput?.value.trim()) payload.twocaptchaApiKey = twocaptchaKeyInput.value.trim();
  if (anticaptchaKeyInput?.value.trim()) payload.anticaptchaApiKey = anticaptchaKeyInput.value.trim();
  if (yescaptchaKeyInput?.value.trim()) payload.yescaptchaApiKey = yescaptchaKeyInput.value.trim();

  const clearInputs = () => {
    if (omocaptchaKeyInput) omocaptchaKeyInput.value = "";
    if (capsolverKeyInput) capsolverKeyInput.value = "";
    if (twocaptchaKeyInput) twocaptchaKeyInput.value = "";
    if (anticaptchaKeyInput) anticaptchaKeyInput.value = "";
    if (yescaptchaKeyInput) yescaptchaKeyInput.value = "";
  };

  const res = await sendRuntimeMessage(payload);
  if (res && !res.__transportError) {
    setDirectModeActive(false);
    if (res.authRequired) {
      enforceAuthGateChrome(false);
      return;
    }
    if (res.remote) {
      clearInputs();
      renderSolverStatus({ remote: res.remote, stored: latestSolverState.stored });
      const msg = `Saved! Active tier: ${res.remote.activeTier}.`;
      if (statusMsg) statusMsg.textContent = msg;
      showToast(msg, "success", 2600);
      pushActivityLog(`Saved solver config (${res.remote.activeTier})`);
    } else {
      if (statusMsg) statusMsg.textContent = "Saved to extension storage.";
      showToast("Saved solver config to extension storage.", "info", 2400);
      pushActivityLog("Saved solver config to local storage");
    }
    return;
  }

  setDirectModeActive(true);
  await writeLocalStorageSafe({
    preferredProvider: payload.preferredProvider,
    ...(payload.omocaptchaApiKey ? { omocaptchaApiKey: payload.omocaptchaApiKey } : {}),
    ...(payload.capsolverApiKey ? { capsolverApiKey: payload.capsolverApiKey } : {}),
    ...(payload.twocaptchaApiKey ? { twocaptchaApiKey: payload.twocaptchaApiKey } : {}),
    ...(payload.anticaptchaApiKey ? { anticaptchaApiKey: payload.anticaptchaApiKey } : {}),
    ...(payload.yescaptchaApiKey ? { yescaptchaApiKey: payload.yescaptchaApiKey } : {}),
  });
  const remote = await fetchP0002JsonDirect("/api/stealth/captcha/config", {
    method: "POST",
    body: JSON.stringify({ ...payload, verify: true }),
    timeoutMs: 8000,
  });
  clearInputs();
  const stored = await readLocalStorageSafe(null);
  renderSolverStatus({ remote, stored, activeTier: remote?.activeTier || payload.preferredProvider });
  const msg = remote ? `Direct save OK (${remote.activeTier}).` : "Saved locally (Direct Mode).";
  if (statusMsg) statusMsg.textContent = msg;
  showToast(msg, "success", 2600);
  pushActivityLog(msg);
}

async function runVisionSelfTest() {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  if (statusMsg) statusMsg.textContent = "Testing Multi-Source Captcha Solver…";
  const tinyPng =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const reqPayload = {
    type: "E0002_SOLVE_CAPTCHA",
    imageBase64: tinyPng,
    question: "Diagnostic self-test: return action click at x=100, y=100.",
    tileCount: 6,
  };

  const res = await sendRuntimeMessage(reqPayload);
  if (res && !res.__transportError) {
    setDirectModeActive(false);
    if (res.authRequired) {
      enforceAuthGateChrome(false);
      return;
    }
    if (res.ok) {
      const msg = `Solver OK (${res.provider || "multi-source"} · ${res.durationMs || 0}ms).`;
      if (statusMsg) statusMsg.textContent = msg;
      showToast(msg, "success", 2800);
      pushActivityLog(msg);
      void loadSolverStatus(false);
    } else {
      const errMsg = `Solver test failed: ${res?.reason || "unavailable"}`;
      if (statusMsg) statusMsg.textContent = errMsg;
      showToast(errMsg, "warn", 3200);
      pushActivityLog(errMsg);
    }
    return;
  }

  setDirectModeActive(true);
  const directRes = await fetchP0002JsonDirect("/api/stealth/captcha/solve", {
    method: "POST",
    body: JSON.stringify({
      imageBase64: tinyPng,
      question: reqPayload.question,
      tileCount: 6,
      viewportWidth: 1366,
      viewportHeight: 768,
      subType: "funcaptcha",
      provider: providerSelect?.value || "auto",
    }),
    timeoutMs: 10000,
  });
  if (directRes && directRes.ok) {
    const msg = `Direct Vision AI OK (${directRes.provider || "9router"}).`;
    if (statusMsg) statusMsg.textContent = msg;
    showToast(msg, "success", 2800);
    pushActivityLog(msg);
  } else {
    const errMsg = `Solver test unavailable (${directRes?.reason || "Social Hub :3002 offline"}).`;
    if (statusMsg) statusMsg.textContent = errMsg;
    showToast(errMsg, "warn", 3200);
    pushActivityLog(errMsg);
  }
}

function syncTabPanelVisibility() {
  const isOps = activeScreen === "operators";
  const isWeb = activeScreen === "web";
  const isVault = activeScreen === "vault";
  const isSolver = activeScreen === "solver";
  if (tabPanelOperators) tabPanelOperators.hidden = !isOps;
  if (tabPanelWeb) tabPanelWeb.hidden = !isWeb;
  if (tabPanelVault) tabPanelVault.hidden = !isVault;
  if (tabPanelSolver) tabPanelSolver.hidden = !isSolver;
  return { isOps, isWeb, isVault, isSolver };
}

/* ── Navigation, Panels & Modals ───────────────────────────────────────── */
function switchScreen(screen) {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  activeScreen =
    screen === "web"
      ? "web"
      : screen === "solver"
        ? "solver"
        : screen === "vault"
          ? "vault"
          : "operators";
  const { isOps, isWeb, isVault } = syncTabPanelVisibility();
  syncExtensionChromeUi();
  if (isWeb) {
    renderWebTable();
    if (!webTabController.isLoaded() && !webTabController.isLoading()) {
      void loadWebSheetDirectory({ forceRefresh: false });
    }
  } else if (isOps) {
    renderOperatorTable();
  } else if (isVault) {
    void loadVaultAssistForActiveTab();
  }
}

function closeHeaderPanels() {
  chromeController?.closePanels();
}

const isMacShortcuts = isMacOsPlatform();
const settingsShortcutRows = [
  ...getE0002ShortcutCatalog(isMacShortcuts).map((s) => ({
    description: s.note ? `${s.description} (${s.note})` : s.description,
    keys: s.keys,
  })),
  { description: "Focus search bar", keys: ["F", ...splitHubShortcutKeys("Ctrl+K", isMacShortcuts)] },
  { description: "Select all visible rows on page", keys: splitHubShortcutKeys("Ctrl+A", isMacShortcuts) },
  { description: "Close modal or dropdown", keys: ["Esc"] },
];

function syncSettingsModalUi() {
  settingsModalController?.update({ newTabMode: newTabModeState });
}

settingsModalController = mountHubExtensionSettingsModal(settingsModal, {
  webSectionTocLabel: "Workspace",
  webSectionHeading: "Data Box (P0020) & Stealth (P0003)",
  webSectionDescription:
    "Syncs credentials, 2FA TOTP, Email OTP, and live sessions strictly with your signed-in P0020 account and active P0003 Stealth profile.",
  openWebButtonLabel: "Open Data Box (P0020)",
  shortcuts: settingsShortcutRows,
  newTabMode: newTabModeState,
  onNewTabModeChange: (nextMode) => {
    newTabModeState = nextMode === "google" ? "google" : "directory";
    syncSettingsModalUi();
    void writeLocalStorageSafe({ [STORAGE_E0002_NEWTAB_MODE]: newTabModeState });
    showToast(
      newTabModeState === "google" ? "New Tab set to Google.com" : "New Tab set to Operator Directory",
      "success",
      2200,
    );
  },
  onOpenWeb: () => {
    const url = "https://databox.infi28.com/";
    try {
      chrome.tabs.create({ url });
    } catch {
      window.open(url, "_blank");
    }
  },
});

function openSettingsModal(event) {
  event?.preventDefault();
  event?.stopPropagation();
  closeFilterDropdowns();
  closeHeaderPanels();
  syncSettingsModalUi();
  if (settingsModalController) {
    settingsModalController.open();
  } else if (settingsModal) {
    settingsModal.hidden = false;
    document.body.classList.add("hub-modal-open");
  }
}

function closeSettingsModal() {
  if (settingsModalController) {
    settingsModalController.close();
  } else if (settingsModal) {
    settingsModal.hidden = true;
    document.body.classList.remove("hub-modal-open");
  }
}

/* ── Event Wiring ──────────────────────────────────────────────────────── */
vaultAccountSelect?.addEventListener("change", () => {
  const val = String(vaultAccountSelect.value || "").trim();
  const hit =
    latestVaultAssist.accounts.find(
      (a) => a.id === val || String(a.account || "").toLowerCase() === val.toLowerCase(),
    ) || null;
  latestVaultAssist.activeAccount = hit;
  latestVaultAssist.autoMatched = Boolean(hit && detectedProfileState.code && hit.browser === detectedProfileState.code);
  if (hit) {
    void sendRuntimeMessage({
      type: "E0002_VAULT_SET_ACTIVE",
      service: hit.service || latestVaultAssist.service,
      accountId: hit.id,
      email: hit.account,
      browser: hit.browser,
    });
  }
  renderVaultPanel();
  renderOperatorTable();
});

vaultCopyEmailBtn?.addEventListener("click", async () => {
  const acct = latestVaultAssist.activeAccount;
  if (vaultCaptureAccountInput && !vaultCaptureAccountInput.value.trim() && acct?.account) {
    vaultCaptureAccountInput.value = acct.account;
  }
  const val = acct?.account || acct?.serviceUid || "";
  if (!val) return;
  await navigator.clipboard.writeText(val).catch(() => {});
  if (vaultStatusMsg) vaultStatusMsg.textContent = `Copied ${val}.`;
  showToast(`Copied ${val}`, "success", 2000);
});

vaultCopyPassBtn?.addEventListener("click", async () => {
  const pw = latestVaultAssist.activeAccount?.password || "";
  if (!pw) return;
  await navigator.clipboard.writeText(pw).catch(() => {});
  if (vaultStatusMsg) vaultStatusMsg.textContent = "Copied service password to clipboard.";
  showToast("Copied service password.", "success", 2000);
});

vaultCopyTotpBtn?.addEventListener("click", async () => {
  const acct = latestVaultAssist.activeAccount;
  if (vaultCaptureAccountInput && !vaultCaptureAccountInput.value.trim() && acct?.account) {
    vaultCaptureAccountInput.value = acct.account;
  }
  if (!acct?.hasTotp) return;
  const res = await sendRuntimeMessage({ type: "E0002_VAULT_GENERATE_TOTP", accountId: acct.id });
  if (res?.ok && res.totpCode) {
    acct.totpCode = res.totpCode;
    acct.totpRemainingSec = res.totpRemainingSec;
    renderVaultPanel();
    await navigator.clipboard.writeText(res.totpCode).catch(() => {});
    if (vaultStatusMsg) vaultStatusMsg.textContent = `Copied 2FA ${res.totpCode} (${res.totpRemainingSec}s left).`;
    showToast(`Copied 2FA ${res.totpCode}`, "success", 2200);
  } else {
    showToast(res?.error || "Could not generate 2FA code.", "warn", 2500);
  }
});

vaultAutofillTabBtn?.addEventListener("click", () => {
  void triggerOperatorOnActiveTab("vault-auth-autofill");
});

vaultRunP0020ActionBtn?.addEventListener("click", async () => {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  const acct = latestVaultAssist.activeAccount;
  const action = String(vaultP0020ActionSelect?.value || "probe_quota").trim();
  if (!acct?.account && !acct?.id) {
    showToast("No matched P0020 account for this tab.", "warn", 2400);
    return;
  }
  vaultRunP0020ActionBtn.disabled = true;
  if (vaultStatusMsg) vaultStatusMsg.textContent = `Running P0020 ${action} on #${acct.browser || detectedProfileState.code || "auto"}…`;
  try {
    const res = await sendRuntimeMessage({
      type: "E0002_VAULT_RUN_ACTION",
      action,
      rowId: acct.id || null,
      code: acct.browser || detectedProfileState.code || "",
      service: acct.service || latestVaultAssist.service || "",
      account: acct.account || "",
    });
    if (!res?.ok) {
      const errText = res?.error || res?.blockedReason || `P0020 ${action} failed.`;
      if (vaultStatusMsg) vaultStatusMsg.textContent = errText;
      showToast(errText, "warn", 2800);
      pushActivityLog(`P0020 ${action} failed: ${errText}`);
      return;
    }
    const okMsg = `${action}: ${res.message || "Completed"}${res.planLabel ? ` · ${res.planLabel}` : ""}`;
    if (vaultStatusMsg) vaultStatusMsg.textContent = okMsg;
    showToast(okMsg, "success", 2600);
    pushActivityLog(okMsg);
    await loadVaultAssistForActiveTab({ forceRefresh: true });
  } finally {
    vaultRunP0020ActionBtn.disabled = false;
  }
});

vaultCheckPlanGraphBtn?.addEventListener("click", async () => {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  const acct = latestVaultAssist.activeAccount;
  if (!acct?.id && !acct?.account) {
    showToast("No matched P0020 account on this tab to check.", "warn", 2400);
    return;
  }
  if (vaultStatusMsg) {
    vaultStatusMsg.textContent = `Running API / MS Graph / P0020 Plan probe for ${acct.account}…`;
  }
  vaultCheckPlanGraphBtn.disabled = true;
  const res = await sendRuntimeMessage({
    type: "E0002_VAULT_CHECK_PLAN_AND_HEALTH",
    service: acct.service || latestVaultAssist.service || "",
    accountId: acct.id || "",
    email: acct.account || "",
    browser: acct.browser || detectedProfileState.code || "",
    url: activeTabInfo.url || "",
  });
  vaultCheckPlanGraphBtn.disabled = false;
  if (!res?.ok) {
    const errMsg = res?.error || "API/Graph Plan check failed.";
    if (vaultStatusMsg) vaultStatusMsg.textContent = errMsg;
    showToast(errMsg, "warn", 2600);
    return;
  }
  if (res.fault) {
    const warnMsg = `${res.fault.summary}${res.faultPatched ? " (synced to P0020)" : ""}`;
    if (vaultStatusMsg) vaultStatusMsg.textContent = warnMsg;
    showToast(warnMsg, "warn", 3000);
  } else {
    const okMsg = `Verified ${res.planLabel || "Active"} (${res.planStatus || "Active"})${res.viaP0020QuotaApi ? " via P0020 Quota API" : res.msGraph?.ok ? " via MS Graph" : ""}!`;
    if (vaultStatusMsg) vaultStatusMsg.textContent = okMsg;
    showToast(okMsg, "success", 2600);
  }
  await loadVaultAssistForActiveTab();
});

vaultMagicLinkBtn?.addEventListener("click", async () => {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  const acct = latestVaultAssist.activeAccount;
  if (!acct?.account) {
    showToast("No matched account for this tab yet.", "warn", 2400);
    return;
  }
  if (vaultStatusMsg) vaultStatusMsg.textContent = `Polling mailbox Magic Link / OTP for ${acct.mailRecover || acct.account}…`;
  const res = await sendRuntimeMessage({
    type: "E0002_VAULT_FETCH_OTP",
    service: acct.service || latestVaultAssist.service || "",
    email: acct.account,
    mailRecover: acct.mailRecover || "",
    mailForward: acct.mailForward || "",
    url: activeTabInfo.url || "",
  });
  if (res?.magicLink) {
    await navigator.clipboard.writeText(res.magicLink).catch(() => {});
    if (typeof activeTabInfo.id === "number" && chrome?.tabs?.update) {
      chrome.tabs.update(activeTabInfo.id, { url: res.magicLink });
    } else if (typeof activeTabInfo.id === "number" && chrome?.tabs?.sendMessage) {
      chrome.tabs.sendMessage(
        activeTabInfo.id,
        { type: "E0002_OPEN_MAGIC_LINK", magicLink: res.magicLink },
        () => void chrome.runtime?.lastError,
      );
    }
    const msg = `Copied & opened Magic Link (${res.source || "mail"})!`;
    if (vaultStatusMsg) vaultStatusMsg.textContent = msg;
    showToast(msg, "success", 2600);
    return;
  }
  if (res?.otpCode) {
    await navigator.clipboard.writeText(res.otpCode).catch(() => {});
    const msg = `Copied Email OTP ${res.otpCode} (${res.source || "mail"}).`;
    if (vaultStatusMsg) vaultStatusMsg.textContent = msg;
    showToast(msg, "success", 2400);
    return;
  }
  const errMsg = res?.error || "No recent Magic Link or OTP found in mailbox yet.";
  if (vaultStatusMsg) vaultStatusMsg.textContent = errMsg;
  showToast(errMsg, "warn", 2600);
});

vaultOpenMailBtn?.addEventListener("click", async () => {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  const acct = latestVaultAssist.activeAccount;
  if (!acct?.account) {
    showToast("No matched account for this tab yet.", "warn", 2400);
    return;
  }
  const mb = acct.mailRecover || acct.mailForward || acct.account;
  if (acct.mailPassword) {
    await navigator.clipboard.writeText(acct.mailPassword).catch(() => {});
  }
  const targetUrl =
    acct.webmailUrl ||
    (/@elixcard\.com$/i.test(mb)
      ? "https://mail.elixcard.com/"
      : /@(?:gmail\.com|googlemail\.com)$/i.test(mb)
        ? "https://mail.google.com/"
        : /@(?:outlook\.|hotmail\.|live\.|msn\.|emailct\.net|fviainboxes\.com)/i.test(mb)
          ? "https://outlook.live.com/mail/0/"
          : "https://mail.infi28.com/");
  if (chrome?.tabs?.create) {
    chrome.tabs.create({ url: targetUrl });
  } else {
    window.open(targetUrl, "_blank", "noopener");
  }
  const msg = acct.mailPassword
    ? `Opened ${mb} webmail & copied mailbox password!`
    : `Opened ${mb} webmail.`;
  if (vaultStatusMsg) vaultStatusMsg.textContent = msg;
  showToast(msg, "success", 2500);
});

vaultCaptureGenPwBtn?.addEventListener("click", async () => {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  const detectedSpec = detectServiceFromUrl(activeTabInfo.url);
  const svcName = latestVaultAssist.service || detectedSpec?.service || "";
  const generated = generateStandardVaultPassword(svcName);
  if (vaultCapturePassInput) vaultCapturePassInput.value = generated;
  await navigator.clipboard.writeText(generated).catch(() => {});
  if (typeof activeTabInfo.id === "number" && chrome?.tabs?.sendMessage) {
    chrome.tabs.sendMessage(
      activeTabInfo.id,
      { type: "E0002_FILL_GENERATED_PASSWORD", password: generated },
      () => void chrome.runtime?.lastError,
    );
  }
  const msg = `Generated & copied ${generated} (ready to Save to P0020).`;
  if (vaultCaptureMsg) vaultCaptureMsg.textContent = msg;
  showToast(`Generated ${generated} (copied)`, "success", 2400);
});

vaultCaptureScanQrBtn?.addEventListener("click", async () => {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  if (vaultCaptureMsg) vaultCaptureMsg.textContent = "Scanning visible tab for 2FA QR code…";
  let res = null;
  if (typeof activeTabInfo.id === "number" && chrome?.tabs?.sendMessage) {
    res = await new Promise((resolve) => {
      chrome.tabs.sendMessage(activeTabInfo.id, { type: "E0002_SCAN_PAGE_QR" }, (reply) => {
        if (chrome.runtime?.lastError) {
          resolve(null);
          return;
        }
        resolve(reply || null);
      });
    });
  }
  if (!res?.ok || !res?.secret) {
    res = await sendRuntimeMessage({ type: "E0002_VAULT_SCAN_TAB_QR" });
  }
  if (!res?.ok || !res.secret) {
    const errMsg = res?.error || "No 2FA QR code detected on active tab.";
    if (vaultCaptureMsg) vaultCaptureMsg.textContent = errMsg;
    showToast(errMsg, "warn", 2600);
    return;
  }
  if (vaultCaptureSecretInput) vaultCaptureSecretInput.value = res.secret;
  await navigator.clipboard.writeText(res.totpCode || res.secret).catch(() => {});
  const okMsg = `Decoded 2FA QR (${res.secret.slice(0, 6)}…) · TOTP ${res.totpCode || "ready"} copied!`;
  if (vaultCaptureMsg) vaultCaptureMsg.textContent = okMsg;
  showToast(okMsg, "success", 2800);
});

vaultCaptureSaveBtn?.addEventListener("click", async () => {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  const detectedSpec = detectServiceFromUrl(activeTabInfo.url);
  const svcName = latestVaultAssist.service || detectedSpec?.service || "";
  const account = String(vaultCaptureAccountInput?.value || "").trim();
  const password = String(vaultCapturePassInput?.value || "").trim();
  const secret = String(vaultCaptureSecretInput?.value || "").trim();
  if (!svcName || svcName === "No Service Tab") {
    showToast("Open a supported service tab first.", "warn", 2400);
    return;
  }
  if (!account || (!password && !secret)) {
    showToast("Enter Account and Password (or 2FA secret) to save.", "warn", 2600);
    return;
  }
  if (vaultCaptureMsg) vaultCaptureMsg.textContent = `Saving ${svcName} (${account}) to P0020…`;
  vaultCaptureSaveBtn.disabled = true;
  const res = await sendRuntimeMessage({
    type: "E0002_VAULT_UPSERT_CREDENTIAL",
    service: svcName,
    url: activeTabInfo.url || "",
    account,
    password,
    secret,
    browser: detectedProfileState.code || "",
    accountId:
      latestVaultAssist.activeAccount &&
      String(latestVaultAssist.activeAccount.account || "").toLowerCase() === account.toLowerCase()
        ? latestVaultAssist.activeAccount.id
        : "",
  });
  vaultCaptureSaveBtn.disabled = false;
  if (!res?.ok) {
    const errText = res?.error || "Could not save to P0020.";
    if (vaultCaptureMsg) vaultCaptureMsg.textContent = errText;
    showToast(errText, "warn", 2800);
    return;
  }
  if (vaultCapturePassInput) vaultCapturePassInput.value = "";
  if (vaultCaptureSecretInput) vaultCaptureSecretInput.value = "";
  const verb = res.action === "inserted" ? "Saved new" : "Updated";
  const slotNote = res.browser ? ` on #${res.browser}` : "";
  const okMsg = `${verb} ${res.service} (${res.account})${slotNote} in P0020.`;
  if (vaultCaptureMsg) vaultCaptureMsg.textContent = okMsg;
  showToast(okMsg, "success", 2600);
  pushActivityLog(okMsg);
  await loadVaultAssistForActiveTab();
});

saveBtn?.addEventListener("click", () => {
  void saveSolverConfiguration();
});
testBtn?.addEventListener("click", () => {
  void runVisionSelfTest();
});
solverRefreshBalancesBtn?.addEventListener("click", async () => {
  if (!sessionReadyCache) {
    showLoginModal();
    return;
  }
  solverRefreshBalancesBtn.disabled = true;
  if (statusMsg) statusMsg.textContent = "Probing live provider balances…";
  try {
    await loadSolverStatus(true, true);
    if (statusMsg) statusMsg.textContent = "Live balances & adaptive routing refreshed.";
  } finally {
    solverRefreshBalancesBtn.disabled = false;
  }
});

document.addEventListener("click", () => {
  closeFilterDropdowns();
  closeHeaderPanels();
});

document.addEventListener("keydown", (e) => {
  const activeEl = document.activeElement;
  const searchInputEl = document.getElementById(activeScreen === "web" ? "web-search" : "operator-search");
  const inInput =
    activeEl &&
    (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA" || activeEl.tagName === "SELECT");

  if (e.key === "Escape") {
    if (userModalEl && !userModalEl.hidden) {
      e.preventDefault();
      closeUserModal();
      return;
    }
    if (settingsModal && !settingsModal.hidden) {
      e.preventDefault();
      closeSettingsModal();
      return;
    }
    if (document.querySelector(".operator-filter-dd.is-open, .web-filter-dd.is-open")) {
      return;
    }
    if (searchInputEl instanceof HTMLInputElement && activeEl === searchInputEl) {
      e.preventDefault();
      if (searchInputEl.value) {
        if (activeScreen === "web") {
          webTabController.clearQuery();
        } else {
          operatorFilters.query = "";
          operatorPageIndex = 0;
          renderOperatorTable();
          renderLogPanels();
        }
      } else {
        searchInputEl.blur();
      }
    }
    return;
  }

  if (!sessionReadyCache) return;

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    if ((activeScreen === "operators" || activeScreen === "web") && searchInputEl instanceof HTMLInputElement) {
      e.preventDefault();
      searchInputEl.focus();
      searchInputEl.select();
    }
    return;
  }

  if (!inInput && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === "f") {
    if (
      (activeScreen === "operators" || activeScreen === "web") &&
      searchInputEl instanceof HTMLInputElement &&
      (!settingsModal || settingsModal.hidden) &&
      (!userModalEl || userModalEl.hidden)
    ) {
      e.preventDefault();
      searchInputEl.focus();
    }
    return;
  }

  if (!inInput && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
    if (
      (activeScreen === "operators" || activeScreen === "web") &&
      (!settingsModal || settingsModal.hidden) &&
      (!userModalEl || userModalEl.hidden)
    ) {
      e.preventDefault();
      if (activeScreen === "web") {
        webTabController.selectAllFiltered();
      } else {
        const { filtered } = getFilteredOperatorRows();
        for (const row of filtered) selectedOperatorIds.add(row.id);
        renderOperatorTable();
      }
    }
  }
});

/* ── Bootstrap ─────────────────────────────────────────────────────────── */
syncTabPanelVisibility();
syncExtensionChromeUi();
syncAuthGateModalUi();
hydrateStaticIcons();
renderOperatorTable();
renderWebTable();
renderVaultPanel();
syncSolverProviderDropdownUi();
pushActivityLog("Popup initialized");
void readLocalStorageSafe([STORAGE_E0002_NEWTAB_MODE]).then((stored) => {
  const mode = String(stored?.[STORAGE_E0002_NEWTAB_MODE] || "").trim().toLowerCase();
  if (mode === "google" || mode === "directory") {
    newTabModeState = mode;
    syncSettingsModalUi();
  }
});
void probeActiveBrowserTab();
void loadSolverStatus(false);
