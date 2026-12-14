import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { patchHubListPrefs, patchHubTablePageSizeValue, useDirectorySearchQuery, useHubDirectorySelection, DIRECTORY_SEARCH_FETCH_DEBOUNCE_MS } from "@tool-workspace/hub-ui";
import { useProfilesRuntime } from "../providers/ProfilesRuntimeProvider";
import { useStealthShell } from "../context/stealth-shell-context";
import type { ProfileProxyFilterMode, ProfileRow } from "../types";
import { ProfileDirectoryPanel } from "../features/profiles/ProfileDirectoryPanel";
import { ProfilesWorkflowRail } from "../features/profiles/ProfilesWorkflowRail";
import { ProfileDetailModal } from "../features/profiles/ProfileDetailModal";
import type { ProfileDetailModalProps } from "../features/profiles/profile-detail-modal-props";
import { ManageGroupsModal } from "../features/profiles/ManageGroupsModal";
import { useProfileDirectoryResults } from "../features/profiles/useProfileDirectoryResults";
import {
  normalizeProfileDirectoryPageSize,
  useProfileDirectoryPageSize,
} from "../features/profiles/useProfileDirectoryPageSize";
import { useProfilesDirectoryChrome } from "../features/profiles/useProfilesDirectoryChrome";
import {
  readProfileDirectoryFilterUrl,
  writeProfileDirectoryFilterUrl,
} from "../features/profiles/profile-directory-url";
import type { StealthProfileSortKey, StealthProfileSortDirection } from "../features/profiles/StealthProfileDirectoryTable";
import { useProfileExtensionToggle } from "../features/profiles/useProfileExtensionToggle";
import type { ExtensionSelectionState } from "../features/profiles/StealthProfilesDirectoryBulkActions";
import { migrateProfilesDisplayPrefsFromUrl } from "../lib/profile-display-prefs-migrate";
import { prefetchWorkflowChunks } from "../lib/prefetch-workflow-chunks";
import { resolveProfileExtensionEffective } from "../lib/profile-extension-effective";
import { useAppToast } from "../components/toast";

