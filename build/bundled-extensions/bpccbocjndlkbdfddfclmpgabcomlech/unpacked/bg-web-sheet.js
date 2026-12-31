/**
 * Background Web Sheet (`P0020 Sheet -> Web`) & Cloud Pin Sync Handler (`bg-web-sheet.js`).
 * Uses unified `supabase-rest-client.js` + Stale-While-Revalidate (SWR) local cache.
 */

import { restGetJson, restPostJson, swrCacheGet, swrCacheSet } from "./supabase-rest-client.js";
import {
  WEB_SHEET_PREFS_SCOPE,
  WEB_SHEET_TOOL_CODE,
  applyPinToggleToWebPrefs,
  mergeWebSheetPrefs,
  normalizeWebSheetPrefsPayload,
  parseWebSheetCsvToDirectory,
  recordOpenInWebPrefs,
  selectPreferredWebSheetSource,
} from "./web-sheet-directory.js";

const STORAGE_WEB_SHEET_CACHE = "e0002-web-sheet-cache-v1";
const STORAGE_WEB_SHEET_PREFS = "e0002-web-sheet-prefs-v1";
const WEB_SHEET_CACHE_TTL_MS = 15 * 60_000;
const REMOTE_PREFS_FRESH_MS = 120_000;
const lastRemotePrefsSyncByUser = new Map();

export async function readLocalWebSheetPrefs(userId) {
  try {
    const wrap = await chrome.storage.local.get([STORAGE_WEB_SHEET_PREFS]);
    const bucket = wrap?.[STORAGE_WEB_SHEET_PREFS];
    return normalizeWebSheetPrefsPayload(bucket && typeof bucket === "object" ? bucket[userId] : null);
  } catch {
    return normalizeWebSheetPrefsPayload(null);
  }
}

export async function writeLocalWebSheetPrefs(userId, prefs) {
  const normalized = normalizeWebSheetPrefsPayload(prefs);
  try {
    const prevWrap = await chrome.storage.local.get([STORAGE_WEB_SHEET_PREFS]).catch(() => ({}));
    const prevBucket =
      prevWrap?.[STORAGE_WEB_SHEET_PREFS] && typeof prevWrap[STORAGE_WEB_SHEET_PREFS] === "object"
        ? prevWrap[STORAGE_WEB_SHEET_PREFS]
        : {};
    await chrome.storage.local.set({
      [STORAGE_WEB_SHEET_PREFS]: {
        ...prevBucket,
        [userId]: normalized,
      },
    });
  } catch {
    /* ignore storage write error */
  }
  return normalized;
}

export async function fetchRemoteWebSheetPrefs(dataAuth, userId) {
  const res = await restGetJson(
    dataAuth,
    `tool_ui_prefs?select=payload,updated_at&user_id=eq.${encodeURIComponent(userId)}&tool_code=eq.${encodeURIComponent(WEB_SHEET_TOOL_CODE)}&scope=eq.${encodeURIComponent(WEB_SHEET_PREFS_SCOPE)}&limit=1`,
    { timeoutMs: 3500 },
  );
  if (!res.ok) return null;
  const first = Array.isArray(res.data) ? res.data[0] : null;
  if (!first || typeof first !== "object" || !first.payload) return null;
  return normalizeWebSheetPrefsPayload(first.payload);
}

