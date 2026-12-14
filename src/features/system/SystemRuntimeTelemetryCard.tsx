import { memo, useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldAlert, ShieldCheck, Wrench } from "lucide-react";
import { runVaultMaintenance } from "../../api";
import type { VaultHealthTelemetry } from "../../types";

interface GeoipTelemetryStats {
  lookups?: number;
  cacheHits?: number;
  negativeCacheHits?: number;
  explicitTzSkips?: number;
  clientSlowProxySkips?: number;
  timeouts?: number;
  errors?: number;
  lastSlowProxy?: string;
}

interface NativeScanTelemetryStats {
  totalScans?: number;
  cacheHits?: number;
  coalescedForceFreshHits?: number;
  pidCmdCacheHits?: number;
  lastScanMs?: number;
  lastRowCount?: number;
  pidCmdCacheSize?: number;
}

interface RuntimeTelemetrySnapshot {
  ok?: boolean;
  apiPort?: number;
  pid?: number;
  uptimeSec?: number;
  geoip?: GeoipTelemetryStats | null;
  nativeScan?: NativeScanTelemetryStats | null;
  vaultHealth?: VaultHealthTelemetry | null;
  worker6004?: {
    ok?: boolean;
    apiPort?: number;
    pid?: number;
    uptimeSec?: number;
    geoip?: GeoipTelemetryStats | null;
    nativeScan?: NativeScanTelemetryStats | null;
  } | null;
}

function formatBytesCompact(bytes?: number): string {
  const n = Math.max(0, Number(bytes) || 0);
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}

function formatUptimeShort(sec?: number): string {
  const s = Math.max(0, Number(sec) || 0);
  if (s >= 3600) return `${(s / 3600).toFixed(1)}h`;
  if (s >= 60) return `${Math.floor(s / 60)}m`;
  return `${s}s`;
}