export const ProfilesView = memo(function ProfilesView({
  headerActions,
  engineStatus
}: {
  headerActions?: ReactNode;
  engineStatus?: "checking" | "ready" | "offline";
}) {
  const { syncBusy } = useStealthShell();
  const { pushToast } = useAppToast();
  useEffect(() => {
    prefetchWorkflowChunks();
  }, []);
  const { profiles, groups, catalogStats, openOne, closeOne, boostWaitingOne, updateProfile, closeAllRunning, closeHeadlessByCodes, runningHeadlessIds, deleteSelected, exportProfiles, importProfiles, setAutomationProfileSelection, refreshProfiles } =
    useProfilesRuntime();
  const directorySearch = useDirectorySearchQuery({ debounceMs: DIRECTORY_SEARCH_FETCH_DEBOUNCE_MS });
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(
    () => readProfileDirectoryFilterUrl().groupIds,
  );
  const [selectedStatuses, setSelectedStatuses] = useState<ProfileRow["status"][]>(
    () => readProfileDirectoryFilterUrl().statuses,
  );
  const [selectedProxyModes, setSelectedProxyModes] = useState<ProfileProxyFilterMode[]>(
    () => readProfileDirectoryFilterUrl().proxyModes,
  );
  const pageSize = useProfileDirectoryPageSize();
  const [pageIndex, setPageIndex] = useState(0);
  const [sortKey, setSortKey] = useState<StealthProfileSortKey>("profile");
  const [sortDir, setSortDir] = useState<StealthProfileSortDirection>("asc");
  const [detailModal, setDetailModal] = useState<ProfileDetailModalProps | null>(null);
  const [showGroups, setShowGroups] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    migrateProfilesDisplayPrefsFromUrl();
  }, []);

  useEffect(() => {
    writeProfileDirectoryFilterUrl(selectedGroupIds, selectedStatuses, selectedProxyModes);
  }, [selectedGroupIds, selectedStatuses, selectedProxyModes]);

  const filterKey = `${directorySearch.query}|${selectedGroupIds.join(",")}|${selectedStatuses.join(",")}|${selectedProxyModes.join(",")}|${sortKey}|${sortDir}`;
  const prevFilterKey = useRef(filterKey);
  useEffect(() => {
    if (prevFilterKey.current !== filterKey) {
      prevFilterKey.current = filterKey;
      setPageIndex(0);
    }
  }, [filterKey]);

  const [directoryRefreshKey, setDirectoryRefreshKey] = useState(0);
  const needsSessionPageRequeryRef = useRef(false);
  needsSessionPageRequeryRef.current =
    selectedStatuses.length > 0 ||
    selectedProxyModes.includes("auto_vpn") ||
    sortKey === "updated";

  useEffect(() => {
    const api = window.stealthApi;
    if (!api?.onProfileSession) return undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let dirtyWhileHidden = false;
    const flushRefresh = () => {
      dirtyWhileHidden = false;
      setDirectoryRefreshKey((key) => key + 1);
    };
    const off = api.onProfileSession(() => {
      if (!needsSessionPageRequeryRef.current) return;
      if (typeof document !== "undefined" && document.hidden) {
        dirtyWhileHidden = true;
        return;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        flushRefresh();
      }, 600);
    });
    const onVisibilityChange = () => {
      if (!document.hidden && dirtyWhileHidden && needsSessionPageRequeryRef.current) {
        flushRefresh();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      off?.();
    };
  }, []);

  const handleOpenOne = useCallback(
    async (profile: ProfileRow) => {
      await openOne(profile);
    },
    [openOne],
  );

  const handleCloseOne = useCallback(
    async (profile: ProfileRow) => {
      await closeOne(profile);
    },
    [closeOne],
  );

  const handleResetProxyOne = useCallback(
    (profile: ProfileRow) => {
      const cleanNote = String(profile.note || "")
        .replace(/\[(?:pin-proxy|static-ip)\]\s*/gi, "")
        .replace(/\[vpn:[A-Za-z]{2}\]\s*/gi, "")
        .replace(/\bMuse US Proxy\b\s*\|?\s*/gi, "")
        .replace(/^\s*Local IP\s*$/gi, "")
        .trim();
      void updateProfile({
        id: profile.id,
        proxy: "",
        staticIp: false,
        timezone: "",
        locale: "",
        note: cleanNote,
      })
        .then(() => {
          setDirectoryRefreshKey((key) => key + 1);
          pushToast(`Profile ${profile.name} reset to 📍 Local IP.`, "success", 3000);
        })
        .catch((err) => {
          pushToast(err instanceof Error ? err.message : "Failed to reset proxy.", "error", 4500);
        });
    },
    [pushToast, updateProfile],
  );

  const { filteredProfiles, filteredTotal, directoryBusy } = useProfileDirectoryResults(
    {
      search: directorySearch.query,
      groupIds: selectedGroupIds,
      statuses: selectedStatuses,
      proxyModes: selectedProxyModes,
    },
    pageIndex,
    pageSize,
    sortKey,
    sortDir,
    directoryRefreshKey,
  );

  const {
    selectedIds,
    setSelectedIds,
    selectedRows: selectedProfiles,
    toggleSelect,
    toggleSelectAll,
    allVisibleSelected,
  } = useHubDirectorySelection(filteredProfiles, useCallback((profile: ProfileRow) => profile.id, []));

  useEffect(() => {
    setAutomationProfileSelection(selectedProfiles);
  }, [selectedProfiles, setAutomationProfileSelection]);

  const { kpis, centerStats } = useProfilesDirectoryChrome(catalogStats, profiles, {
    groupIds: selectedGroupIds,
    statuses: selectedStatuses,
    setGroupIds: setSelectedGroupIds,
    setStatuses: setSelectedStatuses,
    setSearch: directorySearch.setQueryInput,
    closeHeadlessByCodes: (codes, daemonLabel) => void closeHeadlessByCodes(codes, daemonLabel),
    boostWaitingCode: (codeOrId) => void boostWaitingOne({ id: codeOrId, name: codeOrId } as ProfileRow),
    runningHeadlessCount: runningHeadlessIds.size,
  });

  const handleSort = useCallback((key: StealthProfileSortKey) => {
    setSortKey((prevKey) => {
      if (prevKey === key) {
        setSortDir((prevDir) => (prevDir === "asc" ? "desc" : "asc"));
        return prevKey;
      }
      setSortDir("asc");
      return key;
    });
  }, []);

  const handleTablePageSizeChange = useCallback((size: number) => {
    const next = normalizeProfileDirectoryPageSize(size);
    patchHubListPrefs({ tpage: patchHubTablePageSizeValue(next) });
    setPageIndex(0);
  }, []);

  const handleDeleteSelected = useCallback(() => {
    void deleteSelected([...selectedIds])
      .then(() => {
        setSelectedIds(new Set());
        setDirectoryRefreshKey((key) => key + 1);
        void refreshProfiles();
      })
      .catch(() => undefined);
  }, [deleteSelected, refreshProfiles, selectedIds, setSelectedIds]);

  const bumpDirectoryRefresh = useCallback(() => {
    setDirectoryRefreshKey((key) => key + 1);
    void refreshProfiles();
  }, [refreshProfiles]);

  const { globalToggles, setExtensionOnProfiles, extensionBusy } = useProfileExtensionToggle(bumpDirectoryRefresh);

  const extensionSelectionState = useMemo<Record<"e0001" | "e0002" | "surfshark", ExtensionSelectionState>>(() => {
    const resolveState = (key: "e0001" | "e0002" | "surfshark"): ExtensionSelectionState => {
      if (!selectedProfiles.length) return "mixed";
      const enabledCount = selectedProfiles.reduce(
        (count, profile) =>
          count + (resolveProfileExtensionEffective(globalToggles, profile.extensionOverrides, key) ? 1 : 0),
        0,
      );
      if (enabledCount === 0) return "all-off";
      if (enabledCount === selectedProfiles.length) return "all-on";
      return "mixed";
    };
    return {
      e0001: resolveState("e0001"),
      e0002: resolveState("e0002"),
      surfshark: resolveState("surfshark"),
    };
  }, [globalToggles, selectedProfiles]);

  const handleExtensionSet = useCallback(
    (key: "e0001" | "e0002" | "surfshark", enabled: boolean) => {
      const label = key === "e0001" ? "Cookie Bridge" : key === "e0002" ? "Browser Operator" : "Surfshark";
      void setExtensionOnProfiles(selectedProfiles, key, enabled)
        .then((updatedCount) => {
          if (!updatedCount) return;
          const noun = updatedCount === 1 ? "profile" : "profiles";
          pushToast(
            `${label} ${enabled ? "enabled" : "disabled"} on ${updatedCount} ${noun}. Close Chrome and Run again.`,
            "success",
          );
        })
        .catch((error) => {
          const message = error instanceof Error ? error.message : String(error);
          pushToast(`Unable to update ${label}: ${message}`, "error", 6500);
        });
    },
    [pushToast, selectedProfiles, setExtensionOnProfiles],
  );

  return (
    <>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          void file
            .text()
            .then((text) => importProfiles(JSON.parse(text)))
            .catch(() => undefined);
        }}
      />
      <ProfileDirectoryPanel
        profiles={profiles}
        catalogStats={catalogStats}
        groups={groups}
        filteredProfiles={filteredProfiles}
        filteredTotal={filteredTotal}
        search={directorySearch.queryInput}
        setSearch={directorySearch.setQueryInput}
        filterSearch={directorySearch.query}
        queryPending={directorySearch.queryPending}
        selectedGroupIds={selectedGroupIds}
        setSelectedGroupIds={setSelectedGroupIds}
        selectedStatuses={selectedStatuses}
        setSelectedStatuses={setSelectedStatuses}
        selectedProxyModes={selectedProxyModes}
        setSelectedProxyModes={setSelectedProxyModes}
        pageSize={pageSize}
        pageIndex={pageIndex}
        onPageChange={setPageIndex}
        sortKey={sortKey}
        sortDir={sortDir}
        onSort={handleSort}
        onTablePageSizeChange={handleTablePageSizeChange}
        syncBusy={syncBusy || directoryBusy || directorySearch.queryPending}
        selectedProfiles={selectedProfiles}
        extensionState={extensionSelectionState}
        selectedIds={selectedIds}
        onToggleSelect={toggleSelect}
        onToggleSelectAll={toggleSelectAll}
        allVisibleSelected={allVisibleSelected}
        openOne={handleOpenOne}
        closeOne={handleCloseOne}
        boostWaitingOne={(profile) => void boostWaitingOne(profile)}
        resetProxyOne={handleResetProxyOne}
        closeAllRunning={() => void closeAllRunning()}
        closeHeadlessByCodes={(codes, daemonLabel) => void closeHeadlessByCodes(codes, daemonLabel)}
        runningHeadlessIds={runningHeadlessIds}
        onOpenDetail={(profile) => setDetailModal({ mode: "edit", profile, onClose: () => setDetailModal(null) })}
        globalExtensionToggles={globalToggles}
        extensionBusy={extensionBusy}
        onExtensionSet={handleExtensionSet}
        onProfilesChanged={bumpDirectoryRefresh}
        deleteSelected={handleDeleteSelected}
        setShowCreate={(open) => {
          setDetailModal(open ? { mode: "create", onClose: () => setDetailModal(null) } : null);
        }}
        onEditSingle={() => {
          if (selectedProfiles.length === 1) {
            setDetailModal({
              mode: "edit",
              profile: selectedProfiles[0]!,
              onClose: () => setDetailModal(null),
            });
          }
        }}
        onEditBulk={() => {
          if (selectedProfiles.length > 1) {
            setDetailModal({
              mode: "bulk",
              profiles: [...selectedProfiles],
              onClose: () => setDetailModal(null),
            });
          }
        }}
        onGroups={() => setShowGroups(true)}
        onExport={() => void exportProfiles(selectedProfiles)}
        onImport={() => importInputRef.current?.click()}
        apiStatus={engineStatus}
        headerActions={headerActions}
        kpis={kpis}
        centerStats={centerStats}
        rail={<ProfilesWorkflowRail />}
      />
      {detailModal ? (
        <ProfileDetailModal
          {...detailModal}
          onProfilesChanged={() => setDirectoryRefreshKey((key) => key + 1)}
        />
      ) : null}
      {showGroups ? <ManageGroupsModal onClose={() => setShowGroups(false)} /> : null}
    </>
  );
});
