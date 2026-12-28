import type { ReactNode } from "react";
import { Puzzle } from "lucide-react";
import type { TabHeaderStatItem } from "@tool-workspace/hub-ui";
import { StealthListChromeHeader } from "../../components/StealthListChromeHeader";
import { useStealthVersionMetaItems } from "../../hooks/useStealthVersionMetaItems";

export function SystemExtensionsChromeHeader({
  centerStats,
  actions,
}: {
  centerStats?: TabHeaderStatItem[];
  actions?: ReactNode;
}) {
  const { metaItems } = useStealthVersionMetaItems();
  return (
    <StealthListChromeHeader
      ariaLabel="Extension header"
      titleIcon={Puzzle}
      titleIconClass="text-cyan-300"
      title="Extension"
      metaItems={metaItems}
      versionReleaseNotesCode="P0003"
      centerStats={centerStats ?? []}
      actions={actions}
    />
  );
}