/** Live runtime telemetry card for P0003 System right rail (`:6003` + `:6004`). */
export const SystemRuntimeTelemetryCard = memo(function SystemRuntimeTelemetryCard() {
  const [data, setData] = useState<RuntimeTelemetrySnapshot | null>(null);
  const [loading, setLoading] = useState(false);
  const [cleaningVault, setCleaningVault] = useState(false);

  const loadTelemetry = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:6003/api/system/runtime-telemetry", {
        signal: AbortSignal.timeout(2500),
      });
      if (res.ok) {
        const json = (await res.json()) as RuntimeTelemetrySnapshot;
        if (json?.ok) setData(json);
      }
    } catch {
      /* non-fatal telemetry poll */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTelemetry();
    const timer = window.setInterval(() => {
      void loadTelemetry();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [loadTelemetry]);

  const handleVaultMaintenance = useCallback(async () => {
    setCleaningVault(true);
    try {
      const res = await runVaultMaintenance();
      if (res?.ok && res.vaultHealth) {
        setData((prev) => (prev ? { ...prev, vaultHealth: res.vaultHealth } : prev));
      } else {
        await loadTelemetry();
      }
    } finally {
      setCleaningVault(false);
    }
  }, [loadTelemetry]);

  const hostScan = data?.nativeScan;
  const hostGeoip = data?.geoip;
  const worker = data?.worker6004;
  const workerScan = worker?.nativeScan;
  const workerGeoip = worker?.geoip;
  const vaultHealth = data?.vaultHealth ?? null;
  const vaultWarning = Boolean(
    vaultHealth &&
      (vaultHealth.walOverBudget || vaultHealth.mirrorOverBudget || (vaultHealth.staleTempFiles ?? 0) > 0),
  );

  const fastGeoipSkips =
    (hostGeoip?.explicitTzSkips ?? 0) +
    (hostGeoip?.cacheHits ?? 0) +
    (workerGeoip?.explicitTzSkips ?? 0) +
    (workerGeoip?.cacheHits ?? 0);
  const negGeoipSkips =
    (hostGeoip?.negativeCacheHits ?? 0) +
    (hostGeoip?.clientSlowProxySkips ?? 0) +
    (workerGeoip?.negativeCacheHits ?? 0) +
    (workerGeoip?.clientSlowProxySkips ?? 0);
  const geoipTimeouts = (hostGeoip?.timeouts ?? 0) + (workerGeoip?.timeouts ?? 0);
  const lastSlowProxy = workerGeoip?.lastSlowProxy || hostGeoip?.lastSlowProxy || "";

  return (
    <section
      data-testid="system-runtime-telemetry-card"
      className="mb-2 shrink-0 rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-xs"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-semibold text-slate-100">Runtime Telemetry</span>
          {data?.uptimeSec !== undefined ? (
            <span className="inline-flex h-[18px] shrink-0 items-center rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 font-mono text-[10px] text-emerald-300">
              :6003 {formatUptimeShort(data.uptimeSec)}
            </span>
          ) : null}
          {worker?.uptimeSec !== undefined ? (
            <span className="inline-flex h-[18px] shrink-0 items-center rounded border border-sky-500/30 bg-sky-500/10 px-1.5 font-mono text-[10px] text-sky-300">
              :6004 {formatUptimeShort(worker.uptimeSec)}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() => void loadTelemetry()}
          className="inline-flex h-6 shrink-0 items-center gap-1 rounded border border-white/10 bg-white/[0.04] px-2 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/[0.08]"
          title="Refresh Runtime Telemetry"
        >
          <RefreshCw size={11} className={loading ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
      </div>
      <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-300">
        <div className="rounded border border-white/5 bg-white/[0.02] px-2 py-1">
          <div className="text-[10px] text-slate-400">Win32 Scan (:6003)</div>
          <div className="truncate font-mono text-slate-100">
            {hostScan
              ? `${hostScan.cacheHits ?? 0} hits · ${hostScan.coalescedForceFreshHits ?? 0} coal (${hostScan.lastScanMs ?? 0}ms)`
              : "Loading..."}
          </div>
        </div>
        <div className="rounded border border-white/5 bg-white/[0.02] px-2 py-1">
          <div className="text-[10px] text-slate-400">PEB Cmd Cache (:6003)</div>
          <div className="truncate font-mono text-slate-100">
            {hostScan
              ? `${hostScan.pidCmdCacheHits ?? 0} hits (${hostScan.pidCmdCacheSize ?? 0} PIDs)`
              : "Loading..."}
          </div>
        </div>
        <div className="rounded border border-white/5 bg-white/[0.02] px-2 py-1">
          <div className="text-[10px] text-slate-400">Worker :6004 Coalesce</div>
          <div className="truncate font-mono text-slate-100">
            {workerScan
              ? `${workerScan.coalescedForceFreshHits ?? 0} coal · ${workerScan.pidCmdCacheHits ?? 0} PEB`
              : "Offline"}
          </div>
        </div>
        <div className="rounded border border-white/5 bg-white/[0.02] px-2 py-1">
          <div className="text-[10px] text-slate-400">Cloak GeoIP (3.5s cap)</div>
          <div className="truncate font-mono text-slate-100">
            {data
              ? `${fastGeoipSkips} skip · ${negGeoipSkips} neg · ${geoipTimeouts} to`
              : "Loading..."}
          </div>
        </div>
      </div>
      {vaultHealth ? (
        <div
          data-testid="system-vault-health-banner"
          className={`mt-1.5 flex items-center justify-between gap-2 rounded border px-2 py-1 text-[11px] ${
            vaultWarning
              ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
              : "border-emerald-500/25 bg-emerald-500/[0.06] text-emerald-200"
          }`}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {vaultWarning ? (
              <ShieldAlert size={12} className="shrink-0 text-amber-300" />
            ) : (
              <ShieldCheck size={12} className="shrink-0 text-emerald-300" />
            )}
            <span className="truncate font-mono text-[10px]">
              Vault {vaultWarning ? "WARN" : "OK"} · WAL {formatBytesCompact(vaultHealth.walBytes)} · Mirror{" "}
              {formatBytesCompact(vaultHealth.mirrorTotalBytes)} · Tmp {vaultHealth.staleTempFiles ?? 0}
            </span>
          </div>
          <button
            type="button"
            disabled={cleaningVault}
            onClick={() => void handleVaultMaintenance()}
            className="inline-flex h-5 shrink-0 items-center gap-1 rounded border border-white/15 bg-white/[0.08] px-1.5 text-[10px] font-medium text-slate-100 transition-colors hover:bg-white/[0.15] disabled:opacity-50"
            title="Checkpoint WAL & clean stale cookie-vault temp files"
          >
            <Wrench size={10} className={cleaningVault ? "animate-spin" : ""} />
            <span>{cleaningVault ? "Cleaning..." : "Clean Vault"}</span>
          </button>
        </div>
      ) : null}
      {lastSlowProxy ? (
        <div className="mt-1.5 truncate font-mono text-[10px] text-amber-300/90" title={lastSlowProxy}>
          Slow GeoIP proxy: {lastSlowProxy}
        </div>
      ) : null}
    </section>
  );
});
