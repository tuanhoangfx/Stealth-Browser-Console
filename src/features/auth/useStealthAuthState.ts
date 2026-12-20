import { useEffect, useRef } from "react";
import {
  sendDesktopHostAuthTelemetry,
  useDesktopHubAuth,
  type DesktopHubAuthState,
  type HubAuthViteEnv,
} from "@tool-workspace/hub-identity";
import { API_UNAUTHORIZED_EVENT } from "../../lib/api-auth-token";
import {
  getOfflineMode,
  isOfflineWorkspaceSession,
  reconcileOfflineModeWithCache,
  setOfflineMode,
  STEALTH_OFFLINE_MODE_EVENT,
} from "../../lib/offlineMode";
import {
  isLocalStealthRuntime,
  isStealthHubAuthEnabled,
  isStealthHubAuthOptional,
} from "../../lib/stealth-auth-policy";

export type StealthAuthState = DesktopHubAuthState;

function syncExtensionSsoFromStealth(payload: Record<string, unknown>) {
  if (!isLocalStealthRuntime()) return;
  void fetch("http://127.0.0.1:6003/api/extensions/p0003-sso-sync", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

/** Thin P0003 adapter over shared `useDesktopHubAuth` + Electron vault-scope sync + E0002 SSO push. */
export function useStealthAuthState(): StealthAuthState {
  const wasSignedInRef = useRef(false);

  const auth = useDesktopHubAuth({
    code: "P0003",
    env: import.meta.env as HubAuthViteEnv & { DEV?: boolean },
    enabled: isStealthHubAuthEnabled(),
    authOptional: isStealthHubAuthOptional(),
    apiUnauthorizedEvent: API_UNAUTHORIZED_EVENT,
    offlineController: {
      getOfflineMode,
      setOfflineMode,
      reconcileWithCache: reconcileOfflineModeWithCache,
      isOfflineSession: isOfflineWorkspaceSession,
      eventName: STEALTH_OFFLINE_MODE_EVENT,
    },
    onBootTelemetry: (record) => {
      if (isLocalStealthRuntime()) {
        void sendDesktopHostAuthTelemetry("http://127.0.0.1:6003/api/hub-auth/telemetry", record);
      }
    },
    onSessionSync: (session) => {
      if (session?.access_token) {
        wasSignedInRef.current = true;
        const meta = (session.user?.user_metadata || {}) as Record<string, unknown>;
        const appMeta = (session.user?.app_metadata || {}) as Record<string, unknown>;
        const fullName = String(meta.full_name || meta.name || "").trim();
        const loginId = String(meta.login_id || meta.username || "").trim();
        syncExtensionSsoFromStealth({
          signedIn: true,
          hubEmail: session.user?.email || "",
          identity: {
            access_token: session.access_token,
            refresh_token: session.refresh_token || "",
            expires_at: session.expires_at,
            supabase_url: "https://hub-api.infi28.com",
            user_id: session.user?.id || "",
            user_email: session.user?.email || "",
            user_email_label: session.user?.email || "",
            user_role: String(appMeta.role || meta.role || "user"),
            ...(loginId ? { user_login_id: loginId } : {}),
            ...(fullName ? { user_full_name: fullName } : {}),
            ...(fullName || loginId ? { user_display_label: fullName || loginId } : {}),
          },
        });
      } else if (wasSignedInRef.current) {
        wasSignedInRef.current = false;
        syncExtensionSsoFromStealth({ signedIn: false });
      }
    },
  });

  // Push Hub login email → main vault scope (packaged). Dev always uses czpgo@outlook.com.
  useEffect(() => {
    const api = window.stealthApi;
    if (!api?.setVaultUserScope) return;
    void api.setVaultUserScope({ email: auth.hubEmail });
  }, [auth.hubEmail]);

  return auth;
}
