import type { ReactNode } from "react";
import { StealthListChromeHeader } from "../../components/StealthListChromeHeader";
import { useHostHeaderStats } from "../../hooks/useHostHeaderStats";
import { stealthWorkflowTabChrome } from "../../lib/stealth-nav-structure";
import { useStealthVersionMetaItems } from "../../hooks/useStealthVersionMetaItems";

const storeChrome = stealthWorkflowTabChrome("store");

export function WorkflowStoreChromeHeader({ actions }: { actions?: ReactNode }) {
  const { metaItems } = useStealthVersionMetaItems();
  const centerStats = useHostHeaderStats();
  return (
    <StealthListChromeHeader
      ariaLabel="Store header"
      titleIcon={storeChrome.icon}
      titleIconClass={storeChrome.titleIconClass}
      title={storeChrome.label}
      metaItems={metaItems}
      versionReleaseNotesCode="P0003"
      centerStats={centerStats}
      actions={actions}
    />
  );
}
