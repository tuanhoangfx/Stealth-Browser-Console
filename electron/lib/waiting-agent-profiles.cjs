"use strict";
/**
 * Accurately computes the exact set of Stealth Profiles that AI Agents are currently
 * waiting to execute in Headless mode (`⏳ WAITING` KPI & `status=waiting` filter),
 * along with per-profile `waitingReasons` (`Waiting Reason / Worker Lane`) and
 * exact `headedRunningIds` (only User-opened Headed sessions).
 */
const fs = require("node:fs");
const path = require("node:path");
const { getDb, isDatabaseReady } = require("../db/init.cjs");
const { extractProfileCode } = require("./profile-code.cjs");
const { readDeferredQueue } = require("./deferred-headed-queue-ssot.cjs");
const { getCachedWorkerSessions, getCachedWorkerQueues, mergeLocalAndWorkerSessions } = require("./worker-sessions-bridge.cjs");
const { listExternalHeadlessBrowserRootsNative } = require("./profile-browser-orphan.cjs");

const P0002_ROOT = "E:\\Dev\\Tool\\P0002-Social-Hub";
const P0002_DATA_DIR = path.join(P0002_ROOT, "data");
const PRIORITY_BOOST_FILE = path.join(P0002_DATA_DIR, "priority-boost-profiles.json");
const ACTIVITY_LOGS_FILE = path.join(P0002_DATA_DIR, "profile-activity-logs.json");
const G1_SESSIONS_FILE = "E:\\Dev\\.cache\\g1-family-unlock-sessions.json";
const WORKER_LOCKS_DIR = "E:\\Dev\\Tool\\.ship\\worker-locks";

function formatElapsedDuration(ms) {
  const sec = Math.max(1, Math.floor(ms / 1000));
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  return remSec > 0 ? `${min}m ${remSec}s` : `${min}m`;
}

function readPriorityBoostMap() {
  const parsed = readJsonSafe(PRIORITY_BOOST_FILE);
  if (!parsed || typeof parsed !== "object") return {};
  const boosts = parsed.boosts && typeof parsed.boosts === "object" ? parsed.boosts : {};
  const now = Date.now();
  const active = {};
  for (const [code, entry] of Object.entries(boosts)) {
    const exp = Number(entry?.expiresAt || 0);
    if (exp > now) active[code] = entry;
  }
  return active;
}

function writeWaitingFileAtomic(filePath, doc) {
  const payload = JSON.stringify(doc, null, 2);
  const tmpFp = `${filePath}.tmp.${process.pid}.${Date.now()}`;
  try {
    fs.writeFileSync(tmpFp, payload, "utf8");
    fs.renameSync(tmpFp, filePath);
  } catch {
    try {
      if (fs.existsSync(tmpFp)) fs.unlinkSync(tmpFp);
    } catch {
      /* ignore */
    }
    fs.writeFileSync(filePath, payload, "utf8");
  }
}