export async function upsertRemoteWebSheetPrefs(dataAuth, userId, prefs) {
  const normalized = normalizeWebSheetPrefsPayload(prefs);
  const res = await restPostJson(
    dataAuth,
    "tool_ui_prefs?on_conflict=user_id,tool_code,scope",
    {
      user_id: userId,
      tool_code: WEB_SHEET_TOOL_CODE,
      scope: WEB_SHEET_PREFS_SCOPE,
      payload: normalized,
      updated_at: new Date().toISOString(),
    },
    {
      timeoutMs: 4500,
      headers: {
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
    },
  );
  return res.ok;
}

function webSheetPrefsEqual(a, b) {
  if (!a || !b) return false;
  if (Number(a.updatedAt || 0) !== Number(b.updatedAt || 0)) return false;
  const ap = Array.isArray(a.pinnedUrls) ? a.pinnedUrls : [];
  const bp = Array.isArray(b.pinnedUrls) ? b.pinnedUrls : [];
  if (ap.length !== bp.length) return false;
  for (let i = 0; i < ap.length; i += 1) {
    if (ap[i] !== bp[i]) return false;
  }
  const ar = a.recentLinks && typeof a.recentLinks === "object" ? a.recentLinks : {};
  const br = b.recentLinks && typeof b.recentLinks === "object" ? b.recentLinks : {};
  const aKeys = Object.keys(ar);
  const bKeys = Object.keys(br);
  if (aKeys.length !== bKeys.length) return false;
  for (const k of aKeys) {
    if (!br[k] || ar[k].count !== br[k].count || ar[k].lastUsedAt !== br[k].lastUsedAt) {
      return false;
    }
  }
  return true;
}

export async function loadMergedWebSheetPrefs(dataAuth, userId, { skipRemote = false } = {}) {
  const local = await readLocalWebSheetPrefs(userId);
  if (skipRemote) return local;
  const remote = await fetchRemoteWebSheetPrefs(dataAuth, userId);
  if (!remote) return local;
  lastRemotePrefsSyncByUser.set(userId, Date.now());
  const merged = mergeWebSheetPrefs(local, remote);
  if (!webSheetPrefsEqual(merged, local)) {
    await writeLocalWebSheetPrefs(userId, merged);
  }
  return merged;
}

export async function toggleUserWebSheetPin({ url = "" } = {}, { requireSession } = {}) {
  const authCheck = await requireSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;
  const userId = String(dataAuth?.user_id || "").trim();
  if (!userId) return { ok: false, error: "Missing user_id in Data Box session." };

  const current = await loadMergedWebSheetPrefs(dataAuth, userId);
  const { prefs: nextPrefs, pinned, pinKey } = applyPinToggleToWebPrefs(current, url, Date.now());
  if (!pinKey) return { ok: false, error: "Invalid link URL for pinning." };
  await writeLocalWebSheetPrefs(userId, nextPrefs);
  const cloudSynced = await upsertRemoteWebSheetPrefs(dataAuth, userId, nextPrefs);
  if (cloudSynced) lastRemotePrefsSyncByUser.set(userId, Date.now());
  return { ok: true, pinned, pinKey, prefs: nextPrefs, cloudSynced };
}

export async function recordUserWebSheetOpen({ urls = [] } = {}, { requireSession } = {}) {
  const authCheck = await requireSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;
  const userId = String(dataAuth?.user_id || "").trim();
  if (!userId) return { ok: false, error: "Missing user_id in Data Box session." };

  const current = await loadMergedWebSheetPrefs(dataAuth, userId);
  const nextPrefs = recordOpenInWebPrefs(current, urls, Date.now());
  await writeLocalWebSheetPrefs(userId, nextPrefs);
  const cloudSynced = await upsertRemoteWebSheetPrefs(dataAuth, userId, nextPrefs);
  if (cloudSynced) lastRemotePrefsSyncByUser.set(userId, Date.now());
  return { ok: true, prefs: nextPrefs, cloudSynced };
}

export async function loadUserWebSheetDirectory(
  { sheetId = "", forceRefresh = false } = {},
  { requireSession } = {},
) {
  const authCheck = await requireSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;
  const userId = String(dataAuth?.user_id || "").trim();
  if (!userId) {
    return { ok: false, error: "Missing user_id in Data Box session." };
  }

  const cacheKey = `${userId}:${String(sheetId || "default").trim().toLowerCase()}`;
  const { hit: swrHit, fresh: swrFresh } = await swrCacheGet(
    STORAGE_WEB_SHEET_CACHE,
    cacheKey,
    WEB_SHEET_CACHE_TTL_MS,
  );
  if (!forceRefresh && swrHit && swrFresh && Array.isArray(swrHit.rows) && swrHit.rows.length > 0) {
    const prefsFresh = Date.now() - Number(lastRemotePrefsSyncByUser.get(userId) || 0) < REMOTE_PREFS_FRESH_MS;
    if (prefsFresh) {
      const localPrefs = await readLocalWebSheetPrefs(userId);
      void loadMergedWebSheetPrefs(dataAuth, userId).catch(() => {});
      return { ...swrHit, prefs: localPrefs, ok: true, cached: true };
    }
    const prefs = await loadMergedWebSheetPrefs(dataAuth, userId);
    return { ...swrHit, prefs, ok: true, cached: true };
  }

  const fallbackStaleCache = (prefs, reason) => {
    if (swrHit && Array.isArray(swrHit.rows) && swrHit.rows.length > 0) {
      return {
        ...swrHit,
        prefs: prefs || swrHit.prefs,
        ok: true,
        cached: true,
        stale: true,
        warning: reason,
      };
    }
    return null;
  };

  try {
    const [srcRes, prefs] = await Promise.all([
      restGetJson(
        dataAuth,
        `sheet_sources?select=id,user_id,title,raw_url,csv_url,gid,dedupe_key,title_source,header_row_index,last_synced_at,created_at,updated_at&user_id=eq.${encodeURIComponent(userId)}`,
        { timeoutMs: 6500 },
      ),
      loadMergedWebSheetPrefs(dataAuth, userId),
    ]);
    if (!srcRes.ok) {
      const errMsg = `Could not query P0020 sheet_sources (${srcRes.error}).`;
      return fallbackStaleCache(prefs, errMsg) || { ok: false, error: errMsg };
    }
    const rawSources = Array.isArray(srcRes.data) ? srcRes.data : [];
    const { activeSheet, sheets } = selectPreferredWebSheetSource(rawSources, sheetId);
    if (!activeSheet) {
      return {
        ok: true,
        cached: false,
        activeSheet: null,
        sheets: [],
        rows: [],
        categories: [],
        platforms: [],
        prefs,
        totalCount: 0,
        syncedAt: Date.now(),
      };
    }

    const csvRes = await fetch(activeSheet.csvUrl, {
      cache: forceRefresh ? "no-store" : "default",
      signal: AbortSignal.timeout(9500),
    });
    if (!csvRes.ok) {
      const errMsg = `Google Sheet CSV fetch failed (HTTP ${csvRes.status}).`;
      return (
        fallbackStaleCache(prefs, errMsg) || {
          ok: false,
          activeSheet,
          sheets,
          prefs,
          error: errMsg,
        }
      );
    }
    const csvText = await csvRes.text();
    const parsed = parseWebSheetCsvToDirectory(csvText, {
      sheetId: activeSheet.id,
      sheetTitle: activeSheet.title,
      explicitHeaderRowIndex: activeSheet.headerRowIndex,
    });

    const payload = {
      ok: true,
      cached: false,
      activeSheet,
      sheets: sheets.map((s) => ({
        id: s.id,
        title: s.title,
        cleanTitle: s.cleanTitle,
        emoji: s.emoji,
        rawUrl: s.rawUrl,
      })),
      rows: parsed.rows,
      categories: parsed.categories,
      platforms: parsed.platforms,
      prefs,
      totalCount: parsed.rows.length,
      syncedAt: Date.now(),
    };

    await swrCacheSet(STORAGE_WEB_SHEET_CACHE, cacheKey, payload, {
      aliasKey: `${userId}:${activeSheet.id.toLowerCase()}`,
      maxEntries: 6,
    });

    return payload;
  } catch (err) {
    const errMsg = err?.message || String(err);
    const localPrefs = await readLocalWebSheetPrefs(userId).catch(() => null);
    return fallbackStaleCache(localPrefs, errMsg) || { ok: false, error: errMsg };
  }
}
