import { memo, useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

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
  worker6004?: {
    ok?: boolean;
    apiPort?: number;
    pid?: number;
    uptimeSec?: number;
    geoip?: GeoipTelemetryStats | null;
    nativeScan?: NativeScanTelemetryStats | null;
  } | null;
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

  const hostScan = data?.nativeScan;
  const hostGeoip = data?.geoip;
  const worker = data?.worker6004;
  const workerScan = worker?.nativeScan;
  const workerGeoip = worker?.geoip;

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
      {lastSlowProxy ? (
        <div className="mt-1.5 truncate font-mono text-[10px] text-amber-300/90" title={lastSlowProxy}>
          Slow GeoIP proxy: {lastSlowProxy}
        </div>
      ) : null}
    </section>
  );
});
