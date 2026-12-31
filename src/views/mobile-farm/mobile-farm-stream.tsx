import { memo, useEffect, useRef, useState } from "react";
import type {
  AndroidDisplayInfo,
  AndroidLiveScreenState,
  AndroidMultiUserSlot,
} from "../../features/android/AndroidLiveFarmRail";

export type AvailableAdbDevice = {
  serial: string;
  model: string;
  product?: string;
  device?: string;
  isWireless: boolean;
  active: boolean;
};

export type MobileDeviceTelemetry = {
  adbOnline: boolean;
  serial: string | null;
  connectionMode: string;
  wifiEndpoint: string | null;
  nativeStrongIntegrity: boolean;
  verifiedBootState: string;
  liveDeviceModel: string;
  liveDeviceAndroidId: string | null;
  batteryLevel?: number | null;
  batteryTempC?: number | null;
  batteryHotAlert?: boolean;
  availableDevices?: AvailableAdbDevice[];
};

export type FarmTouchVector = {
  type: "tap" | "swipe";
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  durationMs?: number;
};

type FarmLiveEventItem = {
  id: string;
  at: string;
  ts: number;
  displayId: number;
  userId: number;
  profileCode: string;
  kind: string;
  label: string;
  touch?: FarmTouchVector | null;
};

export type ExtendedDisplayInfo = AndroidDisplayInfo & {
  resolution?: string;
  assignedUserId?: number | null;
  assignedProfileCode?: string | null;
  c_user?: string | null;
  fbAccountName?: string | null;
};

type AndroidTelemetryPoint = {
  ts: number;
  at: string;
  batteryLevel: number;
  batteryTempC: number;
  chargeStartLevel?: number;
  chargeStopLevel?: number;
  chargeDisable?: number;
  acPowered?: boolean;
  display0Off?: boolean;
  batteryCurrentMa?: number | null;
  usbInputCurrentLimit?: number | null;
};

type AndroidHardwareHealth = {
  ok?: boolean;
  ramTotalMb?: number;
  ramAvailableMb?: number;
  ramUsedPct?: number;
  swapTotalMb?: number;
  swapFreeMb?: number;
  swapUsedPct?: number;
  batteryLevel?: number | null;
  batteryTempC?: number | null;
  acPowered?: boolean;
  cableAttached?: boolean;
  attachedDev?: string | null;
  storeMode?: number | null;
  slateMode?: number | null;
  chargeMode?: string | null;
  chargeStartLevel?: number;
  chargeStopLevel?: number;
  chargeDisable?: number;
  batteryCurrentMa?: number | null;
  usbInputCurrentLimit?: number | null;
  usbVoltageMv?: number | null;
  tcpmOnline?: boolean | null;
  runningUsers?: number[];
  runningUserCount?: number;
  totalUserCount?: number;
  display0Off?: boolean;
  wakeState?: string;
  history24h?: AndroidTelemetryPoint[];
  capturedAt?: string;
};

export function resolveAndroidPowerBadgeState(
  hw: Pick<
    AndroidHardwareHealth,
    "acPowered" | "cableAttached" | "attachedDev" | "chargeMode" | "chargeDisable" | "slateMode" | "storeMode" | "batteryTempC"
  > | null | undefined,
  batLv: number,
  stopLv: number,
) {
  const powerConnected = hw?.cableAttached ?? hw?.acPowered !== false;
  const acOff = powerConnected === false;
  const batCritical = acOff && batLv < 75;
  const mode = String(hw?.chargeMode || "");
  const attachedLabel = hw?.attachedDev ? ` (${hw.attachedDev})` : "";
  const isStoreHold = !acOff && (mode === "hold_store_mode" || hw?.storeMode === 1);
  const bypassOn =
    isStoreHold ||
    (!acOff &&
      ((hw?.chargeDisable ?? (batLv >= stopLv ? 1 : 0)) === 1 ||
        hw?.slateMode === 1 ||
        mode.startsWith("hold_")));
  const isThermalHold =
    bypassOn &&
    !isStoreHold &&
    typeof hw?.batteryTempC === "number" &&
    hw.batteryTempC >= 39.5;
  const badgeLabel = batCritical
    ? "🚨 Unplugged (<75%)"
    : acOff
      ? "⚠️ Unplugged / No Cable"
      : isThermalHold
        ? `🌡️ Power OK${attachedLabel} · Thermal Cut`
        : isStoreHold
          ? `🔌 Power OK${attachedLabel} · Store Hold`
          : bypassOn
            ? `🔌 Power OK${attachedLabel} · Bypass ON (${stopLv}%)`
            : mode === "full"
              ? `🔌 Power OK${attachedLabel} · Full`
              : null;
  return { powerConnected, acOff, batCritical, isStoreHold, bypassOn, isThermalHold, attachedLabel, badgeLabel };
}

