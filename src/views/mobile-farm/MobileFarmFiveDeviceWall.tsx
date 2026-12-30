import { memo, useEffect, useState, type PointerEvent } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  Camera,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  Home,
  Maximize2,
  Play,
  PlugZap,
  Radio,
  RotateCw,
  ShieldCheck,
  Smartphone,
  Tag,
  Terminal,
  Thermometer,
  Wifi,
  WifiOff,
} from "lucide-react";
import { resolveDevicePowerBadge } from "./MobileFarmExecutionBoard";
import {
  H264PhoneStreamCanvas,
  IosLiveMjpegViewport,
  isNonBlackScreenUrl,
  resolvePowerPathSummary,
  type FarmPhoneCardItem,
  type FarmTouchVector,
  type MobileFarmBoardDevice,
} from "./mobile-farm-stream";
import "./mobile-farm-wall.css";

export type PhysicalWallDevice = {
  id: string;
  shortCode: string;
  name: string;
  ip: string;
  serial: string;
  os: "android" | "ios";
  transportLabel: string;
  ok: boolean;
  isPrimaryDisplay0: boolean;
  batteryPct: number | null;
  tempC: number | null;
  ramUsedPct: number | null;
  ramFreeMb: number | null;
  proxyLabel: string;
  proxyLatencyMs: number | null;
  taskPhase: string;
  activeTaskTitle: string;
  dimModeLabel: string;
  lastOtp: string | null;
  orchestratorState?: "dispatch" | "skipped" | "leased" | "paused" | null;
  orchestratorLabel?: string | null;
  orchestratorCompletedCount?: number;
  efficiencyScore?: number | null;
  efficiencyGrade?: string | null;
  autoAction?: string | null;
  screenDataUrl: string | null;
  boardDevice: MobileFarmBoardDevice | null;
  interactiveCard: FarmPhoneCardItem;
  isManualNode?: boolean;
  activeManualUserId?: number;
  manualUserSlots?: ManualSlotDescriptor[];
  dualSlotNote?: {
    tag?: string;
    zalo?: string;
    fb?: string;
    browserCode?: string;
    vaultSummary?: string;
  } | null;
};

export type ManualSlotDescriptor = {
  userId: number;
  shortCode: string;
  label: string;
  tag?: string;
  zalo?: string;
  fb?: string;
  browserCode?: string;
  vaultSummary?: string;
};

export type CarrierKaizenItem = {
  laneId: string;
  label: string;
  attempts: number;
  live: number;
  convPct: number;
  latencyMs: number | null;
  lastOutcome: string;
};

export type SpotlightDaemonItem = {
  id: string;
  title: string;
  status: string;
  phaseLabel?: string;
  currentStep?: string;
  progressLabel?: string;
  canControl?: boolean;
};

export type SpotlightEventItem = {
  id?: string;
  at?: string;
  ts?: number;
  displayId?: number;
  userId?: number;
  profileCode?: string;
  kind?: string;
  label?: string;
};

export type SpotlightMissionSummary = {
  goalCurrent?: number | null;
  goalTarget?: number | null;
  waveNumber?: number | null;
  simOnline?: number;
  simTotal?: number;
  runningDaemons?: number;
  totalDaemons?: number;
};

const GRADE_TONE: Record<string, string> = {
  S: "border-emerald-400/50 bg-emerald-500/20 text-emerald-200",
  A: "border-sky-400/50 bg-sky-500/20 text-sky-200",
  B: "border-amber-400/50 bg-amber-500/20 text-amber-200",
  C: "border-rose-400/50 bg-rose-500/20 text-rose-200",
};

const PHASE_TONE: Record<string, string> = {
  WAVE: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  "COOLDOWN BURST": "border-sky-400/40 bg-sky-500/15 text-sky-200",
  "24/7 GATEWAY": "border-amber-400/40 bg-amber-500/15 text-amber-200",
  "MANUAL CONTROL": "border-cyan-400/40 bg-cyan-500/15 text-cyan-200",
  "MANUAL SCRCPY": "border-cyan-400/40 bg-cyan-500/15 text-cyan-200",
  RUNNING: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200",
  OFFLINE: "border-rose-400/40 bg-rose-500/15 text-rose-200",
};

function formatPhaseDisplay(phase: string): string {
  return phase === "MANUAL SCRCPY" ? "MANUAL CONTROL" : phase;
}

function formatEventClock(ev: SpotlightEventItem): string {
  if (ev.at) {
    const parsed = new Date(ev.at);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleTimeString("en-GB", { hour12: false });
    }
  }
  if (typeof ev.ts === "number" && Number.isFinite(ev.ts)) {
    return new Date(ev.ts).toLocaleTimeString("en-GB", { hour12: false });
  }
  return "--:--:--";
}

