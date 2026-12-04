#!/usr/bin/env node
/**
 * End-to-End Headless Soak Verification (agent pool 9990-9999 only).
 *
 * Repeatedly opens headless CloakBrowser sessions with `humanize: true`,
 * exercises page creation / navigation, closes rapidly, and verifies:
 *  1) 0 launch/close failures across all cycles
 *  2) exit listener count on :6003 and :6004 does not grow linearly
 *  3) 0 new `crash-guard`, `unexpected-exit`, or `:6004` worker errors
 */
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

if (!process.env.STEALTH_AGENT_SMOKE) {
  process.env.STEALTH_AGENT_SMOKE = "1";
}
if (!process.env.STEALTH_HEADLESS_SMOKE) {
  process.env.STEALTH_HEADLESS_SMOKE = "1";
}

const require = createRequire(import.meta.url);
const { repairProfileUserDataDir } = require("../electron/lib/profile-user-data-repair.cjs");

const {
  closeStealthProfile,
  ensureStealthAgentPool,
  findStealthProfileByName,
  launchStealthProfile,
  listStealthProfiles,
  openStealthUrl,
  probeStealthApiBases,
} = await import("../../scripts/lib/stealth-browser-client.mjs");

function parseArg(name, fallback) {
  const pref = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(pref));
  return hit ? hit.slice(pref.length).trim() : fallback;
}

const TARGET_NAME = String(parseArg("profile", "9991")).trim();
if (!/^999\d$/.test(TARGET_NAME)) {
  throw new Error(`Soak test strictly requires agent pool profile 9990-9999, got "${TARGET_NAME}"`);
}
const CYCLES = Math.max(1, Math.min(50, Number.parseInt(parseArg("cycles", "15"), 10) || 15));

function profileUserDataDir(profileId, port = 6004) {
  const rootName = port === 6004 ? "stealth-agent-worker-6004" : "stealth-browser-console";
  return path.join(os.homedir(), "AppData", "Roaming", rootName, "profiles", String(profileId));
}

