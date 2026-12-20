import {
  getE0002ShortcutCatalog,
  getShortcutOsLabel,
  initHubUserZoom,
  isMacOsPlatform,
  mountHubExtensionOptionsPage,
} from "./hub-workspace-user-modal.js";

const DATABOX_URL = "https://databox.infi28.com/";
const STEALTH_URL = "http://127.0.0.1:5175/";

initHubUserZoom();

const rootEl = document.getElementById("hub-extension-options-root");
const manifestVersion = chrome.runtime.getManifest().version;
const updatedStamp = window.E0002_BUILD?.updated ?? "—";

let controller = null;
let currentStatus = { text: "Checking Operator session…", tone: "off" };

function setFeedback(text, ok = null) {
  controller?.update({ feedback: text ? { text, ok } : null });
}

function probeOperatorStatus() {
  chrome.runtime.sendMessage({ type: "E0002_AUTH_GET_STATUS" }, (res) => {
    if (chrome.runtime.lastError || !res) {
      currentStatus = { text: "Operator service worker idle — open popup to sign in.", tone: "warn" };
      controller?.update({ statusBanner: currentStatus });
      return;
    }
    if (res.sessionReady || res.userId || res.userLoginId) {
      const who = res.userDisplayLabel || res.userLoginId || res.userEmail || res.userId || "signed in";
      currentStatus = { text: `Signed in as ${who} · Vault Autofill & Operators active.`, tone: "ok" };
      controller?.update({ statusBanner: currentStatus });
      return;
    }
    chrome.runtime.sendMessage({ type: "E0002_AUTH_P0003_STATUS" }, (p0003) => {
      if (!chrome.runtime.lastError && p0003?.hasP0003Account && !p0003.blocked8xxx) {
        const who = p0003.displayLabel || p0003.accountEmail;
        currentStatus = {
          text: `P0003 account detected (${who}) — open E0002 popup or click Continue with P0003 to sync.`,
          tone: "warn",
        };
      } else {
        currentStatus = { text: "Sign in via E0002 popup (or P0003 / E0001 SSO) to enable Vault Autofill.", tone: "off" };
      }
      controller?.update({ statusBanner: currentStatus });
    });
  });
}

const isMac = isMacOsPlatform();
const osShortcuts = getE0002ShortcutCatalog(isMac);

controller = mountHubExtensionOptionsPage(rootEl, {
  brandIconSrc: "icons/icon48.png",
  title: "E0002 Browser Operator — Settings",
  versionMeta: `v${manifestVersion} · updated ${updatedStamp} · Hub-UI SSOT`,
  statusBanner: currentStatus,
  webSection: {
    title: "Workspace Console & Vault",
    description: "Manage Stealth profiles, Vault credentials, and Operator automation policies from Data Box or Stealth Console.",
    actions: [
      {
        id: "open-databox-web",
        label: "Open Data Box Vault",
        emoji: "🔐",
        variant: "primary",
        onClick: () => chrome.tabs.create({ url: DATABOX_URL }),
      },
      {
        id: "open-stealth-local",
        label: "Open Stealth Console (local)",
        emoji: "🛡️",
        variant: "secondary",
        onClick: () => chrome.tabs.create({ url: STEALTH_URL }),
      },
    ],
  },
  shortcutsSection: {
    title: "Keyboard shortcuts",
    description: "Floating HUD & Rail quick-switch hotkeys automatically formatted for your operating system.",
    osLabel: getShortcutOsLabel(isMac),
    rows: osShortcuts.map((s) => ({
      description: s.description,
      keys: s.keys,
      note: s.note,
    })),
  },
  setupSection: {
    title: "Operator capabilities",
    steps: [
      {
        heading: "Universal Vault Autofill & Live TOTP",
        detail: "Detects supported login screens (Google, Meta, Grok, Claude, ChatGPT, Cursor, CapCut, Stripe) and fills verified P0020 Vault credentials.",
      },
      {
        heading: "Bidirectional E0001 SSO",
        detail: "Automatically shares active Workspace sessions between E0001 Cookie Bridge and E0002 Browser Operator.",
      },
      {
        heading: "Active Tab Operator Triggers",
        detail: "Open the E0002 popup on any active tab to trigger matching Facebook / Muse / Captcha / Checkout operators.",
      },
    ],
    actions: [
      {
        id: "verify-operator-status",
        label: "Refresh Status",
        emoji: "🔄",
        variant: "secondary",
        onClick: () => {
          setFeedback("Refreshing Operator session status…", true);
          probeOperatorStatus();
        },
      },
      {
        id: "reload-operator-sw",
        label: "Reload Worker",
        emoji: "⚡",
        variant: "secondary",
        onClick: () => {
          setFeedback("Reloading E0002 service worker…", true);
          window.setTimeout(() => chrome.runtime.reload(), 120);
        },
      },
    ],
  },
});

probeOperatorStatus();
