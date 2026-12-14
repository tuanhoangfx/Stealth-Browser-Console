"use strict";
/**
 * Multi-Domain Auto-Drainer for the unified P0003 Deferred User-Headed Queue SSOT.
 *
 * Maps every deferred `taskType` to its domain worker/handler (zero `unhandled_deferred_item`),
 * enforces per-domain PID + cooldown deduplication, and never touches `8000–8999` or
 * actively User-Headed (`headless: false`) profiles.
 */
const fs = require("node:fs");
const path = require("node:path");

const {
  TRANSIENT_GUARD_TASK_TYPES,
  completeDeferredItem,
  isCustomer8xxxProfileCode,
  normalizeQueueProfileCode,
  normalizeTaskType,
  readDeferredQueue,
} = require("./deferred-headed-queue-ssot.cjs");
const { extractProfileCode } = require("./profile-code.cjs");

const NODE_CUI_EXE = "E:\\Dev\\.tools\\node-v22\\node.exe";
const NODEW_EXE = "E:\\Dev\\.tools\\nodew.exe";
const SHIP_DIR = "E:\\Dev\\Tool\\.ship";
const DEFAULT_WORKER_LOCKS_DIR = path.join(SHIP_DIR, "worker-locks");
const DEFAULT_COOLDOWNS_PATH = path.join(SHIP_DIR, "deferred-drainer-cooldowns.json");
const SOCIAL_HUB_DATA_DIR = "E:\\Dev\\Tool\\P0002-Social-Hub\\data";

const PROTECTED_USER_APPEAL_CODES = new Set([59, 69, 120, 4220]);

function isProtectedUserRangeCode(code) {
  const clean = normalizeQueueProfileCode(code);
  const num = Number.parseInt(clean, 10);
  if (!Number.isFinite(num)) return false;
  return (num >= 1 && num <= 21) || PROTECTED_USER_APPEAL_CODES.has(num);
}