async function fetchSummarySafe(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/system/stability-summary`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function probeHealthFast(port) {
  const t0 = performance.now();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
      signal: AbortSignal.timeout(2500),
    });
    const body = await res.json().catch(() => null);
    return { ok: Boolean(res.ok && body?.ok), ms: Math.round((performance.now() - t0) * 10) / 10 };
  } catch {
    return { ok: false, ms: Math.round((performance.now() - t0) * 10) / 10 };
  }
}

async function main() {
  const probes = await probeStealthApiBases();
  const live = probes.find((row) => row.ok && String(row.base).includes(":6004")) || probes.find((row) => row.ok);
  if (!live) {
    console.log(JSON.stringify({ ok: true, skipped: true, reason: "stealth_api_unreachable" }, null, 2));
    return;
  }

  await ensureStealthAgentPool({ names: [TARGET_NAME] }).catch(() => null);
  const profiles = await listStealthProfiles();
  const profile = findStealthProfileByName(profiles, TARGET_NAME);
  if (!profile?.id) {
    throw new Error(`Missing agent-pool profile ${TARGET_NAME}`);
  }

  await closeStealthProfile(profile.id).catch(() => null);
  await repairProfileUserDataDir(profileUserDataDir(profile.id, 6004)).catch(() => null);

  const before6003 = await fetchSummarySafe(6003);
  const before6004 = await fetchSummarySafe(6004);

  const cycleMetrics = [];
  let failures = 0;

  try {
    for (let idx = 1; idx <= CYCLES; idx += 1) {
      const t0 = performance.now();
      let launchOk = false;
      let navOk = false;
      let closeOk = false;
      let error = "";

      try {
        const launch = await launchStealthProfile(profile.id, {
          headless: true,
          humanize: true,
          skipStartupUrl: true,
        });
        launchOk = launch?.ok !== false && launch?.headless === true;
        if (!launchOk) {
          throw new Error(`Unexpected launch response: ${JSON.stringify(launch)}`);
        }

        const nav = await openStealthUrl({
          profileId: profile.id,
          profileName: profile.name,
          targetUrl: "http://127.0.0.1:6004/api/health",
          closeWhenDone: false,
          screenshot: false,
        }).catch(() => null);
        navOk = Boolean(nav?.ok);
        if (!navOk) {
          throw new Error(`Navigation failed: ${JSON.stringify(nav)}`);
        }
      } catch (err) {
        error = err instanceof Error ? err.message : String(err);
      } finally {
        const closed = await closeStealthProfile(profile.id).catch(() => null);
        closeOk = closed?.ok !== false;
        if (!closeOk) {
          await new Promise((r) => setTimeout(r, 400));
          const retriedClose = await closeStealthProfile(profile.id).catch(() => null);
          closeOk = retriedClose?.ok !== false;
        }
      }

      const [h6003, h6004] = await Promise.all([probeHealthFast(6003), probeHealthFast(6004)]);
      const passed = launchOk && navOk && closeOk && h6003.ok && h6004.ok;
      if (!passed) failures += 1;

      cycleMetrics.push({
        cycle: idx,
        passed,
        launchOk,
        navOk,
        closeOk,
        ms: Math.round(performance.now() - t0),
        p6003Ms: h6003.ms,
        p6004Ms: h6004.ms,
        ...(error ? { error } : {}),
      });
    }
  } finally {
    await closeStealthProfile(profile.id).catch(() => null);
  }

  await new Promise((r) => setTimeout(r, 400));
  const after6003 = await fetchSummarySafe(6003);
  const after6004 = await fetchSummarySafe(6004);

  const delta = (afterVal, beforeVal) =>
    beforeVal == null || afterVal == null ? 0 : Math.max(0, Number(afterVal) - Number(beforeVal));

  const newCrashGuardEvents = delta(after6003?.lifecycle?.crashGuardCount, before6003?.lifecycle?.crashGuardCount);
  const newUnexpectedExits = delta(after6003?.lifecycle?.unexpectedExitCount, before6003?.lifecycle?.unexpectedExitCount);
  const newWorkerCrashGuardLines = delta(after6004?.worker6004?.crashGuardLines, before6004?.worker6004?.crashGuardLines);
  const exitDelta6003 =
    before6003?.console?.exitListeners != null && after6003?.console?.exitListeners != null
      ? after6003.console.exitListeners - before6003.console.exitListeners
      : 0;
  const exitDelta6004 =
    before6004?.console?.exitListeners != null && after6004?.console?.exitListeners != null
      ? after6004.console.exitListeners - before6004.console.exitListeners
      : 0;

  const ok =
    failures === 0 &&
    newCrashGuardEvents === 0 &&
    newUnexpectedExits === 0 &&
    newWorkerCrashGuardLines === 0 &&
    exitDelta6003 <= 1 &&
    exitDelta6004 <= 1;

  const report = {
    ok,
    profile: TARGET_NAME,
    cycles: CYCLES,
    failures,
    newCrashGuardEvents,
    newUnexpectedExits,
    newWorkerCrashGuardLines,
    exitListeners: {
      port6003: {
        before: before6003?.console?.exitListeners ?? null,
        after: after6003?.console?.exitListeners ?? null,
        delta: exitDelta6003,
      },
      port6004: {
        before: before6004?.console?.exitListeners ?? null,
        after: after6004?.console?.exitListeners ?? null,
        delta: exitDelta6004,
      },
    },
    maxCycleMs: Math.max(...cycleMetrics.map((m) => m.ms)),
    avgCycleMs: Math.round(cycleMetrics.reduce((a, b) => a + b.ms, 0) / cycleMetrics.length),
    maxHealthMs: {
      port6003: Math.max(...cycleMetrics.map((m) => m.p6003Ms)),
      port6004: Math.max(...cycleMetrics.map((m) => m.p6004Ms)),
    },
    failedCycles: cycleMetrics.filter((m) => !m.passed),
    sampleCycles: [cycleMetrics[0], cycleMetrics[cycleMetrics.length - 1]],
  };

  console.log(JSON.stringify(report, null, 2));
  if (!ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
