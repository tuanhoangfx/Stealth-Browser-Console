import { Zap } from "lucide-react";
import { describe, expect, it } from "vitest";
import { buildProfileFiltersFromStats } from "./profile-filters";
import { buildHeadlessKpiHintK1, buildProfileKpiItems, buildRunningKpiHintK1 } from "./profile-kpi-items";

describe("buildProfileKpiItems", () => {
  it("maps profile KPI numbers to 8 SSOT strip tiles with pref keys", () => {
    const items = buildProfileKpiItems({
      total: 100,
      createToday: 4,
      createWeek: 12,
      updateToday: 25,
      ready: 90,
      running: 5,
      headless: 3,
      failed: 2,
    });
    expect(items.map((item) => item.prefKey)).toEqual([
      "total",
      "create_today",
      "create_week",
      "update_today",
      "running",
      "headless",
      "ready",
      "failed",
    ]);
    expect(items[0]).toMatchObject({ label: "Profiles", value: 100, tone: "indigo", emojiGlyph: "📡" });
    expect(items[1]).toMatchObject({ label: "Create Today", value: 4, tone: "sky", emojiGlyph: "📅" });
    expect(items[2]).toMatchObject({ label: "Create This Week", value: 12, tone: "indigo", emojiGlyph: "🗓️" });
    expect(items[3]).toMatchObject({ label: "Update Today", value: 25, tone: "amber", emojiGlyph: "🔄" });
    expect(items[4]).toMatchObject({ label: "Running", value: 5, tone: "emerald", emojiGlyph: "▶️" });
    expect(items[5]).toMatchObject({ label: "Headless", value: 3, tone: "sky", emojiGlyph: "👻" });
    expect(items[6]).toMatchObject({ label: "Waiting", value: 90, tone: "amber", emojiGlyph: "⏳" });
    expect(items[7]).toMatchObject({ label: "Failed", value: 2, tone: "rose", emojiGlyph: "⚠️" });
  });

  it("attaches K1 grouped Daemon/Process tooltips on Headless and Waiting KPI tiles", () => {
    const items = buildProfileKpiItems(
      {
        total: 100,
        createToday: 1,
        createWeek: 2,
        updateToday: 3,
        ready: 2,
        running: 1,
        headless: 3,
        failed: 0,
      },
      {
        total: 100,
        closed: 94,
        opening: 0,
        running: 4,
        failed: 0,
        groupCounts: {},
        headlessReasons: {
          "0009": "💬 G1 Support (member@gmail.com) · Elapsed: 2m 10s",
          "0027": "💬 G1 Support (member@gmail.com) · Elapsed: 1m 05s",
          "9016": "Agent Smoke / Ephemeral Pool (9000–9999) · Elapsed: 18s",
        },
        waitingCodes: ["0001", "0003", "0050"],
        waitingReasons: {
          "0001": "Waiting for User Window to Close (agent:deferred-order-drain)",
          "0003": "Waiting for User Window to Close (agent:deferred-order-drain)",
          "0050": "Launching Headless (Waiting for browser slot)",
        },
      },
    );
    const headlessTile = items.find((i) => i.prefKey === "headless");
    const waitingTile = items.find((i) => i.prefKey === "ready");
    expect(headlessTile?.labelHint?.lines).toEqual([
      {
        emoji: "🤖",
        label: "💬 G1 Support (member@gmail.com) (2)",
        detail: "#0009 (2m 10s), #0027 (1m 05s)",
        actionKey: "0009 0027",
        actionLabel: "Filter directory to 💬 G1 Support (member@gmail.com) (2 profiles)",
        secondaryActionKey: JSON.stringify({
          daemon: "💬 G1 Support (member@gmail.com)",
          codes: ["0009", "0027"],
        }),
        secondaryActionLabel: "Stop headless sessions for 💬 G1 Support (member@gmail.com) (2 profiles)",
      },
      {
        emoji: "🤖",
        label: "Agent Smoke / Ephemeral Pool (9000–9999) (1)",
        detail: "#9016 (18s)",
        actionKey: "9016",
        actionLabel: "Filter directory to Agent Smoke / Ephemeral Pool (9000–9999) (1 profiles)",
        secondaryActionKey: JSON.stringify({
          daemon: "Agent Smoke / Ephemeral Pool (9000–9999)",
          codes: ["9016"],
        }),
        secondaryActionLabel: "Stop headless sessions for Agent Smoke / Ephemeral Pool (9000–9999) (1 profiles)",
      },
    ]);
    expect(waitingTile?.labelHint?.lines).toEqual([
      {
        emoji: "🔒",
        label: "User Headed Wait · Waiting for User Window to Close (agent:deferred-order-drain) (2)",
        detail: "#0001, #0003",
        actionKey: "0001 0003",
        actionLabel: "Filter directory to Waiting for User Window to Close (agent:deferred-order-drain) (2 profiles)",
        secondaryActionKey: "0001",
        secondaryActionLabel: "Boost #0001 to #1 priority",
        secondaryActionIcon: Zap,
        secondaryActionClassName: "text-amber-300 hover:text-amber-200",
      },
      {
        emoji: "⏳",
        label: "Queue · Launching Headless (Waiting for browser slot) (1)",
        detail: "#0050",
        actionKey: "0050",
        actionLabel: "Filter directory to Launching Headless (Waiting for browser slot) (1 profiles)",
        secondaryActionKey: "0050",
        secondaryActionLabel: "Boost #0050 to #1 priority",
        secondaryActionIcon: Zap,
        secondaryActionClassName: "text-amber-300 hover:text-amber-200",
      },
    ]);
  });

  it("builds Running KPI popover lines for active headed windows and cleans duplicate Queue labels", () => {
    const runningHint = buildRunningKpiHintK1(
      {
        total: 100,
        closed: 99,
        opening: 0,
        running: 1,
        failed: 0,
        groupCounts: {},
        headedRunningCodes: ["0135"],
        headedReasons: {
          "0135": "User Headed Session (Port 51234) · Elapsed: 3m 20s",
          "uuid-ignore": "User Headed Session (Port 51234) · Elapsed: 3m 20s",
        },
      },
      1,
    );
    expect(runningHint.title).toBe("Active Headed Sessions (1 Running)");
    expect(runningHint.lines).toEqual([
      {
        emoji: "🖥️",
        label: "User Headed Session (Port 51234) (1)",
        detail: "#0135 (3m 20s)",
        actionKey: "0135",
        actionLabel: "Filter directory to User Headed Session (Port 51234) (1 profiles)",
      },
    ]);
    const items = buildProfileKpiItems(
      { total: 100, ready: 3, running: 1, headless: 0, failed: 0 },
      {
        total: 100,
        closed: 99,
        opening: 0,
        running: 1,
        failed: 0,
        groupCounts: {},
        waitingCodes: ["0201", "0101", "0102"],
        waitingReasons: {
          "0201": "⏳ Queue (outlook-daemon1)",
          "0101": "⏳ Queue (run-scheduler)",
          "0102": "⏳ Queue (run-scheduler)",
        },
      },
    );
    const waitingLines = items.find((i) => i.prefKey === "ready")?.labelHint?.lines ?? [];
    expect(waitingLines.map((l) => l.label)).toEqual([
      "Queue · run-scheduler (2)",
      "Queue · outlook-daemon1 (1)",
    ]);
  });

  it("filters Headless popover entries by runningHeadlessCodes and reconciles popover title count", () => {
    const hint = buildHeadlessKpiHintK1(
      {
        total: 100,
        closed: 97,
        opening: 0,
        running: 2,
        failed: 0,
        groupCounts: {},
        headlessRunning: 2,
        runningHeadlessCodes: ["0032", "1113"],
        headlessReasons: {
          "0032": "Worker (p0006-flow-0032) · Elapsed: 10m",
          "1113": "Active Agent Lock (PID 28640) · Elapsed: 1m 51s",
          "9999": "Stale Unlisted Reason · Elapsed: 30m",
        },
      },
      3,
    );
    expect(hint.title).toBe("Active Headless Sessions (2 Running)");
    expect(hint.lines?.map((l) => l.label)).toEqual([
      "Worker (p0006-flow-0032) (1)",
      "Active Agent Lock (PID 28640) (1)",
    ]);
  });

  it("buildProfileFiltersFromStats uses stats.headlessRunning when runningHeadlessCount is omitted or 0", () => {
    const filters = buildProfileFiltersFromStats(
      [],
      {
        total: 1000,
        closed: 980,
        opening: 0,
        running: 18,
        failed: 2,
        headedRunning: 5,
        headlessRunning: 13,
        deferred: 4,
        groupCounts: {},
      },
    );
    const statusFilter = filters.find((f) => f.key === "status");
    const countsByValue = Object.fromEntries(statusFilter!.options.map((o) => [o.value, o.count]));
    expect(countsByValue.running).toBe(5);
    expect(countsByValue.headless).toBe(13);
    expect(countsByValue.waiting).toBe(4);
    expect(countsByValue.closed).toBe(980);
  });
});
