document.documentElement.dataset.e0002 = "1";

if (window.top === window && typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || typeof msg !== "object") return false;
    if (msg.type === "E0002_STAMP_TITLE_NONCE" && typeof msg.nonce === "string" && msg.nonce) {
      const nonce = msg.nonce;
      if (!document.title.includes(nonce)) {
        document.title = `${document.title}${nonce}`;
      }
      setTimeout(() => {
        if (document.title.includes(nonce)) {
          document.title = document.title.split(nonce).join("");
        }
      }, 1800);
      sendResponse({ ok: true });
      return false;
    }
    if (msg.type === "E0002_CLEAR_TITLE_NONCE" && typeof msg.nonce === "string" && msg.nonce) {
      if (document.title.includes(msg.nonce)) {
        document.title = document.title.split(msg.nonce).join("");
      }
      sendResponse({ ok: true });
      return false;
    }
    return false;
  });
}
