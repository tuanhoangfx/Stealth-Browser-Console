/**
 * E0002 SheerID Student 3M (.edu) Vault Resolver & Mailbox Poll Helper (User-Scoped P0020).
 *
 * Powers `content-sheerid-student.js` inside `https://*.sheerid.com/*`:
 * - Fetches the signed-in user's `biometric_vault` (`p0020_owner_vault_snapshots`) and active `.edu`
 *   mailboxes (`twofa_accounts`) via RLS-scoped user JWTs (`restGetJson`).
 * - Deterministically pairs an ASCII student profile + unused `.edu` university identity to the active
 *   P0003 Stealth profile without ever solving or bypassing Cloudflare Turnstile.
 */

import { restGetJson, restPatchJson } from "./supabase-rest-client.js";

export const ALREADY_CLAIMED_ELEVENLABS_EDU_RE = /elevenlabs|sheerid|creator\s*3m|student\s*3m/i;

export const EDU_DOMAIN_SHEERID_UNIVERSITY_MAP = Object.freeze({
  "live.hccc.edu": {
    orgId: 1498,
    orgName: "Hudson County Community College (Jersey City, NJ)",
    schoolSearchQuery: "Hudson County Community College",
    country: "US",
    countryName: "United States",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 1,
  },
  "austincc.edu": {
    orgId: 145,
    orgName: "Austin Community College District (Austin, TX)",
    schoolSearchQuery: "Austin Community College",
    country: "US",
    countryName: "United States",
    mailGateway: "google_workspace_direct",
    proofpointRisk: false,
    priorityRank: 2,
  },
  "valenciacollege.edu": {
    orgId: 3782,
    orgName: "Valencia College (Orlando, FL)",
    schoolSearchQuery: "Valencia College",
    country: "US",
    countryName: "United States",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 2,
  },
  "mdc.edu": {
    orgId: 2025,
    orgName: "Miami Dade College (Miami, FL)",
    schoolSearchQuery: "Miami Dade College",
    country: "US",
    countryName: "United States",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 2,
  },
  "smc.edu": {
    orgId: 2826,
    orgName: "Santa Monica College (Santa Monica, CA)",
    schoolSearchQuery: "Santa Monica College",
    country: "US",
    countryName: "United States",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 2,
  },
  "nvcc.edu": {
    orgId: 2388,
    orgName: "Northern Virginia Community College (Annandale, VA)",
    schoolSearchQuery: "Northern Virginia Community College",
    country: "US",
    countryName: "United States",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 2,
  },
  "maricopa.edu": {
    orgId: 2003,
    orgName: "Mesa Community College (Mesa, AZ)",
    schoolSearchQuery: "Mesa Community College",
    country: "US",
    countryName: "United States",
    mailGateway: "google_workspace_direct",
    proofpointRisk: false,
    priorityRank: 3,
  },
  "park.edu": {
    orgId: 2565,
    orgName: "Park University (Parkville, MO)",
    schoolSearchQuery: "Park University",
    country: "US",
    countryName: "United States",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 3,
  },
  "g.park.edu": {
    orgId: 2565,
    orgName: "Park University (Parkville, MO)",
    schoolSearchQuery: "Park University",
    country: "US",
    countryName: "United States",
    mailGateway: "google_workspace_direct",
    proofpointRisk: false,
    priorityRank: 3,
  },
  "mail.chapman.edu": {
    orgId: 583,
    orgName: "Chapman University (Orange, CA)",
    schoolSearchQuery: "Chapman University",
    country: "US",
    countryName: "United States",
    mailGateway: "google_workspace_direct",
    proofpointRisk: false,
    priorityRank: 3,
  },
  "flinders.edu.au": {
    orgId: 660089,
    orgName: "Flinders University (Bedford Park)",
    schoolSearchQuery: "Flinders University",
    country: "AU",
    countryName: "Australia",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 3,
  },
  "student.monash.edu": {
    orgId: 345305,
    orgName: "Monash University (Clayton)",
    schoolSearchQuery: "Monash University",
    country: "AU",
    countryName: "Australia",
    mailGateway: "google_workspace_direct",
    proofpointRisk: false,
    priorityRank: 2,
  },
  "student.rmit.edu.au": {
    orgId: 660091,
    orgName: "RMIT University (Melbourne, VIC)",
    schoolSearchQuery: "RMIT University",
    country: "AU",
    countryName: "Australia",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 2,
  },
  "gator.uhd.edu": {
    orgId: 3546,
    orgName: "University of Houston-Downtown (Houston, TX)",
    schoolSearchQuery: "University of Houston-Downtown",
    country: "US",
    countryName: "United States",
    mailGateway: "microsoft_365_direct",
    proofpointRisk: false,
    priorityRank: 4,
  },
  "mail.broward.edu": {
    orgId: 319,
    orgName: "Broward College (Fort Lauderdale, FL)",
    schoolSearchQuery: "Broward College",
    country: "US",
    countryName: "United States",
    mailGateway: "proofpoint_pphosted",
    proofpointRisk: true,
    priorityRank: 99,
  },
});

