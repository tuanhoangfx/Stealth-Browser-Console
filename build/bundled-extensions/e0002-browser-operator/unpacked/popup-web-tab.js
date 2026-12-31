/**
 * Popup `🌐 Web` Tab Controller (`popup-web-tab.js`).
 * Manages P0020 `Sheet -> Web` (264+ links) state, Hub-UI SSOT pinning, SWR Direct Mode fallback,
 * filter bar, directory table, and pager — extracted cleanly from `popup.js`.
 */

import {
  mountHubExtensionDirectoryTable,
  mountHubExtensionFilterBar,
  mountHubExtensionTablePager,
} from "./hub-workspace-user-modal.js";
import {
  normalizeSupabaseOrigin,
  restGetJson,
  restPostJson,
  swrCacheGet,
  swrCacheSet,
} from "./supabase-rest-client.js";
import {
  WEB_SHEET_PREFS_SCOPE,
  WEB_SHEET_TOOL_CODE,
  applyPinToggleToWebPrefs,
  mergeWebSheetPrefs,
  normalizeWebSheetPrefsPayload,
  parseWebSheetCsvToDirectory,
  recordOpenInWebPrefs,
  selectPreferredWebSheetSource,
  sortAndDecorateWebSheetRows,
} from "./web-sheet-directory.js";

const WEB_TABLE_COLUMNS = [
  { key: "category", label: "Category", colClassName: "col-web-category", emoji: "🔖", hintKey: "category" },
  { key: "platform", label: "Platform", colClassName: "col-web-platform", emoji: "🏷️", hintKey: "platform" },
  { key: "actions", label: "Action", colClassName: "col-web-actions", emoji: "▶️", hintKey: "actions" },
  { key: "hyperlink", label: "Hyperlink", colClassName: "col-web-hyperlink", emoji: "🔗", hintKey: "hyperlink" },
  { key: "feature", label: "Feature", colClassName: "col-web-feature", emoji: "🎯", hintKey: "feature" },
];

const WEB_COLUMN_HINTS = {
  category: {
    title: "Sheet Category",
    description: "Category grouping from your P0020 Data Box Web Sheet.",
    optionsLabel: "Groups",
    lines: [
      { emoji: "🎨", label: "Design & Media", detail: "Canva, Adobe, icon libraries & mockups" },
      { emoji: "⚙️", label: "Performance & Dev", detail: "GitHub, tooling & utility links" },
    ],
  },
  platform: {
    title: "Platform / Site",
    description: "Target platform name, active tab indicator, and Hub-UI SSOT pin toggle.",
    optionsLabel: "Controls",
    lines: [
      { emoji: "📌", label: "Pin", detail: "Keep favorite links pinned at the top across Popup & HUD" },
      { emoji: "🏷️", label: "Tab pill", detail: "Highlights rows matching your currently active browser tab" },
    ],
  },
  actions: {
    title: "Quick Navigation",
    description: "Launch destination URL in P0003 profile or copy hyperlink.",
    optionsLabel: "Actions",
    lines: [
      { icon: "external", toneClass: "hint-tone-accent", label: "Open", detail: "Navigate directly in current active P0003 tab" },
      { icon: "copy", toneClass: "hint-tone-accent", label: "Copy", detail: "Copy destination URL to clipboard" },
    ],
  },
  hyperlink: {
    title: "Destination URL",
    description: "Live hyperlink synced from your P0020 Data Box Google Sheet source.",
    optionsLabel: "Preview",
    lines: [
      { icon: "link", toneClass: "hint-tone-accent", label: "Full URL", detail: "Hover any truncated link cell to read the complete URL" },
    ],
  },
  feature: {
    title: "Feature / Purpose",
    description: "Operational description or usage note from Sheet -> Web.",
    optionsLabel: "Preview",
    lines: [
      { emoji: "🎯", label: "Note", detail: "Hover truncated feature cells to inspect the full description" },
    ],
  },
};

