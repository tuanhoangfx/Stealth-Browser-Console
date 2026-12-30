/**
 * E0002 Unified P0011 Infi Mail + Origin-PG `infix_emails` + Direct MS Graph OTP/Magic-Link Engine.
 *
 * Synthesizes `Tool/scripts/lib/infix-mail-client.mjs` parity for MV3 Service Workers:
 *   1. Single-query PostgREST fast-path against `public.infix_emails` (<80ms, zero admin login).
 *   2. Domain-prioritized P0011 REST failover mirrors (`@elixcard.com` -> `mail.elixcard.com` first),
 *      10m bearer token cache (auto-evicted on HTTP 401), and 120s D1/5xx/429 endpoint backoff.
 *   3. Direct Microsoft Graph Inbox OTP & Magic-Link lookup for Outlook/Hotmail rows with
 *      `ms_graph_refresh_token` before falling back to external `tduymail.com`.
 *   4. Shared 4-8 digit & hyphenated `XXX-XXX` OTP extractor (strips `<style>`/`<script>`/hex colors/BOM `65279`).
 */

import { restGetJson } from "./supabase-rest-client.js";
import { detectServiceFromUrl } from "./service-catalog.js";
import {
  extractMagicLinkFromMailContent,
  extractMsGraphCredentialsFromRow,
  resolveWebmailRecoveryUrl,
} from "./vault-plan-capture.js";

export const INFI_MAIL_DOMAIN_RE =
  /@(?:elixcard\.com|infi28\.com|infi28global\.com|infix1\.io\.vn|infi\.io\.vn|infimail\.com)$/i;

const P0011_TOKEN_CACHE_TTL_MS = 10 * 60_000;
const P0011_BACKOFF_MS = 120_000;

const p0011TokenCache = new Map();
const p0011EndpointBackoffUntil = new Map();

export function resetP0011MailClientStateForTests() {
  p0011TokenCache.clear();
  p0011EndpointBackoffUntil.clear();
}

export function orderP0011MailBases(targets = []) {
  const preferElix = targets.some((e) => /@elixcard\.com$/i.test(String(e || "")));
  return preferElix
    ? [
        "https://mail.elixcard.com",
        "https://mail.infi28.net",
        "https://mail.infi28.com",
        "https://p0011-infix1-mail.czpgo.workers.dev",
        "http://127.0.0.1:8787",
      ]
    : [
        "https://mail.infi28.com",
        "https://mail.infi28.net",
        "https://mail.elixcard.com",
        "https://p0011-infix1-mail.czpgo.workers.dev",
        "http://127.0.0.1:8787",
      ];
}

/**
 * Parity helper matching P0011 `worker/src/mime-and-otp.ts` & `infix-mail-lenovo-helpers.mjs`:
 * filters UTF-8 BOM/zero-width entities (`65279`, `8203..8207`) and calendar years (`1990..2039`).
 */
export function isBogusOtpToken(token) {
  const t = String(token || "").trim();
  if (!t) return true;
  if (
    t === "65279" ||
    t === "652790" ||
    t === "8203" ||
    t === "8204" ||
    t === "8205" ||
    t === "8206" ||
    t === "8207"
  ) {
    return true;
  }
  if (/^(?:199\d|20[0-3]\d)$/.test(t)) return true;
  return false;
}

/**
 * Unwrap Proofpoint URLDefense v3 wrapper URLs (exact parity with P0011 `unwrapProofpointUrl`).
 */
