/** Cookie Share from the extension — Hub roster RPC + Data Box member upsert. */

import { refreshAuthIfNeeded, userHeaders } from "./auth-session.js";
import { mountHubExtensionShareModal } from "./hub-workspace-user-modal.js";
import { resolveHubLoginEmails } from "./vendor/hub-identity/hub-resolve-login.js";
import {
  cookieShareRosterLookupEmail,
  cookieShareRosterRowMatchesQuery,
  fetchHubCookieShareUserRoster,
} from "./vendor/hub-identity/hub-cookie-share-user-roster.js";

const STORAGE_IDENTITY = "e0001-hub-identity-v1";
const STORAGE_AUTH = "e0001-bridge-auth-v1";

let rosterCache = { at: 0, rows: [], warning: null, missing: false };
const ROSTER_TTL_MS = 60_000;

export function cookieShareRowMatchesQuery(row, query) {
  return cookieShareRosterRowMatchesQuery(row, query);
}

export async function loadCookieShareRoster(force = false) {
  if (!force && rosterCache.rows.length && Date.now() - rosterCache.at < ROSTER_TTL_MS) {
    return rosterCache;
  }
  const stored = await chrome.storage.local.get(STORAGE_IDENTITY);
  const identity = await refreshAuthIfNeeded(stored?.[STORAGE_IDENTITY] ?? null, STORAGE_IDENTITY);
  const result = await fetchHubCookieShareUserRoster({
    supabaseUrl: identity?.supabase_url,
    anonKey: identity?.supabase_anon_key,
    accessToken: identity?.access_token,
  });
  rosterCache = { at: Date.now(), ...result };
  return rosterCache;
}

