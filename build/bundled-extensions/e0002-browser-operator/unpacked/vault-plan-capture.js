/**
 * E0002 Vault Credential Capture Guard & Multi-Platform Deep Plan/Quota Telemetry Builder
 * (`Grok` / `SuperGrok`, `Claude` `Pro/Max/Team`, `ChatGPT` `Plus/Pro/Team`, `Cursor`, `ElevenLabs`).
 *
 * Enforces Workspace Standing Orders & `account-ops-sop.md`:
 *   - Mục 5 (`💎 Plan` cá nhân vs quyền lợi Team): Team members (`member` / `standard-user`) keep
 *     personal `plan_package` untouched while recording Team entitlement in `quota_snapshot` & `stealth_snapshot`.
 *   - Mục 12 (`7xxx` Mail Lock): `row_scope = 'mail'` and Gmail-family services (`Gmail`, `Google One`,
 *     `YouTube`, `Google Cloud`, `Google Flow`) are NEVER assigned to `7000–7999` (`7xxx`) profiles.
 *   - Standing Order §8: Independent platforms (`Grok`, `Cursor`, `ChatGPT`, `Claude`, `ElevenLabs`, `CapCut`)
 *     never overwrite or conflate `Gmail` master credentials.
 */

import { normalizeProfileCode } from "./service-catalog.js";

const MAIL_SCOPE_SERVICE_RE = /^(?:gmail|acc gmail|outlook|hotmail|infi mail|yahoo|protonmail|icloud mail)$/i;
const GMAIL_FAMILY_SERVICE_RE = /^(?:gmail|acc gmail|google one|google flow|google cloud|youtube)$/i;
const META_SCOPE_SERVICE_RE = /^(?:facebook|instagram|threads)$/i;
const TIKTOK_SCOPE_SERVICE_RE = /^tiktok$/i;

export function extractTotpSecretFromRaw(rawInput = "") {
  const s = String(rawInput || "").trim();
  if (!s) return "";
  if (/^otpauth:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      const sec = String(u.searchParams.get("secret") || "")
        .toUpperCase()
        .replace(/[^A-Z2-7]/g, "");
      return sec.length >= 16 ? sec : "";
    } catch {
      return "";
    }
  }
  const cleaned = s.toUpperCase().replace(/[\s-]+/g, "");
  if (/^[A-Z2-7]{16,128}=*$/.test(cleaned)) {
    return cleaned.replace(/=+$/, "");
  }
  return "";
}

export function resolveVaultRowScopeAndBrowser({ service = "", browserCode = "" } = {}) {
  const svc = String(service || "").trim() || "Service";
  const normBrowser = normalizeProfileCode(browserCode);
  const brNum = Number(normBrowser) || 0;

  let rowScope = "service";
  if (MAIL_SCOPE_SERVICE_RE.test(svc)) rowScope = "mail";
  else if (META_SCOPE_SERVICE_RE.test(svc)) rowScope = "meta";
  else if (TIKTOK_SCOPE_SERVICE_RE.test(svc)) rowScope = "tiktok";

  const isMailOrGmailFamily = rowScope === "mail" || GMAIL_FAMILY_SERVICE_RE.test(svc);
  const is7xxx = brNum >= 7000 && brNum <= 7999;
  if (isMailOrGmailFamily && is7xxx) {
    return {
      rowScope,
      safeBrowser: "",
      blocked7xxxMail: true,
    };
  }
  return {
    rowScope,
    safeBrowser: normBrowser,
    blocked7xxxMail: false,
  };
}

function toValidIsoOrNull(raw) {
  if (raw == null || raw === "") return null;
  if (typeof raw === "number") {
    const ms = raw < 1e12 ? raw * 1000 : raw;
    return Number.isFinite(ms) && ms > 0 ? new Date(ms).toISOString() : null;
  }
  const str = String(raw).trim();
  if (!str) return null;
  if (/^\d{10}$/.test(str)) return new Date(Number(str) * 1000).toISOString();
  if (/^\d{13}$/.test(str)) return new Date(Number(str)).toISOString();
  const parsed = Date.parse(str);
  return Number.isFinite(parsed) && parsed > 0 ? new Date(parsed).toISOString() : null;
}

