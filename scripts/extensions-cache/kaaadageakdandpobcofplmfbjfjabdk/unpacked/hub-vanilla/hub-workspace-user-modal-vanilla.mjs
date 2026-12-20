/**
 * Unified HubFullUserAccountModal Vanilla SSOT — single source of truth for all tools & extensions.
 * Fan-out: node Tool/scripts/sync-hub-vanilla-e0001.mjs
 */

import {
  normalizeWorkspaceRoleKey,
  ROLE_ICON_META,
  WORKSPACE_ROLE_LABEL,
} from "./hub-workspace-role-vanilla.mjs";

const TECH_EMAIL_RE = /@(?:auth\.infi\.internal|infix1\.io\.vn|id\.hub\.x1z10\.local)$/i;

function isTechEmail(email) {
  return TECH_EMAIL_RE.test(String(email ?? "").trim());
}

function hubDisplayEmail({ contactEmail, profileEmail, authEmail } = {}) {
  for (const cand of [contactEmail, profileEmail, authEmail]) {
    const v = String(cand ?? "").trim();
    if (v && !isTechEmail(v)) return v;
  }
  return "";
}

function hubWorkspaceIdentityLabel({ loginId, contactEmail, profileEmail, authEmail } = {}) {
  const id = String(loginId ?? "").trim();
  if (id) return id;
  const real = hubDisplayEmail({ contactEmail, profileEmail, authEmail });
  if (real.includes("@")) return real.split("@")[0] || "";
  return real;
}

const HUB_USER_ACCOUNT_TOC = [
  { id: "hub-user-credentials", label: "Credentials" },
  { id: "hub-user-identity", label: "Identity" },
  { id: "hub-user-status", label: "Status" },
  { id: "hub-user-note", label: "Note" },
  { id: "hub-user-log", label: "Log" },
];

const SCROLL_ROOT = ".hub-workspace-user-modal .hub-account-detail-modal__main-scroll";

const ROLE_LABEL = WORKSPACE_ROLE_LABEL;

const DEFAULT_NOTE =
  "Workspace data syncs per signed-in user on the Home Server data API. Role syncs from Tool Hub when signed in.";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function hubZaloValueFromPhone(zalo, phone) {
  const z = String(zalo ?? "").trim();
  return z || String(phone ?? "").trim();
}

function hubContactChannelHref(channel, value) {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (channel === "phone") {
    const cleaned = raw.replace(/[^\d+]/g, "");
    return cleaned.length >= 7 ? `tel:${cleaned}` : null;
  }
  if (channel === "zalo") {
    const digits = raw.replace(/[^\d]/g, "");
    return digits.length >= 9 && digits.length <= 15 ? `https://zalo.me/${digits}` : null;
  }
  if (channel === "tele") {
    const handle = raw.replace(/^@/, "");
    return /^[a-zA-Z0-9_]{5,}$/.test(handle) ? `https://t.me/${handle}` : null;
  }
  if (channel === "meta") {
    return /^[a-zA-Z0-9._-]{3,}$/.test(raw) ? `https://m.me/${raw}` : null;
  }
  return null;
}

function formatHubTimestampDateOnly(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const yy = String(d.getFullYear() % 100).padStart(2, "0");
  return `${dd}/${mo}/${yy}`;
}

function hubActivityAgeMeta(value, now = Date.now()) {
  if (!value) return null;
  const ms = typeof value === "number" ? value : Date.parse(value);
  if (!Number.isFinite(ms) || ms <= 0) return null;
  if (ms > now) return { label: "Just now", hubTone: "age-recent" };
  const age = now - ms;
  let hubTone = "age-stale";
  if (age <= HOUR_MS) hubTone = "age-recent";
  else if (age <= DAY_MS) hubTone = "age-aging";
  else if (age <= 3 * DAY_MS) hubTone = "age-days";
  else if (age <= 7 * DAY_MS) hubTone = "age-week";
  if (age <= DAY_MS) {
    const sec = Math.floor(age / 1000);
    if (sec < 60) return { label: "Just now", hubTone };
    const min = Math.floor(sec / 60);
    if (min < 60) return { label: `${min}m ago`, hubTone };
    const hr = Math.floor(min / 60);
    return { label: `${hr}h ago`, hubTone };
  }
  return { label: formatHubTimestampDateOnly(ms), hubTone };
}

const EMPTY_PLACEHOLDERS = {
  username: "—",
  email: "you@company.com",
  password: "New password (min 6 characters)",
  "display-name": "Display name",
  phone: "Phone number",
  zalo: "Uses Phone when empty",
  tele: "Telegram ID or @handle",
  meta: "Messenger ID or handle",
};

