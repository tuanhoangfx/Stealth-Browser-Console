export type StealthLifecycleLogEntry = {
  at?: string;
  kind?: "boot" | "shutdown" | "unexpected-exit" | "crash-guard" | "child-process-gone" | string;
  reason?: string;
  event?: string;
  message?: string;
  exitCode?: number | null;
  uptimeSec?: number;
  processType?: string;
  version?: string;
  packaged?: boolean;
  apiPort?: number;
  runningProfiles?: number;
  updateVersion?: string;
  updateState?: string;
};

export function formatStealthLifecycleLogLine(entry: StealthLifecycleLogEntry): string {
  const at = entry.at ? new Date(entry.at).toLocaleString() : "unknown time";
  if (entry.kind === "boot") {
    const port = entry.apiPort != null ? ` :${entry.apiPort}` : "";
    return `${at} · Boot v${entry.version ?? "?"}${port}`;
  }
  if (entry.kind === "shutdown") {
    const parts = [`${at} · Shutdown: ${entry.reason ?? "unknown"}`];
    if (entry.runningProfiles != null) parts.push(`profiles=${entry.runningProfiles}`);
    if (entry.updateVersion) parts.push(`update=${entry.updateVersion}`);
    if (entry.updateState) parts.push(`state=${entry.updateState}`);
    return parts.join(" · ");
  }
  if (entry.kind === "unexpected-exit") {
    return `${at} · Unexpected exit code=${entry.exitCode ?? "?"} · up ${entry.uptimeSec ?? 0}s`;
  }
  if (entry.kind === "crash-guard") {
    return `${at} · Crash guard (${entry.event ?? "error"}): ${entry.message ?? "unknown"}`;
  }
  if (entry.kind === "child-process-gone") {
    return `${at} · Child gone (${entry.processType ?? "child"}): ${entry.reason ?? "unknown"}`;
  }
  return `${at} · ${entry.kind ?? "event"}`;
}