export function formatPlanDateDdMmYy(date = new Date()) {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yy = String(date.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

/**
 * Generate Workspace Standard Vault Password (`open<XX>@2` or `open<XX>@22222` for ChatGPT/OpenAI)
 * per `account-ops-sop.md` Mục 1, Mục 2, and Mục 8.
 */
export function generateStandardVaultPassword(service = "") {
  const bytes = new Uint8Array(2);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    bytes[0] = Math.floor(Math.random() * 256);
    bytes[1] = Math.floor(Math.random() * 256);
  }
  const c1 = String.fromCharCode(65 + (bytes[0] % 26));
  const c2 = String.fromCharCode(65 + (bytes[1] % 26));
  const svc = String(service || "").trim();
  const suffix = /^(?:chatgpt|openai)$/i.test(svc)
    ? "@22222"
    : /^(?:u-?next)$/i.test(svc)
      ? "A2"
      : "@2";
  return `open${c1}${c2}${suffix}`;
}

export function resolveWebmailRecoveryUrl(mailboxEmail = "") {
  const clean = String(mailboxEmail || "").trim().toLowerCase();
  if (/@elixcard\.com$/i.test(clean)) return "https://mail.elixcard.com/";
  if (/@(?:infi28\.com|infi28global\.com|infix1\.io\.vn|infi\.io\.vn|infimail\.com)$/i.test(clean)) {
    return "https://mail.infi28.com/";
  }
  if (/@(?:gmail\.com|googlemail\.com)$/i.test(clean)) return "https://mail.google.com/";
  if (/@(?:outlook\.|hotmail\.|live\.|msn\.|emailct\.net|fviainboxes\.com)/i.test(clean)) {
    return "https://outlook.live.com/mail/0/";
  }
  return "https://mail.infi28.com/";
}

const MAGIC_LINK_REJECT_RE =
  /unsubscribe|opt[-_]?out|preferences|notification[-_]?settings|privacy|terms|legal|cookie[-_]?policy|help\.|support\.|status\.|docs\.|blog\.|twitter\.com|x\.com\/(?:xai|elonmusk|intent)|facebook\.com\/sharer|linkedin\.com|instagram\.com\/p\/|mailto:|\.(?:png|jpe?g|gif|svg|webp|css|js|woff2?|ico|pdf)(?:[?#]|$)/i;

const MAGIC_LINK_PATH_SIGNAL_RE =
  /(?:magic[-_]?link|verify|verification|confirm|callback|authenticate|passwordless|sign[-_]?in|signin|log[-_]?in|login|activate|accept[-_]?invite|email[-_]?login|sso|auth\/)/i;

const MAGIC_LINK_QUERY_SIGNAL_RE =
  /[?&](?:token|magic_token|login_token|auth_token|verification_token|code|ticket|magic|st|ott|oobCode|hash|key|email_token)=[^&\s]{8,}/i;

const TRUSTED_CLICK_OR_AUTH_DOMAIN_RE =
  /(?:sheerid\.com|claude\.ai|anthropic\.com|cursor\.sh|cursor\.com|perplexity\.ai|medium\.com|suno\.com|suno\.ai|openai\.com|chatgpt\.com|x\.ai|grok\.com|heygen\.com|runwayml\.com|klingai\.com|canva\.com|capcut\.com|airwallex\.com|unext\.jp|meitu\.com|nordaccount\.com|nordvpn\.com|surfshark\.com|expressvpn\.com|figma\.com|deepseek\.com|spotify\.com|zoom\.us|grammarly\.com|sendgrid\.net|awstrack\.me|customeriomail\.com|mailgun\.org|postmarkapp\.com|clerk\.accounts\.dev|stytch\.com|workos\.com|supabase\.co|auth0\.com)$/i;

function unescapeHtmlAmp(rawUrl = "") {
  return String(rawUrl || "")
    .trim()
    .replace(/&amp;/gi, "&")
    .replace(/&#x3D;/gi, "=")
    .replace(/&#61;/gi, "=")
    .replace(/[).,;'"\]>]+$/, "");
}

export function extractMagicLinkFromMailContent({
  html = "",
  text = "",
  serviceUrl = "",
  serviceName = "",
} = {}) {
  if (/sheerid/i.test(String(serviceName || "")) || /sheerid\.com/i.test(String(serviceUrl || ""))) {
    const sheerCombined = unescapeHtmlAmp(`${html || ""}\n${text || ""}`);
    const sheerMatch = sheerCombined.match(
      /https:\/\/(?:services|my)\.sheerid\.com\/verify\/[^\s"'<>]*?(?:emailToken|verificationId)=[^\s"'<>]+/i,
    );
    if (sheerMatch?.[0]) return unescapeHtmlAmp(sheerMatch[0]);
  }
  let targetRootDomain = "";
  if (serviceUrl) {
    try {
      const h = new URL(serviceUrl).hostname.toLowerCase().replace(/^www\./, "");
      const parts = h.split(".");
      targetRootDomain = parts.length >= 2 ? parts.slice(-2).join(".") : h;
    } catch {
      targetRootDomain = "";
    }
  }
  const svcStem = String(serviceName || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  const candidates = [];
  const seen = new Set();

  const pushCandidate = (rawUrl, anchorText = "") => {
    const cleaned = unescapeHtmlAmp(rawUrl);
    if (!/^https:\/\//i.test(cleaned) || cleaned.length < 18 || cleaned.length > 2048) return;
    if (MAGIC_LINK_REJECT_RE.test(cleaned)) return;
    if (/\bunsubscribe\b|\bprivacy\s*policy\b|\bterms\s*of\s*service\b|\bhelp\s*center\b/i.test(anchorText)) return;
    if (seen.has(cleaned)) return;
    seen.add(cleaned);

    let parsed = null;
    try {
      parsed = new URL(cleaned);
    } catch {
      return;
    }
    const host = parsed.hostname.toLowerCase();
    const pathAndQuery = `${parsed.pathname}${parsed.search}`;
    if ((parsed.pathname === "/" || parsed.pathname === "") && !parsed.search) return;

    let score = 0;
    if (MAGIC_LINK_QUERY_SIGNAL_RE.test(pathAndQuery)) score += 60;
    if (MAGIC_LINK_PATH_SIGNAL_RE.test(pathAndQuery)) score += 45;
    if (targetRootDomain && (host === targetRootDomain || host.endsWith(`.${targetRootDomain}`))) score += 30;
    else if (svcStem && svcStem.length >= 3 && host.includes(svcStem)) score += 25;
    if (TRUSTED_CLICK_OR_AUTH_DOMAIN_RE.test(host)) score += 20;
    if (
      /\b(?:sign\s*in|log\s*in|verify|confirm|magic\s*link|continue\s*to|activate|complete\s*sign|open\s*app)\b/i.test(
        anchorText,
      )
    ) {
      score += 35;
    }
    if (pathAndQuery.length > 48) score += 10;

    if (score >= 45) {
      candidates.push({ url: cleaned, score });
    }
  };

  if (html) {
    const anchorRe = /<a\b[^>]*?\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let m;
    while ((m = anchorRe.exec(html)) !== null) {
      const innerTxt = String(m[2] || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
      pushCandidate(m[1], innerTxt);
    }
  }

  const combinedText = `${text || ""}\n${html ? String(html).replace(/<[^>]+>/g, " ") : ""}`;
  const rawUrlRe = /https:\/\/[^\s<>"'`]+/gi;
  let tm;
  while ((tm = rawUrlRe.exec(combinedText)) !== null) {
    pushCandidate(tm[0], "");
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.url || "";
}

export function buildServiceQuotaPayload(service, msg = {}, nowIso = new Date().toISOString()) {
  const svc = String(service || "").trim();

  /* ── 1. Grok (`grok.com/rest/subscriptions` + `grok.com/rest/rate-limits`) ── */
  if (/^(?:grok|supergrok|xai)$/i.test(svc)) {
    const rawSubs = Array.isArray(msg.subscriptions?.subscriptions)
      ? msg.subscriptions.subscriptions
      : Array.isArray(msg.subscriptions)
        ? msg.subscriptions
        : [];
    const active =
      rawSubs.find((s) => /ACTIVE|TRIAL/i.test(String(s?.status || s?.subscriptionStatus || ""))) ||
      rawSubs[0] ||
      null;
    const rawTier = String(
      active?.tier ||
        active?.productName ||
        active?.planId ||
        active?.subscriptionType ||
        msg.domPlanHint ||
        "Free",
    ).trim();
    const statusStr = String(active?.status || active?.subscriptionStatus || "");
    const hasActiveFlag = active ? !/CANCELED_EXPIRED|EXPIRED|INACTIVE/i.test(statusStr) : false;
    const isFree = (!active && !/supergrok/i.test(rawTier)) || /^(?:free|basic|none)$/i.test(rawTier) || (!hasActiveFlag && !msg.domPlanHint);
    const planLabel = isFree
      ? "Free"
      : /heavy/i.test(rawTier)
        ? "SuperGrok Heavy"
        : /super|pro|premium/i.test(rawTier)
          ? "SuperGrok"
          : rawTier;
    const planExpiresAt = toValidIsoOrNull(
      active?.billingPeriodEnd || active?.currentPeriodEnd || active?.expiresAt || active?.renewsAt,
    );

    const rl = msg.rateLimits && typeof msg.rateLimits === "object" ? msg.rateLimits : null;
    const remainingQueries = Number(rl?.remainingQueries ?? rl?.remainingTokens);
    const totalQueries = Number(rl?.totalQueries ?? rl?.maxQueries ?? rl?.totalTokens);
    const hasRateMetrics = Number.isFinite(remainingQueries) && Number.isFinite(totalQueries) && totalQueries > 0;
    const quotaStatus = hasRateMetrics && remainingQueries <= 0 ? "exhausted" : "ok";
    const metrics = hasRateMetrics
      ? [
          {
            label: "Queries",
            used: Math.max(0, totalQueries - remainingQueries),
            limit: totalQueries,
            remaining: Math.max(0, remainingQueries),
          },
        ]
      : [];

    const hasTelemetry = Boolean(msg.subscriptions || rl || msg.domPlanHint);
    return {
      hasQuotaTelemetry: hasTelemetry,
      canWritePersonalPlan: hasTelemetry,
      isPaidPersonalPlan: !isFree,
      planLabel,
      tierLabel: isFree ? "Normal" : "Pro",
      planStatus: isFree ? "Free" : "Active",
      planExpiresAt,
      quotaStatus,
      wsExtra: {
        plan: planLabel,
        subscriptionStatus: isFree ? "free" : "active",
        ...(hasRateMetrics ? { remainingQueries, totalQueries } : {}),
        source: "e0002_grok_rest",
      },
      quotaSnapshot: {
        platform: "grok",
        planLabel,
        tierLabel: isFree ? "Normal" : "Pro",
        planStatus: isFree ? "Free" : "Active",
        planExpiresAt,
        metrics,
        raw: {
          subscriptions: msg.subscriptions || null,
          rateLimits: rl,
          domPlanHint: msg.domPlanHint || null,
          syncedVia: "e0002_operator",
        },
        probedAt: nowIso,
      },
    };
  }

  /* ── 2. Claude (`claude.ai/api/organizations` + `/api/bootstrap`) ── */
  if (/^(?:claude|anthropic)$/i.test(svc)) {
    const orgs = Array.isArray(msg.organizations) ? msg.organizations : [];
    const rankOrg = (o) => {
      const caps = Array.isArray(o?.capabilities) ? o.capabilities.join(" ").toLowerCase() : "";
      const rlt = String(o?.rate_limit_tier || "").toLowerCase();
      const bt = String(o?.billing_type || "").toLowerCase();
      const rt = String(o?.raven_type || "").toLowerCase();
      const hay = `${caps} ${rlt} ${bt} ${rt}`;
      if (/claude_max|\bmax\b/.test(hay)) return 40;
      if (/enterprise/.test(hay)) return 35;
      if (/claude_team|\bteam\b|\braven\b/.test(hay)) return 30;
      if (/claude_pro|\bpro\b|stripe/.test(hay)) return 20;
      return 5;
    };
    const sortedOrgs = [...orgs].sort((a, b) => rankOrg(b) - rankOrg(a));
    const bestOrg = sortedOrgs[0] || null;

    const caps = Array.isArray(bestOrg?.capabilities) ? bestOrg.capabilities.join(" ").toLowerCase() : "";
    const rlt = String(bestOrg?.rate_limit_tier || "").toLowerCase();
    const bt = String(bestOrg?.billing_type || "").toLowerCase();
    const rt = String(bestOrg?.raven_type || "").toLowerCase();
    const flags = Array.isArray(bestOrg?.active_flags) ? bestOrg.active_flags.join(" ").toLowerCase() : "";
    const hay = `${caps} ${rlt} ${bt} ${rt} ${String(msg.domPlanHint || "").toLowerCase()}`;

    const isSuspended = /disabled|banned|suspended/.test(flags);
    let planLabel = "Free";
    let isTeamPlan = false;
    if (/20x/.test(rlt) && /max/.test(hay)) {
      planLabel = "Claude Max 20x";
    } else if (/5x/.test(rlt) && /max/.test(hay)) {
      planLabel = "Claude Max 5x";
    } else if (/claude_max|\bmax\b/.test(hay)) {
      planLabel = "Claude Max";
    } else if (/enterprise/.test(hay)) {
      planLabel = "Claude Enterprise";
      isTeamPlan = true;
    } else if (/claude_team|\bteam\b|\braven\b/.test(hay)) {
      planLabel = "Claude Team";
      isTeamPlan = true;
    } else if (/claude_pro|\bpro\b|stripe_subscription/.test(hay)) {
      planLabel = "Claude Pro";
    }

    const isFree = planLabel === "Free";
    const orgRole = String(
      bestOrg?.membership_role || bestOrg?.role || bestOrg?.current_user_role || msg.orgRole || "",
    )
      .trim()
      .toLowerCase();
    const isTeamOwner = !isTeamPlan || /^(?:owner|primary_owner|primary-owner|admin|billing_admin)$/.test(orgRole);
    // Mục 5 (`account-ops-sop.md`): Do NOT write inherited Team member plan into personal `plan_package`
    const canWritePersonalPlan = Boolean(orgs.length || msg.domPlanHint) && (!isTeamPlan || isTeamOwner);

    const planExpiresAt = toValidIsoOrNull(
      msg.subscription?.current_period_end ||
        msg.subscription?.ends_at ||
        bestOrg?.current_period_end ||
        bestOrg?.subscription_ends_at ||
        bestOrg?.billing_period_end,
    );
    const quotaStatus = isSuspended ? "error" : "ok";

    return {
      hasQuotaTelemetry: Boolean(orgs.length || msg.domPlanHint),
      canWritePersonalPlan,
      isPaidPersonalPlan: !isFree && canWritePersonalPlan,
      isTeamMemberOnly: !isFree && isTeamPlan && !isTeamOwner,
      planLabel: !isFree && isTeamPlan && !isTeamOwner ? `${planLabel} (Member)` : planLabel,
      tierLabel: isFree ? "Normal" : "Pro",
      planStatus: isSuspended ? "Disabled" : isFree ? "Free" : "Active",
      planExpiresAt,
      quotaStatus,
      accountDeactivated: isSuspended,
      wsExtra: {
        plan: planLabel,
        orgUuid: bestOrg?.uuid || null,
        orgName: bestOrg?.name || null,
        orgRole: orgRole || null,
        rateLimitTier: bestOrg?.rate_limit_tier || null,
        subscriptionStatus: isSuspended ? "disabled" : isFree ? "free" : "active",
        source: "e0002_claude_orgs",
      },
      quotaSnapshot: {
        platform: "claude",
        planLabel,
        tierLabel: isFree ? "Normal" : "Pro",
        planStatus: isSuspended ? "Disabled" : isFree ? "Free" : "Active",
        planExpiresAt,
        metrics: [],
        raw: {
          orgUuid: bestOrg?.uuid || null,
          capabilities: bestOrg?.capabilities || [],
          rateLimitTier: bestOrg?.rate_limit_tier || null,
          billingType: bestOrg?.billing_type || null,
          orgRole: orgRole || null,
          activeFlags: bestOrg?.active_flags || [],
          syncedVia: "e0002_operator",
        },
        probedAt: nowIso,
      },
    };
  }

  /* ── 3. ChatGPT (`chatgpt.com/backend-api/accounts/check/v4-2023-04-27`) ── */
  if (/^(?:chatgpt|openai)$/i.test(svc)) {
    const check = msg.accountsCheck && typeof msg.accountsCheck === "object" ? msg.accountsCheck : null;
    const accountsMap = check?.accounts && typeof check.accounts === "object" ? check.accounts : {};
    const ordering = Array.isArray(check?.account_ordering) ? check.account_ordering : Object.keys(accountsMap);
    const entries = ordering
      .map((id) => accountsMap[id])
      .filter((item) => item && typeof item === "object");
    if (!entries.length && accountsMap.default) {
      entries.push(accountsMap.default);
    }

    let chosen = null;
    let bestRank = -1;
    const rankEntry = (item) => {
      const ent = item?.entitlement || {};
      const acct = item?.account || {};
      if (acct?.is_deactivated) return 1;
      const pt = String(ent?.subscription_plan || acct?.plan_type || "free").toLowerCase();
      const active = ent?.has_active_subscription !== false;
      if (!active && !/pro|plus|team|enterprise/.test(pt)) return 5;
      if (/\bpro\b|chatgptpro/.test(pt)) return 50;
      if (/plus/.test(pt)) return 40;
      if (/enterprise/.test(pt)) return 35;
      if (/team/.test(pt)) return 30;
      return 10;
    };

    for (const item of entries) {
      const r = rankEntry(item);
      if (r > bestRank) {
        bestRank = r;
        chosen = item;
      }
    }

    const acct = chosen?.account || {};
    const ent = chosen?.entitlement || {};
    const rawPlan = String(ent?.subscription_plan || acct?.plan_type || msg.planType || msg.domPlanHint || "free")
      .trim()
      .toLowerCase();
    const isDeactivated = Boolean(acct?.is_deactivated && bestRank <= 1);
    const hasSub =
      ent?.has_active_subscription !== undefined
        ? Boolean(ent.has_active_subscription)
        : Boolean(msg.hasActiveSubscription || /pro|plus|team|enterprise/.test(rawPlan));

    let planLabel = "Free";
    let isTeamPlan = false;
    if (hasSub || /pro|plus|team|enterprise/.test(rawPlan)) {
      if (/\bpro\b|chatgptpro/.test(rawPlan)) planLabel = "ChatGPT Pro";
      else if (/plus/.test(rawPlan)) planLabel = "ChatGPT Plus";
      else if (/enterprise/.test(rawPlan)) {
        planLabel = "ChatGPT Enterprise";
        isTeamPlan = true;
      } else if (/team/.test(rawPlan)) {
        planLabel = "ChatGPT Team";
        isTeamPlan = true;
      }
    }

    const userRole = String(acct?.account_user_role || chosen?.account_user_role || msg.accountRole || "")
      .trim()
      .toLowerCase();
    const isTeamOwner = !isTeamPlan || /^(?:account-owner|owner|primary-owner|admin)$/.test(userRole);
    const isFree = planLabel === "Free";
    // Mục 5 (`account-ops-sop.md`): Team member keeps personal `plan_package` clean
    const hasTelemetry = Boolean(check || msg.planType || msg.domPlanHint);
    const canWritePersonalPlan = hasTelemetry && (!isTeamPlan || isTeamOwner);

    const planExpiresAt = toValidIsoOrNull(
      ent?.expires_at || ent?.renews_at || msg.expiresAt || acct?.current_period_end,
    );

    return {
      hasQuotaTelemetry: hasTelemetry,
      canWritePersonalPlan,
      isPaidPersonalPlan: !isFree && canWritePersonalPlan,
      isTeamMemberOnly: !isFree && isTeamPlan && !isTeamOwner,
      planLabel: !isFree && isTeamPlan && !isTeamOwner ? `${planLabel} (Member)` : planLabel,
      tierLabel: isFree ? "Normal" : "Pro",
      planStatus: isDeactivated ? "Deactivated" : isFree ? "Free" : "Active",
      planExpiresAt,
      quotaStatus: isDeactivated ? "error" : "ok",
      accountDeactivated: isDeactivated,
      wsExtra: {
        plan: planLabel,
        rawPlanType: rawPlan,
        accountRole: userRole || null,
        accountStructure: acct?.structure || null,
        subscriptionStatus: isDeactivated ? "deactivated" : isFree ? "free" : "active",
        source: "e0002_chatgpt_accounts_check",
      },
      quotaSnapshot: {
        platform: "chatgpt",
        planLabel,
        tierLabel: isFree ? "Normal" : "Pro",
        planStatus: isDeactivated ? "Deactivated" : isFree ? "Free" : "Active",
        planExpiresAt,
        metrics: [],
        raw: {
          planType: rawPlan,
          hasActiveSubscription: hasSub,
          expiresAt: planExpiresAt,
          accountRole: userRole || null,
          isDeactivated,
          syncedVia: "e0002_operator",
        },
        probedAt: nowIso,
      },
    };
  }

  /* ── 4. ElevenLabs (`api.elevenlabs.io/v1/user/subscription`) ── */
  if (/^elevenlabs$/i.test(svc)) {
    const sub = msg.subscription && typeof msg.subscription === "object" ? msg.subscription : {};
    const tierRaw = String(sub.tier || "free").trim().toLowerCase();
    const isFree = !tierRaw || tierRaw === "free" || tierRaw === "payg";
    const planLabel = isFree
      ? "ElevenLabs Free"
      : `ElevenLabs ${tierRaw.charAt(0).toUpperCase()}${tierRaw.slice(1).replace(/_/g, " ")}`;
    const limit = Number(sub.character_limit ?? 0);
    const used = Number(sub.character_count ?? 0);
    const remain = Math.max(0, limit - used);
    const planExpiresAt = toValidIsoOrNull(sub.next_character_count_reset_unix);
    const hasMetrics = Number.isFinite(limit) && limit > 0;
    const quotaStatus = hasMetrics && remain <= 0 ? "exhausted" : "ok";
    const hasTelemetry = Boolean(msg.subscription);
    return {
      hasQuotaTelemetry: hasTelemetry,
      canWritePersonalPlan: hasTelemetry,
      isPaidPersonalPlan: !isFree,
      planLabel,
      tierLabel: isFree ? "Normal" : "Pro",
      planStatus: isFree ? "Free" : "Active",
      planExpiresAt,
      quotaStatus,
      wsExtra: {
        plan: planLabel,
        subscriptionStatus: isFree ? "free" : "active",
        charactersRemaining: remain,
        source: "e0002_elevenlabs_v1_sub",
      },
      quotaSnapshot: {
        platform: "elevenlabs",
        planLabel,
        tierLabel: isFree ? "Normal" : "Pro",
        planStatus: isFree ? "Free" : "Active",
        planExpiresAt,
        metrics: hasMetrics ? [{ label: "Characters", used, limit, remaining: remain }] : [],
        raw: { subscription: sub, user: msg.user || null, syncedVia: "e0002_operator" },
        probedAt: nowIso,
      },
    };
  }

  /* ── 5. Cursor (`cursor.com/api/usage-summary`) ── */
  if (/^cursor$/i.test(svc)) {
    const usage = msg.usage && typeof msg.usage === "object" ? msg.usage : {};
    const memType = String(usage.membershipType || "free").trim();
    const isFree = /^(free|hobby)$/i.test(memType);
    const planExpiresAt = toValidIsoOrNull(usage.billingCycleEnd);
    const planLabel = isFree ? "Free" : `Cursor ${memType.charAt(0).toUpperCase()}${memType.slice(1)}`;
    const planUsage = usage?.individualUsage?.plan || null;
    const rem = Number(planUsage?.remaining);
    const lim = Number(planUsage?.limit);
    const hasMetrics = Number.isFinite(rem) && Number.isFinite(lim) && lim > 0;
    const quotaStatus = hasMetrics && rem <= 0 ? "exhausted" : "ok";
    const hasTelemetry = Boolean(usage.membershipType);
    return {
      hasQuotaTelemetry: hasTelemetry,
      canWritePersonalPlan: hasTelemetry,
      isPaidPersonalPlan: !isFree,
      planLabel,
      tierLabel: isFree ? "Normal" : "Pro",
      planStatus: isFree ? "Free" : "Active",
      planExpiresAt,
      quotaStatus,
      wsExtra: {
        plan: isFree ? "Free" : memType,
        membershipType: memType,
        subscriptionStatus: isFree ? "free" : "active",
        source: "e0002_cursor_usage_summary",
      },
      quotaSnapshot: {
        platform: "cursor",
        planLabel,
        tierLabel: isFree ? "Normal" : "Pro",
        planStatus: isFree ? "Free" : "Active",
        planExpiresAt,
        metrics: hasMetrics
          ? [{ label: "Plan Credits", used: Math.max(0, lim - rem), limit: lim, remaining: Math.max(0, rem) }]
          : [],
        raw: { ...usage, email: msg.email || "", syncedVia: "e0002_operator" },
        probedAt: nowIso,
      },
    };
  }

  /* ── 6. Video, Design, VPN & Productivity Suite ── */
  if (/^(?:capcut|canva|heygen|runway|kling|suno|perplexity|u-next|unext|figma|deepseek|grammarly|meitu|nordvpn|surfshark|expressvpn|spotify|zoom)$/i.test(svc)) {
    const media = (msg.mediaQuota && typeof msg.mediaQuota === "object" ? msg.mediaQuota : msg) || {};
    const keyLow = svc.toLowerCase() === "unext" ? "u-next" : svc.toLowerCase();
    const rawTier = String(media.planType || media.plan || media.tier || media.domPlanHint || "Free").trim();
    const roleLow = String(media.workspaceRole || media.teamRole || media.role || "").trim().toLowerCase();
    const isTeamFlag = Boolean(
      media.isTeam ||
        /\b(?:team|teams|business|organization|org|enterprise|education|edu|nonprofit|workspace|family)\b/i.test(rawTier),
    );
    const isTeamOwner = !isTeamFlag || /^(?:owner|primary_owner|primary-owner|admin|creator|teacher)$/.test(roleLow);

    const creditsRem = Number(media.creditsRemaining ?? media.remainingCredits ?? media.remainPoints ?? media.creditsLeft);
    const creditsLim = Number(media.creditsLimit ?? media.totalCredits ?? media.totalPoints ?? media.monthlyLimit);
    const hasCreditsRem = Number.isFinite(creditsRem) && creditsRem >= 0;
    const hasCreditsLim = Number.isFinite(creditsLim) && creditsLim > 0;
    const planExpiresAt = toValidIsoOrNull(media.expiresAt || media.renewsAt || media.renewsOn || media.periodEnd);

    if (keyLow === "deepseek" && !/\b(?:pro|plus|enterprise|funded|topped|paid|api)\b/i.test(rawTier) && !(hasCreditsRem && creditsRem > 0)) {
      if (/logged\s*in|active|chat/i.test(rawTier)) {
        return {
          hasQuotaTelemetry: Boolean(hasCreditsRem),
          canWritePersonalPlan: false,
          isPaidPersonalPlan: false,
          planLabel: "DeepSeek Active",
          tierLabel: "Normal",
          planStatus: "Active",
          planExpiresAt,
          quotaStatus: "ok",
          wsExtra: {
            plan: "Free",
            rawTier,
            subscriptionStatus: "free",
            source: "e0002_deepseek_session_sync",
          },
          quotaSnapshot: null,
        };
      }
    }

    let planLabel = "Free";
    if (keyLow === "capcut") {
      if (Boolean(media.isPro) || /\b(?:pro|vip|commerce|team)\b/i.test(rawTier)) {
        planLabel = isTeamFlag ? "CapCut Team Pro" : "CapCut Pro";
      }
    } else if (keyLow === "canva") {
      if (/education|\bedu\b/i.test(rawTier)) planLabel = "Canva Education";
      else if (/nonprofit/i.test(rawTier)) planLabel = "Canva Nonprofit";
      else if (/teams|\bteam\b|enterprise/i.test(rawTier)) planLabel = "Canva Teams";
      else if (/\bpro\b|paid/i.test(rawTier)) planLabel = "Canva Pro";
    } else if (keyLow === "heygen") {
      if (/enterprise/i.test(rawTier)) planLabel = "HeyGen Enterprise";
      else if (/business/i.test(rawTier)) planLabel = "HeyGen Business";
      else if (/\bteam\b/i.test(rawTier)) planLabel = "HeyGen Team";
      else if (/creator/i.test(rawTier)) planLabel = "HeyGen Creator";
      else if (/\bpro\b|essential|scale/i.test(rawTier)) planLabel = "HeyGen Pro";
    } else if (keyLow === "runway") {
      if (/unlimited/i.test(rawTier)) planLabel = "Runway Unlimited";
      else if (/\bpro\b|director/i.test(rawTier)) planLabel = "Runway Pro";
      else if (/standard|plus/i.test(rawTier)) planLabel = "Runway Standard";
    } else if (keyLow === "kling") {
      if (/premier|platinum|diamond/i.test(rawTier)) planLabel = "Kling Premier";
      else if (/\bpro\b|gold/i.test(rawTier)) planLabel = "Kling Pro";
      else if (/standard|silver|member/i.test(rawTier)) planLabel = "Kling Standard";
    } else if (keyLow === "suno") {
      if (/premier/i.test(rawTier)) planLabel = "Suno Premier";
      else if (/\bpro\b|monthly|annual/i.test(rawTier)) planLabel = "Suno Pro";
    } else if (keyLow === "perplexity") {
      if (/enterprise/i.test(rawTier)) planLabel = "Perplexity Enterprise Pro";
      else if (/\bpro\b|max/i.test(rawTier)) planLabel = "Perplexity Pro";
    } else if (keyLow === "u-next") {
      if (/trial|無料トライアル|31日間/i.test(rawTier)) planLabel = "U-NEXT Trial 31d";
      else if (/monthly|月額プラン|見放題|active|paid|\bpro\b/i.test(rawTier) || (hasCreditsRem && creditsRem >= 500)) {
        planLabel = "U-NEXT Monthly";
      }
    } else if (keyLow === "figma") {
      if (/education|\bedu\b|student/i.test(rawTier)) planLabel = "Figma Education";
      else if (/enterprise/i.test(rawTier)) planLabel = "Figma Enterprise";
      else if (/organization|\borg\b/i.test(rawTier)) planLabel = "Figma Organization";
      else if (/professional|\bpro\b|paid/i.test(rawTier)) planLabel = "Figma Professional";
    } else if (keyLow === "deepseek") {
      if (/\b(?:pro|plus|enterprise)\b/i.test(rawTier)) planLabel = "DeepSeek Pro";
      else if (/funded|topped|paid|api/i.test(rawTier) || (hasCreditsRem && creditsRem > 0)) {
        planLabel = "DeepSeek API Funded";
      }
    } else if (keyLow === "grammarly") {
      if (/enterprise/i.test(rawTier)) planLabel = "Grammarly Enterprise";
      else if (/business|\bteam\b/i.test(rawTier)) planLabel = "Grammarly Business";
      else if (/education|\bedu\b/i.test(rawTier)) planLabel = "Grammarly Education";
      else if (/\bpro\b|premium|paid/i.test(rawTier) || Boolean(media.isPro)) planLabel = "Grammarly Pro";
    } else if (keyLow === "meitu") {
      if (media.xiuxiuVip === 3 || /\bexpired\b|已过期/i.test(rawTier)) planLabel = "Free";
      else if (/vip\+|svip|super\s*vip/i.test(rawTier)) planLabel = "Meitu VIP+";
      else if (media.xiuxiuVip === 1 || /\bvip\b|\bpro\b|active|paid/i.test(rawTier)) planLabel = "Meitu VIP";
    } else if (keyLow === "nordvpn") {
      if (/ultra/i.test(rawTier)) planLabel = "NordVPN Ultra";
      else if (/complete/i.test(rawTier)) planLabel = "NordVPN Complete";
      else if (/plus|prime/i.test(rawTier)) planLabel = "NordVPN Plus";
      else if (/standard|basic|active|paid|vpn/i.test(rawTier) || Boolean(media.isPro)) planLabel = "NordVPN Active";
    } else if (keyLow === "surfshark") {
      if (/one\+|one\s*plus/i.test(rawTier)) planLabel = "Surfshark One+";
      else if (/\bone\b/i.test(rawTier)) planLabel = "Surfshark One";
      else if (/starter|active|paid|vpn/i.test(rawTier) || Boolean(media.isPro)) planLabel = "Surfshark Active";
    } else if (keyLow === "expressvpn") {
      if (/\bpro\b/i.test(rawTier)) planLabel = "ExpressVPN Pro";
      else if (/advanced/i.test(rawTier)) planLabel = "ExpressVPN Advanced";
      else if (/active|paid|basic|vpn|subscription/i.test(rawTier) || Boolean(media.isPro)) {
        planLabel = "ExpressVPN Active";
      }
    } else if (keyLow === "spotify") {
      if (/family/i.test(rawTier)) planLabel = "Spotify Family";
      else if (/duo/i.test(rawTier)) planLabel = "Spotify Duo";
      else if (/student/i.test(rawTier)) planLabel = "Spotify Student";
      else if (/premium|individual|paid|\bpro\b/i.test(rawTier) || Boolean(media.isPro)) {
        planLabel = "Spotify Premium";
      }
    } else if (keyLow === "zoom") {
      if (/enterprise/i.test(rawTier)) planLabel = "Zoom Enterprise";
      else if (/business/i.test(rawTier)) planLabel = "Zoom Business";
      else if (/education|\bedu\b/i.test(rawTier)) planLabel = "Zoom Education";
      else if (/\bpro\b|workplace\s*pro|licensed|paid/i.test(rawTier) || Boolean(media.isPro)) {
        planLabel = "Zoom Pro";
      }
    }

    const isFree = planLabel === "Free";
    const hasTelemetry = Boolean(
      media.planType ||
        media.plan ||
        media.tier ||
        media.domPlanHint ||
        hasCreditsRem ||
        media.isPro !== undefined ||
        media.xiuxiuVip !== undefined,
    );
    // Mục 5 (`account-ops-sop.md`): Team/Edu/Org/Business members keep personal `plan_package` untouched
    const canWritePersonalPlan = hasTelemetry && (!isTeamFlag || isTeamOwner);
    const displayPlanLabel = !isFree && isTeamFlag && !isTeamOwner ? `${planLabel} (Member)` : planLabel;
    const quotaStatus = !isFree && hasCreditsRem && hasCreditsLim && creditsRem <= 0 ? "exhausted" : "ok";
    const metricLabel = keyLow === "u-next" ? "Points" : keyLow === "deepseek" ? "Balance" : "Credits";

    const metrics = hasCreditsRem
      ? [
          {
            label: metricLabel,
            used: hasCreditsLim ? Math.max(0, creditsLim - creditsRem) : 0,
            limit: hasCreditsLim ? creditsLim : creditsRem,
            remaining: creditsRem,
          },
        ]
      : [];

    return {
      hasQuotaTelemetry: hasTelemetry,
      canWritePersonalPlan,
      isPaidPersonalPlan: !isFree && canWritePersonalPlan,
      isTeamMemberOnly: !isFree && isTeamFlag && !isTeamOwner,
      planLabel: displayPlanLabel,
      tierLabel: isFree ? "Normal" : "Pro",
      planStatus: isFree ? "Free" : "Active",
      planExpiresAt,
      quotaStatus,
      wsExtra: {
        plan: planLabel,
        rawTier,
        workspaceRole: roleLow || null,
        ...(hasCreditsRem ? { creditsRemaining: creditsRem } : {}),
        ...(hasCreditsLim ? { creditsLimit: creditsLim } : {}),
        subscriptionStatus: isFree ? "free" : "active",
        source: `e0002_${keyLow}_media_sync`,
      },
      quotaSnapshot: {
        platform: keyLow,
        planLabel: displayPlanLabel,
        tierLabel: isFree ? "Normal" : "Pro",
        planStatus: isFree ? "Free" : "Active",
        planExpiresAt,
        metrics,
        raw: {
          ...media,
          syncedVia: "e0002_operator",
        },
        probedAt: nowIso,
      },
    };
  }

  return {
    hasQuotaTelemetry: false,
    canWritePersonalPlan: false,
    isPaidPersonalPlan: false,
    planLabel: "Logged In",
    quotaStatus: "ok",
    wsExtra: { source: "e0002_session_sync" },
    quotaSnapshot: null,
  };
}

/* ── 7. Unified API / MS Graph + DOM Banner Fault Classifier & P0020 Patch Builder ── */
const MS_THUNDERBIRD_CLIENT_ID = "9e5f94bc-e8a4-4e73-b8be-63364c29d753";

export function extractMsGraphCredentialsFromRow(row = {}) {
  if (!row || typeof row !== "object") return null;
  const snap = row.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : {};
  let refreshToken = String(
    snap.ms_graph_refresh_token || snap.oauth_refresh_token || snap.ms_refresh_token || "",
  ).trim();
  if (refreshToken.includes("=")) refreshToken = "";
  const backupRaw = String(row.backup_code || "").trim();
  if (!refreshToken && backupRaw.includes("M.C")) {
    const hit = backupRaw
      .split("|")
      .map((s) => s.trim())
      .find((p) => /^M\.C\d+_/i.test(p));
    if (hit) refreshToken = hit;
  }
  if (!refreshToken) return null;

  let clientId = String(snap.oauth_client_id || "").trim();
  if (!clientId && backupRaw) {
    clientId =
      backupRaw
        .split("|")
        .map((s) => s.trim())
        .find((p) => /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(p)) || "";
  }
  return {
    refreshToken,
    clientId: clientId || MS_THUNDERBIRD_CLIENT_ID,
    msGraphAccount: String(snap.ms_graph_account || row.account || "").trim().toLowerCase(),
  };
}

export function classifyAccountFaultSignal({
  service = "",
  url = "",
  bodyText = "",
  apiPayload = null,
} = {}) {
  const svc = String(service || "").trim();
  const cleanUrl = String(url || "").trim();
  const text = String(bodyText || "").slice(0, 4800);
  const api = apiPayload && typeof apiPayload === "object" ? apiPayload : {};

  // 1. Authoritative API / Graph structured fault signals FIRST
  if (api.msGraphError) {
    const errStr = String(api.msGraphError || "");
    if (/AADSTS50057|account.*disabled|Abuse|Lockout/i.test(errStr)) {
      return {
        hasFault: true,
        faultKind: "deactivated",
        reasonCode: "ms_graph_account_disabled",
        summary: "MS Graph reported account disabled / locked",
      };
    }
    if (/invalid_grant|AADSTS70000|AADSTS700082|AADSTS50173/i.test(errStr)) {
      return {
        hasFault: true,
        faultKind: "ms_graph_invalid_grant",
        reasonCode: "ms_graph_invalid_grant",
        summary: "MS Graph refresh token expired or revoked (invalid_grant)",
      };
    }
  }

  const appealStatus = String(api.appealStatus || api.currentAppeal?.status || "").trim().toLowerCase();
  if (/^(?:open|pending|submitted|in_review|reviewing)$/.test(appealStatus)) {
    return {
      hasFault: true,
      faultKind: "appeal",
      reasonCode: "disabled_appeal_submitted",
      summary: `${svc || "Account"} appeal is submitted and pending review`,
    };
  }
  if (/^(?:rejected|denied|closed_banned)$/.test(appealStatus)) {
    return {
      hasFault: true,
      faultKind: "deactivated",
      reasonCode: "appeal_rejected",
      summary: `${svc || "Account"} appeal rejected (permanently disabled)`,
    };
  }

  if (
    api.isDeactivated === true ||
    /^(?:account_deactivated|user_deactivated|account_banned|user_banned|account_suspended|free_disabled)$/i.test(
      String(api.errorCode || api.code || ""),
    )
  ) {
    return {
      hasFault: true,
      faultKind: "deactivated",
      reasonCode: String(api.errorCode || api.code || "account_deactivated").toLowerCase(),
      summary: `${svc || "Account"} deactivated / banned via platform API`,
    };
  }

  const apiSubStatus = String(
    api.subscriptionStatus || api.paymentStatus || api.billingStatus || "",
  )
    .trim()
    .toLowerCase();
  if (api.isDelinquent === true || /^(?:past_due|unpaid|billing_blocked|payment_failed)$/.test(apiSubStatus)) {
    return {
      hasFault: true,
      faultKind: "past_due",
      reasonCode: /^adobe$/i.test(svc) ? "adobe_past_due_billing_blocked" : "payment_past_due",
      summary: `${svc || "Subscription"} payment is past due / billing blocked`,
    };
  }
  if (/^(?:incomplete_expired|expired)$/.test(apiSubStatus)) {
    return {
      hasFault: true,
      faultKind: "subscription_expired",
      reasonCode: "subscription_expired",
      summary: `${svc || "Subscription"} has expired`,
    };
  }

  // 2. URL & Visible DOM Banner fault signals
  // Standing Order §9: Google QR / Phone identity challenge (`/challenge/iap`)
  if (/accounts\.google\.com\/.*\/challenge\/iap(?:\/|$|\?)/i.test(cleanUrl)) {
    return {
      hasFault: true,
      faultKind: "checkpoint_qr",
      reasonCode: "checkpoint_qr",
      summary: "Google QR / Phone Identity Checkpoint (/challenge/iap)",
    };
  }
  if (/checkpoint\/1501092823525282/i.test(cleanUrl)) {
    return {
      hasFault: true,
      faultKind: "appeal",
      reasonCode: "checkpoint_282",
      summary: "Facebook Checkpoint 282 (Appeal / Human Review)",
    };
  }
  if (/login\.live\.com/i.test(cleanUrl) && /\b(?:Abuse|Lockout)\b/i.test(cleanUrl)) {
    return {
      hasFault: true,
      faultKind: "deactivated",
      reasonCode: "account_disabled",
      summary: "Microsoft account locked (Abuse / Lockout)",
    };
  }

  if (
    /\b(?:we\s+received\s+your\s+appeal|your\s+appeal\s+is\s+(?:under\s+review|pending)|appeal\s+submitted)\b/i.test(
      text,
    )
  ) {
    return {
      hasFault: true,
      faultKind: "appeal",
      reasonCode: "disabled_appeal_submitted",
      summary: `${svc || "Account"} appeal submitted / under review`,
    };
  }

  if (
    /\b(?:your\s+account\s+has\s+been\s+(?:deactivated|disabled|permanently\s+disabled|suspended|terminated)|this\s+account\s+(?:has\s+been|was)\s+(?:disabled|suspended|banned)|your\s+organization\s+has\s+been\s+disabled|account_deactivated|banned\s+by\s+elevenlabs\s+policy|your\s+openai\s+account\s+has\s+been\s+deactivated)\b/i.test(
      text,
    )
  ) {
    return {
      hasFault: true,
      faultKind: "deactivated",
      reasonCode: "account_deactivated",
      summary: `${svc || "Account"} deactivated / disabled banner detected`,
    };
  }

  if (
    /\b(?:payment\s+past\s+due|your\s+payment\s+failed|we\s+couldn['’]t\s+process\s+your\s+payment|billing\s+is\s+blocked|update\s+your\s+payment\s+method\s+to\s+keep\s+using)\b/i.test(
      text,
    )
  ) {
    return {
      hasFault: true,
      faultKind: "past_due",
      reasonCode: /^adobe$/i.test(svc) ? "adobe_past_due_billing_blocked" : "payment_past_due",
      summary: `${svc || "Subscription"} payment past due / failed`,
    };
  }

  if (
    /\b(?:your\s+(?:plus|pro|max|team|creator|vip|premium)?\s*subscription\s+has\s+expired|your\s+membership\s+has\s+(?:expired|been\s+cancelled)|family\s+membership\s+has\s+been\s+cancelled)\b/i.test(
      text,
    )
  ) {
    return {
      hasFault: true,
      faultKind: "subscription_expired",
      reasonCode: "subscription_expired",
      summary: `${svc || "Subscription"} expired / cancelled`,
    };
  }

  return {
    hasFault: false,
    faultKind: "",
    reasonCode: "",
    summary: "",
  };
}

export function buildAccountFaultVaultPatch({
  row = {},
  fault = {},
  isTeamMemberOnly = false,
  now = new Date(),
} = {}) {
  if (!fault?.hasFault || !fault.faultKind) {
    return { skipDbWrite: true, skipReason: "no_fault" };
  }

  const normBrowser = normalizeProfileCode(row?.browser || "");
  const brNum = Number(normBrowser) || 0;
  const ownershipLow = String(row?.ownership || "").trim().toLowerCase();
  const noteStr = String(row?.note || "");
  const prevSnap =
    row?.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : {};
  const prevQuota =
    row?.quota_snapshot && typeof row.quota_snapshot === "object" ? row.quota_snapshot : {};

  // SOP #15 / #22 / #28: Never mutate customer/buyer profiles (8000..8999, ownership=buyer, :sell:/:rent:) or user-disabled rows
  if (
    (brNum >= 8000 && brNum <= 8999) ||
    ownershipLow === "buyer" ||
    /:sell:|:rent:/i.test(noteStr) ||
    Boolean(prevSnap.user_disabled_at)
  ) {
    return {
      skipDbWrite: true,
      skipReason: "protected_buyer_or_user_disabled_row",
    };
  }

  const nowIso = now.toISOString();
  const todayDdMmYy = formatPlanDateDdMmYy(now);
  const hasPersonalPlanPkg = !isTeamMemberOnly && Boolean(String(row?.plan_package || "").trim());
  const reasonCode = String(fault.reasonCode || fault.faultKind);

  if (fault.faultKind === "checkpoint_qr") {
    return {
      skipDbWrite: false,
      patchBody: {
        status: "checkpoint_qr",
        stealth_snapshot: {
          ...prevSnap,
          status: "quarantined_sms",
          logged_in: false,
          result_code: "checkpoint_qr",
          specific_label: "checkpoint_qr",
          sms_quarantined: true,
          auto_unlock_exhausted: true,
          fault_detected_via: "e0002_unified_api_dom_probe",
          checked_at: nowIso,
        },
        stealth_checked_at: nowIso,
        updated_at: nowIso,
      },
    };
  }

  if (fault.faultKind === "ms_graph_invalid_grant") {
    return {
      skipDbWrite: false,
      patchBody: {
        stealth_snapshot: {
          ...prevSnap,
          ms_graph_invalid_grant_at: nowIso,
          edu_m365_auth_status: "invalid_grant",
          checked_at: nowIso,
        },
        stealth_checked_at: nowIso,
        updated_at: nowIso,
      },
    };
  }

  if (fault.faultKind === "deactivated") {
    return {
      skipDbWrite: false,
      patchBody: {
        status: "disable",
        quota_status: "error",
        ...(hasPersonalPlanPkg
          ? {
              plan_status: "Disabled",
              plan_tier: "Expired",
              plan_issue_date: todayDdMmYy,
              plan_issue: `Deactivated (${reasonCode})`,
            }
          : {}),
        quota_snapshot: {
          ...prevQuota,
          liveProbeHealthy: false,
          liveProbeReason: reasonCode,
          liveProbeCheckedAt: nowIso,
        },
        quota_checked_at: nowIso,
        stealth_snapshot: {
          ...prevSnap,
          status: "not_logged_in",
          logged_in: false,
          result_code: reasonCode,
          fault_detected_via: "e0002_unified_api_dom_probe",
          checked_at: nowIso,
        },
        stealth_checked_at: nowIso,
        updated_at: nowIso,
      },
    };
  }

  if (fault.faultKind === "appeal") {
    return {
      skipDbWrite: false,
      patchBody: {
        status: "appeal",
        quota_status: "error",
        ...(hasPersonalPlanPkg
          ? {
              plan_status: "Appeal",
              plan_issue_date: todayDdMmYy,
              plan_issue: `Appeal (${reasonCode})`,
            }
          : {}),
        quota_snapshot: {
          ...prevQuota,
          liveProbeHealthy: false,
          liveProbeReason: reasonCode,
          liveProbeCheckedAt: nowIso,
        },
        quota_checked_at: nowIso,
        stealth_snapshot: {
          ...prevSnap,
          status: "challenged",
          logged_in: false,
          appeal_submitted: true,
          result_code: reasonCode,
          fault_detected_via: "e0002_unified_api_dom_probe",
          checked_at: nowIso,
        },
        stealth_checked_at: nowIso,
        updated_at: nowIso,
      },
    };
  }

  // `past_due` or `subscription_expired`
  const nextPlanStatus = fault.faultKind === "past_due" ? "PastDue" : "Lost";
  return {
    skipDbWrite: false,
    patchBody: {
      status: "error",
      quota_status: "error",
      ...(hasPersonalPlanPkg
        ? {
            plan_status: nextPlanStatus,
            plan_tier: "Expired",
            plan_issue_date: todayDdMmYy,
            plan_issue: `${nextPlanStatus} (${reasonCode})`,
          }
        : {}),
      quota_snapshot: {
        ...prevQuota,
        liveProbeHealthy: false,
        liveProbeReason: reasonCode,
        liveProbeCheckedAt: nowIso,
      },
      quota_checked_at: nowIso,
      stealth_snapshot: {
        ...prevSnap,
        result_code: reasonCode,
        fault_detected_via: "e0002_unified_api_dom_probe",
        checked_at: nowIso,
      },
      stealth_checked_at: nowIso,
      updated_at: nowIso,
    },
  };
}
