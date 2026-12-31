document.documentElement.dataset.e0002 = "1";
const MARK = "data-e0002-allow";
const STORAGE_DATA_AUTH = "e0002-databox-auth-v1";
let e0002SignedIn = false;
let museDebounceTimer = null;

function readBoundedBodyTextFast(maxChars = 3200) {
  const rootEl = document.body;
  if (!rootEl) return "";
  if (typeof document.createTreeWalker !== "function" || typeof NodeFilter === "undefined") {
    return String(rootEl.textContent || "").slice(0, maxChars);
  }
  const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEMPLATE", "SVG"]);
  const out = [];
  let len = 0;
  try {
    const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const p = node.parentElement;
        if (!p || SKIP.has(p.tagName)) return NodeFilter.FILTER_REJECT;
        if (p.closest?.("[hidden], [aria-hidden='true']")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let n;
    while ((n = walker.nextNode())) {
      const s = String(n.nodeValue || "").trim();
      if (!s) continue;
      out.push(s);
      len += s.length + 1;
      if (len >= maxChars) break;
    }
  } catch {
    return String(rootEl.textContent || "").slice(0, maxChars);
  }
  return out.join(" ").slice(0, maxChars);
}

function syncAuthFlag() {
  try {
    chrome.storage?.local?.get?.([STORAGE_DATA_AUTH], (st) => {
      e0002SignedIn = Boolean(st?.[STORAGE_DATA_AUTH]?.access_token);
      if (e0002SignedIn) clickAllowOnce(false);
    });
  } catch {
    e0002SignedIn = false;
  }
}
syncAuthFlag();
chrome.storage?.onChanged?.addListener?.((changes, area) => {
  if (area === "local" && changes[STORAGE_DATA_AUTH]) syncAuthFlag();
});

function clickAllowOnce(force = false) {
  if (!e0002SignedIn) return { clicked: false, matchedPrompt: false, authRequired: true };
  if (!force && document.hidden) return { clicked: false, matchedPrompt: false, skippedHidden: true };
  const text = readBoundedBodyTextFast(3600);
  const matchedPrompt = /sb-api\.infi\.io\.vn|group feed update|needs your approval/i.test(text);
  if (!matchedPrompt) return { clicked: false, matchedPrompt: false };
  let clicked = false;
  for (const button of document.querySelectorAll("button, [role=button]")) {
    const btnText = (button.textContent || "").replace(/\s+/g, " ").trim();
    if (!/^allow once$/i.test(btnText)) continue;
    if (!force && button.getAttribute(MARK) === "1") continue;
    button.setAttribute(MARK, "1");
    button.click();
    clicked = true;
  }
  return { clicked, matchedPrompt: true };
}

function scheduleMuseCheck() {
  if (museDebounceTimer || document.hidden || !e0002SignedIn) return;
  museDebounceTimer = setTimeout(() => {
    museDebounceTimer = null;
    clickAllowOnce(false);
  }, 220);
}

clickAllowOnce();
if (document.documentElement && typeof MutationObserver !== "undefined") {
  const observer = new MutationObserver(() => scheduleMuseCheck());
  observer.observe(document.documentElement, { childList: true, subtree: true });
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && e0002SignedIn) clickAllowOnce(false);
});
setInterval(() => {
  if (!document.hidden && e0002SignedIn) clickAllowOnce(false);
}, 4000);

chrome.runtime?.onMessage?.addListener?.((msg, _sender, sendResponse) => {
  if (msg?.type === "E0002_TRIGGER_OPERATOR" && (!msg.operatorId || msg.operatorId === "muse-scan-approval")) {
    const res = clickAllowOnce(true);
    sendResponse({ ok: true, operatorId: "muse-scan-approval", ...res });
    return false;
  }
  return false;
});
