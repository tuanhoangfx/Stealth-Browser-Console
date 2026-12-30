import {
  STORAGE_E0002_DETECTED_PROFILE,
  STORAGE_E0002_NEWTAB_MODE,
} from "./supabase-config.js";

const GOOGLE_NEWTAB_URL = "https://www.google.com/";
const DIRECTORY_NEWTAB_PATH = "popup.html?newtab=1#operators";

export function isHeadlessOrBuyerProfileCode(rawCode) {
  const digits = String(rawCode ?? "").replace(/\D/g, "");
  if (!digits) return false;
  const num = Number(digits.slice(-4));
  return Number.isFinite(num) && num >= 8000;
}

export function resolveE0002NewTabTarget({
  mode = "directory",
  detectedProfile = null,
  getExtensionUrl = (p) => p,
} = {}) {
  const normalizedMode = String(mode || "").trim().toLowerCase() === "google" ? "google" : "directory";
  const profileCode =
    typeof detectedProfile === "string" ? detectedProfile : detectedProfile?.code || detectedProfile?.name || "";
  if (normalizedMode === "google" || isHeadlessOrBuyerProfileCode(profileCode)) {
    return GOOGLE_NEWTAB_URL;
  }
  return getExtensionUrl(DIRECTORY_NEWTAB_PATH);
}

async function bootNewTabRedirect() {
  if (typeof window === "undefined" || typeof chrome === "undefined") return;
  const getExtensionUrl = (p) => {
    try {
      return chrome?.runtime?.getURL ? chrome.runtime.getURL(p) : p;
    } catch {
      return p;
    }
  };
  let targetUrl = getExtensionUrl(DIRECTORY_NEWTAB_PATH);
  try {
    const stored = await chrome?.storage?.local?.get?.([
      STORAGE_E0002_NEWTAB_MODE,
      STORAGE_E0002_DETECTED_PROFILE,
    ]);
    targetUrl = resolveE0002NewTabTarget({
      mode: stored?.[STORAGE_E0002_NEWTAB_MODE],
      detectedProfile: stored?.[STORAGE_E0002_DETECTED_PROFILE],
      getExtensionUrl,
    });
  } catch {
    targetUrl = getExtensionUrl(DIRECTORY_NEWTAB_PATH);
  }
  window.location.replace(targetUrl);
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  void bootNewTabRedirect();
}
