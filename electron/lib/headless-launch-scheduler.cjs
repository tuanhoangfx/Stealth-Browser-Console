"use strict";
/**
 * Priority-Aware Headless Launch Scheduler (`:6004` / `SessionManager`).
 *
 * Replaces raw FIFO pacing (`#headlessLaunchTail`) so interactive/order/support/Video-Flow
 * (`Tier 0`) launches never wait behind bulk background farm sweeps (`Tier 2`), while
 * anti-starvation aging guarantees background callers still progress under sustained load.
 */

const PRIORITY_TIERS = Object.freeze({
  CRITICAL: 0,
  NORMAL: 1,
  BACKGROUND: 2,
});

const TIER_NAMES = Object.freeze({
  [PRIORITY_TIERS.CRITICAL]: "critical",
  [PRIORITY_TIERS.NORMAL]: "normal",
  [PRIORITY_TIERS.BACKGROUND]: "background",
});

const CRITICAL_CALLER_RE =
  /(?:^|:|-)(?:inline(?:-\d+)?|p0005|order|warranty|g1-family|p0006|flow|support|appeal|smoke|cdp|revoke-expired-action-orders)(?:-|$)/i;
const BACKGROUND_CALLER_RE =
  /(?:fleet-autologin|muse-fleet|fasttrack|totp-and-tiktok|autonomous-maintainer|continuous-check-mail|mobile-farm-master|outlook-cooldown|recheck-appealed|outlook-forwarding|auto-onboard|multi-method-fb|fanpage-fleet|kaizen-account|appeal-antigravity|reconcile-cloud-ag|outlook-alias|manus-quillbot|restock-watch|waitlist-sweep|run-gmail-daemon|run-outlook-daemon)/i;

