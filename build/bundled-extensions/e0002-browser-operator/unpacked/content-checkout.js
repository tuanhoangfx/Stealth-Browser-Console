document.documentElement.dataset.e0002 = "1";

const CHECKOUT_HUD_SSOT = globalThis.__HUB_HUD_SSOT__ || null;

const IS_TOP_FRAME = (() => {
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
})();

const CHECKOUT_SELECTORS = {
  cardNumber: [
    "#payment-numberInput",
    'input[name="number"]',
    'input[autocomplete="cc-number"]',
    'input[data-elements-stable-field-name="cardNumber"]',
    'input[name="cardnumber"]',
    'input[name="cardNumber"]',
    'input[name="ccnumber"]',
    'input[id*="cardNumber" i]',
    'input[id*="card-number" i]',
    'input[aria-label*="Card number" i]',
    'input[aria-label*="Số thẻ" i]',
    'input[placeholder*="1234 1234" i]',
  ],
  cardExpiry: [
    "#payment-expiryInput",
    'input[name="expiry"]',
    'input[autocomplete="cc-exp"]',
    'input[data-elements-stable-field-name="cardExpiry"]',
    'input[name="exp-date"]',
    'input[name="cardExpiry"]',
    'input[id*="cardExpiry" i]',
    'input[placeholder*="MM / YY" i]',
    'input[placeholder*="MM/YY" i]',
  ],
  cardCvc: [
    "#payment-cvcInput",
    'input[name="cvc"]',
    'input[autocomplete="cc-csc"]',
    'input[data-elements-stable-field-name="cardCvc"]',
    'input[name="cvv"]',
    'input[name="cardCvc"]',
    'input[name="securityCode"]',
    'input[id*="cardCvc" i]',
    'input[aria-label*="CVC" i]',
    'input[aria-label*="CVV" i]',
    'input[aria-label*="Security code" i]',
  ],
  savePaymentCheckbox: [
    "#payment-savePaymentInput",
    'input[name="savePayment"]',
    'input[id*="savePayment" i]',
  ],
  country: [
    "#billingAddress-countryInput",
    'select[name="country"]',
    'select[autocomplete="billing country"]',
    'select[autocomplete="country"]',
    'select[data-elements-stable-field-name="country"]',
  ],
  cardName: [
    "#billingAddress-nameInput",
    'input[name="name"]',
    'input[autocomplete="cc-name"]',
    'input[autocomplete="billing name"]',
    'input[autocomplete="name"]',
    'input[data-elements-stable-field-name="name"]',
    'input[name="billingName"]',
    'input[name="cardholderName"]',
    'input[name="nameOnCard"]',
    'input[id*="billingName" i]',
    'input[aria-label*="Full name" i]',
    'input[aria-label*="Name on card" i]',
    'input[aria-label*="Cardholder name" i]',
    'input[aria-label*="Họ và tên" i]',
    'input[aria-label*="Tên trên thẻ" i]',
  ],
  addressLine1: [
    "#billingAddress-addressLine1Input",
    'input[name="addressLine1"]',
    'input[autocomplete="billing address-line1"]',
    'input[autocomplete="address-line1"]',
    'input[autocomplete="street-address"]',
    'input[data-elements-stable-field-name="addressLine1"]',
    'input[name="billingAddressLine1"]',
    'input[name="address1"]',
    'input[name="line1"]',
    'input[aria-label*="Address line 1" i]',
    'input[aria-label*="Street address" i]',
    'input[aria-label*="Địa chỉ" i]',
  ],
  city: [
    "#billingAddress-localityInput",
    'input[name="locality"]',
    'input[autocomplete="billing address-level2"]',
    'input[autocomplete="address-level2"]',
    'input[data-elements-stable-field-name="locality"]',
    'input[name="city"]',
    'input[name="billingCity"]',
    'input[aria-label*="City" i]',
    'input[aria-label*="Thành phố" i]',
  ],
  state: [
    "#billingAddress-administrativeAreaInput",
    'select[name="administrativeArea"]',
    'input[name="administrativeArea"]',
    'select[name="state"]',
    'select[name="province"]',
    'input[autocomplete="billing address-level1"]',
    'input[autocomplete="address-level1"]',
    'input[data-elements-stable-field-name="administrativeArea"]',
    'input[name="state"]',
    'input[name="province"]',
    'input[name="region"]',
  ],
  postalCode: [
    "#billingAddress-postalCodeInput",
    'input[name="postalCode"]',
    'input[autocomplete="billing postal-code"]',
    'input[autocomplete="postal-code"]',
    'input[data-elements-stable-field-name="postalCode"]',
    'input[name="postal"]',
    'input[name="billingPostalCode"]',
    'input[name="zip"]',
    'input[aria-label*="Postal code" i]',
    'input[aria-label*="ZIP" i]',
    'input[aria-label*="Mã bưu chính" i]',
  ],
};

