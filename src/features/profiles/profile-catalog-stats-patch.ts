import type { ProfileCatalogStats, ProfileStatus } from "../../types";

type StatusBucket = "closed" | "opening" | "running" | "failed";

export type CatalogStatsEventMeta = {
  headless?: boolean;
  profileId?: string;
  profileName?: string;
};

function statusBucket(status: ProfileStatus): StatusBucket | null {
  if (status === "closed" || status === "opening" || status === "running" || status === "failed") {
    return status;
  }
  return null;
}

function removeProfileFromHeadlessTracking(
  stats: ProfileCatalogStats,
  meta?: CatalogStatsEventMeta,
): { stats: ProfileCatalogStats; wasTrackedHeadless: boolean } {
  const pid = meta?.profileId ? String(meta.profileId) : "";
  const pname = meta?.profileName ? String(meta.profileName) : "";
  const wasInIds = Boolean(pid && stats.runningHeadlessIds?.includes(pid));
  const wasInCodes = Boolean(pname && stats.runningHeadlessCodes?.includes(pname));
  const wasInReasons = Boolean(
    (pid && stats.headlessReasons?.[pid]) || (pname && stats.headlessReasons?.[pname]),
  );
  const wasTrackedHeadless = wasInIds || wasInCodes || wasInReasons;
  if (!wasTrackedHeadless) return { stats, wasTrackedHeadless: false };
  const next: ProfileCatalogStats = { ...stats };
  if (stats.runningHeadlessIds) {
    next.runningHeadlessIds = stats.runningHeadlessIds.filter((id) => id !== pid);
  }
  if (stats.runningHeadlessCodes) {
    next.runningHeadlessCodes = stats.runningHeadlessCodes.filter((c) => c !== pname);
  }
  if (stats.headlessReasons) {
    const nextReasons = { ...stats.headlessReasons };
    if (pid) delete nextReasons[pid];
    if (pname) delete nextReasons[pname];
    next.headlessReasons = nextReasons;
  }
  return { stats: next, wasTrackedHeadless: true };
}

function addProfileToHeadlessTracking(
  stats: ProfileCatalogStats,
  meta?: CatalogStatsEventMeta,
): { stats: ProfileCatalogStats; addedNew: boolean } {
  const pid = meta?.profileId ? String(meta.profileId) : "";
  const pname = meta?.profileName ? String(meta.profileName) : "";
  const alreadyTracked = Boolean(
    (pid && stats.runningHeadlessIds?.includes(pid)) ||
      (pname && stats.runningHeadlessCodes?.includes(pname)),
  );
  const next: ProfileCatalogStats = { ...stats };
  if (pid && stats.runningHeadlessIds && !stats.runningHeadlessIds.includes(pid)) {
    next.runningHeadlessIds = [...stats.runningHeadlessIds, pid];
  }
  if (pname && stats.runningHeadlessCodes && !stats.runningHeadlessCodes.includes(pname)) {
    next.runningHeadlessCodes = [...stats.runningHeadlessCodes, pname];
  }
  return { stats: next, addedNew: !alreadyTracked };
}

/** Live-adjust catalog counters when a profile session event fires (no full DB scan). */
export function patchCatalogStatsForStatusChange(
  stats: ProfileCatalogStats,
  from: ProfileStatus,
  to: ProfileStatus,
  meta?: CatalogStatsEventMeta,
): ProfileCatalogStats {
  if (from === to) return stats;
  const fromBucket = statusBucket(from);
  const toBucket = statusBucket(to);
  if (!fromBucket || !toBucket) return stats;

  let next = { ...stats };
  if (next[fromBucket] > 0) next[fromBucket] -= 1;
  next[toBucket] += 1;

  if (meta) {
    if ((fromBucket === "running" || fromBucket === "opening") && (toBucket === "closed" || toBucket === "failed")) {
      const removed = removeProfileFromHeadlessTracking(next, meta);
      next = removed.stats;
      if (meta.headless === true || removed.wasTrackedHeadless) {
        if (fromBucket === "running" && typeof next.headlessRunning === "number" && next.headlessRunning > 0) {
          next.headlessRunning -= 1;
        }
      } else if (meta.headless === false && typeof next.headedRunning === "number" && next.headedRunning > 0) {
        next.headedRunning -= 1;
      }
    } else if (toBucket === "opening" && (fromBucket === "closed" || fromBucket === "failed")) {
      if (meta.headless === false && typeof next.headedRunning === "number") {
        next.headedRunning += 1;
      }
    } else if (toBucket === "running") {
      if (meta.headless === true) {
        const added = addProfileToHeadlessTracking(next, meta);
        next = added.stats;
        if (typeof next.headlessRunning === "number" && added.addedNew) {
          next.headlessRunning += 1;
        }
      } else if (meta.headless === false && fromBucket !== "opening" && typeof next.headedRunning === "number") {
        next.headedRunning += 1;
      }
    }
  }
  return next;
}

