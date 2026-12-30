/**
 * Background Unified API / MS Graph / P0020 Quota-Probe (:5198) + DOM Fault Engine (`bg-quota-probe.js`).
 * Extracted cleanly from `background.js` using `supabase-rest-client.js`.
 */

import { restGetJson, restPatchJson } from "./supabase-rest-client.js";
import { detectServiceFromUrl, normalizeProfileCode } from "./service-catalog.js";
import {
  buildAccountFaultVaultPatch,
  classifyAccountFaultSignal,
  extractMsGraphCredentialsFromRow,
} from "./vault-plan-capture.js";

const P0020_QUOTA_API_BASE = "http://127.0.0.1:5198";
const STEALTH_API_BASE = "http://127.0.0.1:6003";

export async function probeMsGraphDirectForRow(row = {}) {
  const creds = extractMsGraphCredentialsFromRow(row);
  if (!creds?.refreshToken) return null;
  try {
    const body = new URLSearchParams({
      client_id: creds.clientId,
      grant_type: "refresh_token",
      refresh_token: creds.refreshToken,
      scope: "offline_access https://graph.microsoft.com/User.Read https://graph.microsoft.com/Mail.Read",
    });
    const tokRes = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(5000),
    });
    const tokJson = await tokRes.json().catch(() => ({}));
    if (!tokRes.ok || !tokJson?.access_token) {
      const errDesc = `${tokJson?.error || ""} ${tokJson?.error_description || ""}`.trim();
      return {
        ok: false,
        msGraphStatus: /AADSTS50057|disabled/i.test(errDesc)
          ? "account_disabled"
          : /AADSTS50076|AADSTS50079|AADSTS50158/i.test(errDesc)
            ? "mfa_required"
            : "invalid_grant",
        msGraphError: errDesc || `token_http_${tokRes.status}`,
      };
    }

    const accessToken = String(tokJson.access_token);
    const [meRes, inboxRes] = await Promise.all([
      fetch("https://graph.microsoft.com/v1.0/me?$select=id,displayName,mail,userPrincipalName", {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(4500),
      }).catch(() => null),
      fetch("https://graph.microsoft.com/v1.0/me/mailFolders/inbox?$select=id,totalItemCount,unreadItemCount", {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(4500),
      }).catch(() => null),
    ]);
    const meJson = meRes?.ok ? await meRes.json().catch(() => null) : null;
    const inboxJson = inboxRes?.ok ? await inboxRes.json().catch(() => null) : null;
    return {
      ok: Boolean(meRes?.ok || inboxRes?.ok),
      msGraphStatus: meRes?.ok || inboxRes?.ok ? "healthy" : "graph_http_error",
      principal: String(meJson?.mail || meJson?.userPrincipalName || creds.msGraphAccount || ""),
      displayName: String(meJson?.displayName || ""),
      unreadCount: Number.isFinite(Number(inboxJson?.unreadItemCount)) ? Number(inboxJson.unreadItemCount) : null,
      totalCount: Number.isFinite(Number(inboxJson?.totalItemCount)) ? Number(inboxJson.totalItemCount) : null,
    };
  } catch (err) {
    return {
      ok: false,
      msGraphStatus: "network_error",
      msGraphError: err?.message || String(err),
    };
  }
}