const DECLINE_TEXT_RE =
  /payment was not approved|your card was declined|card has been declined|insufficient funds|do not honor|generic_decline|invalid card number|thẻ của bạn bị từ chối|thanh toán không được chấp thuận|không đủ số dư/i;

function isVisibleElement(el) {
  if (CHECKOUT_HUD_SSOT?.isVisibleHudTarget) return CHECKOUT_HUD_SSOT.isVisibleHudTarget(el);
  if (!el || !(el instanceof HTMLElement)) return false;
  const st = window.getComputedStyle(el);
  if (st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 2 && rect.height > 2;
}

function setNativeInputValue(el, value) {
  if (!el) return false;
  const strVal = String(value ?? "");
  if (el.tagName !== "SELECT") {
    const curVal = String(el.value ?? "");
    const curDigits = curVal.replace(/\D/g, "");
    const tgtDigits = strVal.replace(/\D/g, "");
    if (
      (tgtDigits.length >= 3 && curDigits === tgtDigits) ||
      (curVal.trim() !== "" && curVal.trim().toLowerCase() === strVal.trim().toLowerCase())
    ) {
      return true;
    }
  }
  if (CHECKOUT_HUD_SSOT?.setNativeInputValueSsot) {
    return CHECKOUT_HUD_SSOT.setNativeInputValueSsot(el, strVal);
  }
  if (el.tagName === "SELECT") {
    const selectEl = el;
    const lowerTarget = strVal.toLowerCase();
    const opts = Array.from(selectEl.options || []);
    let matchedOpt = opts.find(
      (o) =>
        o.value.toLowerCase() === lowerTarget ||
        o.text.toLowerCase().includes(lowerTarget) ||
        (lowerTarget.includes("ha noi") && /hà nội|ha noi|hanoi/i.test(`${o.value} ${o.text}`)),
    );
    if (!matchedOpt && opts.length > 1 && lowerTarget !== "vn") {
      matchedOpt = opts.find((o) => o.value && !o.disabled) || opts[1];
    }
    if (matchedOpt) {
      if (selectEl.value === matchedOpt.value) return true;
      try {
        el.focus();
      } catch {
        /* ignore */
      }
      const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, "value")?.set;
      if (setter) setter.call(selectEl, matchedOpt.value);
      else selectEl.value = matchedOpt.value;
      selectEl.dispatchEvent(new Event("input", { bubbles: true }));
      selectEl.dispatchEvent(new Event("change", { bubbles: true }));
      selectEl.dispatchEvent(new Event("blur", { bubbles: true }));
      return true;
    }
    return false;
  }
  try {
    el.focus();
  } catch {
    /* ignore */
  }
  const proto =
    el.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, "value");
  if (descriptor?.set) descriptor.set.call(el, strVal);
  else el.value = strVal;
  el.dispatchEvent(new InputEvent("input", { bubbles: true, data: strVal, inputType: "insertText" }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  el.dispatchEvent(new Event("blur", { bubbles: true }));
  return true;
}

function fillFirstMatchingSelector(selectors, value) {
  if (!value) return null;
  for (const sel of selectors) {
    let nodes = [];
    try {
      nodes = CHECKOUT_HUD_SSOT?.queryAllDeep
        ? CHECKOUT_HUD_SSOT.queryAllDeep(sel, document)
        : Array.from(document.querySelectorAll(sel));
    } catch {
      nodes = [];
    }
    for (const el of nodes) {
      if (!isVisibleElement(el)) continue;
      if (setNativeInputValue(el, value)) {
        return sel;
      }
    }
  }
  return null;
}

function uncheckSavePaymentCheckbox() {
  for (const sel of CHECKOUT_SELECTORS.savePaymentCheckbox) {
    let nodes = [];
    try {
      nodes = Array.from(document.querySelectorAll(sel));
    } catch {
      nodes = [];
    }
    for (const el of nodes) {
      if (el instanceof HTMLInputElement && el.type === "checkbox" && el.checked) {
        el.click();
        return true;
      }
    }
  }
  return false;
}

function fillCheckoutFieldsInCurrentFrame(payload = {}) {
  const card = payload?.card || payload || {};
  const number = String(card.number || "").replace(/\D/g, "");
  const expiry = String(card.exp?.mmyy || card.mmyy || card.expiry || "").replace(/\D/g, "");
  const expiryFormatted =
    card.exp?.formatted || (expiry.length === 4 ? `${expiry.slice(0, 2)}/${expiry.slice(2, 4)}` : expiry);
  const cvc = String(card.cvc || "").replace(/\D/g, "");
  const name = String(card.name || "HOANG ANH TUAN").trim();
  const addressLine1 = String(card.addressLine1 || "123 Nguyen Trai").trim();
  const city = String(card.city || "Ha Noi").trim();
  const state = String(card.state || city || "Ha Noi").trim();
  const postalCode = String(card.postalCode || "100000").trim();
  const country = String(card.country || "VN").trim();

  const filled = [];

  if (country) {
    for (const sel of CHECKOUT_SELECTORS.country) {
      const el = document.querySelector(sel);
      if (el && el.tagName === "SELECT" && el.value !== country) {
        if (setNativeInputValue(el, country)) {
          filled.push("country");
          break;
        }
      }
    }
  }

  if (number) {
    const m = fillFirstMatchingSelector(CHECKOUT_SELECTORS.cardNumber, number);
    if (m) filled.push("cardNumber");
  }
  if (expiryFormatted || expiry) {
    const m = fillFirstMatchingSelector(CHECKOUT_SELECTORS.cardExpiry, expiryFormatted || expiry);
    if (m) filled.push("cardExpiry");
  }
  if (cvc) {
    const m = fillFirstMatchingSelector(CHECKOUT_SELECTORS.cardCvc, cvc);
    if (m) filled.push("cardCvc");
  }
  if (uncheckSavePaymentCheckbox()) {
    filled.push("uncheckedSavePayment");
  }

  if (name) {
    const m = fillFirstMatchingSelector(CHECKOUT_SELECTORS.cardName, name);
    if (m) filled.push("cardName");
  }
  if (addressLine1) {
    const m = fillFirstMatchingSelector(CHECKOUT_SELECTORS.addressLine1, addressLine1);
    if (m) filled.push("addressLine1");
  }
  if (city) {
    const m = fillFirstMatchingSelector(CHECKOUT_SELECTORS.city, city);
    if (m) filled.push("city");
  }
  if (state) {
    const m = fillFirstMatchingSelector(CHECKOUT_SELECTORS.state, state);
    if (m) filled.push("state");
  }
  if (postalCode) {
    const m = fillFirstMatchingSelector(CHECKOUT_SELECTORS.postalCode, postalCode);
    if (m) filled.push("postalCode");
  }

  if (filled.length > 0) {
    document.documentElement.dataset.e0002CheckoutFilled = filled.join(",");
    document.documentElement.dataset.e0002CheckoutCard = String(payload?.alias || card.last4 || "filled");
  }

  return {
    ok: true,
    frameHost: location.hostname,
    isTop: IS_TOP_FRAME,
    filled,
  };
}

function clickOfferClaimButtonInTopFrame() {
  if (!IS_TOP_FRAME) return false;
  if (document.querySelector('iframe[src*="/checkout/"]')) return false;
  const candidates = Array.from(document.querySelectorAll("button, a[role='button'], a")).filter(isVisibleElement);
  const claimBtn = candidates.find((el) => {
    const txt = (el.textContent || "").trim().replace(/\s+/g, " ");
    return /^(claim offer|claim free offer|try plus free|start free trial|nhận ưu đãi miễn phí|dùng thử miễn phí)$/i.test(txt);
  });
  if (claimBtn) {
    try {
      sessionStorage.setItem("e0002_checkout_initiated_v1", "1");
    } catch {
      /* ignore */
    }
    if (CHECKOUT_HUD_SSOT?.clickElementReliableSsot) {
      CHECKOUT_HUD_SSOT.clickElementReliableSsot(claimBtn);
    } else {
      claimBtn.click();
    }
    return true;
  }
  return false;
}

function clickSubscribeSubmitButtonInTopFrame() {
  const isCheckoutContext =
    IS_TOP_FRAME || /chatgpt\.com\/(checkout\/|veterans-claim)/i.test(String(location.href || ""));
  if (!isCheckoutContext) return false;
  const searchDocs = [document];
  if (IS_TOP_FRAME) {
    const embeddedIframe = document.querySelector('iframe[src*="/checkout/"]');
    try {
      if (embeddedIframe?.contentDocument) searchDocs.unshift(embeddedIframe.contentDocument);
    } catch {
      /* cross-origin frame */
    }
  }
  let subBtn = null;
  for (const doc of searchDocs) {
    const candidates = Array.from(
      doc.querySelectorAll(
        'button[type="submit"], button[data-testid*="submit" i], .SubmitButton, button',
      ),
    ).filter(isVisibleElement);
    const match = candidates.find((el) => {
      const txt = (el.textContent || "").trim().replace(/\s+/g, " ");
      return /^(subscribe|start trial|start free trial|pay|complete order|đăng ký|thanh toán)$/i.test(txt);
    });
    if (match) {
      subBtn = match;
      break;
    }
  }
  if (subBtn && !subBtn.disabled) {
    try {
      sessionStorage.setItem("e0002_checkout_initiated_v1", "1");
    } catch {
      /* ignore */
    }
    if (CHECKOUT_HUD_SSOT?.clickElementReliableSsot) {
      CHECKOUT_HUD_SSOT.clickElementReliableSsot(subBtn);
    } else {
      subBtn.click();
    }
    return true;
  }
  return false;
}

/* ── Top-Frame Bridge & Auto ChatGPT Plan Sync (UI Hosted in Unified HUD) */
let lastKnownCardAlias = "";
let lastDeclineReportedForAlias = "";
let promoGuardLocked = false;
let autoSubmitTimerId = null;
let autoClaimOfferClickedAt = 0;
let autoCheckoutStartedForHref = "";
let lastAutoPlanProbeAt = 0;
let checkoutContextInvalidated = false;
let lastCheckoutStateDetail = { text: "", tone: "info", cardLabel: "", contextInvalidated: false };

function isCheckoutContextInvalidatedError(errOrMsg) {
  return /context\s*invalidated/i.test(String(errOrMsg || ""));
}

function markCheckoutContextInvalidated() {
  checkoutContextInvalidated = true;
  if (autoSubmitTimerId) {
    clearTimeout(autoSubmitTimerId);
    autoSubmitTimerId = null;
  }
  updateHudStatus("E0002 updated — click Reload Page to reconnect.", "warn", "", { contextInvalidated: true });
}

async function sendCheckoutRuntimeMessage(payload) {
  if (checkoutContextInvalidated) {
    return { ok: false, __contextInvalidated: true, error: "Extension context invalidated." };
  }
  return await new Promise((resolve) => {
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      if (val?.__contextInvalidated || isCheckoutContextInvalidatedError(val?.error)) {
        markCheckoutContextInvalidated();
      }
      resolve(val);
    };
    try {
      const maybePromise = chrome.runtime.sendMessage(payload, (resp) => {
        const errMsg = chrome.runtime?.lastError?.message || "";
        if (errMsg) {
          done({ ok: false, __contextInvalidated: isCheckoutContextInvalidatedError(errMsg), error: errMsg });
          return;
        }
        done(resp ?? null);
      });
      if (maybePromise && typeof maybePromise.then === "function") {
        maybePromise
          .then((resp) => done(resp ?? null))
          .catch((err) => {
            const msg = String(err?.message || err || "");
            done({ ok: false, __contextInvalidated: isCheckoutContextInvalidatedError(msg), error: msg });
          });
      }
    } catch (err) {
      const msg = String(err?.message || err || "");
      done({ ok: false, __contextInvalidated: isCheckoutContextInvalidatedError(msg), error: msg });
    }
  });
}

