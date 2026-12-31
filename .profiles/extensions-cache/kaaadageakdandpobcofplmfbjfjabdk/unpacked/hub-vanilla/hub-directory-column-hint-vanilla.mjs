/**
 * Portable directory column header hints — Cookie Bridge route table & Profile Tooltip SSOT.
 * Fan-out: node Tool/scripts/sync-hub-vanilla-e0001.mjs
 */

export const HUB_DIRECTORY_PROFILE_EMOJI = "📡";

/** Short heat legend for Profile column header descriptions (SSOT with hub-directory-profile-hints.ts). */
export const HUB_DIRECTORY_PROFILE_BADGE_HEAT_LEGEND =
  "Badge heat (shared Profile): 1 Green · 2 Amber · 3 Orange · 4 Rose · 5+ Purple";

/** Canonical Stealth browser session statuses (SSOT with hub-directory-profile-hints.ts). */
export const HUB_STEALTH_SESSION_STATUS_OPTIONS = [
  {
    id: "logged_in",
    emoji: "✅",
    label: "Logged in",
    detail: "Active browser session / inbox verified on P0003 Stealth for the stored account",
  },
  {
    id: "not_logged_in",
    emoji: "⏳",
    label: "Pending",
    detail: "Awaiting automated Stealth login, session expired, or active Appeal 2FA (≤ 72h)",
  },
  {
    id: "challenged",
    emoji: "⚠️",
    label: "Challenge",
    detail:
      "Verification or security challenge needed (Email OTP 📩, Captcha 🧩, 2FA Mismatch 🔐, Checkpoint 282 🚨 / 956 🔒)",
  },
  {
    id: "quarantined_sms",
    emoji: "⏭️",
    label: "Skipped",
    detail:
      "Deferred blocker (Checkpoint QR, Appeal > 72h, Phone SMS, Disabled 🚫, Deactivated ⛔) — skipped until a new method",
  },
  {
    id: "running",
    emoji: "🔄",
    label: "Running",
    detail: "Live Stealth check / login in progress (or Account Mismatch signed into another email)",
  },
  {
    id: "unknown",
    emoji: "❓",
    label: "Unknown",
    detail: "No Stealth session check yet — hover the status icon for the latest log",
  },
];

/** SSOT Option legend rows for Stealth session status next to Profile badges. */
export const HUB_DIRECTORY_PROFILE_SESSION_HINT_LINES = HUB_STEALTH_SESSION_STATUS_OPTIONS.map(
  ({ emoji, label, detail }) => ({ emoji, label, detail }),
);

/** SSOT Profile slot pool ranges shared across P0003, P0010, and P0020. */
export const HUB_DIRECTORY_PROFILE_POOL_HINT_LINES = [
  {
    emoji: "👤",
    label: "0001–0020",
    detail: "User-owned primary headed Stealth profiles",
  },
  {
    emoji: "🧰",
    label: "0021–7999",
    detail: "Shared pool profiles (headful or automated login)",
  },
  {
    emoji: "🛡️",
    label: "8000–8999",
    detail: "Customer-owned / delivery profile slots",
  },
  {
    emoji: "👻",
    label: "9000–9999",
    detail: "Headless agent smoke & verification pool",
  },
];

const DEFAULT_PROFILE_INTRO = "Stealth browser Profile code (0001–9999) + live session status.";

/** @param {string} [scopeIntro] */
export function buildHubDirectoryProfileColumnDescription(scopeIntro) {
  const cleanIntro = String(scopeIntro ?? "").trim();
  const base = cleanIntro ? (/[.!?]$/.test(cleanIntro) ? cleanIntro : `${cleanIntro}.`) : DEFAULT_PROFILE_INTRO;
  return `${base} ${HUB_DIRECTORY_PROFILE_BADGE_HEAT_LEGEND}.`;
}

/**
 * @param {{
 *   title?: string,
 *   scopeIntro?: string,
 *   includePoolRanges?: boolean,
 *   includeSessionStatuses?: boolean,
 *   extraLines?: HubDirectoryColumnHintLine[],
 * }} [opts]
 */
export function buildHubDirectoryProfileHintContent(opts = {}) {
  const lines = [
    ...(opts.includePoolRanges ? HUB_DIRECTORY_PROFILE_POOL_HINT_LINES : []),
    ...(opts.includeSessionStatuses === false ? [] : HUB_DIRECTORY_PROFILE_SESSION_HINT_LINES),
    ...(Array.isArray(opts.extraLines) ? opts.extraLines : []),
  ];
  return {
    title: opts.title ?? "Profile",
    description: buildHubDirectoryProfileColumnDescription(opts.scopeIntro),
    lines,
    titleGlyph: { emoji: HUB_DIRECTORY_PROFILE_EMOJI },
  };
}

