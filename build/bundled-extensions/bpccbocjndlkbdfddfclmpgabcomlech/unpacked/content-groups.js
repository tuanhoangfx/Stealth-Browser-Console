document.documentElement.dataset.e0002 = "1";
const ANSWER = "Following this group for work updates.";
const MARK = "data-e0002-group";
let groupsDebounceTimer = null;

function readBoundedGroupText(rootEl, maxChars = 1200) {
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

function label(el) {
  return (el.textContent || el.value || el.getAttribute?.("aria-label") || "").trim().replace(/\s+/g, " ");
}

function alreadyMember() {
  const head = readBoundedGroupText(document.body, 900);
  return /Đã tham gia|Joined|Pending|Đang chờ/.test(head);
}

function clickJoin() {
  if (alreadyMember()) return false;
  const button = [...document.querySelectorAll("[role=button], button")].find((el) => {
    return /^(join group|join|tham gia nhóm|tham gia)$/i.test(label(el));
  });
  if (!button || button.getAttribute(MARK) === "1") return false;
  button.setAttribute(MARK, "1");
  button.click();
  return true;
}

function setReactSafeFieldValue(field, val) {
  const prev = String(field.value ?? "");
  try {
    field.focus({ preventScroll: true });
  } catch {
    /* ignore */
  }
  field.dispatchEvent(
    new InputEvent("beforeinput", { bubbles: true, composed: true, cancelable: true, data: val, inputType: "insertText" }),
  );
  const proto =
    field.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  const desc = Object.getOwnPropertyDescriptor(proto, "value");
  if (desc?.set) desc.set.call(field, val);
  else field.value = val;
  if (field._valueTracker && typeof field._valueTracker.setValue === "function") {
    try {
      field._valueTracker.setValue(prev);
    } catch {
      /* ignore */
    }
  }
  field.dispatchEvent(
    new InputEvent("input", { bubbles: true, composed: true, data: val, inputType: "insertText" }),
  );
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

function answerQuestions() {
  const dialog = [...document.querySelectorAll("[role=dialog]")].find((el) => {
    return /membership questions|answer questions|câu hỏi tham gia|trả lời câu hỏi/i.test(
      readBoundedGroupText(el, 1200),
    );
  });
  if (!dialog) return false;
  const fields = [...dialog.querySelectorAll("textarea, input[type=text]")].filter((el) => !String(el.value || "").trim());
  if (!fields.length) return false;
  for (const field of fields) {
    setReactSafeFieldValue(field, ANSWER);
  }
  const submit = [...dialog.querySelectorAll("[role=button], button")].find((el) => {
    return /^(submit|send|gửi|done)$/i.test(label(el));
  });
  if (!submit || submit.getAttribute(MARK) === "1") return true;
  submit.setAttribute(MARK, "1");
  submit.click();
  return true;
}

const STORAGE_DATA_AUTH = "e0002-databox-auth-v1";
let e0002SignedIn = false;

function syncAuthFlag() {
  try {
    chrome.storage?.local?.get?.([STORAGE_DATA_AUTH], (st) => {
      e0002SignedIn = Boolean(st?.[STORAGE_DATA_AUTH]?.access_token);
      if (e0002SignedIn) tick(false);
    });
  } catch {
    e0002SignedIn = false;
  }
}
syncAuthFlag();
chrome.storage?.onChanged?.addListener?.((changes, area) => {
  if (area === "local" && changes[STORAGE_DATA_AUTH]) syncAuthFlag();
});

function tick(force = false) {
  if (!e0002SignedIn) {
    return { alreadyMember: false, joined: false, answered: false, authRequired: true };
  }
  if (!force && document.hidden) {
    return { alreadyMember: false, joined: false, answered: false, skippedHidden: true };
  }
  if (force) {
    document.querySelectorAll(`[${MARK}="1"]`).forEach((el) => el.removeAttribute(MARK));
  }
  const member = alreadyMember();
  const joined = !member && clickJoin();
  const answered = !joined ? answerQuestions() : false;
  return { alreadyMember: member, joined, answered };
}

function scheduleGroupsTick() {
  if (groupsDebounceTimer || document.hidden || !e0002SignedIn) return;
  groupsDebounceTimer = setTimeout(() => {
    groupsDebounceTimer = null;
    tick(false);
  }, 250);
}

tick();
if (document.documentElement && typeof MutationObserver !== "undefined") {
  const observer = new MutationObserver(() => scheduleGroupsTick());
  observer.observe(document.documentElement, { childList: true, subtree: true });
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && e0002SignedIn) tick(false);
});
setInterval(() => {
  if (!document.hidden && e0002SignedIn) tick(false);
}, 4000);

document.addEventListener("e0002:trigger-operator", (ev) => {
  if (ev?.detail?.operatorId === "facebook-group-join") {
    const res = tick(true);
    document.documentElement.dataset.e0002LastOperatorResult = JSON.stringify({
      ok: true,
      operatorId: "facebook-group-join",
      ...res,
    });
  }
});

chrome.runtime?.onMessage?.addListener?.((msg, _sender, sendResponse) => {
  if (msg?.type === "E0002_TRIGGER_OPERATOR" && (!msg.operatorId || msg.operatorId === "facebook-group-join")) {
    const res = tick(true);
    sendResponse({ ok: true, operatorId: "facebook-group-join", ...res });
    return false;
  }
  return false;
});
