/**
 * Canonical Hub workspace profile role & user activity-log SSOT for browser extensions (`E0001`, `E0002`).
 * Synced from `packages/hub-identity/e0001/hub-workspace-profile-role.template.js` via `Tool/scripts/sync-hub-identity-vendor.cjs`.
 */

import { hubDisplayEmail, hubWorkspaceIdentityLabel } from "./hub-login.js";

const VALID_WORKSPACE_ROLE_KEYS = new Set(["admin", "manager", "user", "anonymous"]);

export function normalizeWorkspaceRoleKey(rawRole, fallback = "user") {
  const key = String(rawRole ?? "")
    .trim()
    .toLowerCase();
  if (VALID_WORKSPACE_ROLE_KEYS.has(key)) return key;
  return VALID_WORKSPACE_ROLE_KEYS.has(fallback) ? fallback : "user";
}

function identityHeaders(identityAuth, extra = {}) {
  return {
    apikey: identityAuth.supabase_anon_key,
    Authorization: `Bearer ${identityAuth.access_token}`,
    Accept: "application/json",
    ...extra,
  };
}

/** GET /auth/v1/user — created_at, last_sign_in_at (Hub identity session). */
function fetchWithBudget(url, init, timeoutMs = 4_000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  return fetch(url, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
}

export async function fetchAuthUserRecord(identityAuth) {
  if (!identityAuth?.access_token || !identityAuth?.supabase_url) return null;
  try {
    const url = `${String(identityAuth.supabase_url).replace(/\/$/, "")}/auth/v1/user`;
    const res = await fetchWithBudget(url, { headers: identityHeaders(identityAuth) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function normalizeProfileRow(row) {
  if (!row || typeof row !== "object") return null;
  return {
    role: row.role ? normalizeWorkspaceRoleKey(row.role) : null,
    loginId: String(row.login_id ?? "").trim() || null,
    fullName: String(row.full_name ?? "").trim() || null,
    contactEmail: String(row.contact_email ?? "").trim() || null,
    profileEmail: String(row.email ?? "").trim() || null,
    phone: String(row.phone ?? "").trim() || null,
    zalo: String(row.zalo ?? "").trim() || null,
    telegram: String(row.telegram ?? "").trim() || null,
    meta: String(row.meta ?? "").trim() || null,
    notes: typeof row.notes === "string" ? row.notes : null,
    avatarUrl: String(row.avatar_url ?? "").trim() || null,
    createdAt: row.created_at ?? null,
    lastSignInAt: row.last_sign_in_at ?? null,
  };
}

/** `profiles` SSOT record — HubFullUserAccountModal parity (hub-api). */
export async function fetchWorkspaceProfileRecord(identityAuth, { userId, email } = {}) {
  if (!identityAuth?.access_token || !identityAuth?.supabase_url || !userId) return null;
  const base = String(identityAuth.supabase_url).replace(/\/$/, "");

  try {
    const url = `${base}/rest/v1/profiles?select=role,login_id,full_name,contact_email,email,phone,zalo,telegram,meta,notes,avatar_url&id=eq.${encodeURIComponent(userId)}&limit=1`;
    const res = await fetchWithBudget(url, { headers: identityHeaders(identityAuth) });
    if (res.ok) {
      const rows = await res.json();
      const rec = normalizeProfileRow(rows?.[0]);
      if (rec) return rec;
    }
  } catch {
    /* fall through to directory RPC */
  }

  try {
    const rosterRes = await fetchWithBudget(`${base}/rest/v1/rpc/workspace_user_directory`, {
      method: "POST",
      headers: identityHeaders(identityAuth, { "Content-Type": "application/json" }),
      body: "{}",
    });
    if (rosterRes.ok) {
      const rows = await rosterRes.json();
      if (Array.isArray(rows)) {
        const match = rows.find(
          (row) =>
            row?.id === userId ||
            (email && String(row?.email || "").toLowerCase() === String(email).toLowerCase()),
        );
        const rec = normalizeProfileRow(match);
        if (rec) return rec;
      }
    }
  } catch {
    /* ignore */
  }

  return null;
}

/** `profiles.role` SSOT — same table Data Box sidebar uses (hub-api). */
export async function fetchWorkspaceProfileRole(identityAuth, opts = {}) {
  const rec = await fetchWorkspaceProfileRecord(identityAuth, opts);
  return rec?.role ?? null;
}

/**
 * HubWorkspaceUserModal profile — identity user + profiles SSOT (Data Box parity).
 * @param {object|null} identityAuth hub-api session
 * @param {object|null} dataAuth sb-api session (fallback)
 */
export async function resolveHubUserModalProfile(identityAuth, dataAuth) {
  const userId = identityAuth?.user_id ?? dataAuth?.user_id ?? null;
  const email = identityAuth?.user_email ?? dataAuth?.user_email ?? null;

  const [authUser, profileRecord] = await Promise.all([
    identityAuth ? fetchAuthUserRecord(identityAuth) : Promise.resolve(null),
    identityAuth && userId
      ? fetchWorkspaceProfileRecord(identityAuth, { userId, email })
      : Promise.resolve(null),
  ]);

  const meta = authUser?.app_metadata ?? {};
  const umeta = authUser?.user_metadata ?? {};
  const fullName = String(
    profileRecord?.fullName ??
      umeta.full_name ??
      umeta.display_name ??
      umeta.name ??
      identityAuth?.user_full_name ??
      dataAuth?.user_full_name ??
      "",
  ).trim();
  const loginId = hubWorkspaceIdentityLabel({
    loginId:
      profileRecord?.loginId ??
      umeta.login_id ??
      umeta.username ??
      identityAuth?.user_login_id ??
      dataAuth?.user_login_id ??
      "",
    contactEmail: profileRecord?.contactEmail ?? umeta.contact_email ?? "",
    profileEmail: profileRecord?.profileEmail ?? umeta.email ?? "",
    authEmail: authUser?.email ?? email ?? "",
  });
  const displayEmail = hubDisplayEmail({
    contactEmail: profileRecord?.contactEmail ?? umeta.contact_email ?? "",
    profileEmail: profileRecord?.profileEmail ?? umeta.email ?? "",
    authEmail: authUser?.email ?? email ?? "",
  });
  const phone = String(
    profileRecord?.phone ?? umeta.phone ?? identityAuth?.user_phone ?? dataAuth?.user_phone ?? "",
  ).trim();
  const zalo = String(profileRecord?.zalo ?? umeta.zalo ?? identityAuth?.user_zalo ?? "").trim();
  const telegram = String(
    profileRecord?.telegram ?? umeta.telegram ?? identityAuth?.user_telegram ?? "",
  ).trim();
  const metaField = String(profileRecord?.meta ?? umeta.meta ?? identityAuth?.user_meta ?? "").trim();
  const notes = profileRecord?.notes ?? umeta.notes ?? identityAuth?.user_notes ?? "";
  const avatarUrl = String(
    profileRecord?.avatarUrl ?? umeta.avatar_url ?? identityAuth?.user_avatar_url ?? "",
  ).trim();

  return {
    hubIdentityUserId: authUser?.id ?? userId ?? null,
    userLoginId: loginId || null,
    userDisplayLabel: fullName || loginId || null,
    userFullName: fullName || null,
    userEmailLabel: displayEmail || null,
    userPhone: phone || null,
    userZalo: zalo || null,
    userTelegram: telegram || null,
    userMeta: metaField || null,
    userNotes: typeof notes === "string" ? notes : "",
    userAvatarUrl: avatarUrl || null,
    userRole:
      profileRecord?.role ??
      identityAuth?.user_role ??
      dataAuth?.user_role ??
      meta.role ??
      umeta.role ??
      "user",
    userProvider: String(
      authUser?.app_metadata?.provider ??
        authUser?.user_metadata?.provider ??
        identityAuth?.user_provider ??
        dataAuth?.user_provider ??
        "email",
    ),
    userCreatedAt:
      authUser?.created_at ??
      profileRecord?.createdAt ??
      identityAuth?.user_created_at ??
      dataAuth?.user_created_at ??
      null,
    userLastSignInAt:
      authUser?.last_sign_in_at ??
      profileRecord?.lastSignInAt ??
      identityAuth?.user_last_sign_in_at ??
      dataAuth?.user_last_sign_in_at ??
      null,
  };
}

/** Update own profile fields on Hub `profiles` (HubFullAccountHandlers parity). */
export async function updateWorkspaceOwnProfile(identityAuth, userId, patch) {
  const token = identityAuth?.access_token;
  const base = String(identityAuth?.supabase_url || "").replace(/\/$/, "");
  const id = String(userId || identityAuth?.user_id || "").trim();
  if (!token || !base || !id) {
    return { ok: false, message: "Sign in to Tool Hub to update profile fields." };
  }
  const row = { updated_at: new Date().toISOString() };
  if (patch?.username !== undefined && String(patch.username ?? "").trim()) {
    row.login_id = String(patch.username).trim();
  }
  if (patch?.contactEmail !== undefined) {
    row.contact_email = String(patch.contactEmail ?? "").trim();
  }
  if (patch?.fullName !== undefined) row.full_name = String(patch.fullName ?? "").trim();
  if (patch?.phone !== undefined) row.phone = String(patch.phone ?? "").trim();
  if (patch?.zalo !== undefined) row.zalo = String(patch.zalo ?? "").trim();
  if (patch?.telegram !== undefined) row.telegram = String(patch.telegram ?? "").trim();
  if (patch?.meta !== undefined) row.meta = String(patch.meta ?? "").trim();
  if (patch?.notes !== undefined) row.notes = String(patch.notes ?? "").trimEnd();
  if (patch?.avatarUrl !== undefined) row.avatar_url = String(patch.avatarUrl ?? "").trim() || null;
  try {
    const res = await fetchWithBudget(
      `${base}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: identityHeaders(identityAuth, {
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        }),
        body: JSON.stringify(row),
      },
      6_000,
    );
    if (!res.ok) {
      const msg = (await res.text()).slice(0, 140) || `HTTP ${res.status}`;
      return { ok: false, message: `Profile update failed (${msg}).` };
    }
    return { ok: true, message: "Profile updated." };
  } catch (error) {
    return { ok: false, message: String(error?.message || error || "Profile update failed.") };
  }
}

const MAX_USER_ACCOUNT_LOG_ENTRIES = 40;

/** Normalize & sort entity activity log entries oldest -> newest (matching hub-entity-log.ts). */
export function normalizeUserActivityLog(raw) {
  const arr = Array.isArray(raw) ? raw : [];
  const seen = new Set();
  const out = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const message = String(item.message ?? "").trim();
    const rawAt = item.at;
    const ms = typeof rawAt === "number" ? rawAt : Date.parse(String(rawAt ?? ""));
    if (!message || !Number.isFinite(ms)) continue;
    const at = new Date(ms).toISOString();
    const key = `${at}|${message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      at,
      message,
      ...(Array.isArray(item.changes) && item.changes.length ? { changes: item.changes } : {}),
    });
  }
  out.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  return out.length > MAX_USER_ACCOUNT_LOG_ENTRIES
    ? out.slice(out.length - MAX_USER_ACCOUNT_LOG_ENTRIES)
    : out;
}

export function mergeUserActivityLogs(a, b) {
  return normalizeUserActivityLog([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]);
}

/** Fetch Hub `profiles.activity_log` (HubFullUserAccountModal SSOT). */
export async function fetchWorkspaceUserActivityLog(identityAuth, userId) {
  const token = identityAuth?.access_token;
  const base = String(identityAuth?.supabase_url || "").replace(/\/$/, "");
  const id = String(userId || identityAuth?.user_id || "").trim();
  if (!token || !base || !id) return [];
  try {
    const res = await fetchWithBudget(
      `${base}/rest/v1/profiles?select=activity_log&id=eq.${encodeURIComponent(id)}&limit=1`,
      { headers: identityHeaders(identityAuth) },
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return normalizeUserActivityLog(rows?.[0]?.activity_log);
  } catch {
    return [];
  }
}

/** Persist Hub `profiles.activity_log` + best-effort `activity_logs` row. */
export async function persistWorkspaceUserActivityLog(identityAuth, userId, existing, entry) {
  const token = identityAuth?.access_token;
  const base = String(identityAuth?.supabase_url || "").replace(/\/$/, "");
  const id = String(userId || identityAuth?.user_id || "").trim();
  const next = mergeUserActivityLogs(existing, entry ? [entry] : []);
  if (!token || !base || !id) return { ok: false, next };
  try {
    const res = await fetchWithBudget(
      `${base}/rest/v1/profiles?id=eq.${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: identityHeaders(identityAuth, {
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        }),
        body: JSON.stringify({
          activity_log: next,
          updated_at: new Date().toISOString(),
        }),
      },
      6_000,
    );
    if (!res.ok) return { ok: false, next: normalizeUserActivityLog(existing) };
    void fetchWithBudget(
      `${base}/rest/v1/activity_logs`,
      {
        method: "POST",
        headers: identityHeaders(identityAuth, {
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        }),
        body: JSON.stringify({
          user_id: id,
          action: "user_save",
          details: {
            message: String(entry?.message || ""),
            changes: Array.isArray(entry?.changes) ? entry.changes : [],
          },
        }),
      },
      4_000,
    ).catch(() => {});
    return { ok: true, next };
  } catch {
    return { ok: false, next: normalizeUserActivityLog(existing) };
  }
}
