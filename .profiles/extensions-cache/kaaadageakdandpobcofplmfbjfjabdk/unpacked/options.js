import {
  initHubUserZoom,
  mountHubExtensionOptionsPage,
} from "./hub-workspace-user-modal.js";

const STORAGE_BINDINGS = "e0001-sync-bindings-v1";
const STORAGE_AUTH = "e0001-bridge-auth-v1";
const TOOL_COOKIE_URL = "http://127.0.0.1:5177/cookie";
const TOOL_PROD_URL = "https://databox.infi28.com/cookie";

initHubUserZoom();

const rootEl = document.getElementById("hub-extension-options-root");
const manifestVersion = chrome.runtime.getManifest().version;
const updatedStamp = window.E0001_BUILD?.updated ?? "—";

let controller = null;
let currentBindings = [{ noteId: "", syncId: "", pass: "", domain: ".facebook.com" }];
let currentStatus = { text: "Checking link…", tone: "off" };
let currentFeedback = null;
let importBusy = false;

function computeStatusBanner(auth) {
  const hasJwt = Boolean(auth?.access_token);
  const hasSb = Boolean(auth?.supabase_url && auth?.supabase_anon_key);
  if (hasJwt && hasSb) {
    return { text: "Linked — session + Supabase OK (auto-sync ready).", tone: "ok" };
  }
  if (hasSb) {
    return {
      text: "Partial — Supabase URL only. Open Data Box → Cookie sync → Link extension.",
      tone: "warn",
    };
  }
  return {
    text: "Not linked — open Data Box, sign in, then Link extension (recommended).",
    tone: "off",
  };
}

function setFeedback(text, ok = null) {
  currentFeedback = text ? { text, ok } : null;
  controller?.update({ feedback: currentFeedback });
}

function loadBindings() {
  chrome.storage.local.get([STORAGE_BINDINGS, STORAGE_AUTH], (data) => {
    if (chrome.runtime.lastError) {
      setFeedback(chrome.runtime.lastError.message, false);
      return;
    }
    const list = data[STORAGE_BINDINGS];
    currentBindings =
      Array.isArray(list) && list.length
        ? list.map((b) => ({
            noteId: String(b?.noteId || ""),
            syncId: String(b?.syncId || ""),
            pass: String(b?.pass || ""),
            domain: String(b?.domain || ""),
          }))
        : [{ noteId: "", syncId: "", pass: "", domain: ".facebook.com" }];
    currentStatus = computeStatusBanner(data[STORAGE_AUTH]);
    controller?.update({
      statusBanner: currentStatus,
      manualBindingsSection: buildManualBindingsSection(),
    });
  });
}

function buildManualBindingsSection() {
  return {
    title: "Offline Manual Bindings",
    hint: "Manual bindings below — only needed when Data Box web is offline.",
    presets: [".facebook.com", ".zalo.me", ".google.com"],
    bindings: currentBindings,
    onSave(bindings) {
      if (!bindings.length) {
        setFeedback("Add at least one row with domain + Note ID or Sync ID.", false);
        return;
      }
      chrome.runtime.sendMessage({ type: "STORE_BINDINGS", bindings }, (res) => {
        if (chrome.runtime.lastError) {
          setFeedback(chrome.runtime.lastError.message, false);
          return;
        }
        setFeedback(res?.ok ? `Saved ${res.count} binding(s).` : res?.error || "Save failed", Boolean(res?.ok));
        if (res?.ok) loadBindings();
      });
    },
  };
}

