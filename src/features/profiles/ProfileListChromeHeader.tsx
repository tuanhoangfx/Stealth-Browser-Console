import type { ReactNode } from "react";
import { Database } from "lucide-react";
import type { TabHeaderStatItem } from "@tool-workspace/hub-ui";
import { StealthListChromeHeader } from "../../components/StealthListChromeHeader";
import { useStealthVersionMetaItems } from "../../hooks/useStealthVersionMetaItems";

export function ProfileListChromeHeader({
  centerStats,
  centerContent,
  statusSlot,
  actions,
}: {
  centerStats?: TabHeaderStatItem[];
  centerContent?: ReactNode;
  actions?: ReactNode;
  statusSlot?: ReactNode;
}) {
  const { metaItems } = useStealthVersionMetaItems();

  return (
    <StealthListChromeHeader
      ariaLabel="Profile header"
      titleIcon={Database}
      titleIconClass="text-emerald-300"
      title="Profile"
      metaItems={metaItems}
      versionReleaseNotesCode="P0003"
      centerStats={centerStats ?? []}
      centerContent={centerContent}
      statusSlot={statusSlot}
      actions={actions}
    />
  );
}
