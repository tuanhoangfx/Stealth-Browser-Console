/**
 * E0002 P0020 `Sheet -> Web` (264+ Quick-Navigation Links) CSV Parser & Directory Resolver.
 *
 * Mirrors `Tool/P0020-Data-Box/src/features/sheet/{sheet-sources-cloud,sheet-csv-grid,google-sheet-link}.ts`:
 *   - Loads authenticated user's `public.sheet_sources` (`RLS: auth.uid() = user_id`), excluding `pricing-catalog:*`.
 *   - Selects the `"🌐 Web"` / `"Web"` Google Sheet by default (or any user-selected `sheetId`).
 *   - Fetches & parses RFC-4180 CSV (`Category`, `Platform`, `Hyperlink`, `Feature`, optional `Short Link`),
 *     skipping spacer rows (e.g. `"r","","","",""`), preserving exact Google Sheet row order, and extracting
 *     dynamic `Platform` and `Category` filter facets for `HubExtensionFilterBar`.
 */

const LEADING_EMOJI_RE =
  /^[\s\uFEFF]*(?:(?:\p{Extended_Pictographic}|\p{Emoji_Presentation}|\u200D|\uFE0F|[\u2600-\u27BF])+)\s*/u;

export function stripLeadingSheetEmoji(raw = "") {
  return String(raw || "")
    .replace(/^\uFEFF/, "")
    .replace(LEADING_EMOJI_RE, "")
    .trim();
}

export function splitLeadingSheetEmoji(raw = "") {
  const str = String(raw || "").replace(/^\uFEFF/, "").trim();
  if (!str) return { emoji: "", label: "", raw: "" };
  const match = str.match(LEADING_EMOJI_RE);
  if (!match || !match[0].trim()) {
    return { emoji: "", label: str, raw: str };
  }
  const emoji = match[0].trim();
  const label = str.slice(match[0].length).trim();
  return { emoji, label: label || str, raw: str };
}

export function toCanonicalGoogleSheetCsvUrl(rawUrl = "", csvUrl = "", gid = "0") {
  const existingCsv = String(csvUrl || "").trim();
  if (/^https:\/\/docs\.google\.com\/spreadsheets\//i.test(existingCsv)) {
    return existingCsv;
  }
  const raw = String(rawUrl || "").trim();
  if (!raw || raw.startsWith("pricing-catalog://")) return "";
  const pubMatch = raw.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/i);
  const gidFromUrl = raw.match(/[?&#]gid=(\d+)/i)?.[1] || String(gid || "0").trim() || "0";
  if (pubMatch) {
    return `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pub?gid=${encodeURIComponent(gidFromUrl)}&single=true&output=csv`;
  }
  const docMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
  if (docMatch) {
    return `https://docs.google.com/spreadsheets/d/${docMatch[1]}/gviz/tq?tqx=out:csv&gid=${encodeURIComponent(gidFromUrl)}`;
  }
  return existingCsv;
}

export function selectPreferredWebSheetSource(rawSources = [], requestedSheetId = "") {
  const seenDedupe = new Set();
  const validSheets = [];
  for (const row of Array.isArray(rawSources) ? rawSources : []) {
    if (!row || typeof row !== "object") continue;
    const dedupeKey = String(row.dedupe_key || row.dedupeKey || row.id || "").trim();
    const rawUrl = String(row.raw_url || row.rawUrl || "").trim();
    if (dedupeKey.startsWith("pricing-catalog:") || rawUrl.startsWith("pricing-catalog://")) continue;
    const csvUrl = toCanonicalGoogleSheetCsvUrl(rawUrl, row.csv_url || row.csvUrl || "", row.gid || "0");
    if (!csvUrl) continue;
    if (dedupeKey && seenDedupe.has(dedupeKey)) continue;
    if (dedupeKey) seenDedupe.add(dedupeKey);

    const rawTitle = String(row.title || "Sheet").trim() || "Sheet";
    const { emoji, label } = splitLeadingSheetEmoji(rawTitle);
    validSheets.push({
      id: String(row.id || dedupeKey),
      title: rawTitle,
      cleanTitle: label || rawTitle,
      emoji: emoji || "🌐",
      rawUrl,
      csvUrl,
      gid: String(row.gid || "0"),
      dedupeKey,
      headerRowIndex: Number.isInteger(row.header_row_index) ? row.header_row_index : null,
      updatedAt: row.updated_at || row.last_synced_at || null,
    });
  }

  validSheets.sort((a, b) => {
    const aIsWeb = a.cleanTitle.toLowerCase() === "web" ? 0 : 1;
    const bIsWeb = b.cleanTitle.toLowerCase() === "web" ? 0 : 1;
    if (aIsWeb !== bIsWeb) return aIsWeb - bIsWeb;
    return a.cleanTitle.localeCompare(b.cleanTitle);
  });

  const cleanReq = String(requestedSheetId || "").trim();
  const activeSheet =
    (cleanReq &&
      validSheets.find(
        (s) =>
          s.id === cleanReq ||
          s.dedupeKey === cleanReq ||
          s.cleanTitle.toLowerCase() === cleanReq.toLowerCase(),
      )) ||
    validSheets.find((s) => s.cleanTitle.toLowerCase() === "web") ||
    validSheets.find((s) => /\bweb\b/i.test(s.cleanTitle)) ||
    validSheets[0] ||
    null;

  return { activeSheet, sheets: validSheets };
}

export function parseRfc4180Csv(csvText = "") {
  const input = String(csvText || "").replace(/^\uFEFF/, "");
  if (!input.trim()) return [];
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r") {
      if (input[i + 1] === "\n") i += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.length > 1 || row[0] !== "") {
    rows.push(row);
  }
  return rows;
}

