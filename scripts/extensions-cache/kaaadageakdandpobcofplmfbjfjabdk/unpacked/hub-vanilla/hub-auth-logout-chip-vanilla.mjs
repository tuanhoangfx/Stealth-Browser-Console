/**
 * Shared HubSidebarUserFooter + HubAuthLogoutChip SSOT for browser extensions (`E0001`, `E0002`).
 * Mirrors `packages/hub-ui/src/auth/HubSidebarUserFooter.tsx` & `HubAuthLogoutChip.tsx`:
 * - When `avatarUrl` is present on signed-in profile, render 15px circular avatar photo (`hub-filter-avatar-icon`)
 * - On broken photo or missing `avatarUrl`, fall back to canonical role emoji (`👑` / `🛡️` / `👤`)
 * Fan-out: node Tool/scripts/sync-hub-vanilla-e0001.mjs
 */

import { resolveHubButtonEmojiByName } from "./hub-button-emoji-vanilla.mjs";
import { normalizeWorkspaceRoleKey, ROLE_ICON_META } from "./hub-workspace-role-vanilla.mjs";

const ROLE_FALLBACK_EMOJI = Object.freeze({
  admin: "👑",
  manager: "🛡️",
  user: "👤",
  anonymous: "👤",
});

/**
 * @param {object} opts
 * @param {HTMLElement | null} [opts.chipEl]
 * @param {HTMLElement | null} [opts.emailEl]
 * @param {HTMLButtonElement | null} [opts.identityBtn]
 * @param {HTMLButtonElement | null} [opts.logoutBtn]
 * @param {HTMLElement | null} [opts.roleIconEl]
 * @param {string} [opts.roleIconClassName]
 * @param {string} [opts.email]
 * @param {string} [opts.roleKey]
 * @param {string | null} [opts.avatarUrl]
 * @param {boolean} [opts.linked]
 * @param {boolean} [opts.canLogout]
 * @param {boolean} [opts.signingOut]
 * @param {(name: string, className?: string) => string} [opts.renderIconHtml]
 */
export function updateHubAuthLogoutChip(opts) {
  const {
    chipEl,
    emailEl,
    identityBtn,
    logoutBtn,
    roleIconEl,
    roleIconClassName = "hub-auth-logout-chip__user-icon",
    email = "",
    roleKey = "user",
    avatarUrl = null,
    linked = false,
    canLogout = false,
    signingOut = false,
    renderIconHtml,
  } = opts || {};

  const label = String(email || "").trim() || "User";
  const normalizedRole = normalizeWorkspaceRoleKey(roleKey);
  const roleMeta = ROLE_ICON_META[normalizedRole] || ROLE_ICON_META.user;
  const fallbackEmoji =
    ROLE_FALLBACK_EMOJI[normalizedRole] ||
    resolveHubButtonEmojiByName(roleMeta.icon) ||
    "👤";

  if (emailEl) emailEl.textContent = label;
  if (chipEl) chipEl.classList.toggle("hub-auth-logout-chip--linked", linked);

  if (roleIconEl) {
    roleIconEl.className = `${roleIconClassName} ${roleMeta.className}`;
    const photo = String(avatarUrl || "").trim();
    const renderFallback = () => {
      roleIconEl.innerHTML =
        typeof renderIconHtml === "function"
          ? renderIconHtml(roleMeta.icon, `hub-btn-emoji ${roleMeta.className}`)
          : `<span class="hub-btn-emoji" aria-hidden="true">${fallbackEmoji}</span>`;
    };
    if (photo) {
      roleIconEl.textContent = "";
      const img = document.createElement("img");
      img.className = "hub-filter-avatar-icon";
      img.src = photo;
      img.alt = "";
      img.width = 15;
      img.height = 15;
      img.addEventListener("error", renderFallback, { once: true });
      roleIconEl.appendChild(img);
    } else {
      renderFallback();
    }
  }

  if (identityBtn) {
    identityBtn.disabled = signingOut;
    identityBtn.title = linked
      ? `${label} — User details`
      : "User details — sign in or refresh session from Cookie Bridge tab";
    identityBtn.setAttribute("aria-label", linked ? `Open user details for ${label}` : "Open user details");
  }

  if (logoutBtn) {
    logoutBtn.disabled = !canLogout || signingOut;
    logoutBtn.title = signingOut
      ? "Signing out…"
      : canLogout
        ? "Log out (clear extension session)"
        : "No session to log out";
    logoutBtn.setAttribute("aria-label", signingOut ? "Signing out" : "Log out");
  }
}

/** Wire click handlers once at popup boot. */
export function bindHubAuthLogoutChip({ identityBtn, logoutBtn, onOpenUser, onLogout }) {
  identityBtn?.addEventListener("click", () => onOpenUser?.());
  logoutBtn?.addEventListener("click", () => onLogout?.());
}
