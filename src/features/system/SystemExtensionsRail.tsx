import { memo } from "react";
import { ProfilesWorkflowRail } from "../profiles/ProfilesWorkflowRail";
import { SystemRuntimeTelemetryCard } from "./SystemRuntimeTelemetryCard";

/** System → Extensions right rail — Runtime Telemetry + History + Console. */
export const SystemExtensionsRail = memo(function SystemExtensionsRail({
  jobLabel = null,
}: {
  jobLabel?: string | null;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <SystemRuntimeTelemetryCard />
      <ProfilesWorkflowRail backupJobLabel={jobLabel} runtimeOnly />
    </div>
  );
});
