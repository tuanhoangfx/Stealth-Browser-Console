import { memo, type ReactNode } from "react";
import { HubListChromeHeader, type HubListChromeHeaderProps } from "@tool-workspace/hub-ui";
import { useOptionalStealthShell } from "../context/stealth-shell-context";
import { StealthGlobalFarmTicker } from "./StealthGlobalFarmTicker";

export type StealthListChromeHeaderProps = HubListChromeHeaderProps & {
  showFarmTicker?: boolean;
};

/**
 * P0003 SSOT tab header — delegates chrome to `HubListChromeHeader` and mounts the
 * live `Farm X/Y` ticker in the center `statusSlot` (never in the right actions rail).
 */
export const StealthListChromeHeader = memo(function StealthListChromeHeader({
  showFarmTicker = true,
  statusSlot,
  versionReleaseNotesCode = "P0003",
  ...props
}: StealthListChromeHeaderProps) {
  const shell = useOptionalStealthShell();
  const visible =
    showFarmTicker &&
    !(shell?.view === "android" && shell?.androidTab === "farm");
  const openFarm = shell?.openMobileFarm ?? (() => {});

  const resolvedStatusSlot: ReactNode = visible ? (
    <>
      <StealthGlobalFarmTicker visible={true} onOpenMobileFarm={openFarm} />
      {statusSlot}
    </>
  ) : (
    statusSlot
  );

  return (
    <HubListChromeHeader
      {...props}
      versionReleaseNotesCode={versionReleaseNotesCode}
      statusSlot={resolvedStatusSlot}
    />
  );
});
