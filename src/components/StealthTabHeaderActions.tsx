import { useMemo, useState } from "react";
import { HubHeaderOpsPanels } from "@tool-workspace/hub-ui";
import { useStealthShell } from "../context/stealth-shell-context";
import { useProfilesRuntime } from "../providers/ProfilesRuntimeProvider";
import { buildStealthNotifyPanelProps } from "../lib/stealth-notify";
import { StoreExtensionUpdateChip } from "../features/system/extensions/StoreExtensionUpdateChip";
import { StealthDisplayPrefs } from "./StealthDisplayPrefs";
import { StealthGlobalFarmTicker } from "./StealthGlobalFarmTicker";
import {
  StealthStagedAsarChip,
  type StagedAsarPromotionStatus,
} from "./StealthStagedAsarChip";
import type { StealthScreen } from "../lib/stealth-screen";

export function StealthTabHeaderActions({
  screen,
  onOpenMobileFarm,
}: {
  screen: StealthScreen;
  onOpenMobileFarm?: () => void;
}) {
  const { engineStatus, syncBusy } = useStealthShell();
  const { catalogStats, history } = useProfilesRuntime();
  const [stagedAsar, setStagedAsar] = useState<StagedAsarPromotionStatus | null>(null);

  const notify = useMemo(
    () =>
      buildStealthNotifyPanelProps({
        engineStatus,
        syncBusy,
        profileFailed: catalogStats?.failed ?? 0,
        profileRunning: catalogStats?.running ?? 0,
        runHistoryFailed: history.filter((item) => item.status === "failed").length,
        stagedAsar,
      }),
    [engineStatus, syncBusy, catalogStats, history, stagedAsar],
  );

  return (
    <span className="flex min-w-0 max-w-full items-center justify-end gap-1.5">
      {onOpenMobileFarm ? (
        <StealthGlobalFarmTicker visible={true} onOpenMobileFarm={onOpenMobileFarm} />
      ) : null}
      <StealthStagedAsarChip onStatusChange={setStagedAsar} />
      <StoreExtensionUpdateChip />
      <HubHeaderOpsPanels
        log={{ variant: "tab" }}
        notify={notify}
        trailing={<StealthDisplayPrefs screen={screen} scope="tab" />}
      />
    </span>
  );
}