/**
 * English relative time — parity packages/hub-ui/src/lib/format-hub-relative-time.ts
 * @param {number|string|null|undefined} value
 */
export function formatHubRelativeTime(value, now = Date.now()) {
  if (!value) return "—";
  const ts = typeof value === "number" ? value : Date.parse(value);
  if (!Number.isFinite(ts)) return "—";
  const diff = now - ts;
  if (diff < 45_000) return "Just now";
  const min = Math.floor(diff / 60_000);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d ago`;
  const week = Math.floor(day / 7);
  if (week < 5) return `${week}w ago`;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  }).format(new Date(ts));
}

/** parity hub-ui hubCopyBadgeDisplayLabel */
export function hubCopyBadgeDisplayLabel(value, label) {
  if (label) return label;
  const v = String(value || "");
  return v.length > 10 ? `${v.slice(0, 8)}…` : v || "—";
}

function looksLikeEmail(value) {
  return String(value || "").includes("@");
}

function emailLocalPart(email) {
  const e = String(email || "").trim();
  if (!e.includes("@")) return e;
  return e.split("@")[0] || e;
}

function workspaceUserInitials(displayName, loginId) {
  const name = String(displayName || "").trim();
  const words = name.split(/\s+/).filter((part) => /[A-Za-zÀ-ỹ]/.test(part));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (name.length >= 2 && !looksLikeEmail(name)) return name.slice(0, 2).toUpperCase();
  const login = String(loginId || emailLocalPart(name) || "U");
  return login.slice(0, 2).toUpperCase() || "U";
}

function setClickText(id, value, emptyText) {
  const el = document.getElementById(id);
  if (!el) return;
  const shown = String(value || "").trim();
  const empty = !shown;
  el.textContent = empty ? emptyText || "—" : shown;
  el.classList.toggle("hub-adm-click-edit__text--empty", empty);
}

function renderActivityTimestampHtml(value) {
  const meta = hubActivityAgeMeta(value);
  if (!meta) return "—";
  const safeLabel = String(meta.label).replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<span class="hub-adm-plain-time"><span class="hub-users-status"><span class="hub-users-status-dot hub-users-status-dot--${meta.hubTone}" aria-hidden="true"></span><span>${safeLabel}</span></span></span>`;
}

function updateContactOpenLink(channel, value) {
  const link = document.getElementById(`user-field-${channel}-open`);
  if (!link) return;
  const href = hubContactChannelHref(channel, value);
  if (!href) {
    link.hidden = true;
    link.removeAttribute("href");
    return;
  }
  link.setAttribute("href", href);
  link.hidden = false;
}

function readEditableFieldValue(id) {
  const el = document.getElementById(id);
  if (!el || el.classList.contains("hub-adm-click-edit__text--empty")) return "";
  return String(el.textContent || "").trim();
}

/**
 * @param {object} data
 */
