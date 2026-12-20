/**
 * Portable directory column header popover — parity HubDirectoryColumnHint.
 * Fan-out: node Tool/scripts/sync-hub-vanilla-e0001.mjs
 */

import {
  renderDirectoryColumnHintPopoverHtml,
  renderDirectoryValuePopoverHtml,
} from "./hub-directory-column-hint-vanilla.mjs";

export const HUB_DIRECTORY_POPOVER_OFFSET_PX = 6;
export const HUB_DIRECTORY_POPOVER_VIEWPORT_MARGIN_PX = 8;

/**
 * @param {DOMRect} rect
 * @param {number} [popoverWidth]
 * @param {number} [viewportWidth]
 * @param {number} [popoverHeight]
 * @param {number} [viewportHeight]
 */
export function hubDirectoryPopoverPosition(
  rect,
  popoverWidth = 0,
  viewportWidth = typeof window !== "undefined" ? window.innerWidth : 0,
  popoverHeight = 0,
  viewportHeight = typeof window !== "undefined" ? window.innerHeight : 0,
) {
  const margin = HUB_DIRECTORY_POPOVER_VIEWPORT_MARGIN_PX;
  const gap = HUB_DIRECTORY_POPOVER_OFFSET_PX;
  const vpH = viewportHeight || (typeof window !== "undefined" ? window.innerHeight : 0);
  let top = rect.bottom + gap;
  if (popoverHeight > 0 && vpH > 0) {
    const spaceBelow = vpH - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    if (spaceBelow < popoverHeight && spaceAbove > spaceBelow) {
      top = Math.max(margin, rect.top - popoverHeight - gap);
    } else {
      top = Math.min(top, Math.max(margin, vpH - margin - popoverHeight));
    }
  }
  let left = rect.left;
  if (popoverWidth > 0 && viewportWidth > 0) {
    const maxLeft = viewportWidth - margin - popoverWidth;
    if (left + popoverWidth > viewportWidth - margin) {
      left = rect.right - popoverWidth;
    }
    left = Math.max(margin, Math.min(left, maxLeft));
  } else {
    left = Math.max(margin, left);
  }
  return { top, left };
}

/** @param {HTMLElement | null} anchor @param {HTMLElement | null} popover */
export function measureHubDirectoryPopoverPosition(anchor, popover) {
  if (!anchor) return null;
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 0;
  const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 0;
  return hubDirectoryPopoverPosition(
    anchor.getBoundingClientRect(),
    popover?.offsetWidth ?? 0,
    viewportWidth,
    popover?.offsetHeight ?? 0,
    viewportHeight,
  );
}

/**
 * @param {HTMLElement} th
 * @returns {HTMLElement}
 */
function ensurePopoverAnchor(th) {
  const existing = th.querySelector(".hub-directory-popover-anchor");
  if (existing) return existing;
  const label = th.querySelector(".th-label");
  if (!label) {
    const anchor = document.createElement("span");
    anchor.className = "hub-directory-popover-anchor";
    th.appendChild(anchor);
    return anchor;
  }
  const anchor = document.createElement("span");
  anchor.className = "hub-directory-popover-anchor";
  label.parentNode.insertBefore(anchor, label);
  anchor.appendChild(label);
  return anchor;
}

/**
 * Wire rich column header hints on a directory table head.
 * @param {HTMLElement | null | undefined} tableHead
 * @param {Record<string, import("./hub-directory-column-hint-vanilla.mjs").HubDirectoryColumnHintContent>} hintsByKey
 * @param {{ renderIcon?: (name: string, className?: string) => string }} [options]
 */
export function mountDirectoryColumnHints(tableHead, hintsByKey, options = {}) {
  if (!tableHead) return;
  const { renderIcon } = options;
  /** @type {HTMLElement | null} */
  let openPopover = null;
  /** @type {HTMLElement | null} */
  let openAnchor = null;
  let hideTimer = 0;

  const hidePopover = () => {
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = 0;
    openPopover?.remove();
    openPopover = null;
    openAnchor = null;
  };

  const scheduleHide = () => {
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hidePopover, 80);
  };

  const showPopover = (anchor, content) => {
    hidePopover();
    const popover = document.createElement("div");
    popover.className = "hub-directory-popover";
    popover.setAttribute("role", "tooltip");
    popover.innerHTML = renderDirectoryColumnHintPopoverHtml(content, renderIcon);
    document.body.appendChild(popover);
    const pos = measureHubDirectoryPopoverPosition(anchor, popover);
    if (pos) {
      popover.style.top = `${pos.top}px`;
      popover.style.left = `${pos.left}px`;
    }
    popover.addEventListener("mouseenter", () => {
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = 0;
    });
    popover.addEventListener("mouseleave", scheduleHide);
    openPopover = popover;
    openAnchor = anchor;
  };

  for (const th of tableHead.querySelectorAll("th[data-col-hint]")) {
    const key = th.dataset.colHint;
    const content = hintsByKey[key];
    if (!content) continue;
    th.removeAttribute("title");
    const anchor = ensurePopoverAnchor(th);
    const reveal = () => showPopover(anchor, content);
    anchor.addEventListener("mouseenter", reveal);
    anchor.addEventListener("focus", reveal);
    anchor.addEventListener("mouseleave", scheduleHide);
    anchor.addEventListener("blur", scheduleHide);
    if (!anchor.hasAttribute("tabindex")) anchor.setAttribute("tabindex", "0");
  }

  const onScroll = () => {
    if (!openAnchor || !openPopover) return;
    const pos = measureHubDirectoryPopoverPosition(openAnchor, openPopover);
    if (pos) {
      openPopover.style.top = `${pos.top}px`;
      openPopover.style.left = `${pos.left}px`;
    }
  };
  window.addEventListener("scroll", onScroll, true);
  return () => {
    hidePopover();
    window.removeEventListener("scroll", onScroll, true);
  };
}