const MONTH_NAMES = Object.freeze([
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]);

export function getEduDomainSheeridUniversity(email = "") {
  const dom = String(email || "").trim().toLowerCase().split("@")[1] || "";
  return EDU_DOMAIN_SHEERID_UNIVERSITY_MAP[dom] || null;
}

export function resolveWebmailForEduDomain(email = "") {
  const clean = String(email || "").trim().toLowerCase();
  const uni = getEduDomainSheeridUniversity(clean);
  if (uni?.mailGateway === "google_workspace_direct") {
    return "https://mail.google.com/mail/u/0/#search/sheerid";
  }
  if (uni?.mailGateway === "microsoft_365_direct" || uni?.mailGateway === "proofpoint_pphosted") {
    return "https://outlook.office.com/mail/";
  }
  return "https://mail.google.com/mail/u/0/#search/sheerid";
}

export function normalizeBirthDateParts(birthDate = "") {
  const clean = String(birthDate || "").trim();
  const m = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const year = m ? m[1] : "1999";
  const monthNum = m ? Math.min(12, Math.max(1, Number(m[2]) || 5)) : 5;
  const dayNum = m ? Math.min(31, Math.max(1, Number(m[3]) || 14)) : 14;
  const month = String(monthNum).padStart(2, "0");
  const day = String(dayNum).padStart(2, "0");
  return {
    birthDate: `${year}-${month}-${day}`,
    birthYear: year,
    birthMonth: month,
    birthMonthNum: monthNum,
    birthMonthName: MONTH_NAMES[monthNum - 1] || "May",
    birthDay: String(dayNum),
    birthDayPadded: day,
  };
}