export function populateHubWorkspaceUserModal(data) {
  const titleEl = document.getElementById("hub-workspace-user-modal-title");
  const loginEl = document.getElementById("hub-workspace-user-username");
  const avatarEl = document.getElementById("hub-workspace-user-avatar");
  const rawEmail = String(data?.userEmail || "").trim();
  const email = hubDisplayEmail({
    contactEmail: data?.userEmailLabel,
    authEmail: rawEmail,
  });
  const loginId =
    hubWorkspaceIdentityLabel({
      loginId: data?.userLoginId,
      contactEmail: email,
      authEmail: rawEmail,
    }) || "";
  const fullName = String(data?.userFullName || "").trim();
  const displayLabel = String(data?.userDisplayLabel || "").trim();
  const safeDisplayLabel =
    displayLabel && !looksLikeEmail(displayLabel) && displayLabel !== loginId ? displayLabel : "";
  const headerName =
    loginId ||
    fullName ||
    safeDisplayLabel ||
    email ||
    "User";
  const initials = workspaceUserInitials(fullName || safeDisplayLabel || headerName, loginId);
  const avatarUrl = String(data?.userAvatarUrl || "").trim();
  const roleKey = normalizeWorkspaceRoleKey(data?.userRole);
  const renderIcon = data?.renderIconHtml;
  const userId = String(data?.userId || "").trim();

  if (titleEl) titleEl.textContent = headerName;
  if (loginEl) {
    const showLoginSub = Boolean(loginId) && loginId.toLowerCase() !== headerName.toLowerCase();
    loginEl.textContent = showLoginSub ? loginId : "";
    loginEl.hidden = !showLoginSub;
  }
  if (avatarEl) {
    avatarEl.className = "user-access-modal__avatar hub-workspace-user-avatar";
    avatarEl.textContent = "";
    if (avatarUrl) {
      const img = document.createElement("img");
      img.className = "hub-workspace-user-avatar__img";
      img.src = avatarUrl;
      img.alt = "";
      img.addEventListener("error", () => {
        avatarEl.textContent = initials;
      });
      avatarEl.appendChild(img);
    } else {
      avatarEl.textContent = initials;
    }
  }

  const phoneVal = String(data?.userPhone || "").trim();
  const zaloVal = hubZaloValueFromPhone(data?.userZalo, phoneVal);
  const teleVal = String(data?.userTelegram || "").trim();
  const metaVal = String(data?.userMeta || "").trim();

  setClickText("user-field-username", loginId, EMPTY_PLACEHOLDERS.username);
  setClickText("user-field-email", email, EMPTY_PLACEHOLDERS.email);
  setClickText("user-field-password", "", EMPTY_PLACEHOLDERS.password);
  const modalRoot = document.getElementById("user-modal");
  if (modalRoot) delete modalRoot.dataset.pendingPassword;
  const saveBtn = document.getElementById("user-modal-save");
  if (saveBtn) {
    saveBtn.setAttribute("disabled", "");
    saveBtn.classList.add("hub-tool-detail-modal__confirm--disabled");
  }
  setClickText("user-field-display-name", fullName || (looksLikeEmail(displayLabel) ? "" : displayLabel), EMPTY_PLACEHOLDERS["display-name"]);
  setClickText("user-field-phone", phoneVal, EMPTY_PLACEHOLDERS.phone);
  setClickText("user-field-zalo", zaloVal, EMPTY_PLACEHOLDERS.zalo);
  setClickText("user-field-tele", teleVal, EMPTY_PLACEHOLDERS.tele);
  setClickText("user-field-meta", metaVal, EMPTY_PLACEHOLDERS.meta);

  updateContactOpenLink("phone", phoneVal);
  updateContactOpenLink("zalo", zaloVal);
  updateContactOpenLink("tele", teleVal);
  updateContactOpenLink("meta", metaVal);

  const createdEl = document.getElementById("user-field-created");
  const lastEl = document.getElementById("user-field-last-sign-in");
  if (createdEl) createdEl.innerHTML = renderActivityTimestampHtml(data?.userCreatedAt);
  if (lastEl) lastEl.innerHTML = renderActivityTimestampHtml(data?.userLastSignInAt);

  const vaultBtn = document.getElementById("user-field-user-id");
  const vaultLabel = document.getElementById("user-field-user-id-label");
  if (vaultBtn) vaultBtn.dataset.hubCopyValue = userId;
  if (vaultLabel) vaultLabel.textContent = userId ? hubCopyBadgeDisplayLabel(userId) : "—";

  const roleEl = document.getElementById("user-field-role");
  if (roleEl) roleEl.textContent = ROLE_LABEL[roleKey] || "User";

  const noteEl = document.getElementById("user-field-note");
  if (noteEl) noteEl.textContent = String(data?.workspaceNote || DEFAULT_NOTE).trim() || DEFAULT_NOTE;

  const noteRail = document.getElementById("user-field-note-rail");
  if (noteRail && data?.userNotes != null) noteRail.value = String(data.userNotes);

  paintModalChromeIcons(renderIcon);
}

function paintModalChromeIcons(renderIcon) {
  if (typeof renderIcon !== "function") return;
  const modal = document.getElementById("user-modal");
  if (!modal) return;
  const selectors = [
    ".hub-users-th-icon[data-icon]",
    ".hub-toc-nav__icon[data-icon]",
    ".hub-tool-detail-panel__head-icon[data-icon]",
    ".hub-tool-detail-rail__head-icon[data-icon]",
    ".hub-search-field__glyph[data-icon]",
    ".hub-copy-badge__icon[data-icon]",
    ".hub-adm-trailing-action[data-icon]",
    ".hub-tool-detail-modal__footer [data-icon]",
  ];
  for (const el of modal.querySelectorAll(selectors.join(","))) {
    const name = el.getAttribute("data-icon");
    if (!name) continue;
    const preferSvg =
      el.classList.contains("hub-adm-trailing-action") ||
      el.classList.contains("hub-copy-badge__icon") ||
      el.classList.contains("hub-search-field__glyph");
    el.innerHTML = renderIcon(name, "ui-icon", { preferSvg });
  }
}

function bindTocNav(modalEl) {
  const scrollRoot = modalEl?.querySelector(".hub-account-detail-modal__main-scroll");
  const items = modalEl?.querySelectorAll(".hub-toc-nav__item[data-section]") ?? [];
  for (const item of items) {
    item.addEventListener("click", () => {
      const id = item.getAttribute("data-section");
      const target = id ? modalEl.querySelector(`#${id}`) : null;
      if (target && scrollRoot) {
        const top = target.offsetTop - scrollRoot.offsetTop;
        scrollRoot.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      } else if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      for (const el of items) el.classList.toggle("is-active", el === item);
    });
  }
}

