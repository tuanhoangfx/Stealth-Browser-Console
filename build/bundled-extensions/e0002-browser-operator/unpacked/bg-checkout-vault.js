/**
 * Background Checkout Card Vault & User-Scoped ChatGPT Plan Sync (`bg-checkout-vault.js`).
 * Uses `supabase-rest-client.js` with short SWR caching so card selection never hangs on "Loading...".
 */

import { restGetJson, restPatchJson, swrCacheGet, swrCacheSet } from "./supabase-rest-client.js";

const STORAGE_CHECKOUT_CARDS_CACHE = "e0002-checkout-cards-cache-v1";
const CHECKOUT_CARDS_CACHE_TTL_MS = 60_000;

const KNOWN_TRIAL_CLAIMED_ALIASES = new Set(["msb-0516"]);
const KNOWN_DECLINED_ALIASES = new Set([
  "mb-bank-0819",
  "mb-bank-7173",
  "mb-bank-7603",
  "mb-bank-7967",
  "mb-bank-5339",
  "mb-bank-8824",
  "mb-bank-2114",
  "mb-bank-1800",
  "mb-bank-6697",
  "mb-bank-3249",
  "mb-bank-0865",
  "mb-bank-8153",
  "mb-bank-3784",
  "mb-bank-0212",
  "mb-bank-3864",
  "mb-bank-5921",
  "mb-bank-9728",
  "mb-bank-4422",
  "mb-bank-3140",
  "mb-bank-8190",
  "vietcombank-4853",
  "vietcombank-5055",
  "cake-0516",
  "scb-2114",
  "bidv-1916",
  "acb-1234",
  "vp-bank-0063",
  "tp-bank-0613",
  "liobank-9315",
  "liobank-2372",
]);

const PREFERRED_CARD_ORDER = [
  "visa-5623",
  "mb-bank-0400",
  "mb-bank-6169",
  "mb-bank-3863",
  "mb-bank-3478",
  "mb-bank-7302",
  "mb-bank-7528",
];

export function normalizeCandidateCard(raw = {}) {
  const number = String(raw.number || raw.pan || raw.account || "").replace(/\D/g, "");
  const cvc = String(raw.cvc || raw.cvv || raw.password || "").replace(/\D/g, "");
  const rawExp = String(raw.expiry || raw.bank_login_id || raw.exp?.formatted || "").trim();
  const expDigits = rawExp.replace(/\D/g, "");
  let mm = "";
  let yy = "";
  if (expDigits.length === 4) {
    mm = expDigits.slice(0, 2);
    yy = expDigits.slice(2, 4);
  } else if (expDigits.length === 6) {
    mm = expDigits.slice(0, 2);
    yy = expDigits.slice(4, 6);
  }
  if (number.length < 13 || !mm || !yy || cvc.length < 3) return null;
  const last4 = number.slice(-4);
  const bankName = String(raw.bankName || raw.bank_name || "MB Bank").trim();
  const alias = String(raw.alias || `${bankName.toLowerCase().replace(/\s+/g, "-")}-${last4}`).toLowerCase();
  const name = String(raw.name || raw.bank_holder || "HOANG ANH TUAN").trim();
  return {
    id: raw.id || "",
    alias,
    last4,
    bankName,
    maskedCard: `**** **** **** ${last4}`,
    card: {
      number,
      cvc,
      expiry: `${mm}/${yy}`,
      mmyy: `${mm}${yy}`,
      exp: { mm, yy, mmyy: `${mm}${yy}`, formatted: `${mm}/${yy}` },
      name,
      addressLine1: String(raw.addressLine1 || "123 Nguyen Trai").trim(),
      city: String(raw.city || "Ha Noi").trim(),
      state: String(raw.state || "Ha Noi").trim(),
      postalCode: String(raw.postalCode || "100000").trim(),
      country: String(raw.country || "VN").trim(),
    },
  };
}

