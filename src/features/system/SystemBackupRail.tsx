import { memo } from "react";
import { ProfilesWorkflowRail } from "../profiles/ProfilesWorkflowRail";
import { SystemRuntimeTelemetryCard } from "./SystemRuntimeTelemetryCard";

/** System → Backup right rail — Runtime Telemetry + run history + console (backup progress in console). */
export const SystemBackupRail = memo(function SystemBackupRail({
  backupJobLabel,
}: {
  backupJobLabel?: string | null;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <SystemRuntimeTelemetryCard />
      <ProfilesWorkflowRail backupJobLabel={backupJobLabel} runtimeOnly />
    </div>
  );
});
