import type { ReactNode } from "react";
import { Archive } from "lucide-react";
import type { TabHeaderStatItem } from "@tool-workspace/hub-ui";
import { StealthListChromeHeader } from "../../components/StealthListChromeHeader";
import { useStealthVersionMetaItems } from "../../hooks/useStealthVersionMetaItems";

export function SystemBackupChromeHeader({
  centerStats,
  actions,
}: {
  centerStats?: TabHeaderStatItem[];
  actions?: ReactNode;
}) {
  const { metaItems } = useStealthVersionMetaItems();
  return (
    <StealthListChromeHeader
      ariaLabel="Backup header"
      titleIcon={Archive}
      titleIconClass="text-amber-300"
      title="Backup"
      metaItems={metaItems}
      versionReleaseNotesCode="P0003"
      centerStats={centerStats ?? []}
      actions={actions}
    />
  );
}