export function unwrapProofpointUrl(rawUrl = "") {
  const s = String(rawUrl || "").trim();
  const m =
    s.match(/https?:\/\/urldefense\.com\/v3\/__(https?:\/\/.+?)__(?:;|!|$|['"\s<>])/i) ||
    s.match(/https?:\/\/urldefense\.com\/v3\/__(https?:\/\/.+?)__/i);
  if (m?.[1]) {
    let inner = m[1];
    if (!inner.includes("?")) inner = inner.replace(/\*([a-zA-Z0-9_]+)=/, "?$1=");
    return inner.replace(/\*([a-zA-Z0-9_]+)=/g, "&$1=");
  }
  return s;
}

function normalizeExtractedOtpToken(raw = "") {
  const tok = String(raw || "").trim();
  if (!tok) return null;
  const compact = /^\d(?:\s+\d){5}$/.test(tok)
    ? tok.replace(/\s+/g, "")
    : /^\d{3}-\d{3}$/.test(tok)
      ? tok.replace("-", "")
      : /^[A-Z0-9]{3}-[A-Z0-9]{3}$/i.test(tok)
        ? tok.toUpperCase()
        : tok;
  if (isBogusOtpToken(compact)) return null;
  return compact;
}

/**
 * Extract 4-8 digit, spaced 6-digit (`1 2 3 4 5 6`), or hyphenated `XXX-XXX`
 * (numeric or alphanumeric) OTP code from email HTML/text with P0011 parity scrubbing.
 */
export function extractOtpCodeFromMailText(rawText = "") {
  const cleaned = String(rawText || "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/(?:&#\d{1,7};|&#x[0-9a-f]{1,6};|#65279&;|&zwnj;|&zwj;|&lrm;|&rlm;|&shy;|&nbsp;)+/gi, " ")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u034F\u00AD]+/g, "")
    .replace(/https?:\/\/[^\s"'<>]+/gi, " ")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, " ")
    .replace(/\+?\d{2,6}\*{2,}\d*/g, " ")
    .replace(/\b20[2-3]\d[-/.]\d{1,2}[-/.]\d{1,2}\b/g, " ")
    .replace(/\b(?:PMB|CA|NY|TX|FL|WA)\s+\d{5}\b/gi, " ")
    .replace(/#[0-9a-f]{3,8}\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;

  // Priority 1a: Explicit phrase numeric/dashed/alnum OTP (preserves intervening words for VI/EN/JP/KR)
  const explicitMatch = cleaned.match(
    /(?:verification\s+code\s+is|mã\s+xác\s+minh[^:\n]{0,30}là|security\s+code\s*:|mã\s+bảo\s+mật\s*:|mã\s+dùng\s+một\s+lần[^:\n]{0,30}là|single-use\s+code\s+is|code\s+is)[^\d]{0,60}\b(\d{3}-\d{3}|\d{4,8})\b/i,
  );
  if (explicitMatch?.[1]) {
    const norm = normalizeExtractedOtpToken(explicitMatch[1]);
    if (norm) return norm;
  }

  // Priority 1b: Context-anchored alphanumeric hyphenated OTP (`K9P-4M2`, case-insensitive, token-scoped lookahead)
  const alnumDashMatch = cleaned.match(
    /(?:code|otp|pin|verification|verify|passcode|mã\s+xác\s+(?:minh|thực|nhận))[\s\S]{0,40}?\b((?=[A-Za-z0-9-]*[A-Za-z])(?=[A-Za-z0-9-]*\d)[A-Za-z0-9]{3}-[A-Za-z0-9]{3})\b/i,
  );
  if (alnumDashMatch?.[1]) {
    const norm = normalizeExtractedOtpToken(alnumDashMatch[1]);
    if (norm) return norm;
  }

  // Priority 1c: Keyword-anchored numeric / spaced 6-digit / hyphenated numeric OTP
  const ctxMatch = cleaned.match(
    /(?:code|otp|pin|passcode|verification|verify|confirm|confirmation|sequence|sign[-_\s]?in|log[-_\s]?in|temporary|security|mã|đăng\s*nhập|truy\s*cập|xác\s*thực|xác\s*nhận|認証コード|確認コード|セキュリティコード|コード|인증\s*코드|인증코드)[^\d]{0,120}\b(\d{3}-\d{3}|\d(?:\s+\d){5}|\d{4,8})\b/i,
  );
  if (ctxMatch?.[1]) {
    const norm = normalizeExtractedOtpToken(ctxMatch[1]);
    if (norm) return norm;
  }

  // Priority 2: Hyphenated 6-char OTP (`519-824` or `K9P-4M2`, token-scoped lookahead rejects `ONE-DAY` even with digits elsewhere)
  const dashMatch = cleaned.match(
    /\b((?=[A-Za-z0-9-]*[A-Za-z])(?=[A-Za-z0-9-]*\d)[A-Za-z0-9]{3}-[A-Za-z0-9]{3}|\d{3}-\d{3})\b/i,
  );
  if (dashMatch?.[1]) {
    const norm = normalizeExtractedOtpToken(dashMatch[1]);
    if (norm) return norm;
  }

  // Priority 2b: Spaced 6-digit OTP (`1 2 3 4 5 6`)
  const spacedSixMatch = cleaned.match(/\b(\d(?:\s+\d){5})\b/);
  if (spacedSixMatch?.[1]) {
    const norm = normalizeExtractedOtpToken(spacedSixMatch[1]);
    if (norm) return norm;
  }

  // Priority 3: Standard 6-digit OTP
  const sixMatches = cleaned.match(/\b\d{6}\b/g) || [];
  for (const m of sixMatches) {
    const norm = normalizeExtractedOtpToken(m);
    if (norm) return norm;
  }

  // Priority 4: 4, 5, 7, or 8-digit OTP (years 1990..2039 skipped by isBogusOtpToken)
  const anyMatches = cleaned.match(/\b\d{4,8}\b/g) || [];
  for (const m of anyMatches) {
    const norm = normalizeExtractedOtpToken(m);
    if (norm) return norm;
  }

  return null;
}

function isD1OrOverloadBody(body) {
  const errStr = typeof body === "string" ? body : `${body?.error || ""} ${body?.message || ""}`;
  return /D1_ERROR|exceeded D1|too many requests|rate limit/i.test(errStr);
}

function markEndpointBackoff(mailBase) {
  p0011EndpointBackoffUntil.set(mailBase, Date.now() + P0011_BACKOFF_MS);
}

function isEndpointBackedOff(mailBase) {
  return Number(p0011EndpointBackoffUntil.get(mailBase) || 0) > Date.now();
}

async function getCachedP0011Bearer(mailBase, cred, { forceRefresh = false } = {}) {
  const cacheKey = `${mailBase}|${String(cred?.email || "").toLowerCase()}`;
  if (!forceRefresh) {
    const cached = p0011TokenCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < P0011_TOKEN_CACHE_TTL_MS) {
      return cached.token;
    }
  }
  const loginRes = await fetch(`${mailBase}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: cred.email, password: cred.password }),
    signal: AbortSignal.timeout(2800),
  });
  if (loginRes.status >= 500 || loginRes.status === 429) {
    markEndpointBackoff(mailBase);
    return null;
  }
  if (!loginRes.ok) return null;
  const loginJson = await loginRes.json().catch(() => ({}));
  if (isD1OrOverloadBody(loginJson)) {
    markEndpointBackoff(mailBase);
    return null;
  }
  const bearer = loginJson?.token || loginJson?.access_token;
  if (!bearer) return null;
  p0011TokenCache.set(cacheKey, { token: bearer, ts: Date.now() });
  return bearer;
}

export async function fetchInfixMailOtpWithCreds(
  emailCandidates,
  svcRegex,
  credsList,
  { serviceUrl = "", serviceName = "", dataAuth = null, restGet = restGetJson } = {},
) {
  const rawTargets = Array.isArray(emailCandidates) ? emailCandidates : [emailCandidates];
  const targets = [...new Set(rawTargets.map((e) => String(e || "").trim().toLowerCase()).filter(Boolean))];
  const infiTargets = targets.filter((e) => INFI_MAIL_DOMAIN_RE.test(e));
  const queryMailboxes = infiTargets.length > 0 ? infiTargets : targets;

  // Stage A: Single-query Data Box `public.infix_emails` fast-path (<80ms, zero admin login)
  if (dataAuth?.access_token && dataAuth?.supabase_url && infiTargets.length > 0) {
    try {
      const mbFilter =
        infiTargets.length === 1
          ? `mailbox_address=ilike.${encodeURIComponent(infiTargets[0])}`
          : `mailbox_address=in.(${encodeURIComponent(
              infiTargets.map((m) => `"${m.replace(/"/g, "")}"`).join(","),
            )})`;
      const pgRes = await restGet(
        dataAuth,
        `infix_emails?select=id,mailbox_address,from_addr,subject,otp_code,magic_link,received_at&${mbFilter}&order=received_at.desc&limit=12`,
        { timeoutMs: 2500 },
      );
      if (pgRes.ok && Array.isArray(pgRes.data)) {
        for (const r of pgRes.data) {
          const hay = `${r?.from_addr || ""} ${r?.subject || ""}`;
          const rawOtp = r?.otp_code && !isBogusOtpToken(r.otp_code) ? String(r.otp_code) : "";
          const otp = rawOtp || extractOtpCodeFromMailText(r?.subject || "");
          const rawLink = String(r?.magic_link || "").trim();
          const mLink = rawLink ? unwrapProofpointUrl(rawLink) : null;
          if (!otp && !mLink) continue;
          if (svcRegex && hay.trim() && !svcRegex.test(hay) && !mLink) continue;
          const matchedMb = String(r?.mailbox_address || infiTargets[0]).trim().toLowerCase();
          return {
            ok: true,
            otpCode: otp || null,
            magicLink: mLink,
            subject: r?.subject || "",
            mailboxEmail: matchedMb,
            webmailUrl: resolveWebmailRecoveryUrl(matchedMb),
            source: "databox_infix_emails",
          };
        }
      }
    } catch {
      /* fall back to P0011 REST */
    }
  }

  // Stage B: P0011 failover REST mirrors (`orderP0011MailBases`, 10m token cache, 120s D1/5xx backoff)
  const orderedBases = orderP0011MailBases(queryMailboxes);
  for (const cred of credsList || []) {
    if (!cred?.email || !cred?.password) continue;
    for (const mailBase of orderedBases) {
      if (isEndpointBackedOff(mailBase)) continue;
      let backedOff = false;
      try {
        let bearer = await getCachedP0011Bearer(mailBase, cred);
        if (!bearer) continue;
        const cacheKey = `${mailBase}|${String(cred.email).toLowerCase()}`;

        for (const mb of queryMailboxes) {
          if (backedOff) break;
          let fastRes = await fetch(`${mailBase}/api/otp?mailbox=${encodeURIComponent(mb)}`, {
            headers: { Authorization: `Bearer ${bearer}` },
            signal: AbortSignal.timeout(3000),
          }).catch(() => null);
          if (fastRes?.status === 401) {
            p0011TokenCache.delete(cacheKey);
            bearer = await getCachedP0011Bearer(mailBase, cred, { forceRefresh: true });
            if (!bearer) break;
            fastRes = await fetch(`${mailBase}/api/otp?mailbox=${encodeURIComponent(mb)}`, {
              headers: { Authorization: `Bearer ${bearer}` },
              signal: AbortSignal.timeout(3000),
            }).catch(() => null);
          }
          if (fastRes) {
            if (fastRes.status >= 500 || fastRes.status === 429) {
              markEndpointBackoff(mailBase);
              backedOff = true;
              break;
            }
            if (fastRes.ok) {
              const fastJson = await fastRes.json().catch(() => ({}));
              if (isD1OrOverloadBody(fastJson)) {
                markEndpointBackoff(mailBase);
                backedOff = true;
                break;
              }
              const fastHay = `${fastJson?.from || ""} ${fastJson?.subject || ""}`;
              const rawFastOtp = fastJson?.otp && !isBogusOtpToken(fastJson.otp) ? String(fastJson.otp) : "";
              const fastOtp = rawFastOtp || extractOtpCodeFromMailText(fastJson?.subject || "");
              const rawFastLink = String(fastJson?.magicLink || "").trim();
              const fastLink = rawFastLink ? unwrapProofpointUrl(rawFastLink) : "";
              if ((fastOtp || fastLink) && (!svcRegex || !fastHay.trim() || svcRegex.test(fastHay) || fastLink)) {
                return {
                  ok: true,
                  otpCode: fastOtp || null,
                  magicLink: fastLink || null,
                  subject: fastJson?.subject || "",
                  mailboxEmail: mb,
                  webmailUrl: resolveWebmailRecoveryUrl(mb),
                  source: "infi_mail_otp_api",
                };
              }
            }
          }

          // Full message list fallback (`/api/emails`, then `/api/messages` on 404)
          let msgRes = await fetch(`${mailBase}/api/emails?mailbox=${encodeURIComponent(mb)}`, {
            headers: { Authorization: `Bearer ${bearer}` },
            signal: AbortSignal.timeout(3500),
          }).catch(() => null);
          if (msgRes?.status === 404) {
            msgRes = await fetch(`${mailBase}/api/messages?to=${encodeURIComponent(mb)}&limit=10`, {
              headers: { Authorization: `Bearer ${bearer}` },
              signal: AbortSignal.timeout(3500),
            }).catch(() => null);
          }
          if (msgRes?.status === 401) {
            p0011TokenCache.delete(cacheKey);
            continue;
          }
          if (msgRes && (msgRes.status >= 500 || msgRes.status === 429)) {
            markEndpointBackoff(mailBase);
            backedOff = true;
            break;
          }
          if (!msgRes?.ok) continue;
          const msgJson = await msgRes.json().catch(() => ({}));
          if (isD1OrOverloadBody(msgJson)) {
            markEndpointBackoff(mailBase);
            backedOff = true;
            break;
          }
          const items = Array.isArray(msgJson?.emails)
            ? msgJson.emails
            : Array.isArray(msgJson?.items)
              ? msgJson.items
              : Array.isArray(msgJson)
                ? msgJson
                : [];
          for (const item of items) {
            const htmlBody = String(item?.html_body || item?.body_html || item?.html || "");
            const textBody = String(item?.text_body || item?.body_text || item?.snippet || "");
            const hay = `${item?.subject || ""} ${textBody} ${item?.from || item?.from_addr || ""}`;
            const rawLink =
              String(item?.magic_link || item?.magicLink || "").trim() ||
              extractMagicLinkFromMailContent({
                html: htmlBody,
                text: `${item?.subject || ""}\n${textBody}`,
                serviceUrl,
                serviceName,
              });
            const extractedLink = rawLink ? unwrapProofpointUrl(rawLink) : "";
            if (svcRegex && !svcRegex.test(hay) && !extractedLink) continue;
            const rawOtp = String(item?.otp_code || "");
            const cleanOtp =
              rawOtp && !isBogusOtpToken(rawOtp)
                ? rawOtp
                : extractOtpCodeFromMailText(`${item?.subject || ""}\n${textBody}\n${htmlBody}`);
            if (cleanOtp || extractedLink) {
              return {
                ok: true,
                otpCode: cleanOtp || null,
                magicLink: extractedLink || null,
                subject: item?.subject || "",
                mailboxEmail: mb,
                webmailUrl: resolveWebmailRecoveryUrl(mb),
                source: "infi_mail",
              };
            }
          }
        }
      } catch {
        /* try next endpoint */
      }
    }
  }
  return null;
}

/**
 * Direct Microsoft Graph Inbox OTP & Magic-Link lookup for Outlook/Hotmail rows with refresh tokens.
 */
export async function fetchMsGraphOtpForRow(
  row,
  { svcRegex = null, serviceUrl = "", serviceName = "" } = {},
) {
  const creds = extractMsGraphCredentialsFromRow(row);
  if (!creds?.refreshToken) return null;
  try {
    const body = new URLSearchParams({
      client_id: creds.clientId,
      grant_type: "refresh_token",
      refresh_token: creds.refreshToken,
      scope: "offline_access https://graph.microsoft.com/Mail.Read",
    });
    const tokRes = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      signal: AbortSignal.timeout(4500),
    });
    if (!tokRes.ok) return null;
    const tokJson = await tokRes.json().catch(() => ({}));
    const accessToken = String(tokJson?.access_token || "").trim();
    if (!accessToken) return null;

    const listRes = await fetch(
      "https://graph.microsoft.com/v1.0/me/mailFolders/inbox/messages?$top=8&$select=from,subject,bodyPreview,body,receivedDateTime",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(4500),
      },
    );
    if (!listRes.ok) return null;
    const listJson = await listRes.json().catch(() => ({}));
    const messages = Array.isArray(listJson?.value) ? listJson.value : [];
    for (const msg of messages) {
      const fromAddr = String(msg?.from?.emailAddress?.address || msg?.from?.emailAddress?.name || "");
      const subject = String(msg?.subject || "");
      const rawHtml = msg?.body?.contentType?.toLowerCase() === "html" ? String(msg?.body?.content || "") : "";
      const textBody = `${msg?.bodyPreview || ""} ${rawHtml ? "" : String(msg?.body?.content || "")}`;
      const hay = `${fromAddr} ${subject} ${textBody} ${rawHtml.replace(/<[^>]+>/g, " ").slice(0, 1200)}`;
      const rawMagicLink = extractMagicLinkFromMailContent({
        html: rawHtml,
        text: `${subject}\n${textBody}`,
        serviceUrl,
        serviceName,
      });
      const magicLink = rawMagicLink ? unwrapProofpointUrl(rawMagicLink) : "";
      if (svcRegex && !svcRegex.test(hay) && !magicLink) continue;
      const otpCode = extractOtpCodeFromMailText(`${subject}\n${textBody}\n${rawHtml}`);
      if (otpCode || magicLink) {
        const mb = creds.msGraphAccount || String(row?.account || "").trim().toLowerCase();
        return {
          ok: true,
          otpCode: otpCode || null,
          magicLink: magicLink || null,
          subject,
          mailboxEmail: mb,
          webmailUrl: resolveWebmailRecoveryUrl(mb),
          source: "ms_graph_direct",
        };
      }
    }
  } catch {
    /* fallback to tduymail */
  }
  return null;
}

export async function fetchVaultEmailOtpCore(
  {
    email = "",
    mailRecover = "",
    mailForward = "",
    mailPassword: providedPassword = "",
    service = "",
    url = "",
  } = {},
  { requireSession, findServiceSpecByName, loadCheckoutRuntimeConfig, restGet = restGetJson } = {},
) {
  const authCheck = await requireSession();
  if (!authCheck.ok) return authCheck;
  const { dataAuth } = authCheck;

  const primaryEmail = String(email || "").trim().toLowerCase();
  const recoverEmail = String(mailRecover || "").trim().toLowerCase();
  const forwardEmail = String(mailForward || "").trim().toLowerCase();
  const targetEmail = recoverEmail || primaryEmail || forwardEmail;
  if (!targetEmail) return { ok: false, error: "missing_email" };

  const spec = (url ? detectServiceFromUrl(url) : null) || findServiceSpecByName?.(service);
  const svcRegex = spec?.otpRegex || /code|verify|verification|sign in|magic|confirm|login|otp/i;
  const svcLabel = spec?.service || service || "Service";

  // Gather user's mailbox credentials, MS Graph refresh tokens & forward targets (including `.edu` rows under `Temp Mail`/`Gmail Edu`)
  const candidateEmails = [...new Set([forwardEmail, recoverEmail, primaryEmail].filter(Boolean))];
  let mailPassword = String(providedPassword || "").trim();
  const infiCreds = [];
  const msGraphRows = [];
  try {
    const inClause = candidateEmails.map((e) => `"${e}"`).join(",");
    const r = await restGet(
      dataAuth,
      `twofa_accounts?select=account,password,service,row_scope,mail_recover,mail_forward,backup_code,stealth_snapshot&deleted_at=is.null&or=(row_scope.eq.mail,account.ilike.*.edu*)&account=in.(${encodeURIComponent(inClause)})&limit=16`,
      { timeoutMs: 4500 },
    );
    const rows = r.ok ? r.data : [];
    for (const row of Array.isArray(rows) ? rows : []) {
      const acc = String(row?.account || "").trim().toLowerCase();
      const pw = String(row?.password || "").trim();
      const fwd = String(row?.mail_forward || "").trim().toLowerCase();
      const rec = String(row?.mail_recover || "").trim().toLowerCase();
      if (fwd && !candidateEmails.includes(fwd)) candidateEmails.unshift(fwd);
      if (rec && !candidateEmails.includes(rec)) candidateEmails.push(rec);
      if (pw && (!mailPassword || acc === targetEmail)) mailPassword = pw;
      if (pw && /infi mail/i.test(String(row?.service || ""))) {
        infiCreds.push({ email: String(row.account).trim(), password: pw });
      }
      if (extractMsGraphCredentialsFromRow(row)) {
        msGraphRows.push(row);
      }
    }
    // Also fetch any linked forward/recover Outlook or Infi Mail rows discovered from `.edu` rows
    const secondary = candidateEmails.filter((e) => e !== primaryEmail && !msGraphRows.some((m) => String(m?.account || "").toLowerCase() === e));
    if (secondary.length > 0) {
      const secIn = secondary.map((e) => `"${e}"`).join(",");
      const sr = await restGet(
        dataAuth,
        `twofa_accounts?select=account,password,service,mail_recover,mail_forward,backup_code,stealth_snapshot&deleted_at=is.null&row_scope=eq.mail&account=in.(${encodeURIComponent(secIn)})&limit=10`,
        { timeoutMs: 3500 },
      ).catch(() => ({ ok: false, data: [] }));
      for (const row of Array.isArray(sr?.data) ? sr.data : []) {
        const pw = String(row?.password || "").trim();
        if (pw && /infi mail/i.test(String(row?.service || ""))) {
          infiCreds.push({ email: String(row.account).trim(), password: pw });
        }
        if (extractMsGraphCredentialsFromRow(row)) {
          msGraphRows.push(row);
        }
      }
    }
  } catch {
    /* ignore */
  }

  const runtimeCfg = await loadCheckoutRuntimeConfig?.().catch?.(() => null);
  if (runtimeCfg?.infixAdminEmail && runtimeCfg?.infixAdminPassword) {
    infiCreds.push({ email: runtimeCfg.infixAdminEmail, password: runtimeCfg.infixAdminPassword });
  }

  const hasInfiCandidate = candidateEmails.some((e) => INFI_MAIL_DOMAIN_RE.test(e));
  const resolveDirectOrRecoveryWebmail = (addr) => {
    const clean = String(addr || "").trim().toLowerCase();
    if (/@[^\s@]+\.edu(?:\.[a-z]{2})?$/i.test(clean)) {
      if (/@(?:live\.hccc\.edu|park\.edu|gator\.uhd\.edu|mail\.broward\.edu|valenciacollege\.edu|mdc\.edu|smc\.edu|nvcc\.edu|flinders\.edu\.au|student\.rmit\.edu\.au)$/i.test(clean)) {
        return "https://outlook.office.com/mail/";
      }
      return "https://mail.google.com/mail/u/0/#search/sheerid";
    }
    return resolveWebmailRecoveryUrl(clean);
  };
  const defaultWebmailUrl = resolveDirectOrRecoveryWebmail(
    candidateEmails.find((e) => INFI_MAIL_DOMAIN_RE.test(e)) || targetEmail,
  );

  // 1. Infi Mail (Airwallex local helper -> single-query databox_infix_emails -> P0011 mirrors)
  if (hasInfiCandidate || infiCreds.length > 0) {
    if (/airwallex/i.test(svcLabel)) {
      try {
        const awxLocal = await fetch(
          `http://127.0.0.1:6027/api/airwallex/infix-otp?email=${encodeURIComponent(targetEmail)}`,
          { signal: AbortSignal.timeout(3000) },
        );
        if (awxLocal.ok) {
          const awxJson = await awxLocal.json().catch(() => ({}));
          const first = Array.isArray(awxJson?.matches)
            ? awxJson.matches.find((m) => m?.otpCode || m?.magicLink)
            : null;
          if (first?.otpCode || first?.magicLink) {
            return {
              ok: true,
              otpCode: first.otpCode ? String(first.otpCode) : null,
              magicLink: first.magicLink ? String(first.magicLink) : null,
              subject: first.subject || "",
              mailboxEmail: targetEmail,
              webmailUrl: defaultWebmailUrl,
              mailPassword,
              source: "p0026_infix",
            };
          }
        }
      } catch {
        /* ignore */
      }
    }
    const infiHit = await fetchInfixMailOtpWithCreds(candidateEmails, svcRegex, infiCreds, {
      serviceUrl: url,
      serviceName: svcLabel,
      dataAuth,
      restGet,
    });
    if (infiHit?.ok) {
      return { ...infiHit, mailPassword };
    }
  }

  // 2. Direct Microsoft Graph Inbox lookup for Outlook/Hotmail rows with refresh tokens
  for (const msRow of msGraphRows) {
    const graphHit = await fetchMsGraphOtpForRow(msRow, {
      svcRegex,
      serviceUrl: url,
      serviceName: svcLabel,
    });
    if (graphHit?.ok) {
      return { ...graphHit, mailPassword };
    }
  }

  // 3. External `tduymail.com` fallback
  try {
    const lkRes = await fetch(`https://www.tduymail.com/api/lookup?email=${encodeURIComponent(targetEmail)}`, {
      signal: AbortSignal.timeout(8000),
    });
    const lk = await lkRes.json().catch(() => ({}));
    if (!lk?.found) {
      return {
        ok: false,
        mailboxEmail: targetEmail,
        webmailUrl: defaultWebmailUrl,
        mailPassword,
        error: `No recent ${svcLabel} OTP or Magic Link found for ${targetEmail}.`,
      };
    }
    if (lk.kind === "gmail_script" && lk.redirect_url) {
      return {
        ok: false,
        kind: "gmail_script",
        redirectUrl: lk.redirect_url,
        webmailUrl: lk.redirect_url,
        mailboxEmail: targetEmail,
        mailPassword,
      };
    }
    if (!mailPassword) {
      return {
        ok: false,
        mailboxEmail: targetEmail,
        webmailUrl: defaultWebmailUrl,
        error: `Missing mailbox password in your P0020 account for ${targetEmail}.`,
      };
    }
    const loginRes = await fetch("https://www.tduymail.com/api/outlook/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: targetEmail, password: mailPassword }),
      credentials: "include",
      signal: AbortSignal.timeout(8000),
    });
    const loginJson = await loginRes.json().catch(() => ({}));
    if (!loginRes.ok || loginJson?.ok !== true) {
      return {
        ok: false,
        mailboxEmail: targetEmail,
        webmailUrl: defaultWebmailUrl,
        mailPassword,
        error: loginJson?.error || `tduymail login failed (HTTP ${loginRes.status}).`,
      };
    }

    const listRes = await fetch(
      `https://www.tduymail.com/api/outlook/mail?email=${encodeURIComponent(targetEmail)}`,
      { credentials: "include", signal: AbortSignal.timeout(8000) },
    );
    const listJson = listRes.ok ? await listRes.json().catch(() => ({})) : {};
    const msgs = Array.isArray(listJson?.emails) ? listJson.emails : [];
    for (const m of msgs.slice(0, 8)) {
      const hay = `${m?.from || ""} ${m?.subject || ""} ${m?.snippet || ""}`.toLowerCase();
      if (!svcRegex.test(hay)) continue;
      let rawHtml = "";
      let bodyText = `${m?.subject || ""} ${m?.snippet || ""}`;
      if (m?.id) {
        const detRes = await fetch(
          `https://www.tduymail.com/api/outlook/mail?email=${encodeURIComponent(targetEmail)}&id=${encodeURIComponent(m.id)}`,
          { credentials: "include", signal: AbortSignal.timeout(8000) },
        ).catch(() => null);
        if (detRes?.ok) {
          const det = await detRes.json().catch(() => null);
          rawHtml = String(det?.message?.bodyHtml || det?.bodyHtml || "");
          const strippedHtml = rawHtml.replace(/<[^>]+>/g, " ");
          bodyText = `${bodyText} ${det?.message?.bodyText || det?.text || ""} ${strippedHtml}`;
        }
      }
      const magicLink = extractMagicLinkFromMailContent({
        html: rawHtml,
        text: bodyText,
        serviceUrl: url,
        serviceName: svcLabel,
      });
      const otpCode = extractOtpCodeFromMailText(bodyText);
      if (otpCode || magicLink) {
        return {
          ok: true,
          otpCode: otpCode || null,
          magicLink: magicLink || null,
          subject: m?.subject || "",
          mailboxEmail: targetEmail,
          webmailUrl: defaultWebmailUrl,
          mailPassword,
          source: "tduymail",
        };
      }
    }
    return {
      ok: false,
      mailboxEmail: targetEmail,
      webmailUrl: defaultWebmailUrl,
      mailPassword,
      error: `No ${svcLabel} OTP or Magic Link email found yet for ${targetEmail}.`,
    };
  } catch (err) {
    return {
      ok: false,
      mailboxEmail: targetEmail,
      webmailUrl: defaultWebmailUrl,
      mailPassword,
      error: err?.message || String(err),
    };
  }
}
