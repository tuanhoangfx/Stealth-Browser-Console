"use strict";

const path = require("node:path");
const { extractProfileCode } = require("./profile-code.cjs");
const { resolveProfilesRoot } = require("./profiles-location.cjs");
const {
  extractDecryptedCookiesFromProfileSqlite,
  injectVaultCookiesIntoClosedSqlite,
} = require("./profile-cookie-guard.cjs");

const GOOGLE_TRANSFER_AUTH_NAMES = new Set([
  "SID",
  "__Secure-1PSID",
  "__Secure-3PSID",
  "LSID",
  "__Host-1PLSID",
  "__Host-3PLSID",
]);

const MICROSOFT_TRANSFER_AUTH_NAMES = new Set([
  "WLSSC",
  "__Host-MSAAUTH",
  "__Host-MSAAUTHP",
  "RPSSecAuth",
  "MSPAuth",
  "ESTSAUTH",
  "SDIDC",
  "OwaUserState",
]);

const ECOSYSTEM_SPECS = {
  google: {
    domainRe: /(?:^|\.)(?:google\.com|youtube\.com|googleusercontent\.com)$/i,
    authNames: GOOGLE_TRANSFER_AUTH_NAMES,
    missingAuthCode: "no_source_google_auth_cookies",
    missingAuthLabel: "Google",
  },
  microsoft: {
    domainRe: /(?:^|\.)(?:live\.com|outlook\.com|office\.com|microsoft\.com|microsoftonline\.com)$/i,
    authNames: MICROSOFT_TRANSFER_AUTH_NAMES,
    missingAuthCode: "no_source_microsoft_auth_cookies",
    missingAuthLabel: "Microsoft",
  },
};