export function createWebTabController({
  webFilterBarRootEl,
  webTableWrapEl,
  webTablePagerEl,
  storageDataAuthKey,
  getSessionReady,
  getActiveTabInfo,
  getDetectedProfileCode,
  getActiveScreen,
  sendRuntimeMessage,
  enforceAuthGateChrome,
  readLocalStorageSafe,
  pushActivityLog,
  showToast,
  icon,
  setCenterStats,
}) {
  const MAX_VISIBLE_WEB_LINKS = 20;
  let webPageIndex = 0;
  let webLastClickedIndex = -1;
  const selectedWebRowIds = new Set();
  let webFilterBarController = null;
  let webTableController = null;
  let webPagerController = null;

  let webSheetState = {
    loading: false,
    loaded: false,
    error: "",
    activeSheet: null,
    sheets: [],
    rows: [],
    categories: [],
    platforms: [],
    prefs: normalizeWebSheetPrefsPayload(null),
    syncedAt: 0,
  };

  const webFilters = {
    query: "",
    sheet: "all",
    pin: "all",
    platform: "all",
    category: "all",
  };

  function doesWebRowMatchActiveTab(row) {
    const curHost = String(getActiveTabInfo()?.host || "").trim().toLowerCase();
    const rowHost = String(row?.host || "").trim().toLowerCase();
    if (!curHost || !rowHost) return false;
    return curHost === rowHost || curHost.endsWith(`.${rowHost}`) || rowHost.endsWith(`.${curHost}`);
  }

  function getFilteredWebRows() {
    const q = webFilters.query.trim().toLowerCase();
    const pinFilter = webFilters.pin;
    const plat = webFilters.platform;
    const cat = webFilters.category;

    const sortedBase = sortAndDecorateWebSheetRows(webSheetState.rows, {
      prefs: webSheetState.prefs,
      activeHost: getActiveTabInfo()?.host || "",
    }).map((r) => ({
      ...r,
      matchedActiveTab: Boolean(r.tabMatch || doesWebRowMatchActiveTab(r)),
    }));
    const sortedAll =
      pinFilter === "used" || pinFilter === "recent"
        ? [...sortedBase].sort((a, b) => {
            if (a.openCount !== b.openCount) return b.openCount - a.openCount;
            if (a.lastUsedAt !== b.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
            return a.pinned === b.pinned ? 0 : a.pinned ? -1 : 1;
          })
        : sortedBase;

    const filtered = sortedAll.filter((row) => {
      if (pinFilter === "pinned" && !row.pinned) return false;
      if (pinFilter === "unpinned" && row.pinned) return false;
      if ((pinFilter === "recent" || pinFilter === "used") && !(row.openCount > 0)) return false;
      if (plat !== "all" && row.platform.toLowerCase() !== plat.toLowerCase()) return false;
      if (cat !== "all" && row.categoryLabel.toLowerCase() !== cat.toLowerCase()) return false;
      if (q) {
        const hay = `${row.category} ${row.platform} ${row.hyperlink} ${row.feature}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return { all: sortedAll, filtered };
  }

  function activeWebFilterCount() {
    let n = webFilters.query.trim() ? 1 : 0;
    if (webFilters.pin !== "all") n += 1;
    if (webFilters.platform !== "all") n += 1;
    if (webFilters.category !== "all") n += 1;
    return n;
  }

  function resetAllWebFilters() {
    webFilters.query = "";
    webFilters.pin = "all";
    webFilters.platform = "all";
    webFilters.category = "all";
    webPageIndex = 0;
    renderWebTable();
  }

  async function syncWebPrefsDirectFallback(mutateFn) {
    try {
      const stored = await readLocalStorageSafe([storageDataAuthKey, "e0002-web-sheet-prefs-v1"]);
      const dataAuth = stored?.[storageDataAuthKey];
      const userId = String(dataAuth?.user_id || "").trim();
      if (!dataAuth?.access_token || !userId) return false;
      const remoteRes = await restGetJson(
        dataAuth,
        `tool_ui_prefs?select=payload&user_id=eq.${encodeURIComponent(userId)}&tool_code=eq.${encodeURIComponent(WEB_SHEET_TOOL_CODE)}&scope=eq.${encodeURIComponent(WEB_SHEET_PREFS_SCOPE)}&limit=1`,
        { timeoutMs: 3500 },
      );
      const remotePayload = remoteRes.ok && Array.isArray(remoteRes.data) ? remoteRes.data[0]?.payload : null;
      const basePrefs = mergeWebSheetPrefs(webSheetState.prefs, remotePayload);
      const nextPrefs = normalizeWebSheetPrefsPayload(mutateFn(basePrefs));
      webSheetState.prefs = nextPrefs;
      const prevBucket =
        stored?.["e0002-web-sheet-prefs-v1"] && typeof stored["e0002-web-sheet-prefs-v1"] === "object"
          ? stored["e0002-web-sheet-prefs-v1"]
          : {};
      if (typeof chrome !== "undefined" && chrome.storage?.local) {
        await chrome.storage.local.set({
          "e0002-web-sheet-prefs-v1": { ...prevBucket, [userId]: nextPrefs },
        }).catch(() => {});
      }
      await restPostJson(
        dataAuth,
        "tool_ui_prefs?on_conflict=user_id,tool_code,scope",
        {
          user_id: userId,
          tool_code: WEB_SHEET_TOOL_CODE,
          scope: WEB_SHEET_PREFS_SCOPE,
          payload: nextPrefs,
          updated_at: new Date().toISOString(),
        },
        {
          timeoutMs: 4000,
          headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        },
      );
      return true;
    } catch {
      return false;
    }
  }

  async function recordWebHyperlinkUsage(urlOrUrls) {
    const list = (Array.isArray(urlOrUrls) ? urlOrUrls : [urlOrUrls]).filter(Boolean);
    if (list.length === 0) return;
    const now = Date.now();
    webSheetState.prefs = recordOpenInWebPrefs(webSheetState.prefs, list, now);
    renderWebTable();
    const res = await sendRuntimeMessage({ type: "E0002_WEB_SHEET_RECORD_OPEN", urls: list });
    if (res && !res.__transportError && res.ok && res.prefs) {
      webSheetState.prefs = normalizeWebSheetPrefsPayload(res.prefs);
      renderWebTable();
      return;
    }
    await syncWebPrefsDirectFallback((base) => recordOpenInWebPrefs(base, list, now));
    renderWebTable();
  }

  async function toggleWebRowPin(url) {
    const clean = String(url || "").trim();
    if (!clean) return;
    const now = Date.now();
    const optimistic = applyPinToggleToWebPrefs(webSheetState.prefs, clean, now);
    if (!optimistic.pinKey) return;
    webSheetState.prefs = optimistic.prefs;
    webPageIndex = 0;
    renderWebTable();

    const res = await sendRuntimeMessage({ type: "E0002_WEB_SHEET_TOGGLE_PIN", url: clean });
    if (res && !res.__transportError) {
      if (res.authRequired) {
        enforceAuthGateChrome(false);
        return;
      }
      if (res.ok && res.prefs) {
        webSheetState.prefs = normalizeWebSheetPrefsPayload(res.prefs);
        renderWebTable();
        showToast(res.pinned ? "Pinned link to top" : "Unpinned link", "success", 1700);
        return;
      }
    }

    await syncWebPrefsDirectFallback((base) => applyPinToggleToWebPrefs(base, clean, now).prefs);
    renderWebTable();
    showToast(optimistic.pinned ? "Pinned link to top" : "Unpinned link", "success", 1700);
  }

  function openWebHyperlink(url, { newTab = false, skipUsageTrack = false } = {}) {
    const clean = String(url || "").trim();
    if (!clean) return;
    if (!skipUsageTrack) {
      void recordWebHyperlinkUsage([clean]);
    }
    pushActivityLog(`Navigated to ${clean}`);
    const activeTabInfo = getActiveTabInfo();
    if (
      !newTab &&
      typeof activeTabInfo?.id === "number" &&
      chrome?.tabs?.update &&
      !/^chrome-extension:/i.test(activeTabInfo.url)
    ) {
      chrome.tabs.update(activeTabInfo.id, { url: clean });
      showToast(`Navigating to ${clean}`, "success", 2000);
      return;
    }
    if (chrome?.tabs?.create) {
      chrome.tabs.create({ url: clean });
    } else {
      window.open(clean, "_blank", "noopener");
    }
  }

  async function loadWebSheetDirectory({ sheetId = "", forceRefresh = false } = {}) {
    if (!getSessionReady()) return;
    webSheetState.loading = true;
    webSheetState.error = "";
    renderWebTable();

    const res = await sendRuntimeMessage({
      type: "E0002_WEB_SHEET_GET",
      sheetId,
      forceRefresh,
    });

    if (res && !res.__transportError) {
      webSheetState.loading = false;
      if (res.authRequired) {
        enforceAuthGateChrome(false);
        return;
      }
      if (!res.ok) {
        webSheetState.error = res.error || "Failed to load P0020 Web Sheet.";
        webSheetState.loaded = true;
        renderWebTable();
        return;
      }
      webSheetState = {
        loading: false,
        loaded: true,
        error: "",
        activeSheet: res.activeSheet || null,
        sheets: Array.isArray(res.sheets) ? res.sheets : [],
        rows: Array.isArray(res.rows) ? res.rows : [],
        categories: Array.isArray(res.categories) ? res.categories : [],
        platforms: Array.isArray(res.platforms) ? res.platforms : [],
        prefs: res.prefs ? normalizeWebSheetPrefsPayload(res.prefs) : webSheetState.prefs,
        syncedAt: Number(res.syncedAt || Date.now()),
      };
      webFilters.sheet = res.activeSheet?.id || "all";
      webPageIndex = 0;
      renderWebTable();
      return;
    }

    try {
      const stored = await readLocalStorageSafe([storageDataAuthKey]);
      const rawDataAuth = stored?.[storageDataAuthKey];
      const normOrigin = rawDataAuth?.supabase_url ? normalizeSupabaseOrigin(rawDataAuth.supabase_url) : "";
      const dataAuth =
        rawDataAuth && normOrigin && normOrigin !== rawDataAuth.supabase_url
          ? { ...rawDataAuth, supabase_url: normOrigin }
          : rawDataAuth;
      if (!dataAuth?.access_token || !dataAuth?.user_id) {
        webSheetState.loading = false;
        webSheetState.error = "Sign in required.";
        renderWebTable();
        return;
      }
      const cacheKey = `${dataAuth.user_id}:${String(sheetId || "default").trim().toLowerCase()}`;
      if (!forceRefresh) {
        const { hit, fresh } = await swrCacheGet("e0002-web-sheet-cache-v1", cacheKey, 15 * 60_000);
        if (hit && fresh && Array.isArray(hit.rows) && hit.rows.length > 0) {
          const prefsRes = await restGetJson(
            dataAuth,
            `tool_ui_prefs?select=payload&user_id=eq.${encodeURIComponent(dataAuth.user_id)}&tool_code=eq.${encodeURIComponent(WEB_SHEET_TOOL_CODE)}&scope=eq.${encodeURIComponent(WEB_SHEET_PREFS_SCOPE)}&limit=1`,
            { timeoutMs: 3500 },
          );
          const remotePrefs =
            Array.isArray(prefsRes.data) && prefsRes.data[0]?.payload ? prefsRes.data[0].payload : null;
          webSheetState = {
            loading: false,
            loaded: true,
            error: "",
            activeSheet: hit.activeSheet || null,
            sheets: Array.isArray(hit.sheets) ? hit.sheets : [],
            rows: hit.rows,
            categories: Array.isArray(hit.categories) ? hit.categories : [],
            platforms: Array.isArray(hit.platforms) ? hit.platforms : [],
            prefs: mergeWebSheetPrefs(webSheetState.prefs, remotePrefs || hit.prefs),
            syncedAt: Number(hit.syncedAt || Date.now()),
          };
          webFilters.sheet = hit.activeSheet?.id || "all";
          renderWebTable();
          return;
        }
      }
      const [srcRes, prefsRes] = await Promise.all([
        restGetJson(
          dataAuth,
          `sheet_sources?select=id,user_id,title,raw_url,csv_url,gid,dedupe_key,header_row_index,updated_at&user_id=eq.${encodeURIComponent(dataAuth.user_id)}`,
          { timeoutMs: 6500 },
        ),
        restGetJson(
          dataAuth,
          `tool_ui_prefs?select=payload&user_id=eq.${encodeURIComponent(dataAuth.user_id)}&tool_code=eq.${encodeURIComponent(WEB_SHEET_TOOL_CODE)}&scope=eq.${encodeURIComponent(WEB_SHEET_PREFS_SCOPE)}&limit=1`,
          { timeoutMs: 3500 },
        ),
      ]);
      if (!srcRes.ok) {
        webSheetState.loading = false;
        webSheetState.loaded = true;
        webSheetState.error = `Could not query P0020 sheet_sources (${srcRes.error || "network"}).`;
        renderWebTable();
        return;
      }
      const rawSources = Array.isArray(srcRes.data) ? srcRes.data : [];
      const prefsRows = prefsRes.ok && Array.isArray(prefsRes.data) ? prefsRes.data : [];
      const remotePrefs = prefsRows[0]?.payload || null;
      const mergedPrefs = mergeWebSheetPrefs(webSheetState.prefs, remotePrefs);
      const { activeSheet, sheets } = selectPreferredWebSheetSource(rawSources, sheetId);
      if (!activeSheet) {
        webSheetState = { ...webSheetState, loading: false, loaded: true, rows: [], sheets: [], prefs: mergedPrefs };
        renderWebTable();
        return;
      }
      const csvRes = await fetch(activeSheet.csvUrl, { signal: AbortSignal.timeout(9500) });
      const csvText = csvRes.ok ? await csvRes.text() : "";
      const parsed = parseWebSheetCsvToDirectory(csvText, {
        sheetId: activeSheet.id,
        sheetTitle: activeSheet.title,
        explicitHeaderRowIndex: activeSheet.headerRowIndex,
      });
      webSheetState = {
        loading: false,
        loaded: true,
        error: "",
        activeSheet,
        sheets,
        rows: parsed.rows,
        categories: parsed.categories,
        platforms: parsed.platforms,
        prefs: mergedPrefs,
        syncedAt: Date.now(),
      };
      await swrCacheSet(
        "e0002-web-sheet-cache-v1",
        cacheKey,
        { ...webSheetState, ok: true },
        { aliasKey: `${dataAuth.user_id}:${activeSheet.id.toLowerCase()}`, maxEntries: 6 },
      );
      webFilters.sheet = activeSheet.id;
      renderWebTable();
    } catch (err) {
      webSheetState.loading = false;
      webSheetState.loaded = true;
      webSheetState.error = err?.message || String(err);
      renderWebTable();
    }
  }

  function renderWebTable() {
    if (!webFilterBarRootEl || !webTableWrapEl || !webTablePagerEl) return;
    const activeTabInfo = getActiveTabInfo();
    const { all, filtered } = getFilteredWebRows();

    const totalPages = Math.max(1, Math.ceil(filtered.length / MAX_VISIBLE_WEB_LINKS));
    if (webPageIndex >= totalPages) webPageIndex = totalPages - 1;
    if (webPageIndex < 0) webPageIndex = 0;
    const pageItems = filtered.slice(
      webPageIndex * MAX_VISIBLE_WEB_LINKS,
      (webPageIndex + 1) * MAX_VISIBLE_WEB_LINKS,
    );
    const rangeStart = filtered.length === 0 ? 0 : webPageIndex * MAX_VISIBLE_WEB_LINKS + 1;
    const rangeEnd =
      filtered.length === 0 ? 0 : Math.min((webPageIndex + 1) * MAX_VISIBLE_WEB_LINKS, filtered.length);

    const pinnedCount = all.filter((r) => r.pinned).length;
    const recentCount = all.filter((r) => r.openCount > 0).length;

    const filterDefs = [
      ...(webSheetState.sheets.length > 1
        ? [
            {
              key: "sheet",
              attrName: "data-op-filter",
              extraClassName: "web-filter-dd",
              label: webSheetState.activeSheet?.cleanTitle || "Google Sheet",
              searchPlaceholder: "Search sheet...",
              triggerEmoji: webSheetState.activeSheet?.emoji || "🌐",
              options: webSheetState.sheets.map((s) => ({
                value: s.id,
                label: s.cleanTitle || s.title,
                emoji: s.emoji || "🌐",
              })),
            },
          ]
        : []),
      {
        key: "pin",
        attrName: "data-op-filter",
        extraClassName: "web-filter-dd",
        label: "Pinned",
        searchPlaceholder: "Filter pin status...",
        triggerEmoji: "📌",
        options: [
          { value: "pinned", label: `Pinned (${pinnedCount})`, emoji: "📌" },
          { value: "used", label: `Used (${recentCount})`, emoji: "🕒" },
          { value: "unpinned", label: "Unpinned", emoji: "○" },
        ],
      },
      {
        key: "platform",
        attrName: "data-op-filter",
        extraClassName: "web-filter-dd",
        label: "Platform",
        searchPlaceholder: "Search platform...",
        triggerEmoji: "🏷️",
        options: webSheetState.platforms.slice(0, 120),
      },
      {
        key: "category",
        attrName: "data-op-filter",
        extraClassName: "web-filter-dd",
        label: "Category",
        searchPlaceholder: "Search category...",
        triggerEmoji: "📂",
        options: webSheetState.categories.slice(0, 60),
      },
    ];

    const filterBarProps = {
      search: {
        id: "web-search",
        clearId: "web-search-clear",
        kbdId: "web-search-kbd",
        placeholder: "Search rows...",
        value: webFilters.query,
        onChange: (nextVal) => {
          webFilters.query = nextVal;
          webPageIndex = 0;
          renderWebTable();
        },
      },
      selectionBadge: {
        id: "web-selection-badge",
        selectedCount: selectedWebRowIds.size,
      },
      resultCount: {
        id: "web-result-count",
        textId: "web-result-count-text",
        iconName: "route",
        shown: filtered.length,
        total: all.length,
        unitLabel: "links",
      },
      filters: filterDefs,
      filterValues: {
        sheet: "all",
        pin: webFilters.pin,
        platform: webFilters.platform,
        category: webFilters.category,
      },
      onFilterChange: (key, value) => {
        if (key === "sheet" && value && value !== "all") {
          void loadWebSheetDirectory({ sheetId: value, forceRefresh: false });
          return;
        }
        if (key === "pin" || key === "platform" || key === "category") {
          webFilters[key] = value;
          webPageIndex = 0;
          renderWebTable();
        }
      },
      resetButton: {
        id: "web-filter-reset-btn",
        countId: "web-filter-reset-count",
        activeCount: activeWebFilterCount(),
        onReset: () => resetAllWebFilters(),
      },
      bulkToolbarAriaLabel: "Web sheet actions",
      bulkActions: [
        {
          id: "web-used-filter-btn",
          className:
            webFilters.pin === "used" || webFilters.pin === "recent"
              ? "cookie-bulk-btn cookie-bulk-btn--active"
              : "cookie-bulk-btn",
          iconName: "clock",
          label: `Used (${recentCount})`,
          title: "Toggle Used / recently opened Web links filter",
          onClick: () => {
            webFilters.pin = webFilters.pin === "used" || webFilters.pin === "recent" ? "all" : "used";
            webPageIndex = 0;
            renderWebTable();
          },
        },
        {
          id: "web-bulk-open-btn",
          className: "cookie-bulk-btn cookie-bulk-btn--active",
          iconName: "external",
          label: selectedWebRowIds.size > 0 ? `Open (${selectedWebRowIds.size})` : "Open New Tab",
          title: "Open selected Web links in browser tabs",
          disabled: filtered.length === 0,
          onClick: () => {
            const targets =
              selectedWebRowIds.size > 0
                ? all.filter((r) => selectedWebRowIds.has(r.id)).slice(0, 10)
                : pageItems.slice(0, 1);
            void recordWebHyperlinkUsage(targets.map((t) => t.hyperlink));
            for (const t of targets) {
              openWebHyperlink(t.hyperlink, { newTab: true, skipUsageTrack: true });
            }
          },
        },
        {
          id: "web-bulk-sync-btn",
          className: "cookie-bulk-btn cookie-bulk-btn--import",
          iconName: "sync",
          label: webSheetState.loading ? "Syncing…" : "Sync Sheet",
          title: "Reload live rows from P0020 Google Sheet CSV",
          disabled: webSheetState.loading,
          onClick: () => {
            void loadWebSheetDirectory({
              sheetId: webSheetState.activeSheet?.id || "",
              forceRefresh: true,
            }).then(() => {
              if (!webSheetState.error) {
                showToast(
                  `Synced ${webSheetState.rows.length} links from ${webSheetState.activeSheet?.cleanTitle || "Web"}.`,
                  "success",
                  2300,
                );
              }
            });
          },
        },
      ],
    };

    if (webFilterBarController) {
      webFilterBarController.update(filterBarProps);
    } else {
      webFilterBarController = mountHubExtensionFilterBar(webFilterBarRootEl, filterBarProps);
    }

    const allSelected = filtered.length > 0 && filtered.every((r) => selectedWebRowIds.has(r.id));
    const someSelected = filtered.some((r) => selectedWebRowIds.has(r.id));

    const tableRows = pageItems.map((row, idx) => {
      const absIdx = webPageIndex * MAX_VISIBLE_WEB_LINKS + idx;
      const checked = selectedWebRowIds.has(row.id);
      return {
        id: row.id,
        selected: checked,
        pinned: Boolean(row.pinned),
        selectAriaLabel: `Select ${row.platform}`,
        trClassName: `route-row${row.matchedActiveTab ? " route-row--active-tab" : ""}`,
        selectedTrClassName: "is-selected",
        trDataAttrs: {
          "data-web-id": row.id,
          "data-row-idx": absIdx,
        },
        checkboxClassName: "web-row-cb",
        checkboxDataAttrs: {
          "data-web-id": row.id,
        },
        cells: {
          category: {
            kind: "text",
            cellTitle: row.category,
            popoverTitle: "Category",
            text: `${row.categoryEmoji} ${row.categoryLabel}`,
            spanClassName: "web-category-pill",
          },
          platform: {
            kind: "operator-title",
            cellTitle: row.openCount > 0 ? `${row.platform} · Opened ${row.openCount}×` : row.platform,
            popoverTitle: row.platform,
            emoji: row.platformEmoji || "🌐",
            name: row.platform,
            activeTabPill: row.matchedActiveTab
              ? {
                  label: "Tab",
                  title: `Matches current tab (${activeTabInfo?.host || "active page"})`,
                }
              : null,
            pin: {
              pinned: Boolean(row.pinned),
              itemNoun: "link",
              title: row.pinned ? "Unpin link from top" : "Pin link to top",
              onToggle: () => void toggleWebRowPin(row.hyperlink),
            },
          },
          actions: {
            kind: "actions",
            wrapClassName: "operator-row-actions",
            buttons: [
              {
                key: "open",
                className: "operator-action-btn operator-action-btn--primary",
                iconName: "external",
                label: "Open",
                dataAttrs: {
                  "data-web-action": "open",
                  "data-web-url": row.hyperlink,
                },
                onClick: () => openWebHyperlink(row.hyperlink, { newTab: false }),
              },
              {
                key: "copy",
                className: "operator-action-btn",
                iconName: "copy",
                label: "Copy",
                dataAttrs: {
                  "data-web-action": "copy",
                  "data-web-url": row.hyperlink,
                },
                onClick: () => {
                  void navigator.clipboard.writeText(row.hyperlink).catch(() => {});
                  showToast(`Copied ${row.hyperlink}`, "success", 1900);
                },
              },
            ],
          },
          hyperlink: {
            kind: "text",
            cellTitle: row.hyperlink,
            popoverTitle: `${row.platform} · Hyperlink`,
            text: row.hyperlink,
            spanClassName: "hub-users-directory-body-text web-hyperlink-text",
          },
          feature: {
            kind: "text",
            cellTitle: row.feature || "",
            popoverTitle: `${row.platform} · Feature`,
            text: row.feature || "",
            spanClassName: "hub-users-directory-body-text web-feature-text",
          },
        },
      };
    });

    const emptyLines = webSheetState.loading
      ? ["Syncing Web Sheet from your P0020 Data Box…", "Fetching Google Sheet CSV rows."]
      : webSheetState.error
        ? ["Could not load P0020 Web Sheet.", webSheetState.error]
        : all.length === 0
          ? ["No Web Google Sheet found in your P0020 Data Box.", "Add the Web sheet in P0020 -> Sheet, then click Sync Sheet."]
          : ["No matching Web links.", "Clear search or Platform/Category filters to view all links."];

    const tableProps = {
      tableId: "web-table",
      tableClassName:
        "routes-table hub-users-table hub-users-table--cookie-routes hub-users-table--web-links hub-users-table--directory",
      tbodyId: "web-body",
      selectAllId: "web-select-all",
      selectAllAriaLabel: "Select all Web links",
      selectCellLabelClassName: "hub-users-select-cell",
      allSelected,
      indeterminate: !allSelected && someSelected,
      columns: WEB_TABLE_COLUMNS,
      columnHints: WEB_COLUMN_HINTS,
      renderHintIcon: (name, cls) => icon(name, cls),
      rows: tableRows,
      maxFiveActive: true,
      selectOnRowClick: true,
      emptyId: "web-empty",
      showEmpty: tableRows.length === 0,
      emptyLines,
      onToggleSelectAll: (checked) => {
        const { filtered: curFiltered } = getFilteredWebRows();
        if (checked) {
          for (const r of curFiltered) selectedWebRowIds.add(r.id);
        } else {
          for (const r of curFiltered) selectedWebRowIds.delete(r.id);
        }
        renderWebTable();
      },
      onToggleRow: (rowId, pageRowIdx, shouldSelect, shiftKey) => {
        const absIdx = webPageIndex * MAX_VISIBLE_WEB_LINKS + pageRowIdx;
        if (shiftKey && webLastClickedIndex >= 0 && Number.isFinite(absIdx)) {
          const { filtered: curFiltered } = getFilteredWebRows();
          const [lo, hi] = [Math.min(webLastClickedIndex, absIdx), Math.max(webLastClickedIndex, absIdx)];
          for (let i = lo; i <= hi; i += 1) {
            if (curFiltered[i]) {
              if (shouldSelect) selectedWebRowIds.add(curFiltered[i].id);
              else selectedWebRowIds.delete(curFiltered[i].id);
            }
          }
        } else if (shouldSelect) {
          selectedWebRowIds.add(rowId);
        } else {
          selectedWebRowIds.delete(rowId);
        }
        webLastClickedIndex = absIdx;
        renderWebTable();
      },
    };

    if (webTableController) {
      webTableController.update(tableProps);
    } else {
      webTableController = mountHubExtensionDirectoryTable(webTableWrapEl, tableProps);
    }

    const pagerProps = {
      pageIndex: webPageIndex,
      totalPages,
      rangeStart,
      rangeEnd,
      totalCount: filtered.length,
      pageSize: MAX_VISIBLE_WEB_LINKS,
      ariaLabel: "Web sheet pages",
      prevButtonId: "web-page-prev",
      nextButtonId: "web-page-next",
      labelElementId: "web-page-label",
      onPrev: () => {
        if (webPageIndex > 0) {
          webPageIndex -= 1;
          renderWebTable();
        }
      },
      onNext: () => {
        if (webPageIndex + 1 < totalPages) {
          webPageIndex += 1;
          renderWebTable();
        }
      },
      onGoPage: (nextIdx) => {
        const clamped = Math.max(0, Math.min(totalPages - 1, Number(nextIdx || 0)));
        if (clamped !== webPageIndex) {
          webPageIndex = clamped;
          renderWebTable();
        }
      },
    };

    if (webPagerController) {
      webPagerController.update(pagerProps);
    } else {
      webPagerController = mountHubExtensionTablePager(webTablePagerEl, pagerProps);
    }

    if (getActiveScreen() === "web") {
      const profCode = getDetectedProfileCode();
      const usedCount = all.filter((r) => r.openCount > 0).length;
      setCenterStats([
        ...(profCode ? [{ title: "Stealth Profile", emoji: "🛡️", value: `#${profCode}` }] : []),
        {
          title: webSheetState.activeSheet?.cleanTitle || "Web Sheet",
          emoji: "🌐",
          value: `${filtered.length} Shown`,
        },
        {
          title: "Used Web Links",
          emoji: "🕒",
          value: `${usedCount} Used`,
        },
      ]);
    }
  }

  return {
    getState: () => webSheetState,
    isLoaded: () => webSheetState.loaded,
    isLoading: () => webSheetState.loading,
    loadWebSheetDirectory,
    renderWebTable,
    resetAllWebFilters,
    clearQuery: () => {
      webFilters.query = "";
      webPageIndex = 0;
      renderWebTable();
    },
    selectAllFiltered: () => {
      const { filtered } = getFilteredWebRows();
      for (const row of filtered) selectedWebRowIds.add(row.id);
      renderWebTable();
    },
  };
}