function startClickEdit(btn) {
  const field = btn.getAttribute("data-adm-field");
  const text = btn.querySelector(".hub-adm-click-edit__text");
  if (!field || !text || btn.querySelector("input")) return;
  const modalRoot = btn.closest("#user-modal");
  const empty = text.classList.contains("hub-adm-click-edit__text--empty");
  const current =
    field === "password"
      ? modalRoot?.dataset?.pendingPassword || ""
      : empty
        ? ""
        : text.textContent || "";
  const input = document.createElement("input");
  input.className = "field auth-gate-field hub-adm-click-edit__input";
  input.value = current;
  input.placeholder = EMPTY_PLACEHOLDERS[field] || "—";
  if (field === "password") input.type = "password";
  if (field === "email") input.inputMode = "email";
  if (field === "phone") input.inputMode = "tel";
  const valueWrap = btn.parentElement;
  if (!valueWrap) return;
  valueWrap.classList.add("hub-adm-inline-field__value--editing");
  const aria = btn.getAttribute("aria-label") || `Edit ${field}`;
  const textId = text.id;
  btn.replaceWith(input);
  input.focus();
  const finish = () => {
    const next = input.value;
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "hub-adm-click-edit";
    nextBtn.setAttribute("aria-label", aria);
    nextBtn.setAttribute("data-adm-field", field);
    const span = document.createElement("span");
    span.id = textId;
    span.className = "hub-adm-click-edit__text hub-adm-detail-value-text";
    const shown = next.trim();
    if (field === "password" && modalRoot) {
      if (shown) modalRoot.dataset.pendingPassword = shown;
      else delete modalRoot.dataset.pendingPassword;
    }
    span.textContent =
      field === "password" && shown
        ? "••••••••"
        : shown || EMPTY_PLACEHOLDERS[field] || "—";
    span.classList.toggle("hub-adm-click-edit__text--empty", !shown);
    nextBtn.appendChild(span);
    input.replaceWith(nextBtn);
    valueWrap.classList.remove("hub-adm-inline-field__value--editing");
    if (field === "phone" || field === "zalo" || field === "tele" || field === "meta") {
      updateContactOpenLink(field, shown);
    }
    if (field === "phone" && !readEditableFieldValue("user-field-zalo")) {
      const nextZalo = hubZaloValueFromPhone("", shown);
      setClickText("user-field-zalo", nextZalo, EMPTY_PLACEHOLDERS.zalo);
      updateContactOpenLink("zalo", nextZalo);
    }
    document.getElementById("user-modal-save")?.removeAttribute("disabled");
    document.getElementById("user-modal-save")?.classList.remove("hub-tool-detail-modal__confirm--disabled");
  };
  input.addEventListener("blur", finish);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      input.blur();
    }
  });
}

function bindClickEdit(modalEl) {
  if (!modalEl || modalEl.dataset.clickEditBound === "1") return;
  modalEl.dataset.clickEditBound = "1";
  modalEl.addEventListener("click", (event) => {
    const btn = event.target.closest?.(".hub-adm-click-edit[data-adm-field]");
    if (!btn || !modalEl.contains(btn)) return;
    startClickEdit(btn);
  });
}

function bindVaultCopy(modalEl) {
  const btn = modalEl?.querySelector("#user-field-user-id");
  if (!btn || btn.dataset.bound === "1") return;
  btn.dataset.bound = "1";
  btn.addEventListener("click", async () => {
    const value = btn.dataset.hubCopyValue || "";
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* ignore */
    }
  });
}