function normalizeFourDigitBrowserCode(raw) {
  const digits = String(raw ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.length >= 4 ? digits.slice(0, 4) : digits.padStart(4, "0");
}

function isCustomer8xxxBrowserCode(code) {
  return /^8\d{3}$/.test(String(code || "").trim());
}

function resolveCookieTransferEcosystem(service = "Gmail") {
  const s = String(service || "").trim().toLowerCase();
  if (/^(outlook|hotmail|live|msn|microsoft|microsoft office)$/.test(s)) {
    return "microsoft";
  }
  return "google";
}

function isSessionUserHeaded(session) {
  if (!session || typeof session !== "object") return false;
  if (session.userInteractiveHeaded === true) return true;
  return session.headless !== true && session.shadowLane !== true;
}

/**
 * Safely transfers decrypted service ecosystem cookies (Google or Microsoft) from one closed
 * P0003 Stealth profile to another closed P0003 Stealth profile by re-encrypting through each
 * profile's own Windows DPAPI `Local State` key. Never closes, modifies, or reads live User Headed sessions.
 */
function transferServiceCookiesBetweenProfiles({
  fromBrowser,
  toBrowser,
  service = "Gmail",
  expectedAccount = "",
  profileService,
  userDataRoot,
  runningById = new Map(),
  extractCookiesImpl = extractDecryptedCookiesFromProfileSqlite,
  injectCookiesImpl = injectVaultCookiesIntoClosedSqlite,
} = {}) {
  const fromCode = normalizeFourDigitBrowserCode(fromBrowser);
  const toCode = normalizeFourDigitBrowserCode(toBrowser);
  if (!/^\d{4}$/.test(fromCode) || !/^\d{4}$/.test(toCode)) {
    return {
      ok: false,
      skipped: true,
      code: "invalid_profile_code",
      message: "Both source and target 4-digit Stealth profile codes are required.",
    };
  }
  if (fromCode === toCode) {
    return {
      ok: false,
      skipped: true,
      code: "same_profile",
      message: `Source and target profiles are both #${fromCode}.`,
    };
  }
  if (isCustomer8xxxBrowserCode(fromCode) || isCustomer8xxxBrowserCode(toCode)) {
    return {
      ok: false,
      skipped: true,
      code: "customer_8xxx_forbidden",
      message: "Customer profiles (#8000-#8999) are blocked from automated cookie transfer.",
    };
  }

  const resolveProfile = (code) => {
    if (typeof profileService?.resolveProfileForLaunch === "function") {
      return profileService.resolveProfileForLaunch({ id: code, name: code });
    }
    if (typeof profileService?.findProfileByName === "function") {
      return profileService.findProfileByName(code);
    }
    return null;
  };

  const fromProfile = resolveProfile(fromCode);
  const toProfile = resolveProfile(toCode);
  if (!fromProfile?.id || !toProfile?.id) {
    return {
      ok: false,
      skipped: true,
      code: "profile_not_found",
      message: !fromProfile?.id
        ? `Source Stealth profile #${fromCode} was not found.`
        : `Target Stealth profile #${toCode} was not found.`,
    };
  }

  const resolvedFromCode = extractProfileCode(fromProfile.name, fromProfile.id) || fromCode;
  const resolvedToCode = extractProfileCode(toProfile.name, toProfile.id) || toCode;

  const fromSession = runningById instanceof Map ? runningById.get(String(fromProfile.id)) : null;
  const toSession = runningById instanceof Map ? runningById.get(String(toProfile.id)) : null;

  if (fromSession && isSessionUserHeaded(fromSession)) {
    return {
      ok: false,
      skipped: true,
      code: "source_profile_user_headed",
      fromBrowser: resolvedFromCode,
      toBrowser: resolvedToCode,
      message: `Source profile #${resolvedFromCode} is open in User Headed mode; cookies were not transferred. Close #${resolvedFromCode} first or sign in manually on #${resolvedToCode}.`,
    };
  }
  if (fromSession) {
    return {
      ok: false,
      skipped: true,
      code: "source_profile_running",
      fromBrowser: resolvedFromCode,
      toBrowser: resolvedToCode,
      message: `Source profile #${resolvedFromCode} is currently running; close it before transferring cookies to #${resolvedToCode}.`,
    };
  }
  if (toSession) {
    return {
      ok: false,
      skipped: true,
      code: "target_profile_running",
      fromBrowser: resolvedFromCode,
      toBrowser: resolvedToCode,
      message: `Target profile #${resolvedToCode} is currently running; close it before receiving cookies from #${resolvedFromCode}.`,
    };
  }

  const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
  const profilesRoot = resolveProfilesRoot(root);
  const srcDir = path.join(profilesRoot, String(fromProfile.id));
  const dstDir = path.join(profilesRoot, String(toProfile.id));

  const extracted = extractCookiesImpl(srcDir);
  const allCookies = Array.isArray(extracted?.cookies) ? extracted.cookies : [];
  const ecosystem = resolveCookieTransferEcosystem(service);
  const spec = ECOSYSTEM_SPECS[ecosystem];
  const scopedCookies = allCookies.filter((c) => {
    if (!c?.name || !c?.value) return false;
    const dom = String(c.domain || "").trim();
    return Boolean(dom && spec.domainRe.test(dom));
  });

  const authCookieNames = Array.from(
    new Set(scopedCookies.filter((c) => spec.authNames.has(c.name)).map((c) => c.name)),
  );
  if (authCookieNames.length === 0) {
    return {
      ok: false,
      skipped: true,
      code: spec.missingAuthCode,
      ecosystem,
      fromBrowser: resolvedFromCode,
      toBrowser: resolvedToCode,
      message: `Source profile #${resolvedFromCode} has no active ${spec.missingAuthLabel} auth cookies on disk to transfer to #${resolvedToCode}.`,
    };
  }

  const injectRes = injectCookiesImpl(dstDir, scopedCookies);
  if (injectRes?.locked) {
    return {
      ok: false,
      skipped: true,
      code: "target_profile_locked",
      ecosystem,
      fromBrowser: resolvedFromCode,
      toBrowser: resolvedToCode,
      message: `Target profile #${resolvedToCode} cookie store is locked by an active browser process.`,
    };
  }
  const transferredCount = Number(injectRes?.injectedCount || 0);
  if (transferredCount <= 0) {
    return {
      ok: false,
      skipped: true,
      code: "inject_failed",
      ecosystem,
      fromBrowser: resolvedFromCode,
      toBrowser: resolvedToCode,
      message: `Could not inject ${spec.missingAuthLabel} cookies into #${resolvedToCode}.`,
    };
  }

  return {
    ok: true,
    skipped: false,
    ecosystem,
    fromBrowser: resolvedFromCode,
    toBrowser: resolvedToCode,
    expectedAccount: String(expectedAccount || "").trim() || null,
    transferredCount,
    authCookieNames,
    message: `Transferred ${transferredCount} ${spec.missingAuthLabel} cookies from #${resolvedFromCode} to #${resolvedToCode}.`,
  };
}

module.exports = {
  normalizeFourDigitBrowserCode,
  isCustomer8xxxBrowserCode,
  resolveCookieTransferEcosystem,
  isSessionUserHeaded,
  transferServiceCookiesBetweenProfiles,
};