export const MobileFarmFiveDeviceWall = memo(function MobileFarmFiveDeviceWall({
  devices,
  autoStream,
  selectedDeviceId,
  localGestures,
  onSelectDevice,
  onPointerDown,
  onPointerUp,
  onOpenTheater,
  onOpenScrcpy,
  onSwitchUser,
  onLaunchManualApp,
  onSaveSlotNote,
  switchingUserState,
  onPressBack,
  onPressHome,
  onDismissAnr,
  onRotateProxy,
  onCopyScreen,
  onCopyOtp,
  carrierKaizenLanes = [],
  daemonTasks = [],
  controllingDaemonId = "",
  onControlDaemon,
  recentEvents = [],
  missionSummary,
}: {
  devices: PhysicalWallDevice[];
  autoStream: boolean;
  selectedDeviceId?: string | null;
  localGestures: Record<string, (FarmTouchVector & { ts: number }) | undefined>;
  onSelectDevice?: (dev: PhysicalWallDevice) => void;
  onPointerDown: (card: FarmPhoneCardItem, e: PointerEvent<HTMLButtonElement>) => void;
  onPointerUp: (card: FarmPhoneCardItem, e: PointerEvent<HTMLButtonElement>) => void;
  onOpenTheater: (card: FarmPhoneCardItem) => void;
  onOpenScrcpy?: (dev: PhysicalWallDevice) => void;
  onSwitchUser?: (dev: PhysicalWallDevice, userId: number) => void;
  onLaunchManualApp?: (dev: PhysicalWallDevice, packageName: string, appLabel: string, userIdOverride?: number) => void;
  onSaveSlotNote?: (payload: {
    userId: number;
    tag: string;
    zalo: string;
    fb: string;
    browserCode: string;
    clear?: boolean;
  }) => Promise<void> | void;
  switchingUserState?: { deviceId: string; userId: number; label: string } | null;
  onPressBack?: (dev: PhysicalWallDevice) => void;
  onPressHome: (dev: PhysicalWallDevice) => void;
  onDismissAnr?: (dev: PhysicalWallDevice) => void;
  onRotateProxy: (dev: PhysicalWallDevice) => void;
  onCopyScreen: (dev: PhysicalWallDevice) => void;
  onCopyOtp: (otp: string) => void;
  carrierKaizenLanes?: CarrierKaizenItem[];
  daemonTasks?: SpotlightDaemonItem[];
  controllingDaemonId?: string;
  onControlDaemon?: (daemonId: string, action: "start" | "restart") => void;
  recentEvents?: SpotlightEventItem[];
  missionSummary?: SpotlightMissionSummary;
}) {
  const [editingSlotDevice, setEditingSlotDevice] = useState<string | null>(null);
  const [editingSlotUid, setEditingSlotUid] = useState<number>(0);
  const [draftTag, setDraftTag] = useState<string>("");
  const [draftZalo, setDraftZalo] = useState<string>("");
  const [draftFb, setDraftFb] = useState<string>("");
  const [draftBrowser, setDraftBrowser] = useState<string>("");
  const [latencyHistoryById, setLatencyHistoryById] = useState<Record<string, number[]>>({});

  useEffect(() => {
    setLatencyHistoryById((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const d of devices) {
        const ms = typeof d.proxyLatencyMs === "number" && Number.isFinite(d.proxyLatencyMs) && d.proxyLatencyMs > 0
          ? Math.round(d.proxyLatencyMs)
          : null;
        if (ms == null) continue;
        const cur = next[d.id] || [];
        if (cur[cur.length - 1] !== ms) {
          next[d.id] = [...cur.slice(-11), ms];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [devices]);

  const populateEditorDraft = (dev: PhysicalWallDevice, uid: number) => {
    setEditingSlotUid(uid);
    const meta =
      uid === 95
        ? dev.dualSlotNote || {}
        : dev.manualUserSlots?.find((s) => s.userId === uid) || {};
    setDraftTag(meta.tag || "");
    setDraftZalo(meta.zalo || "");
    setDraftFb(meta.fb || "");
    setDraftBrowser(meta.browserCode || "");
  };

  if (devices.length === 0) {
    return (
      <div className="mf-v2-shell p-6 text-center text-xs text-slate-400">
        No matching physical devices for current filter.
      </div>
    );
  }

  const hero = devices.find((d) => d.id === selectedDeviceId) || devices[0];
  const others = devices.filter((d) => d.id !== hero.id);

  const renderViewport = (dev: PhysicalWallDevice, compact = false) => {
    const screenClass =
      dev.os === "ios" ? "mf-wall-screen mf-wall-screen--ios" : "mf-wall-screen";
    const validImg = isNonBlackScreenUrl(dev.screenDataUrl, dev.os === "ios" ? 2000 : 7800)
      ? dev.screenDataUrl
      : null;
    const gesture = localGestures[dev.interactiveCard.id];
    const activeTouch =
      gesture && gesture.type === "tap" && Date.now() - gesture.ts < 600 ? gesture : null;
    const phaseLabel = formatPhaseDisplay(dev.taskPhase);

    return (
      <div className={`${screenClass} w-full`}>
        {/* Top Phone Hardware Telemetry Bar */}
        <div className="relative z-10 flex items-center justify-between gap-1 whitespace-nowrap border-b border-white/10 bg-black/60 px-1.5 py-1 text-[8.5px] font-medium text-slate-200 backdrop-blur-xs">
          <span className="flex min-w-0 items-center gap-1 font-mono">
            {dev.ok ? (
              <Wifi className="h-2.5 w-2.5 shrink-0 text-emerald-400" />
            ) : (
              <WifiOff className="h-2.5 w-2.5 shrink-0 text-rose-400" />
            )}
            <span className="truncate">{dev.shortCode}</span>
          </span>
          {!compact ? (
            <span
              className={`shrink-0 rounded border px-1 py-0.5 text-[8px] font-semibold ${
                PHASE_TONE[phaseLabel] || PHASE_TONE[dev.taskPhase] || PHASE_TONE.RUNNING
              }`}
            >
              {phaseLabel}
            </span>
          ) : null}
          <span className="flex shrink-0 items-center gap-1 font-mono tabular-nums">
            {dev.boardDevice?.chargeMode === "charging" ? (
              <BatteryCharging className="h-2.5 w-2.5 text-sky-400" />
            ) : (
              <PlugZap className="h-2.5 w-2.5 text-emerald-400" />
            )}
            {dev.batteryPct != null ? `${dev.batteryPct}%` : "--"}
          </span>
        </div>

        {/* Interactive Viewport */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            if (compact) onSelectDevice?.(dev);
            onPointerDown(dev.interactiveCard, e);
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onPointerUp(dev.interactiveCard, e);
          }}
          title={compact ? `Promote ${dev.name} to Spotlight or tap screen` : `Click or swipe to control ${dev.name} (${dev.serial})`}
          className="relative block h-full w-full cursor-crosshair bg-transparent p-0 text-left focus:outline-none"
        >
          {dev.os === "android" && dev.ok && (!dev.isManualNode || Boolean(validImg)) ? (
            <H264PhoneStreamCanvas
              displayId={0}
              serial={dev.serial}
              enabled={autoStream && dev.ok && (!dev.isManualNode || (dev.tempC ?? 35) < 38.5)}
              fallbackImgUrl={validImg}
            />
          ) : dev.os === "ios" && dev.ok && autoStream ? (
            <IosLiveMjpegViewport
              serial={dev.serial}
              enabled={autoStream && dev.ok}
              fps={compact ? 8 : 12}
              alt={`${dev.name} live stream`}
              fallbackImgUrl={validImg}
            />
          ) : validImg ? (
            <img
              src={validImg}
              alt={`${dev.name} live screen`}
              className="h-full w-full object-cover pointer-events-none select-none"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-3 pb-10 text-center">
              <Smartphone
                className={`h-7 w-7 ${dev.ok ? "text-cyan-300/75" : "text-rose-300/65"}`}
              />
              <div className="text-[11px] font-medium text-slate-200">
                {dev.ok ? "Waiting for next Wi-Fi frame..." : "Node Offline"}
              </div>
              {!compact ? (
                <div className="text-[10px] text-slate-400 line-clamp-2">
                  {dev.activeTaskTitle}
                </div>
              ) : null}
            </div>
          )}

          {activeTouch ? (
            <span
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full border-2 border-cyan-300 bg-cyan-400/30 animate-ping"
              style={{
                left: `${(activeTouch.x / Math.max(1, dev.interactiveCard.coordWidth)) * 100}%`,
                top: `${(activeTouch.y / Math.max(1, dev.interactiveCard.coordHeight)) * 100}%`,
              }}
            />
          ) : null}

          {switchingUserState && switchingUserState.deviceId === dev.id ? (
            <div
              className="mf-user-switch-veil"
              data-slot={String(switchingUserState.userId)}
              data-testid={`user-switch-veil-${dev.id}`}
            >
              <span className="mf-user-switch-pill">
                <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                <span>Switching → {switchingUserState.label}</span>
              </span>
            </div>
          ) : null}

          {/* Floating OTP Badge if present (e.g. Galaxy S9+ 24/7 SMS Gateway) */}
          {dev.lastOtp ? (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onCopyOtp(dev.lastOtp!);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  onCopyOtp(dev.lastOtp!);
                }
              }}
              title="Copy latest OTP from 24/7 SIM gateway"
              className={`absolute left-1.5 right-1.5 z-10 flex items-center justify-between gap-1 rounded border border-amber-400/45 bg-slate-950/90 px-1.5 py-0.5 font-mono text-amber-200 shadow ${
                compact ? "bottom-7 text-[9px]" : "bottom-14 px-2 py-1 text-[10px]"
              }`}
            >
              <span className="truncate">OTP: {dev.lastOtp}</span>
              <Copy className="h-3 w-3 shrink-0 opacity-80" />
            </span>
          ) : null}

          {/* Bottom Screen Backlight / Thermal Clarity Strip */}
          {!compact ? (
            <div className="absolute inset-x-1.5 bottom-7 z-10 flex items-center justify-between gap-2 rounded border border-white/10 bg-black/75 px-2 py-0.5 text-[9px] text-slate-200 backdrop-blur-xs">
              <span className="flex min-w-0 items-center gap-1">
                <Eye className="h-2.5 w-2.5 shrink-0 text-cyan-300" />
                <span className="truncate">{dev.dimModeLabel}</span>
              </span>
              <span className="shrink-0 font-mono text-emerald-300 tabular-nums">
                {dev.tempC != null ? `${dev.tempC.toFixed(1)}C` : "--"}
              </span>
            </div>
          ) : null}
        </button>

        {/* Expand Theater Overlay button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenTheater(dev.interactiveCard);
          }}
          title={`Zoom & control ${dev.name}`}
          className="absolute right-1.5 top-8 z-10 rounded border border-white/15 bg-black/65 p-1 text-slate-200 opacity-0 transition group-hover:opacity-100 hover:border-cyan-400/50 hover:text-cyan-200"
        >
          <Maximize2 className="h-3 w-3" />
        </button>
      </div>
    );
  };

  const heroPowerBadge = hero.boardDevice
    ? resolveDevicePowerBadge(hero.boardDevice)
    : {
        label: hero.ok ? "Online" : "Offline",
        toneClass: hero.ok
          ? "border-emerald-400/30 bg-emerald-950/35 text-emerald-200"
          : "border-rose-400/35 bg-rose-950/45 text-rose-200",
        title: hero.ok ? "Connected over Wi-Fi" : "Waiting for Wi-Fi health check",
      };
  const heroPowerPath = hero.ok ? resolvePowerPathSummary(hero.boardDevice) : null;
  const heroPhaseLabel = formatPhaseDisplay(hero.taskPhase);
  const heroAnrAlert = hero.os === "android" && /anr|stuck|not_responding/i.test(hero.autoAction || "");
  const heroLatencySeries = (() => {
    const raw = latencyHistoryById[hero.id] || [];
    if (raw.length >= 2) return raw;
    const base = typeof hero.proxyLatencyMs === "number" && hero.proxyLatencyMs > 0
      ? Math.round(hero.proxyLatencyMs)
      : 0;
    return base > 0 ? [base, base] : [];
  })();
  const consoleEvents = recentEvents.slice(0, 3);
  const simOnline = missionSummary?.simOnline ?? 0;
  const simTotal = missionSummary?.simTotal ?? 4;
  const runningDaemons = missionSummary?.runningDaemons ?? daemonTasks.filter((t) => t.status === "running").length;
  const totalDaemons = missionSummary?.totalDaemons ?? daemonTasks.length;

  return (
    <div
      data-testid="mobile-farm-v2-spotlight"
      className="mf-v2-shell grid grid-cols-1 gap-3 p-3 text-slate-100 lg:grid-cols-12"
    >
      {/* Left 5 cols: Hero Spotlight Phone + Live Inspector */}
      <div className="mf-wall-surface group flex flex-col gap-2.5 p-3 lg:col-span-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`mf-wall-pulse-dot shrink-0 ${
                  hero.ok ? "bg-emerald-400 text-emerald-400" : "bg-rose-400 text-rose-400"
                }`}
              />
              <span className="truncate text-sm font-semibold text-white">{hero.name}</span>
              <span
                className={`mf-wall-pill shrink-0 ${
                  hero.os === "ios"
                    ? "border-violet-400/35 text-violet-300"
                    : "border-emerald-500/35 text-emerald-300"
                }`}
              >
                {hero.os === "ios" ? "iOS" : "Android"}
              </span>
              {hero.efficiencyGrade ? (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold tabular-nums ${
                    GRADE_TONE[hero.efficiencyGrade] || GRADE_TONE.B
                  }`}
                  title={`Efficiency ${hero.efficiencyScore ?? "--"}/100 · Auto-Action: ${hero.autoAction || "none"}`}
                >
                  {hero.efficiencyGrade} {hero.efficiencyScore ?? ""}
                </span>
              ) : null}
            </div>
            <div className="mt-0.5 truncate font-mono text-[10.5px] text-slate-400">
              {hero.ip} · {hero.transportLabel} · {hero.proxyLabel}
            </div>
          </div>
          <span
            className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold ${
              PHASE_TONE[heroPhaseLabel] || PHASE_TONE[hero.taskPhase] || PHASE_TONE.RUNNING
            }`}
          >
            {heroPhaseLabel}
          </span>
        </div>

        {heroAnrAlert && onDismissAnr ? (
          <div
            data-testid="mobile-farm-anr-banner"
            className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/50 bg-amber-500/15 px-2.5 py-1.5 text-[11px] text-amber-100"
          >
            <div className="flex min-w-0 items-center gap-2">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="truncate">ANR / Dialog detected ({hero.autoAction?.replace(/_/g, " ")})</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismissAnr(hero);
              }}
              className="shrink-0 rounded border border-amber-400/60 bg-amber-400/20 px-2 py-0.5 text-[10px] font-semibold text-amber-100 hover:bg-amber-400/30"
            >
              Dismiss ANR
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">{renderViewport(hero, false)}</div>

          {/* Dedicated Hero Telemetry, Macro Controls & Live Console */}
          <div className="flex flex-col justify-between gap-2 sm:col-span-6">
            <div className="space-y-2 rounded-lg border border-white/10 bg-black/40 p-2.5 text-[11px]">
              <div className="flex items-center justify-between text-[9.5px] font-semibold uppercase tracking-wider text-cyan-300">
                <span>Realtime Node Telemetry</span>
                <span className="font-mono text-[9px] font-normal text-slate-400">{heroPowerBadge.label}</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10.5px] tabular-nums">
                <div className="rounded bg-white/[0.04] p-1.5">
                  <div className="text-[9px] text-slate-400">Battery</div>
                  <div className="flex items-center gap-1 text-emerald-300">
                    <BatteryCharging className="h-3 w-3 shrink-0" />
                    {hero.batteryPct != null ? `${hero.batteryPct}%` : "--"}
                  </div>
                </div>
                <div className="rounded bg-white/[0.04] p-1.5">
                  <div className="text-[9px] text-slate-400">Thermal</div>
                  <div className="flex items-center gap-1 text-amber-200">
                    <Thermometer className="h-3 w-3 shrink-0" />
                    {hero.tempC != null ? `${hero.tempC.toFixed(1)}C` : "--"}
                  </div>
                </div>
                <div className="rounded bg-white/[0.04] p-1.5">
                  <div className="text-[9px] text-slate-400">RAM</div>
                  <div className="flex items-center gap-1 text-sky-200">
                    <Cpu className="h-3 w-3 shrink-0" />
                    {hero.ramUsedPct != null ? `${hero.ramUsedPct}%` : "--"}
                  </div>
                </div>
                <div className="rounded bg-white/[0.04] p-1.5">
                  <div className="text-[9px] text-slate-400">RTT</div>
                  <div className="text-cyan-300">
                    {hero.proxyLatencyMs != null ? `${hero.proxyLatencyMs}ms` : hero.ok ? "Wi-Fi" : "Down"}
                  </div>
                </div>
              </div>
              {heroLatencySeries.length >= 2 ? (
                <div className="flex items-center justify-between gap-2 pt-0.5" data-testid="mobile-farm-ping-sparkline">
                  <span className="text-[10px] text-slate-400">Ping Trend</span>
                  <svg viewBox="0 0 96 20" className="h-5 w-24 shrink-0 overflow-visible" aria-label="Ping trend sparkline">
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={(() => {
                        const min = Math.min(...heroLatencySeries);
                        const max = Math.max(...heroLatencySeries);
                        const span = Math.max(10, max - min);
                        return heroLatencySeries
                          .map((v, i) => {
                            const x = (i / Math.max(1, heroLatencySeries.length - 1)) * 96;
                            const y = 18 - ((v - min) / span) * 15;
                            return `${x.toFixed(1)},${y.toFixed(1)}`;
                          })
                          .join(" ");
                      })()}
                    />
                  </svg>
                </div>
              ) : null}
              {heroPowerPath ? (
                <div
                  className={`truncate font-mono text-[9.5px] tabular-nums ${
                    heroPowerPath.isWeak
                      ? "text-rose-300"
                      : heroPowerPath.isHealthyCharge
                        ? "text-emerald-300"
                        : "text-slate-300"
                  }`}
                  title={heroPowerPath.title}
                >
                  {heroPowerPath.text}
                </div>
              ) : null}
              <div className="truncate text-[10px] text-slate-200" title={hero.activeTaskTitle}>
                {hero.activeTaskTitle}
              </div>
              {hero.orchestratorState || hero.autoAction ? (
                <div className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-1 text-[9px]">
                  {hero.orchestratorState ? (
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`truncate font-medium ${
                          hero.orchestratorState === "dispatch"
                            ? "text-emerald-300"
                            : hero.orchestratorState === "leased"
                              ? "text-sky-300"
                              : "text-amber-300"
                        }`}
                      >
                        {hero.orchestratorState.toUpperCase()} · {hero.orchestratorLabel || "Queued"}
                      </span>
                      {Number(hero.orchestratorCompletedCount || 0) > 0 ? (
                        <span className="shrink-0 font-mono text-emerald-300 tabular-nums">
                          +{hero.orchestratorCompletedCount}
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                  {hero.autoAction ? (
                    <div className="truncate font-mono text-[8.5px] text-cyan-200/85">
                      Auto: {hero.autoAction.replace(/_/g, " ")}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Hero Macro Controls */}
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onPressBack) onPressBack(hero);
                  else onPressHome(hero);
                }}
                disabled={!onPressBack}
                title={`Send Back Key to ${hero.name}`}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-white/15 bg-white/5 py-1.5 text-slate-200 hover:bg-white/10 disabled:opacity-40"
              >
                <ArrowLeft className="h-3 w-3" /> Back
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPressHome(hero);
                }}
                title={`Send Home Key to ${hero.name}`}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-white/15 bg-white/5 py-1.5 text-slate-200 hover:bg-white/10"
              >
                <Home className="h-3 w-3" /> Home
              </button>
              {hero.os === "android" && onOpenScrcpy ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenScrcpy(hero);
                  }}
                  title={`Open native 60fps Live Control window for ${hero.name}`}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 py-1.5 font-medium text-emerald-200 hover:bg-emerald-500/25"
                >
                  <ExternalLink className="h-3 w-3" /> Control
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenTheater(hero.interactiveCard);
                  }}
                  title={`Open Focus overlay for ${hero.name}`}
                  className="inline-flex items-center justify-center gap-1 rounded-md border border-violet-500/40 bg-violet-500/15 py-1.5 font-medium text-violet-200 hover:bg-violet-500/25"
                >
                  <Maximize2 className="h-3 w-3" /> Focus
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCopyScreen(hero);
                }}
                title={`Download live frame from ${hero.name}`}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/10 py-1.5 text-emerald-200 hover:bg-emerald-500/20"
              >
                <Camera className="h-3 w-3" /> Snapshot
              </button>
              {!hero.isManualNode ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRotateProxy(hero);
                  }}
                  title={`Rotate 4G IP / Refresh Proxy for ${hero.name}`}
                  className={`${
                    hero.os === "android" && onDismissAnr ? "" : "col-span-2"
                  } inline-flex items-center justify-center gap-1 rounded-md border border-cyan-500/35 bg-cyan-500/10 py-1.5 text-cyan-200 hover:bg-cyan-500/20`}
                >
                  <RotateCw className="h-3 w-3" /> Rotate IP
                </button>
              ) : null}
              {hero.os === "android" && onDismissAnr ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismissAnr(hero);
                  }}
                  title={`Dismiss ANR / stuck dialog on ${hero.name}`}
                  className={`${
                    hero.isManualNode ? "col-span-2" : ""
                  } inline-flex items-center justify-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 py-1.5 text-amber-200 hover:bg-amber-500/20`}
                >
                  <AlertTriangle className="h-3 w-3" /> Fix ANR
                </button>
              ) : null}
            </div>

            {/* S9+ / Manual Multi-User Slot Controls */}
            {hero.manualUserSlots && hero.manualUserSlots.length > 0 && onSwitchUser ? (
              <div className="space-y-1.5 rounded-lg border border-white/10 bg-black/35 p-2">
                <div className="flex flex-wrap items-center gap-1">
                  {hero.manualUserSlots.map((slot) => {
                    const isActiveSlot = (hero.activeManualUserId ?? 0) === slot.userId;
                    const detailParts = [
                      `Switch ${hero.name} to User U${slot.userId} (${slot.shortCode})`,
                      slot.tag ? `Tag: ${slot.tag}` : "",
                      slot.zalo ? `Zalo: ${slot.zalo}` : "",
                      slot.fb ? `FB: ${slot.fb}` : "",
                      slot.browserCode ? `P0020: #${slot.browserCode}` : "",
                      slot.vaultSummary ? `Vault: ${slot.vaultSummary}` : "",
                    ].filter(Boolean);
                    return (
                      <button
                        key={slot.userId}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSwitchUser(hero, slot.userId);
                          if (editingSlotDevice === hero.id) {
                            populateEditorDraft(hero, slot.userId);
                          }
                        }}
                        title={detailParts.join(" · ")}
                        className={`max-w-[96px] truncate rounded border px-1.5 py-0.5 font-mono text-[9.5px] transition-colors ${
                          isActiveSlot
                            ? "border-emerald-400/60 bg-emerald-500/25 font-semibold text-emerald-100"
                            : slot.tag
                              ? "border-amber-400/35 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20"
                              : "border-cyan-500/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                  {onSaveSlotNote ? (
                    <button
                      type="button"
                      data-testid="s9-slot-tag-toggle"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (editingSlotDevice === hero.id) {
                          setEditingSlotDevice(null);
                        } else {
                          setEditingSlotDevice(hero.id);
                          populateEditorDraft(hero, hero.activeManualUserId ?? 0);
                        }
                      }}
                      title="Assign account tag / Zalo / Facebook / P0020 Vault code to S9+ user slots"
                      className={`inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 text-[9px] font-medium transition-colors ${
                        editingSlotDevice === hero.id
                          ? "border-amber-400/60 bg-amber-500/25 text-amber-100"
                          : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      <Tag className="h-2.5 w-2.5" />
                      <span>Tag</span>
                    </button>
                  ) : null}
                </div>
                {editingSlotDevice === hero.id && onSaveSlotNote ? (
                  <div
                    data-testid="s9-slot-tag-editor"
                    onClick={(e) => e.stopPropagation()}
                    className="space-y-1 rounded-lg border border-amber-400/30 bg-slate-950/90 p-1.5 text-[9.5px]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-amber-200">Slot Identity (P0020 Sync)</span>
                      <select
                        aria-label="Select S9+ slot to tag"
                        value={editingSlotUid}
                        onChange={(ev) => populateEditorDraft(hero, Number(ev.target.value))}
                        className="rounded border border-white/15 bg-slate-900 px-1 py-0.5 font-mono text-[9px] text-slate-100 focus:outline-none"
                      >
                        {hero.manualUserSlots.map((s) => (
                          <option key={s.userId} value={s.userId}>
                            {s.shortCode} (U{s.userId})
                          </option>
                        ))}
                        <option value={95}>Dual (U95)</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <input
                        type="text"
                        placeholder="Short Tag (e.g. CSKH)"
                        value={draftTag}
                        onChange={(ev) => setDraftTag(ev.target.value)}
                        className="rounded border border-white/15 bg-black/50 px-1.5 py-0.5 text-[9.5px] text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="P0020 Code (0049)"
                        value={draftBrowser}
                        onChange={(ev) => setDraftBrowser(ev.target.value)}
                        className="rounded border border-white/15 bg-black/50 px-1.5 py-0.5 font-mono text-[9.5px] text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Zalo / Phone"
                        value={draftZalo}
                        onChange={(ev) => setDraftZalo(ev.target.value)}
                        className="rounded border border-white/15 bg-black/50 px-1.5 py-0.5 text-[9.5px] text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Facebook handle"
                        value={draftFb}
                        onChange={(ev) => setDraftFb(ev.target.value)}
                        className="rounded border border-white/15 bg-black/50 px-1.5 py-0.5 text-[9.5px] text-white placeholder:text-slate-500 focus:border-amber-400/60 focus:outline-none"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          void onSaveSlotNote({
                            userId: editingSlotUid,
                            tag: "",
                            zalo: "",
                            fb: "",
                            browserCode: "",
                            clear: true,
                          });
                          setDraftTag("");
                          setDraftZalo("");
                          setDraftFb("");
                          setDraftBrowser("");
                        }}
                        className="rounded border border-rose-400/30 bg-rose-500/10 px-1.5 py-0.5 text-[9px] text-rose-200 hover:bg-rose-500/20"
                      >
                        Clear
                      </button>
                      <button
                        type="button"
                        data-testid="s9-slot-tag-save"
                        onClick={() => {
                          void onSaveSlotNote({
                            userId: editingSlotUid,
                            tag: draftTag,
                            zalo: draftZalo,
                            fb: draftFb,
                            browserCode: draftBrowser,
                          });
                          setEditingSlotDevice(null);
                        }}
                        className="rounded border border-emerald-400/45 bg-emerald-500/20 px-2 py-0.5 text-[9px] font-semibold text-emerald-100 hover:bg-emerald-500/30"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : null}
                {onLaunchManualApp ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchManualApp(hero, "com.zing.zalo", "Zalo");
                      }}
                      title={`Launch Zalo in active User U${hero.activeManualUserId ?? 0}`}
                      className="flex-1 whitespace-nowrap rounded border border-sky-500/30 bg-sky-500/10 px-1 py-0.5 text-[9px] font-medium text-sky-200 hover:bg-sky-500/20"
                    >
                      Zalo · U{hero.activeManualUserId ?? 0}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchManualApp(hero, "com.facebook.katana", "Facebook");
                      }}
                      title={`Launch Facebook in active User U${hero.activeManualUserId ?? 0}`}
                      className="flex-1 whitespace-nowrap rounded border border-indigo-500/30 bg-indigo-500/10 px-1 py-0.5 text-[9px] font-medium text-indigo-200 hover:bg-indigo-500/20"
                    >
                      FB · U{hero.activeManualUserId ?? 0}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLaunchManualApp(hero, "com.facebook.orca", "Messenger");
                      }}
                      title={`Launch Messenger in active User U${hero.activeManualUserId ?? 0}`}
                      className="flex-1 whitespace-nowrap rounded border border-cyan-500/30 bg-cyan-500/10 px-1 py-0.5 text-[9px] font-medium text-cyan-200 hover:bg-cyan-500/20"
                    >
                      Mess · U{hero.activeManualUserId ?? 0}
                    </button>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Device Live Console */}
            <div className="rounded-lg border border-white/10 bg-black/50 p-2">
              <div className="mb-1 flex items-center gap-1.5 text-[9.5px] font-semibold uppercase tracking-wider text-slate-400">
                <Terminal className="h-3 w-3 text-emerald-300" />
                Device Live Console
              </div>
              <div className="space-y-1 font-mono text-[9.5px]">
                {consoleEvents.length > 0 ? (
                  consoleEvents.map((ev, idx) => (
                    <div key={ev.id || `${idx}`} className="truncate text-slate-300" title={ev.label || ""}>
                      <span className="text-slate-500">[{formatEventClock(ev)}]</span>{" "}
                      {ev.label || ev.kind || "event"}
                    </div>
                  ))
                ) : (
                  <div className="truncate text-slate-400">
                    {hero.ok ? `Ready · ${hero.activeTaskTitle}` : "Waiting for device reconnect..."}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right 7 cols: Mission Bar + Live Filmstrip + Carrier Kaizen & Active Daemons */}
      <div className="flex flex-col gap-2.5 lg:col-span-7">
        <div className="mf-wall-surface flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-emerald-300">
              {missionSummary?.goalTarget
                ? `FB Goal ${missionSummary.goalCurrent ?? 0}/${missionSummary.goalTarget}${
                    missionSummary.waveNumber ? ` (Wave #${missionSummary.waveNumber})` : ""
                  }`
                : `${devices.length} Physical Nodes Online`}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-cyan-200">
              <Radio className="h-3.5 w-3.5" />
              {simOnline}/{simTotal} SIM OK
            </span>
          </div>
          <span className="text-[11px] text-slate-400">Click any mini-node below to promote to Spotlight</span>
        </div>

        {others.length > 0 ? (
          <div
            className={
              others.length <= 2
                ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                : others.length === 3
                  ? "grid grid-cols-2 gap-2.5 xl:grid-cols-3"
                  : "grid grid-cols-2 gap-2.5 xl:grid-cols-4"
            }
          >
            {others.map((dev) => {
              const isAlert = !dev.ok || (dev.tempC != null && dev.tempC >= 39.5);
              return (
                <div
                  key={dev.id}
                  onClick={() => onSelectDevice?.(dev)}
                  className={`mf-wall-card group flex cursor-pointer flex-col p-2 ${
                    isAlert ? "mf-wall-card--alert" : ""
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={`mf-wall-pulse-dot shrink-0 ${
                          dev.ok ? "bg-emerald-400 text-emerald-400" : "bg-rose-400 text-rose-400"
                        }`}
                      />
                      <span className="truncate text-[11px] font-semibold text-white">{dev.name}</span>
                    </div>
                    <span className="shrink-0 font-mono text-[9px] text-slate-400">{dev.shortCode}</span>
                  </div>

                  {renderViewport(dev, true)}

                  <div className="mt-1.5 flex items-center justify-between font-mono text-[9.5px] text-slate-400 tabular-nums">
                    <span>
                      {dev.tempC != null ? `${dev.tempC.toFixed(1)}C` : "--"} ·{" "}
                      {dev.batteryPct != null ? `${dev.batteryPct}%` : "--"}
                    </span>
                    <span className="text-cyan-300">
                      {dev.proxyLatencyMs != null ? `${dev.proxyLatencyMs}ms` : dev.ok ? "Wi-Fi" : "Down"}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-slate-200" title={dev.activeTaskTitle}>
                    {dev.activeTaskTitle}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPressHome(dev);
                      }}
                      title={`Send Home Key to ${dev.name}`}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-white/15 bg-white/5 px-1 py-0.5 text-[9.5px] text-slate-200 hover:bg-white/10"
                    >
                      <Home className="h-2.5 w-2.5" />
                      Home
                    </button>
                    {dev.os === "android" && onOpenScrcpy ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenScrcpy(dev);
                        }}
                        title={`Open native 60fps Live Control window for ${dev.name}`}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/15 px-1 py-0.5 text-[9.5px] text-emerald-200 hover:bg-emerald-500/25"
                      >
                        <ExternalLink className="h-2.5 w-2.5" />
                        Control
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Compact Carrier Kaizen & Active Daemons Strip */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div className="mf-wall-surface p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-emerald-300" />
                4G Carrier Kaizen
              </span>
              <span className="font-mono text-[9.5px] font-normal text-slate-400">
                {carrierKaizenLanes.length} lanes
              </span>
            </div>
            <div className="space-y-1.5">
              {carrierKaizenLanes.length > 0 ? (
                carrierKaizenLanes.map((lane) => (
                  <div key={lane.laneId} className="space-y-0.5 text-[10.5px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-300">{lane.label}</span>
                      <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                        <span className="text-slate-400">
                          {lane.live}/{lane.attempts}
                        </span>
                        <span className={lane.convPct > 0 ? "text-emerald-300" : "text-slate-500"}>
                          {lane.convPct}%
                        </span>
                      </div>
                    </div>
                    <div className="mf-wall-bar-track">
                      <div
                        className={`mf-wall-bar-fill ${lane.convPct > 0 ? "bg-emerald-400" : "bg-slate-600"}`}
                        style={{ width: `${Math.max(6, Math.min(100, lane.convPct * 3))}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-[10px] text-slate-500">Waiting for carrier telemetry...</div>
              )}
            </div>
          </div>

          <div className="mf-wall-surface p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-[10.5px] font-semibold text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-cyan-300" />
                Active Daemons ({runningDaemons}/{totalDaemons})
              </span>
            </div>
            <div className="space-y-1.5">
              {daemonTasks.length > 0 ? (
                daemonTasks.slice(0, 5).map((d) => {
                  const badgeText =
                    d.phaseLabel ||
                    (d.status === "running"
                      ? "RUNNING"
                      : d.status === "completed"
                        ? "DONE"
                        : d.status === "attention"
                          ? "ATTENTION"
                          : "STANDBY");
                  return (
                    <div key={d.id} className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="truncate text-slate-200" title={d.currentStep || d.title}>
                        {d.title}
                      </span>
                      <div className="flex shrink-0 items-center gap-1">
                        {d.canControl && onControlDaemon ? (
                          <button
                            type="button"
                            disabled={controllingDaemonId === d.id}
                            onClick={() =>
                              onControlDaemon(d.id, d.status === "standby" ? "start" : "restart")
                            }
                            className="inline-flex items-center gap-0.5 rounded border border-sky-400/35 bg-sky-500/15 px-1 py-0.5 text-[8.5px] text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                            title={d.status === "standby" ? `Start ${d.title}` : `Restart ${d.title}`}
                          >
                            <Play className="h-2 w-2" />
                          </button>
                        ) : null}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[8.5px] font-semibold ${
                            d.status === "running" || d.status === "completed"
                              ? "bg-emerald-500/20 text-emerald-200"
                              : d.status === "attention"
                                ? "bg-amber-500/20 text-amber-200"
                                : "bg-slate-700/50 text-slate-300"
                          }`}
                        >
                          {badgeText}
                        </span>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-[10px] text-slate-500">No active daemon telemetry yet.</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