/**
 * Summarizes live USB-PD, input current limit (ICL), and battery net current (mA) for device cards & rails.
 */
export function resolvePowerPathSummary(
  hw:
    | {
        batteryCurrentMa?: number | null;
        usbInputCurrentLimit?: number | null;
        usbVoltageMv?: number | null;
        tcpmOnline?: boolean | null;
        chargeDisable?: number | null;
        chargeMode?: string | null;
      }
    | null
    | undefined,
): { text: string; isWeak: boolean; isHealthyCharge: boolean; title: string } | null {
  if (!hw) return null;
  const parts: string[] = [];
  if (typeof hw.tcpmOnline === "boolean") {
    parts.push(`PD ${hw.tcpmOnline ? "ON" : "OFF"}`);
  }
  if (typeof hw.usbInputCurrentLimit === "number") {
    parts.push(`ICL ${hw.usbInputCurrentLimit}mA`);
  }
  if (typeof hw.batteryCurrentMa === "number") {
    parts.push(`${hw.batteryCurrentMa > 0 ? `+${hw.batteryCurrentMa}` : hw.batteryCurrentMa}mA`);
  }
  if (parts.length === 0) return null;
  const isHold = hw.chargeDisable === 1 || String(hw.chargeMode || "").startsWith("hold_");
  const isWeak =
    !isHold &&
    (hw.usbInputCurrentLimit === 0 ||
      (typeof hw.batteryCurrentMa === "number" && hw.batteryCurrentMa <= -150 && hw.chargeMode !== "unplugged"));
  const isHealthyCharge =
    !isWeak &&
    ((typeof hw.batteryCurrentMa === "number" && hw.batteryCurrentMa >= 200) ||
      (hw.tcpmOnline === true && typeof hw.usbInputCurrentLimit === "number" && hw.usbInputCurrentLimit >= 1500));
  const vbusPart = typeof hw.usbVoltageMv === "number" ? ` · VBUS ${(hw.usbVoltageMv / 1000).toFixed(2)}V` : "";
  return {
    text: parts.join(" · "),
    isWeak,
    isHealthyCharge,
    title: `Power Path: ${parts.join(" · ")}${vbusPart}`,
  };
}

export type MobileFarmBoardDevice = {
  serial: string;
  label: string;
  platform: "android" | "ios";
  ok: boolean;
  batteryLevel: number | null;
  batteryTempC: number | null;
  acPowered: boolean | null;
  cableAttached: boolean | null;
  usbPresent?: boolean | null;
  unpluggedElapsedMin?: number | null;
  attachedDev: string | null;
  chargeMode: string;
  storeMode: number | null;
  slateMode: number | null;
  chargeDisable: number | null;
  batteryCurrentMa?: number | null;
  usbInputCurrentLimit?: number | null;
  usbVoltageMv?: number | null;
  tcpmOnline?: boolean | null;
  chargeLimiterEnabled: boolean | null;
  storeModeRecoveryTriggered: boolean;
  unreachableReason: string | null;
  ramUsedPct: number | null;
};

export type MobileFarmBoardTask = {
  id: string;
  canControl?: boolean;
  title: string;
  kind: string;
  status: "running" | "completed" | "attention" | "standby";
  phaseLabel?: string;
  isCooldown?: boolean;
  waveNumber?: number;
  liveTotal?: number;
  targetTotal?: number;
  recentResults?: Array<{
    attempt?: number;
    method?: string;
    proxyUrl?: string;
    outcome?: string;
    ok?: boolean;
    iosHost?: string;
    serial?: string;
    email?: string;
  }>;
  percent: number;
  progressLabel: string;
  currentStep: string;
  metricsText: string;
  targetDevice: string;
  updatedAt: string | null;
};

export type MobileFarmCarrierKaizenRow = {
  laneId: string;
  label: string;
  attempts: number;
  live: number;
  conversionPct: number;
  avgElapsedMs: number;
  latencyMs: number;
  lastOutcome: string;
  updatedAt: string | null;
};

export type MobileFarmExperimentLane = {
  device: string;
  platform: string;
  geo?: string;
  provider: string;
  attempts: number;
  createdLive: number;
  linkedOrPassed: number;
  conversionPct: number;
  otpRatePct: number | null;
  avgElapsedSec: number | null;
  statuses?: Record<string, number>;
  gates?: Record<string, number>;
};

export type MobileFarmOrchestratorAssignment = {
  deviceKey: string;
  probeKey?: string;
  serial: string;
  label: string;
  platform?: string | null;
  state: "dispatch" | "skipped" | "leased" | "paused";
  assignedTask: string;
  assignedTitle?: string;
  taskSource?: string;
  skipReason?: string | null;
  batteryTempC?: number | null;
  ramUsedPct?: number | null;
  completedCount?: number;
  lastOutcome?: string | null;
  lastCompletedAt?: string | null;
};