function boostWaitingAgentProfile(profileIdOrCode) {
  const raw = String(profileIdOrCode || "").trim();
  if (!raw) return { ok: false, error: "Profile ID or code is required." };
  let code = normalizeCode(raw);
  let profileId = raw;
  if (isDatabaseReady()) {
    try {
      const db = getDb();
      const row = /^\d{4,5}$/.test(raw)
        ? db.prepare("SELECT id, name FROM profiles WHERE name = ? LIMIT 1").get(raw)
        : db.prepare("SELECT id, name FROM profiles WHERE id = ? OR name = ? LIMIT 1").get(raw, raw);
      if (row) {
        profileId = String(row.id || raw);
        code = normalizeCode(row.name) || code;
      }
    } catch {
      /* ignore */
    }
  }
  if (!code) return { ok: false, error: "Could not resolve profile code." };
  try {
    fs.mkdirSync(P0002_DATA_DIR, { recursive: true });
    const existing = readPriorityBoostMap();
    const now = Date.now();
    existing[code] = {
      code,
      profileId,
      boostedAt: now,
      expiresAt: now + 30 * 60 * 1000,
    };
    writeWaitingFileAtomic(PRIORITY_BOOST_FILE, {
      updatedAt: new Date(now).toISOString(),
      boosts: existing,
    });
    const customWaitingFile = path.join(P0002_DATA_DIR, "agent-waiting-profiles.json");
    const customParsed = readJsonSafe(customWaitingFile) || {};
    const batches =
      customParsed && typeof customParsed.batches === "object" && customParsed.batches
        ? { ...customParsed.batches }
        : {};
    let movedCount = 0;
    for (const entry of Object.values(batches)) {
      if (!entry || typeof entry !== "object" || !Array.isArray(entry.codes)) continue;
      const filtered = entry.codes.filter((c) => normalizeCode(c) !== code);
      if (filtered.length !== entry.codes.length) {
        entry.codes = [code, ...filtered];
        entry.updatedAt = new Date(now).toISOString();
        movedCount++;
      }
    }
    if (movedCount === 0) {
      const boostBatch = batches["priority-boost"] && Array.isArray(batches["priority-boost"].codes)
        ? batches["priority-boost"]
        : { label: "⚡ Priority Boosted (#1 in Queue)", pid: 0, codes: [] };
      boostBatch.codes = [code, ...boostBatch.codes.filter((c) => normalizeCode(c) !== code)];
      boostBatch.updatedAt = new Date(now).toISOString();
      boostBatch.expiresAt = now + 30 * 60 * 1000;
      batches["priority-boost"] = boostBatch;
    }
    writeWaitingFileAtomic(customWaitingFile, {
      updatedAt: new Date(now).toISOString(),
      batches,
    });
    _waitingStateCache = { at: 0, value: null };
    return { ok: true, code, profileId, boostedAt: now, promotedBatches: movedCount };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

function upsertAgentWaitingBatch(input = {}) {
  const rawKey = String(input.batchKey || input.worker || input.key || "agent-batch").trim().toLowerCase();
  const safeKey = rawKey.replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "agent-batch";
  const customWaitingFile = path.join(P0002_DATA_DIR, "agent-waiting-profiles.json");
  try {
    fs.mkdirSync(P0002_DATA_DIR, { recursive: true });
    const parsed = readJsonSafe(customWaitingFile) || {};
    const batches =
      parsed && typeof parsed.batches === "object" && parsed.batches ? { ...parsed.batches } : {};
    const now = Date.now();
    if (input.clear === true) {
      delete batches[safeKey];
    } else if (input.removeCode) {
      const rem = normalizeCode(input.removeCode);
      if (rem) {
        if (input.batchKey) {
          const ent = batches[safeKey];
          if (ent && Array.isArray(ent.codes)) {
            ent.codes = ent.codes.filter((c) => normalizeCode(c) !== rem);
            ent.updatedAt = new Date(now).toISOString();
            if (ent.codes.length === 0) delete batches[safeKey];
          }
        } else {
          for (const [k, ent] of Object.entries(batches)) {
            if (!ent || !Array.isArray(ent.codes)) continue;
            ent.codes = ent.codes.filter((c) => normalizeCode(c) !== rem);
            ent.updatedAt = new Date(now).toISOString();
            if (ent.codes.length === 0) delete batches[k];
          }
        }
      }
    } else {
      const codes = [
        ...new Set(
          (Array.isArray(input.codes) ? input.codes : [])
            .map((c) => normalizeCode(c))
            .filter((c) => /^\d{4,5}$/.test(c)),
        ),
      ];
      if (codes.length === 0) {
        delete batches[safeKey];
      } else {
        const ttlMs = Math.max(60_000, Number(input.ttlMs) || 30 * 60 * 1000);
        const pid = Number(input.pid || 0);
        const label = String(input.label || `⏳ Queue (${safeKey})`).trim();
        batches[safeKey] = {
          label,
          pid: Number.isInteger(pid) && pid > 0 ? pid : 0,
          codes,
          updatedAt: new Date(now).toISOString(),
          expiresAt: now + ttlMs,
        };
      }
    }
    writeWaitingFileAtomic(customWaitingFile, {
      updatedAt: new Date(now).toISOString(),
      batches,
    });
    _waitingStateCache = { at: 0, value: null };
    const entry = batches[safeKey] || null;
    return { ok: true, batchKey: safeKey, count: entry?.codes?.length || 0, codes: entry?.codes || [] };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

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

function normalizeCode(raw) {
  const s = String(raw || "").trim();
  if (/^\d{5}$/.test(s)) return s;
  if (/^\d{1,4}$/.test(s)) return s.padStart(4, "0");
  const m = s.match(/\b(\d{4,5})\b/);
  return m ? m[1] : "";
}

function readJsonSafe(fp) {
  try {
    if (!fs.existsSync(fp)) return null;
    return JSON.parse(fs.readFileSync(fp, "utf8"));
  } catch {
    return null;
  }
}

function isTransientPiggybackLogEntry(entry) {
  if (!entry || typeof entry !== "object") return false;
  const src = String(entry.source || "").trim().toLowerCase();
  const stage = String(entry.stage || "").trim().toLowerCase();
  const txt = String(entry.text || "").trim();
  if (src === "state-piggyback") return true;
  if (stage === "waiting" || stage === "headed_deferred" || stage === "headless" || stage === "worker") {
    return true;
  }
  return /^(?:👻|⏳\s*(?:Deferred|Launching|Waiting|Queued|Priority|Gmail|AI Agent)|⚙️\s*(?:Active Agent Lock|Priority|Worker))/iu.test(
    txt,
  );
}

function readProfileActivityLogsMap() {
  const memMap = global.__stealthProfileActivityLogs || {};
  const diskParsed = readJsonSafe(ACTIVITY_LOGS_FILE);
  const rawDiskLogs = diskParsed && typeof diskParsed.logs === "object" && diskParsed.logs ? diskParsed.logs : {};
  const diskLogs = {};
  for (const [k, v] of Object.entries(rawDiskLogs)) {
    if (!isTransientPiggybackLogEntry(v)) {
      diskLogs[k] = v;
    }
  }
  return { ...diskLogs, ...memMap };
}

function recordProfileActivityLog(idOrCode, text, meta = {}) {
  const rawKey = String(idOrCode || "").trim();
  const cleanText = String(text || "").trim();
  if (!rawKey || !cleanText) return { ok: false, error: "idOrCode and text are required." };
  let code = normalizeCode(rawKey);
  let profileId = rawKey;
  if (isDatabaseReady()) {
    try {
      const db = getDb();
      const row = /^\d{4,5}$/.test(rawKey)
        ? db.prepare("SELECT id, name FROM profiles WHERE name = ? LIMIT 1").get(rawKey)
        : db.prepare("SELECT id, name FROM profiles WHERE id = ? OR name = ? LIMIT 1").get(rawKey, rawKey);
      if (row) {
        profileId = String(row.id || rawKey);
        code = normalizeCode(row.name) || code;
      }
    } catch {
      /* ignore */
    }
  }
  const nowIso = new Date().toISOString();
  const memMap = global.__stealthProfileActivityLogs || {};
  global.__stealthProfileActivityLogs = memMap;
  const existing = readProfileActivityLogsMap();
  const prevEntry = (code && existing[code]) || existing[profileId] || {};
  const prevHistory = Array.isArray(prevEntry.history) ? prevEntry.history : [];
  const nextHistory = [
    { text: cleanText, at: nowIso },
    ...prevHistory.filter((h) => h && String(h.text || "") !== cleanText),
  ].slice(0, 5);
  const entry = {
    code: code || undefined,
    profileId,
    text: cleanText,
    stage: meta?.stage ? String(meta.stage) : prevEntry.stage,
    source: meta?.source ? String(meta.source) : prevEntry.source,
    updatedAt: nowIso,
    history: nextHistory,
  };
  if (code) {
    memMap[code] = entry;
    existing[code] = entry;
  }
  if (profileId) {
    memMap[profileId] = entry;
    existing[profileId] = entry;
  }
  _waitingStateCache = { at: 0, value: null };
  try {
    fs.mkdirSync(P0002_DATA_DIR, { recursive: true });
    const persistedLogs = {};
    for (const [k, v] of Object.entries(existing)) {
      if (!isTransientPiggybackLogEntry(v)) {
        persistedLogs[k] = v;
      }
    }
    fs.writeFileSync(
      ACTIVITY_LOGS_FILE,
      JSON.stringify({ updatedAt: nowIso, logs: persistedLogs }, null, 2),
      "utf8",
    );
  } catch {
    /* ignore disk write failure */
  }
  let p0020SyncPromise = null;
  if (code && /^\d{4,5}$/.test(code) && !/^9\d{3}$/.test(code)) {
    try {
      const { syncProfileActivityLogToP0020Rows } = require("./stealth-multiplatform-sync.cjs");
      if (typeof syncProfileActivityLogToP0020Rows === "function") {
        p0020SyncPromise = syncProfileActivityLogToP0020Rows({
          profileCode: code,
          profileId,
          text: cleanText,
          source: meta?.source ? String(meta.source) : "p0003:stealth",
          meta,
          at: nowIso,
        }).catch((err) => ({ ok: false, error: err instanceof Error ? err.message : String(err) }));
      }
    } catch (err) {
      p0020SyncPromise = Promise.resolve({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return { ok: true, code, profileId, entry, p0020SyncPromise };
}

function isWorkerLockAlive(workerName) {
  const lockFp = path.join(WORKER_LOCKS_DIR, `${workerName}.lock.json`);
  const data = readJsonSafe(lockFp);
  if (!data) return false;
  const pid = Number(data.pid || 0);
  const expiresAt = Number(data.expiresAt || 0);
  if (expiresAt > 0 && Date.now() > expiresAt) return false;
  return isPidAlive(pid);
}

function normalizeCallerWorkerLabel(callerLabel) {
  const cleanCaller = String(callerLabel || "").trim().replace(/^agent:/, "");
  if (!cleanCaller || cleanCaller === "inline" || cleanCaller === "smoke-client") {
    return "";
  }
  const pidMatch = cleanCaller.match(/^(?:pid|inline)-(\d+)$/i);
  if (pidMatch) {
    return `Active Agent Lock (PID ${pidMatch[1]})`;
  }
  return `Worker (${cleanCaller})`;
}

function formatHeadlessWorkerLabel(activeWorkerDesc, rawReasonDesc, callerLabel, numCode) {
  const normalizedCaller = normalizeCallerWorkerLabel(callerLabel);
  const activeStr = String(activeWorkerDesc || "").trim();
  const rawStr = String(rawReasonDesc || "").trim();
  if (
    activeStr &&
    /^(?:Active Agent Lock \(PID \d+\)|Priority Agent Lock)$/i.test(activeStr) &&
    normalizedCaller.startsWith("Worker (")
  ) {
    return normalizedCaller;
  }
  return (
    activeStr ||
    rawStr ||
    normalizedCaller ||
    (Number.isInteger(numCode) && numCode >= 9000 && numCode <= 9999
      ? "Agent Smoke / Ephemeral Pool (9000–9999)"
      : Number.isInteger(numCode) && numCode >= 10001 && numCode <= 10020
        ? "Personal Agent Mirror Pool (10001–10020)"
        : "AI Agent Headless Session")
  );
}

function pruneAndReadG1SessionsFile(
  filePath = G1_SESSIONS_FILE,
  {
    now = Date.now(),
    maxRunningAgeMs = 2 * 3600_000,
    maxCompletedAgeMs = 6 * 3600_000,
    deadPidGraceMs = 45 * 60_000,
    isPidAliveFn = isPidAlive,
  } = {},
) {
  const parsed = readJsonSafe(filePath);
  if (!parsed || typeof parsed !== "object" || !parsed.sessions) return [];
  const rawList = Array.isArray(parsed.sessions)
    ? parsed.sessions
    : typeof parsed.sessions === "object"
      ? Object.values(parsed.sessions)
      : [];
  if (rawList.length === 0) return [];

  const dedupedByKey = new Map();
  let prunedCount = 0;
  for (const s of rawList) {
    if (!s || typeof s !== "object") {
      prunedCount += 1;
      continue;
    }
    const key =
      String(s.orderId || "").trim() ||
      String(s.targetEmail || s.memberEmail || "").trim().toLowerCase() ||
      String(s.id || s.profileCode || "").trim();
    if (!key) {
      prunedCount += 1;
      continue;
    }
    const prev = dedupedByKey.get(key);
    if (!prev) {
      dedupedByKey.set(key, s);
    } else {
      prunedCount += 1;
      const prevMs = prev.updatedAt ? Date.parse(prev.updatedAt) || 0 : 0;
      const curMs = s.updatedAt ? Date.parse(s.updatedAt) || 0 : 0;
      if (curMs >= prevMs) dedupedByKey.set(key, s);
    }
  }

  const kept = [];
  for (const s of dedupedByKey.values()) {
    const updatedMs = s.updatedAt ? Date.parse(s.updatedAt) : 0;
    if (!Number.isFinite(updatedMs) || updatedMs <= 0) {
      prunedCount += 1;
      continue;
    }
    const ageMs = Math.max(0, now - updatedMs);
    const stage = String(s.stage || "").trim();
    const status = String(s.status || "").trim();
    const isCompleted = stage === "completed" || status === "verified";
    if (isCompleted) {
      if (ageMs > maxCompletedAgeMs) {
        prunedCount += 1;
        continue;
      }
      kept.push(s);
      continue;
    }
    const pidNum = Number(s.pid || 0);
    const pidDead = !pidNum || !isPidAliveFn(pidNum);
    if (ageMs > maxRunningAgeMs || (pidDead && ageMs > deadPidGraceMs)) {
      prunedCount += 1;
      continue;
    }
    kept.push(s);
  }

  if (prunedCount > 0 || !Array.isArray(parsed.sessions)) {
    try {
      const nextDoc = {
        ...parsed,
        updatedAt: new Date(now).toISOString(),
        sessions: kept,
      };
      const tmpPath = `${filePath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(nextDoc, null, 2), "utf8");
      fs.renameSync(tmpPath, filePath);
    } catch {
      /* ignore atomic prune race */
    }
  }
  return kept;
}

/**
 * Heals profiles stuck in `status = 'failed'` from past transient headless launches
 * once their browser process is no longer alive (older than 60s), removing any stale `stealth-pid.json`.
 */
let _lastHealFailedAt = 0;
let _waitingStateCache = { at: 0, value: null };

function healStaleFailedProfiles(aliveIdSet = new Set()) {
  if (!isDatabaseReady()) return 0;
  const nowCheck = Date.now();
  if (nowCheck - _lastHealFailedAt < 10_000) return 0;
  _lastHealFailedAt = nowCheck;
  let healed = 0;
  try {
    const db = getDb();
    const staleRows = db
      .prepare("SELECT id, name, status, updated_at FROM profiles WHERE status IN ('failed', 'opening')")
      .all();
    if (!staleRows.length) return 0;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const updateStmt = db.prepare(
      `UPDATE profiles
          SET status = 'closed',
              proxy = CASE WHEN COALESCE(static_ip, 0) = 1 THEN proxy ELSE NULL END,
              updated_at = ?
        WHERE id = ?`,
    );
    for (const row of staleRows) {
      const id = String(row.id || "");
      if (!id || aliveIdSet.has(id)) continue;
      const updatedMs = row.updated_at ? Date.parse(row.updated_at) : 0;
      const maxAgeMs = row.status === "opening" ? 30_000 : 60_000;
      if (updatedMs && now - updatedMs < maxAgeMs) continue;
      const sidecarFp = path.join("D:\\StealthBrowser\\profiles", id, "stealth-pid.json");
      if (fs.existsSync(sidecarFp)) {
        const sc = readJsonSafe(sidecarFp);
        if (sc?.pid && isPidAlive(Number(sc.pid))) continue;
        try {
          fs.unlinkSync(sidecarFp);
        } catch {
          /* ignore */
        }
      }
      updateStmt.run(nowIso, id);
      healed += 1;
    }
  } catch {
    /* ignore */
  }
  return healed;
}

/**
 * @param {{ sessionManager?: any, profileService?: any, jobQueue?: any }} [ctx]
 * @returns {{
 *   waitingIds: string[],
 *   waitingCodes: string[],
 *   waitingReasons: Record<string, string>,
 *   waitingCount: number,
 *   runningHeadlessIds: string[],
 *   runningHeadlessCodes: string[],
 *   headedRunningIds: string[],
 * }}
 */
function collectWaitingAgentHeadlessState(ctx = {}) {
  const nowCache = Date.now();
  if (!ctx?.force && _waitingStateCache.value && nowCache - _waitingStateCache.at < 1500) {
    return _waitingStateCache.value;
  }
  const sessionManager = ctx.sessionManager || global.__stealthSessionManager || null;
  const jobQueue = ctx.jobQueue || global.__stealthJobQueue || null;

  const runningHeadlessIdSet = new Set();
  const runningHeadlessCodeSet = new Set();
  const runningHeadlessLaunchedAt = new Map();
  const runningHeadlessCallerByKey = new Map();
  const headedRunningIdSet = new Set();
  const headedRunningCodeSet = new Set();
  const headedCodeById = new Map();
  const headedLaunchedAt = new Map();
  const headedDebugPortByKey = new Map();
  const allAliveIdSet = new Set();
  const trackedHeadlessPids = new Set();
  const trackedHeadlessPorts = new Set();
  const trackedHeadlessDirs = new Set();

  try {
    const localSessions = sessionManager?.listRunning?.() || [];
    const workerSessions =
      !ctx?.skipWorkerBridge && process.env.STEALTH_AGENT_WORKER !== "1"
        ? getCachedWorkerSessions({ triggerRefresh: true })
        : [];
    const sessions = mergeLocalAndWorkerSessions(localSessions, workerSessions);
    for (const row of Array.isArray(sessions) ? sessions : []) {
      const id = String(row?.id || row?.profileId || "").trim();
      if (!id) continue;
      if (row?.headless !== true && row?.shadowLane !== true) {
        const hCode = extractProfileCode(row?.name || "", id) || normalizeCode(row?.name);
        const debugPort = Number(row?.debugPort || row?.port || 0);
        if (debugPort === 0 && (row?.callerId === "user:headed:taskbar" || /^8\d{3}$/.test(hCode || ""))) {
          continue;
        }
      }
      allAliveIdSet.add(id);
      if (Number(row?.pid) > 0) trackedHeadlessPids.add(Number(row.pid));
      if (Number(row?.debugPort || row?.port) > 0) trackedHeadlessPorts.add(Number(row.debugPort || row.port));
      if (row?.userDataDir) trackedHeadlessDirs.add(String(row.userDataDir));
      trackedHeadlessDirs.add(path.join("D:\\StealthBrowser\\profiles", id));
      if (row?.headless !== true && row?.shadowLane !== true) {
        headedRunningIdSet.add(id);
        const hCode = extractProfileCode(row?.name || "", id) || normalizeCode(row?.name);
        if (hCode) {
          headedRunningCodeSet.add(hCode);
          headedCodeById.set(id, hCode);
        }
        const hLaunched = Number(row?.launchedAt || 0);
        if (hLaunched > 0) {
          headedLaunchedAt.set(id, hLaunched);
          if (hCode) headedLaunchedAt.set(hCode, hLaunched);
        }
        const hPort = Number(row?.debugPort || row?.port || 0);
        if (hPort > 0) {
          headedDebugPortByKey.set(id, hPort);
          if (hCode) headedDebugPortByKey.set(hCode, hPort);
        }
      }
    }
    for (const row of Array.isArray(sessions) ? sessions : []) {
      const id = String(row?.id || row?.profileId || "").trim();
      if (!id || headedRunningIdSet.has(id)) continue;
      if (row?.headless === true || row?.shadowLane === true) {
        runningHeadlessIdSet.add(id);
        const code = extractProfileCode(row?.name || "", id) || normalizeCode(row?.name);
        if (code) runningHeadlessCodeSet.add(code);
        if (Number(row?.launchedAt) > 0) {
          runningHeadlessLaunchedAt.set(id, Number(row.launchedAt));
          if (code) runningHeadlessLaunchedAt.set(code, Number(row.launchedAt));
        }
        const caller = String(row?.callerId || "").trim();
        if (caller && caller !== "agent:inline" && caller !== "agent:smoke-client") {
          runningHeadlessCallerByKey.set(id, caller);
          if (code) runningHeadlessCallerByKey.set(code, caller);
        }
      }
    }
  } catch {
    /* ignore */
  }

  healStaleFailedProfiles(allAliveIdSet);

  const candidateIds = new Set();
  const candidateCodes = new Set();
  const rawReasons = new Map();

  const addReason = (key, reason) => {
    if (!key || !reason) return;
    const prev = rawReasons.get(key);
    if (!prev) {
      rawReasons.set(key, reason);
    } else if (!prev.includes(reason)) {
      rawReasons.set(key, `${prev} · ${reason}`);
    }
  };

  const addCandidate = (idOrCode, reason = "AI Agent Headless Queue") => {
    const val = String(idOrCode || "").trim();
    if (!val) return;
    if (/^\d{4,5}$/.test(val)) {
      candidateCodes.add(val);
      addReason(val, reason);
      return;
    }
    const extracted = extractProfileCode(val, val);
    if (extracted && /^\d{4,5}$/.test(extracted) && val.length <= 7) {
      candidateCodes.add(extracted);
      addReason(extracted, reason);
    } else {
      candidateIds.add(val);
      addReason(val, reason);
    }
  };

  const workerQueues =
    !ctx?.skipWorkerBridge && process.env.STEALTH_AGENT_WORKER !== "1"
      ? getCachedWorkerQueues({ triggerRefresh: true })
      : { deferredAgentQueue: [], waitingHeadlessQueue: [] };

  // 1. In-flight headless launches waiting in local or worker `:6004` `HeadlessLaunchScheduler`
  // Guarded by `sinceMs` (max 35s launch slot wait) so leaked IDs from past crashes/hot-reloads never stick.
  const now = Date.now();
  try {
    const recordWaitingHeadlessEntry = (idRaw, codeRaw, sinceMsRaw, reasonRaw) => {
      const id = String(idRaw || "").trim();
      const code = normalizeCode(codeRaw);
      if (
        (id && (runningHeadlessIdSet.has(id) || headedRunningIdSet.has(id))) ||
        (code && (runningHeadlessCodeSet.has(code) || headedRunningCodeSet.has(code)))
      ) {
        return;
      }
      const sinceMs = Number(sinceMsRaw || 0);
      if (sinceMs > 0 && now - sinceMs > 35_000) return;
      const reason = String(reasonRaw || "").trim() || "Launching Headless (Waiting for browser slot)";
      if (id) addCandidate(id, reason);
      if (code) addCandidate(code, reason);
    };

    const localWaitingList =
      typeof sessionManager?.listWaitingHeadlessLaunches === "function"
        ? sessionManager.listWaitingHeadlessLaunches()
        : [];
    for (const item of Array.isArray(localWaitingList) ? localWaitingList : []) {
      recordWaitingHeadlessEntry(item?.profileId, item?.code, item?.sinceMs, item?.reason);
    }
    for (const item of Array.isArray(workerQueues?.waitingHeadlessQueue) ? workerQueues.waitingHeadlessQueue : []) {
      recordWaitingHeadlessEntry(item?.profileId, item?.code, item?.sinceMs, item?.reason);
    }

    const sinceMap = sessionManager?._waitingHeadlessSince instanceof Map ? sessionManager._waitingHeadlessSince : null;
    if (sessionManager?._waitingHeadlessIds instanceof Set) {
      for (const id of [...sessionManager._waitingHeadlessIds]) {
        if (runningHeadlessIdSet.has(id) || headedRunningIdSet.has(id)) {
          sessionManager._waitingHeadlessIds.delete(id);
          sinceMap?.delete(id);
          continue;
        }
        if (sinceMap) {
          const sinceMs = Number(sinceMap.get(id) || 0);
          if (!sinceMs || now - sinceMs > 35_000) {
            sessionManager._waitingHeadlessIds.delete(id);
            sinceMap.delete(id);
            continue;
          }
        }
        addCandidate(id, "Launching Headless (Waiting for browser slot)");
      }
    }
    if (sessionManager?._waitingHeadlessCodes instanceof Set) {
      for (const c of [...sessionManager._waitingHeadlessCodes]) {
        if (runningHeadlessCodeSet.has(c) || headedRunningCodeSet.has(c)) {
          sessionManager._waitingHeadlessCodes.delete(c);
          continue;
        }
        addCandidate(c, "Launching Headless (Waiting for browser slot)");
      }
    }
  } catch {
    /* ignore */
  }

  // 2. Deferred tasks waiting for User Headed window to close (only when profile is ACTUALLY headed running)
  const headedDeferredReasons = {};
  try {
    const isActuallyHeadedRunning = (rawId, rawCode) => {
      const cleanId = String(rawId || "").trim();
      const cleanCode = normalizeCode(rawCode);
      return Boolean(
        (cleanId && headedRunningIdSet.has(cleanId)) || (cleanCode && headedRunningCodeSet.has(cleanCode)),
      );
    };
    const pendingTasksByKey = new Map();
    const recordPendingHeadedTask = (key, taskDesc, isHeadedActive = true) => {
      if (!key) return;
      const entry = pendingTasksByKey.get(key) || { headedActive: false, tasks: [] };
      if (isHeadedActive) entry.headedActive = true;
      if (taskDesc && !entry.tasks.includes(taskDesc)) entry.tasks.push(taskDesc);
      pendingTasksByKey.set(key, entry);
    };
    const allDeferredEntries = [
      ...(sessionManager?._deferredAgentTasksMap instanceof Map
        ? [...sessionManager._deferredAgentTasksMap.values()]
        : typeof sessionManager?.listDeferredAgentTasks === "function"
          ? sessionManager.listDeferredAgentTasks()
          : []),
      ...(Array.isArray(workerQueues?.deferredAgentQueue) ? workerQueues.deferredAgentQueue : []),
    ];
    const isPersonal0001To0020Code = (rawCode) => /^00(?:0[1-9]|1\d|20)$/.test(normalizeCode(rawCode));
    for (const entry of allDeferredEntries) {
      if (!entry || typeof entry !== "object") continue;
      if (isPersonal0001To0020Code(entry?.code || entry?.profileCode)) continue;
      if (!isActuallyHeadedRunning(entry?.profileId, entry?.code || entry?.profileCode)) continue;
      const tType = String(entry?.taskType || entry?.taskReason || entry?.reason || "agent_task").trim();
      const codeNorm = normalizeCode(entry?.code || entry?.profileCode);
      if (entry?.profileId) recordPendingHeadedTask(String(entry.profileId), tType, true);
      if (codeNorm) recordPendingHeadedTask(codeNorm, tType, true);
    }
    const defParsed = readDeferredQueue({ runningHeadedCodes: headedRunningCodeSet, runningHeadedIds: headedRunningIdSet });
    if (defParsed) {
      const pending = Array.isArray(defParsed.pendingWhileUserHeaded) ? defParsed.pendingWhileUserHeaded : [];
      const ready = Array.isArray(defParsed.readyForRetry) ? defParsed.readyForRetry : [];
      const cutoff = Date.now() - 2 * 60 * 60 * 1000;
      for (const item of pending) {
        if (isPersonal0001To0020Code(item?.code || item?.profileCode)) continue;
        const tType = String(item?.taskType || item?.taskReason || "agent_task").trim();
        const isExplicitManualHeaded = Boolean(
          item?.awaitingUserOpen === true || /^(ig-recaptcha-headed|fb-captcha-headed)$/.test(tType),
        );
        const headedNow = isActuallyHeadedRunning(item?.profileId, item?.code || item?.profileCode);
        if (!headedNow && !isExplicitManualHeaded) continue;
        const codeNorm = normalizeCode(item?.code || item?.profileCode);
        if (item?.profileId) recordPendingHeadedTask(String(item.profileId), tType, headedNow);
        if (codeNorm) recordPendingHeadedTask(codeNorm, tType, headedNow);
      }
      for (const [key, entry] of pendingTasksByKey.entries()) {
        const tasks = entry?.tasks || [];
        const count = Math.max(1, tasks.length);
        const summary = tasks.slice(0, 2).join(", ");
        const label = entry?.headedActive
          ? `Deferred: ${count} task${count > 1 ? "s" : ""} waiting for User Headed close${summary ? ` (${summary})` : ""}`
          : `Manual Headed Required (${summary || "agent_task"})`;
        addCandidate(key, label);
        headedDeferredReasons[key] = label;
      }
      for (const item of ready) {
        if (isPersonal0001To0020Code(item?.code || item?.profileCode)) continue;
        if (Number(item?.windowClosedAt || 0) > cutoff) {
          const label = "Deferred: Ready for Headless retry after window close";
          if (item?.profileId) addCandidate(item.profileId, label);
          if (item?.code || item?.profileCode) addCandidate(item.code || item.profileCode, label);
        }
      }
    }
  } catch {
    /* ignore */
  }

  // 3. Queued jobs in `jobQueue`
  try {
    const jobs = jobQueue?.list?.() || [];
    for (const job of Array.isArray(jobs) ? jobs : []) {
      if (job?.status === "queued") {
        const p = job.payload || {};
        const wf = p.workflowId || p.workflow_id || p.workflowAction || job.type || "open-url";
        addCandidate(
          p.profileId || p.profile_id || p.profile_name || p.profileName,
          `Queued Job (${wf})`,
        );
      }
    }
  } catch {
    /* ignore */
  }

  // 4. Active cross-process AI Agent locks (`active-agent-locks.json` & `priority-agent-locks.json`)
  // Anti-eviction locks protect running browsers and provide worker descriptions (`activeWorkerByCode`).
  // - If `isolatedHeadlessActive === true` with a live `ownerPid`, the profile is actively running an
  //   isolated reaper-exempt Headless browser (`👻 HEADLESS`) -> add to `runningHeadlessCodeSet`.
  // - Dead/expired or idle (>45s non-running) lock entries are auto-pruned from disk so they never accumulate.
  // - Anti-eviction locks do NOT by themselves put closed/finished profiles into `⏳ WAITING`.
  const IN_FLIGHT_LAUNCH_WINDOW_MS = 45_000;
  const lockLabelsByCode = new Map();
  const skipDiskState = ctx?.skipDiskState === true;
  const lockDirs = skipDiskState
    ? []
    : Array.isArray(ctx?.lockDirs)
      ? ctx.lockDirs
      : [
          P0002_DATA_DIR,
          "C:\\Users\\CzP\\AppData\\Local\\Programs\\stealth-browser-console\\resources\\P0002-Social-Hub\\data",
        ];
  for (const dir of lockDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const fileName of ["priority-agent-locks.json", "active-agent-locks.json"]) {
      const filePath = path.join(dir, fileName);
      const parsed = readJsonSafe(filePath);
      if (!parsed || typeof parsed !== "object") continue;
      const hasLocksObject = Boolean(parsed.locks && typeof parsed.locks === "object");
      const locks = hasLocksObject ? parsed.locks : parsed;
      const isPriority = fileName.startsWith("priority");
      let prunedCount = 0;
      for (const [k, raw] of Object.entries(locks)) {
        if (!/^\d{4,5}$/.test(k)) continue;
        const exp = typeof raw === "object" && raw ? Number(raw.expiresAt || 0) : Number(raw || 0);
        const ownerPid = typeof raw === "object" && raw ? Number(raw.ownerPid || raw.pid || 0) : 0;
        const rawUpdated = typeof raw === "object" && raw ? raw.updatedAt || raw.acquiredAt : 0;
        const updatedMs =
          typeof rawUpdated === "number"
            ? rawUpdated
            : typeof rawUpdated === "string" && rawUpdated
              ? Date.parse(rawUpdated) || 0
              : 0;
        const pidValidAndAlive = ownerPid > 0 && isPidAlive(ownerPid);
        const isIsolatedHeadless =
          Boolean(typeof raw === "object" && raw?.isolatedHeadlessActive === true) &&
          pidValidAndAlive &&
          exp > now;
        if (isIsolatedHeadless && !headedRunningCodeSet.has(k)) {
          runningHeadlessCodeSet.add(k);
          const launchedAt = Number(raw?.launchedAt || updatedMs || now);
          if (launchedAt > 0 && !runningHeadlessLaunchedAt.has(k)) {
            runningHeadlessLaunchedAt.set(k, launchedAt);
          }
          if (raw?.callerId && !runningHeadlessCallerByKey.has(k)) {
            runningHeadlessCallerByKey.set(k, String(raw.callerId));
          }
        }
        const isRunningNow = runningHeadlessCodeSet.has(k);
        const isFreshInFlightLaunch = updatedMs > 0 && now - updatedMs <= IN_FLIGHT_LAUNCH_WINDOW_MS;

        if (exp <= now || !pidValidAndAlive || (!isRunningNow && !isFreshInFlightLaunch)) {
          if (!isRunningNow) {
            delete locks[k];
            prunedCount++;
          }
          continue;
        }

        const reasonTag =
          typeof raw === "object" && raw?.reason
            ? `Priority Lock (${raw.reason})`
            : isPriority
              ? "Priority Agent Lock"
              : `Active Agent Lock (PID ${ownerPid})`;
        if (!lockLabelsByCode.has(k)) {
          lockLabelsByCode.set(k, reasonTag);
        }
      }
      if (prunedCount > 0) {
        try {
          if (hasLocksObject) parsed.updatedAt = new Date(now).toISOString();
          const tmpPath = `${filePath}.${process.pid}.tmp`;
          fs.writeFileSync(tmpPath, JSON.stringify(parsed, null, 2), "utf8");
          fs.renameSync(tmpPath, filePath);
        } catch {
          /* ignore prune write race */
        }
      }
    }
  }

  // 5. Active AI Agent Worker state files
  const activeWorkerByCode = new Map();
  const addActiveWorkerReason = (code, label) => {
    const c = normalizeCode(code);
    if (!c || !label) return;
    const prev = activeWorkerByCode.get(c);
    if (!prev) activeWorkerByCode.set(c, label);
    else if (!prev.includes(label)) activeWorkerByCode.set(c, `${prev} · ${label}`);
  };
  for (const [k, lockLabel] of lockLabelsByCode.entries()) {
    addActiveWorkerReason(k, lockLabel);
  }

  const mailState = skipDiskState ? null : readJsonSafe(path.join(P0002_ROOT, ".continuous-check-mail-worker.state.json"));
  if (mailState && typeof mailState === "object") {
    const statePidAlive = Number(mailState.pid) > 0 && isPidAlive(Number(mailState.pid));
    const lockAlive = isWorkerLockAlive("continuous-check-mail-worker");
    if (statePidAlive || lockAlive) {
      const pidSuffix = Number(mailState.pid) > 0 ? ` (PID ${mailState.pid})` : "";
      const bSteps = mailState.browserSteps && typeof mailState.browserSteps === "object" ? mailState.browserSteps : {};
      for (const [bCode, stepLabel] of Object.entries(bSteps)) {
        if (stepLabel) addActiveWorkerReason(bCode, `${stepLabel}${pidSuffix}`);
      }
      if (mailState.currentGmailBrowser) {
        const gc = normalizeCode(mailState.currentGmailBrowser);
        const acct = mailState.currentGmailAccount ? ` · ${mailState.currentGmailAccount}` : "";
        addCandidate(gc, `Gmail Auto-Login Lane${acct}`);
        if (!bSteps[gc]) addActiveWorkerReason(gc, `🔐 Gmail Auto-Login${acct}${pidSuffix}`);
      }
      if (mailState.currentOutlookBrowser) {
        const oc = normalizeCode(mailState.currentOutlookBrowser);
        const acct = mailState.currentOutlookAccount ? ` · ${mailState.currentOutlookAccount}` : "";
        addCandidate(oc, `Outlook Auto-Login / Alias Lane${acct}`);
        if (!bSteps[oc]) addActiveWorkerReason(oc, `📧 Outlook Auto-Login & Alias${acct}${pidSuffix}`);
      }
      if (mailState.currentServiceBrowser) {
        const sc = normalizeCode(mailState.currentServiceBrowser);
        const svc = mailState.currentServiceName ? ` (${mailState.currentServiceName})` : "";
        const acct = mailState.currentServiceAccount ? ` · ${mailState.currentServiceAccount}` : "";
        addCandidate(sc, `Service Auto-Login Lane${svc}${acct}`);
        if (!bSteps[sc]) addActiveWorkerReason(sc, `🌐 Service Auto-Login${svc}${acct}${pidSuffix}`);
      }
      for (const b of Array.isArray(mailState.gmailActiveBrowsers) ? mailState.gmailActiveBrowsers : []) {
        const c = normalizeCode(b);
        if (c && !activeWorkerByCode.has(c)) addActiveWorkerReason(c, `🔐 Gmail Auto-Login Worker${pidSuffix}`);
      }
      for (const b of Array.isArray(mailState.outlookActiveBrowsers) ? mailState.outlookActiveBrowsers : []) {
        const c = normalizeCode(b);
        if (c && !activeWorkerByCode.has(c)) addActiveWorkerReason(c, `📧 Outlook Auto-Login / Alias Worker${pidSuffix}`);
      }
      for (const b of Array.isArray(mailState.serviceActiveBrowsers) ? mailState.serviceActiveBrowsers : []) {
        const c = normalizeCode(b);
        if (c && !activeWorkerByCode.has(c)) addActiveWorkerReason(c, `🌐 AI/Media Service Auto-Login Worker${pidSuffix}`);
      }
      for (const b of Array.isArray(mailState.gmailWaitingBrowsers) ? mailState.gmailWaitingBrowsers : []) {
        const c = normalizeCode(b);
        if (c) addCandidate(c, "Gmail Auto-Login Lane");
      }
      for (const b of Array.isArray(mailState.outlookWaitingBrowsers) ? mailState.outlookWaitingBrowsers : []) {
        const c = normalizeCode(b);
        if (c) addCandidate(c, "Outlook Auto-Login / Alias Lane");
      }
      for (const b of Array.isArray(mailState.serviceWaitingBrowsers) ? mailState.serviceWaitingBrowsers : []) {
        const c = normalizeCode(b);
        if (c) addCandidate(c, "AI/Media Service Auto-Login Lane");
      }
      for (const b of Array.isArray(mailState.waitingBrowsers) ? mailState.waitingBrowsers : []) {
        const c = normalizeCode(b);
        if (c) addCandidate(c, "Continuous Mail/Service Worker");
      }
    }
  }

  const fwdState = skipDiskState ? null : readJsonSafe(path.join(P0002_ROOT, ".gmail-permanent-forward-worker.state.json"));
  if (fwdState && typeof fwdState === "object") {
    const statePidAlive = Number(fwdState.pid) > 0 && isPidAlive(Number(fwdState.pid));
    const lockAlive = isWorkerLockAlive("gmail-permanent-forward-worker");
    if (statePidAlive || lockAlive) {
      const pidSuffix = Number(fwdState.pid) > 0 ? ` (PID ${fwdState.pid})` : "";
      const fSteps = fwdState.browserSteps && typeof fwdState.browserSteps === "object" ? fwdState.browserSteps : {};
      for (const [bCode, stepLabel] of Object.entries(fSteps)) {
        if (stepLabel) addActiveWorkerReason(bCode, `${stepLabel}${pidSuffix}`);
      }
      if (fwdState.currentBrowser) {
        const fc = normalizeCode(fwdState.currentBrowser);
        const acct = fwdState.currentAccount ? ` · ${fwdState.currentAccount}` : "";
        addCandidate(fc, `Gmail Permanent Forward (c${fc}@infi28.com)${acct}`);
        if (!fSteps[fc]) {
          addActiveWorkerReason(fc, `📨 Gmail Server Forward (c${fc}@infi28.com)${acct}${pidSuffix}`);
        }
      }
      for (const b of Array.isArray(fwdState.activeBrowsers) ? fwdState.activeBrowsers : []) {
        const c = normalizeCode(b);
        if (c && !activeWorkerByCode.has(c)) {
          addActiveWorkerReason(c, `📨 Gmail Server Forward (c${c}@infi28.com)${pidSuffix}`);
        }
      }
      for (const b of Array.isArray(fwdState.waitingBrowsers) ? fwdState.waitingBrowsers : []) {
        const c = normalizeCode(b);
        if (c) addCandidate(c, `Gmail Permanent Forward (c${c}@infi28.com)`);
      }
    }
  }

  const boostMap = skipDiskState ? {} : readPriorityBoostMap();
  for (const [boostCode] of Object.entries(boostMap)) {
    if (/^\d{4,5}$/.test(boostCode)) {
      addCandidate(boostCode, "⚡ Priority Boosted (#1 in Queue)");
    }
  }

  const customWaitingFile = path.join(P0002_DATA_DIR, "agent-waiting-profiles.json");
  const customWaiting = skipDiskState ? null : readJsonSafe(customWaitingFile);
  if (customWaiting && typeof customWaiting === "object") {
    const batches = customWaiting.batches && typeof customWaiting.batches === "object" ? customWaiting.batches : {};
    let batchesDirty = false;
    for (const [batchKey, entry] of Object.entries(batches)) {
      if (!entry || typeof entry !== "object") continue;
      const exp = Number(entry.expiresAt || 0);
      const pid = Number(entry.pid || 0);
      if (exp > now && (pid <= 0 || isPidAlive(pid)) && Array.isArray(entry.codes)) {
        const label = entry.label || batchKey || "Agent Batch Queue";
        const keptCodes = [];
        let prunedAny = false;
        for (const rawCode of entry.codes) {
          const c = normalizeCode(rawCode);
          if (!c) {
            prunedAny = true;
            continue;
          }
          const numC = Number(c);
          const mirror100xx = numC >= 1 && numC <= 20 ? String(10000 + numC) : "";
          const isNowRunning =
            runningHeadlessCodeSet.has(c) ||
            headedRunningCodeSet.has(c) ||
            (mirror100xx && runningHeadlessCodeSet.has(mirror100xx));
          if (isNowRunning) {
            prunedAny = true;
            continue;
          }
          keptCodes.push(c);
          addCandidate(c, label);
        }
        if (prunedAny) {
          batchesDirty = true;
          if (keptCodes.length === 0) {
            delete batches[batchKey];
          } else {
            entry.codes = keptCodes;
            entry.updatedAt = new Date(now).toISOString();
          }
        }
      } else if (exp <= now || (pid > 0 && !isPidAlive(pid))) {
        delete batches[batchKey];
        batchesDirty = true;
      }
    }
    if (batchesDirty) {
      try {
        const tmpFp = `${customWaitingFile}.tmp.${process.pid}.${now}`;
        fs.writeFileSync(
          tmpFp,
          JSON.stringify({ updatedAt: new Date(now).toISOString(), batches }, null, 2),
          "utf8",
        );
        fs.renameSync(tmpFp, customWaitingFile);
      } catch {
        /* best-effort prune persist */
      }
    }
  }

  // 4b. Auto-ingest live fastQueueNext10 / nextQueue10 from P0002 mail/service daemons
  const daemonStatusSources = [
    {
      file: path.join(P0002_DATA_DIR, "gmail-daemon4-status.json"),
      queueField: "fastQueueNext10",
      currentField: "currentFastBrowserCode",
      label: "⏳ Queue (gmail-daemon4)",
      activeLabel: "📬 Gmail Daemon4",
    },
    {
      file: path.join(P0002_DATA_DIR, "outlook-daemon1-status.json"),
      queueField: "nextQueue10",
      currentField: "currentBrowserCode",
      label: "⏳ Queue (outlook-daemon1)",
      activeLabel: "📨 Outlook Daemon1",
    },
  ];
  for (const ds of skipDiskState ? [] : daemonStatusSources) {
    const doc = readJsonSafe(ds.file);
    if (!doc || typeof doc !== "object") continue;
    const pid = Number(doc.pid || 0);
    const upMs = doc.updatedAt ? Date.parse(doc.updatedAt) : 0;
    const alive = pid > 0 ? isPidAlive(pid) : upMs > 0 && now - upMs < 10 * 60_000;
    if (!alive) continue;
    const pidSuffix = pid > 0 ? ` (PID ${pid})` : "";
    const curCode = normalizeCode(doc[ds.currentField]);
    if (curCode && !activeWorkerByCode.has(curCode)) {
      addActiveWorkerReason(curCode, `${ds.activeLabel}${pidSuffix}`);
    }
    const activeArr = Array.isArray(doc.activeBrowsers) ? doc.activeBrowsers : [];
    for (const ab of activeArr) {
      const ac = normalizeCode(ab);
      if (ac && !activeWorkerByCode.has(ac)) {
        addActiveWorkerReason(ac, `${ds.activeLabel}${pidSuffix}`);
      }
    }
    const qArr = Array.isArray(doc[ds.queueField]) ? doc[ds.queueField] : [];
    for (const qb of qArr) {
      const qc = normalizeCode(qb);
      if (!qc) continue;
      if (!runningHeadlessCodeSet.has(qc) && !headedRunningCodeSet.has(qc)) {
        addCandidate(qc, ds.label);
      }
    }
  }

  const g1List = skipDiskState ? [] : pruneAndReadG1SessionsFile(G1_SESSIONS_FILE, { now });
  for (const s of g1List) {
    if (!s || typeof s !== "object") continue;
    if (String(s.stage || "") === "completed" || String(s.status || "") === "verified") continue;
    const code = normalizeCode(s.profileCode || s.senderCode || s.senderProfile);
    if (!code) continue;
    const updatedMs = s.updatedAt ? Date.parse(s.updatedAt) : 0;
    const pidNum = Number(s.pid || 0);
    if (updatedMs > 0 && now - updatedMs < 45 * 60_000 && (pidNum <= 0 || isPidAlive(pidNum))) {
      const stageStr = s.stage ? ` · ${s.stage}` : "";
      const emailStr = s.memberEmail ? ` (${s.memberEmail})` : "";
      addActiveWorkerReason(code, `💬 G1 Support${emailStr}${stageStr}`);
    }
  }

  // Remove any code/id that is ALREADY running in Headless mode
  for (const c of runningHeadlessCodeSet) candidateCodes.delete(c);
  for (const id of runningHeadlessIdSet) candidateIds.delete(id);

  // 6. Resolve against SQLite `profiles` table
  const waitingIds = [];
  const waitingCodes = [];
  const waitingReasons = {};
  const headlessReasons = {};
  if (isDatabaseReady()) {
    try {
      const db = getDb();
      if (runningHeadlessIdSet.size > 0 || runningHeadlessCodeSet.size > 0) {
        const hIds = [...runningHeadlessIdSet];
        const hCodes = [...runningHeadlessCodeSet];
        const hClauses = [];
        const hParams = [];
        if (hIds.length > 0) {
          hClauses.push(`id IN (${hIds.map(() => "?").join(", ")})`);
          hParams.push(...hIds);
        }
        if (hCodes.length > 0) {
          hClauses.push(`name IN (${hCodes.map(() => "?").join(", ")})`);
          hParams.push(...hCodes);
        }
        const hRows = db
          .prepare(`SELECT id, name FROM profiles WHERE ${hClauses.join(" OR ")}`)
          .all(...hParams);
        const resolvedHeadlessIds = new Set();
        const resolvedHeadlessCodes = new Set();
        for (const hr of hRows) {
          const hid = String(hr.id || "");
          const hname = String(hr.name || "");
          if (hid) resolvedHeadlessIds.add(hid);
          if (hname) resolvedHeadlessCodes.add(hname);
          const numCode = Number(hname);
          const callerLabel = runningHeadlessCallerByKey.get(hname) || runningHeadlessCallerByKey.get(hid) || "";
          const workerDesc = formatHeadlessWorkerLabel(
            activeWorkerByCode.get(hname),
            rawReasons.get(hname) || rawReasons.get(hid),
            callerLabel,
            numCode,
          );
          let launchedMs = runningHeadlessLaunchedAt.get(hid) || runningHeadlessLaunchedAt.get(hname) || 0;
          const sc = readJsonSafe(path.join("D:\\StealthBrowser\\profiles", hid, "stealth-pid.json"));
          if (!launchedMs && Number(sc?.launchedAt) > 0) launchedMs = Number(sc.launchedAt);
          if (Number(sc?.pid) > 0) trackedHeadlessPids.add(Number(sc.pid));
          const elapsedStr = launchedMs > 0 ? ` · Elapsed: ${formatElapsedDuration(now - launchedMs)}` : "";
          const fullDesc = `${workerDesc}${elapsedStr}`;
          if (hid) headlessReasons[hid] = fullDesc;
          if (hname) headlessReasons[hname] = fullDesc;
        }
        runningHeadlessIdSet.clear();
        for (const hid of resolvedHeadlessIds) runningHeadlessIdSet.add(hid);
        runningHeadlessCodeSet.clear();
        for (const hname of resolvedHeadlessCodes) runningHeadlessCodeSet.add(hname);
      }

      const openingRows = db
        .prepare("SELECT id, name, headless, updated_at FROM profiles WHERE status = 'opening'")
        .all();
      const recentMap = globalThis.__STEALTH_RECENT_HEADLESS_PROFILE_IDS__;
      for (const r of openingRows) {
        const rid = String(r.id || "");
        const rname = String(r.name || "");
        if (!rid || runningHeadlessIdSet.has(rid) || headedRunningIdSet.has(rid)) continue;
        const upMs = r.updated_at ? Date.parse(r.updated_at) : 0;
        if (upMs && now - upMs > 30_000) continue;
        const recentAt = recentMap instanceof Map ? Number(recentMap.get(rid) || 0) : 0;
        const rCode = extractProfileCode(rname, rid) || normalizeCode(rname);
        const isHeadlessOpening = Boolean(
          Number(r.headless) === 1 ||
            sessionManager?._waitingHeadlessIds?.has(rid) ||
            sessionManager?._waitingHeadlessCodes?.has(rname) ||
            (rCode && sessionManager?._waitingHeadlessCodes?.has(rCode)) ||
            (recentAt > 0 && now - recentAt < 120_000) ||
            activeWorkerByCode.has(rname) ||
            (rCode && activeWorkerByCode.has(rCode)) ||
            /^9\d{3}$/.test(rCode || rname),
        );
        if (isHeadlessOpening) {
          addCandidate(rid, "Opening Headless Browser");
        }
      }

      const codesArr = [...candidateCodes];
      const idsArr = [...candidateIds];
      if (codesArr.length > 0 || idsArr.length > 0) {
        const clauses = [];
        const params = [];
        if (codesArr.length > 0) {
          clauses.push(`name IN (${codesArr.map(() => "?").join(", ")})`);
          params.push(...codesArr);
        }
        if (idsArr.length > 0) {
          clauses.push(`id IN (${idsArr.map(() => "?").join(", ")})`);
          params.push(...idsArr);
        }
        const matchedRows = db
          .prepare(`SELECT id, name FROM profiles WHERE ${clauses.join(" OR ")} ORDER BY name ASC`)
          .all(...params);
        const seenIds = new Set();
        for (const row of matchedRows) {
          const rid = String(row.id || "");
          const rname = String(row.name || "");
          if (!rid || seenIds.has(rid) || runningHeadlessIdSet.has(rid) || runningHeadlessCodeSet.has(rname)) {
            continue;
          }
          seenIds.add(rid);
          waitingIds.push(rid);
          waitingCodes.push(rname);
          const reasonParts = [rawReasons.get(rname), rawReasons.get(rid)]
            .filter(Boolean)
            .flatMap((s) => String(s).split(" · "))
            .map((s) => s.trim())
            .filter(Boolean);
          const combinedReason = [...new Set(reasonParts)].join(" · ") || "AI Agent Headless Queue";
          waitingReasons[rid] = combinedReason;
          waitingReasons[rname] = combinedReason;
        }
      }
    } catch {
      /* ignore DB query error */
    }
  }

  try {
    const externalRoots = Array.isArray(ctx?.externalHeadlessRoots)
      ? ctx.externalHeadlessRoots
      : (!process.env.NODE_TEST_CONTEXT &&
          process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE !== "1" &&
          process.env.STEALTH_DISABLE_EXTERNAL_HEADLESS_SCAN !== "1") ||
          ctx?.includeExternalFleet === true
        ? listExternalHeadlessBrowserRootsNative({
            trackedPids: [...trackedHeadlessPids],
            trackedDirs: [...trackedHeadlessDirs],
            trackedPorts: [...trackedHeadlessPorts],
            forceFresh: Boolean(ctx?.force),
          })
        : [];
    for (const ext of Array.isArray(externalRoots) ? externalRoots : []) {
      const pidNum = Number(ext?.pid || 0);
      if (!Number.isInteger(pidNum) || pidNum <= 0) continue;
      const launchedAt = Number(ext?.launchedAt || 0);
      const elapsedStr =
        launchedAt > 0 ? ` · Elapsed: ${formatElapsedDuration(Math.max(1000, now - launchedAt))}` : "";
      const callerLabel = String(ext?.callerLabel || "External Fleet (chrome-headless-shell)").trim();
      const desc = `${callerLabel}${elapsedStr}`;

      const dirMatch = String(ext?.userDataDir || "").match(/[\\/]profiles[\\/]([0-9a-f-]{36})$/i);
      let matchedDbRow = null;
      if (dirMatch && isDatabaseReady()) {
        try {
          matchedDbRow = getDb().prepare("SELECT id, name FROM profiles WHERE id = ? LIMIT 1").get(dirMatch[1]);
        } catch {
          matchedDbRow = null;
        }
      }
      if (matchedDbRow?.id && !headedRunningIdSet.has(String(matchedDbRow.id))) {
        const hid = String(matchedDbRow.id);
        const hname = String(matchedDbRow.name || "");
        runningHeadlessIdSet.add(hid);
        if (hname) runningHeadlessCodeSet.add(hname);
        headlessReasons[hid] = desc;
        if (hname) headlessReasons[hname] = desc;
        continue;
      }

      const extKey = `ext-pid-${pidNum}`;
      if (ctx?.includeExtPidInIds === true) {
        runningHeadlessIdSet.add(extKey);
      }
      runningHeadlessCodeSet.add(extKey);
      headlessReasons[extKey] = desc;
    }
  } catch {
    /* ignore external headless scan error */
  }

  const activityLogs = skipDiskState
    ? { ...(global.__stealthPiggybackActivityLogs || {}) }
    : readProfileActivityLogsMap();
  const piggybackMap = global.__stealthPiggybackActivityLogs || {};
  global.__stealthPiggybackActivityLogs = piggybackMap;
  const nowIso = new Date(now).toISOString();
  const stripElapsed = (s) => String(s || "").replace(/\s*·\s*Elapsed:\s*[^·]+$/i, "").trim();

  const upsertPiggyback = (key, fullText, stage = "active", source = "state-piggyback") => {
    if (!key || !fullText) return;
    const explicit = activityLogs[key];
    // Preserve explicit real-time logs pushed within the last 10 minutes (e.g. G1 Support Watcher)
    if (explicit && explicit.source && !isTransientPiggybackLogEntry(explicit)) {
      const expMs = explicit.updatedAt ? Date.parse(explicit.updatedAt) : 0;
      if (expMs > 0 && now - expMs < 10 * 60_000) return;
    }
    const prev = piggybackMap[key] || explicit || {};
    const prevHistory = Array.isArray(prev.history) ? prev.history : [];
    const baseKey = stripElapsed(fullText);
    const topBaseKey = prevHistory[0]?.text ? stripElapsed(prevHistory[0].text) : "";
    let nextHistory;
    if (topBaseKey && topBaseKey === baseKey) {
      nextHistory = [{ text: fullText, at: prevHistory[0].at || nowIso }, ...prevHistory.slice(1)].slice(0, 5);
    } else {
      nextHistory = [
        { text: fullText, at: nowIso },
        ...prevHistory.filter((h) => h && stripElapsed(h.text) !== baseKey),
      ].slice(0, 5);
    }
    const entry = {
      ...(prev.code ? { code: prev.code } : /^\d{4,5}$/.test(key) ? { code: key } : {}),
      text: fullText,
      stage,
      source,
      updatedAt: nowIso,
      history: nextHistory,
    };
    piggybackMap[key] = entry;
    activityLogs[key] = entry;
  };

  const liveStateKeys = new Set();
  for (const [k, hr] of Object.entries(headlessReasons)) {
    liveStateKeys.add(k);
    upsertPiggyback(k, `👻 ${hr}`, "headless", "state-piggyback");
  }
  for (const [k, wr] of Object.entries(waitingReasons)) {
    if (!headlessReasons[k]) {
      liveStateKeys.add(k);
      upsertPiggyback(k, `⏳ ${wr}`, "waiting", "state-piggyback");
    }
  }
  for (const [k, hdr] of Object.entries(headedDeferredReasons)) {
    liveStateKeys.add(k);
    upsertPiggyback(k, `⏳ ${hdr}`, "headed_deferred", "state-piggyback");
  }
  for (const [code, wDesc] of activeWorkerByCode.entries()) {
    if (!headlessReasons[code] && !waitingReasons[code]) {
      liveStateKeys.add(code);
      upsertPiggyback(code, `⚙️ ${wDesc}`, "worker", "state-piggyback");
    }
  }
  for (const k of Object.keys(piggybackMap)) {
    if (!liveStateKeys.has(k)) {
      delete piggybackMap[k];
    }
  }
  for (const [k, entry] of Object.entries(activityLogs)) {
    if (!liveStateKeys.has(k) && isTransientPiggybackLogEntry(entry)) {
      delete activityLogs[k];
    }
  }

  const headedReasons = {};
  for (const hid of headedRunningIdSet) {
    const hCode = headedCodeById.get(hid) || extractProfileCode("", hid) || "";
    const portVal = headedDebugPortByKey.get(hid) || (hCode ? headedDebugPortByKey.get(hCode) : 0) || 0;
    const launchedMs = headedLaunchedAt.get(hid) || (hCode ? headedLaunchedAt.get(hCode) : 0) || 0;
    const parts = [];
    if (portVal > 0) parts.push(`Port ${portVal}`);
    const baseLabel = `User Headed Session${parts.length > 0 ? ` (${parts.join(" · ")})` : ""}`;
    const elapsedStr = launchedMs > 0 ? ` · Elapsed: ${formatElapsedDuration(now - launchedMs)}` : "";
    const fullHeadedDesc = `${baseLabel}${elapsedStr}`;
    headedReasons[hid] = fullHeadedDesc;
    if (hCode) headedReasons[hCode] = fullHeadedDesc;
  }
  for (const hCode of headedRunningCodeSet) {
    if (headedReasons[hCode]) continue;
    const portVal = headedDebugPortByKey.get(hCode) || 0;
    const launchedMs = headedLaunchedAt.get(hCode) || 0;
    const parts = [];
    if (portVal > 0) parts.push(`Port ${portVal}`);
    const baseLabel = `User Headed Session${parts.length > 0 ? ` (${parts.join(" · ")})` : ""}`;
    const elapsedStr = launchedMs > 0 ? ` · Elapsed: ${formatElapsedDuration(now - launchedMs)}` : "";
    headedReasons[hCode] = `${baseLabel}${elapsedStr}`;
  }

  const result = {
    waitingIds,
    waitingCodes,
    waitingReasons,
    headlessReasons,
    headedReasons,
    activityLogs,
    waitingCount: waitingIds.length,
    runningHeadlessIds: [...runningHeadlessIdSet],
    runningHeadlessCodes: [...runningHeadlessCodeSet],
    headedRunningIds: [...headedRunningIdSet],
    headedRunningCodes: [...headedRunningCodeSet],
  };
  _waitingStateCache = { at: Date.now(), value: result };
  return result;
}

module.exports = {
  collectWaitingAgentHeadlessState,
  healStaleFailedProfiles,
  boostWaitingAgentProfile,
  upsertAgentWaitingBatch,
  readPriorityBoostMap,
  recordProfileActivityLog,
  readProfileActivityLogsMap,
  normalizeCallerWorkerLabel,
  formatHeadlessWorkerLabel,
  pruneAndReadG1SessionsFile,
};
