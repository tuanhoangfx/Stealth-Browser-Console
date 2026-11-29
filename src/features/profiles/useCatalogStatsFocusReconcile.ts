import { useEffect, useRef } from "react";

/** Heal KPI/catalog drift after alt-tab — cheap SQL aggregate, throttled. */
export const CATALOG_STATS_FOCUS_RECONCILE_MS = 30_000;

export function shouldReconcileCatalogStatsOnFocus(
  lastAtMs: number,
  nowMs: number,
  intervalMs = CATALOG_STATS_FOCUS_RECONCILE_MS,
): boolean {
  if (!Number.isFinite(lastAtMs) || lastAtMs <= 0) return true;
  return nowMs - lastAtMs >= intervalMs;
}

/** Refresh catalog stats when returning to a hidden tab (visibilitychange-only, deferred past restore paint). */
export function useCatalogStatsFocusReconcile(refreshCatalogStats: () => Promise<void>) {
  const lastAtRef = useRef(0);

  useEffect(() => {
    let deferTimer: ReturnType<typeof setTimeout> | undefined;
    const maybeReconcile = () => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (!shouldReconcileCatalogStatsOnFocus(lastAtRef.current, now)) return;
      lastAtRef.current = now;
      if (deferTimer) clearTimeout(deferTimer);
      deferTimer = setTimeout(() => {
        deferTimer = undefined;
        if (document.visibilityState === "visible") {
          void refreshCatalogStats();
        }
      }, 180);
    };

    document.addEventListener("visibilitychange", maybeReconcile);
    return () => {
      if (deferTimer) clearTimeout(deferTimer);
      document.removeEventListener("visibilitychange", maybeReconcile);
    };
  }, [refreshCatalogStats]);
}