export type MobileFarmOrchestratorGoal = {
  id: string;
  taskType: string;
  title: string;
  priority: number;
  source: string;
  executor?: string;
  pendingCount?: number;
};

export type MobileFarmDeviceEvaluation = {
  deviceKey?: string;
  serial: string;
  label: string;
  ok: boolean;
  productive: boolean;
  state: string;
  assignedTask: string;
  taskLabel?: string;
  efficiencyScore: number;
  grade: "S" | "A" | "B" | "C" | string;
  conversionPct?: number;
  proxyIp?: string | null;
  proxyCaptive?: boolean;
  proxyOutcome?: string | null;
  activeCarrier?: string | null;
  eligibleSims?: string[];
  simFallbackActive?: boolean;
  earlyVbusLossActive?: boolean;
  weakPowerPathActive?: boolean;
  autoAction: string;
};

export type MobileFarmFleetEvaluation = {
  overallScore: number;
  grade: "S" | "A" | "B" | "C" | string;
  productiveDevices: number;
  totalDevices: number;
  verifiedHealthy4gProxies?: number;
  captiveProxiesQuarantined?: number;
  devices: MobileFarmDeviceEvaluation[];
};

export type MobileFarmOrchestratorSummary = {
  active: boolean;
  status: string;
  cycleNumber: number;
  updatedAt: string | null;
  nextCycleAt?: string | null;
  teamAssist?: {
    approvedCount?: number;
    dueApprovedIds?: string[];
    dueReplyChainIds?: string[];
    sentThisSession?: number;
    lastCommentOutcome?: string | null;
  } | null;
  cellularSimsState?: Record<
    string,
    {
      activeCarrier?: string | null;
      activeSubId?: number | null;
      eligibleSims?: string[];
      fallbackActive?: boolean;
      fallbackMode?: string | null;
      proxyIp?: string | null;
      updatedAt?: string | null;
    }
  > | null;
  goalBacklog: MobileFarmOrchestratorGoal[];
  deviceAssignments: MobileFarmOrchestratorAssignment[];
  totals?: {
    cyclesRun?: number;
    tasksDispatched?: number;
    tasksSucceeded?: number;
    selfGeneratedGoalsCreated?: number;
    commentTasksExecuted?: number;
  } | null;
  evaluation?: MobileFarmFleetEvaluation | null;
};

export type MobileFarmPlatformYieldRow = {
  platform: string;
  primaryChannel: string;
  desktopLive: number;
  mobileLive: number;
  totalLive: number;
  recent7dLive: number;
  conversionPct: number;
  activeLane: string;
  routingRule: string;
};

export type MobileFarmStepBottleneckRow = {
  source: string;
  deviceOrChannel: string;
  platform: string;
  stage: string;
  occurrences: number;
  autoAdaptation: string;
};

export type MobileFarmExecutionBoardData = {
  ok: boolean;
  updatedAt: string;
  summary: {
    runningTasks: number;
    attentionTasks: number;
    totalTasks: number;
    overallProgressPct: number;
    onlineDevices: number;
    totalDevices: number;
  };
  devices: MobileFarmBoardDevice[];
  tasks: MobileFarmBoardTask[];
  platformYield?: MobileFarmPlatformYieldRow[];
  stepBottlenecks?: MobileFarmStepBottleneckRow[];
  experiments?: {
    updatedAt: string | null;
    totalRunsRecorded: number;
    bestByPlatform: Record<string, MobileFarmExperimentLane>;
    lanes: MobileFarmExperimentLane[];
  } | null;
  carrierKaizen?: MobileFarmCarrierKaizenRow[];
  fleetEvaluation?: MobileFarmFleetEvaluation | null;
  orchestrator?: MobileFarmOrchestratorSummary | null;
};

export function deduplicateBoardDevices(devices: MobileFarmBoardDevice[]): MobileFarmBoardDevice[] {
  const raw = Array.isArray(devices) ? devices : [];
  const p7Wifi = raw.find((d) => d.serial === "192.168.0.253:5555");
  const p7Usb = raw.find((d) => d.serial === "33241FDH2004B9");
  const keepPixel7Serial = p7Wifi?.ok
    ? "192.168.0.253:5555"
    : p7Usb?.ok
      ? "33241FDH2004B9"
      : p7Wifi
        ? "192.168.0.253:5555"
        : "33241FDH2004B9";
  return raw.filter((d) => {
    if (d.serial === "192.168.0.253:5555" || d.serial === "33241FDH2004B9") {
      return d.serial === keepPixel7Serial;
    }
    return true;
  });
}

type GmailMarlHarvesterState = {
  ok?: boolean;
  watcherActive?: boolean;
  intervalMinutes?: number;
  lastRunAt?: string | null;
  nextRunAt?: string | null;
  totalScanned?: number;
  pendingCount?: number;
  unlockedCount?: number;
};