export async function fetchCandidateCardsPool(
  dataAuth,
  { fetchP0026Json, stealthApiBase = "http://127.0.0.1:6003", forceRefresh = false } = {},
) {
  const stored = await chrome.storage.local.get(["checkoutDeclinedAliases", "checkoutActiveCardIndex"]);
  const declinedSet = new Set([
    ...KNOWN_TRIAL_CLAIMED_ALIASES,
    ...KNOWN_DECLINED_ALIASES,
    ...(Array.isArray(stored.checkoutDeclinedAliases) ? stored.checkoutDeclinedAliases : []),
  ]);

  const userId = String(dataAuth?.user_id || "").trim();
  if (userId && !forceRefresh) {
    const { hit, fresh } = await swrCacheGet(
      STORAGE_CHECKOUT_CARDS_CACHE,
      userId,
      CHECKOUT_CARDS_CACHE_TTL_MS,
    );
    if (hit && fresh && Array.isArray(hit.candidates) && hit.candidates.length > 0) {
      const filtered = hit.candidates.filter(
        (c) => !declinedSet.has(c.alias) && !declinedSet.has(c.last4),
      );
      if (filtered.length > 0) {
        return {
          candidates: filtered,
          activeIndex: Number(stored.checkoutActiveCardIndex) || 0,
        };
      }
    }
  }

  const rawPool = [];

  // 1. User-scoped P0020 Data Box Card Vault FIRST (strictly scoped to signed-in user's RLS)
  if (dataAuth?.access_token) {
    const cardsRes = await restGetJson(
      dataAuth,
      "twofa_accounts?select=id,account,password,bank_login_id,bank_holder,bank_name,bank_stk,status,note,stealth_snapshot&deleted_at=is.null&service=in.(Card,card)&status=eq.active&limit=100",
      { timeoutMs: 4500 },
    );
    if (cardsRes.ok) {
      for (const row of Array.isArray(cardsRes.data) ? cardsRes.data : []) {
        if (String(row.bank_stk || "").trim() === "0825846888") continue;
        if (/declined|openai_trial_claimed/i.test(String(row.note || ""))) continue;
        const ps = row?.stealth_snapshot?.platform_states || {};
        const stripeSt = String(ps?.stripe?.status || "").trim().toLowerCase();
        const gptSt = String(ps?.chatgpt?.status || "").trim().toLowerCase();
        if (stripeSt === "rejected" || stripeSt === "dead" || gptSt === "rejected" || gptSt === "dead") continue;
        rawPool.push(row);
      }
    }
  }

  // 2. Try P0026 ElixCard SSOT allocator (`/api/cards/auto-allocate`)
  if (rawPool.length === 0 && typeof fetchP0026Json === "function") {
    const data6027 = await fetchP0026Json("/api/cards/auto-allocate", {
      method: "POST",
      body: JSON.stringify({
        platform: "stripe",
        companionPlatform: "chatgpt",
        returnPool: true,
        autoIssueIfExhausted: false,
      }),
      timeoutMs: 2000,
    });
    if (data6027) {
      const pool6027 = Array.isArray(data6027?.cards)
        ? data6027.cards
        : data6027?.card
          ? [data6027.card]
          : [];
      for (const c of pool6027) {
        if (!c?.card_number) continue;
        rawPool.push({
          id: c.row_id || c.card_id || "",
          number: c.card_number,
          cvv: c.cvv,
          expiry: c.expiry,
          bankName: c.bank || "Visa",
          name: c.holder || "HOANG ANH TUAN",
        });
      }
    }
  }

  // 3. Try P0003 local endpoint (`/api/billing-vault/resolve-card`)
  if (rawPool.length === 0 && stealthApiBase) {
    try {
      const r6003 = await fetch(`${stealthApiBase}/api/billing-vault/resolve-card`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ excludeCards: [...declinedSet] }),
        signal: AbortSignal.timeout(2000),
      });
      if (r6003.ok) {
        const data6003 = await r6003.json();
        if (Array.isArray(data6003?.candidates)) {
          for (const c of data6003.candidates) {
            if (c?.locked_bank_stk || c?.openai_trial_claimed_at || c?.last_stripe_decline_code) continue;
            if (c?.card?.number) rawPool.push({ ...c, ...c.card });
          }
        } else if (
          data6003?.card?.number &&
          !data6003?.locked_bank_stk &&
          !data6003?.openai_trial_claimed_at &&
          !data6003?.last_stripe_decline_code
        ) {
          rawPool.push({ ...data6003, ...data6003.card });
        }
      }
    } catch {
      /* ignore */
    }
  }

  const seenNumbers = new Set();
  const candidates = [];
  for (const raw of rawPool) {
    const norm = normalizeCandidateCard(raw);
    if (!norm) continue;
    if (seenNumbers.has(norm.card.number)) continue;
    if (declinedSet.has(norm.alias) || declinedSet.has(norm.last4)) continue;
    seenNumbers.add(norm.card.number);
    candidates.push(norm);
  }

  candidates.sort((a, b) => {
    const idxA = PREFERRED_CARD_ORDER.indexOf(a.alias);
    const idxB = PREFERRED_CARD_ORDER.indexOf(b.alias);
    return (idxA !== -1 ? idxA : 999) - (idxB !== -1 ? idxB : 999);
  });

  if (userId && candidates.length > 0) {
    await swrCacheSet(
      STORAGE_CHECKOUT_CARDS_CACHE,
      userId,
      { candidates, syncedAt: Date.now() },
      { maxEntries: 4 },
    );
  }

  return {
    candidates,
    activeIndex: Number(stored.checkoutActiveCardIndex) || 0,
  };
}

