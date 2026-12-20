document.documentElement.dataset.e0002 = "1";
const ANSWER = "Following this group for work updates.";
const MARK = "data-e0002-group";

function label(el) {
  return (el.innerText || el.value || "").trim().replace(/\s+/g, " ");
}

function alreadyMember() {
  const head = (document.body?.innerText || "").slice(0, 900);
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

function answerQuestions() {
  const dialog = [...document.querySelectorAll("[role=dialog]")].find((el) => {
    return /membership questions|answer questions|câu hỏi tham gia|trả lời câu hỏi/i.test(el.innerText || "");
  });
  if (!dialog) return false;
  const fields = [...dialog.querySelectorAll("textarea, input[type=text]")].filter((el) => !String(el.value || "").trim());
  if (!fields.length) return false;
  for (const field of fields) {
    const proto = field.tagName === "TEXTAREA"
      ? Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")
      : Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
    proto.set.call(field, ANSWER);
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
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
  if (force) {
    document.querySelectorAll(`[${MARK}="1"]`).forEach((el) => el.removeAttribute(MARK));
  }
  const member = alreadyMember();
  const joined = !member && clickJoin();
  const answered = !joined ? answerQuestions() : false;
  return { alreadyMember: member, joined, answered };
}

tick();
setInterval(() => tick(false), 2000);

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