export type ExtendedLiveScreenState = Omit<AndroidLiveScreenState, "displays"> & {
  availableDevices?: AvailableAdbDevice[];
  deviceStates?: Record<string, ExtendedLiveScreenState>;
  currentUserId?: number;
  patrolRunning?: boolean;
  patrolStepCount?: number;
  liveEvents?: FarmLiveEventItem[];
  activeActions?: Record<string, FarmLiveEventItem>;
  hardwareHealth?: AndroidHardwareHealth | null;
  gmailMarlHarvester?: GmailMarlHarvesterState | null;
  displays: ExtendedDisplayInfo[];
  displayScreenshots?: Record<string, string>;
  multiUserSlots: Array<
    AndroidMultiUserSlot & {
      isForeground?: boolean;
      lastScreenDataUrl?: string | null;
      c_user?: string | null;
      fbAccountName?: string | null;
    }
  >;
};

export type FarmEngineMode = "pc_emulation" | "pixel6a_hardware" | "unified";
export type FarmFilterConnection = "all" | "displays" | "users" | "wifi" | "mounted";
export type FarmGroupFilter = "all" | "running" | "fb_ready" | "google" | "samsung";

export type FarmPhoneCardItem = {
  id: string;
  kind: "display" | "user_slot" | "profile";
  code: string;
  badgeTopLeft: string;
  badgeTone: "emerald" | "sky" | "violet" | "amber";
  titleCode: string;
  modelLabel: string;
  endpointLabel: string;
  subMetaLabel: string;
  displayId: number;
  userId: number;
  coordWidth: number;
  coordHeight: number;
  isLiveForeground: boolean;
  isRunning: boolean;
  isPcRunning?: boolean;
  cookieCount: number;
  c_user: string | null;
  fbAccountLabel: string | null;
  manufacturer: string;
  deviceSerial?: string;
  screenDataUrl: string | null;
};

const MOBILE_API_BASES = [
  "http://127.0.0.1:6003",
  "http://127.0.0.1:6004",
  "http://127.0.0.1:6005",
  "http://127.0.0.1:3002",
  "http://127.0.0.1:8814",
  "",
];

let _preferredApiBase: string | null = null;
let _resolvedSelfApiBase: string | null = null;
let _selfApiBasePromise: Promise<string | null> | null = null;

function resolveSelfApiBaseOnce(): Promise<string | null> {
  if (_resolvedSelfApiBase !== null) return Promise.resolve(_resolvedSelfApiBase);
  if (_selfApiBasePromise) return _selfApiBasePromise;
  if (typeof window === "undefined") return Promise.resolve(null);
  const appInfoFn = (window as { stealthApi?: { appInfo?: () => Promise<{ apiPort?: number }> } }).stealthApi?.appInfo;
  if (typeof appInfoFn !== "function") return Promise.resolve(null);
  _selfApiBasePromise = Promise.resolve(appInfoFn())
    .then((info) => {
      const port = Number(info?.apiPort);
      if (port === 6003 || port === 6004 || port === 6005 || port === 3002) {
        _resolvedSelfApiBase = `http://127.0.0.1:${port}`;
      } else {
        _resolvedSelfApiBase = "";
      }
      return _resolvedSelfApiBase || null;
    })
    .catch(() => null);
  return _selfApiBasePromise;
}