export const HUB_WORKSPACE_USER_MODAL_INNER_HTML = `
      <div class="hub-modal-frame">
        <button type="button" id="user-modal-close" class="hub-modal-close" aria-label="Close user modal">×</button>
        <div class="modal-shell modal-shell--tool-detail hub-tool-detail-modal hub-account-detail-modal twofa-account-detail-modal" role="dialog" aria-modal="true" aria-labelledby="hub-workspace-user-modal-title">
          <header class="user-access-modal__header">
            <div class="user-access-modal__header-main">
              <span id="hub-workspace-user-avatar" class="user-access-modal__avatar hub-workspace-user-avatar" aria-hidden="true">U</span>
              <h2 id="hub-workspace-user-modal-title" class="user-access-modal__header-name">User</h2>
              <span id="hub-workspace-user-username" class="user-access-modal__header-login">—</span>
            </div>
            <div class="user-access-modal__header-center">
              <div class="hub-adm-note-search-wrap hub-adm-note-search-wrap--header">
                <div class="hub-adm-note-search hub-adm-note-search--header" role="search" aria-label="Search account details">
                  <div class="hub-adm-note-search__field hub-search-field">
                    <span class="hub-search-field__glyph" data-icon="search" aria-hidden="true"></span>
                    <input id="user-modal-search" class="field" type="search" placeholder="Search credentials, note, log…" aria-label="Search account details" data-hub-modal-search />
                  </div>
                </div>
              </div>
            </div>
          </header>
          <div class="hub-tool-detail-modal__body-frame">
            <div class="hub-tool-detail-modal__body">
              <div class="hub-tool-detail-modal__layout">
                <aside class="hub-tool-detail-modal__toc">
                  <aside class="hub-tool-detail-rail hub-crm-detail-toc-rail" aria-label="Sections">
                    <div class="hub-tool-detail-rail__head hub-adm-type-nav">
                      <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">🧭</span><span class="hub-users-th-text">Navigate</span></span>
                    </div>
                    <div class="hub-tool-detail-rail__body">
                      <nav class="hub-toc-nav" aria-label="User account sections">
                        <button type="button" class="hub-toc-nav__item is-active" data-section="hub-user-credentials">
                          <span class="hub-toc-nav__label"><span class="hub-toc-nav__emoji" aria-hidden="true">🔐</span><span>Credentials</span></span>
                        </button>
                        <button type="button" class="hub-toc-nav__item" data-section="hub-user-identity">
                          <span class="hub-toc-nav__label"><span class="hub-toc-nav__emoji" aria-hidden="true">👤</span><span>Identity</span></span>
                        </button>
                        <button type="button" class="hub-toc-nav__item" data-section="hub-user-status">
                          <span class="hub-toc-nav__label"><span class="hub-toc-nav__emoji" aria-hidden="true">🚦</span><span>Status</span></span>
                        </button>
                        <button type="button" class="hub-toc-nav__item" data-section="hub-user-note">
                          <span class="hub-toc-nav__label"><span class="hub-toc-nav__emoji" aria-hidden="true">📝</span><span>Note</span></span>
                        </button>
                        <button type="button" class="hub-toc-nav__item" data-section="hub-user-log">
                          <span class="hub-toc-nav__label"><span class="hub-toc-nav__emoji" aria-hidden="true">📋</span><span>Log</span></span>
                        </button>
                      </nav>
                    </div>
                  </aside>
                </aside>
                <div class="hub-tool-detail-modal__content">
                  <div class="hub-tool-detail-modal__scroll">
                    <div class="hub-tool-detail-modal__scroll-inner">
                      <div class="hub-account-detail-modal__body hub-tool-detail-split__body hub-account-detail-modal__content-root twofa-account-detail-modal__frame">
                        <div class="hub-account-detail-modal__split hub-tool-detail-split">
                          <section id="hub-user-account" class="hub-tool-detail-panel hub-tool-detail-panel--grow" aria-label="Account">
                            <div class="hub-tool-detail-panel__head hub-adm-type-nav">
                              <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">👤</span><span class="hub-users-th-text">Account</span></span>
                            </div>
                            <div class="hub-tool-detail-panel__body hub-account-detail-modal__main-scroll hub-scrollbar hub-split-scroll hub-split-scroll--panel">
                              <div class="hub-adm-credentials-stack">
                                <div class="hub-adm-section-block hub-adm-section-block--record hub-adm-record-meta-row">
                                  <div class="hub-adm-section-block__rows">
                                    <div class="hub-adm-form-row hub-adm-form-row--3 hub-adm-form-row--aligned hub-adm-meta-row">
                                      <div class="hub-adm-inline-field hub-adm-inline-field--readonly">
                                        <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                          <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">📅</span><span class="hub-users-th-text">Created</span></span>
                                        </span>
                                        <div class="hub-adm-inline-field__value">
                                          <span id="user-field-created" class="hub-adm-readonly-value hub-adm-readonly-value--inline">—</span>
                                        </div>
                                      </div>
                                      <div class="hub-adm-inline-field hub-adm-inline-field--readonly">
                                        <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                          <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">🔄</span><span class="hub-users-th-text">Last active</span></span>
                                        </span>
                                        <div class="hub-adm-inline-field__value">
                                          <span id="user-field-last-sign-in" class="hub-adm-readonly-value hub-adm-readonly-value--inline">—</span>
                                        </div>
                                      </div>
                                      <div class="hub-adm-inline-field hub-adm-inline-field--readonly">
                                        <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                          <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">🆔</span><span class="hub-users-th-text">Vault ID</span></span>
                                        </span>
                                        <div class="hub-adm-inline-field__value">
                                          <button type="button" id="user-field-user-id" class="hub-copy-badge hub-copy-badge--full hub-adm-type-mono" title="Copy vault row ID" data-hub-copy-value="">
                                            <span class="hub-copy-badge__icon" data-icon="fingerprint" aria-hidden="true"></span>
                                            <span id="user-field-user-id-label" class="hub-copy-badge__label">—</span>
                                            <span class="hub-copy-badge__icon" data-icon="copy" aria-hidden="true"></span>
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                                <section id="hub-user-credentials" class="hub-adm-section">
                                  <div class="hub-adm-section-block">
                                    <div class="hub-adm-section-label">
                                      <span class="hub-adm-section-label__inner hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                        <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">🔐</span><span class="hub-users-th-text">Credentials</span></span>
                                      </span>
                                    </div>
                                    <div class="hub-adm-section-block__rows">
                                      <div class="hub-adm-form-row hub-adm-form-row--aligned">
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly hub-adm-inline-field--click-edit">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">👤</span><span class="hub-users-th-text">Username</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <button type="button" class="hub-adm-click-edit" aria-label="Edit Username" data-adm-field="username">
                                              <span id="user-field-username" class="hub-adm-click-edit__text hub-adm-detail-value-text hub-adm-click-edit__text--empty">—</span>
                                            </button>
                                          </div>
                                        </div>
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly hub-adm-inline-field--click-edit">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">📧</span><span class="hub-users-th-text">Email</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <button type="button" class="hub-adm-click-edit" aria-label="Edit Email" data-adm-field="email">
                                              <span id="user-field-email" class="hub-adm-click-edit__text hub-adm-detail-value-text hub-adm-click-edit__text--empty">—</span>
                                            </button>
                                          </div>
                                        </div>
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly hub-adm-inline-field--click-edit">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">🔑</span><span class="hub-users-th-text">Password</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <button type="button" class="hub-adm-click-edit" aria-label="Edit Password" data-adm-field="password">
                                              <span id="user-field-password" class="hub-adm-click-edit__text hub-adm-detail-value-text hub-adm-click-edit__text--empty">New password (min 6 characters)</span>
                                            </button>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </section>
                                <section id="hub-user-identity" class="hub-adm-section">
                                  <div class="hub-adm-section-block hub-adm-section-block--identity">
                                    <div class="hub-adm-section-label">
                                      <span class="hub-adm-section-label__inner hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                        <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">👤</span><span class="hub-users-th-text">Identity</span></span>
                                      </span>
                                    </div>
                                    <div class="hub-adm-section-block__rows">
                                      <div class="hub-adm-form-row hub-adm-form-row--aligned">
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly hub-adm-inline-field--click-edit">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">🏷️</span><span class="hub-users-th-text">Display name</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <button type="button" class="hub-adm-click-edit" aria-label="Edit Display name" data-adm-field="display-name">
                                              <span id="user-field-display-name" class="hub-adm-click-edit__text hub-adm-detail-value-text hub-adm-click-edit__text--empty">—</span>
                                            </button>
                                          </div>
                                        </div>
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly hub-adm-inline-field--click-edit">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">📞</span><span class="hub-users-th-text">Phone</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <button type="button" class="hub-adm-click-edit" aria-label="Edit Phone" data-adm-field="phone">
                                              <span id="user-field-phone" class="hub-adm-click-edit__text hub-adm-detail-value-text hub-adm-click-edit__text--empty">—</span>
                                            </button>
                                            <a id="user-field-phone-open" class="hub-adm-trailing-action hub-adm-detail-field-copy" data-icon="phone" title="Call" aria-label="Call" hidden></a>
                                          </div>
                                        </div>
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">🛡️</span><span class="hub-users-th-text">Role</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <span class="hub-adm-readonly-value hub-adm-readonly-value--static">
                                              <span id="user-field-role">User</span>
                                            </span>
                                          </div>
                                        </div>
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly hub-adm-inline-field--click-edit">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><img class="hub-users-th-brand-icon" src="assets/brand-icons/zalo.png" alt="" aria-hidden="true" /><span class="hub-users-th-text">Zalo</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <button type="button" class="hub-adm-click-edit" aria-label="Edit Zalo" data-adm-field="zalo">
                                              <span id="user-field-zalo" class="hub-adm-click-edit__text hub-adm-detail-value-text hub-adm-click-edit__text--empty">Uses Phone when empty</span>
                                            </button>
                                            <a id="user-field-zalo-open" class="hub-adm-trailing-action hub-adm-detail-field-copy" data-icon="external" title="Open Zalo" aria-label="Open Zalo" target="_blank" rel="noreferrer" hidden></a>
                                          </div>
                                        </div>
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly hub-adm-inline-field--click-edit">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><img class="hub-users-th-brand-icon" src="assets/brand-icons/telegram-web.png" alt="" aria-hidden="true" /><span class="hub-users-th-text">Tele</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <button type="button" class="hub-adm-click-edit" aria-label="Edit Tele" data-adm-field="tele">
                                              <span id="user-field-tele" class="hub-adm-click-edit__text hub-adm-detail-value-text hub-adm-click-edit__text--empty">Telegram ID or @handle</span>
                                            </button>
                                            <a id="user-field-tele-open" class="hub-adm-trailing-action hub-adm-detail-field-copy" data-icon="external" title="Open Tele" aria-label="Open Tele" target="_blank" rel="noreferrer" hidden></a>
                                          </div>
                                        </div>
                                        <div class="hub-adm-inline-field hub-adm-inline-field--readonly hub-adm-inline-field--click-edit">
                                          <span class="hub-adm-inline-field__label hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                            <span class="hub-users-th-heading"><img class="hub-users-th-brand-icon" src="assets/brand-icons/facebook.png" alt="" aria-hidden="true" /><span class="hub-users-th-text">Meta</span></span>
                                          </span>
                                          <div class="hub-adm-inline-field__value">
                                            <button type="button" class="hub-adm-click-edit" aria-label="Edit Meta" data-adm-field="meta">
                                              <span id="user-field-meta" class="hub-adm-click-edit__text hub-adm-detail-value-text hub-adm-click-edit__text--empty">Messenger ID or handle</span>
                                            </button>
                                            <a id="user-field-meta-open" class="hub-adm-trailing-action hub-adm-detail-field-copy" data-icon="external" title="Open Meta" aria-label="Open Meta" target="_blank" rel="noreferrer" hidden></a>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </section>
                                <section id="hub-user-status" class="hub-adm-section">
                                  <div class="hub-adm-section-block hub-adm-section-block--status">
                                    <div class="hub-adm-section-label">
                                      <span class="hub-adm-section-label__inner hub-users-th-label hub-users-th-label--start hub-inline-gap-name">
                                        <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">🚦</span><span class="hub-users-th-text">Status</span></span>
                                      </span>
                                    </div>
                                    <div class="hub-adm-section-block__rows">
                                      <p id="user-field-note" class="hub-user-status-copy">Workspace data syncs per signed-in user on the Home Server data API. Role syncs from Tool Hub when signed in.</p>
                                    </div>
                                  </div>
                                </section>
                              </div>
                            </div>
                          </section>
                          <div class="hub-account-detail-modal__rail">
                            <aside id="hub-user-note" class="hub-tool-detail-rail twofa-adm-rail--note hub-adm-rail--note" aria-label="Note">
                              <div class="hub-tool-detail-rail__head hub-adm-type-nav">
                                <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">📝</span><span class="hub-users-th-text">Note</span></span>
                              </div>
                              <div class="hub-tool-detail-rail__body">
                                <textarea id="user-field-note-rail" class="field auth-gate-field hub-adm-note-textarea hub-scrollbar" placeholder="Optional notes…"></textarea>
                              </div>
                            </aside>
                            <aside id="hub-user-log" class="hub-tool-detail-rail twofa-adm-rail--log hub-adm-rail--log" aria-label="Log">
                              <div class="hub-tool-detail-rail__head hub-adm-type-nav">
                                <span class="hub-users-th-heading"><span class="hub-users-th-emoji" aria-hidden="true">📋</span><span class="hub-users-th-text">Log</span></span>
                              </div>
                              <div class="hub-tool-detail-rail__body hub-tool-detail-rail__body--scroll hub-scrollbar">
                                <p id="user-modal-log-empty" class="hub-adm-muted">No activity for this account yet.</p>
                                <ol id="user-modal-log-list" class="twofa-adm-log-list" hidden></ol>
                              </div>
                            </aside>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <footer class="hub-tool-detail-modal__footer">
            <div class="hub-tool-detail-modal__footer-inner">
              <div class="hub-tool-detail-modal__footer-bar">
                <div class="hub-tool-detail-modal__footer-main">
                  <button type="button" id="user-modal-save" class="hub-tool-detail-modal__confirm hub-tool-detail-modal__confirm--disabled" disabled title="Edit profile fields or password">
                    <span data-icon="save" aria-hidden="true"></span>
                    <span>Save</span>
                  </button>
                  <button type="button" id="user-modal-logout" class="hub-tool-detail-modal__confirm hub-tool-detail-modal__confirm--danger">
                    <span data-icon="logout" aria-hidden="true"></span>
                    <span>Sign Out</span>
                  </button>
                  <button type="button" id="user-modal-footer-close" class="hub-tool-detail-modal__secondary">
                    <span data-icon="x" aria-hidden="true"></span>
                    <span>Close</span>
                  </button>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </div>`;