function isAnyDescendantTruncated(el) {
  if (!el) return false;
  if (el.scrollWidth > el.clientWidth + 1) return true;
  for (const child of el.querySelectorAll(
    ".operator-cell-name, .operator-mono-pill, .web-category-pill, .web-feature-text, .route-note, .hub-users-directory-body-text",
  )) {
    if (child.scrollWidth > child.clientWidth + 1) return true;
  }
  return false;
}

/**
 * Delegated SSOT portal value/hint popovers & tooltips for directory table cells/buttons
 * (parity with React `HubDirectoryValuePopover`, `HubDirectoryColumnHint`, and `HubTooltip`).
 * @param {HTMLElement | null | undefined} tableContainer
 * @param {{ resolveHintContent?: (hintKey: string) => any; renderIcon?: (name: string, className?: string) => string }} [options]
 */
export function mountDirectoryValuePopovers(tableContainer, options = {}) {
  if (!tableContainer) return () => {};
  const { resolveHintContent, renderIcon } = options;
  /** @type {HTMLElement | null} */
  let openPortal = null;
  /** @type {HTMLElement | null} */
  let openAnchor = null;
  let hideTimer = 0;

  const hidePortal = () => {
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = 0;
    openPortal?.remove();
    openPortal = null;
    openAnchor = null;
  };

  const scheduleHide = () => {
    if (hideTimer) window.clearTimeout(hideTimer);
    hideTimer = window.setTimeout(hidePortal, 80);
  };

  const showPortal = (anchor, className, htmlContent) => {
    if (!htmlContent) return;
    hidePortal();
    const portal = document.createElement("div");
    portal.className = className;
    portal.setAttribute("role", "tooltip");
    portal.innerHTML = htmlContent;
    document.body.appendChild(portal);
    const pos = measureHubDirectoryPopoverPosition(anchor, portal);
    if (pos) {
      portal.style.top = `${pos.top}px`;
      portal.style.left = `${pos.left}px`;
    }
    portal.addEventListener("mouseenter", () => {
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = 0;
    });
    portal.addEventListener("mouseleave", scheduleHide);
    openPortal = portal;
    openAnchor = anchor;
  };

  const activateTarget = (rawTarget) => {
    if (!(rawTarget instanceof Element)) return;
    const tipTrigger = rawTarget.closest("[data-hub-tooltip]");
    if (tipTrigger instanceof HTMLElement && tableContainer.contains(tipTrigger)) {
      const tipText = String(tipTrigger.dataset.hubTooltip || "").trim();
      if (tipText) {
        if (openAnchor === tipTrigger) {
          if (hideTimer) window.clearTimeout(hideTimer);
          hideTimer = 0;
          return;
        }
        const safeNode = document.createElement("span");
        safeNode.textContent = tipText;
        showPortal(tipTrigger, "hub-tooltip__bubble", safeNode.innerHTML);
        return;
      }
    }

    const cellTrigger = rawTarget.closest("[data-hub-cell-popover]");
    if (!(cellTrigger instanceof HTMLElement) || !tableContainer.contains(cellTrigger)) return;
    if (openAnchor === cellTrigger) {
      if (hideTimer) window.clearTimeout(hideTimer);
      hideTimer = 0;
      return;
    }

    const hintId = String(cellTrigger.dataset.hubPopoverHintId || "").trim();
    const structured = hintId && typeof resolveHintContent === "function" ? resolveHintContent(hintId) : null;
    if (structured) {
      const html = renderDirectoryColumnHintPopoverHtml(structured, renderIcon);
      showPortal(cellTrigger, "hub-directory-popover", html);
      return;
    }

    const always = cellTrigger.dataset.hubPopoverAlways === "1";
    if (!always && !isAnyDescendantTruncated(cellTrigger)) return;
    const title = String(cellTrigger.dataset.hubPopoverTitle || "").trim();
    const body = String(cellTrigger.dataset.hubPopoverText || "").trim();
    const html = renderDirectoryValuePopoverHtml(title, body);
    if (html) {
      showPortal(cellTrigger, "hub-directory-popover hub-directory-popover--value", html);
    }
  };

  const onMouseOver = (e) => activateTarget(e.target);
  const onFocusIn = (e) => activateTarget(e.target);
  const onMouseOut = (e) => {
    if (!openAnchor) return;
    const next = e.relatedTarget;
    if (next instanceof Node && (openAnchor.contains(next) || openPortal?.contains(next))) return;
    scheduleHide();
  };
  const onFocusOut = () => scheduleHide();
  const onScroll = () => {
    if (!openAnchor || !openPortal) return;
    const pos = measureHubDirectoryPopoverPosition(openAnchor, openPortal);
    if (pos) {
      openPortal.style.top = `${pos.top}px`;
      openPortal.style.left = `${pos.left}px`;
    }
  };

  tableContainer.addEventListener("mouseover", onMouseOver);
  tableContainer.addEventListener("mouseout", onMouseOut);
  tableContainer.addEventListener("focusin", onFocusIn);
  tableContainer.addEventListener("focusout", onFocusOut);
  window.addEventListener("scroll", onScroll, true);

  return () => {
    hidePortal();
    tableContainer.removeEventListener("mouseover", onMouseOver);
    tableContainer.removeEventListener("mouseout", onMouseOut);
    tableContainer.removeEventListener("focusin", onFocusIn);
    tableContainer.removeEventListener("focusout", onFocusOut);
    window.removeEventListener("scroll", onScroll, true);
  };
}
