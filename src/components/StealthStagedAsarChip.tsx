import { memo, useCallback } from "react";
import {
  HubStagedAsarChip,
  resolveHubStagedAsarBadgeView,
  type HubStagedAsarBadgeView,
  type HubStagedAsarRestartResult,
  type HubStagedAsarStatus,
} from "@tool-workspace/hub-ui";
import { useAppToast } from "./toast";

export type StagedAsarPromotionStatus = HubStagedAsarStatus;
export type StagedAsarBadgeView = HubStagedAsarBadgeView;

export function resolveStagedAsarBadgeView(
  status: StagedAsarPromotionStatus | null | undefined,
): StagedAsarBadgeView | null {
  return resolveHubStagedAsarBadgeView(status, { busyUnitLabel: "open profile(s)" });
}

export async function fetchStagedAsarStatus(): Promise<StagedAsarPromotionStatus | null> {
  if (typeof window === "undefined" || typeof fetch !== "function") return null;
  try {
    const res = await fetch("http://127.0.0.1:6003/api/system/staged-asar", {
      signal: AbortSignal.timeout(1800),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as StagedAsarPromotionStatus;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function requestStagedAsarRestart(): Promise<HubStagedAsarRestartResult> {
  const res = await fetch("http://127.0.0.1:6003/api/system/restart-staged", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
    signal: AbortSignal.timeout(5000),
  });
  return (await res.json().catch(() => ({ ok: res.ok }))) as HubStagedAsarRestartResult;
}

/**
 * Compact cross-tab header badge surfaced when `app.asar.staged` differs from base `app.asar`.
 * Delegates rendering & lifecycle to `@tool-workspace/hub-ui` `HubStagedAsarChip`.
 */
export const StealthStagedAsarChip = memo(function StealthStagedAsarChip({
  onStatusChange,
  initialStatus = null,
}: {
  onStatusChange?: (status: StagedAsarPromotionStatus | null) => void;
  initialStatus?: StagedAsarPromotionStatus | null;
}) {
  const { pushToast } = useAppToast();
  const handleNotify = useCallback(
    (message: string, type: "info" | "error") => {
      pushToast(message, type, 5500);
    },
    [pushToast],
  );

  return (
    <HubStagedAsarChip
      productName="Stealth Browser Console"
      busyUnitLabel="open profile(s)"
      initialStatus={initialStatus}
      fetchStatus={fetchStagedAsarStatus}
      requestRestart={requestStagedAsarRestart}
      onStatusChange={onStatusChange}
      onNotify={handleNotify}
    />
  );
});