function emitCheckoutBridgeEvent(detail = {}) {
  if (!IS_TOP_FRAME) return;
  try {
    window.dispatchEvent(new CustomEvent("e0002:checkout-state", { detail }));
  } catch {
    /* ignore */
  }
}

function getCheckoutSessionDeclineKey() {
  return `e0002_promo_decline_count:${String(location.pathname || "/checkout")}`;
}

function getCheckoutSessionDeclineCount() {
  try {
    return Number(sessionStorage.getItem(getCheckoutSessionDeclineKey()) || 0);
  } catch {
    return promoGuardLocked ? 1 : 0;
  }
}

function recordCheckoutSessionDecline() {
  promoGuardLocked = true;
  if (autoSubmitTimerId) {
    clearTimeout(autoSubmitTimerId);
    autoSubmitTimerId = null;
  }
  try {
    const next = getCheckoutSessionDeclineCount() + 1;
    sessionStorage.setItem(getCheckoutSessionDeclineKey(), String(next));
    return next;
  } catch {
    return 1;
  }
}

function isOpenAiPromoCheckoutSession() {
  return /chatgpt\.com\/(checkout\/|veterans-claim)/i.test(String(location.href || ""));
}

function updateHudStatus(text, tone = "info", cardLabel = "", extra = null) {
  lastCheckoutStateDetail = {
    text: String(text || ""),
    tone: String(tone || "info"),
    cardLabel: String(cardLabel || lastCheckoutStateDetail.cardLabel || ""),
    contextInvalidated: Boolean(extra?.contextInvalidated || checkoutContextInvalidated),
  };
  emitCheckoutBridgeEvent(lastCheckoutStateDetail);
}