/** Map session events when the profile row is not in the paginated client cache. */
export function patchCatalogStatsForSessionEvent(
  stats: ProfileCatalogStats,
  event: string,
  meta?: CatalogStatsEventMeta,
): ProfileCatalogStats {
  let next = { ...stats };
  const dec = (key: StatusBucket) => {
    if (next[key] > 0) next[key] -= 1;
  };
  const inc = (key: StatusBucket) => {
    next[key] += 1;
  };

  switch (event) {
    case "opening":
      dec("closed");
      inc("opening");
      if (meta?.headless === false && typeof next.headedRunning === "number") {
        next.headedRunning += 1;
      }
      break;
    case "running":
    case "focused": {
      const hadOpening = next.opening > 0;
      if (hadOpening) dec("opening");
      else dec("closed");
      inc("running");
      if (meta?.headless === true) {
        const added = addProfileToHeadlessTracking(next, meta);
        next = added.stats;
        if (typeof next.headlessRunning === "number" && added.addedNew) {
          next.headlessRunning += 1;
        }
      } else if (meta?.headless === false && !hadOpening && typeof next.headedRunning === "number") {
        next.headedRunning += 1;
      }
      break;
    }
    case "closed":
    case "profile_close":
    case "window-closed":
    case "context-closed":
    case "disconnected":
    case "watchdog":
    case "opening-stale":
    case "reconcile":
    case "storage-released":
    case "startup-reconciled": {
      const activeBucket = next.running > 0 ? "running" : next.opening > 0 ? "opening" : "failed";
      if (next.running > 0) dec("running");
      else if (next.opening > 0) dec("opening");
      else dec("failed");
      inc("closed");
      if (meta) {
        const removed = removeProfileFromHeadlessTracking(next, meta);
        next = removed.stats;
        if (meta.headless === true || removed.wasTrackedHeadless) {
          if (activeBucket === "running" && typeof next.headlessRunning === "number" && next.headlessRunning > 0) {
            next.headlessRunning -= 1;
          }
        } else if (
          meta.headless === false &&
          (activeBucket === "running" || activeBucket === "opening") &&
          typeof next.headedRunning === "number" &&
          next.headedRunning > 0
        ) {
          next.headedRunning -= 1;
        }
      }
      break;
    }
    case "failed": {
      const hadOpening = next.opening > 0;
      if (hadOpening) dec("opening");
      else dec("closed");
      inc("failed");
      if (meta) {
        const removed = removeProfileFromHeadlessTracking(next, meta);
        next = removed.stats;
        if ((meta.headless === true || removed.wasTrackedHeadless) && removed.wasTrackedHeadless) {
          if (typeof next.headlessRunning === "number" && next.headlessRunning > 0) {
            next.headlessRunning -= 1;
          }
        } else if (meta.headless === false && hadOpening && typeof next.headedRunning === "number" && next.headedRunning > 0) {
          next.headedRunning -= 1;
        }
      }
      break;
    }
    default:
      return stats;
  }
  return next;
}

/** Reconcile status buckets with catalog total (unknown status → ready; clamp patch drift). */
export function reconcileCatalogStats(stats: ProfileCatalogStats): ProfileCatalogStats {
  const { total, opening, running, failed } = stats;
  const active = opening + running + failed;
  let closed = stats.closed;
  const sum = closed + active;
  if (sum > total) {
    closed = Math.max(0, total - active);
  } else if (sum < total) {
    closed += total - sum;
  }
  return { ...stats, closed };
}

/**
 * Header/KPI “Running” counts only headed user profiles (including launch in progress),
 * excluding Agent Headless sessions which are already counted in the “Headless” KPI tile.
 * “Waiting” (`ready` slot) counts the exact number of Headless Profiles queued/waiting
 * for AI Agent execution (`stats.deferred ?? 0`).
 */
export function catalogStatsToKpiNumbers(stats: ProfileCatalogStats, runningHeadlessCount = 0) {
  const reconciled = reconcileCatalogStats(stats);
  const activeTotal = reconciled.running + reconciled.opening;
  const effectiveHeadless =
    reconciled.headlessRunning !== undefined
      ? Math.max(0, reconciled.headlessRunning)
      : Math.max(0, runningHeadlessCount);
  const headedRunning =
    reconciled.headedRunning !== undefined
      ? Math.max(0, reconciled.headedRunning)
      : Math.max(0, activeTotal - effectiveHeadless);
  const ready = Math.max(0, reconciled.deferred ?? 0);
  return {
    total: reconciled.total,
    createToday: reconciled.createdToday ?? 0,
    createWeek: reconciled.createdWeek ?? 0,
    updateToday: reconciled.updatedToday ?? 0,
    ready,
    running: headedRunning,
    headless: effectiveHeadless,
    failed: reconciled.failed,
  };
}