/** Activity-age dot legend — parity directory-column-hint-helpers HUB_ACTIVITY_AGE_HINT_LINES. */
export const HUB_ACTIVITY_AGE_HINT_LINES = [
  { statusDot: "age-recent", label: "Fresh", detail: "Sort priority 1 — ≤ 1 hour — e.g. just now, 45m ago" },
  { statusDot: "age-aging", label: "Recent", detail: "Sort priority 2 — ≤ 24 hours — e.g. 5h ago" },
  { statusDot: "age-days", label: "1–3 days", detail: "Sort priority 3 — ≤ 3 days — dd/mm/yy date" },
  { statusDot: "age-week", label: "4–7 days", detail: "Sort priority 4 — ≤ 7 days — dd/mm/yy date" },
  { statusDot: "age-stale", label: "Stale", detail: "Sort priority 5 — > 7 days — dd/mm/yy date" },
];

/** @param {string | number | null | undefined} s */
export function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * @typedef {{ label: string, detail?: string, emoji?: string, statusDot?: string, icon?: string, toneClass?: string }} HubDirectoryColumnHintLine
 * @typedef {{ title?: string, description?: string, optionsLabel?: string, lines?: HubDirectoryColumnHintLine[] }} HubDirectoryColumnHintContent
 */

/** Column header `data-icon` keys — SSOT for E0001 routes table thead. */
export const COOKIE_BRIDGE_ROUTE_TABLE_HEADER_ICONS = {
  route: "route",
  cookies: "database",
  user: "user",
  synced: "sync",
  loaded: "download",
  status: "status",
  actions: "bolt",
};

/** Column header emoji stickers — HubTableColumnHeader `headerEmoji` SSOT. */
export const COOKIE_BRIDGE_ROUTE_TABLE_HEADER_EMOJI = {
  route: "🌐",
  actions: "⚡",
  synced: "🔄",
  loaded: "📥",
  status: "🚦",
  user: "👤",
  cookies: "🍪",
};

/** E0001 popup routes table — column header hints (English UI). */
export const COOKIE_BRIDGE_ROUTE_TABLE_COLUMN_HINTS = {
  route: {
    title: "Route",
    description: "Site icon, domain, and route label from Cookie Bridge.",
    lines: [],
  },
  cookies: {
    title: "Cookies",
    description: "Local browser jar and cloud vault reference for this route.",
    lines: [
      { emoji: "🫙", label: "Jar", detail: "Cookies stored in this browser profile" },
      { emoji: "🔐", label: "Vault", detail: "Encrypted cloud snapshot from last Sync" },
    ],
  },
  user: {
    title: "User",
    description: "Route owner email and your last Sync on this route.",
    lines: HUB_ACTIVITY_AGE_HINT_LINES,
  },
  synced: {
    title: "Synced",
    description: "Last time Sync now pushed cookies for this route.",
    lines: HUB_ACTIVITY_AGE_HINT_LINES,
  },
  loaded: {
    title: "Loaded",
    description: "Last time Load cookies applied the vault to the browser.",
    lines: HUB_ACTIVITY_AGE_HINT_LINES,
  },
  status: {
    title: "Status",
    description: "Local jar probe — whether cookies are ready to load.",
    lines: [
      { icon: "scan", toneClass: "hint-tone-ready", label: "Ready", detail: "Awaiting local jar probe" },
      { icon: "check", toneClass: "hint-tone-ok", label: "OK", detail: "Local jar probe passed — cookies present" },
      { icon: "database", toneClass: "hint-tone-empty", label: "0 jar", detail: "No cookies in local jar" },
      { icon: "alertTriangle", toneClass: "hint-tone-error", label: "Error", detail: "Route probe failed" },
    ],
  },
  actions: {
    title: "Actions",
    description: "Sync snapshots the local jar to cloud vault; Load applies vault to browser.",
    lines: [
      { icon: "sync", toneClass: "hint-tone-accent", label: "Sync", detail: "Push local cookies to vault" },
      { icon: "download", toneClass: "hint-tone-accent", label: "Load", detail: "Apply vault cookies to browser" },
    ],
  },
};

