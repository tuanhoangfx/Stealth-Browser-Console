/**
 * Dual-plane Supabase Auth Session SSOT for E0002 Browser Operator (Hub + P0020 Data Box).
 * Shared core lives in `packages/hub-identity/e0001/hub-extension-auth-core.template.js`.
 */

import {
  E0002_DATA_SUPABASE_ANON_KEY,
  E0002_DATA_SUPABASE_URL,
  E0002_IDENTITY_SUPABASE_ANON_KEY,
  E0002_IDENTITY_SUPABASE_URL,
  STORAGE_E0002_DATA_AUTH,
  STORAGE_E0002_HUB_IDENTITY,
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
  identityUrl: E0002_IDENTITY_SUPABASE_URL,
  identityAnonKey: E0002_IDENTITY_SUPABASE_ANON_KEY,
  dataUrl: E0002_DATA_SUPABASE_URL,
  dataAnonKey: E0002_DATA_SUPABASE_ANON_KEY,
  defaultIdentityStorageKey: STORAGE_E0002_HUB_IDENTITY,
  defaultAuthStorageKey: STORAGE_E0002_DATA_AUTH,
  hubFirst: false,
  requireDataSession: true,
  requireUserJwtForHeaders: true,
  missingUserJwtError: "Sign in to E0002 to access P0020 Vault.",
  nowMsFn: totpNowMs,
  invalidCredentialsCopy:
    "Incorrect username/email/phone or password. Use the same credentials as Tool Hub (P0004) & Data Box (P0020).",
  networkErrorCopy:
    "Cannot reach Tool Hub or Data Box API (Home Server). Retry in a moment.",
  transportErrorCopy:
    "Sign-in was interrupted. Retry only if the sidebar does not show your user.",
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
