/**
 * Shared Hub-UI DOM Icon & Emoji Hydration SSOT for browser extensions (`E0001`, `E0002`).
 * Maps chrome/nav/header/toolbar `[data-icon]` slots to unified Emoji SSOT (`hub-button-emoji-vanilla.mjs`),
 * while preserving Lucide vector SVGs on search, chevrons, copy badges, and trailing contact links.
 * Fan-out: node Tool/scripts/sync-hub-vanilla-e0001.mjs
 */

import { resolveHubButtonEmojiByName } from "./hub-button-emoji-vanilla.mjs";

const DEFAULT_SVG_ONLY_KEYS = new Set([
  "search",
  "chevron",
  "chevronLeft",
  "chevronRight",
  "copy",
  "fingerprint",
  "phone",
]);

const DEFAULT_SVG_ONLY_SELECTORS = [
  ".hub-adm-trailing-action",
  ".hub-copy-badge__icon",
  ".hub-search-field__glyph",
  ".route-search-icon",
  ".hub-table-page-btn",
  ".route-page-btn",
];

/**
 * Render one icon HTML string matching Hub-UI button emoji SSOT or Lucide SVG fallback.
 * @param {string} name
 * @param {{ className?: string, svgIcons?: Record<string, string>, preferSvg?: boolean, sizePx?: number }} [opts]
 */
export function renderHubIconHtml(name, opts = {}) {
  const {
    className = "ui-icon",
    svgIcons = {},
    preferSvg = false,
    sizePx,
  } = opts;
  const key = String(name || "").trim();
  if (!key) return "";
  if (!preferSvg && !DEFAULT_SVG_ONLY_KEYS.has(key)) {
    const emoji = resolveHubButtonEmojiByName(key);
    if (emoji) {
      const styleAttr = sizePx ? ` style="width:${sizePx}px;height:${sizePx}px;font-size:${Math.max(11, Math.round(sizePx - 1))}px"` : "";
      const extraClass = className && className !== "ui-icon" ? ` ${className}` : "";
      return `<span class="hub-btn-emoji${extraClass}" aria-hidden="true"${styleAttr}>${emoji}</span>`;
    }
  }
  const svg = svgIcons?.[key] ?? "";
  return `<span class="${className}" aria-hidden="true">${svg}</span>`;
}

/**
 * Hydrate all `[data-icon]` placeholders within `root` using unified Hub-UI Emoji + SVG SSOT.
 * @param {ParentNode | null | undefined} root
 * @param {{ svgIcons?: Record<string, string>, svgOnlySelectors?: string[] }} [opts]
 */
export function hydrateHubDomIcons(root, opts = {}) {
  const scope = root && typeof root.querySelectorAll === "function" ? root : null;
  if (!scope) return;
  const svgIcons = opts.svgIcons ?? {};
  const svgSelectors = opts.svgOnlySelectors ?? DEFAULT_SVG_ONLY_SELECTORS;
  for (const el of scope.querySelectorAll("[data-icon]")) {
    const name = el.getAttribute("data-icon");
    if (!name || el.dataset.iconHydrated === "1" || el.querySelector(".ui-icon, .hub-btn-emoji")) continue;
    const preferSvg = svgSelectors.some((sel) => typeof el.matches === "function" && el.matches(sel));
    el.dataset.iconHydrated = "1";
    el.insertAdjacentHTML("afterbegin", renderHubIconHtml(name, { svgIcons, preferSvg }));
  }
}