function syncCheckoutCardDropdownUi(res = null) {
  if (res?.alias || res?.last4) {
    lastKnownCardAlias = res.alias || res.last4;
  }
  emitCheckoutBridgeEvent({ cardResponse: res });
}

function detectVisibleCaptchaChallenge() {
  if (!IS_TOP_FRAME) return false;
  try {
    const iframes = Array.from(document.querySelectorAll("iframe")).filter((el) => {
      const src = String(el.getAttribute("src") || el.src || "");
      return /hcaptcha|challenges\.cloudflare\.com|recaptcha/i.test(src) && !/hcaptcha-invisible|checkbox-invisible/i.test(src);
    });
    const hasVisibleIframe = iframes.some((el) => {
      if (!isVisibleElement(el)) return false;
      const rect = el.getBoundingClientRect();
      return rect.width > 40 && rect.height > 40;
    });
    const bodyText = CHECKOUT_HUD_SSOT?.readBoundedTextFast
      ? CHECKOUT_HUD_SSOT.readBoundedTextFast(document.body, 3200)
      : String(document.body?.textContent || "").slice(0, 3200);
    const hasChallengeText = /one more step before you[’']?re done|select the checkbox below to continue/i.test(bodyText);
    if (hasVisibleIframe || hasChallengeText) {
      if (autoSubmitTimerId) {
        clearTimeout(autoSubmitTimerId);
        autoSubmitTimerId = null;
      }
      updateHudStatus(
        "⏸️ Human CAPTCHA required — tick checkbox; auto-syncs P0020 when done",
        "warn",
        lastKnownCardAlias || "",
      );
      try {
        if (sessionStorage.getItem("e0002_captcha_alerted_v1") !== "1") {
          sessionStorage.setItem("e0002_captcha_alerted_v1", "1");
          void sendCheckoutRuntimeMessage({
            type: "E0002_NOTIFY_CHECKOUT_CAPTCHA",
            url: location.href,
            cardAlias: lastKnownCardAlias || "visa-5623",
          });
        }
      } catch {
        /* ignore */
      }
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

function isCheckoutAutoFillPausedByHud() {
  try {
    const until = Number(sessionStorage.getItem("e0002_autofill_pause_until_v1") || 0);
    if (Number.isFinite(until) && until > Date.now()) return true;
    if (until) sessionStorage.removeItem("e0002_autofill_pause_until_v1");
  } catch {
    /* ignore */
  }
  return false;
}

async function requestCheckoutAutofill({ rotate = false, autoSubmit = false, forceSubmit = false } = {}) {
  const declineCount = getCheckoutSessionDeclineCount();
  if (isOpenAiPromoCheckoutSession() && (promoGuardLocked || declineCount >= 1) && autoSubmit && !forceSubmit) {
    updateHudStatus(
      "🛡️ Promo Guard: blocked 2nd auto-submit after 1 decline (protects ₫0 trial)",
      "warn",
    );
    return {
      ok: false,
      promoGuardLocked: true,
      declineCount,
      error: "max_1_failed_card_attempt_guard_active",
    };
  }
  updateHudStatus(rotate ? "Rotating to next vault card…" : "Filling card & billing address…", "info");
  try {
    const res = await sendCheckoutRuntimeMessage({
      type: rotate ? "E0002_ROTATE_CHECKOUT_CARD" : "E0002_EXECUTE_CHECKOUT_AUTOFILL",
      url: location.href,
    });
    if (res?.__contextInvalidated || checkoutContextInvalidated) {
      return { ok: false, contextInvalidated: true, error: res?.error || "Extension context invalidated." };
    }
    if (res && res.ok) {
      lastKnownCardAlias = res.alias || res.last4 || "";
      const cardTag = res.alias ? `${res.alias} (*${res.last4 || ""})` : `*${res.last4 || "card"}`;
      syncCheckoutCardDropdownUi(res);
      updateHudStatus(
        rotate ? `Switched → ${cardTag} & autofilled` : `Autofilled ${cardTag}`,
        "ok",
        cardTag,
      );
      if (IS_TOP_FRAME && /chatgpt\.com\/(checkout\/|veterans-claim)/i.test(String(location.href || ""))) {
        try {
          window.scrollTo(0, document.body.scrollHeight);
          const subCandidates = Array.from(
            document.querySelectorAll('button[type="submit"], button[data-testid*="submit" i], .SubmitButton, button'),
          ).filter(isVisibleElement);
          const subEl = subCandidates.find((el) =>
            /^(subscribe|start trial|start free trial|pay|complete order|đăng ký|thanh toán)$/i.test(
              (el.innerText || el.textContent || "").trim().replace(/\s+/g, " "),
            ),
          );
          if (subEl && typeof subEl.scrollIntoView === "function") {
            subEl.scrollIntoView({ block: "center" });
          }
        } catch {
          /* ignore */
        }
      }
      // Follow-up passes to fill dynamically mounted Billing Address iframe on new Stripe customers
      for (const delayMs of [1800, 3500]) {
        setTimeout(() => {
          if (checkoutContextInvalidated || detectVisibleCaptchaChallenge() || isCheckoutAutoFillPausedByHud()) return;
          void sendCheckoutRuntimeMessage({
            type: "E0002_EXECUTE_CHECKOUT_AUTOFILL",
            url: location.href,
          });
        }, delayMs);
      }
      if (autoSubmit) {
        if (autoSubmitTimerId) clearTimeout(autoSubmitTimerId);
        autoSubmitTimerId = setTimeout(() => {
          autoSubmitTimerId = null;
          if (checkoutContextInvalidated || detectVisibleCaptchaChallenge()) return;
          if (isOpenAiPromoCheckoutSession() && (promoGuardLocked || getCheckoutSessionDeclineCount() >= 1) && !forceSubmit) {
            updateHudStatus(
              "🛡️ Promo Guard: stopped auto-submit after card decline",
              "warn",
              cardTag,
            );
            return;
          }
          void sendCheckoutRuntimeMessage({
            type: "E0002_EXECUTE_CHECKOUT_AUTOFILL",
            url: location.href,
          });
          setTimeout(() => {
            if (detectVisibleCaptchaChallenge()) return;
            const clicked = clickSubscribeSubmitButtonInTopFrame();
            if (clicked) {
              updateHudStatus(`Submitted checkout with ${cardTag}`, "ok", cardTag);
            }
          }, 350);
        }, 5200);
      }
      return res;
    }
    updateHudStatus(res?.error || "Vault card unavailable", "warn");
    return res;
  } catch (err) {
    updateHudStatus(`Autofill error: ${String(err?.message || err)}`, "warn");
    return { ok: false, error: String(err?.message || err) };
  }
}

async function openChatGptStripeBillingPortal({ manual = false } = {}) {
  if (!IS_TOP_FRAME || !/chatgpt\.com/i.test(location.hostname)) return { ok: false, reason: "not_chatgpt" };
  try {
    if (manual) updateHudStatus("Opening Stripe Billing Portal…", "info");
    const sessRes = await fetch("/api/auth/session", { credentials: "include" });
    if (!sessRes.ok) {
      if (manual) updateHudStatus("Not logged in to ChatGPT", "warn");
      return { ok: false, reason: "no_session" };
    }
    const sess = await sessRes.json();
    const token = sess?.accessToken;
    if (!token) {
      if (manual) updateHudStatus("Missing ChatGPT session token", "warn");
      return { ok: false, reason: "missing_token" };
    }
    let portalData = null;
    for (const method of ["POST", "GET"]) {
      const res = await fetch("/backend-api/payments/customer_portal", {
        method,
        headers: {
          authorization: `Bearer ${token}`,
          ...(method === "POST" ? { "content-type": "application/json" } : {}),
        },
        credentials: "include",
        ...(method === "POST" ? { body: JSON.stringify({ return_url: location.href }) } : {}),
      }).catch(() => null);
      if (res && res.ok) {
        portalData = await res.json().catch(() => null);
        if (portalData?.url) break;
      }
    }
    if (portalData?.url) {
      window.open(portalData.url, "_blank", "noopener");
      updateHudStatus("🛡️ Opened Stripe Billing Portal (remove card)", "ok");
      return { ok: true, url: portalData.url };
    }
    if (manual) updateHudStatus("Billing Portal unavailable for current plan", "warn");
    return { ok: false, reason: "portal_url_missing" };
  } catch (err) {
    if (manual) updateHudStatus(`Portal error: ${String(err?.message || err)}`, "warn");
    return { ok: false, error: String(err?.message || err) };
  }
}

async function probeAndSyncChatGptPlan({ manual = false } = {}) {
  if (!IS_TOP_FRAME || !/chatgpt\.com/i.test(location.hostname)) return { ok: false, reason: "not_chatgpt" };
  try {
    if (manual) updateHudStatus("Checking ChatGPT subscription…", "info");
    const sessRes = await fetch("/api/auth/session", { credentials: "include" });
    if (!sessRes.ok) {
      if (manual) updateHudStatus("Not logged in to ChatGPT", "warn");
      return { ok: false, reason: "no_session" };
    }
    const sess = await sessRes.json();
    const token = sess?.accessToken;
    const email = String(sess?.user?.email || "").trim().toLowerCase();
    if (!token || !email) {
      if (manual) updateHudStatus("No active ChatGPT session token", "warn");
      return { ok: false, reason: "missing_token_or_email" };
    }

    const acctRes = await fetch("/backend-api/accounts/check/v4-2023-04-27", {
      headers: { authorization: `Bearer ${token}` },
      credentials: "include",
    });
    if (!acctRes.ok) {
      if (manual) updateHudStatus(`Account check HTTP ${acctRes.status}`, "warn");
      return { ok: false, reason: `http_${acctRes.status}` };
    }
    const acctData = await acctRes.json();
    const accounts = acctData?.accounts || {};
    const defAcct = accounts.default || Object.values(accounts)[0] || {};
    const entitlement = defAcct?.entitlement || {};
    const planType = String(entitlement.subscription_plan || defAcct?.structure?.plan_type || "free").toLowerCase();
    const hasActiveSub = Boolean(entitlement.has_active_subscription) || planType.includes("plus");
    const expiresAt = entitlement.expires_at || null;

    if (!hasActiveSub && !manual) {
      return { ok: true, synced: false, email, planType };
    }

    const syncRes = await sendCheckoutRuntimeMessage({
      type: "E0002_SYNC_CHATGPT_PLUS_PLAN",
      email,
      planType: hasActiveSub ? "plus" : planType,
      hasActiveSubscription: hasActiveSub,
      expiresAt,
      cardAlias: lastKnownCardAlias,
    });
    if (syncRes?.__contextInvalidated || checkoutContextInvalidated) {
      return { ok: false, contextInvalidated: true, email, planType, error: syncRes?.error || "Extension context invalidated." };
    }

    if (syncRes?.ok) {
      sessionStorage.setItem("e0002_plus_synced_v1", `${email}:${hasActiveSub ? "plus" : planType}`);
      const label = hasActiveSub
        ? `✅ Synced ${syncRes?.planPackage || "Plus"} (${email}) → P0020`
        : `Synced ${planType.toUpperCase()} (${email}) → P0020`;
      updateHudStatus(label, "ok");
      if (hasActiveSub) {
        try {
          if (sessionStorage.getItem("e0002_billing_portal_opened_v1") !== "1") {
            sessionStorage.setItem("e0002_billing_portal_opened_v1", "1");
            void openChatGptStripeBillingPortal({ manual: false });
          }
        } catch {
          /* ignore */
        }
      }
      return { ok: true, synced: true, email, planType, syncRes };
    }
    if (manual) {
      updateHudStatus(syncRes?.error || "Failed to sync plan to P0020", "warn");
    }
    return { ok: false, email, planType, error: syncRes?.error };
  } catch (err) {
    if (manual) updateHudStatus(`Sync error: ${String(err?.message || err)}`, "warn");
    return { ok: false, error: String(err?.message || err) };
  }
}

if (IS_TOP_FRAME) {
  window.__E0002CheckoutBridge = {
    requestAutofill: (opts = {}) => requestCheckoutAutofill(opts),
    clickOfferClaim: () => clickOfferClaimButtonInTopFrame(),
    openBillingPortal: (opts = { manual: true }) => openChatGptStripeBillingPortal(opts),
    syncPlan: (opts = { manual: true }) => probeAndSyncChatGptPlan(opts),
    getLastState: () => lastCheckoutStateDetail,
  };
  window.addEventListener("e0002:checkout-cmd", (ev) => {
    const detail = ev?.detail && typeof ev.detail === "object" ? ev.detail : {};
    if (detail.act === "autofill") {
      if (clickOfferClaimButtonInTopFrame()) {
        updateHudStatus("Clicked Claim free offer…", "ok");
        return;
      }
      void requestCheckoutAutofill({ rotate: false, autoSubmit: false });
    } else if (detail.act === "rotate") {
      void requestCheckoutAutofill({ rotate: true, autoSubmit: false });
    } else if (detail.act === "submit") {
      void requestCheckoutAutofill({ rotate: false, autoSubmit: true, forceSubmit: Boolean(detail.forceSubmit) });
    } else if (detail.act === "veterans-1y") {
      if (!/chatgpt\.com\/veterans-claim/i.test(location.href)) {
        updateHudStatus("Navigating to Veterans 1Y claim…", "info");
        location.href = "https://chatgpt.com/veterans-claim";
        return;
      }
      if (clickOfferClaimButtonInTopFrame()) {
        updateHudStatus("Clicked Claim offer…", "ok");
        return;
      }
      void requestCheckoutAutofill({ rotate: false, autoSubmit: true });
    } else if (detail.act === "sync-plan") {
      void probeAndSyncChatGptPlan({ manual: true });
    } else if (detail.act === "billing-portal") {
      void openChatGptStripeBillingPortal({ manual: true });
    }
  });
}

const CHECKOUT_STORAGE_DATA_AUTH = "e0002-databox-auth-v1";
let checkoutE0002SignedIn = false;
try {
  chrome.storage?.local?.get?.([CHECKOUT_STORAGE_DATA_AUTH], (st) => {
    checkoutE0002SignedIn = Boolean(st?.[CHECKOUT_STORAGE_DATA_AUTH]?.access_token);
  });
  chrome.storage?.onChanged?.addListener?.((changes, area) => {
    if (area === "local" && changes[CHECKOUT_STORAGE_DATA_AUTH]) {
      checkoutE0002SignedIn = Boolean(changes[CHECKOUT_STORAGE_DATA_AUTH].newValue?.access_token);
    }
  });
} catch {
  /* ignore */
}

function checkPageDeclineAlert() {
  const alertNodes = document.querySelectorAll(
    '[role="alert"], .FieldError, .StripeElement--invalid, [class*="error" i]',
  );
  for (const node of alertNodes) {
    if (!isVisibleElement(node)) continue;
    const txt = (node.textContent || "").trim();
    if (txt && DECLINE_TEXT_RE.test(txt)) {
      const m = txt.match(DECLINE_TEXT_RE);
      const reason = m ? m[0] : txt.slice(0, 80);
      const decCount = recordCheckoutSessionDecline();
      if (IS_TOP_FRAME) {
        const guardSuffix = isOpenAiPromoCheckoutSession()
          ? " · 🛡️ Promo Guard locked (max 1 attempt)"
          : " — click Next Card";
        updateHudStatus(`⚠️ Declined (${reason})${guardSuffix}`, "warn");
      }
      if (lastKnownCardAlias && lastDeclineReportedForAlias !== lastKnownCardAlias) {
        lastDeclineReportedForAlias = lastKnownCardAlias;
        void sendCheckoutRuntimeMessage({
          type: "E0002_REPORT_CARD_DECLINE",
          alias: lastKnownCardAlias,
          reason,
          declineCode: "generic_decline",
          sessionDeclineCount: decCount,
          url: location.href,
        });
      }
      return true;
    }
  }
  return false;
}

let lastPausedNoticeShown = false;

function tickCheckoutOperator() {
  try {
    if (checkoutContextInvalidated) return;
    if (document.hidden) return;
    if (IS_TOP_FRAME) {
      if (!checkoutE0002SignedIn) return;
      const captchaVisible = detectVisibleCaptchaChallenge();
      const href = String(location.href || "");
      const pausedByHud = isCheckoutAutoFillPausedByHud();

      if (pausedByHud) {
        if (!lastPausedNoticeShown) {
          lastPausedNoticeShown = true;
          updateHudStatus("Auto-fill paused for 5m on this tab — click Paused to resume.", "warn");
        }
        checkPageDeclineAlert();
        return;
      }
      lastPausedNoticeShown = false;

      // Auto-Stage A: auto-click "Claim offer" on /veterans-claim when payment iframe is not mounted yet
      if (
        /chatgpt\.com\/veterans-claim/i.test(href) &&
        !document.querySelector('iframe[src*="elements-inner-payment"]') &&
        Date.now() - autoClaimOfferClickedAt > 4000
      ) {
        if (clickOfferClaimButtonInTopFrame()) {
          autoClaimOfferClickedAt = Date.now();
          updateHudStatus("Clicked Claim offer — loading Stripe checkout…", "info");
        }
      }

      // Auto-Stage B: auto-fill card + VN billing address + auto-click Subscribe when Stripe Payment mounts
      if (
        /chatgpt\.com\/(checkout\/|veterans-claim)/i.test(href) &&
        document.querySelector('iframe[src*="elements-inner-payment"]') &&
        autoCheckoutStartedForHref !== href &&
        !captchaVisible &&
        !promoGuardLocked
      ) {
        autoCheckoutStartedForHref = href;
        sessionStorage.setItem("e0002_checkout_initiated_v1", "1");
        void requestCheckoutAutofill({ rotate: false, autoSubmit: true });
      }

      // Auto-Stage C: auto-sync Plus plan (including 1y Veterans on /veterans-claim) after human CAPTCHA completes
      if (/chatgpt\.com/i.test(location.hostname)) {
        if (/\/(checkout\/|veterans-claim)/i.test(location.pathname) && document.documentElement.dataset.e0002CheckoutFilled) {
          sessionStorage.setItem("e0002_checkout_initiated_v1", "1");
        }
        const checkoutInitiated =
          sessionStorage.getItem("e0002_checkout_initiated_v1") === "1" ||
          /\/payments\/success|\/checkout\/verify/i.test(location.pathname);
        const syncedFlag = sessionStorage.getItem("e0002_plus_synced_v1");
        if (checkoutInitiated && !syncedFlag && !captchaVisible && Date.now() - lastAutoPlanProbeAt > 3500) {
          lastAutoPlanProbeAt = Date.now();
          void probeAndSyncChatGptPlan({ manual: false });
        }
      }
    }
    checkPageDeclineAlert();
  } catch {
    /* ignore */
  }
}

let checkoutMutTimer = null;
function scheduleCheckoutTick() {
  if (checkoutMutTimer || checkoutContextInvalidated || document.hidden) return;
  checkoutMutTimer = setTimeout(() => {
    checkoutMutTimer = null;
    tickCheckoutOperator();
  }, 220);
}

tickCheckoutOperator();
if (document.documentElement && typeof MutationObserver !== "undefined") {
  const checkoutObserver = new MutationObserver(() => scheduleCheckoutTick());
  checkoutObserver.observe(document.documentElement, { childList: true, subtree: true });
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tickCheckoutOperator();
});
setInterval(tickCheckoutOperator, 3000);

chrome.runtime?.onMessage?.addListener?.((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== "object") return false;

  if (msg.type === "E0002_FILL_CHECKOUT_FRAME") {
    const res = fillCheckoutFieldsInCurrentFrame(msg.cardPayload || msg);
    sendResponse(res);
    return false;
  }

  if (
    msg.type === "E0002_TRIGGER_OPERATOR" &&
    (!msg.operatorId || msg.operatorId === "stripe-checkout-autofill")
  ) {
    if (IS_TOP_FRAME) {
      if (clickOfferClaimButtonInTopFrame()) {
        sendResponse({
          ok: true,
          triggered: true,
          operatorId: "stripe-checkout-autofill",
          action: "claimed_free_offer",
        });
        return false;
      }
      requestCheckoutAutofill({ rotate: Boolean(msg.rotate), autoSubmit: Boolean(msg.autoSubmit) })
        .then((r) =>
          sendResponse({
            ok: Boolean(r?.ok),
            triggered: true,
            operatorId: "stripe-checkout-autofill",
            ...r,
          }),
        )
        .catch((err) =>
          sendResponse({ ok: false, operatorId: "stripe-checkout-autofill", error: String(err) }),
        );
      return true;
    }
    return false;
  }

  return false;
});