function buildCookieImportSection() {
  return {
    title: "Import Cookie-Editor JSON (login fix)",
    description:
      "Paste JSON exported from Cookie-Editor to apply directly to this browser. Masked snapshots in Data Box cannot log in.",
    placeholder: '[{"domain":".facebook.com","name":"c_user",...}]',
    submitLabel: importBusy ? "Applying…" : "Apply JSON to browser",
    busy: importBusy,
    onImport(raw) {
      const jsonText = String(raw || "").trim();
      if (!jsonText) {
        setFeedback("Paste Cookie-Editor JSON first.", false);
        return;
      }
      importBusy = true;
      controller?.update({ cookieImportSection: buildCookieImportSection() });
      setFeedback("Applying cookies…", true);
      chrome.runtime.sendMessage({ type: "IMPORT_COOKIE_EDITOR", jsonText }, (res) => {
        importBusy = false;
        controller?.update({ cookieImportSection: buildCookieImportSection() });
        if (res?.ok) {
          setFeedback(`Applied ${res.applied}/${res.total} cookies. Open the site and F5.`, true);
        } else {
          setFeedback(res?.error || "Import failed", false);
        }
      });
    },
  };
}

controller = mountHubExtensionOptionsPage(rootEl, {
  brandIconSrc: "icons/icon48.png",
  title: "E0001 Cookie Bridge — Settings",
  versionMeta: `v${manifestVersion} · updated ${updatedStamp} · Hub-UI SSOT`,
  statusBanner: currentStatus,
  webSection: {
    title: "Manage on web (recommended)",
    description: "Routes, cloud vault status, and Link extension live in Data Box → Cookie sync.",
    actions: [
      {
        id: "open-tool-prod",
        label: "Open Cookie sync (prod)",
        emoji: "🌐",
        variant: "primary",
        onClick: () => {
          chrome.runtime.sendMessage({ type: "OPEN_TOOL_COOKIE", url: "prod" }, () => {
            chrome.tabs.create({ url: TOOL_PROD_URL });
          });
        },
      },
      {
        id: "open-tool-local",
        label: "Open Cookie sync (local)",
        emoji: "🧪",
        variant: "secondary",
        onClick: () => {
          chrome.runtime.sendMessage({ type: "OPEN_TOOL_COOKIE", url: "local" }, () => {
            chrome.tabs.create({ url: TOOL_COOKIE_URL });
          });
        },
      },
    ],
  },
  cookieImportSection: buildCookieImportSection(),
  setupSection: {
    title: "New browser — auto sync setup",
    steps: [
      {
        heading: "Link session (required)",
        detail: "Open Data Box → sign in → Cookie sync → Link extension to store JWT + API endpoints.",
      },
      {
        heading: "Add route binding",
        detail: "Create a route domain in Data Box (or add an offline binding below).",
      },
      {
        heading: "Sign in & Sync",
        detail: "Sign in on the target website, then click Sync on the route row in the extension popup.",
      },
    ],
    actions: [
      {
        id: "apply-vault",
        label: "Load cookies (vault)",
        emoji: "📥",
        variant: "secondary",
        onClick: () => {
          setFeedback("Loading vault cookies…", true);
          chrome.runtime.sendMessage({ type: "REFRESH_SESSION" }, () => {
            chrome.runtime.sendMessage(
              {
                type: "APPLY_VAULT_NOW",
                clearBeforeLoad: true,
                openSite: true,
                refreshTab: true,
                confirmSession: true,
                vaultPassOverride: "",
              },
              (res) => {
                if (res?.ok) {
                  const tabs = res.tabsRefreshed ?? 0;
                  setFeedback(
                    tabs > 0
                      ? `Applied cookies · refreshed ${tabs} tab(s).`
                      : "Applied cookies — open site tab and F5.",
                    true,
                  );
                } else {
                  setFeedback(res?.error || "Load cookies failed", false);
                }
              },
            );
          });
        },
      },
      {
        id: "sync-now",
        label: "Sync now",
        emoji: "🔄",
        variant: "secondary",
        onClick: () => {
          setFeedback(
            "Use extension popup → Sync on each route. Bulk Sync here is disabled (manual per route only).",
            false,
          );
        },
      },
    ],
  },
  manualBindingsSection: buildManualBindingsSection(),
  feedback: currentFeedback,
});

loadBindings();