export function splitBiometricFullNameAscii(fullName = "", birthDate = "") {
  const ascii = String(fullName || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const tokens = ascii.split(" ").filter(Boolean);
  const lastName = tokens.length > 0 ? tokens[0] : "Nguyen";
  const firstName = tokens.length > 1 ? tokens.slice(1).join(" ") : "Alex";
  return {
    firstName,
    lastName,
    ...normalizeBirthDateParts(birthDate),
  };
}

export function deriveStudentIdentityFromEduEmail(email = "", seed = 0) {
  const local = String(email || "").trim().split("@")[0].replace(/[^a-z0-9._-]/gi, "");
  const parts = local.split(/[._-]+/).filter((p) => p && !/^\d+$/.test(p));
  const cap = (s, fb) => {
    const clean = String(s || "").replace(/\d+$/g, "");
    return clean ? clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase() : fb;
  };
  const firstName = cap(parts[0], "Alex");
  const lastName = cap(parts[1], "Miller");
  const year = 1998 + (Math.abs(Number(seed) || local.length) % 6);
  return {
    firstName,
    lastName,
    ...normalizeBirthDateParts(`${year}-05-14`),
  };
}

function stableProfileHash(profileCode = "") {
  const s = String(profileCode || "").trim();
  if (/^\d+$/.test(s)) return Number(s);
  let h = 0;
  for (let i = 0; i < s.length; i += 1) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function extractSheeridEmailVerificationLink(raw = "") {
  const clean = String(raw || "")
    .replace(/&amp;/gi, "&")
    .replace(/&#x3D;/gi, "=")
    .replace(/&#61;/gi, "=");
  const m = clean.match(
    /https:\/\/(?:services|my)\.sheerid\.com\/verify\/[^\s"'<>]*?(?:emailToken|verificationId)=[^\s"'<>]+/i,
  );
  return m?.[0] ? m[0].replace(/[).,;]+$/, "") : "";
}

export function selectStudentIdentityForProfile({
  profileCode = "",
  pageEmail = "",
  biometricItems = [],
  eduRows = [],
  candidateOffset = 0,
} = {}) {
  const cleanCode = String(profileCode || "").trim().padStart(4, "0");
  const normalizedCode = /^\d{4}$/.test(cleanCode) ? cleanCode : "";
  const cleanPageEmail = String(pageEmail || "").trim().toLowerCase();
  const offset = Math.max(0, Number(candidateOffset) || 0);

  const rawFilteredEdus = (Array.isArray(eduRows) ? eduRows : []).filter((row) => {
    const statusLow = String(row?.status || "").trim().toLowerCase();
    if (statusLow && statusLow !== "active") return false;
    if (!String(row?.password || "").trim()) return false;
    if (ALREADY_CLAIMED_ELEVENLABS_EDU_RE.test(String(row?.note || ""))) return false;
    return Boolean(getEduDomainSheeridUniversity(row?.account || ""));
  });

  // Deduplicate by email preferring mailbox-owning services (`Temp Mail` / `Gmail Edu` / `Outlook`)
  const serviceWeight = (svc = "") => {
    const s = String(svc || "").trim().toLowerCase();
    if (s === "temp mail") return 0;
    if (s === "gmail edu") return 1;
    if (s === "outlook" || s === "hotmail") return 2;
    if (s === "gmail") return 3;
    return 10;
  };
  const dedupByEmail = new Map();
  for (const row of rawFilteredEdus) {
    const em = String(row?.account || "").trim().toLowerCase();
    const prev = dedupByEmail.get(em);
    if (!prev || serviceWeight(row?.service) < serviceWeight(prev?.service)) {
      dedupByEmail.set(em, row);
    }
  }
  const rawEligibleEdus = Array.from(dedupByEmail.values());

  if (rawEligibleEdus.length === 0) {
    return {
      ok: false,
      error: "No unused .edu mailboxes found in P0020 twofa_accounts.",
      eligibleEduCount: 0,
      cleanEduCount: 0,
      biometricVaultCount: Array.isArray(biometricItems) ? biometricItems.length : 0,
    };
  }

  // Always rank non-Proofpoint Direct-MX mailboxes before Proofpoint-gated domains (e.g. mail.broward.edu)
  const eligibleEdus = [...rawEligibleEdus].sort((a, b) => {
    const ua = getEduDomainSheeridUniversity(a?.account || "");
    const ub = getEduDomainSheeridUniversity(b?.account || "");
    const pa = ua?.proofpointRisk ? 1 : 0;
    const pb = ub?.proofpointRisk ? 1 : 0;
    if (pa !== pb) return pa - pb;
    const ra = Number(ua?.priorityRank || 50);
    const rb = Number(ub?.priorityRank || 50);
    if (ra !== rb) return ra - rb;
    return String(a?.account || "").localeCompare(String(b?.account || ""));
  });

  const nonProofpointEdus = eligibleEdus.filter((row) => !getEduDomainSheeridUniversity(row?.account || "")?.proofpointRisk);
  const tier1Edus = nonProofpointEdus.filter((row) => Number(getEduDomainSheeridUniversity(row?.account || "")?.priorityRank || 50) <= 2);
  const candidatePool =
    tier1Edus.length > 0 && offset < tier1Edus.length
      ? tier1Edus
      : nonProofpointEdus.length > 0
        ? nonProofpointEdus
        : eligibleEdus;

  const seed = stableProfileHash(normalizedCode || cleanPageEmail || "0");
  const eduIdx = (seed + offset) % candidatePool.length;
  const chosenEdu = candidatePool[eduIdx];
  const university = getEduDomainSheeridUniversity(chosenEdu.account);

  const bioList = Array.isArray(biometricItems)
    ? biometricItems.filter((item) => String(item?.fullName || "").trim())
    : [];
  let matchedBio = null;
  let identitySource = "derived_from_edu_email";

  if (bioList.length > 0) {
    if (offset === 0) {
      matchedBio =
        (normalizedCode
          ? bioList.find((item) => String(item?.code || "").trim().padStart(4, "0") === normalizedCode)
          : null) ||
        (cleanPageEmail
          ? bioList.find((item) =>
              [item?.googleMailAccount, item?.mailRecover, item?.claudeAccount].some(
                (em) => String(em || "").trim().toLowerCase() === cleanPageEmail,
              ),
            )
          : null);
      if (matchedBio) identitySource = "p0020_biometric_profile_match";
    }
    if (!matchedBio) {
      matchedBio = bioList[(seed + offset) % bioList.length];
      identitySource = "p0020_biometric_vault";
    }
  }

  const parsedIdentity = matchedBio
    ? splitBiometricFullNameAscii(matchedBio.fullName, matchedBio.birthDate)
    : deriveStudentIdentityFromEduEmail(chosenEdu.account, seed + offset);

  const chosenEmail = String(chosenEdu.account || "").trim().toLowerCase();
  return {
    ok: true,
    profileCode: normalizedCode,
    eligibleEduCount: eligibleEdus.length,
    cleanEduCount: nonProofpointEdus.length,
    biometricVaultCount: bioList.length,
    selectedIndex: eduIdx,
    candidateOffset: offset,
    student: {
      ...parsedIdentity,
      email: chosenEmail,
      eduPassword: String(chosenEdu.password || ""),
      eduRowId: chosenEdu.id || "",
      eduService: chosenEdu.service || "Temp Mail",
      mailForward: String(chosenEdu.mail_forward || "").trim().toLowerCase(),
      mailRecover: String(chosenEdu.mail_recover || "").trim().toLowerCase(),
      webmailUrl: resolveWebmailForEduDomain(chosenEmail),
      country: university?.country || "US",
      countryName: university?.countryName || "United States",
      schoolId: university?.orgId || null,
      schoolName: university?.orgName || "",
      schoolSearchQuery: university?.schoolSearchQuery || university?.orgName || "",
      mailGateway: university?.mailGateway || "unknown",
      proofpointRisk: Boolean(university?.proofpointRisk),
      identitySource,
      biometricCode: matchedBio?.code ? String(matchedBio.code).padStart(4, "0") : "",
      biometricFullName: matchedBio?.fullName || "",
    },
  };
}

let cachedBiometricSnapshot = { userId: "", at: 0, items: [] };
const BIO_CACHE_TTL_MS = 10 * 60_000;

export async function resolveStudentAssistForTab(
  msg = {},
  { requireSession, resolveProfile, restGet = restGetJson } = {},
) {
  const authCheck = await requireSession();
  const detectedProfile = typeof resolveProfile === "function" ? await resolveProfile() : null;
  if (!authCheck?.ok) {
    return { ...authCheck, detectedProfile };
  }
  const { dataAuth } = authCheck;
  const profileCode = String(msg.browserHint || detectedProfile?.profileCode || detectedProfile?.code || "").trim();
  const cleanCode = /^\d{1,4}$/.test(profileCode) ? profileCode.padStart(4, "0") : "";
  const storageKey = "e0002StudentOffsetsByProfile";

  let nextOffset = 0;
  if (typeof chrome !== "undefined" && chrome?.storage?.local) {
    try {
      const stored = await chrome.storage.local.get([storageKey]);
      const map =
        stored?.[storageKey] && typeof stored[storageKey] === "object" ? { ...stored[storageKey] } : {};
      const keyName = cleanCode || "default";
      const current = Number(map[keyName]) || 0;
      nextOffset = msg.rotate ? current + 1 : current;
      if (msg.rotate) {
        map[keyName] = nextOffset;
        await chrome.storage.local.set({ [storageKey]: map });
      }
    } catch {
      nextOffset = msg.rotate ? 1 : 0;
    }
  } else if (msg.rotate) {
    nextOffset = 1;
  }

  const eduRes = await restGet(
    dataAuth,
    "twofa_accounts?select=id,service,browser,account,password,status,ownership,note,mail_forward,mail_recover&deleted_at=is.null&account=ilike.*.edu*&status=eq.active&limit=100",
    { timeoutMs: 15000 },
  ).catch((err) => ({ ok: false, error: err?.message || String(err), data: [] }));

  if (!eduRes?.ok) {
    return {
      ok: false,
      profileCode: cleanCode,
      detectedProfile,
      error: eduRes?.error || `P0020 .edu query failed (HTTP ${eduRes?.status || 0}).`,
    };
  }

  const userId = String(dataAuth?.user_id || "");
  let biometricItems = [];
  if (
    !msg.forceRefresh &&
    cachedBiometricSnapshot.userId === userId &&
    cachedBiometricSnapshot.items.length > 0 &&
    Date.now() - cachedBiometricSnapshot.at < BIO_CACHE_TTL_MS
  ) {
    biometricItems = cachedBiometricSnapshot.items;
  } else {
    const bioRes = await restGet(
      dataAuth,
      "p0020_owner_vault_snapshots?select=payload&vault_key=eq.biometric_vault&limit=1",
      { timeoutMs: 15000 },
    ).catch(() => ({ ok: false, data: [] }));
    const bioRows = Array.isArray(bioRes?.data) ? bioRes.data : [];
    const rawItems = Array.isArray(bioRows?.[0]?.payload?.items) ? bioRows[0].payload.items : [];
    biometricItems = rawItems.map((it) => ({
      code: it?.code || "",
      fullName: it?.fullName || "",
      birthDate: it?.birthDate || "",
      googleMailAccount: it?.googleMailAccount || "",
      mailRecover: it?.mailRecover || "",
      claudeAccount: it?.claudeAccount || "",
    }));
    if (biometricItems.length > 0) {
      cachedBiometricSnapshot = { userId, at: Date.now(), items: biometricItems };
    }
  }

  const eduRows = Array.isArray(eduRes?.data) ? eduRes.data : [];

  const selection = selectStudentIdentityForProfile({
    profileCode: cleanCode,
    pageEmail: msg.pageEmail || "",
    biometricItems,
    eduRows,
    candidateOffset: nextOffset,
  });

  return {
    ...selection,
    detectedProfile,
  };
}

export async function markEduClaimedInDatabox(
  msg = {},
  { requireSession, restGet = restGetJson, restPatch = restPatchJson } = {},
) {
  const authCheck = await requireSession();
  if (!authCheck?.ok) return authCheck;
  const { dataAuth } = authCheck;
  const eduRowId = String(msg.eduRowId || "").trim();
  const eduService = String(msg.eduService || "").trim();
  if (!eduRowId || !eduService) {
    return { ok: false, error: "eduRowId and eduService are required." };
  }
  const existingRes = await restGet(
    dataAuth,
    `twofa_accounts?select=id,service,note&deleted_at=is.null&id=eq.${encodeURIComponent(eduRowId)}&service=eq.${encodeURIComponent(eduService)}&limit=1`,
    { timeoutMs: 4000 },
  );
  const row = Array.isArray(existingRes?.data) ? existingRes.data[0] : null;
  if (!row?.id) return { ok: false, error: "Target .edu row not found in Data Box." };

  const prevNote = String(row.note || "").trim();
  if (ALREADY_CLAIMED_ELEVENLABS_EDU_RE.test(prevNote)) {
    return { ok: true, alreadyMarked: true, eduRowId };
  }
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yy = String(now.getFullYear()).slice(-2);
  const stamp = `📅 ${dd}/${mm}/${yy} : 🎓 Claimed ElevenLabs Student 3M via E0002 (${msg.profileCode ? `#${msg.profileCode}` : ""}${msg.pageEmail ? ` · ${msg.pageEmail}` : ""})`;
  const nextNote = prevNote ? `${stamp}\n${prevNote}` : stamp;
  const patchRes = await restPatch(
    dataAuth,
    `twofa_accounts?id=eq.${encodeURIComponent(row.id)}&service=eq.${encodeURIComponent(row.service)}`,
    { note: nextNote, updated_at: now.toISOString() },
    { timeoutMs: 5000 },
  );
  return {
    ok: Boolean(patchRes?.ok),
    eduRowId: row.id,
    error: patchRes?.ok ? "" : `patch_http_${patchRes?.status || 0}`,
  };
}