function extractCodeStr(profile) {
  const raw = String(profile?.name || profile?.profileCode || profile?.id || "").trim();
  const m = raw.match(/^(?:#)?(\d{1,5})\b/);
  return m ? m[1].padStart(4, "0") : "";
}

function classifyHeadlessLaunchPriority({
  profile = null,
  callerId = "",
  priority = undefined,
  supportChatProtected = false,
  priorityLocked = false,
} = {}) {
  const rawPriority = priority !== undefined ? priority : profile?.priority;
  const normPrio = String(rawPriority ?? "").trim().toLowerCase();
  const normCaller = String(callerId || profile?.callerId || profile?.agentCaller || profile?.daemonId || "")
    .trim()
    .toLowerCase();
  const codeStr = extractCodeStr(profile);
  const codeNum = Number(codeStr);
  const isSmokePool = Number.isInteger(codeNum) && codeNum >= 9000 && codeNum <= 9999;
  const isPersonalMirror100xx = Number.isInteger(codeNum) && codeNum >= 10001 && codeNum <= 10020;

  if (
    rawPriority === 0 ||
    normPrio === "0" ||
    normPrio === "high" ||
    normPrio === "critical" ||
    supportChatProtected ||
    profile?.supportChatProtected === true ||
    priorityLocked
  ) {
    return {
      tier: PRIORITY_TIERS.CRITICAL,
      tierName: TIER_NAMES[PRIORITY_TIERS.CRITICAL],
      callerId: normCaller || "agent:inline",
      reason: supportChatProtected || profile?.supportChatProtected ? "support_chat" : priorityLocked ? "priority_lock" : "explicit_high",
    };
  }

  if (
    rawPriority === 2 ||
    normPrio === "2" ||
    normPrio === "low" ||
    normPrio === "background"
  ) {
    return {
      tier: PRIORITY_TIERS.BACKGROUND,
      tierName: TIER_NAMES[PRIORITY_TIERS.BACKGROUND],
      callerId: normCaller || "agent:background",
      reason: "explicit_background",
    };
  }

  if ((isSmokePool || isPersonalMirror100xx) && !BACKGROUND_CALLER_RE.test(normCaller)) {
    return {
      tier: PRIORITY_TIERS.CRITICAL,
      tierName: TIER_NAMES[PRIORITY_TIERS.CRITICAL],
      callerId: normCaller || "agent:inline",
      reason: isSmokePool ? "smoke_pool_9xxx" : "personal_mirror_100xx",
    };
  }
  if (CRITICAL_CALLER_RE.test(normCaller) && !BACKGROUND_CALLER_RE.test(normCaller)) {
    return {
      tier: PRIORITY_TIERS.CRITICAL,
      tierName: TIER_NAMES[PRIORITY_TIERS.CRITICAL],
      callerId: normCaller || "agent:inline",
      reason: "critical_caller",
    };
  }

  if (BACKGROUND_CALLER_RE.test(normCaller)) {
    return {
      tier: PRIORITY_TIERS.BACKGROUND,
      tierName: TIER_NAMES[PRIORITY_TIERS.BACKGROUND],
      callerId: normCaller,
      reason: "background_bulk_caller",
    };
  }

  return {
    tier: PRIORITY_TIERS.NORMAL,
    tierName: TIER_NAMES[PRIORITY_TIERS.NORMAL],
    callerId: normCaller || "agent:inline",
    reason: "normal_caller",
  };
}

function resolvePerCallerCapForTier(tier, { maxStandard = 8, maxBackground = 4 } = {}) {
  const stdCap = Math.max(
    1,
    Math.min(20, Number(process.env.STEALTH_MAX_HEADLESS_PER_CALLER || maxStandard) || maxStandard),
  );
  if (tier === PRIORITY_TIERS.BACKGROUND) {
    const bgCap = Math.max(
      1,
      Math.min(stdCap, Number(process.env.STEALTH_MAX_BACKGROUND_PER_CALLER || maxBackground) || maxBackground),
    );
    return bgCap;
  }
  return stdCap;
}

function resolveIdleTtlForTier(tier, defaultIdleMs = 180_000) {
  const base = Math.max(15_000, Number(defaultIdleMs) || 180_000);
  if (tier === PRIORITY_TIERS.BACKGROUND) {
    const bgIdle = Number(process.env.STEALTH_BACKGROUND_IDLE_TTL_MS || 90_000);
    return Math.min(base, Math.max(15_000, Number.isFinite(bgIdle) ? bgIdle : 90_000));
  }
  return base;
}

class HeadlessLaunchScheduler {
  #minGapMs;
  #agingMs;
  #nowFn;
  #getActiveCount;
  #getMaxConcurrency;
  #maxActiveBackground;
  #maxActiveTotal;
  #maxConcurrencyHoldMs;
  #waiters = [];
  #seq = 0;
  #pumping = false;
  #pumpTimer = null;
  #lastAdmittedAt = 0;
  #totalAdmitted = 0;
  #totalPromoted = 0;
  #totalWaitMs = 0;
  #admittedByTier = { critical: 0, normal: 0, background: 0 };

  constructor({
    minGapMs = 3000,
    agingMs = 45_000,
    nowFn = () => Date.now(),
    getActiveCount = null,
    getMaxConcurrency = null,
    maxActiveBackground = Number(process.env.STEALTH_SCHEDULER_MAX_BG_HEADLESS) || 34,
    maxActiveTotal = Number(process.env.STEALTH_SCHEDULER_MAX_TOTAL_HEADLESS) || 40,
    maxConcurrencyHoldMs = Number(process.env.STEALTH_SCHEDULER_MAX_HOLD_MS) || 15_000,
  } = {}) {
    this.#minGapMs = Math.max(0, Number(minGapMs) || 0);
    this.#agingMs = Math.max(1000, Number(agingMs) || 45_000);
    this.#nowFn = typeof nowFn === "function" ? nowFn : () => Date.now();
    this.#getActiveCount = typeof getActiveCount === "function" ? getActiveCount : null;
    this.#getMaxConcurrency = typeof getMaxConcurrency === "function" ? getMaxConcurrency : null;
    this.#maxActiveBackground = Math.max(1, Number(maxActiveBackground) || 34);
    this.#maxActiveTotal = Math.max(this.#maxActiveBackground, Number(maxActiveTotal) || 40);
    this.#maxConcurrencyHoldMs = Math.max(1000, Number(maxConcurrencyHoldMs) || 15_000);
  }

  #capForTier(tier) {
    if (tier === PRIORITY_TIERS.CRITICAL) return Infinity;
    if (this.#getMaxConcurrency) {
      const dynamicMax = Math.max(4, Number(this.#getMaxConcurrency() || 0) || this.#maxActiveTotal);
      if (tier >= PRIORITY_TIERS.BACKGROUND) {
        return Math.max(1, Math.round(dynamicMax * 0.85));
      }
      return dynamicMax;
    }
    if (tier >= PRIORITY_TIERS.BACKGROUND) return this.#maxActiveBackground;
    return this.#maxActiveTotal;
  }

  #canAdmitForConcurrency(effectiveTier, enqueuedAt, now) {
    if (!this.#getActiveCount) return true;
    const cap = this.#capForTier(effectiveTier);
    if (!Number.isFinite(cap)) return true;
    const heldMs = Math.max(0, now - enqueuedAt);
    const holdLimit =
      effectiveTier >= PRIORITY_TIERS.BACKGROUND
        ? Math.max(this.#maxConcurrencyHoldMs, this.#agingMs)
        : this.#maxConcurrencyHoldMs;
    if (heldMs >= holdLimit) return true;
    const activeCount = Math.max(0, Number(this.#getActiveCount() || 0));
    return activeCount < cap;
  }

  #effectiveTier(waiter, now) {
    const waitMs = Math.max(0, now - waiter.enqueuedAt);
    const steps = Math.floor(waitMs / this.#agingMs);
    const eff = Math.max(PRIORITY_TIERS.CRITICAL, waiter.baseTier - steps);
    return { effectiveTier: eff, promoted: eff < waiter.baseTier };
  }

  #pickNextWaiterIndex(now) {
    if (this.#waiters.length === 0) return -1;
    let bestIdx = -1;
    let bestEff = Infinity;
    for (let i = 0; i < this.#waiters.length; i += 1) {
      const w = this.#waiters[i];
      const { effectiveTier } = this.#effectiveTier(w, now);
      if (!this.#canAdmitForConcurrency(effectiveTier, w.enqueuedAt, now)) continue;
      if (
        bestIdx < 0 ||
        effectiveTier < bestEff ||
        (effectiveTier === bestEff && w.enqueuedAt < this.#waiters[bestIdx].enqueuedAt) ||
        (effectiveTier === bestEff && w.enqueuedAt === this.#waiters[bestIdx].enqueuedAt && w.seq < this.#waiters[bestIdx].seq)
      ) {
        bestIdx = i;
        bestEff = effectiveTier;
      }
    }
    return bestIdx;
  }

  #schedulePump(delayMs = 0) {
    if (this.#pumpTimer || this.#pumping) return;
    const waitMs = Math.max(0, Math.ceil(delayMs));
    this.#pumpTimer = setTimeout(() => {
      this.#pumpTimer = null;
      this.#pump();
    }, waitMs);
  }

  notifyCapacityChanged() {
    if (this.#waiters.length === 0) return;
    if (this.#pumpTimer) {
      clearTimeout(this.#pumpTimer);
      this.#pumpTimer = null;
    }
    const now = this.#nowFn();
    const remain = this.#lastAdmittedAt > 0 ? Math.max(0, this.#minGapMs - (now - this.#lastAdmittedAt)) : 0;
    this.#schedulePump(remain);
  }

  #pump() {
    if (this.#pumping || this.#waiters.length === 0) return;
    this.#pumping = true;
    let blockedByConcurrency = false;
    try {
      const now = this.#nowFn();
      const elapsed = now - this.#lastAdmittedAt;
      if (this.#lastAdmittedAt > 0 && elapsed < this.#minGapMs) {
        this.#schedulePump(this.#minGapMs - elapsed);
        return;
      }
      const idx = this.#pickNextWaiterIndex(now);
      if (idx < 0) {
        if (this.#waiters.length > 0) blockedByConcurrency = true;
        return;
      }
      const [winner] = this.#waiters.splice(idx, 1);
      const { effectiveTier, promoted } = this.#effectiveTier(winner, now);
      if (promoted) this.#totalPromoted += 1;
      const waitMs = Math.max(0, now - winner.enqueuedAt);
      this.#lastAdmittedAt = now;
      this.#totalAdmitted += 1;
      this.#totalWaitMs += waitMs;
      const tierKey = TIER_NAMES[winner.baseTier] || "normal";
      this.#admittedByTier[tierKey] = (this.#admittedByTier[tierKey] || 0) + 1;
      winner.resolve({
        tier: winner.baseTier,
        effectiveTier,
        tierName: tierKey,
        promoted,
        waitMs,
        callerId: winner.callerId,
        reason: winner.reason,
      });
    } finally {
      this.#pumping = false;
      if (this.#waiters.length > 0) {
        const nowAfter = this.#nowFn();
        const remain = this.#lastAdmittedAt > 0 ? Math.max(0, this.#minGapMs - (nowAfter - this.#lastAdmittedAt)) : 0;
        const retryDelay = blockedByConcurrency ? Math.max(remain, 250) : remain;
        this.#schedulePump(retryDelay);
      }
    }
  }

  acquire(meta = {}) {
    const info =
      typeof meta?.tier === "number"
        ? {
            tier: Math.max(0, Math.min(2, Math.trunc(meta.tier))),
            tierName: TIER_NAMES[Math.max(0, Math.min(2, Math.trunc(meta.tier)))] || "normal",
            callerId: String(meta.callerId || "agent:inline"),
            reason: String(meta.reason || "explicit"),
          }
        : classifyHeadlessLaunchPriority(meta);

    const now = this.#nowFn();
    const canAdmitImmediately =
      this.#waiters.length === 0 &&
      !this.#pumping &&
      !this.#pumpTimer &&
      (this.#lastAdmittedAt === 0 || now - this.#lastAdmittedAt >= this.#minGapMs) &&
      this.#canAdmitForConcurrency(info.tier, now, now);

    if (canAdmitImmediately) {
      this.#lastAdmittedAt = now;
      this.#totalAdmitted += 1;
      this.#admittedByTier[info.tierName] = (this.#admittedByTier[info.tierName] || 0) + 1;
      return Promise.resolve({
        tier: info.tier,
        effectiveTier: info.tier,
        tierName: info.tierName,
        promoted: false,
        waitMs: 0,
        callerId: info.callerId,
        reason: info.reason,
      });
    }

    return new Promise((resolve) => {
      this.#waiters.push({
        seq: ++this.#seq,
        baseTier: info.tier,
        callerId: info.callerId,
        reason: info.reason,
        enqueuedAt: now,
        resolve,
      });
      const remain = this.#lastAdmittedAt > 0 ? Math.max(0, this.#minGapMs - (now - this.#lastAdmittedAt)) : 0;
      const concurrencyDelay = this.#canAdmitForConcurrency(info.tier, now, now) ? 0 : 250;
      this.#schedulePump(Math.max(remain, concurrencyDelay));
    });
  }

  getStats() {
    const queuedByTier = { critical: 0, normal: 0, background: 0 };
    for (const w of this.#waiters) {
      const k = TIER_NAMES[w.baseTier] || "normal";
      queuedByTier[k] = (queuedByTier[k] || 0) + 1;
    }
    return {
      queued: this.#waiters.length,
      queuedByTier,
      minGapMs: this.#minGapMs,
      agingMs: this.#agingMs,
      totalAdmitted: this.#totalAdmitted,
      admittedByTier: { ...this.#admittedByTier },
      totalPromoted: this.#totalPromoted,
      avgWaitMs: this.#totalAdmitted > 0 ? Math.round(this.#totalWaitMs / this.#totalAdmitted) : 0,
      lastAdmittedAt: this.#lastAdmittedAt ? new Date(this.#lastAdmittedAt).toISOString() : null,
    };
  }
}

module.exports = {
  PRIORITY_TIERS,
  TIER_NAMES,
  classifyHeadlessLaunchPriority,
  resolvePerCallerCapForTier,
  resolveIdleTtlForTier,
  HeadlessLaunchScheduler,
};
