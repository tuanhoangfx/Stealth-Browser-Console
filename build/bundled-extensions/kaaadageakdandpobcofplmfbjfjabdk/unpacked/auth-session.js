/**
 * Dual-plane Supabase Auth Session SSOT for E0001 Cookie Bridge (Hub + P0020 Data Box).
 * Shared core lives in `packages/hub-identity/e0001/hub-extension-auth-core.template.js`.
 */

import {
  E0001_DATA_SUPABASE_ANON_KEY,
  E0001_DATA_SUPABASE_URL,
  E0001_IDENTITY_SUPABASE_ANON_KEY,
  E0001_IDENTITY_SUPABASE_URL,
} from "./supabase-config.js";
import { totpNowMs } from "./totp-clock.js";
import {
  AUTH_FETCH_TIMEOUT_MS,
  createExtensionAuthSessionKit,
  formatGatewayAuthError,
  isAuthTransportError,
  isHtmlErrorBody,
  parseApiErrorBody,
  parseJwtPayload,
  probeExtensionHubEndpoints,
  probeExtensionMaintenanceBanner,
  shouldProbeExtensionHubAuth,
  signInWithPassword,
  signUpWithPassword,
  syncMirrorPasswordOnGateway,
  userProfileFieldsFromAuthUser,
} from "./vendor/hub-identity/hub-extension-auth-core.js";

const authKit = createExtensionAuthSessionKit({
  identityUrl: E0001_IDENTITY_SUPABASE_URL,
  identityAnonKey: E0001_IDENTITY_SUPABASE_ANON_KEY,
  dataUrl: E0001_DATA_SUPABASE_URL,
  dataAnonKey: E0001_DATA_SUPABASE_ANON_KEY,
  defaultIdentityStorageKey: "e0001-hub-identity-v1",
  defaultAuthStorageKey: "e0001-bridge-auth-v1",
  hubFirst: true,
  requireDataSession: false,
  requireUserJwtForHeaders: false,
  nowMsFn: totpNowMs,
  invalidCredentialsCopy:
    "Incorrect username/email/phone or password. Use the same credentials as Tool Hub (P0004).",
  networkErrorCopy:
    "Cannot reach Tool Hub or workspace data API (Home Server). Cloudflare tunnel or hub-api may be down — retry in a moment.",
  transportErrorCopy:
    "Sign-in was interrupted. Retry only if the header does not show your user.",
});

export const {
  formatAuthGateError,
  isJwtExpired,
  refreshAuthIfNeeded,
  requestHubPasswordReset,
  signInWorkspaceDual,
  updateExtensionUserPassword,
  userHeaders,
} = authKit;

export {
  AUTH_FETCH_TIMEOUT_MS,
  formatGatewayAuthError,
  isAuthTransportError,
  isHtmlErrorBody,
  parseApiErrorBody,
  parseJwtPayload,
  probeExtensionHubEndpoints,
  probeExtensionMaintenanceBanner,
  shouldProbeExtensionHubAuth,
  signInWithPassword,
  signUpWithPassword,
  syncMirrorPasswordOnGateway,
  userProfileFieldsFromAuthUser,
};

/** RPC `note_sync_*` — always anon JWT + pass (security definer). */
export function rpcHeaders(auth, extra = {}) {
  return {
    apikey: auth.supabase_anon_key,
    Authorization: `Bearer ${auth.supabase_anon_key}`,
    Accept: "application/json",
    ...extra,
  };
}

export function formatSyncError(err) {
  const s = String(err?.message ?? err);
  if (/JWT expired|PGRST303|"expired"/i.test(s)) {
    return "Session expired — open Cookie sync in Tool and click Link extension again.";
  }
  if (/invalid pass/i.test(s)) {
    return "Wrong sync pass — set the same pass on the note (Notes) and in the binding.";
  }
  if (/note not found/i.test(s)) {
    return "Note not found — check Note UUID in binding.";
  }
  if (/PGRST202|does not exist|42883/i.test(s)) {
    return "Run APPLY_COOKIE_SYNC.sql on Supabase, then Link extension again.";
  }
  if (s.length > 160) return `${s.slice(0, 160)}…`;
  return s;
}