export async function resolveCheckoutCardForTab({
  rotate = false,
  selectAlias = "",
  forceRefresh = false,
  dataAuth = null,
  fetchP0026Json = null,
  stealthApiBase = "http://127.0.0.1:6003",
} = {}) {
  const { candidates, activeIndex } = await fetchCandidateCardsPool(dataAuth, {
    fetchP0026Json,
    stealthApiBase,
    forceRefresh,
  });
  if (!candidates.length) {
    return { ok: false, error: "no_active_cards_in_vault", cards: [] };
  }
  let nextIndex = rotate ? (activeIndex + 1) % candidates.length : activeIndex % candidates.length;
  if (selectAlias) {
    const cleanSel = selectAlias.toLowerCase();
    const hitIdx = candidates.findIndex((c) => c.alias === cleanSel || c.last4 === cleanSel);
    if (hitIdx >= 0) nextIndex = hitIdx;
  }
  if (rotate || selectAlias || nextIndex !== activeIndex) {
    await chrome.storage.local.set({ checkoutActiveCardIndex: nextIndex });
  }
  const chosen = candidates[nextIndex];
  const cards = candidates.map((c, idx) => ({
    index: idx,
    alias: c.alias,
    last4: c.last4,
    bankName: c.bankName,
    maskedCard: c.maskedCard,
    expiry: c.card?.expiry || "",
  }));
  return {
    ok: true,
    ...chosen,
    activeIndex: nextIndex,
    cardCount: candidates.length,
    cards,
  };
}