export function mountHubWorkspaceUserModal(modalEl) {
  if (!modalEl) return;
  if (!modalEl.querySelector(".hub-modal-frame")) {
    modalEl.innerHTML = HUB_WORKSPACE_USER_MODAL_INNER_HTML;
  }
}

export function bindHubWorkspaceUserModal({ modalEl, onClose, onSignOut, onRefresh, onSave }) {
  if (!modalEl) return;
  mountHubWorkspaceUserModal(modalEl);
  bindTocNav(modalEl);
  bindClickEdit(modalEl);
  bindVaultCopy(modalEl);
  modalEl.querySelector(".hub-modal-close")?.addEventListener("click", () => onClose?.());
  modalEl.querySelector("#user-modal-footer-close")?.addEventListener("click", () => onClose?.());
  modalEl.querySelector("#user-modal-refresh")?.addEventListener("click", () => onRefresh?.());
  modalEl.querySelector("#user-modal-logout")?.addEventListener("click", () => onSignOut?.());
  modalEl.querySelector("#user-field-note-rail")?.addEventListener("input", () => {
    document.getElementById("user-modal-save")?.removeAttribute("disabled");
    document.getElementById("user-modal-save")?.classList.remove("hub-tool-detail-modal__confirm--disabled");
  });
  modalEl.querySelector("#user-modal-save")?.addEventListener("click", () => {
    const phoneVal = readEditableFieldValue("user-field-phone");
    const zaloVal = hubZaloValueFromPhone(readEditableFieldValue("user-field-zalo"), phoneVal);
    onSave?.({
      pendingPassword: modalEl.dataset.pendingPassword || "",
      profilePatch: {
        fullName: readEditableFieldValue("user-field-display-name"),
        phone: phoneVal,
        zalo: zaloVal,
        telegram: readEditableFieldValue("user-field-tele"),
        meta: readEditableFieldValue("user-field-meta"),
        notes: String(document.getElementById("user-field-note-rail")?.value ?? ""),
      },
    });
  });
  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl) onClose?.();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalEl.hidden) onClose?.();
  });
}