function getOrderedApiBases(): string[] {
  const isApiOrigin =
    typeof window !== "undefined" &&
    (window.location?.protocol === "http:" || window.location?.protocol === "https:") &&
    ["6003", "6004", "6005", "3002", "8814"].includes(window.location?.port || "");
  const defaults = isApiOrigin
    ? ["", ...MOBILE_API_BASES.filter(Boolean)]
    : MOBILE_API_BASES.filter(Boolean);
  if (_preferredApiBase !== null) {
    return [_preferredApiBase, ...defaults.filter((b) => b !== _preferredApiBase)];
  }
  if (_resolvedSelfApiBase) {
    return [_resolvedSelfApiBase, ...defaults.filter((b) => b !== _resolvedSelfApiBase)];
  }
  return defaults;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function fetchFarmApi(path: string, init?: RequestInit): Promise<any> {
  if (_preferredApiBase === null) {
    await resolveSelfApiBaseOnce();
  }
  const altPath = path.startsWith("/api/mobile-stealth/")
    ? path.replace("/api/mobile-stealth/", "/api/android-vault/")
    : path;
  const candidatePaths =
    altPath === path
      ? [path]
      : path === "/api/mobile-stealth/profiles"
        ? [altPath, path]
        : [path, altPath];
  const isViteBoardRoute =
    typeof window !== "undefined" &&
    window.location?.port === "5175" &&
    (path === "/api/mobile-stealth/execution-board" ||
      path === "/api/mobile-farm/daemon-control" ||
      path === "/api/mobile-sim/fleet" ||
      path.startsWith("/api/mobile-farm/ios-screenshot"));
  const baseOrder = getOrderedApiBases();
  const bases = isViteBoardRoute ? ["", ...baseOrder.filter(Boolean)] : baseOrder;
  let lastPayload: Awaited<ReturnType<Response["json"]>> = null;
  for (const base of bases) {
    for (const candidatePath of candidatePaths) {
      const controller = !init?.signal && typeof AbortController !== "undefined" ? new AbortController() : null;
      const isSelfResolvedGet = init?.method !== "POST" && Boolean(_resolvedSelfApiBase && base === _resolvedSelfApiBase);
      const timeoutMs = init?.method === "POST" ? 25_000 : isSelfResolvedGet ? 12_000 : 8_000;
      const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
      try {
        const res = await fetch(`${base}${candidatePath}`, controller ? { ...init, signal: controller.signal } : init);
        const ct = res.headers.get("content-type") || "";
        if (res.ok && (!ct || ct.includes("json"))) {
          const json = await res.json();
          if (json && typeof json === "object" && (json as { ok?: boolean }).ok === false) {
            lastPayload = json;
            continue;
          }
          if (!isViteBoardRoute) _preferredApiBase = base;
          return json;
        }
      } catch {
        /* try next */
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
  }
  if (lastPayload) return lastPayload;
  throw new Error("Mobile Farm Bridge unreachable");
}

function toHex2(n: number): string {
  return (n & 0xff).toString(16).padStart(2, "0");
}

type MuxCanvasSubscriber = {
  canvas: HTMLCanvasElement;
  onFrame: () => void;
};

type MuxDecoderEntry = {
  decoder: VideoDecoder;
  codec: string;
  gotKey: boolean;
  timestampUs: number;
  mirrorCanvas: HTMLCanvasElement;
  hasMirrorFrame: boolean;
};

const _muxSubscribersByDisplay = new Map<number, Set<MuxCanvasSubscriber>>();
const _muxDecodersByDisplay = new Map<number, MuxDecoderEntry>();
const _muxDynamicSerialSlots = new Map<string, number>();
let _muxLoopRunning = false;
let _muxAbortCtrl: AbortController | null = null;
let _muxPreferredSerial = "";

export function resolveClientH264MuxChannel(displayId: number, serial?: string | null): number {
  const disp = Math.max(0, Number(displayId) || 0) & 0x0f;
  const low = String(serial || "").trim().toLowerCase();
  if (!low || low.startsWith("ios:")) return disp;
  let slot: number;
  if (low.includes("192.168.0.208") || low.includes("bluejay") || low.includes("2a221jegr")) {
    slot = 0;
  } else if (low.includes("192.168.0.253") || low.includes("33241fdh2004b9") || low.includes("panther")) {
    slot = 1;
  } else if (low.includes("192.168.0.120") || low.includes("1a60ec340b027ece") || low.includes("star2lte")) {
    slot = 2;
  } else {
    const existing = _muxDynamicSerialSlots.get(low);
    if (typeof existing === "number") {
      slot = existing;
    } else {
      slot = 3 + (_muxDynamicSerialSlots.size % 5);
      _muxDynamicSerialSlots.set(low, slot);
    }
  }
  return ((slot & 0x07) << 4) | disp;
}

export function hasLiveMirrorFrame(displayId: number, serial?: string | null): boolean {
  const chan = resolveClientH264MuxChannel(displayId, serial);
  return Boolean(_muxDecodersByDisplay.get(chan)?.hasMirrorFrame);
}

export function getMirrorCanvasForDisplay(displayId: number, serial?: string | null): HTMLCanvasElement | null {
  const chan = resolveClientH264MuxChannel(displayId, serial);
  const entry = _muxDecodersByDisplay.get(chan);
  if (
    entry &&
    entry.hasMirrorFrame &&
    entry.mirrorCanvas.width > 0 &&
    entry.mirrorCanvas.height > 0
  ) {
    return entry.mirrorCanvas;
  }
  return null;
}

function totalMuxSubscribers(): number {
  let count = 0;
  for (const set of _muxSubscribersByDisplay.values()) {
    count += set.size;
  }
  return count;
}

function getOrCreateMuxDecoder(dispId: number, codec: string): MuxDecoderEntry {
  const existing = _muxDecodersByDisplay.get(dispId);
  if (existing && existing.decoder.state !== "closed" && existing.codec === codec) {
    return existing;
  }
  if (existing && existing.decoder.state !== "closed") {
    try {
      existing.decoder.close();
    } catch {
      /* ignore */
    }
  }
  const mirrorCanvas = existing?.mirrorCanvas || document.createElement("canvas");
  const entry: MuxDecoderEntry = {
    decoder: null as unknown as VideoDecoder,
    codec,
    gotKey: false,
    timestampUs: existing?.timestampUs || 0,
    mirrorCanvas,
    hasMirrorFrame: existing?.hasMirrorFrame || false,
  };
  const decoder = new VideoDecoder({
    output: (frame) => {
      const w = frame.displayWidth || frame.codedWidth || 480;
      const h = frame.displayHeight || frame.codedHeight || 1066;
      if (entry.mirrorCanvas.width !== w) entry.mirrorCanvas.width = w;
      if (entry.mirrorCanvas.height !== h) entry.mirrorCanvas.height = h;
      const mCtx = entry.mirrorCanvas.getContext("2d");
      if (mCtx) {
        mCtx.drawImage(frame, 0, 0, w, h);
        entry.hasMirrorFrame = true;
      }
      const subs = _muxSubscribersByDisplay.get(dispId);
      if (subs) {
        for (const sub of subs) {
          if (sub.canvas.width !== w) sub.canvas.width = w;
          if (sub.canvas.height !== h) sub.canvas.height = h;
          const ctx = sub.canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(frame, 0, 0, w, h);
            sub.onFrame();
          }
        }
      }
      frame.close();
    },
    error: () => {
      entry.codec = "";
      entry.gotKey = false;
    },
  });
  decoder.configure({
    codec,
    optimizeForLatency: true,
  });
  entry.decoder = decoder;
  _muxDecodersByDisplay.set(dispId, entry);
  return entry;
}

function startSharedMuxStreamLoop(): void {
  if (_muxLoopRunning || typeof window === "undefined" || !("VideoDecoder" in window)) return;
  _muxLoopRunning = true;
  const abortCtrl = new AbortController();
  _muxAbortCtrl = abortCtrl;

  void (async () => {
    while (_muxLoopRunning && totalMuxSubscribers() > 0 && !abortCtrl.signal.aborted) {
      let streamRes: Response | null = null;
      const serialQuery = _muxPreferredSerial ? `&serial=${encodeURIComponent(_muxPreferredSerial)}` : "";
      for (const base of getOrderedApiBases()) {
        try {
          const r = await fetch(`${base}/api/android-vault/h264-stream?displayId=all&allDevices=1${serialQuery}`, {
            signal: abortCtrl.signal,
          });
          if (r.ok && r.body) {
            _preferredApiBase = base;
            streamRes = r;
            break;
          }
        } catch {
          /* try next base */
        }
      }

      if (!streamRes || !streamRes.body) {
        await new Promise((resolve) => window.setTimeout(resolve, 1400));
        continue;
      }

      const reader = streamRes.body.getReader();
      let acc = new Uint8Array(0);

      try {
        while (_muxLoopRunning && totalMuxSubscribers() > 0 && !abortCtrl.signal.aborted) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          if (acc.length === 0) {
            acc = value;
          } else {
            const merged = new Uint8Array(acc.length + value.length);
            merged.set(acc, 0);
            merged.set(value, acc.length);
            acc = merged;
          }

          while (acc.length >= 8) {
            const byte0 = acc[0];
            const isKey = (byte0 & 0x80) !== 0 || byte0 === 1;
            const pktDispId = byte0 === 1 ? 0 : byte0 & 0x7f;
            const codec = `avc1.${toHex2(acc[1])}${toHex2(acc[2])}${toHex2(acc[3])}`;
            const payloadLen =
              ((acc[4] << 24) | (acc[5] << 16) | (acc[6] << 8) | acc[7]) >>> 0;
            if (payloadLen <= 0 || payloadLen > 4 * 1024 * 1024) {
              acc = new Uint8Array(0);
              break;
            }
            if (acc.length < 8 + payloadLen) break;

            const au = acc.slice(8, 8 + payloadLen);
            acc = acc.subarray(8 + payloadLen);

            try {
              const entry = getOrCreateMuxDecoder(pktDispId, codec);
              if (isKey) entry.gotKey = true;
              if (!entry.gotKey) continue;
              if (entry.decoder.decodeQueueSize < 8) {
                entry.timestampUs += 41666;
                entry.decoder.decode(
                  new EncodedVideoChunk({
                    type: isKey ? "key" : "delta",
                    timestamp: entry.timestampUs,
                    data: au,
                  }),
                );
              }
            } catch {
              const ex = _muxDecodersByDisplay.get(pktDispId);
              if (ex) ex.gotKey = false;
            }
          }
        }
      } catch {
        /* reconnect on break */
      } finally {
        try {
          await reader.cancel();
        } catch {
          /* ignore */
        }
      }

      if (_muxLoopRunning && totalMuxSubscribers() > 0 && !abortCtrl.signal.aborted) {
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
    }
    _muxLoopRunning = false;
  })();
}

function subscribeMuxDisplayCanvas(dispId: number, sub: MuxCanvasSubscriber, serial?: string): () => void {
  const cleanSerial = String(serial || "").trim();
  if (cleanSerial && !cleanSerial.startsWith("ios:")) {
    _muxPreferredSerial = cleanSerial;
  }
  const muxChan = resolveClientH264MuxChannel(dispId, cleanSerial);
  let set = _muxSubscribersByDisplay.get(muxChan);
  if (!set) {
    set = new Set();
    _muxSubscribersByDisplay.set(muxChan, set);
  }
  set.add(sub);

  const existing = _muxDecodersByDisplay.get(muxChan);
  if (existing && existing.hasMirrorFrame && existing.mirrorCanvas.width > 0) {
    sub.canvas.width = existing.mirrorCanvas.width;
    sub.canvas.height = existing.mirrorCanvas.height;
    const ctx = sub.canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(existing.mirrorCanvas, 0, 0);
      sub.onFrame();
    }
  }

  startSharedMuxStreamLoop();

  return () => {
    const s = _muxSubscribersByDisplay.get(muxChan);
    if (s) {
      s.delete(sub);
      if (s.size === 0) _muxSubscribersByDisplay.delete(muxChan);
    }
    if (totalMuxSubscribers() === 0 && _muxAbortCtrl) {
      _muxAbortCtrl.abort();
      _muxAbortCtrl = null;
      _muxLoopRunning = false;
    }
  };
}

export function resetMuxDisplayStreams(): void {
  if (_muxAbortCtrl) {
    _muxAbortCtrl.abort();
    _muxAbortCtrl = null;
  }
  _muxLoopRunning = false;
  for (const entry of _muxDecodersByDisplay.values()) {
    entry.gotKey = false;
    entry.hasMirrorFrame = false;
  }
  if (totalMuxSubscribers() > 0) {
    startSharedMuxStreamLoop();
  }
}

export function isNonBlackScreenUrl(url: string | null | undefined, minLength = 7800): boolean {
  return Boolean(url && url.length >= minLength);
}

export const H264PhoneStreamCanvas = memo(function H264PhoneStreamCanvas({
  displayId,
  serial,
  enabled,
  fallbackImgUrl,
}: {
  displayId: number;
  serial?: string;
  enabled: boolean;
  fallbackImgUrl: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hasFrame, setHasFrame] = useState<boolean>(false);
  const hasFrameRef = useRef<boolean>(false);
  const [surfaceActive, setSurfaceActive] = useState<boolean>(() =>
    typeof document === "undefined" ? true : document.visibilityState !== "hidden",
  );

  useEffect(() => {
    if (!enabled || typeof document === "undefined") {
      setSurfaceActive(false);
      return;
    }
    let pageVisible = document.visibilityState !== "hidden";
    let inViewport = true;
    const sync = () => setSurfaceActive(pageVisible && inViewport);
    const onVis = () => {
      pageVisible = document.visibilityState !== "hidden";
      sync();
    };
    document.addEventListener("visibilitychange", onVis);
    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== "undefined" && canvasRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          inViewport = entries.some((entry) => entry.isIntersecting);
          sync();
        },
        { threshold: 0 },
      );
      observer.observe(canvasRef.current);
    }
    sync();
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      observer?.disconnect();
    };
  }, [enabled]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !surfaceActive || !canvas || typeof window === "undefined" || !("VideoDecoder" in window)) {
      hasFrameRef.current = false;
      setHasFrame(false);
      return;
    }
    hasFrameRef.current = false;
    return subscribeMuxDisplayCanvas(
      displayId,
      {
        canvas,
        onFrame: () => {
          if (!hasFrameRef.current) {
            hasFrameRef.current = true;
            setHasFrame(true);
          }
        },
      },
      serial,
    );
  }, [displayId, enabled, serial, surfaceActive]);

  const validFallback = isNonBlackScreenUrl(fallbackImgUrl) ? fallbackImgUrl : null;

  return (
    <>
      {validFallback && !hasFrame ? (
        <img
          src={validFallback}
          alt="Live Screen Fallback"
          className="h-full w-full object-cover pointer-events-none"
        />
      ) : !hasFrame ? (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center pointer-events-none"
          style={{
            background: "linear-gradient(155deg, #082f49 0%, #0369a1 45%, #0f172a 100%)",
          }}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span className="text-[10px] text-sky-100">
            Streaming Display D{displayId}…
          </span>
        </div>
      ) : null}
      <canvas
        ref={canvasRef}
        className={`h-full w-full object-cover pointer-events-none ${hasFrame ? "block" : "hidden"}`}
      />
    </>
  );
});

