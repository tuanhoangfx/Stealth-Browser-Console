import { HubBulkActionButton } from "@tool-workspace/hub-ui";

export type WorkflowStoreBulkActionsProps = {
  hasSelection: boolean;
  canInstall: boolean;
  installLabel: string;
  loading: boolean;
  onInstall: () => void;
};

export function WorkflowStoreBulkActions({
  hasSelection,
  canInstall,
  installLabel,
  loading,
  onInstall,
}: WorkflowStoreBulkActionsProps) {
  return (
    <HubBulkActionButton
      icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>📥</span>}
      label={installLabel}
      title={hasSelection ? `${installLabel} selected workflows` : "Select workflows to install"}
      hint={{
        title: installLabel || "Install Workflows",
        titleGlyph: { emoji: "📥" },
        description: "Install or update the selected catalog workflows into your local library.",
        optionsLabel: "Action",
        lines: [{ label: "State", detail: hasSelection ? "Ready to install" : "Select store rows first" }],
      }}
      tone="sky"
      disabled={!canInstall || loading}
      onClick={onInstall}
    />
  );
}