export function openHubWorkspaceUserModal(modalEl) {
  if (!modalEl) return;
  mountHubWorkspaceUserModal(modalEl);
  modalEl.hidden = false;
  document.body.classList.add("hub-modal-open");
}

export function closeHubWorkspaceUserModal(modalEl) {
  if (!modalEl) return;
  modalEl.hidden = true;
  document.body.classList.remove("hub-modal-open");
}

export function hubWorkspaceUserModalTocHtml() {
  return HUB_USER_ACCOUNT_TOC.map(
    ({ id, label }) =>
      `<button type="button" class="hub-toc-nav__item${id === "hub-user-credentials" ? " is-active" : ""}" data-section="${id}"><span class="hub-toc-nav__label">${label}</span></button>`,
  ).join("");
}

export function renderHubUserModalLog(entries, { escapeHtml }) {
  const emptyEl = document.getElementById("user-modal-log-empty");
  const listEl = document.getElementById("user-modal-log-list");
  if (!listEl) return;
  const rows = (Array.isArray(entries) ? [...entries] : []).sort((a, b) => {
    const ta = typeof a?.at === "number" ? a.at : Date.parse(String(a?.at || "")) || 0;
    const tb = typeof b?.at === "number" ? b.at : Date.parse(String(b?.at || "")) || 0;
    return tb - ta;
  });
  const has = rows.length > 0;
  if (emptyEl) emptyEl.hidden = has;
  listEl.hidden = !has;
  listEl.innerHTML = rows
    .map((row, index) => {
      const at = row?.at;
      const iso = typeof at === "number" ? new Date(at).toISOString() : String(at || "");
      const rel = formatHubRelativeTime(at);
      const message = escapeHtml(String(row?.message || ""));
      const dot = /fail|error|out/i.test(String(row?.message || "")) ? 2 : index === 0 ? 1 : 0;
      return `<li class="twofa-adm-log-row twofa-adm-log-row--detail" title="${escapeHtml(rel)} · ${message}">
        <div class="twofa-adm-log-row__head">
          <span class="twofa-adm-log-row__meta">
            <span class="twofa-adm-log-dot twofa-adm-log-dot--${dot}" aria-hidden="true"></span>
            <time class="twofa-adm-log-row__time" datetime="${escapeHtml(iso)}">${escapeHtml(rel)}</time>
          </span>
          <span class="twofa-adm-log-row__action"><span class="twofa-adm-log-row__msg">${message}</span></span>
        </div>
      </li>`;
    })
    .join("");
}

export { HUB_USER_ACCOUNT_TOC, SCROLL_ROOT, DEFAULT_NOTE, ROLE_ICON_META };
