import { Trash2 } from "lucide-react";
import { HubBulkActionButton, HubDirectoryNewBulkAction } from "@tool-workspace/hub-ui";

export type StealthWorkflowsDirectoryBulkActionsProps = {
  hasSelection: boolean;
  canDelete: boolean;
  onCopy: () => void;
  onDelete: () => void;
  onNew: () => void;
};

/** Workflow directory bulk row — New · Copy · Delete only. */
export function StealthWorkflowsDirectoryBulkActions({
  hasSelection,
  canDelete,
  onCopy,
  onDelete,
  onNew,
}: StealthWorkflowsDirectoryBulkActionsProps) {
  return (
    <>
      <HubDirectoryNewBulkAction title="Create workflow" onClick={onNew} />
      <HubBulkActionButton
        icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>📋</span>}
        label="Copy"
        title={hasSelection ? "Duplicate selected workflows" : "Duplicate active workflow"}
        hint={{
          title: "Copy Workflow",
          titleGlyph: { emoji: "📋" },
          description: hasSelection
            ? "Duplicate the selected workflows as editable copies."
            : "Duplicate the active workflow as a new copy.",
          optionsLabel: "Action",
          lines: [{ label: "Mode", detail: hasSelection ? "Batch duplicate selection" : "Single workflow clone" }],
        }}
        tone="indigo"
        disabled={!hasSelection}
        onClick={onCopy}
      />
      <HubBulkActionButton
        icon={<Trash2 size={14} aria-hidden />}
        label="Delete"
        title="Delete selected workflows"
        hint={{
          title: "Delete Workflows",
          titleGlyph: { emoji: "🗑️" },
          description: "Remove the selected custom workflows from the catalog.",
          optionsLabel: "Guard",
          lines: [{ label: "Scope", detail: canDelete ? "Ready to delete selection" : "Select editable rows first" }],
        }}
        tone="rose"
        disabled={!canDelete}
        onClick={onDelete}
      />
    </>
  );
}
