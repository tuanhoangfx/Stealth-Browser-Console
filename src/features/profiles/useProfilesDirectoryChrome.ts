import { useCallback, useMemo } from "react";
import type { KpiTileData } from "@tool-workspace/hub-ui";
import { useHostHeaderStats } from "../../hooks/useHostHeaderStats";
import { defaultsForPrefItems, isHubPrefVisible } from "../../lib/display-pref-helpers";
import { PROFILES_DISPLAY_PREFS } from "../../lib/display-prefs-registry";
import { useStealthHubListPrefs } from "../../lib/useStealthHubListPrefs";
import type { ProfileCatalogStats, ProfileRow } from "../../types";
import {
  catalogStatsToKpiNumbers,
} from "./profile-catalog-stats-patch";
import {
  buildProfileKpiItems,
  buildProfileKpiNumbers,
  type ProfileKpiNumbers,
} from "./profile-kpi-items";
import { withProfileKpiFilterClicks } from "./profile-kpi-filter";

function resolveCatalogKpiNumbers(
  catalogStats: ProfileCatalogStats | null,
  profiles: ProfileRow[],
  runningHeadlessCount = 0,
): ProfileKpiNumbers {
  if (catalogStats) return catalogStatsToKpiNumbers(catalogStats, runningHeadlessCount);
  return buildProfileKpiNumbers(profiles, runningHeadlessCount);
}

/** KPI strip + header stats wired to URL display prefs (P0004 Users parity). */
export function useProfilesDirectoryChrome(
  catalogStats: ProfileCatalogStats | null,
  profiles: ProfileRow[],
  filter: {
    groupIds: string[];
    statuses: ProfileRow["status"][];
    setGroupIds: (values: string[]) => void;
    setStatuses: (values: ProfileRow["status"][]) => void;
    setSearch?: (value: string) => void;
    closeHeadlessByCodes?: (codes: string[], daemonLabel?: string) => void;
    boostWaitingCode?: (codeOrId: string) => void;
    runningHeadlessCount?: number;
  },
) {
  const {
    groupIds,
    statuses,
    setGroupIds,
    setStatuses,
    setSearch,
    closeHeadlessByCodes,
    boostWaitingCode,
    runningHeadlessCount = 0,
  } = filter;
  const hubPrefs = useStealthHubListPrefs();
  const centerStats = useHostHeaderStats(hubPrefs.headerStats);
  const applyKpiFilter = useCallback(
    (next: { groupIds: string[]; statuses: ProfileRow["status"][] }) => {
      setGroupIds(next.groupIds);
      setStatuses(next.statuses);
    },
    [setGroupIds, setStatuses],
  );

  const catalogKpis = useMemo(
    () => resolveCatalogKpiNumbers(catalogStats, profiles, runningHeadlessCount),
    [catalogStats, profiles, runningHeadlessCount],
  );

  const kpiNumbers = catalogKpis;

  const kpiDefaults = useMemo(
    () => defaultsForPrefItems(PROFILES_DISPLAY_PREFS.kpis, PROFILES_DISPLAY_PREFS.defaultKpiKeys),
    [],
  );

  const kpis = useMemo<KpiTileData[]>(
    () =>
      withProfileKpiFilterClicks(
        buildProfileKpiItems(kpiNumbers, catalogStats)
          .filter((item) => !item.prefKey || isHubPrefVisible(hubPrefs.kpi, kpiDefaults, item.prefKey))
          .map((item) => {
            if (!setSearch || (item.prefKey !== "running" && item.prefKey !== "headless" && item.prefKey !== "ready")) {
              return item;
            }
            const nextStatus: ProfileRow["status"] =
              item.prefKey === "running" ? "running" : item.prefKey === "headless" ? "headless" : "waiting";
            return {
              ...item,
              onHintLineAction: (codesQuery: string) => {
                const trimmed = codesQuery.trim();
                if (!trimmed) return;
                setSearch(trimmed);
                setStatuses([nextStatus]);
              },
              ...(item.prefKey === "headless" && closeHeadlessByCodes
                ? {
                    onHintSecondaryLineAction: (payload: string) => {
                      let daemonLabel: string | undefined;
                      let codes: string[] = [];
                      try {
                        const parsed = JSON.parse(payload) as { daemon?: string; codes?: string[] };
                        if (Array.isArray(parsed?.codes)) {
                          codes = parsed.codes.map(String);
                        }
                        if (typeof parsed?.daemon === "string" && parsed.daemon.trim()) {
                          daemonLabel = parsed.daemon.trim();
                        }
                      } catch {
                        codes = payload.trim().split(/[\s,;]+/).filter(Boolean);
                      }
                      if (codes.length > 0) {
                        closeHeadlessByCodes(codes, daemonLabel);
                      }
                    },
                  }
                : item.prefKey === "ready" && boostWaitingCode
                  ? {
                      onHintSecondaryLineAction: (codeOrId: string) => {
                        const trimmed = codeOrId.trim();
                        if (trimmed) boostWaitingCode(trimmed);
                      },
                    }
                  : {}),
            };
          }),
        groupIds,
        statuses,
        applyKpiFilter,
      ),
    [
      applyKpiFilter,
      boostWaitingCode,
      catalogStats,
      closeHeadlessByCodes,
      groupIds,
      statuses,
      kpiNumbers,
      hubPrefs.kpi,
      kpiDefaults,
      setSearch,
      setStatuses,
    ],
  );

  return { kpis, centerStats };
}