export function resolveIosMjpegStreamUrl(serial: string, fps = 12): string {
  const cleanSerial = String(serial || "").trim();
  if (!cleanSerial) return "";
  const bases = getOrderedApiBases();
  const base = _preferredApiBase ?? bases[0] ?? "http://127.0.0.1:6003";
  return `${base}/api/mobile-stealth/ios-mjpeg?serial=${encodeURIComponent(cleanSerial)}&fps=${Math.max(4, Math.min(18, fps))}`;
}

export const IosLiveMjpegViewport = memo(function IosLiveMjpegViewport({
  serial,
  enabled,
  fps = 12,
  alt,
  fallbackImgUrl,
  className = "h-full w-full object-cover pointer-events-none select-none",
}: {
  serial?: string;
  enabled: boolean;
  fps?: number;
  alt: string;
  fallbackImgUrl?: string | null;
  className?: string;
}) {
  const [streamErrored, setStreamErrored] = useState(false);
  const [retrySeq, setRetrySeq] = useState(0);

  useEffect(() => {
    setStreamErrored(false);
  }, [serial, enabled]);

  useEffect(() => {
    if (!streamErrored || !enabled) return;
    const t = window.setTimeout(() => {
      setStreamErrored(false);
      setRetrySeq((n) => n + 1);
    }, 2500);
    return () => window.clearTimeout(t);
  }, [streamErrored, enabled]);

  const mjpegUrl = enabled && serial && !streamErrored ? `${resolveIosMjpegStreamUrl(serial, fps)}&r=${retrySeq}` : "";
  const src = mjpegUrl || fallbackImgUrl || "";
  if (!src) return null;

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      onError={() => {
        if (mjpegUrl) setStreamErrored(true);
      }}
    />
  );
});