function normalizeHeaderKey(headerCell = "") {
  return stripLeadingSheetEmoji(headerCell)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectWebSheetHeaderRowIndex(matrix = [], explicitHeaderRowIndex = null) {
  if (
    Number.isInteger(explicitHeaderRowIndex) &&
    explicitHeaderRowIndex >= 0 &&
    explicitHeaderRowIndex < matrix.length
  ) {
    const explicitRow = matrix[explicitHeaderRowIndex];
    const nonEmptyCount = (explicitRow || []).filter((c) => String(c || "").trim().length > 0).length;
    if (nonEmptyCount >= 2) return explicitHeaderRowIndex;
  }

  const maxScan = Math.min(matrix.length, 12);
  for (let idx = 0; idx < maxScan; idx += 1) {
    const cells = (matrix[idx] || []).map((c) => normalizeHeaderKey(c));
    const nonEmpty = cells.filter(Boolean);
    if (nonEmpty.length < 2) continue;
    const hasHeaderKeywords = cells.some((c) =>
      /^(?:category|danh muc|platform|nen tang|hyperlink|url|link|website|feature|tinh nang|mo ta)$/.test(c),
    );
    if (hasHeaderKeywords) return idx;
  }

  for (let idx = 0; idx < maxScan; idx += 1) {
    const nonEmpty = (matrix[idx] || []).filter((c) => String(c || "").trim().length > 0);
    if (nonEmpty.length >= 2) return idx;
  }
  return 0;
}

function normalizeHyperlinkValue(rawUrl = "") {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9][a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return "";
}

function extractUrlHost(url = "") {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function parseWebSheetCsvToDirectory(
  csvText = "",
  { sheetId = "web", sheetTitle = "🌐 Web", explicitHeaderRowIndex = null } = {},
) {
  const matrix = parseRfc4180Csv(csvText);
  if (matrix.length === 0) {
    return {
      sheetId,
      sheetTitle,
      headers: [],
      rows: [],
      categories: [],
      platforms: [],
    };
  }

  const headerIdx = detectWebSheetHeaderRowIndex(matrix, explicitHeaderRowIndex);
  const rawHeaders = (matrix[headerIdx] || []).map((h) => String(h || "").trim());
  const normHeaders = rawHeaders.map((h) => normalizeHeaderKey(h));

  let categoryCol = normHeaders.findIndex((h) => /^(?:category|group|type|danh muc)$/.test(h));
  let platformCol = normHeaders.findIndex((h) => /^(?:platform|name|tool|service|site|app)$/.test(h));
  let linkCol = normHeaders.findIndex((h) => /^(?:hyperlink|url|link|website|href)$/.test(h));
  let featureCol = normHeaders.findIndex((h) => /^(?:feature|features|description|note|notes|purpose|tinh nang)$/.test(h));
  const shortLinkCol = normHeaders.findIndex((h) => /short\s*link/.test(h));

  if (linkCol < 0) {
    // Auto-detect URL column from first data rows if header uses custom label
    const sampleRows = matrix.slice(headerIdx + 1, headerIdx + 8);
    for (let c = 0; c < rawHeaders.length; c += 1) {
      if (sampleRows.some((r) => /^https?:\/\//i.test(String(r?.[c] || "").trim()))) {
        linkCol = c;
        break;
      }
    }
  }
  if (categoryCol < 0 && rawHeaders.length >= 4) categoryCol = 0;
  if (platformCol < 0 && rawHeaders.length >= 2) platformCol = categoryCol === 0 ? 1 : 0;
  if (linkCol < 0) linkCol = Math.min(2, Math.max(0, rawHeaders.length - 1));
  if (featureCol < 0 && rawHeaders.length >= 4) featureCol = 3;

  const rows = [];
  const categoryMap = new Map();
  const platformMap = new Map();

  for (let rIdx = headerIdx + 1; rIdx < matrix.length; rIdx += 1) {
    const tuple = matrix[rIdx] || [];
    const nonEmptyAny = tuple.some((c) => String(c || "").trim().length > 0);
    if (!nonEmptyAny) continue;

    const hyperlink = normalizeHyperlinkValue(tuple[linkCol]);
    if (!hyperlink) continue;

    const rawCategory = categoryCol >= 0 ? String(tuple[categoryCol] || "").trim() : "";
    const { emoji: catEmoji, label: catLabel } = splitLeadingSheetEmoji(rawCategory);
    const categoryDisplay = rawCategory || "General";
    const categoryClean = catLabel || categoryDisplay;

    const host = extractUrlHost(hyperlink);
    const rawPlatform = platformCol >= 0 ? String(tuple[platformCol] || "").trim() : "";
    const { emoji: platEmoji, label: platClean } = splitLeadingSheetEmoji(rawPlatform);
    const platformLabel = platClean || rawPlatform || host.split(".")[0] || "Link";

    const feature = featureCol >= 0 ? String(tuple[featureCol] || "").trim() : "";
    const shortLink = shortLinkCol >= 0 ? normalizeHyperlinkValue(tuple[shortLinkCol]) : "";

    const rowNumber = rows.length + 1;
    rows.push({
      id: `${sheetId}:row-${rowNumber}`,
      rowNumber,
      category: categoryDisplay,
      categoryEmoji: catEmoji || "📂",
      categoryLabel: categoryClean,
      platform: platformLabel,
      platformEmoji: platEmoji || "",
      hyperlink,
      host,
      feature,
      shortLink,
    });

    const catKey = categoryClean.toLowerCase();
    if (catKey && !categoryMap.has(catKey)) {
      categoryMap.set(catKey, {
        value: categoryClean,
        label: categoryClean,
        emoji: catEmoji || "📂",
      });
    }

    const platKey = platformLabel.toLowerCase();
    if (platKey && !platformMap.has(platKey)) {
      platformMap.set(platKey, {
        value: platformLabel,
        label: platformLabel,
        emoji: platEmoji || "🏷️",
      });
    }
  }

  const categories = [...categoryMap.values()].sort((a, b) => a.label.localeCompare(b.label));
  const platforms = [...platformMap.values()].sort((a, b) => a.label.localeCompare(b.label));

  return {
    sheetId,
    sheetTitle,
    headers: rawHeaders,
    rows,
    categories,
    platforms,
  };
}

export const WEB_SHEET_TOOL_CODE = "E0002";
export const WEB_SHEET_PREFS_SCOPE = "web-sheet-pins";
export const MAX_RECENT_WEB_LINKS = 120;

export function normalizeWebPinKey(rawUrl = "") {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    const host = parsed.hostname.toLowerCase();
    const port = parsed.port ? `:${parsed.port}` : "";
    let pathname = parsed.pathname || "/";
    if (pathname.length > 1) pathname = pathname.replace(/\/+$/, "");
    const search = parsed.search || "";
    return `${protocol}//${host}${port}${pathname === "/" && !search ? "" : pathname}${search}`;
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, "");
  }
}

export function normalizeWebSheetPrefsPayload(raw = null) {
  const obj = raw && typeof raw === "object" ? raw : {};
  const pinnedUrls = [];
  const seenPinned = new Set();
  for (const candidate of Array.isArray(obj.pinnedUrls) ? obj.pinnedUrls : []) {
    const key = normalizeWebPinKey(candidate);
    if (!key || seenPinned.has(key)) continue;
    seenPinned.add(key);
    pinnedUrls.push(key);
    if (pinnedUrls.length >= 250) break;
  }

  const rawRecent = obj.recentLinks && typeof obj.recentLinks === "object" ? obj.recentLinks : {};
  const recentEntries = [];
  for (const [rawKey, entry] of Object.entries(rawRecent)) {
    const key = normalizeWebPinKey(rawKey);
    if (!key || !entry || typeof entry !== "object") continue;
    const count = Math.max(0, Math.floor(Number(entry.count || 0)));
    const lastUsedAt = Math.max(0, Math.floor(Number(entry.lastUsedAt || 0)));
    if (count <= 0 && lastUsedAt <= 0) continue;
    recentEntries.push([key, { count: Math.max(1, count), lastUsedAt }]);
  }
  recentEntries.sort((a, b) => b[1].lastUsedAt - a[1].lastUsedAt || b[1].count - a[1].count);

  const recentLinks = {};
  for (const [key, val] of recentEntries.slice(0, MAX_RECENT_WEB_LINKS)) {
    if (!recentLinks[key]) {
      recentLinks[key] = val;
    } else {
      recentLinks[key] = {
        count: Math.max(recentLinks[key].count, val.count),
        lastUsedAt: Math.max(recentLinks[key].lastUsedAt, val.lastUsedAt),
      };
    }
  }

  return {
    pinnedUrls,
    recentLinks,
    updatedAt: Math.max(0, Math.floor(Number(obj.updatedAt || 0))),
  };
}

export function mergeWebSheetPrefs(localRaw = null, remoteRaw = null) {
  const local = normalizeWebSheetPrefsPayload(localRaw);
  const remote = normalizeWebSheetPrefsPayload(remoteRaw);

  let pinnedUrls;
  if (local.updatedAt > remote.updatedAt) {
    pinnedUrls = [...local.pinnedUrls];
  } else if (remote.updatedAt > local.updatedAt) {
    pinnedUrls = [...remote.pinnedUrls];
  } else {
    const union = new Set([...remote.pinnedUrls, ...local.pinnedUrls]);
    pinnedUrls = [...union];
  }

  const mergedRecent = { ...remote.recentLinks };
  for (const [key, entry] of Object.entries(local.recentLinks)) {
    const prev = mergedRecent[key];
    mergedRecent[key] = prev
      ? {
          count: Math.max(prev.count, entry.count),
          lastUsedAt: Math.max(prev.lastUsedAt, entry.lastUsedAt),
        }
      : entry;
  }

  return normalizeWebSheetPrefsPayload({
    pinnedUrls,
    recentLinks: mergedRecent,
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
  });
}

export function applyPinToggleToWebPrefs(prefsRaw = null, url = "", now = Date.now()) {
  const current = normalizeWebSheetPrefsPayload(prefsRaw);
  const pinKey = normalizeWebPinKey(url);
  if (!pinKey) {
    return { prefs: current, pinned: false, pinKey: "" };
  }
  const exists = current.pinnedUrls.includes(pinKey);
  const nextPinnedUrls = exists
    ? current.pinnedUrls.filter((k) => k !== pinKey)
    : [pinKey, ...current.pinnedUrls];
  const nextPrefs = normalizeWebSheetPrefsPayload({
    pinnedUrls: nextPinnedUrls,
    recentLinks: current.recentLinks,
    updatedAt: Math.max(current.updatedAt + 1, Math.floor(Number(now) || Date.now())),
  });
  return {
    prefs: nextPrefs,
    pinned: !exists,
    pinKey,
  };
}

export function recordOpenInWebPrefs(prefsRaw = null, urlOrUrls = "", now = Date.now()) {
  const current = normalizeWebSheetPrefsPayload(prefsRaw);
  const list = Array.isArray(urlOrUrls) ? urlOrUrls : [urlOrUrls];
  const ts = Math.floor(Number(now) || Date.now());
  const nextRecent = { ...current.recentLinks };
  let changed = false;

  for (const candidate of list) {
    const pinKey = normalizeWebPinKey(candidate);
    if (!pinKey) continue;
    const prev = nextRecent[pinKey] || { count: 0, lastUsedAt: 0 };
    nextRecent[pinKey] = {
      count: prev.count + 1,
      lastUsedAt: Math.max(prev.lastUsedAt, ts),
    };
    changed = true;
  }

  if (!changed) return current;
  return normalizeWebSheetPrefsPayload({
    pinnedUrls: current.pinnedUrls,
    recentLinks: nextRecent,
    updatedAt: Math.max(current.updatedAt, ts),
  });
}

export function doesWebRowMatchHost(rowHost = "", activeHost = "") {
  const h = String(rowHost || "").trim().toLowerCase().replace(/^www\./, "");
  const ah = String(activeHost || "").trim().toLowerCase().replace(/^www\./, "");
  if (!h || !ah) return false;
  return h === ah || h.endsWith(`.${ah}`) || ah.endsWith(`.${h}`);
}

export function sortAndDecorateWebSheetRows(
  rows = [],
  { prefs = null, activeHost = "", pinnedFilter = "" } = {},
) {
  const normalizedPrefs = normalizeWebSheetPrefsPayload(prefs);
  const pinnedSet = new Set(normalizedPrefs.pinnedUrls);
  const pinOrder = new Map(normalizedPrefs.pinnedUrls.map((k, idx) => [k, idx]));
  const recentLinks = normalizedPrefs.recentLinks || {};

  const decorated = [];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || typeof row !== "object") continue;
    const pinKey = normalizeWebPinKey(row.hyperlink || row.shortLink || "");
    const pinned = Boolean(pinKey && pinnedSet.has(pinKey));
    const recent = pinKey ? recentLinks[pinKey] || null : null;
    const openCount = Number(recent?.count || 0);
    const lastUsedAt = Number(recent?.lastUsedAt || 0);
    const tabMatch = doesWebRowMatchHost(row.host || extractUrlHost(row.hyperlink || ""), activeHost);

    if (pinnedFilter === "pinned" && !pinned) continue;
    if (pinnedFilter === "unpinned" && pinned) continue;
    if (pinnedFilter === "recent" && openCount <= 0) continue;

    decorated.push({
      ...row,
      pinKey,
      pinned,
      pinRank: pinned ? (pinOrder.get(pinKey) ?? 999999) : 999999,
      openCount,
      lastUsedAt,
      tabMatch,
    });
  }

  decorated.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (a.tabMatch !== b.tabMatch) return a.tabMatch ? -1 : 1;
    if (a.openCount !== b.openCount) return b.openCount - a.openCount;
    if (a.lastUsedAt !== b.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
    if (a.pinned && b.pinned && a.pinRank !== b.pinRank) return a.pinRank - b.pinRank;
    return Number(a.rowNumber || 0) - Number(b.rowNumber || 0);
  });

  return decorated;
}