const BORLABS_BADGE_INLINE_SVG_12 =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="12" height="12" class="hub-directory-popover__image hub-brand-fallback-badge shrink-0" data-hub-brand-fallback="borlabs-badge" aria-hidden="true"><circle cx="512" cy="512" r="512" fill="#05c9e3"/><path d="M576.04 769.13c-7.73 0-15.52-2.54-22.01-7.78-15.08-12.17-17.44-34.25-5.27-49.33l107.13-132.78L548.7 445.69c-12.13-15.11-9.71-37.19 5.4-49.32 15.11-12.13 37.19-9.71 49.32 5.4l124.86 155.57c10.32 12.85 10.29 31.16-.06 43.99L603.36 756.09c-6.93 8.59-17.08 13.05-27.33 13.05ZM469.9 627.64c15.11-12.13 17.53-34.21 5.4-49.32L368.11 444.77l107.13-132.78c12.17-15.08 9.8-37.17-5.27-49.33-15.08-12.17-37.17-9.81-49.33 5.27L295.78 422.69c-10.35 12.83-10.37 31.13-.06 43.99l124.86 155.57c6.93 8.64 17.11 13.12 27.38 13.12 7.7 0 15.46-2.53 21.94-7.72Z" fill="#fff"/></svg>';

/**
 * @param {HubDirectoryColumnHintLine} line
 * @param {(name: string, className?: string) => string} [renderIcon]
 */
function renderHintLineGlyphHtml(line, renderIcon) {
  const imageSrc = typeof line.imageSrc === "string" ? line.imageSrc.trim() : "";
  if (imageSrc) {
    return `<img class="hub-directory-popover__image" src="${escapeHtml(imageSrc)}" alt="" width="12" height="12" draggable="false" />`;
  }
  if (line.brandIcon) {
    return `<span class="hub-directory-popover__brand" data-brand="${escapeHtml(String(line.brandIcon))}" aria-hidden="true"></span>`;
  }
  if (line.statusDot) {
    return `<span class="hub-users-status-dot hub-users-status-dot--${escapeHtml(line.statusDot)}" aria-hidden="true"></span>`;
  }
  if (line.dotClassName) {
    return `<span class="${escapeHtml(line.dotClassName)}" aria-hidden="true"></span>`;
  }
  if (line.icon && typeof renderIcon === "function") {
    return renderIcon(line.icon, `hub-directory-popover__glyph ui-icon ${line.toneClass ?? ""}`.trim());
  }
  if (line.emoji && line.emoji.trim() !== "⭕") {
    return `<span class="hub-directory-popover__emoji">${escapeHtml(line.emoji)}</span>`;
  }
  return BORLABS_BADGE_INLINE_SVG_12;
}

/**
 * @param {HubDirectoryColumnHintContent} content
 * @param {(name: string, className?: string) => string} [renderIcon]
 */
export function renderDirectoryColumnHintPopoverHtml(content, renderIcon) {
  const lines = Array.isArray(content?.lines) ? content.lines : [];
  const titleHtml = content?.title
    ? `<p class="hub-directory-popover__title">${escapeHtml(content.title)}</p>`
    : "";
  const descHtml = content?.description
    ? `<p class="hub-directory-popover__desc">${escapeHtml(content.description)}</p>`
    : "";
  const sectionHtml =
    lines.length > 0
      ? `<p class="hub-directory-popover__heading hub-directory-popover__heading--section"><span class="hub-directory-popover__heading-text">${escapeHtml(content?.optionsLabel ?? "Option")}</span></p>`
      : "";
  const listHtml = lines.length
    ? `<ul class="hub-directory-popover__list">${lines
        .map((rawLine) => {
          const line =
            typeof rawLine === "string"
              ? { label: rawLine }
              : rawLine && typeof rawLine === "object"
                ? rawLine
                : { label: "" };
          const baseLabel = line.label != null ? String(line.label) : "";
          const text = line.detail ? `${baseLabel} · ${line.detail}` : baseLabel;
          return `<li class="hub-directory-popover__row"><span class="hub-directory-popover__icon" aria-hidden="true">${renderHintLineGlyphHtml(line, renderIcon)}</span><span class="hub-directory-popover__line">${escapeHtml(text)}</span></li>`;
        })
        .join("")}</ul>`
    : "";
  return `${titleHtml}${descHtml}${sectionHtml}${listHtml}`;
}

/**
 * Portal dark-slate cell value popover HTML — matches React `HubDirectoryValuePopover`.
 * @param {string} title
 * @param {string} body
 */
export function renderDirectoryValuePopoverHtml(title = "", body = "") {
  const cleanTitle = String(title || "").trim();
  const cleanBody = String(body || "").trim();
  if (!cleanTitle && !cleanBody) return "";
  const titleHtml = cleanTitle
    ? `<p class="hub-directory-popover__title">${escapeHtml(cleanTitle)}</p>`
    : "";
  const bodyHtml = cleanBody
    ? `<p class="hub-directory-popover__body">${escapeHtml(cleanBody)}</p>`
    : "";
  return `${titleHtml}${bodyHtml}`;
}