export const FARM_PREFS_STORAGE_KEY = "p0003:mobile-farm-prefs:v1";

export type FarmWallSegment = "physical_all" | "physical_android" | "physical_ios" | "virtual_pc";

export type FarmUiPrefs = {
  engineMode: FarmEngineMode;
  wallSegment: FarmWallSegment;
  cardWidth: number;
  refreshIntervalMs: number;
  connectionFilter: FarmFilterConnection;
  groupFilter: FarmGroupFilter;
  railCollapsed: boolean;
  autoStream: boolean;
  syncMaster: boolean;
  dualWall: boolean;
};

const DEFAULT_FARM_UI_PREFS: FarmUiPrefs = {
  engineMode: "unified",
  wallSegment: "physical_all",
  cardWidth: 218,
  refreshIntervalMs: 1500,
  connectionFilter: "all",
  groupFilter: "all",
  railCollapsed: false,
  autoStream: true,
  syncMaster: false,
  dualWall: true,
};

export function readFarmUiPrefs(): FarmUiPrefs {
  if (typeof window === "undefined") return DEFAULT_FARM_UI_PREFS;
  try {
    const raw = window.localStorage.getItem(FARM_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_FARM_UI_PREFS;
    const parsed = JSON.parse(raw) as Partial<FarmUiPrefs>;
    const engineMode: FarmEngineMode =
      parsed.engineMode === "pc_emulation" ||
      parsed.engineMode === "pixel6a_hardware" ||
      parsed.engineMode === "unified"
        ? parsed.engineMode
        : DEFAULT_FARM_UI_PREFS.engineMode;
    const cardWidth =
      typeof parsed.cardWidth === "number" && Number.isFinite(parsed.cardWidth)
        ? Math.min(330, Math.max(165, Math.round(parsed.cardWidth)))
        : DEFAULT_FARM_UI_PREFS.cardWidth;
    const refreshIntervalMs =
      typeof parsed.refreshIntervalMs === "number" && Number.isFinite(parsed.refreshIntervalMs)
        ? Math.min(4000, Math.max(500, Math.round(parsed.refreshIntervalMs)))
        : DEFAULT_FARM_UI_PREFS.refreshIntervalMs;
    const connectionFilter: FarmFilterConnection =
      parsed.connectionFilter === "displays" ||
      parsed.connectionFilter === "users" ||
      parsed.connectionFilter === "wifi" ||
      parsed.connectionFilter === "mounted"
        ? parsed.connectionFilter
        : "all";
    const groupFilter: FarmGroupFilter =
      parsed.groupFilter === "running" ||
      parsed.groupFilter === "fb_ready" ||
      parsed.groupFilter === "google" ||
      parsed.groupFilter === "samsung"
        ? parsed.groupFilter
        : "all";
    const wallSegment: FarmWallSegment =
      parsed.wallSegment === "physical_all" ||
      parsed.wallSegment === "physical_android" ||
      parsed.wallSegment === "physical_ios" ||
      parsed.wallSegment === "virtual_pc"
        ? parsed.wallSegment
        : DEFAULT_FARM_UI_PREFS.wallSegment;
    return {
      engineMode,
      wallSegment,
      cardWidth,
      refreshIntervalMs,
      connectionFilter,
      groupFilter,
      railCollapsed: Boolean(parsed.railCollapsed),
      autoStream: typeof parsed.autoStream === "boolean" ? parsed.autoStream : DEFAULT_FARM_UI_PREFS.autoStream,
      syncMaster: Boolean(parsed.syncMaster),
      dualWall: typeof parsed.dualWall === "boolean" ? parsed.dualWall : DEFAULT_FARM_UI_PREFS.dualWall,
    };
  } catch {
    return DEFAULT_FARM_UI_PREFS;
  }
}