export async function listCookieShareMembers(noteId) {
  const id = String(noteId ?? "").trim();
  if (!id) return { ok: false, error: "Route note is missing.", members: [] };
  const stored = await chrome.storage.local.get(STORAGE_AUTH);
  const auth = await refreshAuthIfNeeded(stored?.[STORAGE_AUTH] ?? null, STORAGE_AUTH);
  if (!auth?.access_token || !auth?.supabase_url) {
    return { ok: false, error: "Sign in to load route members.", members: [] };
  }
  const res = await fetch(`${String(auth.supabase_url).replace(/\/$/, "")}/rest/v1/rpc/note_cookie_member_list`, {
    method: "POST",
    headers: userHeaders(auth, { "Content-Type": "application/json" }),
    body: JSON.stringify({ p_note_id: id }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) return { ok: false, error: data?.message || `HTTP ${res.status}`, members: [] };
  if (!data || data.ok !== true) {
    return { ok: false, error: String(data?.error || "Load members failed."), members: [] };
  }
  return { ok: true, members: Array.isArray(data.members) ? data.members : [] };
}

export async function upsertCookieShareMember(noteId, row) {
  const id = String(noteId ?? "").trim();
  const loginId = String(row?.login_id ?? "").trim().toLowerCase();
  if (!id || !loginId) return { ok: false, error: "Select a Hub Username." };

  const stored = await chrome.storage.local.get(STORAGE_AUTH);
  const auth = await refreshAuthIfNeeded(stored?.[STORAGE_AUTH] ?? null, STORAGE_AUTH);
  if (!auth?.access_token || !auth?.supabase_url) {
    return { ok: false, error: "Sign in to share route members." };
  }

  let lookupEmail = cookieShareRosterLookupEmail(row);
  if (!lookupEmail.includes("@")) {
    const resolved = await resolveHubLoginEmails(loginId);
    if (resolved.lookup === "ok" && resolved.emails[0]) lookupEmail = resolved.emails[0];
  }

  const res = await fetch(`${String(auth.supabase_url).replace(/\/$/, "")}/rest/v1/rpc/note_cookie_member_upsert`, {
    method: "POST",
    headers: userHeaders(auth, { "Content-Type": "application/json" }),
    body: JSON.stringify({
      p_note_id: id,
      p_grantee_email: loginId,
      p_can_apply: true,
      p_can_publish: false,
      p_can_manage: false,
      p_expires_at: null,
      p_lookup_email: lookupEmail,
    }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) return { ok: false, error: data?.message || `HTTP ${res.status}` };
  if (!data || data.ok !== true) return { ok: false, error: String(data?.error || "Save member failed.") };
  return { ok: true, member: data.member };
}

export function cookieShareQueryForWeb(binding) {
  const note = String(binding?.noteId ?? "").trim();
  const domain = String(binding?.domain ?? "").trim();
  const params = new URLSearchParams();
  params.set("share", "1");
  if (note) params.set("note", note);
  if (domain) params.set("domain", domain);
  return params.toString();
}

function memberLoginIds(members) {
  const out = new Set();
  for (const member of members ?? []) {
    const email = String(member?.grantee_email ?? "").trim().toLowerCase();
    if (email && !email.includes("@")) out.add(email);
  }
  return out;
}

export function bindCookieSharePanel({ showToast, openOnWeb, currentLoginId }) {
  const panel = document.getElementById("cookie-share-panel");
  if (!panel) return { open() {}, close() {} };

  let binding = null;
  let rows = [];
  let granted = new Set();
  let busyLoginId = "";
  let statusText = "";

  function visibleHint(total, sharedCount) {
    if (!total) return "No Hub users found.";
    return sharedCount ? `${sharedCount} already shared · Load access only` : "Load access only";
  }

  const shareController = mountHubExtensionShareModal(panel, {
    title: "Share route",
    onClose: () => {
      binding = null;
      busyLoginId = "";
    },
    onOpenWeb: () => {
      if (binding) openOnWeb?.(binding);
    },
    onSelectUser: async (row) => {
      const loginId = String(row?.login_id ?? "").trim().toLowerCase();
      if (!loginId || !binding?.noteId || busyLoginId) return;
      busyLoginId = loginId;
      syncUi();
      const result = await upsertCookieShareMember(binding.noteId, row);
      busyLoginId = "";
      if (!result.ok) {
        showToast?.(result.error || "Share failed.", "error");
        syncUi();
        return;
      }
      granted.add(loginId);
      statusText = visibleHint(rows.length, granted.size);
      showToast?.(`Shared Load with ${loginId}`, "success");
      syncUi();
    },
  });

  function syncUi() {
    const noteLabel = binding?.noteTitle?.trim() || binding?.noteId?.slice(0, 8) || "Route";
    const routeSubtitle = binding
      ? `${noteLabel} · ${String(binding?.domain ?? "").replace(/^\./, "")}`
      : "";
    shareController?.update({
      title: "Share route",
      routeSubtitle,
      statusText,
      rows,
      grantedLoginIds: [...granted],
      currentLoginId: String(currentLoginId?.() ?? ""),
      busyLoginId,
    });
  }

  async function refresh() {
    if (!binding?.noteId) return;
    statusText = "Loading usernames…";
    syncUi();
    const [roster, members] = await Promise.all([
      loadCookieShareRoster(),
      listCookieShareMembers(binding.noteId),
    ]);
    rows = roster.rows ?? [];
    granted = memberLoginIds(members.members);
    if (roster.missing) {
      statusText = "Username list needs Hub RPC. Open Data Box to share.";
    } else if (roster.warning) {
      statusText = roster.warning;
    } else if (!members.ok) {
      statusText = members.error || "Could not load current shares.";
    } else {
      statusText = visibleHint(rows.length, granted.size);
    }
    syncUi();
  }

  async function open(nextBinding) {
    binding = nextBinding;
    const noteLabel = nextBinding?.noteTitle?.trim() || nextBinding?.noteId?.slice(0, 8) || "Route";
    const routeSubtitle = `${noteLabel} · ${String(nextBinding?.domain ?? "").replace(/^\./, "")}`;
    statusText = "Loading usernames…";
    shareController?.open({
      title: "Share route",
      routeSubtitle,
      statusText,
      rows,
      grantedLoginIds: [...granted],
      currentLoginId: String(currentLoginId?.() ?? ""),
      busyLoginId: "",
    });
    await refresh();
  }

  function close() {
    shareController?.close();
  }

  return { open, close };
}