function formatPlanDateDdMmYy(date = new Date()) {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yy = String(date.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

export async function syncChatGptPlusPlanToDatabox(msg = {}, { requireSession } = {}) {
  const authCheck = await requireSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;

  const email = String(msg.email || "").trim().toLowerCase();
  if (!email) return { ok: false, error: "missing_email" };

  try {
    const findRes = await restGetJson(
      dataAuth,
      `twofa_accounts?select=id,account,browser,status,ownership,plan_package,plan_status,note&deleted_at=is.null&service=eq.ChatGPT&account=ilike.${encodeURIComponent(email)}&limit=5`,
      { timeoutMs: 5000 },
    );
    if (!findRes.ok) {
      return { ok: false, error: `databox_find_http_${findRes.status}` };
    }
    const exactRows = (Array.isArray(findRes.data) ? findRes.data : []).filter(
      (r) => String(r?.account || "").trim().toLowerCase() === email,
    );
    if (exactRows.length === 0) {
      return { ok: false, error: `chatgpt_account_not_found (${email})` };
    }
    const targetRow = exactRows[0];
    const rowBrowserNum = Number(String(targetRow.browser || "").replace(/\D/g, "")) || 0;
    const rowOwnership = String(targetRow.ownership || "").trim().toLowerCase();
    const existingPlan = String(targetRow.plan_package || "").trim();
    const isPlanAlreadyActive = String(targetRow.plan_status || "").trim().toLowerCase() === "active";
    const hasExistingPaidPlan =
      existingPlan !== "" && !/^(free|normal|none|—|-)$/i.test(existingPlan) && isPlanAlreadyActive;
    if (
      !msg.allowExistingPlanOverwrite &&
      ((rowBrowserNum >= 8000 && rowBrowserNum < 9000) ||
        ["buyer", "sell", "partner"].includes(rowOwnership) ||
        hasExistingPaidPlan)
    ) {
      return {
        ok: true,
        skippedProtectedPlan: true,
        id: targetRow.id,
        browser: targetRow.browser,
        email,
        planPackage: existingPlan || "Protected",
      };
    }

    const now = new Date();
    const nowIso = now.toISOString();
    const planDate = formatPlanDateDdMmYy(now);
    const hasPlus = Boolean(msg.hasActiveSubscription) || String(msg.planType || "").toLowerCase().includes("plus");
    const expiresIso = msg.expiresAt || new Date(now.getTime() + 30 * 86400_000).toISOString();
    const expMs = Date.parse(expiresIso);
    const isOneYear =
      (Number.isFinite(expMs) && expMs - now.getTime() > 180 * 86400_000) ||
      /1y|1\s*năm|12\s*m/i.test(existingPlan);
    const resolvedPlanPackage =
      existingPlan && !/^(free|normal|none|—|-)$/i.test(existingPlan) && /1y|1\s*năm|12\s*m/i.test(existingPlan)
        ? existingPlan
        : isOneYear
          ? "ChatGPT Plus 1y - CzP"
          : "ChatGPT Plus 1m - CzP";
    const resolvedPlanDays = isOneYear ? "365" : "30";

    const planTag = `${planDate} : 💎 Plan - ${resolvedPlanPackage}`;
    const cardSuffix = msg.cardAlias ? `\n💳 Card ${msg.cardAlias}` : "";
    const cleanedExistingNote = String(targetRow.note || "")
      .split(/\r?\n/)
      .filter((line) => !/Offer Trial 0\$|plus-1-month-free/i.test(line))
      .join("\n")
      .trim();

    const patchBody = hasPlus
      ? {
          status: "active",
          ownership: targetRow.ownership === "buyer" ? "buyer" : "usable",
          plan_package: resolvedPlanPackage,
          plan_tier: "Normal",
          plan_status: "Active",
          plan_days: resolvedPlanDays,
          plan_date: planDate,
          plan_expires_at: expiresIso,
          note: [planTag, cleanedExistingNote, cardSuffix.trim()].filter(Boolean).join("\n"),
          updated_at: nowIso,
        }
      : {
          status: "active",
          updated_at: nowIso,
        };

    const patchRes = await restPatchJson(
      dataAuth,
      `twofa_accounts?id=eq.${encodeURIComponent(targetRow.id)}`,
      patchBody,
      { timeoutMs: 5000 },
    );
    if (!patchRes.ok) {
      return { ok: false, error: `databox_patch_http_${patchRes.status}` };
    }
    return {
      ok: true,
      id: targetRow.id,
      browser: targetRow.browser,
      email,
      planPackage: patchBody.plan_package || targetRow.plan_package || "Free",
      planDays: resolvedPlanDays,
      planDate,
      expiresAt: expiresIso,
    };
  } catch (err) {
    return { ok: false, error: err?.message || String(err) };
  }
}