export async function runUnifiedApiGraphPlanAndFaultCheck(
  msg = {},
  { requireSession, resolveActiveStealthProfile, findServiceSpecByName } = {},
) {
  const authCheck = await requireSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;
  const detectedProfile = await resolveActiveStealthProfile(msg.sender);
  const profileCode = normalizeProfileCode(msg.browser || detectedProfile?.code || "");
  const spec = (msg.url ? detectServiceFromUrl(msg.url) : null) || findServiceSpecByName?.(msg.service || "");
  const service = String(msg.service || spec?.service || "").trim();
  const accountId = String(msg.accountId || "").trim();
  const email = String(msg.email || msg.account || "").trim().toLowerCase();

  if (!accountId && !email) {
    return { ok: false, error: "No matched P0020 account to run API/Graph Plan check on." };
  }

  try {
    const rowPath = accountId
      ? `twofa_accounts?select=id,service,account,browser,status,ownership,plan_package,plan_tier,plan_status,plan_expires_at,plan_issue_date,plan_issue,quota_status,quota_snapshot,stealth_snapshot,backup_code,note&deleted_at=is.null&id=eq.${encodeURIComponent(accountId)}&limit=1`
      : `twofa_accounts?select=id,service,account,browser,status,ownership,plan_package,plan_tier,plan_status,plan_expires_at,plan_issue_date,plan_issue,quota_status,quota_snapshot,stealth_snapshot,backup_code,note&deleted_at=is.null&service=eq.${encodeURIComponent(service)}&account=ilike.${encodeURIComponent(email)}&limit=5`;

    const rowRes = await restGetJson(dataAuth, rowPath, { timeoutMs: 4500 });
    const list = rowRes.ok && Array.isArray(rowRes.data) ? rowRes.data : [];
    const row =
      (accountId && list[0]) ||
      (profileCode && list.find((r) => normalizeProfileCode(r?.browser) === profileCode)) ||
      list[0] ||
      null;
    if (!row?.id) {
      return { ok: false, error: "Account row not found in your P0020 vault." };
    }

    // 1. Run P0020 Local Quota & Multi-Platform API/Graph Engine (:5198) + Direct MS Graph in parallel
    const p0020ProbePromise = fetch(`${P0020_QUOTA_API_BASE}/api/quota-probe`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        accounts: [{ id: row.id, service: row.service, account: row.account, browser: row.browser }],
        allowStealthFallback: false,
      }),
      signal: AbortSignal.timeout(6500),
    })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);

    const shouldRunMsGraph =
      /^(?:outlook|hotmail|microsoft|microsoft 365|m365|office 365)$/i.test(row.service || "") ||
      Boolean(extractMsGraphCredentialsFromRow(row));
    const msGraphPromise = shouldRunMsGraph ? probeMsGraphDirectForRow(row) : Promise.resolve(null);

    const [p0020Data, msGraphRes] = await Promise.all([p0020ProbePromise, msGraphPromise]);
    const p0020Hit = Array.isArray(p0020Data?.results) ? p0020Data.results[0] || null : null;

    // 2. Evaluate combined API/Graph + In-Page DOM Fault Classifier
    const combinedApiPayload = {
      ...(msg.apiPayload && typeof msg.apiPayload === "object" ? msg.apiPayload : {}),
      ...(msGraphRes && !msGraphRes.ok && msGraphRes.msGraphError ? { msGraphError: msGraphRes.msGraphError } : {}),
    };
    const fault = classifyAccountFaultSignal({
      service: row.service || service,
      url: msg.url || "",
      bodyText: msg.bodyText || "",
      apiPayload: combinedApiPayload,
    });

    const isTeamMemberOnly = Boolean(
      msg.isTeamMemberOnly ||
        /\(member\)/i.test(String(p0020Hit?.quotaSnapshot?.planLabel || row?.quota_snapshot?.planLabel || "")),
    );

    let faultPatched = false;
    let skipReason = "";
    if (fault.hasFault) {
      const p0020ConfirmedHealthyPaid =
        p0020Hit &&
        p0020Hit.quotaStatus === "ok" &&
        p0020Hit.quotaSnapshot?.liveProbeHealthy !== false &&
        fault.faultKind !== "appeal" &&
        !combinedApiPayload.isDeactivated &&
        !combinedApiPayload.appealStatus;

      if (!p0020ConfirmedHealthyPaid) {
        const built = buildAccountFaultVaultPatch({ row, fault, isTeamMemberOnly });
        skipReason = built.skipReason || "";
        if (!built.skipDbWrite && built.patchBody) {
          const patchRes = await restPatchJson(
            dataAuth,
            `twofa_accounts?id=eq.${encodeURIComponent(row.id)}&service=eq.${encodeURIComponent(row.service)}`,
            built.patchBody,
            { timeoutMs: 5000 },
          );
          faultPatched = patchRes.ok;
        }
      }
    } else if (msGraphRes?.ok) {
      const prevSnap =
        row.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : {};
      const nowIso = new Date().toISOString();
      await restPatchJson(
        dataAuth,
        `twofa_accounts?id=eq.${encodeURIComponent(row.id)}&service=eq.${encodeURIComponent(row.service)}`,
        {
          stealth_snapshot: {
            ...prevSnap,
            ms_graph_status: "healthy",
            ms_graph_checked_at: nowIso,
            ...(msGraphRes.unreadCount !== null ? { ms_graph_unread_count: msGraphRes.unreadCount } : {}),
          },
          stealth_checked_at: nowIso,
          updated_at: nowIso,
        },
        { timeoutMs: 4500 },
      );
    }

    // 3. Optional P0003 (:6003) Cookie-Guard Reconcile when profile is live and account is healthy
    if (!fault.hasFault && detectedProfile?.id) {
      fetch(`${STEALTH_API_BASE}/api/profiles/${encodeURIComponent(detectedProfile.id)}/cookie-guard/reconcile-p0020`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: "e0002_plan_graph_check" }),
        signal: AbortSignal.timeout(2500),
      }).catch(() => {});
    }

    const resolvedPlanLabel =
      p0020Hit?.planPackage ||
      p0020Hit?.quotaSnapshot?.planLabel ||
      row.plan_package ||
      row.quota_snapshot?.planLabel ||
      (msGraphRes?.ok ? "MS Graph Active" : "Checked");
    const resolvedPlanStatus = faultPatched
      ? fault.faultKind === "checkpoint_qr"
        ? "Checkpoint QR"
        : fault.faultKind === "deactivated"
          ? "Disabled"
          : fault.faultKind === "appeal"
            ? "Appeal"
            : fault.faultKind === "past_due"
              ? "PastDue"
              : "Lost"
      : p0020Hit?.planStatus || row.plan_status || "Active";

    return {
      ok: true,
      id: row.id,
      service: row.service,
      account: row.account,
      browser: normalizeProfileCode(row.browser) || profileCode,
      viaP0020QuotaApi: Boolean(p0020Hit),
      msGraph: msGraphRes,
      fault: fault.hasFault ? fault : null,
      faultPatched,
      skipReason,
      planLabel: resolvedPlanLabel,
      planStatus: resolvedPlanStatus,
      quotaStatus: faultPatched ? "error" : p0020Hit?.quotaStatus || row.quota_status || "ok",
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}