const DOMAIN_DISPATCH_TABLE = {
  antigravity_appeal: {
    taskTypes: new Set(["appeal-antigravity-tos", "reconcile-ag-appeal", "unlock-ag-validation"]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\appeal-antigravity-tos-fleet.mjs",
    buildArgs: () => ["--drain-deferred"],
    pidFile: path.join(SHIP_DIR, "appeal-antigravity-tos-drain.pid"),
    logFile: path.join(SHIP_DIR, "appeal-antigravity-tos-fleet.log"),
    callerId: "agent:deferred-ag-drain",
    cooldownMs: 120_000,
    skipProtectedUserCodes: true,
  },
  antigravity_cloud: {
    taskTypes: new Set(["reconcile-cloud-ag", "repair-youtube-api-key", "probe-ag"]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\reconcile-google-cloud-antigravity-fleet.mjs",
    buildArgs: (codes) => ["--daemon", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "reconcile-cloud-ag-drain.pid"),
    logFile: path.join(SHIP_DIR, "reconcile-cloud-ag-drain.log"),
    callerId: "agent:deferred-cloud-ag-drain",
    cooldownMs: 120_000,
    skipProtectedUserCodes: true,
  },
  gmail_recover_2fa: {
    taskTypes: new Set(["recover-gmail-2fa"]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\recover-and-standardize-gmail-after-headed.mjs",
    buildArgs: () => ["--drain-deferred"],
    pidFile: path.join(SHIP_DIR, "recover-gmail-2fa-drain.pid"),
    logFile: path.join(SHIP_DIR, "recover-gmail-2fa-drain.log"),
    callerId: "agent:deferred-gmail-recover-drain",
    cooldownMs: 60_000,
    skipProtectedUserCodes: true,
  },
  expired_orders: {
    taskTypes: new Set(["revoke-expired-order"]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\revoke-expired-action-orders.mjs",
    buildArgs: (codes) => [
      "--drain-deferred",
      ...(codes.length === 1 && /^\d{4}$/.test(codes[0]) ? [codes[0]] : []),
      ...(codes.length ? [`--codes=${codes.join(",")}`] : []),
      "--apply",
      "--telegram",
    ],
    pidFile: path.join(SOCIAL_HUB_DATA_DIR, "deferred-order-drain.pid"),
    logFile: path.join(SOCIAL_HUB_DATA_DIR, "deferred-order-drain.log"),
    callerId: "agent:deferred-order-drain",
    cooldownMs: 60_000,
  },
  outlook_2fa: {
    taskTypes: new Set(["outlook-2fa-pending", "autologin-outlook"]),
    scriptPath: "E:\\Dev\\Tool\\P0002-Social-Hub\\scripts\\run-outlook-2fa-pending-worker.mjs",
    buildArgs: (codes) => ["--drain-deferred", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "deferred-outlook-2fa-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-outlook-2fa-drain.log"),
    callerId: "agent:deferred-outlook-drain",
    cooldownMs: 90_000,
  },
  chatgpt_appeal: {
    taskTypes: new Set(["chatgpt-appeal-recheck", "autologin-chatgpt"]),
    scriptPath: "E:\\Dev\\Tool\\P0002-Social-Hub\\scripts\\run-chatgpt-appeal-recheck-worker.mjs",
    buildArgs: (codes) => ["--drain-deferred", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "deferred-chatgpt-appeal-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-chatgpt-appeal-drain.log"),
    callerId: "agent:deferred-chatgpt-drain",
    cooldownMs: 90_000,
  },
  elevenlabs_recovery: {
    taskTypes: new Set(["elevenlabs-password-recovery"]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\reset-elevenlabs-passwords.mjs",
    buildArgs: (codes) => ["--drain-deferred", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "deferred-elevenlabs-reset-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-elevenlabs-reset-drain.log"),
    callerId: "agent:deferred-elevenlabs-reset-drain",
    cooldownMs: 90_000,
  },
  elevenlabs_seed: {
    taskTypes: new Set(["elevenlabs-session-seed"]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\sweep-elevenlabs-login-and-plan.mjs",
    buildArgs: (codes) => ["--drain-deferred", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "deferred-elevenlabs-seed-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-elevenlabs-seed-drain.log"),
    callerId: "agent:deferred-elevenlabs-seed-drain",
    cooldownMs: 90_000,
  },
  vpn_verify: {
    taskTypes: new Set(["vpn-live-login-verify"]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\verify-nord-surfshark-stealth.mjs",
    buildArgs: (codes) => ["--drain-deferred", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "deferred-vpn-verify-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-vpn-verify-drain.log"),
    callerId: "agent:deferred-vpn-drain",
    cooldownMs: 120_000,
  },
  ai_prewarm: {
    taskTypes: new Set(["ai-service-prewarm"]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\prewarm-ai-service-profiles.mjs",
    buildArgs: (codes) => ["--drain-deferred", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "deferred-ai-prewarm-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-ai-prewarm-drain.log"),
    callerId: "agent:deferred-ai-prewarm-drain",
    cooldownMs: 90_000,
  },
  daemon4_relogin: {
    taskTypes: new Set([
      "gmail-totp-relogin",
      "autologin-gmail",
      "autologin-facebook",
      "autologin-claude",
      "autologin-service",
    ]),
    scriptPath: "E:\\Dev\\Tool\\P0002-Social-Hub\\scripts\\heal-gmail-totp-relogin-worker.mjs",
    buildArgs: (codes) => ["--drain-deferred", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "deferred-daemon4-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-daemon4-drain.log"),
    callerId: "agent:deferred-daemon4-drain",
    cooldownMs: 90_000,
    skipProtectedUserCodes: true,
  },
  g1_family_12m_appeal: {
    taskTypes: new Set([
      "g1_family_12m_appeal",
      "g1_probe_12m",
      "approve_gco_verify",
      "join_latest_family_invite",
    ]),
    scriptPath: "E:\\Dev\\Tool\\P0020-Data-Box\\scripts\\appeal-g1-family-12m-limit.mjs",
    buildArgs: (codes) => ["--drain-deferred", ...(codes.length ? [`--codes=${codes.join(",")}`] : [])],
    pidFile: path.join(SHIP_DIR, "deferred-g1-12m-appeal-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-g1-12m-appeal-drain.log"),
    callerId: "agent:deferred-g1-12m-drain",
    cooldownMs: 30_000,
  },
  ig_password_standardize: {
    taskTypes: new Set(["ig-recaptcha-headed"]),
    scriptPath: "E:\\Dev\\Tool\\P0002-Social-Hub\\scripts\\standardize-legacy-passwords-worker.mjs",
    buildArgs: (codes) => [
      "--drain-deferred",
      "--services",
      "instagram,threads",
      ...(codes.length ? [`--codes=${codes.join(",")}`] : []),
    ],
    pidFile: path.join(SHIP_DIR, "deferred-ig-standardize-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-ig-standardize-drain.log"),
    callerId: "agent:deferred-ig-standardize-drain",
    cooldownMs: 90_000,
    skipProtectedUserCodes: true,
  },
  fb_282_captcha_harvest: {
    taskTypes: new Set(["fb-captcha-headed"]),
    scriptPath: "E:\\Dev\\Tool\\P0002-Social-Hub\\scripts\\run-fb-282-harvest-batch.mjs",
    buildArgs: (codes) => [
      "--drain-deferred",
      ...(codes.length ? [`--codes=${codes.join(",")}`] : []),
      "--concurrency=2",
    ],
    pidFile: path.join(SHIP_DIR, "deferred-fb-282-harvest-drain.pid"),
    logFile: path.join(SHIP_DIR, "deferred-fb-282-harvest-drain.log"),
    callerId: "agent:deferred-fb-282-harvest-drain",
    cooldownMs: 90_000,
    skipProtectedUserCodes: true,
  },
};

const lastDomainDispatchAt = globalThis.__STEALTH_DEFERRED_DOMAIN_DISPATCH__ || new Map();
globalThis.__STEALTH_DEFERRED_DOMAIN_DISPATCH__ = lastDomainDispatchAt;

function isPidAlive(pid) {
  const n = Number(pid);
  if (!Number.isInteger(n) || n <= 0) return false;
  try {
    process.kill(n, 0);
    return true;
  } catch (err) {
    return Boolean(err && err.code === "EPERM");
  }
}

function isPidFileAlive(pidFile) {
  try {
    if (!pidFile || !fs.existsSync(pidFile)) return false;
    const raw = fs.readFileSync(pidFile, "utf8").trim();
    const pid = Number(raw);
    return isPidAlive(pid);
  } catch {
    return false;
  }
}

function readActiveWorkerLocksSnapshot(now = Date.now(), locksDir = DEFAULT_WORKER_LOCKS_DIR) {
  const snapshot = {
    globalCapActiveCount: 0,
    activeWorkerNames: new Set(),
    activeScriptBasenames: new Set(),
  };
  if (!locksDir) return snapshot;
  try {
    if (!fs.existsSync(locksDir)) return snapshot;
    for (const entry of fs.readdirSync(locksDir)) {
      if (!entry.endsWith(".lock.json")) continue;
      const fp = path.join(locksDir, entry);
      try {
        const data = JSON.parse(fs.readFileSync(fp, "utf8")) || {};
        const pid = Number(data.pid || 0);
        const expiresAt = Number(data.expiresAt || 0);
        if (!pid || !isPidAlive(pid) || (expiresAt > 0 && now > expiresAt)) continue;
        const hasWorkerSchema = Boolean(typeof data.workerName === "string" && data.workerName.trim());
        const fallbackName = entry.replace(/\.lock\.json$/i, "").toLowerCase();
        const workerName = String(hasWorkerSchema ? data.workerName : fallbackName).trim().toLowerCase();
        if (workerName) snapshot.activeWorkerNames.add(workerName);
        if (Array.isArray(data.argv) && data.argv[0]) {
          const base = path.basename(String(data.argv[0])).trim().toLowerCase();
          if (base) snapshot.activeScriptBasenames.add(base);
        }
        const countsTowardCap =
          typeof data.countsTowardGlobalCap === "boolean"
            ? data.countsTowardGlobalCap
            : hasWorkerSchema;
        if (countsTowardCap) {
          snapshot.globalCapActiveCount += 1;
        }
      } catch {
        /* ignore single malformed lock file */
      }
    }
  } catch {
    /* ignore */
  }
  return snapshot;
}

function readCrossProcessCooldowns(cooldownPath) {
  if (!cooldownPath) return {};
  try {
    if (!fs.existsSync(cooldownPath)) return {};
    const parsed = JSON.parse(fs.readFileSync(cooldownPath, "utf8"));
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeCrossProcessCooldown(cooldownPath, domainKey, ts) {
  if (!cooldownPath) return;
  try {
    fs.mkdirSync(path.dirname(cooldownPath), { recursive: true });
    const prev = readCrossProcessCooldowns(cooldownPath);
    const next = { ...prev, [domainKey]: ts };
    const tmp = `${cooldownPath}.tmp-${process.pid}-${ts}`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), "utf8");
    fs.renameSync(tmp, cooldownPath);
  } catch {
    /* ignore */
  }
}

function resolveWinShellStartHidden() {
  const candidates = [
    path.resolve(__dirname, "../../../scripts/lib/win-shell-env.cjs"),
    "E:\\Dev\\Tool\\scripts\\lib\\win-shell-env.cjs",
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const mod = require(p);
      if (typeof mod?.startHiddenDetachedProcessAsync === "function") {
        return (cmd, args, opts) => {
          void Promise.resolve(mod.startHiddenDetachedProcessAsync(cmd, args, opts)).catch(() => {});
          return null;
        };
      }
      if (typeof mod?.startHiddenDetachedProcess === "function") {
        return mod.startHiddenDetachedProcess;
      }
    }
  }
  return null;
}

function collectLiveHeadedSnapshot({ sessionManager, profileService }) {
  const runningHeadedCodes = new Set();
  const runningHeadedIds = new Set();
  try {
    const running = (typeof sessionManager?.listRunning === "function" ? sessionManager.listRunning() : []) || [];
    for (const r of running) {
      if (r && r.headless !== true && r.shadowLane !== true) {
        const pid = String(r.id || r.profileId || "").trim();
        if (pid) runningHeadedIds.add(pid);
        const c = extractProfileCode(r.name || "", pid);
        if (c) runningHeadedCodes.add(normalizeQueueProfileCode(c));
      }
    }
  } catch {
    /* ignore */
  }
  try {
    const { listProfileChromeWindowsNative } = require("./taskbar-apply-worker.cjs");
    const wins = (typeof listProfileChromeWindowsNative === "function" ? listProfileChromeWindowsNative() : []) || [];
    for (const w of wins) {
      const c = extractProfileCode(w?.code || w?.title || "", "");
      if (c) runningHeadedCodes.add(normalizeQueueProfileCode(c));
    }
  } catch {
    /* ignore */
  }
  const resolveProfile = (idOrCode) => {
    if (!profileService || typeof profileService.getProfile !== "function") return null;
    const raw = String(idOrCode || "").trim();
    if (!raw) return null;
    const byId = profileService.getProfile(raw);
    if (byId) return byId;
    if (typeof profileService.findProfileByName === "function") {
      return profileService.findProfileByName(raw) || null;
    }
    return null;
  };
  return { runningHeadedCodes, runningHeadedIds, resolveProfile };
}

function classifyDomainForTaskType(taskType) {
  const norm = normalizeTaskType(taskType);
  if (TRANSIENT_GUARD_TASK_TYPES.has(norm)) return "transient_guard";
  for (const [domainKey, cfg] of Object.entries(DOMAIN_DISPATCH_TABLE)) {
    if (cfg.taskTypes.has(norm)) return domainKey;
  }
  return "generic_sync";
}

function drainReadyDeferredQueue({
  sessionManager = null,
  profileService = null,
  targetCodes = null,
  taskTypes = null,
  dryRun = false,
  queuePath = null,
  locksDir = undefined,
  cooldownPath = undefined,
  skipHostPidFile = false,
} = {}) {
  const { runningHeadedCodes, runningHeadedIds, resolveProfile } = collectLiveHeadedSnapshot({
    sessionManager,
    profileService,
  });

  const q = readDeferredQueue({
    ...(queuePath ? { queuePath } : {}),
    runningHeadedCodes,
    runningHeadedIds,
    resolveProfile,
  });

  const codeFilter = Array.isArray(targetCodes) && targetCodes.length > 0
    ? new Set(targetCodes.map(normalizeQueueProfileCode).filter(Boolean))
    : null;
  const typeFilter = Array.isArray(taskTypes) && taskTypes.length > 0
    ? new Set(taskTypes.map((t) => normalizeTaskType(t)))
    : null;

  const now = Date.now();
  const readyItems = (q.items || []).filter((item) => {
    if (item.status !== "ready_for_retry" || !item.readyForAgentRetry) return false;
    if (isCustomer8xxxProfileCode(item.profileCode)) return false;
    if (item.nextRetryAt && Number(item.nextRetryAt) > now) return false;
    if (codeFilter && !codeFilter.has(normalizeQueueProfileCode(item.profileCode))) return false;
    if (typeFilter && !typeFilter.has(item.taskType)) return false;
    return true;
  });

  const byDomain = new Map();
  const genericItems = [];
  for (const item of readyItems) {
    const domain = classifyDomainForTaskType(item.taskType);
    if (domain === "generic_sync") {
      genericItems.push(item);
    } else if (domain !== "transient_guard") {
      if (!byDomain.has(domain)) byDomain.set(domain, []);
      byDomain.get(domain).push(item);
    }
  }

  const dispatched = [];
  const skippedCooldown = [];
  const settledGeneric = [];
  const settledProtected = [];
  const startHiddenDetachedProcess = dryRun ? null : resolveWinShellStartHidden();
  const runtimeExe = fs.existsSync(NODE_CUI_EXE)
    ? NODE_CUI_EXE
    : fs.existsSync(NODEW_EXE)
      ? NODEW_EXE
      : process.execPath;
  const effectiveLocksDir = locksDir !== undefined ? locksDir : queuePath ? null : DEFAULT_WORKER_LOCKS_DIR;
  const effectiveCooldownPath = cooldownPath !== undefined ? cooldownPath : queuePath ? null : DEFAULT_COOLDOWNS_PATH;
  const workerLocks = readActiveWorkerLocksSnapshot(now, effectiveLocksDir);
  const diskCooldowns = readCrossProcessCooldowns(effectiveCooldownPath);
  const maxGlobalWorkers = Math.max(1, Number(process.env.STEALTH_MAX_GLOBAL_WORKERS) || 12);

  // Close stale protected user-profile items (e.g. 0001..0021, 0059, 0069, 0120, 4220) in domains marked
  // `skipProtectedUserCodes` immediately when draining (even if pending_user_headed) so they do not linger.
  if (!dryRun) {
    for (const item of q.items || []) {
      const code = normalizeQueueProfileCode(item.profileCode);
      if (!isProtectedUserRangeCode(code)) continue;
      if (codeFilter && !codeFilter.has(code)) continue;
      if (typeFilter && !typeFilter.has(item.taskType)) continue;
      const domainKey = classifyDomainForTaskType(item.taskType);
      const cfg = DOMAIN_DISPATCH_TABLE[domainKey];
      if (!cfg?.skipProtectedUserCodes) continue;
      completeDeferredItem(
        {
          id: item.id,
          ok: true,
          outcome: "protected_user_range_skipped",
        },
        queuePath ? { queuePath } : {},
      );
      settledProtected.push({
        id: item.id,
        domain: domainKey,
        code,
        taskType: item.taskType,
        outcome: "protected_user_range_skipped",
      });
    }
  }

  for (const [domainKey, items] of byDomain.entries()) {
    const cfg = DOMAIN_DISPATCH_TABLE[domainKey];
    const allCodes = [...new Set(items.map((x) => normalizeQueueProfileCode(x.profileCode)).filter(Boolean))];
    const eligibleItems = cfg?.skipProtectedUserCodes
      ? items.filter((x) => !isProtectedUserRangeCode(normalizeQueueProfileCode(x.profileCode)))
      : items;
    const codes = [...new Set(eligibleItems.map((x) => normalizeQueueProfileCode(x.profileCode)).filter(Boolean))];
    if (!cfg || !fs.existsSync(cfg.scriptPath)) {
      continue;
    }
    if (eligibleItems.length === 0 || codes.length === 0) {
      skippedCooldown.push({
        domain: domainKey,
        codes: allCodes,
        count: items.length,
        reason: "protected_user_range_requires_manual",
      });
      continue;
    }
    const lastAt = Math.max(
      skipHostPidFile ? 0 : Number(lastDomainDispatchAt.get(domainKey) || 0),
      Number(diskCooldowns[domainKey] || 0),
    );
    if (now - lastAt < cfg.cooldownMs || (!skipHostPidFile && isPidFileAlive(cfg.pidFile))) {
      skippedCooldown.push({ domain: domainKey, codes, count: items.length, reason: "cooldown_or_running" });
      continue;
    }
    const scriptBase = path.basename(cfg.scriptPath).toLowerCase();
    const scriptStem = scriptBase.replace(/\.[cm]?js$/, "");
    if (
      workerLocks.activeScriptBasenames.has(scriptBase) ||
      workerLocks.activeWorkerNames.has(domainKey.toLowerCase()) ||
      workerLocks.activeWorkerNames.has(scriptStem)
    ) {
      skippedCooldown.push({ domain: domainKey, codes, count: items.length, reason: "worker_lock_already_active" });
      continue;
    }
    if (workerLocks.globalCapActiveCount >= maxGlobalWorkers) {
      skippedCooldown.push({
        domain: domainKey,
        codes,
        count: items.length,
        reason: "global_worker_cap_reached",
        activeCount: workerLocks.globalCapActiveCount,
        maxGlobalWorkers,
      });
      continue;
    }
    if (dryRun || !startHiddenDetachedProcess) {
      dispatched.push({ domain: domainKey, codes, count: items.length, dryRun: true, script: cfg.scriptPath });
      continue;
    }
    lastDomainDispatchAt.set(domainKey, now);
    writeCrossProcessCooldown(effectiveCooldownPath, domainKey, now);
    const args = [cfg.scriptPath, ...cfg.buildArgs(codes, items)];
    const pid = startHiddenDetachedProcess(runtimeExe, args, {
      cwd: "E:\\Dev",
      pidFile: cfg.pidFile,
      logFile: cfg.logFile,
      env: { ...process.env, STEALTH_AGENT_CALLER: cfg.callerId, P0002_DISABLE_CAPTCHA_SOLVER: "1" },
    });
    dispatched.push({ domain: domainKey, codes, count: items.length, pid, script: cfg.scriptPath });
  }

  if (!dryRun) {
    for (const item of genericItems) {
      completeDeferredItem(
        {
          id: item.id,
          ok: true,
          outcome: "reconciled_generic_no_pending_payload",
        },
        queuePath ? { queuePath } : {},
      );
      settledGeneric.push({ id: item.id, code: item.profileCode, taskType: item.taskType });
    }
  }

  return {
    ok: true,
    ssotPath: q.ssotPath,
    readyCount: readyItems.length,
    dispatched,
    skippedCooldown,
    settledGeneric,
    settledProtected,
  };
}

module.exports = {
  DOMAIN_DISPATCH_TABLE,
  collectLiveHeadedSnapshot,
  classifyDomainForTaskType,
  readActiveWorkerLocksSnapshot,
  drainReadyDeferredQueue,
};
