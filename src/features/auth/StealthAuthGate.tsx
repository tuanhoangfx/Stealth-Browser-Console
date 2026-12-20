import { WorkspaceAuthGate, createWorkspaceAuthGate, HubAuthBrandIcon } from "@tool-workspace/hub-ui";
import {
  createHubOnlyAuthGateSubmit,
  createWorkspaceAuthGateHubEnvPartial,
  createWorkspaceAuthGateHubForgotPasswordFromEnv,
} from "@tool-workspace/hub-identity";
import { STEALTH_BRAND_ICON } from "../../lib/stealth-product";
import { isLocalStealthRuntime } from "../../lib/stealth-auth-policy";
import { useStealthAuth } from "./AuthSessionProvider";

const WORKSPACE_DATA_AUTH_URL = "https://sb-api.infi28.com";
const WORKSPACE_DATA_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsImlhdCI6MTc4MzYxOTY3NiwiZXhwIjoyMDk4OTc5Njc2LCJyb2xlIjoiYW5vbiJ9.RFnTkDdTay00QnuIgHwv334Br8BtbQliQJEl89OLgwg";

async function syncWorkspacePlaneSsoBestEffort(email: string, password: string) {
  if (!isLocalStealthRuntime() || !email || !password) return;
  try {
    const res = await fetch(`${WORKSPACE_DATA_AUTH_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        apikey: WORKSPACE_DATA_ANON_KEY,
      },
      body: JSON.stringify({ email, password }),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return;
    const body = await res.json().catch(() => null);
    if (!body?.access_token) return;
    const user = body.user || {};
    const meta = user.user_metadata || {};
    await fetch("http://127.0.0.1:6003/api/extensions/p0003-sso-sync", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        signedIn: true,
        hubEmail: user.email || email,
        data: {
          access_token: body.access_token,
          refresh_token: body.refresh_token || "",
          expires_at: body.expires_at,
          supabase_url: WORKSPACE_DATA_AUTH_URL,
          supabase_anon_key: WORKSPACE_DATA_ANON_KEY,
          user_id: user.id || "",
          user_email: user.email || email,
          user_email_label: user.email || email,
          user_login_id: meta.login_id || "",
          user_full_name: meta.full_name || "",
          user_display_label: meta.full_name || meta.login_id || "",
        },
      }),
    }).catch(() => {});
  } catch {
    /* non-blocking companion workspace plane sync */
  }
}

type Props = {
  onAuthed?: () => void;
};

export function StealthAuthGate({ onAuthed }: Props) {
  const {
    hubAuthEnv,
    getHubClient,
    prepareHubIdentityClient,
    persistHubSession,
    refreshSession,
    prepareHubSignIn,
  } = useStealthAuth();

  let capturedEmail = "";
  const baseSubmit = createHubOnlyAuthGateSubmit({
    toolCode: "P0003",
    getHubClient,
    persistSession: (session) => {
      capturedEmail = String(session?.user?.email || "").trim().toLowerCase();
      prepareHubSignIn();
      persistHubSession(session, "auth_gate");
    },
  });

  return (
    <WorkspaceAuthGate
      {...createWorkspaceAuthGate({
        code: "P0003",
        tagline: "",
        headerLeading: <HubAuthBrandIcon src={STEALTH_BRAND_ICON} />,
        onAuthed: () => {
          void refreshSession();
          onAuthed?.();
        },
        ...createWorkspaceAuthGateHubEnvPartial({
          env: hubAuthEnv,
          getHubClient,
          prepareHubIdentitySession: prepareHubIdentityClient,
        }),
        onSubmit: async (loginInput, password, mode, signupExtra) => {
          capturedEmail = "";
          const out = await baseSubmit(loginInput, password, mode, signupExtra);
          if (!out?.error && capturedEmail && password) {
            void syncWorkspacePlaneSsoBestEffort(capturedEmail, password);
          }
          return out;
        },
        forgotPassword: createWorkspaceAuthGateHubForgotPasswordFromEnv({ env: hubAuthEnv }),
      })}
    />
  );
}
