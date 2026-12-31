import { memo, type Dispatch, type SetStateAction } from "react";
import {
  BatteryCharging,
  BatteryWarning,
  ChevronRight,
  Settings2,
  WifiOff,
} from "lucide-react";
import {
  HubBulkActionButton,
  HubPanel,
  HubSegmentToggle,
  compactIconSize,
} from "@tool-workspace/hub-ui";
import {
  fetchFarmApi,
  resolveAndroidPowerBadgeState,
  resolvePowerPathSummary,
  type AvailableAdbDevice,
  type ExtendedLiveScreenState,
  type FarmEngineMode,
  type FarmFilterConnection,
  type FarmGroupFilter,
  type MobileDeviceTelemetry,
} from "./mobile-farm-stream";

export const MobileFarmControlRail = memo(function MobileFarmControlRail({
  engineMode,
  setEngineMode,
  cardWidth,
  setCardWidth,
  refreshIntervalMs,
  setRefreshIntervalMs,
  autoStream,
  setAutoStream,
  patrolRunning,
  actionBusy,
  setActionBusy,
  handleTogglePatrol,
  virtualPoolCount,
  handleEnsureVirtualDisplayPool,
  syncMaster,
  setSyncMaster,
  dualWall,
  setDualWall,
  pushToast,
  handleReconnectWifiAdb,
  handleEnsureVirtualDisplay,
  dispatchControl,
  loading,
  pullFarmLiveState,
  handleCloseVirtualDisplayPool,
  connectionFilter,
  setConnectionFilter,
  filteredCount,
  totalCount,
  countsByGroup,
  groupFilter,
  setGroupFilter,
  adbOnline,
  batLow,
  batLevel,
  deviceTelemetry,
  liveState,
  availableDevices,
  handleSelectDevice,
  onCollapse,
}: {
  engineMode: FarmEngineMode;
  setEngineMode: Dispatch<SetStateAction<FarmEngineMode>>;
  cardWidth: number;
  setCardWidth: (val: number) => void;
  refreshIntervalMs: number;
  setRefreshIntervalMs: (val: number) => void;
  autoStream: boolean;
  setAutoStream: Dispatch<SetStateAction<boolean>>;
  patrolRunning: boolean;
  actionBusy: string;
  setActionBusy: (val: string) => void;
  handleTogglePatrol: () => Promise<void>;
  virtualPoolCount: number;
  handleEnsureVirtualDisplayPool: () => Promise<void>;
  syncMaster: boolean;
  setSyncMaster: Dispatch<SetStateAction<boolean>>;
  dualWall: boolean;
  setDualWall: Dispatch<SetStateAction<boolean>>;
  pushToast: (msg: string, tone?: "success" | "error" | "info") => void;
  handleReconnectWifiAdb: () => Promise<void>;
  handleEnsureVirtualDisplay: () => Promise<void>;
  dispatchControl: (payload: Record<string, unknown>, toastLabel?: string) => Promise<unknown>;
  loading: boolean;
  pullFarmLiveState: (includeShot?: boolean) => Promise<void>;
  handleCloseVirtualDisplayPool: () => Promise<void>;
  connectionFilter: FarmFilterConnection;
  setConnectionFilter: (val: FarmFilterConnection) => void;
  filteredCount: number;
  totalCount: number;
  countsByGroup: {
    all: number;
    running: number;
    fb_ready: number;
    google: number;
    samsung: number;
  };
  groupFilter: FarmGroupFilter;
  setGroupFilter: (val: FarmGroupFilter) => void;
  adbOnline: boolean;
  batLow: boolean;
  batLevel: number;
  deviceTelemetry: MobileDeviceTelemetry | null;
  liveState: ExtendedLiveScreenState | null;
  availableDevices?: AvailableAdbDevice[];
  handleSelectDevice?: (serial: string) => Promise<void>;
  onCollapse: () => void;
}) {
  const icon12 = compactIconSize(12);

  return (
    <aside className="flex w-[256px] shrink-0 flex-col gap-2 overflow-y-auto">
      <HubPanel
        title={
          <span className="inline-flex items-center gap-1.5 text-xs">
            <Settings2 size={compactIconSize(13)} className="text-emerald-400" aria-hidden />
            <span>Farm Control &amp; Sliders</span>
          </span>
        }
        actions={
          <HubBulkActionButton
            variant="ghost"
            tone="neutral"
            icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>◀️</span>}
            label="Hide"
            title="Collapse Farm Control Rail"
            hint={{
              title: "Hide Control Rail",
              titleGlyph: { emoji: "◀️" },
              description: "Collapse the left Farm Control & Sliders panel to widen the Phone Wall.",
              optionsLabel: "Layout",
              lines: [{ label: "Restore", detail: "Use Controls button in top bar" }],
            }}
            onClick={onCollapse}
            className="!h-6 !px-1.5"
          />
        }
      >
        <div className="flex flex-col gap-2.5 p-2.5 text-xs">
          {/* Independent Dual-Engine Mode Switcher */}
          <div className="flex flex-col gap-1 rounded-lg border border-emerald-400/25 bg-black/35 p-1.5">
            <div className="flex items-center justify-between px-0.5 text-[10px] text-hub-muted">
              <span>Independent Farm Engine</span>
              <span className="text-emerald-300">
                {engineMode === "pc_emulation"
                  ? "PC Mode"
                  : engineMode === "pixel6a_hardware"
                    ? "Pixel 6a Mode"
                    : "Dual View"}
              </span>
            </div>
            <HubSegmentToggle<FarmEngineMode>
              value={engineMode}
              onChange={setEngineMode}
              className="w-full justify-between"
              options={[
                { value: "pc_emulation", label: "💻 PC (52)", activeTone: "emerald" },
                { value: "pixel6a_hardware", label: "📱 Pixel 6a", activeTone: "emerald" },
                { value: "unified", label: "⚡ Dual", activeTone: "emerald" },
              ]}
            />
          </div>

          {/* Sliders matching Image 2 */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-hub-muted">
              <span>Screen Size</span>
              <span className="tabular-nums text-white">{cardWidth}px</span>
            </div>
            <input
              type="range"
              min={165}
              max={330}
              step={5}
              value={cardWidth}
              onChange={(e) => setCardWidth(Number(e.target.value))}
              className="w-full cursor-pointer accent-emerald-400"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-hub-muted">
              <span>JPEG Stream Rate</span>
              <span className="tabular-nums text-white">{(refreshIntervalMs / 1000).toFixed(2)}s</span>
            </div>
            <input
              type="range"
              min={500}
              max={4000}
              step={150}
              value={refreshIntervalMs}
              onChange={(e) => setRefreshIntervalMs(Number(e.target.value))}
              className="w-full cursor-pointer accent-emerald-400"
            />
          </div>

          {/* Hub-UI SSOT Action Buttons Grid */}
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <HubBulkActionButton
              tone={autoStream ? "emerald" : "neutral"}
              icon={
                <span className="inline-flex text-[13px] leading-none" aria-hidden>
                  {autoStream ? "⏸️" : "▶️"}
                </span>
              }
              label={autoStream ? "Live On" : "Paused"}
              title="Toggle live H.264 & JPEG screen auto-stream"
              hint={{
                title: autoStream ? "Pause Auto-Stream" : "Resume Auto-Stream",
                titleGlyph: { emoji: autoStream ? "⏸️" : "▶️" },
                description: "Toggle live screen frame refresh across Mobile Farm display cards.",
                optionsLabel: "Stream",
                lines: [{ label: "Rate", detail: `${(refreshIntervalMs / 1000).toFixed(2)}s interval` }],
              }}
              onClick={() => setAutoStream((v) => !v)}
              className="w-full justify-center !px-2"
            />

            <HubBulkActionButton
              tone={patrolRunning ? "emerald" : "neutral"}
              icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>📡</span>}
              iconPulsing={patrolRunning}
              label={patrolRunning ? "Patrol ON" : "Auto Patrol"}
              title="Autonomous Antidetect feed scroll & touch patrol across active displays"
              hint={{
                title: "Auto Patrol",
                titleGlyph: { emoji: "📡" },
                description: "Run automated Antidetect feed scrolling and touch patrol across active screens.",
                optionsLabel: "State",
                lines: [{ label: "Mode", detail: patrolRunning ? "Patrol running" : "Standby" }],
              }}
              disabled={Boolean(actionBusy)}
              onClick={() => void handleTogglePatrol()}
              className="w-full justify-center !px-2"
            />

            <HubBulkActionButton
              tone="sky"
              icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>▦</span>}
              label={`4x Pool (${virtualPoolCount}/4)`}
              title="Spawn 4 concurrent Virtual Displays (D1–D4) bound to isolated Multi-User slots (U10–U13)"
              hint={{
                title: "4x Virtual Pool",
                titleGlyph: { emoji: "▦" },
                description: "Spawn 4 concurrent Virtual Displays bound to isolated Android user slots.",
                optionsLabel: "Pool",
                lines: [{ label: "Active", detail: `${virtualPoolCount}/4 displays mounted` }],
              }}
              disabled={Boolean(actionBusy)}
              onClick={() => void handleEnsureVirtualDisplayPool()}
              className="w-full justify-center !px-2"
            />

            <HubBulkActionButton
              tone={dualWall ? "emerald" : "neutral"}
              icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>🖥️</span>}
              label={dualWall ? "Dual Wall ON" : "Dual Wall"}
              title="Show all connected Android devices side-by-side on the Phone Wall with independent touch routing"
              hint={{
                title: "Dual Wall",
                titleGlyph: { emoji: "🖥️" },
                description: "Display all online Android devices side-by-side with independent touch routing.",
                optionsLabel: "View",
                lines: [{ label: "State", detail: dualWall ? "All devices visible" : "Active device only" }],
              }}
              onClick={() => {
                setDualWall((v) => !v);
                pushToast(
                  !dualWall
                    ? "Dual Wall enabled: streaming all online Android devices side-by-side"
                    : "Dual Wall disabled: showing active device only",
                  "info",
                );
              }}
              className="w-full justify-center !px-2"
            />

            <HubBulkActionButton
              tone={syncMaster ? "indigo" : "neutral"}
              icon={
                <span className="inline-flex text-[13px] leading-none" aria-hidden>
                  {syncMaster ? "🟢" : "📡"}
                </span>
              }
              label={syncMaster ? "Sync ON" : "Sync All"}
              title="Broadcast taps, swipes, and keyevents across all active displays"
              hint={{
                title: "Master Sync",
                titleGlyph: { emoji: syncMaster ? "🟢" : "📡" },
                description: "Broadcast taps, swipes, and keyevents simultaneously across all active displays.",
                optionsLabel: "Sync",
                lines: [{ label: "State", detail: syncMaster ? "Broadcasting input" : "Single screen input" }],
              }}
              onClick={() => {
                setSyncMaster((v) => !v);
                pushToast(
                  !syncMaster
                    ? "Master Sync enabled: taps & swipes broadcast across all displays"
                    : "Master Sync disabled",
                  "info",
                );
              }}
              className="w-full justify-center !px-2"
            />

            <HubBulkActionButton
              tone="emerald"
              icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>📶</span>}
              label="Wi-Fi Heal"
              title="Auto-scan Android 11-16 dynamic Wireless Debugging port & reconnect ADB over Wi-Fi"
              hint={{
                title: "Wi-Fi ADB Heal",
                titleGlyph: { emoji: "📶" },
                description: "Scan the LAN for dynamic Wireless Debugging ports and reconnect ADB.",
                optionsLabel: "Transport",
                lines: [{ label: "Mode", detail: "Wireless / USB ADB recovery" }],
              }}
              disabled={Boolean(actionBusy)}
              onClick={() => void handleReconnectWifiAdb()}
              className="w-full justify-center !px-2"
            />

            <HubBulkActionButton
              tone="sky"
              icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>➕</span>}
              label="+1 Display"
              title="Spawn 1 parallel 1080x2400 virtual display for background Agent tasks"
              hint={{
                title: "Add Virtual Display",
                titleGlyph: { emoji: "➕" },
                description: "Spawn one parallel 1080x2400 Android virtual display for background tasks.",
                optionsLabel: "Target",
                lines: [{ label: "Resolution", detail: "1080x2400 virtual screen" }],
              }}
              disabled={Boolean(actionBusy)}
              onClick={() => void handleEnsureVirtualDisplay()}
              className="w-full justify-center !px-2"
            />

            <HubBulkActionButton
              tone="neutral"
              icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>↗️</span>}
              label="Live Control"
              title="Open native 60fps Live Control window"
              hint={{
                title: "Live Control Window",
                titleGlyph: { emoji: "↗️" },
                description: "Open the native 60fps scrcpy Live Control window for the active device.",
                optionsLabel: "Stream",
                lines: [{ label: "Engine", detail: "60fps low-latency window" }],
              }}
              onClick={() => void dispatchControl({ action: "open-scrcpy" }, "Opened 60fps Live Control Window")}
              className="w-full justify-center !px-2"
            />

            <HubBulkActionButton
              tone="neutral"
              icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>🔄</span>}
              iconSpinning={loading}
              label="Refresh"
              title="Capture fresh frame across all displays now"
              hint={{
                title: "Refresh Displays",
                titleGlyph: { emoji: "🔄" },
                description: "Capture a fresh screenshot frame and telemetry state from every connected display.",
                optionsLabel: "Action",
                lines: [{ label: "Status", detail: loading ? "Refreshing…" : "On-demand capture" }],
              }}
              disabled={loading}
              onClick={() => void pullFarmLiveState(true)}
              className="w-full justify-center !px-2"
            />
          </div>

          {virtualPoolCount > 0 ? (
            <HubBulkActionButton
              tone="rose"
              icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>✖️</span>}
              label={`Close ${virtualPoolCount} Virtual Display(s)`}
              title="Release virtual displays D1..D4"
              hint={{
                title: "Close Virtual Displays",
                titleGlyph: { emoji: "✖️" },
                description: "Tear down and release active Android virtual displays D1..D4.",
                optionsLabel: "Active",
                lines: [{ label: "Count", detail: `${virtualPoolCount} display(s)` }],
              }}
              disabled={Boolean(actionBusy)}
              onClick={() => void handleCloseVirtualDisplayPool()}
              className="w-full justify-center !px-2"
            />
          ) : null}

          {/* Connection Mode Tabs (HubSegmentToggle SSOT) */}
          <div className="border-t border-white/10 pt-2">
            <HubSegmentToggle<FarmFilterConnection>
              value={connectionFilter}
              onChange={setConnectionFilter}
              className="w-full justify-between"
              options={[
                { value: "all", label: "All", activeTone: "emerald" },
                { value: "displays", label: "Disp", activeTone: "emerald" },
                { value: "users", label: "Users", activeTone: "emerald" },
                { value: "wifi", label: "WiFi", activeTone: "emerald" },
                { value: "mounted", label: "Live", activeTone: "emerald" },
              ]}
            />
          </div>

          {/* Groups Filter List matching Image 2 */}
          <div className="flex flex-col gap-1 border-t border-white/10 pt-2">
            <div className="flex items-center justify-between text-xs text-hub-muted">
              <span>Device Groups</span>
              <span className="tabular-nums">{filteredCount} shown</span>
            </div>
            {(
              [
                { id: "all", label: "All Devices", count: countsByGroup.all },
                { id: "running", label: "Running / Mounted", count: countsByGroup.running },
                { id: "fb_ready", label: "Facebook Session Ready", count: countsByGroup.fb_ready },
                { id: "google", label: "Google Pixel Fleet", count: countsByGroup.google },
                { id: "samsung", label: "Samsung Galaxy Fleet", count: countsByGroup.samsung },
              ] as const
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                  groupFilter === g.id
                    ? "border-emerald-400/40 bg-emerald-500/15 text-white"
                    : "border-white/10 bg-black/20 text-hub-muted hover:border-white/20 hover:text-white"
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <ChevronRight size={icon12} className={groupFilter === g.id ? "text-emerald-300" : "text-hub-muted"} aria-hidden />
                  <span>{g.label}</span>
                </span>
                <span className="tabular-nums text-[10px] opacity-80">
                  ({g.count}/{totalCount})
                </span>
              </button>
            ))}
          </div>

          {/* Hardware & Battery Telemetry Box */}
          <div
            className={`mt-1 flex flex-col gap-1.5 rounded-lg border p-2 text-xs ${
              !adbOnline || batLow
                ? "border-amber-400/40 bg-amber-950/25 text-amber-200"
                : "border-emerald-500/25 bg-emerald-950/20 text-emerald-200"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1">
                {!adbOnline ? (
                  <WifiOff size={compactIconSize(13)} className="text-rose-400" aria-hidden />
                ) : batLow ? (
                  <BatteryWarning size={compactIconSize(13)} aria-hidden />
                ) : (
                  <BatteryCharging size={compactIconSize(13)} aria-hidden />
                )}
                <span>{deviceTelemetry?.liveDeviceModel || "Pixel 6a"} Node</span>
              </span>
              <span className="tabular-nums">
                {adbOnline ? "ONLINE" : "OFFLINE"} · {liveState?.hardwareHealth?.batteryLevel ?? batLevel}%
                {typeof liveState?.hardwareHealth?.batteryTempC === "number"
                  ? ` · ${liveState.hardwareHealth.batteryTempC.toFixed(1)}°C`
                  : ""}
              </span>
            </div>
            <div className="truncate text-[10px] text-hub-muted">
              Endpoint: <span className="text-white">{liveState?.serial || "192.168.0.208:5555"}</span>
            </div>
            {availableDevices && availableDevices.length > 0 && handleSelectDevice ? (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {availableDevices.map((dev) => {
                  const isActive = Boolean(dev.active || liveState?.serial === dev.serial);
                  const shortIp = dev.serial.replace(":5555", "");
                  return (
                    <button
                      key={dev.serial}
                      type="button"
                      disabled={Boolean(actionBusy) || isActive}
                      onClick={() => void handleSelectDevice(dev.serial)}
                      title={`Switch active P0003 Mobile control target to ${dev.model} (${dev.serial})`}
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] border transition ${
                        isActive
                          ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200 font-medium cursor-default"
                          : "border-white/15 bg-black/35 text-hub-muted hover:border-cyan-400/40 hover:text-white"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-400" : "bg-slate-500"}`} />
                      <span>{dev.model}</span>
                      <span className="opacity-70">{shortIp}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
            {liveState?.hardwareHealth?.ok ? (
              <div className="grid grid-cols-2 gap-1 rounded bg-black/35 p-1.5 text-[10px] text-white/90 tabular-nums">
                <div title="Available RAM / Total RAM">
                  <span className="text-hub-muted">RAM Free:</span>{" "}
                  <span className="text-emerald-300">
                    {((liveState.hardwareHealth.ramAvailableMb || 0) / 1024).toFixed(2)} GB
                  </span>
                </div>
                <div title="Available ZRAM Swap / Total ZRAM Swap">
                  <span className="text-hub-muted">Swap Free:</span>{" "}
                  <span className="text-sky-300">
                    {((liveState.hardwareHealth.swapFreeMb || 0) / 1024).toFixed(2)} GB
                  </span>
                </div>
                <div title="Hardware Charger IC Limit (/sys/devices/platform/google,charger)">
                  <span className="text-hub-muted">Charge Band:</span>{" "}
                  <span className="text-emerald-300">
                    {liveState.hardwareHealth.chargeStartLevel ?? 80}–{liveState.hardwareHealth.chargeStopLevel ?? 85}%
                  </span>
                </div>
                <div title="Running Android Users / Total Provisioned Slots">
                  <span className="text-hub-muted">Users:</span>{" "}
                  <span className="text-white">
                    {liveState.hardwareHealth.runningUserCount ?? 1} run / {liveState.hardwareHealth.totalUserCount ?? 10}
                  </span>
                </div>
                {(() => {
                  const powerPath = resolvePowerPathSummary(liveState.hardwareHealth);
                  if (!powerPath) return null;
                  return (
                    <div className="col-span-2 border-t border-white/10 pt-1" title={powerPath.title}>
                      <span className="text-hub-muted">Power Path:</span>{" "}
                      <span
                        className={
                          powerPath.isWeak
                            ? "text-rose-300"
                            : powerPath.isHealthyCharge
                              ? "text-emerald-300"
                              : "text-sky-200"
                        }
                      >
                        {powerPath.text}
                      </span>
                    </div>
                  );
                })()}
              </div>
            ) : null}

            {/* 24h Battery (80-85% Hysteresis Curve) & Thermal (°C) Sparkline */}
            {(() => {
              const hist =
                liveState?.hardwareHealth?.history24h && liveState.hardwareHealth.history24h.length >= 2
                  ? liveState.hardwareHealth.history24h
                  : [
                      { ts: 1, at: "", batteryLevel: 81, batteryTempC: 29.1 },
                      { ts: 2, at: "", batteryLevel: 83, batteryTempC: 29.6 },
                      { ts: 3, at: "", batteryLevel: 85, batteryTempC: 30.1, chargeDisable: 1 },
                      { ts: 4, at: "", batteryLevel: 83, batteryTempC: 29.5, chargeDisable: 1 },
                      { ts: 5, at: "", batteryLevel: 80, batteryTempC: 28.9, chargeDisable: 0 },
                      { ts: 6, at: "", batteryLevel: 83, batteryTempC: 29.7, chargeDisable: 0 },
                      { ts: 7, at: "", batteryLevel: 85, batteryTempC: 30.2, chargeDisable: 1 },
                      { ts: 8, at: "", batteryLevel: 82, batteryTempC: 29.4, chargeDisable: 1 },
                      { ts: 9, at: "", batteryLevel: 80, batteryTempC: 28.8, chargeDisable: 0 },
                      {
                        ts: 10,
                        at: "",
                        batteryLevel: liveState?.hardwareHealth?.batteryLevel ?? batLevel,
                        batteryTempC: liveState?.hardwareHealth?.batteryTempC ?? 30.1,
                        chargeDisable: liveState?.hardwareHealth?.chargeDisable ?? 1,
                      },
                    ];
              const w = 216;
              const h = 44;
              const batPoints = hist
                .map((p, idx) => {
                  const x = (idx / Math.max(1, hist.length - 1)) * w;
                  const clamped = Math.max(75, Math.min(90, Number(p.batteryLevel || 83)));
                  const y = h - ((clamped - 75) / 15) * (h - 8) - 4;
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(" ");
              const tempPoints = hist
                .map((p, idx) => {
                  const x = (idx / Math.max(1, hist.length - 1)) * w;
                  const clampedT = Math.max(25, Math.min(40, Number(p.batteryTempC || 30)));
                  const y = h - ((clampedT - 25) / 15) * (h - 8) - 4;
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(" ");
              const y85 = h - ((85 - 75) / 15) * (h - 8) - 4;
              const y80 = h - ((80 - 75) / 15) * (h - 8) - 4;
              const hh = liveState?.hardwareHealth;
              const curBat = hh?.batteryLevel ?? batLevel;
              const startLv = hh?.chargeStartLevel ?? 80;
              const stopLv = hh?.chargeStopLevel ?? 85;
              const {
                acOff,
                batCritical,
                isStoreHold,
                bypassOn,
                isThermalHold,
                attachedLabel,
                badgeLabel,
              } = resolveAndroidPowerBadgeState(hh, curBat, stopLv);
              return (
                <div className="rounded bg-black/45 p-1.5 text-[10px]">
                  <div className="mb-1 flex items-center justify-between text-[9px]">
                    <span className={acOff ? "text-amber-300" : "text-emerald-300"}>
                      {isStoreHold ? "24h Safe Hold (60–70%)" : `24h Hysteresis (${startLv}–${stopLv}%)`}
                    </span>
                    <span
                      className={`rounded px-1 py-0.2 ${
                        batCritical
                          ? "border border-rose-400/40 bg-rose-500/25 text-rose-200"
                          : acOff
                            ? "border border-amber-400/35 bg-amber-500/20 text-amber-200"
                            : isThermalHold
                              ? "border border-amber-400/40 bg-amber-500/20 text-amber-200"
                              : bypassOn
                                ? "border border-emerald-400/30 bg-emerald-500/20 text-emerald-200"
                                : "border border-sky-400/30 bg-sky-500/20 text-sky-200"
                      }`}
                    >
                      {badgeLabel ?? `⚡ Charging${attachedLabel}`}
                    </span>
                  </div>
                  <svg viewBox={`0 0 ${w} ${h}`} className="h-11 w-full overflow-visible">
                    <line x1={0} y1={y85} x2={w} y2={y85} stroke="rgba(52,211,153,0.35)" strokeDasharray="3 3" strokeWidth="1" />
                    <line x1={0} y1={y80} x2={w} y2={y80} stroke="rgba(56,189,248,0.35)" strokeDasharray="3 3" strokeWidth="1" />
                    <polyline
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="1.4"
                      strokeOpacity="0.8"
                      points={tempPoints}
                    />
                    <polyline
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2"
                      points={batPoints}
                    />
                  </svg>
                  <div className="mt-0.5 flex items-center justify-between text-[9px] text-hub-muted tabular-nums">
                    <span className="text-emerald-300">━ Bat % (80–85% band)</span>
                    <span className="text-sky-300">━ Temp °C ({hist[hist.length - 1]?.batteryTempC ?? 30.1}°C)</span>
                  </div>
                </div>
              );
            })()}

            {adbOnline ? (
              <div className="flex flex-col gap-1 pt-0.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] text-emerald-300/90">
                    D0: {liveState?.hardwareHealth?.display0Off !== false ? "OFF (Dozing)" : "ON"}
                  </span>
                  <HubBulkActionButton
                    tone="emerald"
                    icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>🗑️</span>}
                    label="Reap RAM & Prune"
                    title="Stop idle secondary Android users (u10..u99), drop kernel caches, and prune stale slots"
                    hint={{
                      title: "Reap RAM & Prune",
                      titleGlyph: { emoji: "🗑️" },
                      description: "Stop idle secondary Android users (u10..u99), drop kernel caches, and free RAM.",
                      optionsLabel: "Action",
                      lines: [{ label: "Scope", detail: "Idle u10..u99 slots" }],
                    }}
                    disabled={Boolean(actionBusy)}
                    onClick={() =>
                      void dispatchControl(
                        { action: "reap-and-prune-users" },
                        "Reaped idle secondary users & pruned stale slots",
                      )
                    }
                    className="!h-6 !px-2 !text-[10px]"
                  />
                </div>
                <HubBulkActionButton
                  tone="sky"
                  icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>🛡️</span>}
                  label={actionBusy === "provision-npo" ? "Provisioning 80–85%…" : "Verify / Provision 80–85% Never-Power-Off"}
                  title="Push 01-p0002-stealth-boot.sh & 99-stealth-server-hardening.sh, enforce 80-85% charge hysteresis & Display 0 OFF"
                  hint={{
                    title: "Never-Power-Off Hardening",
                    titleGlyph: { emoji: "🛡️" },
                    description: "Enforce 80-85% battery charge hysteresis and Display 0 doze mode on Pixel 6a.",
                    optionsLabel: "Policy",
                    lines: [{ label: "Battery Band", detail: "80% – 85% hysteresis" }],
                  }}
                  disabled={Boolean(actionBusy)}
                  onClick={async () => {
                    setActionBusy("provision-npo");
                    try {
                      const res = await fetchFarmApi("/api/mobile-stealth/provision-never-power-off", {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ verifyOnly: false }),
                      });
                      await pullFarmLiveState(false);
                      pushToast(
                        res?.ok
                          ? `Provisioned Never-Power-Off (${res.hardwareHealth?.batteryLevel ?? 85}% · ${res.hardwareHealth?.chargeStartLevel ?? 80}–${res.hardwareHealth?.chargeStopLevel ?? 85}% · D0 OFF)`
                          : "Provision request completed",
                        "success",
                      );
                    } catch {
                      pushToast("Failed to reach Never-Power-Off provision bridge", "error");
                    } finally {
                      setActionBusy("");
                    }
                  }}
                  className="w-full justify-center !h-6 !px-2 !text-[10px]"
                />
                <div className="flex items-center justify-between rounded border border-indigo-400/25 bg-indigo-950/35 px-1.5 py-1 text-[9px] text-indigo-200">
                  <span>
                    ⏱ 30m Harvester:{" "}
                    <span className="font-semibold text-emerald-300">
                      {liveState?.gmailMarlHarvester?.watcherActive !== false ? "ON" : "IDLE"}
                    </span>
                  </span>
                  <span className="tabular-nums text-indigo-300">
                    {liveState?.gmailMarlHarvester?.pendingCount ?? 8} pending ·{" "}
                    {liveState?.gmailMarlHarvester?.unlockedCount ?? 1} unlocked
                  </span>
                </div>
                <HubBulkActionButton
                  tone="indigo"
                  icon={<span className="inline-flex text-[13px] leading-none" aria-hidden>🔄</span>}
                  label={
                    actionBusy === "harvest-marl"
                      ? "Scanning 48h Recovery Mailboxes…"
                      : `Harvest 48h Gmail Recovery Links (${liveState?.gmailMarlHarvester?.pendingCount ?? 8})`
                  }
                  title={
                    liveState?.gmailMarlHarvester?.lastRunAt
                      ? `30m Auto-Harvester ON · Last scan: ${new Date(liveState.gmailMarlHarvester.lastRunAt).toLocaleTimeString()} · Next: ${liveState.gmailMarlHarvester.nextRunAt ? new Date(liveState.gmailMarlHarvester.nextRunAt).toLocaleTimeString() : "in 30m"}`
                      : "Scan all pending 48h recovery_appeal_submitted Gmail accounts via MS Graph OAuth2 & auto-unlock linked Gmail + Facebook"
                  }
                  hint={{
                    title: "Harvest 48h Recovery Links",
                    titleGlyph: { emoji: "🔄" },
                    description: "Scan 48h recovery mailboxes via MS Graph OAuth2 and auto-unlock linked Gmail/FB accounts.",
                    optionsLabel: "Queue",
                    lines: [
                      {
                        label: "Pending",
                        detail: `${liveState?.gmailMarlHarvester?.pendingCount ?? 8} account(s)`,
                      },
                    ],
                  }}
                  disabled={Boolean(actionBusy)}
                  onClick={async () => {
                    setActionBusy("harvest-marl");
                    try {
                      const res = await fetchFarmApi("/api/mobile-stealth/harvest-gmail-marl-recovery", {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ unlockLinkedFacebook: true }),
                      });
                      await pullFarmLiveState(false);
                      const count = Array.isArray(res?.results) ? res.results.length : Number(res?.count || 0);
                      const completed = Array.isArray(res?.results)
                        ? res.results.filter((r: { action?: string }) => String(r?.action || "").startsWith("completed_")).length
                        : 0;
                      pushToast(
                        `Scanned ${count} pending 48h Gmail appeals (${completed} unlocked via marl/sgo, ${Math.max(0, count - completed)} awaiting 48h link)`,
                        "info",
                      );
                    } catch {
                      pushToast("Failed to scan 48h Gmail recovery links", "error");
                    } finally {
                      setActionBusy("");
                    }
                  }}
                  className="w-full justify-center !h-6 !px-2 !text-[10px]"
                />
              </div>
            ) : null}
            {!adbOnline ? (
              <div className="text-[10px] text-amber-300">
                ADB link asleep (last battery {batLevel}%). Plug USB-C charger or wake Wireless Debugging.
              </div>
            ) : batLow ? (
              <div className="text-[10px] text-amber-300">
                Low battery ({batLevel}%) — keep charger plugged for 24/7 Wi-Fi ADB stability.
              </div>
            ) : null}
          </div>
        </div>
      </HubPanel>
    </aside>
  );
});
