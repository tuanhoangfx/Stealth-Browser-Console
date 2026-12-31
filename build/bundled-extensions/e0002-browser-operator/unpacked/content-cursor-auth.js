/**
 * E0002 Universal Vault Auth & Zero-Select Auto-Fill Operator (`content-cursor-auth.js`).
 *
 * - Enforces mandatory E0002 Login (Hub + P0020 Data Box dual-plane user session).
 * - Automatically detects the active website Service AND the currently open P0003 Stealth Browser
 *   Profile (`#0001`..`#9999`, including zero-width title nonce tie-breaking when multiple profiles share URLs).
 * - Auto-matches the exact `(Service, Profile #XXXX)` account from the signed-in user's P0020 `twofa_accounts`
 *   and auto-fills Account/Email/UID -> Password -> 2FA TOTP -> Email OTP WITHOUT manual dropdown selection.
 * - Never solves or clicks through human CAPTCHA/Turnstile challenges.
 */
(() => {
  if (window.top !== window) return;

  const STORAGE_DATA_AUTH = "e0002-databox-auth-v1";
  const HUD_ID = "e0002-cursor-auth-hud";

  const INTERNAL_OR_EXCLUDED_HOST_RE =
    /^(?:localhost|127\.0\.0\.1|0\.0\.0\.0|(?:databox|crm|social|hub|hub-api|sb-api|api|todo|enzy|mie|store|video|landing)\.infi28\.com|(?:databox|crm|social|hub|hub-api|sb-api|api)\.infi\.io\.vn|infi28\.com|infi\.io\.vn)$/i;

  const DEDICATED_OTHER_HUD_HOST_RE =
    /(?:^|\.)(?:airwallex\.com|arkoselabs\.com|funcaptcha\.com|recaptcha\.net|hcaptcha\.com|challenges\.cloudflare\.com)$/i;

  const SERVICE_CATALOG_SSOT = globalThis.__E0002_SERVICE_CATALOG__ || null;
  const HUD_SSOT = globalThis.__HUB_HUD_SSOT__ || null;
  let passSignalCache = typeof WeakMap === "function" ? new WeakMap() : null;

  function readFastBodyText(rootEl = document.body, maxChars = 4200) {
    if (!rootEl) return "";
    if (HUD_SSOT?.readBoundedTextFast) return HUD_SSOT.readBoundedTextFast(rootEl, maxChars);
    return String(rootEl.textContent || "").slice(0, maxChars);
  }

  function queryDeep(selectors) {
    if (HUD_SSOT?.queryAllDeep) {
      return HUD_SSOT.queryAllDeep(selectors, document, { excludeSelector: `#${HUD_ID}, [data-hub-hud]` });
    }
    const sel = Array.isArray(selectors) ? selectors.join(", ") : String(selectors || "");
    try {
      return Array.from(document.querySelectorAll(sel));
    } catch {
      return [];
    }
  }

  function clickReliable(el) {
    if (!el) return false;
    if (HUD_SSOT?.clickElementReliableSsot) {
      return HUD_SSOT.clickElementReliableSsot(el, { highlight: true });
    }
    try {
      el.click();
      return true;
    } catch {
      return false;
    }
  }

  const host = String(window.location.hostname || "").toLowerCase();
  if (!host || INTERNAL_OR_EXCLUDED_HOST_RE.test(host) || DEDICATED_OTHER_HUD_HOST_RE.test(host)) return;
  if (host.endsWith(".czpgo.workers.dev")) return;

  function isCheckoutRoute() {
    const p = String(window.location.pathname || "/");
    return /^\/(?:app\/)?(?:checkout|payment|veterans-claim|billing|subscription|upgrade)/i.test(p);
  }

  function hasCheckoutDomForm() {
    const selectors = [
      "#payment-numberInput",
      'input[autocomplete="cc-number"]',
      'input[name="cardNumber"]',
      'input[data-elements-stable-field-name="cardNumber"]',
      'iframe[src*="elements-inner-payment"]',
      'iframe[src*="checkout.stripe.com"]',
      'iframe[src*="/checkout/"]',
    ];
    for (const sel of selectors) {
      const nodes = Array.from(document.querySelectorAll(sel));
      if (nodes.some((el) => !el.closest(`#${HUD_ID}`) && (el.tagName === "IFRAME" || isVisible(el)))) {
        return true;
      }
    }
    return false;
  }

  function isCheckoutSurface() {
    if (/(?:^|\.)(?:checkout|billing)\.stripe\.com$/i.test(host) || host === "pay.google.com") return true;
    const href = String(window.location.href || "");
    if (/chatgpt\.com\/#pricing/i.test(href)) return true;
    if (/chatgpt\.com\/(?:checkout\/|veterans-claim)/i.test(href)) return true;
    if (/elevenlabs\.io\/(?:app\/)?(?:subscription|billing|checkout)/i.test(href)) return true;
    if (isCheckoutRoute()) return true;
    return hasCheckoutDomForm();
  }

  function isVisible(el) {
    if (HUD_SSOT?.isVisibleHudTarget) {
      return HUD_SSOT.isVisibleHudTarget(el, { minWidth: 12, minHeight: 12 });
    }
    if (!el || typeof el.getBoundingClientRect !== "function") return false;
    const st = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return st.visibility !== "hidden" && st.display !== "none" && Number(st.opacity || "1") > 0.05 && r.width > 12 && r.height > 12;
  }

  function fieldHint(el) {
    if (!el) return "";
    if (HUD_SSOT?.extractElementSignals) {
      return HUD_SSOT.extractElementSignals(el, passSignalCache);
    }
    let labelText = "";
    try {
      if (el.id) {
        const lbl = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
        if (lbl) labelText = lbl.textContent || "";
      }
      if (!labelText) {
        const wrapLabel = el.closest?.("label");
        if (wrapLabel) labelText = wrapLabel.textContent || "";
      }
      const labelledBy = el.getAttribute?.("aria-labelledby");
      if (!labelText && labelledBy) {
        labelText = labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent || "")
          .join(" ");
      }
    } catch {
      /* ignore */
    }
    return `${el.name || ""} ${el.id || ""} ${el.placeholder || ""} ${el.autocomplete || ""} ${el.getAttribute?.("aria-label") || ""} ${el.getAttribute?.("data-testid") || ""} ${labelText}`
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  let kalodataTabSwitchKey = "";
  let kalodataCodeModeKey = "";

  function prepareKalodataLoginForm(idValue = "", hasPassword = true) {
    if (platform.service !== "Kalodata") return { switched: false };
    const pathname = String(window.location.pathname || "/");
    if (!/\/(?:login|sign-in|signin|register|auth)/i.test(pathname)) {
      return { switched: false };
    }
    const cleanId = String(idValue || "").trim();
    const isEmailAccount = cleanId.includes("@");

    const emailFieldVisible = Array.from(
      document.querySelectorAll(
        'input[type="email"], input[id*="email" i], input[name*="email" i], input[placeholder*="email" i]',
      ),
    ).some((el) => isVisible(el) && !el.closest(`#${HUD_ID}`));

    if (isEmailAccount && !emailFieldVisible) {
      const tabKey = `${window.location.pathname}:${cleanId}`;
      if (kalodataTabSwitchKey !== tabKey) {
        const emailTab = Array.from(
          document.querySelectorAll('[role="tab"], button, div, span, a'),
        ).find((el) => {
          if (el.closest(`#${HUD_ID}`) || !isVisible(el)) return false;
          if (el.children.length > 2) return false;
          const txt = String(el.innerText || el.textContent || "").trim();
          return /^(?:e-?mail|đăng\s*nhập\s*bằng\s*email)$/i.test(txt);
        });
        if (emailTab) {
          kalodataTabSwitchKey = tabKey;
          try {
            emailTab.click();
          } catch {
            /* ignore */
          }
          return { switched: true, reason: "email_tab" };
        }
      }
    }

    // Auto-check Kalodata Terms of Service checkbox when present & unchecked
    const checkboxes = Array.from(document.querySelectorAll('input[type="checkbox"]')).filter(
      (cb) => !cb.closest(`#${HUD_ID}`) && !cb.disabled,
    );
    for (const cb of checkboxes) {
      if (!cb.checked && (isVisible(cb) || cb.closest("label, .ant-checkbox-wrapper"))) {
        try {
          cb.click();
        } catch {
          cb.checked = true;
          cb.dispatchEvent(new Event("change", { bubbles: true }));
        }
      }
    }

    // Many Kalodata accounts in P0020 have no static password (`hasPass: false`) -> switch to "Log in with code"
    if (!hasPassword && findPasswordInput()) {
      const codeKey = `${window.location.pathname}:code:${cleanId}`;
      if (kalodataCodeModeKey !== codeKey) {
        const codeSwitch = Array.from(
          document.querySelectorAll("button, a, span, div"),
        ).find((el) => {
          if (el.closest(`#${HUD_ID}`) || !isVisible(el)) return false;
          if (el.children.length > 2) return false;
          const txt = String(el.innerText || el.textContent || "").trim();
          return /^(?:log\s*in\s*with\s*code|đăng\s*nhập\s*bằng\s*mã(?:\s*xác\s*minh)?)$/i.test(txt);
        });
        if (codeSwitch) {
          kalodataCodeModeKey = codeKey;
          try {
            codeSwitch.click();
          } catch {
            /* ignore */
          }
          return { switched: true, reason: "code_mode" };
        }
      }
    }

    return { switched: false };
  }

  const STRICT_NON_AUTH_FIELD_RE =
    /(?:\b(?:search|query|filter|promo|coupon|code|otp|totp|verification|pin|invitee?|invited|invitation|recipient|collaborator|teammate|attendee|participant|assignee|cc|bcc|reply[-_\s]?to|newsletter|waitlist|unsubscribe|referral|payee|beneficiary|mời|người\s*nhận|chia\s*sẻ)\b|\b(?:invite|shared?[-_\s]?(?:with|to|email)|send[-_\s]?to|add[-_\s-]?(?:people|person|user|member|email|friend|family|collaborator|seat)|family[-_\s]?member)\b|người\s*được\s*mời|nhập\s*email\s*muốn\s*mời)/i;

  const CONTEXTUAL_NON_AUTH_FIELD_RE =
    /\b(?:member|family|guest|share|support|ticket|feedback|contact|subscribe|gift|transfer|seat|friend|owner|billing|invoice|notification|thành\s*viên|gia\s*đình|liên\s*hệ)\b/i;

  const NON_AUTH_CONTAINER_RE =
    /(?:\binvit(?:e|ing|ation|ed)\b|\bsend\s+invit(?:e|ation)s?\b|\badd\s+(?:a\s+)?(?:family\s+)?members?\b|\badd\s+people\b|\binvite\s+(?:people|members?|friends?|users?|team|family|to\s+your)\b|\bshare\s+(?:with|this|access|link)\b|\bcollaborators?\b|\bteammates?\b|\bfamily\s+group\b|\bremove\s+member\b|\btransfer\s+ownership\b|\bchange\s+(?:your\s+)?(?:recovery\s+)?email\b|\bupdate\s+(?:your\s+)?email\b|\badd\s+(?:a\s+)?(?:recovery\s+|secondary\s+|backup\s+)?email\b|\bcontact\s+(?:us|support)\b|\bsubmit\s+(?:a\s+)?ticket\b|\bsubscribe\s+to\b|\bnewsletter\b|\bwaitlist\b|\bunsubscribe\b|\byour\s+family\s+on\s+google\b|\bpersonal\s+info\b|\bmời\s+(?:thành\s*viên|người|tham\s*gia|bạn\s*bè|vào\s*nhóm|email)\b|\bgửi\s+lời\s+mời\b|\bthêm\s+(?:thành\s*viên|người)\b|\bnhóm\s+gia\s*đình\b|\bchia\s*sẻ\s+(?:với|quyền)\b|\bthông\s*tin\s+cá\s*nhân\b)/i;

  const EXPLICIT_AUTH_CONTEXT_RE =
    /\b(?:sign\s*in|log\s*in|sign\s*up|log\s*in\s+or\s+sign\s*up|create\s+(?:an?\s+)?account|welcome\s*back|get\s*started|continue\s+with\s+(?:google|microsoft|apple|email)|enter\s+your\s+email\s+to\s+(?:continue|sign\s*in|log\s*in)|đăng\s*nhập|đăng\s*ký)\b/i;

  const NON_AUTH_SETTINGS_PATH_RE =
    /\/(?:invite|invitations|family|families|members|people|team|settings|billing|personal-info|personal_info|support|contact|newsletter|share)(?:\/|$)/i;

  function findSameContainerPassword(el) {
    const scope = el?.closest?.('[role="dialog"], [aria-modal="true"], dialog, form');
    if (scope) {
      return Array.from(scope.querySelectorAll('input[type="password"]')).find(
        (pw) => isVisible(pw) && !pw.disabled && !pw.readOnly && !pw.closest(`#${HUD_ID}`),
      ) || null;
    }
    return findPasswordInput();
  }

  function isNonAuthContainerContext(el, { hasSiblingPassword = false } = {}) {
    if (!el) return true;
    const dialogOrForm =
      el.closest?.('[role="dialog"], [aria-modal="true"], dialog') ||
      el.closest?.("form") ||
      null;
    const section = dialogOrForm || el.closest?.("main, section, article") || null;
    if (!section) return false;
    const headingsText = Array.from(
      section.querySelectorAll('h1, h2, h3, h4, [role="heading"], [data-testid*="title" i]'),
    )
      .map((h) => String(h.innerText || h.textContent || "").trim())
      .join(" ");
    const buttonsText = dialogOrForm
      ? Array.from(dialogOrForm.querySelectorAll('button, [role="button"], input[type="submit"]'))
          .map((b) => String(b.innerText || b.value || b.getAttribute?.("aria-label") || "").trim())
          .join(" ")
      : "";
    const inspectText = dialogOrForm
      ? `${headingsText} ${buttonsText} ${String(dialogOrForm.innerText || "").slice(0, 900)}`
      : headingsText;
    if (!NON_AUTH_CONTAINER_RE.test(inspectText)) return false;
    // Allow explicit login-with-password gates (e.g. "Sign in to accept team invitation") unless button itself sends an invite
    const isSendInviteAction =
      /\b(?:send\s+invit(?:e|ation)|invite\s+member|add\s+member|share\s+(?:access|file|doc)|gửi\s+lời\s+mời|mời\s+thành\s*viên)\b/i.test(
        `${headingsText} ${buttonsText}`,
      );
    if (isSendInviteAction) return true;
    if (hasSiblingPassword && EXPLICIT_AUTH_CONTEXT_RE.test(`${headingsText} ${buttonsText}`)) {
      return false;
    }
    return true;
  }

  function isNonAuthIdentifierField(el, { hasSiblingPassword = false } = {}) {
    if (!el) return true;
    const hint = fieldHint(el);
    if (STRICT_NON_AUTH_FIELD_RE.test(hint)) return true;
    if (!hasSiblingPassword && CONTEXTUAL_NON_AUTH_FIELD_RE.test(hint)) return true;
    if (isNonAuthContainerContext(el, { hasSiblingPassword })) return true;
    return false;
  }

  function canAutoFillIdentifierOnCurrentScreen(idInp, { pwInp = null } = {}) {
    if (!idInp) return false;
    if (host === "accounts.google.com") return true;
    const scopedPw = pwInp || findSameContainerPassword(idInp);
    const sameContainerPw = Boolean(
      scopedPw &&
        (() => {
          const idScope = idInp.closest?.('[role="dialog"], [aria-modal="true"], dialog, form');
          if (!idScope) return true;
          return (
            idScope.contains(scopedPw) ||
            scopedPw.closest?.('[role="dialog"], [aria-modal="true"], dialog, form') === idScope
          );
        })(),
    );
    if (isNonAuthIdentifierField(idInp, { hasSiblingPassword: sameContainerPw })) return false;
    if (sameContainerPw) return true;

    const pathname = String(window.location.pathname || "/");
    if (NON_AUTH_SETTINGS_PATH_RE.test(pathname) && !platform.isDedicatedAuthHost) {
      const explicitAuthScope = idInp.closest?.('[role="dialog"], [aria-modal="true"], dialog, form');
      const scopeText = explicitAuthScope ? String(explicitAuthScope.innerText || "").slice(0, 900) : "";
      return Boolean(explicitAuthScope && EXPLICIT_AUTH_CONTEXT_RE.test(scopeText));
    }
    if (platform.isDedicatedAuthHost) return true;
    if (
      platform.isAuthRoute ||
      /\/(?:login|sign-in|signin|sign-up|signup|register|auth|oauth|sso|verify|two-factor|two_step_verification|2fa|checkpoint|challenge)(?:\/|$)/i.test(
        pathname,
      )
    ) {
      return true;
    }

    const explicitScope = idInp.closest?.('[role="dialog"], [aria-modal="true"], dialog, form');
    if (explicitScope) {
      return EXPLICIT_AUTH_CONTEXT_RE.test(String(explicitScope.innerText || "").slice(0, 1000));
    }
    const isAuthed = Boolean(platform.isAuthedSurface?.(host, pathname));
    if (isAuthed) return false;

    const stage = idInp.closest?.("main, section");
    return Boolean(stage && EXPLICIT_AUTH_CONTEXT_RE.test(String(stage.innerText || "").slice(0, 1000)));
  }

  function isAutoFillEligiblePasswordInput(pwInp) {
    if (!pwInp) return false;
    const pathname = String(window.location.pathname || "/");
    const isAuthed = Boolean(platform.isAuthedSurface?.(host, pathname)) && !platform.isAuthRoute;
    if (!isAuthed) return true;
    const ac = String(pwInp.getAttribute?.("autocomplete") || "").toLowerCase();
    const hint = fieldHint(pwInp);
    // On authenticated settings screens, do not overwrite a "New password / Confirm password" field with the old password
    if (
      ac === "new-password" ||
      /\b(?:new[-_\s]?password|confirm[-_\s]?(?:new[-_\s]?)?password|repeat[-_\s]?password|mật\s*khẩu\s*mới|nhập\s*lại\s*mật\s*khẩu)\b/i.test(
        hint,
      )
    ) {
      return false;
    }
    return !isNonAuthContainerContext(pwInp, { hasSiblingPassword: true });
  }

  function findIdentifierInput(cachedPwInput = undefined) {
    const isKalodataEmailPref =
      platform.service === "Kalodata" &&
      String(activeAccount?.account || "").includes("@");
    const hasPwOnPage = Boolean(cachedPwInput !== undefined ? cachedPwInput : findPasswordInput());
    // Single-pass DOM query (eliminates 12x full-DOM scans) with exact 12-tier precedence ranking
    const rawInputs = queryDeep(
      'input:not([type="hidden"]):not([type="password"]):not([type="checkbox"]):not([type="radio"]):not([type="submit"]):not([type="button"]):not([type="file"])',
    );
    let bestEl = null;
    let bestTier = 99;
    const AUTH_HINT_RE = /\b(?:email|mail|user|login|phone|account|identifier|uid)\b/i;

    for (const el of rawInputs) {
      if (!isVisible(el) || el.disabled || el.readOnly || el.closest(`#${HUD_ID}`)) continue;
      const typeAttr = String(el.getAttribute("type") || "").trim().toLowerCase();
      const nameAttr = String(el.getAttribute("name") || "").trim().toLowerCase();
      const idAttr = String(el.getAttribute("id") || "");
      const placeholderAttr = String(el.getAttribute("placeholder") || "");
      const acAttr = String(el.getAttribute("autocomplete") || "").trim().toLowerCase();

      let tier = 99;
      if (typeAttr === "email") tier = 0;
      else if (nameAttr === "email") tier = 1;
      else if (/email/i.test(idAttr)) tier = 2;
      else if (/email/i.test(placeholderAttr)) tier = 3;
      else if (nameAttr === "identifier") tier = 4;
      else if (nameAttr === "loginfmt") tier = 5;
      else if (nameAttr === "login") tier = 6;
      else if (nameAttr === "username") tier = 7;
      else if (acAttr === "username") tier = 8;
      else if (acAttr === "email") tier = 9;
      else if (typeAttr === "text") tier = 10;
      else if (!typeAttr) tier = 11;

      if (tier >= bestTier) continue;
      const hint = fieldHint(el);
      if (isNonAuthIdentifierField(el, { hasSiblingPassword: hasPwOnPage })) continue;
      if (isKalodataEmailPref && /\bphone\b/i.test(hint) && !/\bemail\b/i.test(hint)) continue;
      if (tier >= 10 && !AUTH_HINT_RE.test(hint)) continue;

      bestEl = el;
      bestTier = tier;
      if (bestTier === 0) break;
    }
    return bestEl;
  }

  function findPasswordInput() {
    return queryDeep('input[type="password"]').find(
      (el) => isVisible(el) && !el.disabled && !el.readOnly && !el.closest(`#${HUD_ID}`),
    );
  }

  function findOtpInputs() {
    const all = queryDeep("input").filter(
      (el) => isVisible(el) && !el.disabled && !el.readOnly && !el.closest(`#${HUD_ID}`) && el.type !== "password" && el.type !== "hidden",
    );
    const multi = all.filter((el) => {
      const hint = fieldHint(el);
      if (/\b(?:invite|member|seat|qty|quantity|amount|birthday|birth|card|cvc|cvv|postal|zip)\b/i.test(hint)) {
        return false;
      }
      return Number(el.maxLength) === 1 || (el.getAttribute("inputmode") === "numeric" && el.clientWidth < 72);
    });
    if (multi.length >= 6) return { mode: "multi", els: multi.slice(0, 6) };
    const single = all.find((el) => {
      const hint = fieldHint(el);
      if (/\b(?:invite|member|seat|qty|quantity|amount|birthday|birth|card|cvc|cvv|postal|zip|promo|coupon|referral|country)\b/i.test(hint)) {
        return false;
      }
      return (
        el.autocomplete === "one-time-code" ||
        /^(?:approvals_code|totppin|app_otp|otp|otc)$/i.test(el.name || "") ||
        /\b(?:one-time|verification\s*code|security\s*code|authenticator|6-digit|totp|2fa|otp|approvals_code)\b/i.test(hint) ||
        (/\bcode\b/i.test(hint) && !/\b(?:postal|zip|promo|coupon|referral|country)\b/i.test(hint))
      );
    });
    return single ? { mode: "single", els: [single] } : null;
  }

  function hasAuthDomForm() {
    const pwInp = findPasswordInput() || null;
    if (pwInp && isAutoFillEligiblePasswordInput(pwInp)) return true;
    if (findOtpInputs()) return true;
    const idInp = findIdentifierInput(pwInp);
    if (!idInp) return false;
    return canAutoFillIdentifierOnCurrentScreen(idInp, { pwInp });
  }

  function resolveLocalPlatformSpec() {
    if (SERVICE_CATALOG_SSOT?.resolveHudPlatformSpec) {
      return SERVICE_CATALOG_SSOT.resolveHudPlatformSpec(window.location.href, {
        hasPasswordInput: Boolean(findPasswordInput()),
      });
    }
    const pathname = String(window.location.pathname || "/");
    const cleanHost = host.replace(/^(?:www|app|auth|login|accounts|account|id|sso)\./, "");
    const stem = cleanHost.split(".")[0] || "Vault";
    const serviceLabel = stem.charAt(0).toUpperCase() + stem.slice(1);
    return {
      service: serviceLabel,
      accent: "#6366f1",
      badgeBg: "rgba(99,102,241,0.18)",
      badgeColor: "#a5b4fc",
      loginUrl: window.location.href,
      matchesHost: () => true,
      alwaysMount: (_h, p) => /\/(?:login|sign-in|signin|auth|two-factor|2fa|verify)/i.test(p),
      isAuthedSurface: () => false,
      compactOnAuthedChat: null,
      twoStepEmailFirst: !findPasswordInput(),
      isDynamic: true,
      pathname,
    };
  }

  function setNativeInputValue(el, value) {
    if (!el || value === undefined || value === null) return false;
    if (HUD_SSOT?.setNativeInputValueSsot) {
      return HUD_SSOT.setNativeInputValueSsot(el, value, { blur: false, highlight: true });
    }
    const str = String(value);
    const proto =
      el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, "value");
    try {
      el.focus();
    } catch {
      /* ignore */
    }
    if (desc && typeof desc.set === "function") {
      desc.set.call(el, str);
    } else {
      el.value = str;
    }
    el.dispatchEvent(new InputEvent("input", { bubbles: true, data: str, inputType: "insertText" }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function hasHumanTurnstileGate() {
    const bodyText = readFastBodyText(document.body, 3200).toLowerCase();
    if (
      bodyText.includes("before continuing, we need to be sure you are human") ||
      bodyText.includes("verify you are human") ||
      bodyText.includes("complete the verification challenge") ||
      bodyText.includes("xác nhận bạn không phải là rô-bốt") ||
      bodyText.includes("i'm not a robot")
    ) {
      return true;
    }
    return Boolean(
      document.querySelector(
        'iframe[src*="challenges.cloudflare.com"], iframe[src*="hcaptcha.com"], iframe[src*="recaptcha"], iframe[src*="arkoselabs.com"], iframe[src*="funcaptcha.com"], .g-recaptcha',
      ),
    );
  }

  function clickContinueEmailButton() {
    if (host === "accounts.google.com") {
      const gBtn = ['#identifierNext button', '#passwordNext button', '#totpNext button', '#identifierNext [role="button"]', '#passwordNext [role="button"]', '#totpNext [role="button"]']
        .map((sel) => document.querySelector(sel))
        .find((el) => el && isVisible(el) && !el.disabled && !el.closest(`#${HUD_ID}`));
      if (gBtn) {
        return clickReliable(gBtn);
      }
    }
    const btns = queryDeep('button, [role="button"], input[type="submit"]').filter(
      (el) => isVisible(el) && !el.disabled && !el.closest(`#${HUD_ID}`),
    );
    const hit = btns.find((el) =>
      /^(?:continue(?:\s+with\s+email)?|next|sign\s+in\s+with\s+email|tiếp(?:\s+tục)?)$/i.test(
        String(el.textContent || el.value || "").trim(),
      ),
    );
    if (!hit) return false;
    return clickReliable(hit);
  }

  function isLikelyEmailOtpPrompt() {
    const txt = readFastBodyText(document.body, 2600).toLowerCase();
    if (/\b(?:authenticator\s*app|google\s*authenticator|two-factor\s*authentication\s*app|totp)\b/i.test(txt)) {
      return false;
    }
    return /\b(?:check\s+your\s+email|sent\s+(?:a\s+)?(?:code|verification)|we\s+emailed|email\s+code|mã\s+đã\s+gửi\s+tới\s+email)\b/i.test(
      txt,
    );
  }

  function buildZeroWidthNonce() {
    const bits = Math.floor(Math.random() * 4096)
      .toString(2)
      .padStart(12, "0");
    return (
      "\u200B" +
      bits
        .split("")
        .map((b) => (b === "1" ? "\u200D" : "\u200C"))
        .join("") +
      "\u200B"
    );
  }

  async function readElevenLabsFirebaseSession() {
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open("firebaseLocalStorageDb", 1);
        req.onerror = () => resolve(null);
        req.onsuccess = () => {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains("firebaseLocalStorage")) {
              resolve(null);
              return;
            }
            const tx = db.transaction(["firebaseLocalStorage"], "readonly");
            const allReq = tx.objectStore("firebaseLocalStorage").getAll();
            allReq.onerror = () => resolve(null);
            allReq.onsuccess = () => {
              const rows = Array.isArray(allReq.result) ? allReq.result : [];
              for (const row of rows) {
                const val = row?.value && typeof row.value === "object" ? row.value : row;
                const tok = val?.stsTokenManager?.accessToken;
                if (tok) {
                  resolve({
                    email: String(val.email || "").trim().toLowerCase(),
                    uid: String(val.uid || ""),
                    idToken: String(tok),
                    refreshToken: String(val?.stsTokenManager?.refreshToken || ""),
                  });
                  return;
                }
              }
              resolve(null);
            };
          } catch {
            resolve(null);
          }
        };
      } catch {
        resolve(null);
      }
    });
  }

  // Optional handoff query hints (`?e0002_email=...&e0002_browser=...`)
  const urlParams = new URLSearchParams(window.location.search || "");
  const hintEmail = String(urlParams.get("e0002_email") || "").trim().toLowerCase();
  const hintBrowser = String(urlParams.get("e0002_browser") || "").trim();

  let hudMounted = false;
  let forceMountedByTrigger = false;
  let platform = resolveLocalPlatformSpec();
  let accounts = [];
  let activeAccount = null;
  let detectedProfileCode = "";
  let autoMatchedFlag = false;
  let authRequiredState = false;
  let signedInUserLabel = "";
  let lastVerifiedPwSource = "";
  let didAutoDashboardSync = false;
  let autoFillEnabled = true;
  const STORAGE_AUTOFILL_PAUSE_UNTIL = "e0002_autofill_pause_until_v1";
  const AUTOFILL_PAUSE_DURATION_MS = 5 * 60_000;
  let autoAdvancedEmailKey = "";
  let autoAdvancedPasswordKey = "";
  let autoTriedGoogleBackupPw = false;
  let autoClickedGoogleChooserKey = "";
  let autoClickedGoogleChallengeChoiceKey = "";
  let autoFilledRecoveryEmailKey = "";
  let autoSubmittedTotpKey = "";
  let autoFilledTotpKey = "";
  let autoPolledEmailOtpKey = "";
  let waitingManualGoogleGate = false;
  let autoOtpRetryTimer = null;
  let refreshInFlight = false;
  let assistRetryCount = 0;
  let assistRetryTimer = null;
  let totpTickerId = null;
  let totpFetchInFlight = false;
  let lastTotpFetchedEpoch = -1;
  let syncedPlanBadgeText = "";
  let captureBarDismissedKey = "";
  let captureBarVisible = false;
  let captureManualOpen = false;
  let ddOpen = false;
  let ddSearchQuery = "";
  let lastExtractedMagicLink = "";
  const HUD_ICONS = HUD_SSOT?.HUB_HUD_ICONS || {};
  const formatHudShortcut = (combo) =>
    HUD_SSOT?.formatHubShortcutCombo ? HUD_SSOT.formatHubShortcutCombo(combo) : combo;
  const HUD_TOGGLE_SHORTCUT = formatHudShortcut("Ctrl+Shift+X");
  let p0003AutoLoginProbeSeq = 0;
  let activeRailTab = "vault";
  let railTabUserToggled = false;
  let hudCollapsed = false;
  let mountedHud = null;
  let webDrawerOpen = false;
  let actionDrawerOpen = false;
  let selectedP0020ActionId = "reauth_session_sso";
  let p0020ActionRunning = false;
  let actDdOpen = false;
  let actDdQuery = "";
  let lastActResultCopyText = "";
  const optimisticActionLastRunsByAccount = new Map();
  let webSheetRows = [];
  let webSheetQuery = "";
  let webSheetLoaded = false;
  let webSheetRetryCount = 0;
  let webSheetRetryTimer = null;
  let extensionContextInvalidated = false;
  let webSheetFilterMode = "all";
  let webSheetSelectedIdx = 0;
  let webSheetPinnedUrls = [];
  let webSheetPinnedSet = new Set();
  let webSheetRecentMap = {};
  let lastHudShortcutAt = 0;
  let checkoutDrawerOpen = false;
  let checkoutDrawerUserToggled = false;
  let chkCardsPool = [];
  let chkCardsLoaded = false;
  let chkCardsLoading = false;
  let lastKnownCardAlias = "";
  let chkDdOpen = false;
  let chkDdQuery = "";
  let lastDynamicProbeHref = "";
  let autoReportedFaultKey = "";
  const STORAGE_PENDING_CAPTURE = "e0002-pending-vault-capture-v1";

  function escapeHudHtml(raw) {
    if (HUD_SSOT?.escapeHudHtml) return HUD_SSOT.escapeHudHtml(raw);
    return String(raw ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeHudWebPinKey(rawUrl = "") {
    if (HUD_SSOT?.normalizeWebPinKey) return HUD_SSOT.normalizeWebPinKey(rawUrl);
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return "";
    try {
      const parsed = new URL(trimmed);
      const protocol = parsed.protocol.toLowerCase();
      const hostName = parsed.hostname.toLowerCase();
      const port = parsed.port ? `:${parsed.port}` : "";
      let pathname = parsed.pathname || "/";
      if (pathname.length > 1) pathname = pathname.replace(/\/+$/, "");
      const search = parsed.search || "";
      return `${protocol}//${hostName}${port}${pathname === "/" && !search ? "" : pathname}${search}`;
    } catch {
      return trimmed.toLowerCase().replace(/\/+$/, "");
    }
  }

  function applyHudWebPrefs(rawPrefs) {
    const obj = rawPrefs && typeof rawPrefs === "object" ? rawPrefs : {};
    const list = Array.isArray(obj.pinnedUrls)
      ? obj.pinnedUrls.map((u) => normalizeHudWebPinKey(u)).filter(Boolean)
      : [];
    webSheetPinnedUrls = [...new Set(list)];
    webSheetPinnedSet = new Set(webSheetPinnedUrls);
    webSheetRecentMap =
      obj.recentLinks && typeof obj.recentLinks === "object" ? { ...obj.recentLinks } : {};
  }

  let root = null;
  let els = {};

  function generateStandardPasswordForService(serviceName = "") {
    const bytes = new Uint8Array(2);
    if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(bytes);
    } else {
      bytes[0] = Math.floor(Math.random() * 256);
      bytes[1] = Math.floor(Math.random() * 256);
    }
    const c1 = String.fromCharCode(65 + (bytes[0] % 26));
    const c2 = String.fromCharCode(65 + (bytes[1] % 26));
    const svc = String(serviceName || "").trim();
    const suffix = /^(?:chatgpt|openai)$/i.test(svc)
      ? "@22222"
      : /^(?:u-?next)$/i.test(svc)
        ? "A2"
        : "@2";
    return `open${c1}${c2}${suffix}`;
  }

  function extractTotpSecretLocal(rawInput = "") {
    const s = String(rawInput || "").trim();
    if (!s) return "";
    if (/^otpauth:\/\//i.test(s)) {
      try {
        const u = new URL(s);
        const sec = String(u.searchParams.get("secret") || "")
          .toUpperCase()
          .replace(/[^A-Z2-7]/g, "");
        return sec.length >= 16 ? sec : "";
      } catch {
        return "";
      }
    }
    const cleaned = s.toUpperCase().replace(/[\s-]+/g, "");
    if (/^[A-Z2-7]{16,128}=*$/.test(cleaned)) {
      return cleaned.replace(/=+$/, "");
    }
    return "";
  }

  function shouldMountNow() {
    if (forceMountedByTrigger) return true;
    if (isCheckoutSurface()) return true;
    platform = resolveLocalPlatformSpec();
    const pathname = String(window.location.pathname || "/");
    if (platform.alwaysMount(host, pathname)) return true;
    if (!platform.isDynamic && hasAuthDomForm()) return true;
    if (platform.isDynamic && hasAuthDomForm()) return true;
    return false;
  }

  function hasUsableVaultCredentials() {
    return Boolean(
      activeAccount &&
        (activeAccount.password ||
          activeAccount.hasTotp ||
          activeAccount.mailRecover ||
          activeAccount.serviceUid),
    );
  }

  function resolveFlexibleRailTabForEnvironment({
    onCheckout = false,
    isIdleSurface = false,
    respData = null,
  } = {}) {
    if (onCheckout) return "pay";
    if (captureBarVisible) return "capture";
    const pathname = String(window.location.pathname || "/");
    const hasAuthForm = hasAuthDomForm();
    if (hasAuthForm || platform.isDedicatedAuthHost || platform.isAuthRoute) {
      return "vault";
    }
    const isAuthSurface = Boolean(platform.alwaysMount?.(host, pathname));
    const isAuthedBrowsingSurface = Boolean(platform.isAuthedSurface?.(host, pathname));
    const hasBoundService = Boolean(respData?.hasProfileBoundService);
    if (
      isIdleSurface ||
      isAuthedBrowsingSurface ||
      (!hasBoundService && !isAuthSurface && !hasUsableVaultCredentials())
    ) {
      return "web";
    }
    return "vault";
  }

  function applyFlexibleRailTabForEnvironment(options = {}) {
    if (railTabUserToggled || checkoutDrawerUserToggled || captureBarVisible) return null;
    const nextTab = resolveFlexibleRailTabForEnvironment(options);
    if (nextTab === "pay") {
      setCheckoutDrawerOpen(true, { expandBody: true, autoTriggered: true });
      return "pay";
    }
    if (nextTab === "capture") {
      setActiveRailTab("capture", { expand: true });
      return "capture";
    }
    const keepCollapsed = Boolean(options.keepCollapsed || hudCollapsed);
    setActiveRailTab(nextTab, { expand: !keepCollapsed });
    if (nextTab === "web" && !keepCollapsed && !document.hidden && !webSheetLoaded && !authRequiredState) {
      loadHudWebSheetDirectory(false);
    }
    return nextTab;
  }

  function syncHudCollapseAndGate() {
    if (!hudMounted) return;
    if (mountedHud) {
      mountedHud.setCollapsed(hudCollapsed);
    } else if (root) {
      root.classList.toggle("is-collapsed", hudCollapsed);
    }
    if (els.minBtn) {
      els.minBtn.textContent = hudCollapsed ? "+" : "−";
      els.minBtn.title = hudCollapsed
        ? `Expand Vault HUD (${HUD_TOGGLE_SHORTCUT})`
        : `Minimize to corner pill (${HUD_TOGGLE_SHORTCUT})`;
    }
    if (authRequiredState) {
      if (els.loginGate) els.loginGate.style.display = hudCollapsed ? "none" : "flex";
      if (els.body) els.body.style.display = "none";
    } else {
      if (els.loginGate) els.loginGate.style.display = "none";
      if (els.body) els.body.style.display = hudCollapsed ? "none" : "flex";
    }
  }

  function setHudCollapsed(nextCollapsed) {
    hudCollapsed = Boolean(nextCollapsed);
    if (hudCollapsed) {
      setCustomDropdownOpen(false);
      setUnifiedCheckoutDdOpen(false);
    } else if (activeRailTab === "web" && !webSheetLoaded && !authRequiredState) {
      loadHudWebSheetDirectory(false);
    }
    syncHudCollapseAndGate();
  }

  function setActiveRailTab(nextTab = "vault", { expand = true } = {}) {
    const tab =
      nextTab === "pay" || nextTab === "web" || nextTab === "capture" || nextTab === "action"
        ? nextTab
        : "vault";
    activeRailTab = tab;
    checkoutDrawerOpen = tab === "pay";
    webDrawerOpen = tab === "web";
    captureBarVisible = tab === "capture";
    actionDrawerOpen = tab === "action";
    if (!checkoutDrawerOpen) {
      setUnifiedCheckoutDdOpen(false);
    }
    if (!actionDrawerOpen) {
      setP0020ActionDdOpen(false);
    }
    if (tab !== "vault") {
      setCustomDropdownOpen(false);
    }

    if (expand && hudCollapsed) {
      hudCollapsed = false;
    }

    const railMap = [
      ["vault", els.railVaultBtn, els.vaultPanel],
      ["pay", els.checkoutBtn, els.checkoutDrawer],
      ["web", els.webBtn, els.webDrawer],
      ["capture", els.captureOpenBtn, els.captureBar],
      ["action", els.actionTabBtn, els.actionPanel],
    ];
    for (const [id, btn, panel] of railMap) {
      const isOn = id === tab;
      if (btn) {
        btn.classList.toggle("is-active", isOn);
        btn.setAttribute("aria-pressed", isOn ? "true" : "false");
      }
      if (panel) {
        panel.style.display = isOn ? "flex" : "none";
      }
    }
    if (tab === "action") {
      renderP0020ActionUi();
    }
    syncHudCollapseAndGate();
  }

  function ensureHudDom() {
    if (hudMounted && root && document.getElementById(HUD_ID)) return;
    platform = resolveLocalPlatformSpec();
    if (hintEmail && hintEmail.includes("@")) {
      chrome.runtime.sendMessage({
        type: "E0002_VAULT_SET_ACTIVE",
        service: platform.service,
        email: hintEmail,
        browser: hintBrowser,
      });
    }

    const genLabel = /^(?:chatgpt|openai)$/i.test(platform.service)
      ? "Gen openXX@22222"
      : /^(?:u-?next)$/i.test(platform.service)
        ? "Gen openXXA2"
        : "Gen openXX@2";
    const monogram = escapeHudHtml(String(platform.service || "V").trim().slice(0, 1).toUpperCase() || "V");

    const hudMarkup = `
      <aside id="e0002-cur-rail" class="e0002-v2-rail">
        <div class="e0002-v2-rail-top">
          <div id="e0002-cur-dot" class="e0002-v2-monogram" style="color:${platform.accent};" title="${escapeHudHtml(platform.service)} · E0002 Split-Rail">${monogram}</div>
          <button type="button" id="e0002-cur-rail-vault" class="e0002-v2-rail-btn is-active" data-rail-tab="vault" data-tone="indigo" title="Auth Vault Inspector (${formatHudShortcut("Alt+1")})" aria-label="Auth Vault Inspector" aria-pressed="true">
            ${HUD_ICONS.shield || "V"}
          </button>
          <button type="button" id="e0002-cur-checkout-btn" class="e0002-v2-rail-btn" data-rail-tab="pay" data-tone="emerald" title="Checkout Card Vault · P0020 (${formatHudShortcut("Alt+2")})" aria-label="Checkout Card Vault" aria-pressed="false">
            ${HUD_ICONS.creditCard || "P"}
          </button>
          <button type="button" id="e0002-cur-web-btn" class="e0002-v2-rail-btn" data-rail-tab="web" data-tone="sky" title="Web Sheet Quick-Navigator (${formatHudShortcut("Alt+3")})" aria-label="Web Sheet Quick-Navigator" aria-pressed="false">
            ${HUD_ICONS.globe || "W"}
            <span id="e0002-cur-web-count" class="e0002-v2-rail-badge" hidden>0</span>
          </button>
          <button type="button" id="e0002-cur-action-tab-btn" class="e0002-v2-rail-btn" data-rail-tab="action" data-tone="emerald" title="P0020 Action Workflows (${formatHudShortcut("Alt+4")})" aria-label="P0020 Action Workflows" aria-pressed="false">
            ${HUD_ICONS.zap || "A"}
          </button>
          <button type="button" id="e0002-cur-capture-open" class="e0002-v2-rail-btn" data-rail-tab="capture" data-tone="amber" title="Save / Rotate Credential -> P0020 (${formatHudShortcut("Alt+5")})" aria-label="Save or Rotate Credential" aria-pressed="false">
            ${HUD_ICONS.plusCircle || "+"}
          </button>
        </div>
        <button type="button" id="e0002-cur-sync-btn" class="e0002-v2-rail-btn e0002-v2-rail-btn--plan" title="Run API / MS Graph / P0020 Quota-Probe &amp; sync Plan/Health" aria-label="Check Plan and Health">
          ${HUD_ICONS.activity || "H"}
        </button>
      </aside>

      <div class="e0002-v2-main">
        <header id="e0002-cur-hdr" class="e0002-v2-hdr">
          <div class="e0002-v2-hdr-left">
            <span id="e0002-cur-slot" class="e0002-v2-slot-pill">#----</span>
            <span id="e0002-cur-title" class="e0002-v2-title">${escapeHudHtml(platform.service)}</span>
            <span id="e0002-cur-auto-pill" class="e0002-v2-auto-pill" hidden>Auto</span>
          </div>
          <div class="e0002-v2-hdr-right">
            <span id="e0002-cur-user" class="e0002-v2-user-pill" hidden></span>
            <button type="button" id="e0002-cur-theme" class="e0002-v2-icon-btn" title="Switch HUD theme (Dark / Light)" aria-label="Switch HUD theme">${HUD_ICONS.sun || "☀"}</button>
            <button type="button" id="e0002-cur-refresh" class="e0002-v2-icon-btn" title="Refresh P0003 profile &amp; P0020 vault" aria-label="Refresh profile and vault">${HUD_ICONS.refresh || "↻"}</button>
            <button type="button" id="e0002-cur-min" class="e0002-v2-icon-btn" title="Minimize to corner pill (${HUD_TOGGLE_SHORTCUT})" aria-label="Minimize HUD">−</button>
          </div>
        </header>

        <div id="e0002-cur-login-gate" class="e0002-v2-body" style="display:none;">
          <div style="font-size:11px;color:#fde68a;background:rgba(245,158,11,0.12);border:1px solid rgba(251,191,36,0.28);border-radius:8px;padding:6px 8px;line-height:1.35;">
            Sign in required to sync and auto-fill from your P0020 account.
          </div>
          <button type="button" id="e0002-cur-auth-p0003-btn" class="e0002-btn e0002-btn--sm" style="display:none;width:100%;border-color:rgba(99,102,241,0.45);background:rgba(99,102,241,0.16);color:#c7d2fe;">
            Continue with P0003
          </button>
          <input id="e0002-cur-auth-login" class="e0002-field" type="text" placeholder="Username, email, or phone" autocomplete="username" />
          <input id="e0002-cur-auth-pass" class="e0002-field" type="password" placeholder="Hub / P0020 Password" autocomplete="current-password" />
          <button type="button" id="e0002-cur-auth-btn" class="e0002-btn e0002-btn--indigo">
            ${HUD_ICONS.logIn || ""}
            <span>Sign In &amp; Auto-Fill</span>
          </button>
          <div id="e0002-cur-auth-msg" style="font-size:10.5px;color:#8a93b2;line-height:1.3;">Use your Tool Hub (P0004) / Data Box (P0020) login.</div>
        </div>

        <div id="e0002-cur-body" class="e0002-v2-body">
          <div id="e0002-cur-vault-panel" class="e0002-v2-panel">
            <div id="e0002-cur-dd-wrap" style="position:relative;display:flex;align-items:center;gap:6px;">
              <select id="e0002-cur-select" hidden aria-hidden="true">
                <option value="">Detecting P0003 profile &amp; P0020 vault...</option>
              </select>
              <button type="button" id="e0002-cur-dd-trigger" class="e0002-dd-trigger" aria-haspopup="listbox" aria-expanded="false">
                <span id="e0002-cur-dd-label" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Detecting P0003 profile &amp; P0020 vault...</span>
                <span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
                  <span id="e0002-cur-dd-badge" style="font-size:9.5px;padding:1px 6px;border-radius:999px;background:rgba(99,102,241,0.2);border:1px solid rgba(129,140,248,0.34);color:#c7d2fe;font-weight:600;" hidden>Auto</span>
                  ${HUD_ICONS.chevronDown || '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8a93b2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'}
                </span>
              </button>
              <div id="e0002-cur-dd-panel" class="e0002-dd-panel" role="listbox">
                <div style="position:relative;display:flex;align-items:center;">
                  <input id="e0002-cur-dd-search" class="e0002-field" type="text" placeholder="Filter #profile or account..." autocomplete="off" style="height:28px;padding-right:24px;font-size:11px;" />
                  <button type="button" id="e0002-cur-dd-clear" title="Clear search" style="position:absolute;right:5px;background:transparent;border:none;color:#8a93b2;cursor:pointer;font-size:13px;line-height:1;padding:2px 4px;" hidden>×</button>
                </div>
                <div id="e0002-cur-dd-list" class="e0002-dd-list"></div>
              </div>
            </div>

            <div id="e0002-cur-cred-meta" class="e0002-v2-kv-card">
              <div id="e0002-cur-unbound-notice" class="e0002-v2-notice" hidden></div>
              <div class="e0002-v2-kv-row">
                <div class="e0002-v2-kv-info">
                  <div class="e0002-v2-kv-label">Account</div>
                  <div id="e0002-cur-kv-account" class="e0002-v2-kv-val">—</div>
                </div>
                <div class="e0002-v2-kv-actions">
                  <button type="button" id="e0002-cur-copy-email" class="e0002-btn e0002-btn--xs" title="Copy account email / UID" aria-label="Copy account">${HUD_ICONS.copy || "Copy"}</button>
                  <button type="button" id="e0002-cur-fill-email" class="e0002-btn e0002-btn--xs e0002-btn--indigo">Fill</button>
                </div>
              </div>
              <div class="e0002-v2-kv-row">
                <div class="e0002-v2-kv-info">
                  <div class="e0002-v2-kv-label">Password</div>
                  <div id="e0002-cur-kv-pass" class="e0002-v2-kv-val e0002-v2-kv-val--mono">—</div>
                </div>
                <div class="e0002-v2-kv-actions">
                  <button type="button" id="e0002-cur-backup-pw" class="e0002-btn e0002-btn--xs" title="Fill backup password">Backup</button>
                  <button type="button" id="e0002-cur-fill-pw" class="e0002-btn e0002-btn--xs e0002-btn--cyan">Fill</button>
                </div>
              </div>
              <div class="e0002-v2-kv-row">
                <div class="e0002-v2-kv-info">
                  <div id="e0002-cur-kv-totp-label" class="e0002-v2-kv-label">2FA TOTP</div>
                  <div id="e0002-cur-kv-totp" class="e0002-v2-kv-val e0002-v2-kv-val--totp e0002-v2-kv-val--clickable" title="Click to copy live 2FA code">None</div>
                </div>
                <div class="e0002-v2-kv-actions">
                  <button type="button" id="e0002-cur-copy-totp" class="e0002-btn e0002-btn--xs" title="Copy live 2FA TOTP code" aria-label="Copy 2FA TOTP">${HUD_ICONS.copy || "Copy"}</button>
                  <button type="button" id="e0002-cur-totp-btn" class="e0002-btn e0002-btn--xs e0002-btn--violet">Fill 2FA</button>
                </div>
              </div>
            </div>

            <div class="e0002-v2-action-strip">
              <button type="button" id="e0002-cur-otp-btn" class="e0002-btn e0002-btn--sm e0002-btn--teal" title="Fetch Email OTP from P0011/P0020 and fill">${HUD_ICONS.zap || ""}<span>OTP</span></button>
              <button type="button" id="e0002-cur-magic-btn" class="e0002-btn e0002-btn--sm e0002-btn--cyan" title="Extract verification Magic Link from P0011/P0020 mailbox, copy &amp; open">${HUD_ICONS.externalLink || ""}<span>Magic</span></button>
              <button type="button" id="e0002-cur-open-mail" class="e0002-btn e0002-btn--sm" title="Copy mailbox password &amp; open Mail Recover webmail tab">${HUD_ICONS.mail || ""}<span>Mail</span></button>
            </div>

            <div class="e0002-v2-sub-bar">
              <span id="e0002-cur-plan-pill" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Plan: —</span>
              <button type="button" id="e0002-cur-google-oauth-btn" class="e0002-btn e0002-btn--xs e0002-btn--cyan" style="height:22px;flex-shrink:0;" hidden title="1-Click Continue with Google using linked mail_google">${HUD_ICONS.externalLink || ""}<span>Google OAuth</span></button>
              <button type="button" id="e0002-cur-relogin-btn" class="e0002-btn e0002-btn--xs" style="height:22px;flex-shrink:0;" title="Open ${escapeHudHtml(platform.service)} sign-in URL">${HUD_ICONS.rotateCcw || ""}<span>Login Flow</span></button>
            </div>
          </div>

          <div id="e0002-cur-checkout-drawer" class="e0002-v2-panel" style="display:none;padding:8px 9px;border-radius:10px;background:#1a2140;border:1px solid rgba(52,211,153,0.34);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span id="e0002-cur-chk-title" style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;color:#a7f3d0;">${HUD_ICONS.creditCard || ""}<span>Card Vault</span></span>
              <div style="display:flex;align-items:center;gap:4px;">
                <span id="e0002-cur-chk-count" style="font-size:9.5px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.16);color:#6ee7b7;font-weight:600;">Vault</span>
                <button type="button" id="e0002-cur-chk-refresh" class="e0002-btn e0002-btn--xs" title="Reload active P0020 Cards">${HUD_ICONS.refresh || "↻"}</button>
              </div>
            </div>
            <div id="e0002-cur-chk-dd-wrap" style="position:relative;display:flex;align-items:center;gap:5px;">
              <select id="e0002-cur-chk-select" hidden aria-hidden="true">
                <option value="">-- P0020 Card Vault --</option>
              </select>
              <button type="button" id="e0002-cur-chk-dd-trigger" class="e0002-dd-trigger" aria-haspopup="listbox" aria-expanded="false">
                <span id="e0002-cur-chk-dd-label" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Loading P0020 Card Vault...</span>
                <span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
                  <span id="e0002-cur-chk-dd-badge" style="font-size:9.5px;padding:1px 5px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.34);color:#a7f3d0;font-weight:600;" hidden></span>
                  ${HUD_ICONS.chevronDown || '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8a93b2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'}
                </span>
              </button>
              <button type="button" data-e0002-chk-act="rotate" class="e0002-btn e0002-btn--amber" style="height:31px;padding:0 8px;">Next</button>
              <div id="e0002-cur-chk-dd-panel" class="e0002-dd-panel" role="listbox">
                <div style="position:relative;display:flex;align-items:center;">
                  <input id="e0002-cur-chk-dd-search" class="e0002-field" type="text" placeholder="Filter card alias or *last4..." autocomplete="off" style="height:28px;padding-right:24px;font-size:11px;" />
                  <button type="button" id="e0002-cur-chk-dd-clear" title="Clear search" style="position:absolute;right:5px;background:transparent;border:none;color:#8a93b2;cursor:pointer;font-size:13px;line-height:1;padding:2px 4px;" hidden>×</button>
                </div>
                <div id="e0002-cur-chk-dd-list" class="e0002-dd-list"></div>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
              <button type="button" data-e0002-chk-act="autofill" class="e0002-btn e0002-btn--sm e0002-btn--emerald">Autofill Card</button>
              <button type="button" data-e0002-chk-act="submit" class="e0002-btn e0002-btn--sm e0002-btn--indigo">Fill &amp; Subscribe</button>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">
              <button type="button" data-e0002-chk-act="veterans-1y" class="e0002-btn e0002-btn--xs e0002-btn--violet">Veterans 1Y</button>
              <button type="button" data-e0002-chk-act="sync-plan" class="e0002-btn e0002-btn--xs e0002-btn--cyan">Sync P0020</button>
              <button type="button" data-e0002-chk-act="billing-portal" class="e0002-btn e0002-btn--xs">Billing Portal</button>
            </div>
          </div>

          <div id="e0002-cur-web-drawer" class="e0002-v2-panel" style="display:none;padding:8px 9px;border-radius:10px;background:#1a2140;border:1px solid #2a3158;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span id="e0002-cur-web-title" style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;color:#bae6fd;">${HUD_ICONS.globe || ""}<span>Web Sheet</span></span>
              <div style="display:flex;align-items:center;gap:4px;">
                <button type="button" id="e0002-cur-web-pin-filter" class="e0002-btn e0002-btn--xs" title="Toggle Pinned links filter" aria-pressed="false">${HUD_ICONS.pin || ""}<span>0</span></button>
                <button type="button" id="e0002-cur-web-refresh" class="e0002-btn e0002-btn--xs" title="Reload Web Sheet from Google Sheets">${HUD_ICONS.refresh || "↻"}</button>
              </div>
            </div>
            <input id="e0002-cur-web-search" class="e0002-field" type="text" placeholder="Search 264 links, Adobe, Canva, Design..." autocomplete="off" style="height:29px;background:#0b1020;" />
            <div id="e0002-cur-web-filter-bar" style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
              <button type="button" id="e0002-cur-web-filter-all" class="e0002-btn e0002-btn--xs e0002-btn--indigo" data-web-filter="all" aria-pressed="true" style="flex:1;">All</button>
              <button type="button" id="e0002-cur-web-filter-pinned" class="e0002-btn e0002-btn--xs" data-web-filter="pinned" aria-pressed="false" style="flex:1;">${HUD_ICONS.pin || ""}<span>Pinned 0</span></button>
              <button type="button" id="e0002-cur-web-filter-tab" class="e0002-btn e0002-btn--xs" data-web-filter="tab" aria-pressed="false" style="flex:1;">TAB 0</button>
              <button type="button" id="e0002-cur-web-filter-used" class="e0002-btn e0002-btn--xs" data-web-filter="used" aria-pressed="false" style="flex:1;">Used 0</button>
            </div>
            <div id="e0002-cur-web-list" class="e0002-dd-list" style="flex:1;min-height:0;max-height:none;"></div>
          </div>

          <div id="e0002-cur-capture-bar" class="e0002-v2-panel" style="display:none;padding:8px 9px;border-radius:10px;background:#1a2140;border:1px solid rgba(251,191,36,0.36);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <div id="e0002-cur-capture-title" style="font-size:11px;font-weight:600;color:#fde68a;line-height:1.3;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
                Save / Rotate Credential -&gt; P0020
              </div>
            </div>
            <input id="e0002-cur-capture-account" class="e0002-field" type="text" placeholder="Account / email / username" style="height:28px;background:#0b1020;" />
            <div style="display:flex;gap:5px;">
              <input id="e0002-cur-capture-pass" class="e0002-field" type="text" placeholder="New / updated password" style="flex:1;height:28px;background:#0b1020;" />
              <button type="button" id="e0002-cur-capture-gen-pw" class="e0002-btn e0002-btn--xs e0002-btn--indigo" style="height:28px;" title="Generate Workspace standard password, fill page &amp; copy">${HUD_ICONS.keyRound || ""}<span>${genLabel}</span></button>
            </div>
            <div style="display:flex;gap:5px;">
              <input id="e0002-cur-capture-secret" class="e0002-field" type="text" placeholder="2FA Base32 secret or otpauth://" style="flex:1;height:28px;background:#0b1020;" />
              <button type="button" id="e0002-cur-capture-scan-qr" class="e0002-btn e0002-btn--xs e0002-btn--violet" style="height:28px;" title="Decode visible 2FA QR code on page &amp; fill confirmation TOTP">${HUD_ICONS.qrCode || ""}<span>Scan QR</span></button>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" id="e0002-cur-capture-save" class="e0002-btn e0002-btn--sm e0002-btn--amber" style="flex:1;height:28px;">Save to P0020</button>
              <button type="button" id="e0002-cur-capture-dismiss" class="e0002-btn e0002-btn--sm" style="height:28px;padding:0 10px;">Dismiss</button>
            </div>
          </div>

          <div id="e0002-cur-action-panel" class="e0002-v2-panel" style="display:none;padding:8px 9px;border-radius:10px;background:#1a2140;border:1px solid rgba(52,211,153,0.34);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;color:#a7f3d0;">${HUD_ICONS.zap || ""}<span>P0020 Actions</span></span>
              <span style="display:inline-flex;align-items:center;gap:5px;">
                <button type="button" id="e0002-cur-act-copy-btn" class="e0002-btn e0002-btn--xs" style="height:20px;padding:0 6px;font-size:9.5px;" hidden title="Copy last action secret or result summary">Copy</button>
                <span id="e0002-cur-act-slot" style="font-size:9.5px;padding:1px 6px;border-radius:999px;background:rgba(16,185,129,0.16);color:#6ee7b7;font-weight:600;">#----</span>
              </span>
            </div>
            <div id="e0002-cur-act-dd-wrap" style="position:relative;display:flex;align-items:center;gap:5px;">
              <button type="button" id="e0002-cur-act-dd-trigger" class="e0002-dd-trigger" aria-haspopup="listbox" aria-expanded="false" style="flex:1;min-width:0;">
                <span style="display:inline-flex;align-items:center;gap:6px;min-width:0;flex:1;">
                  <span id="e0002-cur-act-dd-icon" style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:#38bdf8;">${HUD_ICONS.refresh || ""}</span>
                  <span id="e0002-cur-act-dd-label" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Login &amp; Check</span>
                </span>
                ${HUD_ICONS.chevronDown || '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8a93b2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'}
              </button>
              <button type="button" id="e0002-cur-act-run-btn" class="e0002-btn e0002-btn--emerald" style="height:31px;padding:0 11px;flex-shrink:0;">Run</button>
              <div id="e0002-cur-act-dd-panel" class="e0002-dd-panel" role="listbox">
                <div style="position:relative;display:flex;align-items:center;">
                  <input id="e0002-cur-act-dd-search" class="e0002-field" type="text" placeholder="Search action..." autocomplete="off" style="height:28px;padding-right:24px;font-size:11px;" />
                  <button type="button" id="e0002-cur-act-dd-clear" title="Clear search" style="position:absolute;right:5px;background:transparent;border:none;color:#8a93b2;cursor:pointer;font-size:13px;line-height:1;padding:2px 4px;" hidden>×</button>
                </div>
                <div id="e0002-cur-act-dd-list" class="e0002-dd-list" style="max-height:256px;"></div>
              </div>
            </div>
            <div id="e0002-cur-act-hint" style="font-size:10.5px;color:#cbd5e1;line-height:1.38;background:#0b1020;border:1px solid #2a3158;border-radius:8px;padding:6px 8px;">
              Select a P0020 workflow and click Run to execute via Stealth Console (:6003) or live page probe.
            </div>
            <div id="e0002-cur-act-result" style="font-size:10.5px;color:#94a3b8;line-height:1.35;background:#0b1020;border:1px solid #232a4b;border-radius:8px;padding:6px 8px;min-height:46px;max-height:92px;overflow:auto;white-space:pre-wrap;word-break:break-word;">
              Ready.
            </div>
          </div>

          <div id="e0002-cur-status-bar" style="margin-top:auto;display:flex;align-items:center;gap:6px;flex-shrink:0;">
            <div id="e0002-cur-status" class="e0002-v2-status" style="margin-top:0;flex:1;min-width:0;">
              Resolving active P0003 profile &amp; P0020 credentials...
            </div>
            <button type="button" id="e0002-cur-pause-btn" class="e0002-btn e0002-btn--xs" style="height:27px;padding:0 7px;flex-shrink:0;white-space:nowrap;" aria-pressed="false" title="Pause E0002 auto-fill on this tab for 5 minutes">Pause 5m</button>
            <button type="button" id="e0002-cur-reload-tab-btn" class="e0002-btn e0002-btn--xs e0002-btn--amber" style="height:27px;padding:0 8px;flex-shrink:0;white-space:nowrap;" hidden title="Reload this tab to reconnect updated E0002 Extension">Reload Page</button>
          </div>
        </div>
      </div>
    `;

    mountedHud = HUD_SSOT?.mountHubShadowHud
      ? HUD_SSOT.mountHubShadowHud(HUD_ID, {
          widthPx: 420,
          heightPx: 404,
          styleId: "e0002-cur-ssot-style",
          shellClassName: "e0002-v2-shell",
          html: hudMarkup,
        })
      : null;

    if (mountedHud) {
      root = mountedHud.host;
    } else {
      root = document.createElement("div");
      root.id = HUD_ID;
      root.setAttribute("data-hub-hud", HUD_ID);
      root.className = "e0002-hud-shell e0002-v2-shell";
      root.style.cssText = [
        "position:fixed",
        "right:16px",
        "bottom:16px",
        "z-index:2147483645",
        "width:420px",
        "height:404px",
        "font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
        "font-size:12.5px",
        "color:#e6e8ef",
        "background:#121830",
        "border:1px solid #2a3158",
        "border-radius:14px",
        "box-shadow:0 20px 48px rgba(0,0,0,0.62)",
        "overflow:visible",
        "box-sizing:border-box",
      ].join(";");
      root.innerHTML = `<style id="e0002-cur-ssot-style">${HUD_SSOT?.buildHubHudSharedCss ? HUD_SSOT.buildHubHudSharedCss(HUD_ID) : ""}</style>${hudMarkup}`;
      document.documentElement.appendChild(root);
    }
    hudMounted = true;
    const qHud = (sel) => (mountedHud ? mountedHud.query(sel) : root.querySelector(sel));

    els = {
      rail: qHud("#e0002-cur-rail"),
      railVaultBtn: qHud("#e0002-cur-rail-vault"),
      vaultPanel: qHud("#e0002-cur-vault-panel"),
      hdr: qHud("#e0002-cur-hdr"),
      title: qHud("#e0002-cur-title"),
      dot: qHud("#e0002-cur-dot"),
      autoPill: qHud("#e0002-cur-auto-pill"),
      userBadge: qHud("#e0002-cur-user"),
      checkoutBtn: qHud("#e0002-cur-checkout-btn"),
      webBtn: qHud("#e0002-cur-web-btn"),
      webCountBadge: qHud("#e0002-cur-web-count"),
      slotBadge: qHud("#e0002-cur-slot"),
      minBtn: qHud("#e0002-cur-min"),
      themeBtn: qHud("#e0002-cur-theme"),
      loginGate: qHud("#e0002-cur-login-gate"),
      authP0003Btn: qHud("#e0002-cur-auth-p0003-btn"),
      authLogin: qHud("#e0002-cur-auth-login"),
      authPass: qHud("#e0002-cur-auth-pass"),
      authBtn: qHud("#e0002-cur-auth-btn"),
      authMsg: qHud("#e0002-cur-auth-msg"),
      body: qHud("#e0002-cur-body"),
      ddWrap: qHud("#e0002-cur-dd-wrap"),
      ddTrigger: qHud("#e0002-cur-dd-trigger"),
      ddLabel: qHud("#e0002-cur-dd-label"),
      ddBadge: qHud("#e0002-cur-dd-badge"),
      ddPanel: qHud("#e0002-cur-dd-panel"),
      ddSearch: qHud("#e0002-cur-dd-search"),
      ddClear: qHud("#e0002-cur-dd-clear"),
      ddList: qHud("#e0002-cur-dd-list"),
      select: qHud("#e0002-cur-select"),
      refreshBtn: qHud("#e0002-cur-refresh"),
      meta: qHud("#e0002-cur-cred-meta"),
      unboundNotice: qHud("#e0002-cur-unbound-notice"),
      kvAccount: qHud("#e0002-cur-kv-account"),
      copyEmailBtn: qHud("#e0002-cur-copy-email"),
      kvPass: qHud("#e0002-cur-kv-pass"),
      kvTotpLabel: qHud("#e0002-cur-kv-totp-label"),
      kvTotp: qHud("#e0002-cur-kv-totp"),
      copyTotpBtn: qHud("#e0002-cur-copy-totp"),
      planPill: qHud("#e0002-cur-plan-pill"),
      fillEmailBtn: qHud("#e0002-cur-fill-email"),
      fillPwBtn: qHud("#e0002-cur-fill-pw"),
      totpBtn: qHud("#e0002-cur-totp-btn"),
      otpBtn: qHud("#e0002-cur-otp-btn"),
      magicBtn: qHud("#e0002-cur-magic-btn"),
      openMailBtn: qHud("#e0002-cur-open-mail"),
      backupPwBtn: qHud("#e0002-cur-backup-pw"),
      googleOAuthBtn: qHud("#e0002-cur-google-oauth-btn"),
      reloginBtn: qHud("#e0002-cur-relogin-btn"),
      captureOpenBtn: qHud("#e0002-cur-capture-open"),
      syncBtn: qHud("#e0002-cur-sync-btn"),
      checkoutDrawer: qHud("#e0002-cur-checkout-drawer"),
      chkCountBadge: qHud("#e0002-cur-chk-count"),
      chkRefreshBtn: qHud("#e0002-cur-chk-refresh"),
      chkDdWrap: qHud("#e0002-cur-chk-dd-wrap"),
      chkSelect: qHud("#e0002-cur-chk-select"),
      chkDdTrigger: qHud("#e0002-cur-chk-dd-trigger"),
      chkDdLabel: qHud("#e0002-cur-chk-dd-label"),
      chkDdBadge: qHud("#e0002-cur-chk-dd-badge"),
      chkDdPanel: qHud("#e0002-cur-chk-dd-panel"),
      chkDdSearch: qHud("#e0002-cur-chk-dd-search"),
      chkDdClear: qHud("#e0002-cur-chk-dd-clear"),
      chkDdList: qHud("#e0002-cur-chk-dd-list"),
      webDrawer: qHud("#e0002-cur-web-drawer"),
      webTitle: qHud("#e0002-cur-web-title"),
      webPinFilterBtn: qHud("#e0002-cur-web-pin-filter"),
      webRefreshBtn: qHud("#e0002-cur-web-refresh"),
      webSearch: qHud("#e0002-cur-web-search"),
      webFilterBar: qHud("#e0002-cur-web-filter-bar"),
      webFilterAllBtn: qHud("#e0002-cur-web-filter-all"),
      webFilterPinnedBtn: qHud("#e0002-cur-web-filter-pinned"),
      webFilterTabBtn: qHud("#e0002-cur-web-filter-tab"),
      webFilterUsedBtn: qHud("#e0002-cur-web-filter-used"),
      webList: qHud("#e0002-cur-web-list"),
      captureBar: qHud("#e0002-cur-capture-bar"),
      captureTitle: qHud("#e0002-cur-capture-title"),
      captureAccount: qHud("#e0002-cur-capture-account"),
      capturePass: qHud("#e0002-cur-capture-pass"),
      captureGenPwBtn: qHud("#e0002-cur-capture-gen-pw"),
      captureSecret: qHud("#e0002-cur-capture-secret"),
      captureScanQrBtn: qHud("#e0002-cur-capture-scan-qr"),
      captureSaveBtn: qHud("#e0002-cur-capture-save"),
      captureDismissBtn: qHud("#e0002-cur-capture-dismiss"),
      actionTabBtn: qHud("#e0002-cur-action-tab-btn"),
      actionPanel: qHud("#e0002-cur-action-panel"),
      actSlot: qHud("#e0002-cur-act-slot"),
      actCopyBtn: qHud("#e0002-cur-act-copy-btn"),
      actDdWrap: qHud("#e0002-cur-act-dd-wrap"),
      actDdTrigger: qHud("#e0002-cur-act-dd-trigger"),
      actDdIcon: qHud("#e0002-cur-act-dd-icon"),
      actDdLabel: qHud("#e0002-cur-act-dd-label"),
      actDdPanel: qHud("#e0002-cur-act-dd-panel"),
      actDdSearch: qHud("#e0002-cur-act-dd-search"),
      actDdClear: qHud("#e0002-cur-act-dd-clear"),
      actDdList: qHud("#e0002-cur-act-dd-list"),
      actRunBtn: qHud("#e0002-cur-act-run-btn"),
      actHint: qHud("#e0002-cur-act-hint"),
      actResult: qHud("#e0002-cur-act-result"),
      status: qHud("#e0002-cur-status"),
      pauseBtn: qHud("#e0002-cur-pause-btn"),
      reloadTabBtn: qHud("#e0002-cur-reload-tab-btn"),
    };

    wireHudEvents();
    renderAutoFillPauseControl();
    syncHudCollapseAndGate();
  }

  function getAutoFillPauseRemainingMs() {
    try {
      const raw = Number(sessionStorage.getItem(STORAGE_AUTOFILL_PAUSE_UNTIL) || 0);
      if (Number.isFinite(raw) && raw > Date.now()) {
        return raw - Date.now();
      }
      if (raw) sessionStorage.removeItem(STORAGE_AUTOFILL_PAUSE_UNTIL);
    } catch {
      /* ignore */
    }
    return 0;
  }

  function isAutoFillPausedForTab() {
    return !autoFillEnabled || getAutoFillPauseRemainingMs() > 0;
  }

  let lastPauseBtnRenderedText = "";
  function renderAutoFillPauseControl() {
    if (!els.pauseBtn) return;
    const remMs = getAutoFillPauseRemainingMs();
    const paused = !autoFillEnabled || remMs > 0;
    const mins = remMs > 0 ? Math.max(1, Math.ceil(remMs / 60_000)) : 0;
    const nextText = paused ? (mins > 0 ? `Paused ${mins}m` : "Paused") : "Pause 5m";
    if (nextText === lastPauseBtnRenderedText) return;
    lastPauseBtnRenderedText = nextText;
    els.pauseBtn.textContent = nextText;
    els.pauseBtn.classList.toggle("e0002-btn--amber", paused);
    els.pauseBtn.setAttribute("aria-pressed", paused ? "true" : "false");
    els.pauseBtn.title = paused
      ? `Auto-fill paused on this tab (${mins > 0 ? `${mins}m left` : "manual"}) — click to resume`
      : "Pause E0002 auto-fill on this tab for 5 minutes";
  }

  function toggleAutoFillPause5m() {
    if (isAutoFillPausedForTab()) {
      autoFillEnabled = true;
      try {
        sessionStorage.removeItem(STORAGE_AUTOFILL_PAUSE_UNTIL);
      } catch {
        /* ignore */
      }
      renderAutoFillPauseControl();
      setStatus("Auto-fill resumed for this tab.", "ok");
      autoAssistCurrentScreen();
      return;
    }
    try {
      sessionStorage.setItem(STORAGE_AUTOFILL_PAUSE_UNTIL, String(Date.now() + AUTOFILL_PAUSE_DURATION_MS));
    } catch {
      autoFillEnabled = false;
    }
    clearTimeout(autoOtpRetryTimer);
    renderAutoFillPauseControl();
    setStatus("Auto-fill paused for 5m on this tab — click Paused to resume.", "warn");
  }

  function setStatus(text, tone = "muted") {
    if (!els.status) return;
    els.status.textContent = text;
    els.status.style.color =
      tone === "ok" ? "#34d399" : tone === "warn" ? "#fbbf24" : tone === "err" ? "#f87171" : "#a1a1aa";
  }

  function isContextInvalidatedError(errOrMsg = "") {
    return /context\s*invalidated/i.test(String(errOrMsg || ""));
  }

  function reloadHostTab() {
    if (typeof window.__e0002OnReloadPage === "function") {
      window.__e0002OnReloadPage();
      return;
    }
    try {
      window.location.reload();
    } catch {
      /* ignore */
    }
  }

  function markExtensionContextInvalidated() {
    extensionContextInvalidated = true;
    if (assistRetryTimer) {
      clearTimeout(assistRetryTimer);
      assistRetryTimer = null;
    }
    if (webSheetRetryTimer) {
      clearTimeout(webSheetRetryTimer);
      webSheetRetryTimer = null;
    }
    ensureHudDom();
    if (els.reloadTabBtn) {
      els.reloadTabBtn.hidden = false;
    }
    setStatus("E0002 updated — click Reload Page to reconnect.", "warn");
    if (els.webList && !webSheetLoaded) {
      els.webList.innerHTML = `<div style="padding:12px 10px;display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;color:#fbbf24;font-size:11px;"><span>E0002 Extension reloaded — reload this page to restore Web Sheet.</span><button type="button" class="e0002-btn e0002-btn--sm e0002-btn--amber e0002-web-reload-btn" style="height:26px;padding:0 12px;">Reload Page</button></div>`;
    }
  }

  function renderHeaderAndGate() {
    if (!hudMounted) return;
    if (els.title) {
      els.title.textContent = syncedPlanBadgeText ? syncedPlanBadgeText : platform.service;
    }
    if (els.dot) {
      els.dot.textContent = String(platform.service || "V").trim().slice(0, 1).toUpperCase() || "V";
      els.dot.style.color = platform.accent || "#818cf8";
      els.dot.title = `${platform.service} · E0002 Split-Rail`;
    }
    if (els.userBadge) {
      if (!authRequiredState && signedInUserLabel) {
        els.userBadge.textContent = signedInUserLabel;
        els.userBadge.title = `Signed in to P0020 as ${signedInUserLabel}`;
        els.userBadge.hidden = false;
      } else {
        els.userBadge.hidden = true;
      }
    }

    const codeLabel = detectedProfileCode ? `#${detectedProfileCode}` : activeAccount?.browser ? `#${activeAccount.browser}` : "#----";
    if (els.slotBadge) {
      els.slotBadge.textContent = codeLabel;
    }
    if (els.autoPill) {
      els.autoPill.hidden = !(!authRequiredState && autoMatchedFlag && Boolean(detectedProfileCode));
    }

    syncHudCollapseAndGate();
  }

  function renderTotpLiveRow() {
    if (!hudMounted || authRequiredState) return;
    if (!activeAccount?.hasTotp) {
      if (els.kvTotpLabel) els.kvTotpLabel.textContent = "2FA TOTP";
      if (els.kvTotp) {
        els.kvTotp.textContent = "None";
        els.kvTotp.title = "No 2FA TOTP secret configured";
      }
      if (els.copyTotpBtn) els.copyTotpBtn.disabled = true;
      if (els.totpBtn) {
        els.totpBtn.disabled = true;
        els.totpBtn.textContent = "Fill 2FA";
      }
      return;
    }
    const rem = Number(activeAccount.totpRemainingSec || 0);
    if (els.kvTotpLabel) {
      els.kvTotpLabel.textContent = rem > 0 ? `2FA TOTP · ${rem}s` : "2FA TOTP";
    }
    if (els.kvTotp) {
      const codeTxt = activeAccount.totpCode || "Ready";
      els.kvTotp.textContent = codeTxt;
      els.kvTotp.title = activeAccount.totpCode ? `Click to copy ${codeTxt}` : "Click to generate & copy 2FA code";
    }
    if (els.copyTotpBtn) els.copyTotpBtn.disabled = false;
    if (els.totpBtn) {
      els.totpBtn.disabled = false;
      els.totpBtn.textContent = "Fill 2FA";
    }
  }

  function renderActiveMeta() {
    renderHeaderAndGate();
    if (authRequiredState || !els.meta) return;

    if (!activeAccount) {
      if (els.unboundNotice) {
        els.unboundNotice.textContent = detectedProfileCode
          ? `No ${platform.service} slot bound to #${detectedProfileCode}. Pick an override above or click + to save.`
          : `No auto-matched ${platform.service} slot yet. Pick above or open via P0003.`;
        els.unboundNotice.hidden = false;
      }
      if (els.kvAccount) els.kvAccount.textContent = "— (not bound)";
      if (els.kvPass) els.kvPass.textContent = "—";
      if (els.planPill) els.planPill.textContent = `Plan: — (${platform.service})`;
      if (els.copyEmailBtn) els.copyEmailBtn.disabled = true;
      if (els.fillEmailBtn) els.fillEmailBtn.disabled = true;
      if (els.fillPwBtn) els.fillPwBtn.disabled = true;
      if (els.backupPwBtn) els.backupPwBtn.hidden = true;
      if (els.googleOAuthBtn) els.googleOAuthBtn.hidden = true;
      renderTotpLiveRow();
      return;
    }

    if (els.unboundNotice) els.unboundNotice.hidden = true;
    const uidNote =
      activeAccount.serviceUid && activeAccount.serviceUid !== activeAccount.account
        ? ` (UID: ${activeAccount.serviceUid})`
        : "";
    if (els.kvAccount) {
      els.kvAccount.textContent = `${activeAccount.account || activeAccount.serviceUid || "—"}${uidNote}`;
      els.kvAccount.title = activeAccount.account || activeAccount.serviceUid || "";
    }
    if (els.kvPass) {
      const maskedPw = activeAccount.password ? `${activeAccount.password.slice(0, 3)}•••` : "(none)";
      els.kvPass.textContent = maskedPw;
      els.kvPass.title = "Click 'Fill' to auto-fill without exposing plain text on screen";
    }
    const planTag = activeAccount.planPackage || activeAccount.quotaStatus || "active";
    if (els.planPill) {
      els.planPill.textContent = `Plan: ${planTag}`;
    }
    if (els.copyEmailBtn) els.copyEmailBtn.disabled = !preferredLoginIdentifier(activeAccount);
    if (els.fillEmailBtn) els.fillEmailBtn.disabled = !preferredLoginIdentifier(activeAccount);
    if (els.fillPwBtn) els.fillPwBtn.disabled = !activeAccount.password;
    if (els.backupPwBtn) {
      const hasBackup = Boolean(activeAccount.backupPassword);
      els.backupPwBtn.hidden = !hasBackup;
      els.backupPwBtn.disabled = !hasBackup;
    }
    renderP0020ActionUi();
    if (els.googleOAuthBtn) {
      const linkedGoogle = resolveLinkedGoogleEmail(activeAccount);
      const showGoogleBtn = Boolean(linkedGoogle) && (Boolean(activeAccount.mailGoogle) || Boolean(platform.supportsGoogleOAuth));
      els.googleOAuthBtn.hidden = !showGoogleBtn;
      els.googleOAuthBtn.disabled = !linkedGoogle;
      els.googleOAuthBtn.title = linkedGoogle
        ? `1-Click Continue with Google (${linkedGoogle})`
        : "No linked Google account (mail_google)";
    }
    renderTotpLiveRow();
  }

  const PENDING_GOOGLE_OAUTH_KEY = "e0002-pending-google-oauth-v1";
  let pendingGoogleOAuthConsumed = false;

  function resolveLinkedGoogleEmail(acct) {
    if (!acct) return "";
    const candidates = [acct.mailGoogle, acct.account, acct.mailRecover];
    for (const cand of candidates) {
      const clean = String(cand || "").trim().toLowerCase();
      if (/^[^\s@]+@gmail\.com$/i.test(clean)) return clean;
    }
    return String(acct.mailGoogle || "").trim().toLowerCase();
  }

  function findGoogleOAuthTriggerButton() {
    const candidates = Array.from(document.querySelectorAll('button, a, [role="button"], div, span')).filter((el) => {
      if (el.closest(`#${HUD_ID}`) || !isVisible(el)) return false;
      if (el.children.length > 4) return false;
      const cls = String(el.className || "").toLowerCase();
      const testId = String(el.getAttribute("data-testid") || el.getAttribute("data-provider") || "").toLowerCase();
      const aria = String(el.getAttribute("aria-label") || el.getAttribute("title") || "").trim();
      const txt = String(el.innerText || el.textContent || "").trim().replace(/\s+/g, " ");
      if (!txt && !aria && !testId.includes("google") && !cls.includes("google")) return false;
      if (/continue\s+with\s+google|sign\s*in\s+with\s+google|log\s*in\s+with\s+google|tiếp\s*tục\s*(?:với|bằng)\s*google|đăng\s*nhập\s*(?:với|bằng)\s*google/i.test(`${txt} ${aria}`)) {
        return true;
      }
      if (/^(?:google)$/i.test(txt) && (el.tagName === "BUTTON" || el.tagName === "A" || el.getAttribute("role") === "button" || cls.includes("google") || cls.includes("oauth") || cls.includes("social") || cls.includes("third"))) {
        return true;
      }
      if ((testId.includes("google") || cls.includes("google-login") || cls.includes("oauth-google")) && (el.tagName === "BUTTON" || el.tagName === "A" || el.getAttribute("role") === "button")) {
        return true;
      }
      return false;
    });
    candidates.sort((a, b) => {
      const score = (el) => {
        const tag = el.tagName;
        return (tag === "BUTTON" || tag === "A" ? 0 : 10) + el.children.length;
      };
      return score(a) - score(b);
    });
    return candidates[0] || null;
  }

  async function processPendingGoogleOAuthHandoff() {
    if (pendingGoogleOAuthConsumed) return false;
    let bag = null;
    try {
      bag = await chrome.storage?.local?.get?.([PENDING_GOOGLE_OAUTH_KEY]);
    } catch {
      bag = null;
    }
    const pending = bag?.[PENDING_GOOGLE_OAUTH_KEY];
    if (!pending || !pending.email || Date.now() - Number(pending.ts || 0) > 120_000) {
      return false;
    }
    const cleanEmail = String(pending.email).trim().toLowerCase();

    // 1. On accounts.google.com chooser / email step: pick matching linked Google email (never on /challenge/*)
    if (host === "accounts.google.com" && !/\/challenge\//i.test(String(window.location.pathname || "/"))) {
      const accountTile = Array.from(
        document.querySelectorAll('[data-identifier], [data-email], li[role="link"], div[role="link"]'),
      ).find((el) => {
        if (el.closest(`#${HUD_ID}`) || !isVisible(el)) return false;
        const idAttr = String(el.getAttribute("data-identifier") || el.getAttribute("data-email") || "").trim().toLowerCase();
        if (idAttr === cleanEmail) return true;
        const txt = String(el.innerText || "").toLowerCase();
        return txt.includes(cleanEmail);
      });
      if (accountTile) {
        pendingGoogleOAuthConsumed = true;
        void chrome.storage?.local?.remove?.([PENDING_GOOGLE_OAUTH_KEY]);
        setStatus(`Selecting linked Gmail (${cleanEmail})...`, "ok");
        accountTile.click();
        return true;
      }
      const idInp = findIdentifierInput();
      if (idInp) {
        pendingGoogleOAuthConsumed = true;
        void chrome.storage?.local?.remove?.([PENDING_GOOGLE_OAUTH_KEY]);
        setNativeInputValue(idInp, cleanEmail);
        setTimeout(() => clickContinueEmailButton(), 240);
        setStatus(`Filled linked Gmail (${cleanEmail}) & continuing...`, "ok");
        return true;
      }
      return false;
    }

    // 2. Back on service login screen after redirect: click ToS + Google button automatically
    if (pending.autoClickOnLogin) {
      if (platform.service === "Kalodata") {
        prepareKalodataLoginForm(cleanEmail, true);
      }
      const triggerBtn = findGoogleOAuthTriggerButton();
      if (triggerBtn) {
        pendingGoogleOAuthConsumed = true;
        void chrome.storage?.local?.set?.({
          [PENDING_GOOGLE_OAUTH_KEY]: { ...pending, autoClickOnLogin: false, ts: Date.now() },
        });
        setStatus(`Launching Google OAuth (${cleanEmail})...`, "ok");
        triggerBtn.click();
        return true;
      }
    }
    return false;
  }

  async function handleOneClickGoogleOAuth() {
    if (authRequiredState) {
      setStatus("Sign in to E0002 first.", "warn");
      return;
    }
    const googleEmail = resolveLinkedGoogleEmail(activeAccount);
    if (!googleEmail) {
      setStatus("No linked Gmail / mail_google configured for this slot.", "warn");
      return;
    }
    await navigator.clipboard.writeText(googleEmail).catch(() => {});

    // On Kalodata, ToS checkbox must be ticked before clicking Google OAuth button
    if (platform.service === "Kalodata") {
      prepareKalodataLoginForm(googleEmail, true);
    }

    const payload = {
      email: googleEmail,
      service: platform.service,
      loginUrl: platform.loginUrl || window.location.href,
      ts: Date.now(),
      autoClickOnLogin: false,
    };

    const triggerBtn = findGoogleOAuthTriggerButton();
    if (triggerBtn) {
      try {
        await chrome.storage?.local?.set?.({ [PENDING_GOOGLE_OAUTH_KEY]: payload });
      } catch {
        /* ignore */
      }
      setStatus(`Launching Google OAuth (${googleEmail})...`, "ok");
      triggerBtn.click();
      return;
    }

    if (host === "accounts.google.com") {
      try {
        await chrome.storage?.local?.set?.({ [PENDING_GOOGLE_OAUTH_KEY]: payload });
      } catch {
        /* ignore */
      }
      pendingGoogleOAuthConsumed = false;
      const handled = await processPendingGoogleOAuthHandoff();
      if (!handled) {
        setStatus(`Copied ${googleEmail} — choose it on Google sign-in.`, "warn");
      }
      return;
    }

    if (!platform.isAuthRoute && platform.loginUrl) {
      try {
        await chrome.storage?.local?.set?.({
          [PENDING_GOOGLE_OAUTH_KEY]: { ...payload, autoClickOnLogin: true },
        });
      } catch {
        /* ignore */
      }
      setStatus(`Opening ${platform.service} login for Google OAuth (${googleEmail})...`, "ok");
      window.location.href = platform.loginUrl;
      return;
    }

    setStatus(`Google OAuth button not found on screen — copied ${googleEmail}.`, "warn");
  }

  function preferredLoginIdentifier(acct) {
    if (!acct) return "";
    if (platform.service === "Facebook" && acct.serviceUid && /^\d{8,}$/.test(acct.serviceUid) && !acct.account.includes("@")) {
      return acct.serviceUid;
    }
    return acct.account || acct.serviceUid || "";
  }

  function applyFillIdentifier(autoContinue = false) {
    if (authRequiredState) {
      setStatus("Sign in to E0002 first.", "warn");
      return false;
    }
    if (!activeAccount) {
      setStatus(`No ${platform.service} account matched for Profile #${detectedProfileCode || "----"}.`, "warn");
      return false;
    }
    const idValue = preferredLoginIdentifier(activeAccount);
    if (!idValue) {
      setStatus("Selected P0020 row has no account/email identifier.", "warn");
      return false;
    }
    const kaloPrep = prepareKalodataLoginForm(idValue, Boolean(activeAccount.password));
    if (kaloPrep.switched) {
      setStatus(
        kaloPrep.reason === "code_mode"
          ? "Switched Kalodata to Email OTP login mode..."
          : "Switched Kalodata from Phone to Email login tab...",
        "muted",
      );
      setTimeout(() => {
        void applyFillIdentifier(autoContinue);
      }, 260);
      return true;
    }
    const idInp = findIdentifierInput();
    if (!idInp) {
      setStatus("No login account/email field detected (invite & non-login inputs are left blank).", "warn");
      return false;
    }
    setNativeInputValue(idInp, idValue);
    const pwVisibleOnSameScreen = Boolean(findPasswordInput());
    if (autoContinue && !pwVisibleOnSameScreen && platform.twoStepEmailFirst && !hasHumanTurnstileGate()) {
      const stepKey = `${window.location.origin}${window.location.pathname}:${idValue}`;
      if (autoAdvancedEmailKey !== stepKey) {
        autoAdvancedEmailKey = stepKey;
        setTimeout(() => {
          clickContinueEmailButton();
        }, 240);
        setStatus(`Auto-filled ${idValue} (#${activeAccount.browser || detectedProfileCode}) & advancing...`, "ok");
        return true;
      }
    }
    setStatus(`Auto-filled ${idValue} (#${activeAccount.browser || detectedProfileCode || "----"}).`, "ok");
    return true;
  }

  function applyFillPassword(useBackup = false) {
    if (authRequiredState) {
      setStatus("Sign in to E0002 first.", "warn");
      return false;
    }
    if (!activeAccount) {
      setStatus(`No ${platform.service} account matched.`, "warn");
      return false;
    }
    const pw = useBackup ? activeAccount.backupPassword : activeAccount.password;
    if (!pw) {
      setStatus(useBackup ? "No backup password stored for this slot." : "No primary password stored in P0020.", "warn");
      return false;
    }
    const pwInp = findPasswordInput();
    if (!pwInp) {
      setStatus("Password field is not visible on this screen.", "warn");
      return false;
    }
    setNativeInputValue(pwInp, pw);
    lastVerifiedPwSource = useBackup ? "backup" : "primary";
    if (hasHumanTurnstileGate()) {
      setStatus(
        `Auto-filled ${useBackup ? "backup" : "primary"} password. Complete human verification manually, then submit.`,
        "ok",
      );
    } else {
      setStatus(`Auto-filled ${useBackup ? "backup" : "primary"} password (#${activeAccount.browser || detectedProfileCode || "----"}).`, "ok");
    }
    return true;
  }

  function fillCodeIntoOtpInputs(codeStr) {
    const clean = String(codeStr || "").trim();
    if (!clean) return false;
    const otpTarget = findOtpInputs();
    if (!otpTarget) return false;
    if (otpTarget.mode === "multi") {
      if (HUD_SSOT?.fillOtpInputsSsot) {
        return HUD_SSOT.fillOtpInputsSsot(otpTarget.els, clean, { highlight: true });
      }
      const digits = clean.replace(/\D/g, "");
      if (digits.length >= 6) {
        otpTarget.els.forEach((el, idx) => setNativeInputValue(el, digits[idx] || ""));
        return true;
      }
      return false;
    }
    return setNativeInputValue(otpTarget.els[0], clean);
  }

  function applyFillTotp(isAuto = false, { autoSubmit = false } = {}) {
    if (authRequiredState || !activeAccount?.hasTotp) {
      if (!isAuto) setStatus("No 2FA TOTP secret configured for this account in P0020.", "warn");
      return;
    }
    chrome.runtime.sendMessage(
      { type: "E0002_VAULT_GENERATE_TOTP", accountId: activeAccount.id },
      async (resp) => {
        const codeVal = String(resp?.totpCode || resp?.code || "").trim();
        const remVal = Number(resp?.totpRemainingSec ?? resp?.remainingSec ?? 30);
        if (!resp?.ok || !codeVal) {
          if (!isAuto) setStatus(resp?.error || "Could not generate 2FA TOTP code.", "warn");
          return;
        }
        activeAccount.totpCode = codeVal;
        activeAccount.totpRemainingSec = remVal;
        lastTotpFetchedEpoch = Math.floor(Date.now() / 30000);
        renderTotpLiveRow();
        await navigator.clipboard.writeText(codeVal).catch(() => {});
        const filled = fillCodeIntoOtpInputs(codeVal);
        if (
          autoSubmit &&
          filled &&
          host === "accounts.google.com" &&
          !hasGoogleHumanVerificationGate()
        ) {
          const submitKey = `${window.location.origin}${window.location.pathname}:${activeAccount.id}:${codeVal}`;
          if (autoSubmittedTotpKey !== submitKey) {
            autoSubmittedTotpKey = submitKey;
            setTimeout(() => {
              if (!hasGoogleHumanVerificationGate()) clickContinueEmailButton();
            }, 240);
            setStatus(`Filled 2FA TOTP ${codeVal} & advancing Google sign-in...`, "ok");
            return;
          }
        }
        setStatus(
          filled
            ? `Filled 2FA TOTP ${codeVal} (${remVal}s left, copied to clipboard).`
            : `2FA TOTP ${codeVal} copied to clipboard (${remVal}s left).`,
          "ok",
        );
      },
    );
  }

  function resolveFallbackWebmailUrl(mailboxEmail = "") {
    const clean = String(mailboxEmail || "").trim().toLowerCase();
    if (/@elixcard\.com$/i.test(clean)) return "https://mail.elixcard.com/";
    if (/@(?:infi28\.com|infi28global\.com|infix1\.io\.vn|infi\.io\.vn|infimail\.com)$/i.test(clean)) {
      return "https://mail.infi28.com/";
    }
    if (/@(?:gmail\.com|googlemail\.com)$/i.test(clean)) return "https://mail.google.com/";
    if (/@(?:outlook\.|hotmail\.|live\.|msn\.|emailct\.net|fviainboxes\.com)/i.test(clean)) {
      return "https://outlook.live.com/mail/0/";
    }
    return "https://mail.infi28.com/";
  }

  async function handleOpenMailRecoverTab() {
    if (authRequiredState) {
      setStatus("Sign in to E0002 first.", "warn");
      return;
    }
    if (!activeAccount?.account) {
      setStatus("No matched account to open Mail Recover for.", "warn");
      return;
    }
    const mb = activeAccount.mailRecover || activeAccount.mailForward || activeAccount.account;
    const targetUrl = activeAccount.webmailUrl || resolveFallbackWebmailUrl(mb);
    if (activeAccount.mailPassword) {
      await navigator.clipboard.writeText(activeAccount.mailPassword).catch(() => {});
    }
    window.open(targetUrl, "_blank", "noopener");
    setStatus(
      activeAccount.mailPassword
        ? `Opened Mail Recover (${mb}) & copied mailbox password!`
        : `Opened Mail Recover (${mb}) in new tab.`,
      "ok",
    );
  }

  function applyFetchAndFillEmailOtp(isAuto = false, { preferMagicLink = false, retryAttempt = 0 } = {}) {
    if (authRequiredState || !activeAccount?.account) {
      if (!isAuto) setStatus("No matched account to poll Email OTP / Magic Link for.", "warn");
      return;
    }
    const mbLabel = activeAccount.mailRecover || activeAccount.mailForward || activeAccount.account;
    setStatus(
      preferMagicLink
        ? `Extracting Magic Link from ${mbLabel}...`
        : `Polling mailbox OTP / Link for ${mbLabel}...`,
      "muted",
    );
    chrome.runtime.sendMessage(
      {
        type: "E0002_VAULT_FETCH_OTP",
        service: activeAccount.service || platform.service,
        email: activeAccount.account,
        mailRecover: activeAccount.mailRecover || "",
        mailForward: activeAccount.mailForward || "",
        url: window.location.href,
      },
      async (resp) => {
        if (resp?.authRequired) {
          authRequiredState = true;
          renderHeaderAndGate();
          return;
        }
        if (resp?.webmailUrl && activeAccount) {
          activeAccount.webmailUrl = resp.webmailUrl;
        }
        if (resp?.mailPassword && activeAccount && !activeAccount.mailPassword) {
          activeAccount.mailPassword = resp.mailPassword;
        }
        if (resp?.kind === "gmail_script" && resp.redirectUrl) {
          if (!isAuto) {
            if (resp.mailPassword) {
              await navigator.clipboard.writeText(resp.mailPassword).catch(() => {});
            }
            window.open(resp.redirectUrl, "_blank", "noopener");
            setStatus("Opened webmail OTP tab (mail password copied).", "ok");
          } else {
            setStatus("Email step ready — click 'Open Mail Recover' to open webmail.", "warn");
          }
          return;
        }

        const hasMagic = Boolean(resp?.magicLink);
        const hasOtp = Boolean(resp?.otpCode);

        if (hasMagic) {
          lastExtractedMagicLink = resp.magicLink;
          if (els.magicBtn) {
            els.magicBtn.textContent = "Open Magic Link →";
          }
        }

        if (hasMagic && (preferMagicLink || (!hasOtp && !isAuto && !findOtpInputs()))) {
          await navigator.clipboard.writeText(resp.magicLink).catch(() => {});
          setStatus(`Copied & opening ${platform.service} Magic Link (${resp.source || "mail"})...`, "ok");
          window.location.href = resp.magicLink;
          return;
        }

        if (hasOtp) {
          await navigator.clipboard.writeText(resp.otpCode).catch(() => {});
          const filled = fillCodeIntoOtpInputs(resp.otpCode);
          setStatus(
            filled
              ? `Auto-filled Email OTP ${resp.otpCode}${hasMagic ? " · Magic Link ready" : ""} (${resp.source || "mail"}).`
              : `Email OTP ${resp.otpCode} copied to clipboard${hasMagic ? " · Magic Link ready" : ""}.`,
            "ok",
          );
          return;
        }

        if (hasMagic) {
          await navigator.clipboard.writeText(resp.magicLink).catch(() => {});
          setStatus("Magic Link copied to clipboard — click 'Open Magic Link →' to continue in this tab.", "ok");
          return;
        }

        setStatus(
          isAuto
            ? "Waiting for verification email — click 'Fill Email OTP' or 'Open Magic Link' once it arrives."
            : resp?.error || `No recent ${platform.service} OTP or Magic Link found yet.`,
          "warn",
        );
        if (isAuto && retryAttempt < 2) {
          const nextAttempt = retryAttempt + 1;
          clearTimeout(autoOtpRetryTimer);
          autoOtpRetryTimer = setTimeout(() => {
            const curOtp = findOtpInputs();
            if (!hudMounted || authRequiredState || !curOtp) return;
            if (String(curOtp.els[0]?.value || "").trim()) return;
            applyFetchAndFillEmailOtp(true, { preferMagicLink: false, retryAttempt: nextAttempt });
          }, nextAttempt === 1 ? 4000 : 6000);
        }
      },
    );
  }

  function sendSessionSyncPayload(payload, { manual = false } = {}) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        {
          type: "E0002_VAULT_SYNC_SESSION",
          service: activeAccount?.service || platform.service,
          accountId: activeAccount?.id || "",
          browser: activeAccount?.browser || detectedProfileCode || "",
          ...payload,
          verifiedPassword:
            lastVerifiedPwSource === "backup"
              ? activeAccount?.backupPassword || ""
              : lastVerifiedPwSource === "primary"
                ? activeAccount?.password || ""
                : "",
        },
        (resp) => {
          if (resp?.authRequired) {
            authRequiredState = true;
            renderHeaderAndGate();
            resolve(false);
            return;
          }
          if (!resp?.ok) {
            setStatus(
              resp?.error || "Failed to sync session to P0020.",
              manual ? "err" : "warn",
            );
            resolve(false);
            return;
          }
          didAutoDashboardSync = true;
          const syncedLabel = resp.planLabel || "Active";
          syncedPlanBadgeText = `${syncedLabel} ✓`;
          renderHeaderAndGate();
          setStatus(
            `Synced #${resp.browser || detectedProfileCode || "----"} (${resp.email} · ${syncedLabel}) -> P0020 OK!`,
            "ok",
          );
          resolve(true);
        },
      );
    });
  }

  async function syncCurrentDashboardSession({ manual = false } = {}) {
    if (authRequiredState) return false;
    const svc = activeAccount?.service || platform.service;

    if (svc === "Cursor") {
      if (!host.endsWith("cursor.com")) {
        if (manual) setStatus("Open cursor.com/dashboard after login to sync session to P0020.", "warn");
        return false;
      }
      const [meRes, usageRes] = await Promise.all([
        fetch("/api/auth/me", { credentials: "include" }).catch(() => null),
        fetch("/api/usage-summary", { credentials: "include" }).catch(() => null),
      ]);
      const me = meRes?.ok ? await meRes.json().catch(() => null) : null;
      const usage = usageRes?.ok ? await usageRes.json().catch(() => null) : null;
      const liveEmail = String(me?.email || activeAccount?.account || "").trim().toLowerCase();
      if (!usageRes?.ok || !usage?.membershipType || !liveEmail) {
        if (manual) setStatus("Session not authenticated on cursor.com yet.", "warn");
        return false;
      }
      setStatus(`Syncing ${liveEmail} (${usage.membershipType}) to P0020...`, "muted");
      return sendSessionSyncPayload({ email: liveEmail, me, usage }, { manual });
    }

    if (svc === "Grok") {
      if (host !== "grok.com" && host !== "www.grok.com") {
        if (manual) {
          setStatus("Opening grok.com to read live Grok subscription & sync P0020...", "warn");
          window.location.href = "https://grok.com/";
        }
        return false;
      }
      const [userRes, subRes, rlRes] = await Promise.all([
        fetch("/rest/auth/get-user", { credentials: "include" }).catch(() => null),
        fetch("/rest/subscriptions", { credentials: "include" }).catch(() => null),
        fetch("/rest/rate-limits", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ requestKind: "DEFAULT", modelName: "grok-3" }),
        }).catch(() => null),
      ]);
      const grokUser = userRes?.ok ? await userRes.json().catch(() => null) : null;
      if (!subRes?.ok && !grokUser?.email) {
        if (manual) setStatus(`Grok session not authenticated yet (HTTP ${subRes?.status || 0}).`, "warn");
        return false;
      }
      const subscriptions = subRes?.ok ? await subRes.json().catch(() => ({})) : null;
      const rateLimits = rlRes?.ok ? await rlRes.json().catch(() => null) : null;
      const bodyTextSample = readFastBodyText(document.body, 1200);
      const domPlanHint = /supergrok\s*heavy/i.test(bodyTextSample)
        ? "SuperGrok Heavy"
        : /supergrok/i.test(bodyTextSample)
          ? "SuperGrok"
          : "";
      const liveEmail = String(
        grokUser?.email || grokUser?.user?.email || activeAccount?.account || "",
      )
        .trim()
        .toLowerCase();
      if (!liveEmail && !activeAccount?.id) {
        if (manual) setStatus("No matched Grok account for this P0003 profile to sync.", "warn");
        return false;
      }
      setStatus(`Syncing Grok ${liveEmail || activeAccount?.account} to P0020...`, "muted");
      const ok = await sendSessionSyncPayload(
        {
          email: liveEmail,
          subscriptions,
          rateLimits,
          domPlanHint,
        },
        { manual },
      );
      if (ok && !manual && !captureBarVisible && !checkoutDrawerOpen && !isCheckoutSurface() && platform.compactOnAuthedChat?.(host, window.location.pathname)) {
        setHudCollapsed(true);
      }
      return ok;
    }

    if (svc === "ChatGPT") {
      if (host !== "chatgpt.com" && host !== "www.chatgpt.com") {
        if (manual) setStatus("Open chatgpt.com after login to sync Plan & Quota to P0020.", "warn");
        return false;
      }
      const sessRes = await fetch("/backend-api/auth/session", { credentials: "include" }).catch(() => null);
      const session = sessRes?.ok ? await sessRes.json().catch(() => null) : null;
      const accessToken = String(session?.accessToken || "").trim();
      const liveEmail = String(session?.user?.email || activeAccount?.account || "").trim().toLowerCase();
      if (!accessToken || (!liveEmail && !activeAccount?.id)) {
        if (manual) setStatus("ChatGPT session not signed in yet.", "warn");
        return false;
      }
      const checkRes = await fetch("/backend-api/accounts/check/v4-2023-04-27", {
        credentials: "include",
        headers: { Authorization: `Bearer ${accessToken}` },
      }).catch(() => null);
      const accountsCheck = checkRes?.ok ? await checkRes.json().catch(() => null) : null;
      setStatus(`Syncing ChatGPT ${liveEmail || activeAccount?.account} Plan & Expiry to P0020...`, "muted");
      const ok = await sendSessionSyncPayload(
        {
          email: liveEmail,
          session: { user: session?.user || null },
          accountsCheck,
        },
        { manual },
      );
      if (ok && !manual && !captureBarVisible && !checkoutDrawerOpen && !isCheckoutSurface() && platform.compactOnAuthedChat?.(host, window.location.pathname)) {
        setHudCollapsed(true);
      }
      return ok;
    }

    if (svc === "Claude") {
      if (host !== "claude.ai" && host !== "www.claude.ai") {
        if (manual) setStatus("Open claude.ai after login to sync Plan & Quota to P0020.", "warn");
        return false;
      }
      const [orgsRes, bootRes] = await Promise.all([
        fetch("/api/organizations", { credentials: "include" }).catch(() => null),
        fetch("/api/bootstrap", { credentials: "include" }).catch(() => null),
      ]);
      const organizations = orgsRes?.ok ? await orgsRes.json().catch(() => null) : null;
      const bootstrap = bootRes?.ok ? await bootRes.json().catch(() => null) : null;
      if (!Array.isArray(organizations) || organizations.length === 0) {
        if (manual) setStatus("Claude session not signed in yet.", "warn");
        return false;
      }
      const bootEmail =
        bootstrap?.account?.email_address ||
        organizations?.[0]?.memberships?.[0]?.account?.email_address ||
        "";
      const liveEmail = String(bootEmail || activeAccount?.account || "").trim().toLowerCase();
      if (!liveEmail && !activeAccount?.id) {
        if (manual) setStatus("No matched Claude account for this P0003 profile to sync.", "warn");
        return false;
      }
      setStatus(`Syncing Claude ${liveEmail || activeAccount?.account} Plan & Tier to P0020...`, "muted");
      const ok = await sendSessionSyncPayload(
        {
          email: liveEmail,
          organizations,
          bootstrap: bootstrap ? { account: { email_address: bootEmail } } : null,
        },
        { manual },
      );
      if (ok && !manual && !captureBarVisible && !checkoutDrawerOpen && !isCheckoutSurface() && platform.compactOnAuthedChat?.(host, window.location.pathname)) {
        setHudCollapsed(true);
      }
      return ok;
    }

    if (svc === "ElevenLabs") {
      const fb = await readElevenLabsFirebaseSession();
      if (!fb?.idToken) {
        if (manual) setStatus("ElevenLabs session not signed in yet.", "warn");
        return false;
      }
      const headers = { Authorization: `Bearer ${fb.idToken}`, Accept: "application/json" };
      const [userRes, subRes] = await Promise.all([
        fetch("https://api.elevenlabs.io/v1/user", { headers }).catch(() => null),
        fetch("https://api.elevenlabs.io/v1/user/subscription", { headers }).catch(() => null),
      ]);
      if (!subRes?.ok) {
        if (manual) setStatus(`ElevenLabs API probe failed (HTTP ${subRes?.status || 0}).`, "warn");
        return false;
      }
      const user = userRes?.ok ? await userRes.json().catch(() => ({})) : {};
      const subscription = await subRes.json().catch(() => ({}));
      const liveEmail = String(fb.email || user?.email || activeAccount?.account || "").trim().toLowerCase();
      if (!liveEmail) return false;
      setStatus(`Syncing ElevenLabs ${liveEmail} (${subscription.tier || "free"}) to P0020...`, "muted");
      return sendSessionSyncPayload(
        {
          email: liveEmail,
          user,
          subscription,
          refreshToken: fb.refreshToken || "",
        },
        { manual },
      );
    }

    if (/^(?:CapCut|Canva|HeyGen|Runway|Kling|Suno|Perplexity|U-NEXT|Figma|DeepSeek|Grammarly|Meitu|NordVPN|Surfshark|ExpressVPN|Spotify|Zoom)$/i.test(svc)) {
      const mediaProbe = await probeMediaAiDashboardQuota(svc);
      const liveEmail = String(mediaProbe?.email || activeAccount?.account || "").trim().toLowerCase();
      if (!mediaProbe?.hasSignal && !manual) return false;
      if (!liveEmail && !activeAccount?.id) {
        if (manual) setStatus(`No matched ${svc} account for this P0003 profile to sync.`, "warn");
        return false;
      }
      if (!mediaProbe?.hasSignal) {
        if (manual) setStatus(`${svc} session or plan badge not detected yet.`, "warn");
        return false;
      }
      setStatus(`Syncing ${svc} ${liveEmail || activeAccount?.account} Plan & Credits to P0020...`, "muted");
      const ok = await sendSessionSyncPayload(
        {
          email: liveEmail,
          mediaQuota: mediaProbe.mediaQuota,
        },
        { manual },
      );
      if (ok && !manual && !captureBarVisible && !checkoutDrawerOpen && !isCheckoutSurface() && platform.compactOnAuthedChat?.(host, window.location.pathname)) {
        setHudCollapsed(true);
      }
      return ok;
    }

    if (/^(?:Gmail|Google One|Google Cloud|Google Flow|YouTube)$/i.test(svc)) {
      if (!/^(?:one|myaccount|mail)\.google\.com$/i.test(host)) {
        if (manual) setStatus("Open myaccount.google.com or one.google.com after sign-in to sync P0020.", "warn");
        return false;
      }
      if (platform.isAuthRoute || findIdentifierInput() || findPasswordInput()) return false;
      const bodyTextSample = readFastBodyText(document.body, 3200);
      if (/\b(?:sign in|đăng nhập)\b/i.test(bodyTextSample.slice(0, 400)) && !bodyTextSample.toLowerCase().includes(activeAccount?.accountLower || "@gmail.com")) {
        if (manual) setStatus("Google session not authenticated yet.", "warn");
        return false;
      }
      const quotaMatch = bodyTextSample.match(/\b(\d+\s*TB|\d+\s*GB)\b/i);
      const liveEmail = String(activeAccount?.accountLower || "").trim().toLowerCase();
      if (!liveEmail && !activeAccount?.id) {
        if (manual) setStatus("No matched Google account for this P0003 profile to sync.", "warn");
        return false;
      }
      setStatus(`Syncing Google ${liveEmail || activeAccount?.account} (${quotaMatch ? quotaMatch[1] : "Logged In"}) -> P0020...`, "muted");
      return sendSessionSyncPayload(
        {
          email: liveEmail,
          genericSessionSync: true,
          ...(quotaMatch ? { domPlanHint: quotaMatch[1] } : {}),
        },
        { manual },
      );
    }

    // Generic authenticated session + API/Graph/P0020 Quota-Probe (:5198) Plan & Health check
    if (manual && (activeAccount?.id || activeAccount?.account)) {
      return runHudUnifiedPlanAndHealthCheck({ manual: true });
    }
    return false;
  }

  function detectVisibleFaultSnippetOnPage() {
    const bodyTxt = readFastBodyText(document.body, 4200);
    const urlStr = String(window.location.href || "");
    if (/accounts\.google\.com\/.*\/challenge\/iap(?:\/|$|\?)/i.test(urlStr)) return "checkpoint_qr";
    if (/checkpoint\/1501092823525282/i.test(urlStr)) return "checkpoint_282";
    if (/login\.live\.com/i.test(urlStr) && /\b(?:Abuse|Lockout)\b/i.test(urlStr)) return "microsoft_abuse_lockout";
    const m = bodyTxt.match(
      /\b(?:your\s+account\s+has\s+been\s+(?:deactivated|disabled|permanently\s+disabled|suspended|terminated)|this\s+account\s+(?:has\s+been|was)\s+(?:disabled|suspended|banned)|your\s+organization\s+has\s+been\s+disabled|account_deactivated|banned\s+by\s+elevenlabs\s+policy|we\s+received\s+your\s+appeal|your\s+appeal\s+is\s+(?:under\s+review|pending)|appeal\s+submitted|payment\s+past\s+due|your\s+payment\s+failed|we\s+couldn['’]t\s+process\s+your\s+payment|billing\s+is\s+blocked|your\s+(?:plus|pro|max|team|creator|vip|premium)?\s*subscription\s+has\s+expired|family\s+membership\s+has\s+been\s+cancelled)\b/i,
    );
    return m ? m[0] : "";
  }

  async function probeInPageFaultApiSignals() {
    const svc = activeAccount?.service || platform.service;
    const out = {};
    try {
      if (svc === "Claude" && (host === "claude.ai" || host === "www.claude.ai")) {
        const appRes = await fetch("/api/account/current_appeal", { credentials: "include" }).catch(() => null);
        if (appRes?.ok) {
          const appJson = await appRes.json().catch(() => null);
          if (appJson?.status) out.appealStatus = String(appJson.status);
        }
      } else if (svc === "Cursor" && host.endsWith("cursor.com")) {
        const stRes = await fetch("/api/auth/stripe", { credentials: "include" }).catch(() => null);
        if (stRes?.ok) {
          const stJson = await stRes.json().catch(() => null);
          if (stJson?.subscriptionStatus || stJson?.status) {
            out.subscriptionStatus = String(stJson.subscriptionStatus || stJson.status);
          }
        }
      }
    } catch {
      /* ignore */
    }
    return out;
  }

  async function runHudUnifiedPlanAndHealthCheck({ manual = false, bodySnippet = "" } = {}) {
    if (authRequiredState || (!activeAccount?.id && !activeAccount?.account)) return false;
    if (manual) {
      setStatus(
        `Checking ${activeAccount.service || platform.service} Plan & API/Graph Health (#${activeAccount.browser || detectedProfileCode || "----"})...`,
        "muted",
      );
    }
    const apiPayload = await probeInPageFaultApiSignals();
    const bodyText = bodySnippet || readFastBodyText(document.body, 4200);
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(
        {
          type: "E0002_VAULT_CHECK_PLAN_AND_HEALTH",
          service: activeAccount.service || platform.service,
          accountId: activeAccount.id || "",
          email: activeAccount.account || "",
          browser: activeAccount.browser || detectedProfileCode || "",
          url: window.location.href,
          bodyText,
          apiPayload,
        },
        (resp) => {
          void chrome.runtime.lastError;
          if (!resp?.ok) {
            if (manual) setStatus(resp?.error || "API/Graph Plan check failed.", "warn");
            resolve(false);
            return;
          }
          if (resp.fault) {
            syncedPlanBadgeText = `${resp.planStatus || "Alert"} !`;
            renderHeaderAndGate();
            const patchNote = resp.faultPatched
              ? "synced to P0020"
              : resp.skipReason
                ? `alert only (${resp.skipReason})`
                : "verified";
            setStatus(`${resp.fault.summary} — ${patchNote}.`, "warn");
            resolve(true);
            return;
          }
          const planLbl = resp.planLabel || activeAccount?.planPackage || "Active";
          syncedPlanBadgeText = `${planLbl} ✓`;
          renderHeaderAndGate();
          const engineTag = resp.viaP0020QuotaApi
            ? "P0020 Quota API"
            : resp.msGraph?.ok
              ? "MS Graph"
              : "P0020 Vault";
          setStatus(
            `Verified #${resp.browser || detectedProfileCode || "----"} (${planLbl} · ${resp.planStatus || "Active"}) via ${engineTag}!`,
            "ok",
          );
          resolve(true);
        },
      );
    });
  }

  function syncUnifiedCheckoutCardsUi(res = null, { fallbackError = "" } = {}) {
    if (Array.isArray(res?.cards)) {
      chkCardsPool = res.cards;
      chkCardsLoaded = true;
    }
    if (res?.alias || res?.last4) {
      lastKnownCardAlias = res.alias || res.last4;
    }
    const activeCard =
      chkCardsPool.find((c) => c.alias === lastKnownCardAlias || c.last4 === lastKnownCardAlias) ||
      (typeof res?.activeIndex === "number" ? chkCardsPool[res.activeIndex] : null) ||
      chkCardsPool[0] ||
      null;

    if (els.chkCountBadge) {
      els.chkCountBadge.textContent =
        chkCardsPool.length > 0
          ? `${(activeCard ? chkCardsPool.indexOf(activeCard) + 1 : 1)}/${chkCardsPool.length} Cards`
          : res?.authRequired || authRequiredState
            ? "Auth"
            : "0 Cards";
    }
    if (els.chkSelect) {
      els.chkSelect.innerHTML = "";
      const ph = document.createElement("option");
      ph.value = "";
      ph.textContent = chkCardsPool.length ? `-- Vault Cards (${chkCardsPool.length}) --` : "-- No Active Cards --";
      els.chkSelect.appendChild(ph);
      for (const c of chkCardsPool) {
        const opt = document.createElement("option");
        opt.value = c.alias;
        opt.textContent = `${c.bankName || "Card"} · *${c.last4} (${c.expiry || "MM/YY"})`;
        els.chkSelect.appendChild(opt);
      }
      if (activeCard?.alias) els.chkSelect.value = activeCard.alias;
    }
    if (els.chkDdLabel) {
      if (authRequiredState || res?.authRequired) {
        els.chkDdLabel.textContent = "Sign in to load P0020 Card Vault";
        els.chkDdTrigger?.classList.remove("is-selected");
        if (els.chkDdBadge) els.chkDdBadge.hidden = true;
      } else if (activeCard) {
        els.chkDdLabel.textContent = `💳 ${activeCard.bankName || "Card"} · *${activeCard.last4}${activeCard.expiry ? ` (${activeCard.expiry})` : ""}`;
        els.chkDdTrigger?.classList.add("is-selected");
        if (els.chkDdBadge) {
          els.chkDdBadge.hidden = false;
          els.chkDdBadge.textContent = activeCard.alias;
        }
      } else if (lastKnownCardAlias) {
        els.chkDdLabel.textContent = `💳 ${lastKnownCardAlias}`;
        els.chkDdTrigger?.classList.add("is-selected");
        if (els.chkDdBadge) els.chkDdBadge.hidden = true;
      } else if (chkCardsLoaded || fallbackError) {
        els.chkDdLabel.textContent = fallbackError || "No active cards in P0020 Vault — click ↻";
        els.chkDdTrigger?.classList.remove("is-selected");
        if (els.chkDdBadge) els.chkDdBadge.hidden = true;
      }
    }
    renderUnifiedCheckoutCardList();
  }

  function renderUnifiedCheckoutCardList() {
    if (!els.chkDdList) return;
    const q = chkDdQuery.trim().toLowerCase();
    if (els.chkDdClear) els.chkDdClear.hidden = q.length === 0;
    const checkSvg = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2L5 8.7L9.5 3.5"/></svg>`;
    const filtered = chkCardsPool.filter((c) => {
      if (!q) return true;
      return `${c.alias || ""} ${c.bankName || ""} ${c.last4 || ""} ${c.expiry || ""}`.toLowerCase().includes(q);
    });
    if (filtered.length === 0) {
      els.chkDdList.innerHTML = `<div style="padding:10px 8px;text-align:center;color:#8a93b2;font-size:11px;">${
        chkCardsLoading ? "Loading P0020 Card Vault..." : "No active cards in P0020 Vault"
      }</div>`;
      return;
    }
    els.chkDdList.innerHTML = filtered
      .map((c) => {
        const isActive = Boolean(lastKnownCardAlias && (c.alias === lastKnownCardAlias || c.last4 === lastKnownCardAlias));
        return `
          <button type="button" class="e0002-dd-opt${isActive ? " is-active" : ""}" role="option" aria-selected="${isActive}" data-alias="${escapeHudHtml(c.alias)}">
            <span style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
              <span style="font-size:10px;padding:1px 5px;border-radius:5px;background:rgba(255,255,255,0.06);color:#a5b4fc;font-weight:600;flex-shrink:0;">*${escapeHudHtml(c.last4)}</span>
              <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHudHtml(c.bankName || c.alias)}${c.expiry ? ` · ${escapeHudHtml(c.expiry)}` : ""}</span>
            </span>
            <span style="display:inline-flex;align-items:center;gap:6px;flex-shrink:0;">
              <span style="font-size:9.5px;padding:1px 5px;border-radius:999px;background:rgba(16,185,129,0.16);color:#6ee7b7;font-weight:600;">Active</span>
              <span class="e0002-dd-circle">${isActive ? checkSvg : ""}</span>
            </span>
          </button>
        `;
      })
      .join("");
  }

  const P0020_APPEAL_SUPPORTED_SERVICES =
    HUD_SSOT?.P0020_APPEAL_SUPPORTED_SERVICES ||
    new Set([
      "chatgpt",
      "claude",
      "anthropic",
      "elevenlabs",
      "cursor",
      "grok",
      "higgsfield",
      "suno",
      "gmail",
      "gmail edu",
      "outlook",
      "hotmail",
    ]);
  const P0020_NO_2FA_SERVICES =
    HUD_SSOT?.P0020_NO_2FA_SERVICES ||
    new Set([
      "elevenlabs",
      "claude",
      "anthropic",
      "perplexity",
      "suno",
      "higgsfield",
      "sync.so",
      "canva",
      "capcut",
      "heygen",
      "runway",
      "leonardo ai",
      "topview",
      "kling",
      "freepik",
      "sora",
      "sora openai",
      "runninghub",
      "vidiq",
      "netflix",
    ]);
  const P0020_NO_API_KEY_HARVEST_SERVICES =
    HUD_SSOT?.P0020_NO_API_KEY_HARVEST_SERVICES ||
    new Set([
      "google one",
      "google flow",
      "microsoft office",
      "microsoft 365",
      "office 365",
      "microsoft office 365",
      "m365",
      "o365",
      "youtube",
      "capcut",
      "canva",
      "netflix",
      "discord",
      "midjourney",
      "adobe",
      "freepik",
      "topview",
    ]);

  function formatActionLastRunMeta(rec) {
    if (HUD_SSOT?.formatP0020ActionLastRunMeta) {
      return HUD_SSOT.formatP0020ActionLastRunMeta(rec);
    }
    if (!rec || typeof rec !== "object" || !rec.at) return null;
    const d = new Date(rec.at);
    if (Number.isNaN(d.getTime())) return null;
    const pad2 = (n) => String(n).padStart(2, "0");
    const stamp = `${pad2(d.getHours())}:${pad2(d.getMinutes())} ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)}`;
    const ok = rec.ok !== false;
    return {
      stamp,
      ok,
      badge: ok ? "OK" : "ERR",
      summary: String(rec.summary || "").trim(),
      text: `${stamp} · ${ok ? "OK" : "ERR"}`,
    };
  }

  function formatActionScheduleMeta(rawSpec) {
    if (HUD_SSOT?.formatP0020ActionScheduleMeta) {
      return HUD_SSOT.formatP0020ActionScheduleMeta(rawSpec);
    }
    const raw = String(rawSpec || "").trim();
    if (!raw) return null;
    const recMatch = raw.match(/^every_(\d+)h\|(.+)$/i);
    const recurring = Boolean(recMatch);
    const intervalHours = recMatch ? Math.max(1, Number(recMatch[1]) || 24) : 0;
    const nextIso = recMatch ? recMatch[2].trim() : raw;
    const d = new Date(nextIso);
    const pad2 = (n) => String(n).padStart(2, "0");
    const dateShort = Number.isNaN(d.getTime())
      ? nextIso.slice(0, 10)
      : `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    const freqLabel = intervalHours === 168 ? "7d" : `${intervalHours}h`;
    return {
      raw,
      recurring,
      intervalHours,
      badge: recurring ? `Auto ${freqLabel}` : dateShort,
      summary: recurring ? `Recurring every ${freqLabel} · Next: ${dateShort}` : `Scheduled: ${dateShort}`,
    };
  }

  function getP0020ActionCatalog() {
    if (HUD_SSOT?.resolveE0002P0020ActionCatalog) {
      return HUD_SSOT.resolveE0002P0020ActionCatalog({
        activeAccount,
        fallbackService: platform?.service || "",
        fallbackProfileCode: detectedProfileCode || "----",
        icons: HUD_ICONS,
      });
    }
    const acc = activeAccount;
    const isAppealed = String(acc?.status || "").trim().toLowerCase() === "appeal";
    const hasPw = Boolean(acc?.hasPassword || acc?.password);
    const rawSvc = String(acc?.service || platform?.service || "").trim();
    const svcLower = rawSvc.toLowerCase();
    const svc = rawSvc || "Service";
    const codeBadge = `#${acc?.browser || detectedProfileCode || "----"}`;
    const lastRuns = acc?.autoTaskLastRuns && typeof acc.autoTaskLastRuns === "object" ? acc.autoTaskLastRuns : {};
    const schedules = acc?.autoTaskSchedules && typeof acc.autoTaskSchedules === "object" ? acc.autoTaskSchedules : {};
    const supports2fa = !svcLower || !P0020_NO_2FA_SERVICES.has(svcLower);
    const supportsApiHarvest = !svcLower || !P0020_NO_API_KEY_HARVEST_SERVICES.has(svcLower);
    const supportsAppeal = !svcLower || P0020_APPEAL_SUPPORTED_SERVICES.has(svcLower);
    const attachMeta = (item) => ({
      ...item,
      lastRun: formatActionLastRunMeta(lastRuns[item.id]),
      schedule: formatActionScheduleMeta(schedules[item.id]),
    });
    return [
      {
        id: "reauth_session_sso",
        label: "Login & Check",
        iconSvg: HUD_ICONS.refresh || "↻",
        iconColor: "#38bdf8",
        hint: `Auto-login ${svc} via SSO / credentials on Stealth profile ${codeBadge}.`,
        disabled: false,
        disabledBadge: "",
      },
      {
        id: "rotate_password_logout_sessions",
        label: "Rotate Pass & Logout",
        iconSvg: HUD_ICONS.lock || "🔐",
        iconColor: "#fbbf24",
        hint: `Rotate ${svc} / linked Mail password to a fresh open<XX>@2 standard and sign out foreign sessions on ${codeBadge}.`,
        disabled: false,
        disabledBadge: "",
      },
      {
        id: "link_standalone_password",
        label: hasPw ? "Sync Password" : "Link Password",
        iconSvg: HUD_ICONS.keyRound || "🔑",
        iconColor: "#fcd34d",
        hint: `Link or reset standalone ${svc} password via IdP / Mail OTP and sync back to P0020.`,
        disabled: false,
        disabledBadge: "",
      },
      {
        id: "enroll_2fa_totp",
        label: "Enroll / Sync 2FA",
        iconSvg: HUD_ICONS.shieldCheck || HUD_ICONS.shield || "🛡️",
        iconColor: "#34d399",
        hint: supports2fa
          ? "Register or synchronize independent TOTP secret on account security page."
          : `${svc} does not support automated TOTP 2FA enrollment in P0020.`,
        disabled: !supports2fa,
        disabledBadge: supports2fa ? "" : "Unsupported",
      },
      {
        id: "probe_quota",
        label: "Probe Plan & Quota",
        iconSvg: HUD_ICONS.barChart || HUD_ICONS.activity || "📊",
        iconColor: "#22d3ee",
        hint: "Sync live subscription tier, credits, storage, and renewal date from active session.",
        disabled: false,
        disabledBadge: "",
      },
      {
        id: "harvest_api_key",
        label: "Harvest Key & Session",
        iconSvg: HUD_ICONS.key || HUD_ICONS.keyRound || "🔑",
        iconColor: "#fb923c",
        hint: supportsApiHarvest
          ? "Extract or mint API key, session token, and live quota from active Stealth session."
          : `${svc} does not support API key harvesting in P0020.`,
        disabled: !supportsApiHarvest,
        disabledBadge: supportsApiHarvest ? "" : "Unsupported",
      },
      {
        id: "submit_appeal",
        label: "Submit Appeal",
        iconSvg: HUD_ICONS.scale || "⚖️",
        iconColor: "#a78bfa",
        hint: supportsAppeal
          ? `Submit an automated ${svc} deactivation/lock appeal via isolated Stealth pool 9xxx and sync dossier.`
          : `${svc} does not have an automated appeal workflow in P0020.`,
        disabled: !supportsAppeal,
        disabledBadge: supportsAppeal ? "" : "Unsupported",
      },
      {
        id: "recheck_appeals",
        label: "Recheck Appealed",
        iconSvg: HUD_ICONS.search || "🔎",
        iconColor: "#60a5fa",
        hint: isAppealed
          ? `Probe live session / quota / InfiMail decision for appealed ${svc} account.`
          : "Only available when account status is Appeal.",
        disabled: !isAppealed,
        disabledBadge: isAppealed ? "" : "Blocked",
      },
    ].map(attachMeta);
  }

  function setP0020ActionDdOpen(nextOpen) {
    actDdOpen = Boolean(nextOpen);
    if (els.actDdTrigger) {
      els.actDdTrigger.setAttribute("aria-expanded", actDdOpen ? "true" : "false");
    }
    if (els.actDdPanel) {
      els.actDdPanel.classList.toggle("is-open", actDdOpen);
    }
    if (actDdOpen) {
      renderP0020ActionList();
      if (els.actDdSearch) {
        els.actDdSearch.value = actDdQuery;
        setTimeout(() => els.actDdSearch?.focus(), 0);
      }
    }
  }

  function renderP0020ActionList() {
    if (!els.actDdList) return;
    const q = String(actDdQuery || "").trim().toLowerCase();
    if (els.actDdClear) els.actDdClear.hidden = !q;
    const items = getP0020ActionCatalog().filter(
      (it) => !q || it.label.toLowerCase().includes(q) || it.id.toLowerCase().includes(q),
    );
    els.actDdList.innerHTML = items.length
      ? items
          .map((it) => {
            const active = it.id === selectedP0020ActionId;
            const metaParts = [];
            if (it.disabledBadge) {
              metaParts.push(`<span style="font-size:9px;padding:1px 5px;border-radius:999px;background:rgba(148,163,184,0.14);color:#94a3b8;font-weight:600;flex-shrink:0;">${escapeHudHtml(it.disabledBadge)}</span>`);
            }
            if (it.schedule) {
              metaParts.push(
                `<span style="font-size:9px;padding:1px 5px;border-radius:999px;background:rgba(56,189,248,0.14);color:#7dd3fc;font-weight:600;flex-shrink:0;" title="${escapeHudHtml(it.schedule.summary)}">${escapeHudHtml(it.schedule.badge)}</span>`,
              );
            }
            if (it.lastRun) {
              const dotColor = it.lastRun.ok ? "#34d399" : "#f87171";
              const textColor = it.lastRun.ok ? "#6ee7b7" : "#fca5a5";
              metaParts.push(
                `<span style="display:inline-flex;align-items:center;gap:4px;font-size:9.5px;color:#94a3b8;flex-shrink:0;"><span>${escapeHudHtml(it.lastRun.stamp)}</span><span style="width:5px;height:5px;border-radius:999px;background:${dotColor};display:inline-block;"></span><span style="color:${textColor};font-weight:700;">${escapeHudHtml(it.lastRun.badge)}</span></span>`,
              );
            }
            return `<button type="button" class="e0002-dd-opt${active ? " is-active" : ""}" data-act-id="${escapeHudHtml(it.id)}"${it.disabled ? ' disabled aria-disabled="true" style="opacity:0.5;cursor:not-allowed;"' : ""}><span class="e0002-dd-circle">${active ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>' : ""}</span><span class="e0002-act-row-icon" style="display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;color:${escapeHudHtml(it.iconColor || "#94a3b8")};">${it.iconSvg || ""}</span><span style="flex:1;min-width:0;display:flex;align-items:center;justify-content:space-between;gap:6px;"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHudHtml(it.label)}</span><span style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;">${metaParts.join("")}</span></span></button>`;
          })
          .join("")
      : `<div style="padding:8px;font-size:11px;color:#8a93b2;text-align:center;">No matching actions</div>`;
    for (const btn of els.actDdList.querySelectorAll(".e0002-dd-opt")) {
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (btn.hasAttribute("disabled")) return;
        const nextId = btn.getAttribute("data-act-id") || "";
        if (!nextId) return;
        selectedP0020ActionId = nextId;
        setP0020ActionDdOpen(false);
        renderP0020ActionUi();
      });
    }
  }

  function renderP0020ActionUi() {
    const items = getP0020ActionCatalog();
    let active = items.find((x) => x.id === selectedP0020ActionId) || items[0];
    if (active.disabled) {
      active = items.find((x) => !x.disabled) || items[0];
      selectedP0020ActionId = active.id;
    }
    if (els.actSlot) els.actSlot.textContent = `#${activeAccount?.browser || detectedProfileCode || "----"}`;
    if (els.actDdIcon) {
      els.actDdIcon.innerHTML = active.iconSvg || "";
      els.actDdIcon.style.color = active.iconColor || "#94a3b8";
    }
    if (els.actDdLabel) {
      const labelSuffix = [active.schedule?.badge, active.lastRun?.text].filter(Boolean).join(" · ");
      els.actDdLabel.textContent = labelSuffix ? `${active.label} · ${labelSuffix}` : active.label;
    }
    if (els.actHint) {
      els.actHint.textContent = active.schedule ? `${active.hint}\n${active.schedule.summary}` : active.hint;
    }
    if (els.actCopyBtn) {
      els.actCopyBtn.hidden = !lastActResultCopyText;
    }
    if (!p0020ActionRunning && els.actResult && active.lastRun && (!els.actResult.textContent || els.actResult.textContent.trim() === "Ready." || els.actResult.dataset.mode === "last-run")) {
      els.actResult.dataset.mode = "last-run";
      els.actResult.style.color = active.lastRun.ok ? "#6ee7b7" : "#fca5a5";
      els.actResult.textContent = `Last run: ${active.lastRun.text}${active.lastRun.summary ? `\n${active.lastRun.summary}` : ""}`;
    }
    if (els.actRunBtn) {
      els.actRunBtn.disabled = p0020ActionRunning || active.disabled;
      els.actRunBtn.textContent = p0020ActionRunning ? "Running..." : "Run";
    }
    if (actDdOpen) {
      renderP0020ActionList();
    }
  }

  function getAccountOptimisticKey(acc) {
    return String(acc?.id || acc?.accountLower || acc?.account || acc?.browser || "").trim().toLowerCase();
  }

  function mergeOptimisticActionLastRuns(acc) {
    if (!acc || typeof acc !== "object") return acc;
    const key = getAccountOptimisticKey(acc);
    if (!key) return acc;
    const localMap = optimisticActionLastRunsByAccount.get(key);
    if (!localMap || typeof localMap !== "object") return acc;
    const serverMap = acc.autoTaskLastRuns && typeof acc.autoTaskLastRuns === "object" ? acc.autoTaskLastRuns : {};
    const merged = { ...serverMap };
    for (const [actId, localRec] of Object.entries(localMap)) {
      if (!localRec?.at) continue;
      const serverTs = Date.parse(serverMap[actId]?.at || "") || 0;
      const localTs = Date.parse(localRec.at || "") || 0;
      if (localTs >= serverTs) {
        merged[actId] = localRec;
      }
    }
    return { ...acc, autoTaskLastRuns: merged };
  }

  function recordOptimisticActionLastRun(actionId, ok, summary) {
    if (!activeAccount || !actionId) return;
    const rec = {
      at: new Date().toISOString(),
      ok: Boolean(ok),
      summary: String(summary || "").trim().slice(0, 220),
    };
    const key = getAccountOptimisticKey(activeAccount);
    if (key) {
      const existing = optimisticActionLastRunsByAccount.get(key) || {};
      optimisticActionLastRunsByAccount.set(key, { ...existing, [actionId]: rec });
    }
    const prev = activeAccount.autoTaskLastRuns && typeof activeAccount.autoTaskLastRuns === "object" ? activeAccount.autoTaskLastRuns : {};
    activeAccount.autoTaskLastRuns = {
      ...prev,
      [actionId]: rec,
    };
  }

  async function runSelectedP0020Action() {
    if (p0020ActionRunning || authRequiredState) return;
    const items = getP0020ActionCatalog();
    const spec = items.find((x) => x.id === selectedP0020ActionId);
    if (!spec || spec.disabled) return;
    p0020ActionRunning = true;
    renderP0020ActionUi();
    if (els.actResult) {
      els.actResult.dataset.mode = "running";
      els.actResult.style.color = "#cbd5e1";
      els.actResult.textContent = `Running ${spec.label}...`;
    }
    setStatus(`Running P0020 action: ${spec.label}...`, "warn");
    try {
      if (spec.id === "probe_quota") {
        await runHudUnifiedPlanAndHealthCheck({ manual: true });
        const probeSummary = els.status?.textContent?.trim() || "Plan & Quota probe completed.";
        const probeOk = !/failed|error|unable/i.test(probeSummary);
        lastActResultCopyText = probeSummary;
        recordOptimisticActionLastRun(spec.id, probeOk, probeSummary);
        if (els.actResult) {
          els.actResult.dataset.mode = "live";
          els.actResult.style.color = probeOk ? "#6ee7b7" : "#fca5a5";
          els.actResult.textContent = probeSummary;
        }
        return;
      }
      const res = await new Promise((resolve) => {
        try {
          chrome.runtime.sendMessage(
            {
              type: "E0002_VAULT_RUN_ACTION",
              action: spec.id,
              rowId: activeAccount?.id || null,
              code: activeAccount?.browser || detectedProfileCode || "",
              service: activeAccount?.service || platform?.service || "",
              account: activeAccount?.account || "",
            },
            (r) => {
              const errMsg = chrome.runtime?.lastError?.message || "";
              if (errMsg && isContextInvalidatedError(errMsg)) {
                markExtensionContextInvalidated();
                resolve({ ok: false, error: "Extension reloaded — reload page." });
                return;
              }
              resolve(r || { ok: false, error: errMsg || "No response from E0002 service worker." });
            },
          );
        } catch (err) {
          resolve({ ok: false, error: err?.message || String(err) });
        }
      });
      const summary = String(res?.message || res?.error || (res?.ok ? "Completed." : "Failed.")).trim();
      const extras = [];
      if (res?.finalPassword) extras.push(`Password updated`);
      if (res?.totpEnrolled) extras.push(`2FA synced`);
      if (res?.serviceApiKey) extras.push(`API key harvested`);
      if (res?.planLabel) extras.push(`Plan: ${res.planLabel}`);
      if (res?.accountStatus) extras.push(`Status: ${res.accountStatus}`);
      const text = extras.length ? `${summary}\n${extras.join(" · ")}` : summary;
      lastActResultCopyText = String(res?.serviceApiKey || res?.finalPassword || res?.totpSecret || text || "").trim();
      recordOptimisticActionLastRun(spec.id, Boolean(res?.ok), summary);
      if (els.actResult) {
        els.actResult.dataset.mode = "live";
        els.actResult.style.color = res?.ok ? "#6ee7b7" : "#fca5a5";
        els.actResult.textContent = text;
      }
      setStatus(summary, res?.ok ? "ok" : "err");
      if (res?.ok) {
        void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
      }
    } finally {
      p0020ActionRunning = false;
      renderP0020ActionUi();
    }
  }

  function setUnifiedCheckoutDdOpen(nextOpen) {
    chkDdOpen = Boolean(nextOpen);
    if (!els.chkDdPanel || !els.chkDdTrigger) return;
    els.chkDdTrigger.setAttribute("aria-expanded", chkDdOpen ? "true" : "false");
    els.chkDdPanel.classList.toggle("is-open", chkDdOpen);
    if (chkDdOpen) {
      const rect = els.chkDdTrigger.getBoundingClientRect();
      if (rect.top < 240) {
        els.chkDdPanel.style.bottom = "auto";
        els.chkDdPanel.style.top = "calc(100% + 6px)";
      } else {
        els.chkDdPanel.style.top = "auto";
        els.chkDdPanel.style.bottom = "calc(100% + 6px)";
      }
      renderUnifiedCheckoutCardList();
      setTimeout(() => els.chkDdSearch?.focus(), 10);
    }
  }

  function loadUnifiedCheckoutCards({ forceRefresh = false } = {}) {
    if (chkCardsLoading) return;
    if (authRequiredState) {
      syncUnifiedCheckoutCardsUi({ authRequired: true, cards: [] });
      return;
    }
    chkCardsLoading = true;
    if (els.chkDdLabel && (!chkCardsLoaded || forceRefresh)) {
      els.chkDdLabel.textContent = "Loading P0020 Card Vault...";
    }
    chrome.runtime.sendMessage({ type: "E0002_GET_CHECKOUT_CARD", forceRefresh }, (resp) => {
      void chrome.runtime.lastError;
      chkCardsLoading = false;
      chkCardsLoaded = true;
      if (resp?.authRequired) {
        syncUnifiedCheckoutCardsUi({ authRequired: true, cards: [] });
        return;
      }
      if (resp?.ok && (Array.isArray(resp.cards) && resp.cards.length > 0)) {
        syncUnifiedCheckoutCardsUi(resp);
        return;
      }
      syncUnifiedCheckoutCardsUi(
        { cards: [] },
        { fallbackError: resp?.error === "no_active_cards_in_vault" ? "No active cards in P0020 Vault" : "Card Vault unavailable — click ↻" },
      );
    });
  }

  function setCheckoutDrawerOpen(nextOpen, { expandBody = false, autoTriggered = false } = {}) {
    const wantOpen = Boolean(nextOpen);
    if (wantOpen) {
      setActiveRailTab("pay", { expand: Boolean(expandBody || hudCollapsed) });
      if (!chkCardsLoaded || (!chkCardsPool.length && !autoTriggered)) {
        loadUnifiedCheckoutCards({ forceRefresh: false });
      } else {
        syncUnifiedCheckoutCardsUi(null);
      }
    } else if (activeRailTab === "pay") {
      setActiveRailTab("vault", { expand: false });
    } else {
      checkoutDrawerOpen = false;
      setUnifiedCheckoutDdOpen(false);
    }
  }

  function renderHudWebSheetList() {
    if (!els.webList) return;
    const q = webSheetQuery.trim().toLowerCase();
    const cleanHost = host.replace(/^www\./, "");
    const svcLow = String(platform.service || "").toLowerCase();
    const pinOrder = new Map(webSheetPinnedUrls.map((k, idx) => [k, idx]));

    let pinnedTotal = 0;
    let tabMatchTotal = 0;
    let usedTotal = 0;
    const decorated = webSheetRows.map((r, idx) => {
      const pinKey = normalizeHudWebPinKey(r.hyperlink || r.shortLink || "");
      const pinned = Boolean(pinKey && webSheetPinnedSet.has(pinKey));
      if (pinned) pinnedTotal += 1;
      const recent = pinKey ? webSheetRecentMap[pinKey] || null : null;
      const openCount = Number(recent?.count || 0);
      const lastUsedAt = Number(recent?.lastUsedAt || 0);
      if (openCount > 0) usedTotal += 1;
      const matchesTab = Boolean(
        (cleanHost && r.host && (cleanHost === r.host || cleanHost.endsWith(`.${r.host}`) || r.host.endsWith(`.${cleanHost}`))) ||
          (svcLow && svcLow.length >= 3 && r.platform.toLowerCase() === svcLow),
      );
      if (matchesTab) tabMatchTotal += 1;
      return {
        ...r,
        _idx: idx,
        pinKey,
        pinned,
        pinRank: pinned ? (pinOrder.get(pinKey) ?? 999999) : 999999,
        openCount,
        lastUsedAt,
        matchesTab,
      };
    });

    const isPinnedMode = webSheetFilterMode === "pinned";
    if (els.webPinFilterBtn) {
      els.webPinFilterBtn.innerHTML = `${HUD_ICONS.pin || ""}<span>${pinnedTotal}</span>`;
      els.webPinFilterBtn.setAttribute("data-pin-count", String(pinnedTotal));
      els.webPinFilterBtn.setAttribute("aria-pressed", isPinnedMode ? "true" : "false");
      els.webPinFilterBtn.classList.toggle("e0002-btn--pin-active", isPinnedMode);
    }

    const syncPillState = (btn, modeKey, activeToneClass, labelHtml) => {
      if (!btn) return;
      const active = webSheetFilterMode === modeKey;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      btn.classList.remove("e0002-btn--indigo", "e0002-btn--pin-active", "e0002-btn--emerald", "e0002-btn--cyan");
      if (active && activeToneClass) btn.classList.add(activeToneClass);
      if (labelHtml !== undefined) btn.innerHTML = labelHtml;
    };
    syncPillState(els.webFilterAllBtn, "all", "e0002-btn--indigo", `All (${webSheetRows.length})`);
    syncPillState(
      els.webFilterPinnedBtn,
      "pinned",
      "e0002-btn--pin-active",
      `${HUD_ICONS.pin || ""}<span>Pinned ${pinnedTotal}</span>`,
    );
    syncPillState(els.webFilterTabBtn, "tab", "e0002-btn--emerald", `TAB ${tabMatchTotal}`);
    syncPillState(els.webFilterUsedBtn, "used", "e0002-btn--cyan", `Used ${usedTotal}`);

    const scored = decorated
      .filter((r) => {
        if (webSheetFilterMode === "pinned" && !r.pinned) return false;
        if (webSheetFilterMode === "tab" && !r.matchesTab) return false;
        if (webSheetFilterMode === "used" && r.openCount <= 0) return false;
        if (!q) return true;
        return `${r.platform} ${r.category} ${r.feature} ${r.hyperlink}`.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        if (webSheetFilterMode === "used") {
          if (a.openCount !== b.openCount) return b.openCount - a.openCount;
          if (a.lastUsedAt !== b.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
        }
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (a.matchesTab !== b.matchesTab) return a.matchesTab ? -1 : 1;
        if (a.openCount !== b.openCount) return b.openCount - a.openCount;
        if (a.lastUsedAt !== b.lastUsedAt) return b.lastUsedAt - a.lastUsedAt;
        if (a.pinned && b.pinned && a.pinRank !== b.pinRank) return a.pinRank - b.pinRank;
        return a._idx - b._idx;
      });

    if (els.webTitle) {
      els.webTitle.innerHTML = `${HUD_ICONS.globe || ""}<span>Web Sheet (${scored.length}/${webSheetRows.length})</span>`;
    }
    if (scored.length === 0) {
      const emptyMsg = !webSheetLoaded
        ? "Loading P0020 Web Sheet..."
        : webSheetFilterMode === "pinned"
          ? "No pinned Web Sheet links yet"
          : webSheetFilterMode === "tab"
            ? "No Web Sheet links match this tab host"
            : webSheetFilterMode === "used"
              ? "No opened Web Sheet links yet"
              : "No matching Web Sheet links";
      els.webList.innerHTML = `<div style="padding:10px 8px;text-align:center;color:#8a93b2;font-size:11px;">${emptyMsg}</div>`;
      webSheetSelectedIdx = 0;
      return;
    }

    const visibleItems = scored.slice(0, 80);
    if (webSheetSelectedIdx >= visibleItems.length) webSheetSelectedIdx = 0;
    if (webSheetSelectedIdx < 0) webSheetSelectedIdx = 0;

    const pinSvg = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`;

    els.webList.innerHTML = visibleItems
      .map(
        (r, idx) => `
        <div class="e0002-dd-opt${r.pinned ? " hub-directory-row--pinned" : ""}${idx === webSheetSelectedIdx ? " is-kbd-selected" : ""}" data-pin-key="${escapeHudHtml(r.pinKey)}" data-web-idx="${idx}" style="padding:5px 7px;gap:6px;cursor:default;">
          <button type="button" class="e0002-web-go" data-url="${escapeHudHtml(r.hyperlink)}" style="display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;background:transparent;border:none;color:inherit;text-align:left;cursor:pointer;padding:0;">
            <span style="display:flex;align-items:center;gap:5px;min-width:0;">
              <span style="font-size:10.5px;">${escapeHudHtml(r.categoryEmoji || "🌐")}</span>
              <span style="font-weight:600;color:#e6e8ef;font-size:11px;white-space:nowrap;">${escapeHudHtml(r.platform)}</span>
              ${r.matchesTab ? `<span style="font-size:9px;padding:0 4px;border-radius:4px;background:rgba(16,185,129,0.18);color:#6ee7b7;font-weight:700;">TAB</span>` : ""}
              ${r.openCount > 0 ? `<span style="font-size:9px;padding:0 4px;border-radius:4px;background:rgba(139,92,246,0.16);color:#c4b5fd;font-weight:600;">${r.openCount}×</span>` : ""}
              <span style="font-size:10px;color:#8a93b2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHudHtml(r.feature || r.categoryLabel)}</span>
            </span>
            <span style="font-size:10px;color:#6366f1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHudHtml(r.hyperlink)}</span>
          </button>
          <button type="button" class="hub-directory-row__pin${r.pinned ? " hub-directory-row__pin--on" : ""}" data-url="${escapeHudHtml(r.hyperlink)}" title="${r.pinned ? "Unpin link" : "Pin link to top"}" aria-label="${r.pinned ? "Unpin link" : "Pin link to top"}" aria-pressed="${r.pinned ? "true" : "false"}">${pinSvg}</button>
          <button type="button" class="e0002-btn e0002-btn--sm e0002-web-newtab" data-url="${escapeHudHtml(r.hyperlink)}" title="Open in new tab" style="height:22px;padding:0 6px;flex-shrink:0;">↗</button>
        </div>
      `,
      )
      .join("");
  }

  function loadHudWebSheetDirectory(forceRefresh = false) {
    if (webSheetRetryTimer) {
      clearTimeout(webSheetRetryTimer);
      webSheetRetryTimer = null;
    }
    if (forceRefresh) {
      webSheetRetryCount = 0;
    }
    if (authRequiredState) {
      setStatus("Sign in to E0002 first to load P0020 Web Sheet.", "warn");
      return;
    }
    if (els.webList && !webSheetLoaded) {
      els.webList.innerHTML = `<div style="padding:10px 8px;text-align:center;color:#8a93b2;font-size:11px;">Syncing P0020 Web Sheet...</div>`;
    }
    const handleWebSheetResponse = (resp, runtimeErr = "") => {
      if (!resp) {
        webSheetLoaded = false;
        if (isContextInvalidatedError(runtimeErr) || extensionContextInvalidated) {
          markExtensionContextInvalidated();
          return;
        }
        const retryDelays = [400, 1000, 2000];
        if (webSheetRetryCount < retryDelays.length) {
          const waitMs = retryDelays[webSheetRetryCount++];
          if (els.webList) {
            els.webList.innerHTML = `<div style="padding:10px 8px;text-align:center;color:#8a93b2;font-size:11px;">Connecting to E0002 &amp; syncing Web Sheet...</div>`;
          }
          webSheetRetryTimer = setTimeout(() => {
            webSheetRetryTimer = null;
            loadHudWebSheetDirectory(forceRefresh);
          }, waitMs);
          return;
        }
        if (els.webList) {
          els.webList.innerHTML = `<div style="padding:10px 8px;text-align:center;color:#f87171;font-size:11px;">Could not load Web Sheet (service worker offline — click ↻)</div>`;
        }
        return;
      }
      if (resp.authRequired) {
        webSheetLoaded = false;
        authRequiredState = true;
        renderHeaderAndGate();
        return;
      }
      if (!resp.ok) {
        webSheetLoaded = false;
        if (els.webList) {
          els.webList.innerHTML = `<div style="padding:10px 8px;text-align:center;color:#f87171;font-size:11px;">${escapeHudHtml(resp.error || "Could not load Web Sheet")}</div>`;
        }
        return;
      }
      webSheetLoaded = true;
      webSheetRetryCount = 0;
      webSheetRows = Array.isArray(resp.rows) ? resp.rows : [];
      if (resp.prefs) {
        applyHudWebPrefs(resp.prefs);
      }
      if (els.webCountBadge) {
        els.webCountBadge.textContent = String(webSheetRows.length);
        els.webCountBadge.hidden = webSheetRows.length === 0;
      }
      if (els.webBtn) {
        els.webBtn.setAttribute("data-count", String(webSheetRows.length));
        const webHotkey = formatHudShortcut("Alt+3");
        els.webBtn.title = webSheetRows.length
          ? `Web Sheet Quick-Navigator (${webSheetRows.length}) (${webHotkey})`
          : `Web Sheet Quick-Navigator (${webHotkey})`;
      }
      renderHudWebSheetList();
    };
    try {
      chrome.runtime.sendMessage({ type: "E0002_WEB_SHEET_GET", forceRefresh }, (resp) => {
        const runtimeErr = String(chrome.runtime?.lastError?.message || "").trim();
        handleWebSheetResponse(resp, runtimeErr);
      });
    } catch (err) {
      handleWebSheetResponse(null, err instanceof Error ? err.message : String(err));
    }
  }

  async function probeMediaAiDashboardQuota(svc) {
    const key = String(svc || "").trim().toLowerCase();
    const bodySample = readFastBodyText(document.body, 3200);
    const fetchJson = async (url) => {
      try {
        const r = await fetch(url, { credentials: "include", headers: { Accept: "application/json" } });
        return r.ok ? await r.json().catch(() => null) : null;
      } catch {
        return null;
      }
    };

    if (key === "suno") {
      const bill = await fetchJson("/api/billing/info/");
      if (bill && (bill.plan || bill.total_credits_left !== undefined || bill.is_active !== undefined)) {
        return {
          hasSignal: true,
          email: String(bill.user_email || bill.email || "").trim().toLowerCase(),
          mediaQuota: {
            planType: String(bill.plan?.name || (bill.is_active ? "Pro" : "Free")),
            creditsRemaining: bill.total_credits_left ?? bill.credits_left,
            creditsLimit: bill.monthly_limit ?? bill.plan?.monthly_credits,
            expiresAt: bill.renews_on || bill.period_end || null,
          },
        };
      }
    }

    if (key === "perplexity") {
      const [settings, sess] = await Promise.all([
        fetchJson("/rest/user/settings"),
        fetchJson("/api/auth/session"),
      ]);
      const tier =
        settings?.subscription_tier ||
        (settings?.is_pro || sess?.user?.is_pro ? "Pro" : settings ? "Free" : "");
      if (tier || sess?.user?.email) {
        return {
          hasSignal: Boolean(tier || /\bperplexity\s+pro\b/i.test(bodySample)),
          email: String(settings?.email || sess?.user?.email || "").trim().toLowerCase(),
          mediaQuota: {
            planType: tier || (/\benterprise\b/i.test(bodySample) ? "Enterprise" : /\bpro\b/i.test(bodySample) ? "Pro" : "Free"),
            creditsRemaining: settings?.pro_queries_remaining ?? settings?.remaining_pro_queries,
            creditsLimit: settings?.pro_queries_limit,
            expiresAt: settings?.subscription_end_date || settings?.current_period_end || null,
          },
        };
      }
    }

    if (key === "heygen") {
      const [uInfo, quota] = await Promise.all([
        fetchJson("/api/v2/user/info"),
        fetchJson("/v1/user.remaining_quota"),
      ]);
      const data = uInfo?.data || uInfo;
      const qData = quota?.data || quota;
      if (data?.plan_type || data?.subscription || qData?.remaining_quota !== undefined) {
        return {
          hasSignal: true,
          email: String(data?.email || "").trim().toLowerCase(),
          mediaQuota: {
            planType: String(data?.plan_type || data?.subscription?.plan || "Free"),
            workspaceRole: String(data?.role || data?.workspace_role || ""),
            creditsRemaining: qData?.remaining_quota ?? data?.credits,
            creditsLimit: qData?.total_quota ?? data?.total_credits,
            expiresAt: data?.subscription?.expire_time || data?.expire_at || null,
          },
        };
      }
    }

    if (key === "runway") {
      const me = (await fetchJson("/v1/users/me")) || (await fetchJson("/api/v1/user"));
      const u = me?.user || me;
      if (u?.plan || u?.planName || u?.creditBalance !== undefined || u?.credits !== undefined) {
        return {
          hasSignal: true,
          email: String(u?.email || "").trim().toLowerCase(),
          mediaQuota: {
            planType: String(u?.unlimited ? "Unlimited" : u?.planName || u?.plan || "Free"),
            workspaceRole: String(u?.teamRole || u?.role || ""),
            creditsRemaining: u?.creditBalance ?? u?.credits,
            creditsLimit: u?.monthlyCredits ?? u?.maxCredits,
            expiresAt: u?.subscriptionRenewsAt || u?.periodEnd || null,
          },
        };
      }
    }

    if (key === "kling") {
      const prof = (await fetchJson("/api/user/profile")) || (await fetchJson("/api/account/info"));
      const d = prof?.data || prof;
      if (d?.memberType || d?.vipType || d?.remainPoints !== undefined) {
        return {
          hasSignal: true,
          email: String(d?.email || "").trim().toLowerCase(),
          mediaQuota: {
            planType: String(d?.memberType || d?.vipType || "Free"),
            creditsRemaining: d?.remainPoints ?? d?.credits,
            creditsLimit: d?.totalPoints ?? d?.maxPoints,
            expiresAt: d?.expireTime || null,
          },
        };
      }
    }

    if (key === "u-next") {
      if (
        /GUN8030006|ログインID.*パスワード/i.test(bodySample) ||
        (host === "account.unext.jp" && /^\/login/i.test(String(window.location.pathname || "")))
      ) {
        return { hasSignal: false, email: "", mediaQuota: null };
      }
      const ptMatch = bodySample.match(/(\d[\d,]{0,5})\s*(?:ポイント|\b(?:pt|points)\b)/i);
      const pts = ptMatch ? Number(ptMatch[1].replace(/,/g, "")) : undefined;
      const expMatch = bodySample.match(/(20\d{2})[年/-](\d{1,2})[月/-](\d{1,2})/);
      const expiresAt = expMatch
        ? `${expMatch[1]}-${String(expMatch[2]).padStart(2, "0")}-${String(expMatch[3]).padStart(2, "0")}T00:00:00.000Z`
        : null;
      let planType = "";
      if (/無料トライアル|31日間|31-day\s*free\s*trial/i.test(bodySample)) {
        planType = "U-NEXT Trial 31d";
      } else if (/月額プラン|見放題/i.test(bodySample) || (Number.isFinite(pts) && pts >= 500)) {
        planType = "U-NEXT Monthly";
      } else if (host === "myaccount.unext.jp" || (host === "support.unext.jp" && /^\/service/i.test(String(window.location.pathname || "")))) {
        planType = "U-NEXT Monthly";
      }
      if (planType || Number.isFinite(pts)) {
        return {
          hasSignal: true,
          email: "",
          mediaQuota: {
            planType: planType || "U-NEXT Monthly",
            ...(Number.isFinite(pts) ? { creditsRemaining: pts } : {}),
            ...(expiresAt ? { expiresAt } : {}),
          },
        };
      }
      return { hasSignal: false, email: "", mediaQuota: null };
    }

    if (key === "figma") {
      const state = await fetchJson("/api/user/state");
      const userObj = state?.meta?.user || state?.user || state?.meta || null;
      const email = String(userObj?.email || "").trim().toLowerCase();
      const orgs = Array.isArray(state?.meta?.orgs) ? state.meta.orgs : [];
      const teams = Array.isArray(state?.meta?.teams) ? state.meta.teams : [];
      const firstOrg = orgs[0] || null;
      const firstTeam = teams[0] || null;
      let planType = String(
        firstOrg?.plan_tier ||
          firstTeam?.subscription_tier ||
          firstTeam?.plan ||
          userObj?.plan_tier ||
          "",
      ).trim();
      if (!planType) {
        if (/figma\s+for\s+education|\beducation\b/i.test(bodySample)) planType = "Figma Education";
        else if (/\benterprise\b/i.test(bodySample)) planType = "Figma Enterprise";
        else if (/\borganization\b/i.test(bodySample)) planType = "Figma Organization";
        else if (/\bprofessional\b|\bfigma\s+pro\b/i.test(bodySample)) planType = "Figma Professional";
      }
      const workspaceRole = String(
        firstOrg?.role || firstTeam?.role || (/\bstudent\b/i.test(bodySample) ? "student" : ""),
      ).trim().toLowerCase();
      if (planType || email) {
        return {
          hasSignal: Boolean(planType),
          email,
          mediaQuota: {
            planType: planType || "Free",
            workspaceRole,
          },
        };
      }
    }

    if (key === "deepseek") {
      if (host === "platform.deepseek.com") {
        const [cur, bal] = await Promise.all([
          fetchJson("/api/v0/users/current"),
          fetchJson("/api/v0/usage/balance"),
        ]);
        const uData = cur?.data?.biz_data || cur?.data || cur || {};
        const email = String(uData?.email || "").trim().toLowerCase();
        const infos = Array.isArray(bal?.balance_infos) ? bal.balance_infos : [];
        const totalBalance = infos.reduce((acc, row) => acc + (Number(row?.total_balance) || 0), 0);
        if (email || infos.length > 0) {
          return {
            hasSignal: true,
            email,
            mediaQuota: {
              planType: totalBalance > 0 ? "API Funded" : "Logged In",
              ...(infos.length > 0 ? { creditsRemaining: totalBalance } : {}),
            },
          };
        }
      } else {
        const cur = await fetchJson("/api/v0/users/current");
        const uData = cur?.data?.biz_data || cur?.data || cur || {};
        const email = String(uData?.email || "").trim().toLowerCase();
        if (email) {
          return {
            hasSignal: true,
            email,
            mediaQuota: { planType: "Logged In" },
          };
        }
      }
      return { hasSignal: false, email: "", mediaQuota: null };
    }

    if (key === "grammarly") {
      const gUser =
        (await fetchJson("https://auth.grammarly.com/v3/user")) ||
        (await fetchJson("/v3/user"));
      if (gUser && (gUser.email || gUser.subscription || gUser.isPremium !== undefined || gUser.isBusiness !== undefined)) {
        const planType = gUser.isBusiness
          ? "Grammarly Business"
          : gUser.isPremium || /\b(?:pro|premium|paid)\b/i.test(String(gUser.subscription || gUser.type || ""))
            ? "Grammarly Pro"
            : String(gUser.subscription || gUser.type || "Free");
        return {
          hasSignal: true,
          email: String(gUser.email || "").trim().toLowerCase(),
          mediaQuota: {
            planType,
            isPro: Boolean(gUser.isPremium || gUser.isBusiness),
            workspaceRole: String(gUser.role || ""),
          },
        };
      }
    }

    const extractIsoDateHint = (text) => {
      const s = String(text || "");
      const anchor = s.match(/(?:renew|expire|valid|billing|until|next\s+payment|有効期限|到期|hết\s*hạn)[^\n]{0,60}/i);
      const scope = anchor ? anchor[0] : s;
      const ymd = scope.match(/(20\d{2})[-/年](\d{1,2})[-/月](\d{1,2})/);
      if (ymd) {
        return `${ymd[1]}-${String(ymd[2]).padStart(2, "0")}-${String(ymd[3]).padStart(2, "0")}T00:00:00.000Z`;
      }
      const mdy = scope.match(/\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2}),?\s+(20\d{2})\b/i);
      if (mdy) {
        const parsed = Date.parse(`${mdy[1]} ${mdy[2]}, ${mdy[3]} UTC`);
        if (Number.isFinite(parsed)) return new Date(parsed).toISOString();
      }
      return null;
    };

    if (key === "meitu") {
      if (/\b(?:sign\s*in|log\s*in)\b/i.test(bodySample.slice(0, 220)) && !/vip|会员|svip/i.test(bodySample)) {
        return { hasSignal: false, email: "", mediaQuota: null };
      }
      const expiresAt = extractIsoDateHint(bodySample);
      if (/\bexpired\b|已过期|会员已过期/i.test(bodySample)) {
        return {
          hasSignal: true,
          email: "",
          mediaQuota: { planType: "Expired", xiuxiuVip: 3, ...(expiresAt ? { expiresAt } : {}) },
        };
      }
      if (/vip\+|svip|super\s*vip/i.test(bodySample)) {
        return {
          hasSignal: true,
          email: "",
          mediaQuota: { planType: "Meitu VIP+", xiuxiuVip: 1, ...(expiresAt ? { expiresAt } : {}) },
        };
      }
      if (/meitu\s*vip|粉钻\s*vip|会员有效期|\bvip\b/i.test(bodySample)) {
        return {
          hasSignal: true,
          email: "",
          mediaQuota: { planType: "Meitu VIP", xiuxiuVip: 1, ...(expiresAt ? { expiresAt } : {}) },
        };
      }
      return { hasSignal: false, email: "", mediaQuota: null };
    }

    if (key === "nordvpn") {
      if (host === "my.nordaccount.com") {
        const services = await fetchJson("/v1/users/services");
        if (Array.isArray(services)) {
          const nordSvc = services.find((it) => /nordvpn/i.test(String(it?.service?.identifier || it?.service?.name || "")));
          if (nordSvc) {
            const st = String(nordSvc.status || "").toLowerCase();
            const isActive = st === "active";
            return {
              hasSignal: true,
              email: "",
              mediaQuota: {
                planType: isActive ? String(nordSvc?.service?.name || "NordVPN Active") : "Free",
                isPro: isActive,
                ...(nordSvc.expires_at ? { expiresAt: nordSvc.expires_at } : {}),
              },
            };
          }
        }
      }
      const expiresAt = extractIsoDateHint(bodySample);
      const nordMatch = bodySample.match(/\bNordVPN\s+(Ultra|Complete|Plus|Prime|Standard|Basic)\b/i);
      if (nordMatch || (/\bnordvpn\b/i.test(bodySample) && /\bactive\b/i.test(bodySample))) {
        return {
          hasSignal: true,
          email: "",
          mediaQuota: {
            planType: nordMatch ? `NordVPN ${nordMatch[1]}` : "NordVPN Active",
            isPro: true,
            ...(expiresAt ? { expiresAt } : {}),
          },
        };
      }
      return { hasSignal: false, email: "", mediaQuota: null };
    }

    if (key === "surfshark") {
      if (host === "my.surfshark.com") {
        const me = await fetchJson("/api/v1/account/users/me");
        const email = String(me?.email || "").trim().toLowerCase();
        const subPlan = String(me?.subscription?.plan || me?.plan || "").trim();
        const expiresAt = me?.subscription?.expiresAt || me?.expiresAt || extractIsoDateHint(bodySample);
        if (subPlan || email) {
          const hasPlan = Boolean(subPlan) || /\bsurfshark\s+(?:one\+?|starter)\b|\bactive\s+subscription\b/i.test(bodySample);
          if (hasPlan) {
            return {
              hasSignal: true,
              email,
              mediaQuota: {
                planType: subPlan || (bodySample.match(/\bSurfshark\s+(One\+?|Starter)\b/i)?.[0] || "Surfshark Active"),
                isPro: true,
                ...(expiresAt ? { expiresAt } : {}),
              },
            };
          }
        }
      }
      const expiresAt = extractIsoDateHint(bodySample);
      const ssMatch = bodySample.match(/\bSurfshark\s+(One\+?|One\s+Plus|Starter)\b/i);
      if (ssMatch || (/\bsurfshark\b/i.test(bodySample) && /\bactive\s+subscription\b/i.test(bodySample))) {
        return {
          hasSignal: true,
          email: "",
          mediaQuota: {
            planType: ssMatch ? ssMatch[0] : "Surfshark Active",
            isPro: true,
            ...(expiresAt ? { expiresAt } : {}),
          },
        };
      }
      return { hasSignal: false, email: "", mediaQuota: null };
    }

    if (key === "expressvpn") {
      const expiresAt = extractIsoDateHint(bodySample);
      const exMatch = bodySample.match(/\bExpressVPN\s+(Pro|Advanced|Basic)\b/i);
      if (
        exMatch ||
        /\byour\s+expressvpn\s+subscription\s+is\s+active\b|\bactive\s+subscription\b/i.test(bodySample)
      ) {
        return {
          hasSignal: true,
          email: "",
          mediaQuota: {
            planType: exMatch ? exMatch[0] : "ExpressVPN Active",
            isPro: true,
            ...(expiresAt ? { expiresAt } : {}),
          },
        };
      }
      return { hasSignal: false, email: "", mediaQuota: null };
    }

    if (key === "spotify") {
      let email = "";
      let planType = "";
      let expiresAt = null;
      if (host === "www.spotify.com" || host === "spotify.com") {
        const [ov, prof] = await Promise.all([
          fetchJson("/api/overview"),
          fetchJson("/api/account-settings/v1/profile"),
        ]);
        email = String(prof?.email || ov?.email || "").trim().toLowerCase();
        planType = String(ov?.plan?.name || ov?.currentPlan || "").trim();
        expiresAt = ov?.plan?.nextBillingDate || ov?.nextBillingDate || null;
      }
      if (!planType) {
        const spMatch = bodySample.match(/\b(Premium\s+Family|Premium\s+Duo|Premium\s+Student|Premium\s+Individual|Spotify\s+Premium)\b/i);
        planType = spMatch ? spMatch[1] : "";
      }
      if (planType) {
        const roleText = bodySample.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, " ");
        const isFamilyMember =
          /\bfamily\s+member\b|\bmanaged\s+by\b/i.test(roleText) &&
          !/\bplan\s+manager\b|\b(?:family\s+|plan\s+)?owner\b/i.test(roleText);
        return {
          hasSignal: true,
          email,
          mediaQuota: {
            planType,
            isPro: true,
            workspaceRole: isFamilyMember ? "member" : "",
            ...(expiresAt || extractIsoDateHint(bodySample)
              ? { expiresAt: expiresAt || extractIsoDateHint(bodySample) }
              : {}),
          },
        };
      }
      return { hasSignal: false, email, mediaQuota: null };
    }

    if (key === "zoom") {
      const info = await fetchJson("/rest/profile/info");
      const d = info?.result || info?.data || info || null;
      const email = String(d?.email || "").trim().toLowerCase();
      let planType = String(d?.planName || d?.licenseType || d?.userTypeLabel || "").trim();
      if (!planType) {
        const zmMatch = bodySample.match(/\b(Zoom\s+Enterprise|Zoom\s+Business|Zoom\s+Education|Zoom\s+Workplace\s+Pro|Zoom\s+Pro|Licensed)\b/i);
        planType = zmMatch ? zmMatch[1] : "";
      }
      const rawRole = String(d?.role || "").trim().toLowerCase();
      const roleText = bodySample.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, " ");
      const workspaceRole =
        rawRole || (/\bmember\b/i.test(roleText) && !/\b(?:owner|admin)\b/i.test(roleText) ? "member" : "");
      if (planType) {
        return {
          hasSignal: true,
          email,
          mediaQuota: {
            planType,
            isPro: !/\bbasic\b|\bfree\b/i.test(planType),
            workspaceRole,
            ...(d?.expiresAt || extractIsoDateHint(bodySample)
              ? { expiresAt: d?.expiresAt || extractIsoDateHint(bodySample) }
              : {}),
          },
        };
      }
      return { hasSignal: false, email, mediaQuota: null };
    }

    // Structured DOM / workspace badge fallback (`CapCut`, `Canva`, `Grammarly`, and SPA dashboards)
    let domPlanHint = "";
    let workspaceRole = "";
    if (key === "capcut") {
      if (/\bteam\s*pro\b|\bcapcut\s*team/i.test(bodySample)) domPlanHint = "CapCut Team Pro";
      else if (/\bcapcut\s*pro\b|\bpro\s*member/i.test(bodySample)) domPlanHint = "CapCut Pro";
      if (/\b(?:member|editor|viewer)\b/i.test(bodySample) && !/\bowner\b/i.test(bodySample)) workspaceRole = "member";
    } else if (key === "canva") {
      if (/\bcanva\s+for\s+education\b|\beducation\b/i.test(bodySample)) domPlanHint = "Canva Education";
      else if (/\bnonprofit\b/i.test(bodySample)) domPlanHint = "Canva Nonprofit";
      else if (/\bcanva\s+teams\b|\bcanva\s+for\s+teams\b/i.test(bodySample)) domPlanHint = "Canva Teams";
      else if (/\bcanva\s+pro\b/i.test(bodySample)) domPlanHint = "Canva Pro";
      if (/\b(?:student|member)\b/i.test(bodySample) && !/\b(?:teacher|owner|administrator)\b/i.test(bodySample)) {
        workspaceRole = "member";
      }
    } else if (key === "grammarly") {
      if (/\bgrammarly\s+business\b/i.test(bodySample)) domPlanHint = "Grammarly Business";
      else if (/\bgrammarly\s+(?:pro|premium)\b/i.test(bodySample)) domPlanHint = "Grammarly Pro";
    } else if (/\b(?:premier|unlimited|creator|pro)\b/i.test(bodySample)) {
      const m = bodySample.match(/\b(Premier|Unlimited|Creator|Enterprise|Standard|Pro)\b/i);
      domPlanHint = m ? m[1] : "";
    }

    const creditsMatch = bodySample.match(/(\d[\d,]{0,6})\s*(?:credits?|points?)\s*(?:left|remaining)?/i);
    const parsedCredits = creditsMatch ? Number(creditsMatch[1].replace(/,/g, "")) : undefined;
    if (domPlanHint || Number.isFinite(parsedCredits)) {
      return {
        hasSignal: true,
        email: "",
        mediaQuota: {
          domPlanHint: domPlanHint || "Free",
          workspaceRole,
          ...(Number.isFinite(parsedCredits) ? { creditsRemaining: parsedCredits } : {}),
        },
      };
    }
    return { hasSignal: false, email: "", mediaQuota: null };
  }

  function hasGoogleHumanVerificationGate() {
    if (hasHumanTurnstileGate()) return true;
    const p = String(window.location.pathname || "/");
    if (/\/challenge\/(?:recaptcha|dp|ipp|iap)(?:\/|$)/i.test(p)) return true;
    const captchaImg = document.querySelector('#captchaimg, img[src*="/sorry/"], img[alt*="captcha" i]');
    if (captchaImg && isVisible(captchaImg)) return true;
    const bodyLow = readFastBodyText(document.body, 2600).toLowerCase();
    return /(?:enter the characters|type the text you hear|nhập các ký tự bạn thấy|check your (?:phone|pixel|iphone|ipad|samsung)|tap yes on your phone|kiểm tra điện thoại|scan the qr code|quét mã qr|get a verification code at )/i.test(
      bodyLow,
    );
  }

  function assistGoogleAccountsSignIn({ pathname = "/", idInp = null, pwInp = null, otpTarget = null } = {}) {
    if (host !== "accounts.google.com" || !activeAccount) return false;
    // Strict safety invariant: NEVER solve, click through, or automate CAPTCHA/Device/QR challenges.
    if (hasGoogleHumanVerificationGate()) {
      waitingManualGoogleGate = true;
      if (!railTabUserToggled && !hudCollapsed) {
        setActiveRailTab("vault", { expand: true });
      }
      if (/\/challenge\/iap(?:\/|$)/i.test(pathname)) {
        setStatus(
          "Google QR Checkpoint (/challenge/iap) — skipped auto-login & synced checkpoint_qr to P0020.",
          "warn",
        );
      } else {
        setStatus(
          "Human verification required (CAPTCHA/Device/QR) — complete manually in visible browser; E0002 will resume Password/2FA after you finish.",
          "warn",
        );
      }
      return true;
    }
    if (waitingManualGoogleGate) {
      waitingManualGoogleGate = false;
      autoAdvancedPasswordKey = "";
      autoFilledTotpKey = "";
      autoSubmittedTotpKey = "";
    }

    // 1. Account Chooser tile click (strictly account-chooser screens — never click pills/options on /challenge/* screens)
    const isGoogleChallengeChooser =
      /\/challenge\/selection/i.test(pathname) ||
      /(?:choose how you want to sign in|chọn cách bạn muốn đăng nhập|select a verification method)/i.test(
        String(document.body?.innerText || "").slice(0, 1200),
      );
    if (
      !idInp &&
      !pwInp &&
      !otpTarget &&
      !isGoogleChallengeChooser &&
      !/\/challenge\//i.test(pathname) &&
      activeAccount.accountLower
    ) {
      const chooserTile = Array.from(
        document.querySelectorAll('[data-identifier], [data-email], li[role="link"], div[role="link"]'),
      ).find((el) => {
        if (el.closest(`#${HUD_ID}`) || !isVisible(el)) return false;
        const idAttr = String(el.getAttribute("data-identifier") || el.getAttribute("data-email") || "").trim().toLowerCase();
        if (idAttr === activeAccount.accountLower) return true;
        return String(el.innerText || "").toLowerCase().includes(activeAccount.accountLower);
      });
      const chooserKey = `${pathname}:${activeAccount.accountLower}`;
      if (chooserTile && autoClickedGoogleChooserKey !== chooserKey) {
        autoClickedGoogleChooserKey = chooserKey;
        setStatus(`Selecting ${activeAccount.accountLower} (#${activeAccount.browser || detectedProfileCode || "----"})...`, "ok");
        chooserTile.click();
        return true;
      }
    }

    // 1b. Google Email step (advance even when pre-filled via ?Email=... or Chrome autofill)
    if (idInp && !pwInp && !otpTarget) {
      const idVal = preferredLoginIdentifier(activeAccount);
      if (idVal) {
        const curVal = String(idInp.value || "").trim();
        if (curVal.toLowerCase() !== idVal.toLowerCase()) {
          applyFillIdentifier(true);
        } else {
          const stepKey = `${window.location.origin}${pathname}:${idVal}`;
          if (autoAdvancedEmailKey !== stepKey) {
            autoAdvancedEmailKey = stepKey;
            setTimeout(() => {
              if (!hasGoogleHumanVerificationGate()) clickContinueEmailButton();
            }, 240);
            setStatus(`Confirmed ${idVal} (#${activeAccount.browser || detectedProfileCode || "----"}) & advancing...`, "ok");
          }
        }
      }
      return true;
    }

    // 2. Password step with auto-advance & backup password fallback
    if (pwInp) {
      const wrongPwBanner = /(?:wrong password|sai mật khẩu|try again or click forgot password)/i.test(
        String(document.body?.innerText || "").slice(0, 1800),
      );
      const useBackup = Boolean(wrongPwBanner && activeAccount.backupPassword && !autoTriedGoogleBackupPw);
      if (wrongPwBanner && useBackup) {
        autoTriedGoogleBackupPw = true;
      }
      if (!String(pwInp.value || "").trim() || useBackup) {
        const okFill = applyFillPassword(useBackup);
        if (okFill && !hasGoogleHumanVerificationGate()) {
          const pwKey = `${pathname}:${activeAccount.id}:${useBackup ? "bak" : "pri"}`;
          if (autoAdvancedPasswordKey !== pwKey) {
            autoAdvancedPasswordKey = pwKey;
            setTimeout(() => {
              if (!hasGoogleHumanVerificationGate()) clickContinueEmailButton();
            }, 240);
          }
        }
      }
      return true;
    }

    // 3. Recovery email knowledge check (/challenge/kpe)
    if (/\/challenge\/kpe/i.test(pathname) && activeAccount.mailRecover) {
      const recInp = document.querySelector('input[name="knowledgePreregisteredEmailResponse"], input[type="email"]');
      if (recInp && isVisible(recInp) && !String(recInp.value || "").trim()) {
        setNativeInputValue(recInp, activeAccount.mailRecover);
        const recKey = `${pathname}:${activeAccount.mailRecover}`;
        if (autoFilledRecoveryEmailKey !== recKey) {
          autoFilledRecoveryEmailKey = recKey;
          setTimeout(() => {
            if (!hasGoogleHumanVerificationGate()) clickContinueEmailButton();
          }, 240);
          setStatus(`Filled recovery email ${activeAccount.mailRecover} & continuing...`, "ok");
        }
        return true;
      }
    }

    // 4. Challenge method selector (/challenge/selection) — leave choice to the user (never auto-click)
    if (isGoogleChallengeChooser) {
      setStatus("2-Step Verification chooser — please select your preferred sign-in method.", "muted");
      return false;
    }

    // 5. 2FA TOTP / Backup Code step
    if (otpTarget && !String(otpTarget.els[0]?.value || "").trim()) {
      const stepKey = `${window.location.origin}${pathname}:${activeAccount.id}`;
      if (activeAccount.hasTotp) {
        if (autoFilledTotpKey !== stepKey) {
          autoFilledTotpKey = stepKey;
          applyFillTotp(true, { autoSubmit: true });
        }
        return true;
      }
      if (activeAccount.backupCode) {
        const firstBackup = String(activeAccount.backupCode)
          .split(/[\s,|;]+/)
          .map((s) => s.trim())
          .find((s) => /^\d{6,10}$/.test(s));
        if (firstBackup && fillCodeIntoOtpInputs(firstBackup)) {
          if (autoSubmittedTotpKey !== `${stepKey}:bak`) {
            autoSubmittedTotpKey = `${stepKey}:bak`;
            setTimeout(() => {
              if (!hasGoogleHumanVerificationGate()) clickContinueEmailButton();
            }, 240);
            setStatus("Filled 2FA backup code & continuing...", "ok");
          }
          return true;
        }
      }
    }

    return false;
  }

  function autoAssistCurrentScreen() {
    if (!hudMounted || authRequiredState) return;
    passSignalCache = typeof WeakMap === "function" ? new WeakMap() : null;
    renderAutoFillPauseControl();
    // 0. Automatic Deactivated / Banned / Appeal / Past-Due Banner + API/Graph Cross-Check
    if (activeAccount?.id || activeAccount?.account) {
      const faultSnippet = detectVisibleFaultSnippetOnPage();
      if (faultSnippet) {
        const faultKey = `${window.location.origin}${window.location.pathname}:${activeAccount.id || activeAccount.account}:${faultSnippet.toLowerCase()}`;
        if (autoReportedFaultKey !== faultKey) {
          autoReportedFaultKey = faultKey;
          void runHudUnifiedPlanAndHealthCheck({ manual: false, bodySnippet: faultSnippet });
        }
      }
    }

    // 4. Authenticated dashboard auto-sync (even when activeAccount is resolved by live session email)
    if (platform.isAuthedSurface(host, String(window.location.pathname || "/")) && !didAutoDashboardSync) {
      void syncCurrentDashboardSession({ manual: false });
    }

    if (isAutoFillPausedForTab()) {
      const remMs = getAutoFillPauseRemainingMs();
      const mins = remMs > 0 ? Math.max(1, Math.ceil(remMs / 60_000)) : 5;
      setStatus(`Auto-fill paused (${mins}m left on this tab) — click Paused to resume.`, "warn");
      return;
    }

    if (!activeAccount) {
      setStatus(
        detectedProfileCode
          ? `Profile #${detectedProfileCode} detected — no bound ${platform.service} account in your P0020.`
          : `No auto-matched ${platform.service} account yet.`,
        "muted",
      );
      return;
    }

    if (host === "accounts.google.com" || platform.isAuthRoute) {
      void processPendingGoogleOAuthHandoff();
    }

    if (platform.service === "Kalodata") {
      const kaloAuto = prepareKalodataLoginForm(
        preferredLoginIdentifier(activeAccount),
        Boolean(activeAccount.password),
      );
      if (kaloAuto.switched) {
        setTimeout(() => autoAssistCurrentScreen(), 280);
        return;
      }
    }

    const pwInp = findPasswordInput() || null;
    const idInp = findIdentifierInput(pwInp);
    const otpTarget = findOtpInputs();
    const pathname = String(window.location.pathname || "/");

    if (host === "accounts.google.com" && assistGoogleAccountsSignIn({ pathname, idInp, pwInp, otpTarget })) {
      return;
    }

    // 1. Both Identifier + Password visible on 1-step login page (Facebook, GitHub, Discord, ElevenLabs, TikTok, etc.)
    if (pwInp && isAutoFillEligiblePasswordInput(pwInp)) {
      if (idInp && !String(idInp.value || "").trim() && canAutoFillIdentifierOnCurrentScreen(idInp, { pwInp })) {
        applyFillIdentifier(false);
      }
      if (!String(pwInp.value || "").trim() && activeAccount.password) {
        applyFillPassword(false);
      } else if (hasHumanTurnstileGate()) {
        setStatus("Human verification detected: complete challenge manually, then submit.", "warn");
      }
      return;
    }

    // 2. 2-step Identifier-first screen (ONLY on verified login/signup/auth forms — never invite/share/settings modals)
    if (idInp && canAutoFillIdentifierOnCurrentScreen(idInp, { pwInp: null })) {
      if (!String(idInp.value || "").trim()) {
        applyFillIdentifier(true);
      }
      return;
    }

    // 3. 2FA TOTP or Email OTP verification step
    if (otpTarget) {
      const firstVal = String(otpTarget.els[0]?.value || "").trim();
      if (!firstVal) {
        const stepKey = `${window.location.origin}${pathname}:${activeAccount.id}`;
        if (activeAccount.hasTotp && !isLikelyEmailOtpPrompt()) {
          if (autoFilledTotpKey !== stepKey) {
            autoFilledTotpKey = stepKey;
            applyFillTotp(true);
          }
          return;
        }
        const canPollEmailOtpHere = Boolean(
          platform.isDedicatedAuthHost || platform.isAuthRoute || isLikelyEmailOtpPrompt(),
        );
        if (canPollEmailOtpHere && autoPolledEmailOtpKey !== stepKey) {
          autoPolledEmailOtpKey = stepKey;
          clearTimeout(autoOtpRetryTimer);
          setStatus("Verification code step detected — polling P0020 mailbox OTP...", "muted");
          autoOtpRetryTimer = setTimeout(
            () => applyFetchAndFillEmailOtp(true, { preferMagicLink: false, retryAttempt: 0 }),
            2200,
          );
          return;
        }
      }
      return;
    }
  }

  /* ── Vault Capture Bar (New / Changed Password & 2FA Secret -> P0020) ── */
  function scanPageTotpSecretCandidate() {
    for (const a of document.querySelectorAll('a[href^="otpauth://"]')) {
      const href = String(a.getAttribute("href") || "").trim();
      if (/secret=[A-Z2-7]{16,}/i.test(href)) return href;
    }
    for (const el of document.querySelectorAll("code, pre, kbd, input[readonly], [data-secret], [data-totp-secret]")) {
      if (root?.contains(el)) continue;
      const attrSec = String(el.getAttribute?.("data-secret") || el.getAttribute?.("data-totp-secret") || "").trim();
      if (/^[A-Z2-7]{16,64}$/i.test(attrSec.replace(/[\s-]+/g, ""))) {
        return attrSec.replace(/[\s-]+/g, "").toUpperCase();
      }
      const txt = String(el.value || el.textContent || "").trim();
      if (txt.length >= 16 && txt.length <= 80) {
        const compact = txt.replace(/[\s-]+/g, "");
        if (/^[A-Z2-7]{16,64}$/.test(compact)) return compact;
      }
    }
    return "";
  }

  function scanPageCredentialCandidate() {
    const idInp = findIdentifierInput();
    const pwInputs = Array.from(document.querySelectorAll('input[type="password"]')).filter(
      (el) => !root?.contains(el) && isVisible(el),
    );
    // On password-change screens with Current + New + Confirm inputs, prefer autocomplete="new-password" or last non-empty password
    const newPwInp =
      pwInputs.find((el) => /new-password/i.test(String(el.getAttribute("autocomplete") || ""))) ||
      [...pwInputs].reverse().find((el) => String(el.value || "").trim().length >= 4) ||
      pwInputs[0] ||
      null;
    return {
      account: String(idInp?.value || "").trim(),
      password: String(newPwInp?.value || "").trim(),
      secret: scanPageTotpSecretCandidate(),
    };
  }

  function openCaptureBar({ account = "", password = "", secret = "", reason = "new", manual = false } = {}) {
    if (authRequiredState || !hudMounted || !els.captureBar) return;
    const key = `${platform.service}:${account.toLowerCase()}:${password}:${secret}`;
    if (!manual && key === captureBarDismissedKey) return;

    setActiveRailTab("capture", { expand: true });

    const slotTag = detectedProfileCode ? `#${detectedProfileCode}` : "P0020";
    if (els.captureTitle) {
      els.captureTitle.textContent =
        reason === "update"
          ? `Update ${platform.service} Password/2FA on ${slotTag}?`
          : `Save new ${platform.service} account to ${slotTag}?`;
    }
    if (els.captureAccount && (manual || account)) els.captureAccount.value = account;
    if (els.capturePass && (manual || password)) els.capturePass.value = password;
    if (els.captureSecret && (manual || secret)) els.captureSecret.value = secret;
    if (els.captureSaveBtn) {
      els.captureSaveBtn.textContent = reason === "update" ? `Update ${slotTag} in P0020` : `Save to ${slotTag} in P0020`;
    }
  }

  function hideCaptureBar(rememberDismiss = false) {
    if (rememberDismiss) {
      const acc = String(els.captureAccount?.value || "").trim().toLowerCase();
      const pw = String(els.capturePass?.value || "").trim();
      const sec = String(els.captureSecret?.value || "").trim();
      captureBarDismissedKey = `${platform.service}:${acc}:${pw}:${sec}`;
      try {
        chrome.storage?.local?.remove?.([STORAGE_PENDING_CAPTURE]);
      } catch {
        /* ignore */
      }
    }
    captureBarVisible = false;
    captureManualOpen = false;
    if (activeRailTab === "capture") {
      setActiveRailTab("vault", { expand: false });
    } else if (els.captureBar) {
      els.captureBar.style.display = "none";
    }
  }

  function evaluateAndOfferCapture(cand) {
    if (authRequiredState) return;
    const acc = String(cand.account || activeAccount?.account || "").trim();
    const pw = String(cand.password || "").trim();
    const sec = String(cand.secret || "").trim();
    if (!acc || (!pw && !sec)) return;
    if (pw && pw.length < 4) return;

    const matchingExisting =
      accounts.find(
        (a) =>
          String(a.account || "").toLowerCase() === acc.toLowerCase() &&
          (!detectedProfileCode || !a.browser || a.browser === detectedProfileCode),
      ) ||
      (activeAccount && String(activeAccount.account || "").toLowerCase() === acc.toLowerCase()
        ? activeAccount
        : null);

    if (!matchingExisting) {
      ensureHudDom();
      openCaptureBar({ account: acc, password: pw, secret: sec, reason: "new", manual: false });
      return;
    }

    const pwDiff = Boolean(
      pw && pw !== String(matchingExisting.password || "") && pw !== String(matchingExisting.backupPassword || ""),
    );
    const secNew = Boolean(sec && !matchingExisting.hasTotp);
    if (pwDiff || secNew) {
      ensureHudDom();
      openCaptureBar({ account: matchingExisting.account || acc, password: pw, secret: sec, reason: "update", manual: false });
    }
  }

  function inspectPageForUnsavedCredentials() {
    if (authRequiredState) return;
    const cand = scanPageCredentialCandidate();
    if (cand.password || cand.secret) {
      evaluateAndOfferCapture(cand);
    }
  }

  async function persistPendingCaptureBeforeNavigation() {
    if (authRequiredState) return;
    const cand = scanPageCredentialCandidate();
    const acc = String(cand.account || activeAccount?.account || "").trim();
    const pw = String(cand.password || "").trim();
    const sec = String(cand.secret || "").trim();
    if (!acc || (!pw && !sec)) return;
    try {
      await chrome.storage?.local?.set?.({
        [STORAGE_PENDING_CAPTURE]: {
          service: platform.service,
          host,
          account: acc,
          password: pw,
          secret: sec,
          browser: detectedProfileCode,
          capturedAt: Date.now(),
        },
      });
    } catch {
      /* ignore */
    }
  }

  async function checkPendingVaultCaptureOnLoad() {
    if (authRequiredState) return;
    try {
      const wrap = (await chrome.storage?.local?.get?.([STORAGE_PENDING_CAPTURE])) || {};
      const pend = wrap[STORAGE_PENDING_CAPTURE];
      if (!pend || typeof pend !== "object") return;
      if (Date.now() - Number(pend.capturedAt || 0) > 120_000) {
        await chrome.storage?.local?.remove?.([STORAGE_PENDING_CAPTURE]);
        return;
      }
      if (pend.service !== platform.service) return;
      evaluateAndOfferCapture(pend);
    } catch {
      /* ignore */
    }
  }

  function fillGeneratedPasswordIntoPage(generatedPw) {
    const pw = String(generatedPw || "").trim();
    if (!pw) return { filledCount: 0, account: "" };
    ensureHudDom();

    const pwInputs = Array.from(document.querySelectorAll('input[type="password"]')).filter(
      (el) => !root?.contains(el) && isVisible(el) && !el.disabled && !el.readOnly,
    );
    const nonCurrent = pwInputs.filter((el) => {
      const ac = String(el.getAttribute("autocomplete") || "").toLowerCase();
      const hint = fieldHint(el);
      if (ac === "current-password") return false;
      if (/\b(?:current|old|existing)\b/i.test(hint) && !/\b(?:new|confirm|repeat)\b/i.test(hint)) return false;
      return true;
    });
    const targets = nonCurrent.length > 0 ? nonCurrent : pwInputs;
    let filledCount = 0;
    for (const inp of targets) {
      if (setNativeInputValue(inp, pw)) filledCount += 1;
    }

    const idInp = findIdentifierInput();
    const acc = String(els.captureAccount?.value || idInp?.value || activeAccount?.account || "").trim();
    captureManualOpen = true;
    openCaptureBar({
      account: acc,
      password: pw,
      secret: String(els.captureSecret?.value || "").trim(),
      reason: activeAccount ? "update" : "new",
      manual: true,
    });
    return { filledCount, account: acc };
  }

  async function handleGenerateStandardPassword() {
    if (authRequiredState) {
      setStatus("Sign in to E0002 first.", "warn");
      return null;
    }
    const generated = generateStandardPasswordForService(platform.service);
    const { filledCount } = fillGeneratedPasswordIntoPage(generated);
    await navigator.clipboard.writeText(generated).catch(() => {});
    setStatus(
      filledCount > 0
        ? `Generated ${generated} — filled ${filledCount} password field(s) & copied! Click Save to P0020.`
        : `Generated ${generated} (copied to clipboard) — ready to Save to P0020.`,
      "ok",
    );
    return generated;
  }

  async function decodeElementViaBarcodeDetector(detector, el) {
    try {
      const hits = await detector.detect(el);
      if (Array.isArray(hits)) {
        for (const h of hits) {
          const sec = extractTotpSecretLocal(h?.rawValue || "");
          if (sec) return { rawValue: String(h.rawValue || ""), secret: sec };
        }
      }
    } catch {
      /* element type or CORS taint — try offscreen canvas */
    }
    try {
      const rect = el.getBoundingClientRect();
      const w = Math.max(120, Math.min(640, Math.round(el.naturalWidth || el.width?.baseVal?.value || rect.width || 240)));
      const h = Math.max(120, Math.min(640, Math.round(el.naturalHeight || el.height?.baseVal?.value || rect.height || 240)));
      const pad = 20;
      const canvas = document.createElement("canvas");
      canvas.width = w + pad * 2;
      canvas.height = h + pad * 2;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (el instanceof SVGElement) {
        const xml = new XMLSerializer().serializeToString(el);
        const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        try {
          const img = new Image();
          await new Promise((res, rej) => {
            img.onload = res;
            img.onerror = rej;
            img.src = url;
          });
          ctx.drawImage(img, pad, pad, w, h);
        } finally {
          URL.revokeObjectURL(url);
        }
      } else {
        ctx.drawImage(el, pad, pad, w, h);
      }

      const hits2 = await detector.detect(canvas);
      if (Array.isArray(hits2)) {
        for (const hHit of hits2) {
          const sec = extractTotpSecretLocal(hHit?.rawValue || "");
          if (sec) return { rawValue: String(hHit.rawValue || ""), secret: sec };
        }
      }
    } catch {
      /* ignore cross-origin taint; background captureVisibleTab fallback handles it */
    }
    return null;
  }

  async function scanPageQrCodeForTotp({ openBar = true } = {}) {
    if (authRequiredState) {
      return { ok: false, error: "Sign in to E0002 first." };
    }
    let decodedSecret = "";
    let decodedRaw = "";
    let totpCode = "";

    // 1. Fast DOM otpauth:// / Base32 text check first
    const textCandidate = scanPageTotpSecretCandidate();
    if (textCandidate) {
      decodedSecret = extractTotpSecretLocal(textCandidate);
      decodedRaw = textCandidate;
    }

    // 2. In-page BarcodeDetector on visible <img>, <canvas>, <svg>
    if (!decodedSecret && typeof globalThis.BarcodeDetector === "function") {
      let detector = null;
      try {
        detector = new globalThis.BarcodeDetector({ formats: ["qr_code"] });
      } catch {
        detector = null;
      }
      if (detector) {
        const mediaEls = Array.from(document.querySelectorAll("canvas, img, svg")).filter((el) => {
          if (root?.contains(el) || !isVisible(el)) return false;
          const r = el.getBoundingClientRect();
          return r.width >= 56 && r.height >= 56;
        });
        for (const el of mediaEls) {
          const hit = await decodeElementViaBarcodeDetector(detector, el);
          if (hit?.secret) {
            decodedSecret = hit.secret;
            decodedRaw = hit.rawValue;
            break;
          }
        }
      }
    }

    // 3. Fallback to MV3 background visible-tab screenshot QR decoder
    if (!decodedSecret) {
      const bgRes = await new Promise((resolve) => {
        try {
          chrome.runtime.sendMessage({ type: "E0002_VAULT_SCAN_TAB_QR" }, (r) => {
            void chrome.runtime.lastError;
            resolve(r || null);
          });
        } catch {
          resolve(null);
        }
      });
      if (bgRes?.ok && bgRes.secret) {
        decodedSecret = bgRes.secret;
        decodedRaw = bgRes.rawValue || bgRes.secret;
        totpCode = String(bgRes.totpCode || "");
      }
    }

    if (!decodedSecret) {
      if (openBar) setStatus("No 2FA QR code or Base32 secret found on visible screen.", "warn");
      return { ok: false, error: "No 2FA QR code detected on this page." };
    }

    if (!totpCode) {
      const totpRes = await new Promise((resolve) => {
        try {
          chrome.runtime.sendMessage({ type: "E0002_VAULT_GENERATE_TOTP", secret: decodedSecret }, (r) => {
            void chrome.runtime.lastError;
            resolve(r || null);
          });
        } catch {
          resolve(null);
        }
      });
      totpCode = String(totpRes?.totpCode || totpRes?.code || "");
    }

    if (totpCode) {
      fillCodeIntoOtpInputs(totpCode);
      await navigator.clipboard.writeText(totpCode).catch(() => {});
    } else {
      await navigator.clipboard.writeText(decodedSecret).catch(() => {});
    }

    if (openBar) {
      ensureHudDom();
      const idInp = findIdentifierInput();
      const acc = String(els.captureAccount?.value || idInp?.value || activeAccount?.account || "").trim();
      captureManualOpen = true;
      openCaptureBar({
        account: acc,
        password: String(els.capturePass?.value || "").trim(),
        secret: decodedSecret,
        reason: activeAccount ? "update" : "new",
        manual: true,
      });
      setStatus(
        totpCode
          ? `Decoded 2FA QR (${decodedSecret.slice(0, 6)}…) · filled/copied TOTP ${totpCode}! Click Save to P0020.`
          : `Decoded 2FA QR (${decodedSecret.slice(0, 6)}…) — click Save to P0020.`,
        "ok",
      );
    }

    return {
      ok: true,
      secret: decodedSecret,
      rawValue: decodedRaw,
      totpCode,
    };
  }

  async function submitVaultCaptureToP0020() {
    if (authRequiredState) return;
    const account = String(els.captureAccount?.value || "").trim();
    const password = String(els.capturePass?.value || "").trim();
    const secret = String(els.captureSecret?.value || "").trim();
    if (!account || (!password && !secret)) {
      setStatus("Enter Account and Password (or 2FA Secret) to save to P0020.", "warn");
      return;
    }
    if (els.captureSaveBtn) {
      els.captureSaveBtn.disabled = true;
      els.captureSaveBtn.textContent = "Saving...";
    }
    chrome.runtime.sendMessage(
      {
        type: "E0002_VAULT_UPSERT_CREDENTIAL",
        service: platform.service,
        url: window.location.href,
        account,
        password,
        secret,
        browser: detectedProfileCode,
        accountId:
          activeAccount && String(activeAccount.account || "").toLowerCase() === account.toLowerCase()
            ? activeAccount.id
            : "",
      },
      (resp) => {
        if (els.captureSaveBtn) {
          els.captureSaveBtn.disabled = false;
          els.captureSaveBtn.textContent = "Save to P0020";
        }
        if (!resp?.ok) {
          setStatus(resp?.error || "Failed to save credential to P0020.", "err");
          return;
        }
        try {
          chrome.storage?.local?.remove?.([STORAGE_PENDING_CAPTURE]);
        } catch {
          /* ignore */
        }
        hideCaptureBar(false);
        const verb = resp.action === "inserted" ? "Saved new" : "Updated";
        setStatus(
          `${verb} ${resp.service} (${resp.account}) on #${resp.browser || detectedProfileCode || "----"} in P0020!`,
          "ok",
        );
        const cleanSec = extractTotpSecretLocal(secret);
        if (cleanSec && findOtpInputs()) {
          chrome.runtime.sendMessage({ type: "E0002_VAULT_GENERATE_TOTP", secret: cleanSec }, (tRes) => {
            const codeVal = String(tRes?.totpCode || tRes?.code || "").trim();
            if (codeVal) fillCodeIntoOtpInputs(codeVal);
          });
        }
      },
    );
  }

  function setCustomDropdownOpen(nextOpen) {
    ddOpen = Boolean(nextOpen);
    if (!els.ddPanel || !els.ddTrigger) return;
    els.ddPanel.classList.toggle("is-open", ddOpen);
    els.ddTrigger.setAttribute("aria-expanded", ddOpen ? "true" : "false");
    if (ddOpen) {
      // Auto-flip downward if HUD was dragged or positioned near top of viewport
      const trigRect = els.ddTrigger.getBoundingClientRect();
      if (trigRect.top < 250) {
        els.ddPanel.style.bottom = "auto";
        els.ddPanel.style.top = "calc(100% + 6px)";
      } else {
        els.ddPanel.style.top = "auto";
        els.ddPanel.style.bottom = "calc(100% + 6px)";
      }
      renderCustomDropdownList();
      setTimeout(() => els.ddSearch?.focus(), 10);
    }
  }

  function renderCustomDropdownList() {
    if (!els.ddList) return;
    const q = ddSearchQuery.trim().toLowerCase();
    if (els.ddClear) els.ddClear.hidden = q.length === 0;
    const selectedVal = activeAccount ? String(activeAccount.id || activeAccount.account || "") : "";
    const checkSvg = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2L5 8.7L9.5 3.5"/></svg>`;

    const filtered = accounts.filter((acc) => {
      if (!q) return true;
      const hay = `#${acc.browser || ""} ${acc.account || ""} ${acc.serviceUid || ""} ${acc.planPackage || ""}`.toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      els.ddList.innerHTML = `<div style="padding:10px 8px;text-align:center;color:#8a93b2;font-size:11px;">No matching ${escapeHudHtml(platform.service)} accounts</div>`;
      return;
    }

    els.ddList.innerHTML = filtered
      .map((acc) => {
        const val = String(acc.id || acc.account || "");
        const isActive = Boolean(selectedVal && val === selectedVal);
        const isProfileSlot = Boolean(detectedProfileCode && acc.browser === detectedProfileCode);
        const pillHtml = isProfileSlot
          ? `<span style="font-size:9.5px;padding:1px 5px;border-radius:999px;background:rgba(99,102,241,0.22);color:#c7d2fe;font-weight:600;flex-shrink:0;">Auto</span>`
          : acc.quotaStatus === "ok"
            ? `<span style="font-size:9.5px;padding:1px 5px;border-radius:999px;background:rgba(16,185,129,0.16);color:#6ee7b7;font-weight:600;flex-shrink:0;">OK</span>`
            : "";
        return `
          <button type="button" class="e0002-dd-opt${isActive ? " is-active" : ""}" role="option" aria-selected="${isActive}" data-val="${escapeHudHtml(val)}">
            <span style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
              <span style="font-size:10px;padding:1px 5px;border-radius:5px;background:rgba(255,255,255,0.06);color:#a5b4fc;font-weight:600;flex-shrink:0;">#${escapeHudHtml(acc.browser || "----")}</span>
              <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHudHtml(acc.account || acc.serviceUid || "")}</span>
            </span>
            <span style="display:inline-flex;align-items:center;gap:6px;flex-shrink:0;">
              ${pillHtml}
              <span class="e0002-dd-circle">${isActive ? checkSvg : ""}</span>
            </span>
          </button>
        `;
      })
      .join("");
  }

  function populateSelectOptions() {
    if (!els.select) return;
    els.select.innerHTML = "";
    const placeholderText = detectedProfileCode
      ? `Profile #${detectedProfileCode} · ${platform.service} (${accounts.length})`
      : `${platform.service} Vault (${accounts.length})`;
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = `-- ${placeholderText} --`;
    els.select.appendChild(placeholder);

    for (const acc of accounts) {
      const opt = document.createElement("option");
      opt.value = acc.id || acc.account;
      const isProfileSlot = detectedProfileCode && acc.browser === detectedProfileCode;
      const tag = isProfileSlot ? " [Profile Match]" : acc.quotaStatus === "ok" ? " [OK]" : "";
      opt.textContent = `#${acc.browser || "----"} · ${acc.account || acc.serviceUid}${tag}`;
      els.select.appendChild(opt);
    }

    if (activeAccount) {
      els.select.value = activeAccount.id || activeAccount.account;
      const isProfileSlot = Boolean(detectedProfileCode && activeAccount.browser === detectedProfileCode);
      if (els.ddLabel) {
        els.ddLabel.textContent = `#${activeAccount.browser || "----"} · ${activeAccount.account || activeAccount.serviceUid}`;
      }
      if (els.ddTrigger) els.ddTrigger.classList.add("is-selected");
      if (els.ddBadge) {
        els.ddBadge.hidden = !isProfileSlot && activeAccount.quotaStatus !== "ok";
        els.ddBadge.textContent = isProfileSlot ? "Auto" : "OK";
      }
    } else {
      if (els.ddLabel) els.ddLabel.textContent = placeholderText;
      if (els.ddTrigger) els.ddTrigger.classList.remove("is-selected");
      if (els.ddBadge) els.ddBadge.hidden = true;
    }

    if (els.captureGenPwBtn) {
      els.captureGenPwBtn.textContent = /^(?:chatgpt|openai)$/i.test(platform.service)
        ? "Gen openXX@22222"
        : /^(?:u-?next)$/i.test(platform.service)
          ? "Gen openXXA2"
          : "Gen openXX@2";
    }

    renderCustomDropdownList();
  }

  function wireHudEvents() {
    const STORAGE_HUD_THEME = "e0002-hud-theme-v1";
    let currentHudTheme = "dark";
    const applyHudTheme = (mode) => {
      currentHudTheme = mode === "light" ? "light" : "dark";
      if (mountedHud?.setTheme) mountedHud.setTheme(currentHudTheme);
      else if (root) root.setAttribute("data-hud-theme", currentHudTheme);
      if (els.themeBtn) {
        els.themeBtn.innerHTML = currentHudTheme === "light" ? HUD_ICONS.moon || "☾" : HUD_ICONS.sun || "☀";
        els.themeBtn.title =
          currentHudTheme === "light" ? "Switch HUD to Dark theme" : "Switch HUD to Light theme";
      }
    };
    try {
      chrome.storage?.local?.get?.([STORAGE_HUD_THEME], (bag) => {
        if (bag?.[STORAGE_HUD_THEME] === "light" || bag?.[STORAGE_HUD_THEME] === "dark") {
          applyHudTheme(bag[STORAGE_HUD_THEME]);
        }
      });
      chrome.storage?.onChanged?.addListener?.((changes, area) => {
        if (area === "local" && changes?.[STORAGE_HUD_THEME]) {
          applyHudTheme(changes[STORAGE_HUD_THEME].newValue);
        }
      });
    } catch {
      /* ignore */
    }
    els.themeBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const next = currentHudTheme === "light" ? "dark" : "light";
      applyHudTheme(next);
      try {
        chrome.storage?.local?.set?.({ [STORAGE_HUD_THEME]: next });
      } catch {
        /* ignore */
      }
    });

    els.minBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      setHudCollapsed(!hudCollapsed);
    });

    els.pauseBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      toggleAutoFillPause5m();
    });

    els.reloadTabBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      reloadHostTab();
    });

    els.railVaultBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (authRequiredState) return;
      railTabUserToggled = true;
      setActiveRailTab("vault", { expand: true });
    });

    els.copyEmailBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const idValue = preferredLoginIdentifier(activeAccount);
      if (!idValue) return;
      void navigator.clipboard.writeText(idValue).catch(() => {});
      setStatus(`Copied ${idValue}`, "ok");
    });

    const copyLiveTotpCode = (ev) => {
      ev.stopPropagation();
      if (authRequiredState || !activeAccount?.hasTotp) return;
      const curCode = String(activeAccount.totpCode || "").trim();
      if (/^\d{6,8}$/.test(curCode)) {
        void navigator.clipboard.writeText(curCode).catch(() => {});
        const rem = Number(activeAccount.totpRemainingSec || (30 - (Math.floor(Date.now() / 1000) % 30)));
        setStatus(`Copied 2FA ${curCode} (${rem}s left)`, "ok");
        return;
      }
      chrome.runtime.sendMessage({ type: "E0002_VAULT_GENERATE_TOTP", accountId: activeAccount.id }, (resp) => {
        const codeVal = String(resp?.totpCode || resp?.code || "").trim();
        const remVal = Number(resp?.totpRemainingSec ?? resp?.remainingSec ?? 30);
        if (!resp?.ok || !codeVal || !activeAccount) {
          setStatus(resp?.error || "Could not generate 2FA TOTP code.", "warn");
          return;
        }
        activeAccount.totpCode = codeVal;
        activeAccount.totpRemainingSec = remVal;
        lastTotpFetchedEpoch = Math.floor(Date.now() / 30000);
        renderTotpLiveRow();
        void navigator.clipboard.writeText(codeVal).catch(() => {});
        setStatus(`Copied 2FA ${codeVal} (${remVal}s left)`, "ok");
      });
    };
    els.copyTotpBtn?.addEventListener("click", copyLiveTotpCode);
    els.kvTotp?.addEventListener("click", copyLiveTotpCode);

    els.ddTrigger?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      setCustomDropdownOpen(!ddOpen);
    });

    els.ddSearch?.addEventListener("input", () => {
      ddSearchQuery = String(els.ddSearch.value || "");
      renderCustomDropdownList();
    });

    els.ddSearch?.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        setCustomDropdownOpen(false);
      }
    });

    els.ddClear?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      ddSearchQuery = "";
      if (els.ddSearch) {
        els.ddSearch.value = "";
        els.ddSearch.focus();
      }
      renderCustomDropdownList();
    });

    els.ddList?.addEventListener("click", (ev) => {
      const btn = ev.target instanceof Element ? ev.target.closest(".e0002-dd-opt") : null;
      if (!btn) return;
      ev.stopPropagation();
      const val = String(btn.getAttribute("data-val") || "");
      if (els.select) {
        els.select.value = val;
        els.select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      setCustomDropdownOpen(false);
    });

    if (mountedHud?.bindOutsideClick) {
      mountedHud.bindOutsideClick(els.ddWrap, () => {
        if (ddOpen) setCustomDropdownOpen(false);
      });
    } else {
      document.addEventListener("mousedown", (ev) => {
        if (!ddOpen) return;
        const path = typeof ev.composedPath === "function" ? ev.composedPath() : [];
        if (els.ddWrap && !path.includes(els.ddWrap) && !(ev.target instanceof Node && els.ddWrap.contains(ev.target))) {
          setCustomDropdownOpen(false);
        }
      });
    }

    const submitInlineSignIn = () => {
      const login = String(els.authLogin?.value || "").trim();
      const password = String(els.authPass?.value || "");
      if (!login || !password) {
        if (els.authMsg) {
          els.authMsg.textContent = "Enter both username/email/phone and password.";
          els.authMsg.style.color = "#fbbf24";
        }
        return;
      }
      if (els.authBtn) {
        els.authBtn.disabled = true;
        els.authBtn.textContent = "Signing in...";
      }
      if (els.authMsg) {
        els.authMsg.textContent = "Authenticating with Tool Hub & P0020 Data Box...";
        els.authMsg.style.color = "#8a93b2";
      }
      chrome.runtime.sendMessage(
        { type: "E0002_AUTH_SIGN_IN", login, password, mode: "signin" },
        (resp) => {
          if (els.authBtn) {
            els.authBtn.disabled = false;
            els.authBtn.textContent = "Sign In & Auto-Fill";
          }
          if (!resp?.ok) {
            if (els.authMsg) {
              els.authMsg.textContent = resp?.error || "Sign-in failed.";
              els.authMsg.style.color = "#f87171";
            }
            return;
          }
          if (els.authPass) els.authPass.value = "";
          authRequiredState = false;
          signedInUserLabel = resp.userDisplayLabel || resp.userLoginId || "";
          loadVaultAssistAndAutoFill({ forceProfileDetect: true });
        },
      );
    };

    els.authBtn?.addEventListener("click", submitInlineSignIn);
    els.authP0003Btn?.addEventListener("click", () => {
      if (!els.authP0003Btn) return;
      els.authP0003Btn.disabled = true;
      const prevTxt = els.authP0003Btn.textContent;
      els.authP0003Btn.textContent = "Signing in from P0003...";
      chrome.runtime.sendMessage({ type: "E0002_AUTH_SIGN_IN_WITH_P0003" }, (resp) => {
        if (els.authP0003Btn) {
          els.authP0003Btn.disabled = false;
          els.authP0003Btn.textContent = prevTxt;
        }
        if (!resp?.ok) {
          if (els.authMsg) {
            els.authMsg.textContent = resp?.error || "Could not sign in with P0003 account.";
            els.authMsg.style.color = "#f87171";
          }
          return;
        }
        authRequiredState = false;
        signedInUserLabel = resp.userDisplayLabel || resp.userLoginId || "";
        loadVaultAssistAndAutoFill({ forceProfileDetect: true });
      });
    });
    els.authPass?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        submitInlineSignIn();
      }
    });

    els.refreshBtn?.addEventListener("click", () => {
      loadVaultAssistAndAutoFill({ forceProfileDetect: true });
    });

    els.select?.addEventListener("change", () => {
      const val = String(els.select.value || "").trim();
      activeAccount =
        accounts.find((a) => a.id === val || String(a.account || "").toLowerCase() === val.toLowerCase()) || null;
      autoMatchedFlag = Boolean(activeAccount && detectedProfileCode && activeAccount.browser === detectedProfileCode);
      if (activeAccount) {
        chrome.runtime.sendMessage({
          type: "E0002_VAULT_SET_ACTIVE",
          service: activeAccount.service || platform.service,
          accountId: activeAccount.id,
          email: activeAccount.account,
          browser: activeAccount.browser,
        });
      }
      populateSelectOptions();
      renderActiveMeta();
      autoAssistCurrentScreen();
    });

    els.fillEmailBtn?.addEventListener("click", () => applyFillIdentifier(true));
    els.fillPwBtn?.addEventListener("click", () => applyFillPassword(false));
    els.backupPwBtn?.addEventListener("click", () => applyFillPassword(true));
    els.totpBtn?.addEventListener("click", () => applyFillTotp(false));
    els.otpBtn?.addEventListener("click", () => applyFetchAndFillEmailOtp(false, { preferMagicLink: false }));
    els.magicBtn?.addEventListener("click", () => {
      if (lastExtractedMagicLink) {
        void navigator.clipboard.writeText(lastExtractedMagicLink).catch(() => {});
        setStatus(`Opening ${platform.service} Magic Link...`, "ok");
        window.location.href = lastExtractedMagicLink;
        return;
      }
      applyFetchAndFillEmailOtp(false, { preferMagicLink: true });
    });
    els.openMailBtn?.addEventListener("click", () => {
      void handleOpenMailRecoverTab();
    });
    els.googleOAuthBtn?.addEventListener("click", () => {
      void handleOneClickGoogleOAuth();
    });
    els.reloginBtn?.addEventListener("click", () => {
      window.location.href = platform.loginUrl || window.location.href;
    });
    els.captureOpenBtn?.addEventListener("click", () => {
      if (authRequiredState) return;
      railTabUserToggled = true;
      if (!hudCollapsed && activeRailTab === "capture") {
        hideCaptureBar(false);
        return;
      }
      captureManualOpen = true;
      const liveCand = scanPageCredentialCandidate();
      openCaptureBar({
        account: liveCand.account || activeAccount?.account || "",
        password: liveCand.password || "",
        secret: liveCand.secret || "",
        reason: activeAccount ? "update" : "new",
        manual: true,
      });
    });
    els.captureGenPwBtn?.addEventListener("click", () => {
      void handleGenerateStandardPassword();
    });
    els.captureScanQrBtn?.addEventListener("click", () => {
      void scanPageQrCodeForTotp({ openBar: true });
    });
    els.captureSaveBtn?.addEventListener("click", () => {
      void submitVaultCaptureToP0020();
    });
    els.captureDismissBtn?.addEventListener("click", () => {
      hideCaptureBar(true);
    });
    els.actionTabBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (authRequiredState) return;
      railTabUserToggled = true;
      const wantAction = hudCollapsed || activeRailTab !== "action";
      setActiveRailTab(wantAction ? "action" : "vault", { expand: true });
    });
    els.actDdTrigger?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      setP0020ActionDdOpen(!actDdOpen);
    });
    els.actDdSearch?.addEventListener("input", () => {
      actDdQuery = String(els.actDdSearch.value || "");
      renderP0020ActionList();
    });
    els.actDdSearch?.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        setP0020ActionDdOpen(false);
      }
    });
    els.actDdClear?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      actDdQuery = "";
      if (els.actDdSearch) {
        els.actDdSearch.value = "";
        els.actDdSearch.focus();
      }
      renderP0020ActionList();
    });
    els.actRunBtn?.addEventListener("click", () => {
      void runSelectedP0020Action();
    });
    els.actCopyBtn?.addEventListener("click", () => {
      if (!lastActResultCopyText) return;
      void (async () => {
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(lastActResultCopyText);
          } else {
            throw new Error("no clipboard");
          }
        } catch {
          const ta = document.createElement("textarea");
          ta.value = lastActResultCopyText;
          ta.style.cssText = "position:fixed;opacity:0;";
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand("copy");
          } catch {}
          ta.remove();
        }
        if (els.actCopyBtn) {
          els.actCopyBtn.textContent = "Copied!";
          setTimeout(() => {
            if (els.actCopyBtn) els.actCopyBtn.textContent = "Copy";
          }, 1400);
        }
      })();
    });
    if (mountedHud?.bindOutsideClick && els.actDdWrap) {
      mountedHud.bindOutsideClick(els.actDdWrap, () => {
        if (actDdOpen) setP0020ActionDdOpen(false);
      });
    }
    els.syncBtn?.addEventListener("click", () => {
      void (async () => {
        const synced = await syncCurrentDashboardSession({ manual: true });
        if (!synced && (activeAccount?.id || activeAccount?.account)) {
          await runHudUnifiedPlanAndHealthCheck({ manual: true });
        } else if (synced && (activeAccount?.id || activeAccount?.account)) {
          // Companion API/Graph/P0020 :5198 cross-verification
          void runHudUnifiedPlanAndHealthCheck({ manual: false });
        }
      })();
    });

    if (mountedHud?.bindOutsideClick) {
      mountedHud.bindOutsideClick(els.chkDdWrap, () => {
        if (chkDdOpen) setUnifiedCheckoutDdOpen(false);
      });
    } else {
      document.addEventListener("mousedown", (ev) => {
        if (!chkDdOpen) return;
        const path = typeof ev.composedPath === "function" ? ev.composedPath() : [];
        if (els.chkDdWrap && !path.includes(els.chkDdWrap) && !(ev.target instanceof Node && els.chkDdWrap.contains(ev.target))) {
          setUnifiedCheckoutDdOpen(false);
        }
      });
    }

    els.checkoutBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (authRequiredState) return;
      railTabUserToggled = true;
      checkoutDrawerUserToggled = true;
      const wantPay = hudCollapsed || activeRailTab !== "pay";
      setCheckoutDrawerOpen(wantPay, { expandBody: true });
    });

    els.chkRefreshBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      loadUnifiedCheckoutCards({ forceRefresh: true });
    });

    els.chkDdTrigger?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      setUnifiedCheckoutDdOpen(!chkDdOpen);
    });

    els.chkDdSearch?.addEventListener("input", () => {
      chkDdQuery = String(els.chkDdSearch.value || "");
      renderUnifiedCheckoutCardList();
    });

    els.chkDdSearch?.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        setUnifiedCheckoutDdOpen(false);
      }
    });

    els.chkDdClear?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      chkDdQuery = "";
      if (els.chkDdSearch) {
        els.chkDdSearch.value = "";
        els.chkDdSearch.focus();
      }
      renderUnifiedCheckoutCardList();
    });

    els.chkDdList?.addEventListener("click", (ev) => {
      const optBtn = ev.target instanceof Element ? ev.target.closest(".e0002-dd-opt") : null;
      if (!optBtn) return;
      ev.stopPropagation();
      const alias = String(optBtn.getAttribute("data-alias") || "");
      setUnifiedCheckoutDdOpen(false);
      if (!alias) return;
      setStatus(`Selecting ${alias} & autofilling card...`, "muted");
      chrome.runtime.sendMessage(
        { type: "E0002_SELECT_CHECKOUT_CARD", alias, autofill: true, url: window.location.href },
        (res) => {
          void chrome.runtime.lastError;
          if (res?.ok) {
            syncUnifiedCheckoutCardsUi(res);
            const tag = res.alias ? `${res.alias} (*${res.last4 || ""})` : `*${res.last4 || "card"}`;
            setStatus(`Selected ${tag} & autofilled checkout`, "ok");
          } else {
            setStatus(res?.error || "Could not select card", "warn");
          }
        },
      );
    });

    els.checkoutDrawer?.addEventListener("click", (ev) => {
      const btn = ev.target instanceof Element ? ev.target.closest("button[data-e0002-chk-act]") : null;
      if (!btn) return;
      ev.preventDefault();
      ev.stopPropagation();
      const act = btn.getAttribute("data-e0002-chk-act");
      if (window.__E0002CheckoutBridge) {
        window.dispatchEvent(new CustomEvent("e0002:checkout-cmd", { detail: { act } }));
        return;
      }
      if (act === "autofill" || act === "rotate") {
        setStatus(act === "rotate" ? "Rotating to next vault card..." : "Filling vault card...", "muted");
        chrome.runtime.sendMessage(
          { type: act === "rotate" ? "E0002_ROTATE_CHECKOUT_CARD" : "E0002_EXECUTE_CHECKOUT_AUTOFILL", url: window.location.href },
          (res) => {
            void chrome.runtime.lastError;
            if (res?.ok) {
              syncUnifiedCheckoutCardsUi(res);
              const tag = res.alias ? `${res.alias} (*${res.last4 || ""})` : `*${res.last4 || "card"}`;
              setStatus(act === "rotate" ? `Switched → ${tag} & filled` : `Autofilled ${tag}`, "ok");
            } else {
              setStatus(res?.error || "No active cards in P0020 Vault", "warn");
            }
          },
        );
      }
    });

    window.addEventListener("e0002:checkout-state", (ev) => {
      const detail = ev?.detail && typeof ev.detail === "object" ? ev.detail : {};
      if (detail.contextInvalidated) {
        markExtensionContextInvalidated();
        return;
      }
      if (detail.cardResponse) {
        syncUnifiedCheckoutCardsUi(detail.cardResponse);
      }
      if (detail.text && (checkoutDrawerOpen || isCheckoutSurface())) {
        const mappedTone = detail.tone === "ok" ? "ok" : detail.tone === "warn" ? "warn" : detail.tone === "err" ? "err" : "muted";
        setStatus(detail.text, mappedTone);
      }
    });

    els.webBtn?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (authRequiredState) return;
      railTabUserToggled = true;
      const wantWeb = hudCollapsed || activeRailTab !== "web";
      if (!wantWeb) {
        setActiveRailTab("vault", { expand: false });
        return;
      }
      setActiveRailTab("web", { expand: true });
      if (!webSheetLoaded || webSheetRows.length === 0) {
        loadHudWebSheetDirectory(false);
      } else {
        renderHudWebSheetList();
      }
      setTimeout(() => els.webSearch?.focus(), 15);
    });

    els.webPinFilterBtn?.addEventListener("click", () => {
      webSheetFilterMode = webSheetFilterMode === "pinned" ? "all" : "pinned";
      webSheetSelectedIdx = 0;
      renderHudWebSheetList();
    });

    els.webFilterBar?.addEventListener("click", (ev) => {
      const pill = ev.target instanceof Element ? ev.target.closest("button[data-web-filter]") : null;
      if (!pill) return;
      ev.stopPropagation();
      const mode = pill.getAttribute("data-web-filter") || "all";
      webSheetFilterMode = mode !== "all" && webSheetFilterMode === mode ? "all" : mode;
      webSheetSelectedIdx = 0;
      renderHudWebSheetList();
    });

    els.webRefreshBtn?.addEventListener("click", () => {
      loadHudWebSheetDirectory(true);
    });

    els.webSearch?.addEventListener("input", () => {
      webSheetQuery = String(els.webSearch.value || "");
      webSheetSelectedIdx = 0;
      renderHudWebSheetList();
    });

    const syncWebKbdRowHighlight = () => {
      if (!els.webList) return [];
      const rows = Array.from(els.webList.querySelectorAll(".e0002-dd-opt"));
      rows.forEach((rowEl, idx) => {
        const active = idx === webSheetSelectedIdx;
        rowEl.classList.toggle("is-kbd-selected", active);
        if (active) {
          try {
            rowEl.scrollIntoView({ block: "nearest" });
          } catch {
            /* ignore */
          }
        }
      });
      return rows;
    };

    els.webDrawer?.addEventListener("keydown", (ev) => {
      if (!els.webList) return;
      const rows = Array.from(els.webList.querySelectorAll(".e0002-dd-opt"));
      if (rows.length === 0) return;
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        ev.stopPropagation();
        webSheetSelectedIdx = (webSheetSelectedIdx + 1) % rows.length;
        syncWebKbdRowHighlight();
        return;
      }
      if (ev.key === "ArrowUp") {
        ev.preventDefault();
        ev.stopPropagation();
        webSheetSelectedIdx = (webSheetSelectedIdx - 1 + rows.length) % rows.length;
        syncWebKbdRowHighlight();
        return;
      }
      if (ev.key === "Enter") {
        const selectedRow = rows[webSheetSelectedIdx] || rows[0];
        const goBtn = selectedRow?.querySelector(".e0002-web-go");
        const targetUrl = goBtn?.getAttribute("data-url") || "";
        if (!targetUrl) return;
        ev.preventDefault();
        ev.stopPropagation();
        recordHudWebOpen(targetUrl);
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) {
          window.open(targetUrl, "_blank", "noopener");
        } else {
          window.location.href = targetUrl;
        }
      }
    });

    const recordHudWebOpen = (url) => {
      const k = normalizeHudWebPinKey(url);
      if (!k) return;
      const prev = webSheetRecentMap[k] || { count: 0, lastUsedAt: 0 };
      webSheetRecentMap = {
        ...webSheetRecentMap,
        [k]: { count: Number(prev.count || 0) + 1, lastUsedAt: Date.now() },
      };
      try {
        chrome.runtime.sendMessage({ type: "E0002_WEB_SHEET_RECORD_OPEN", urls: [url] }, () => {
          void chrome.runtime.lastError;
        });
      } catch {
        /* ignore */
      }
      renderHudWebSheetList();
    };

    els.webList?.addEventListener("click", (ev) => {
      const target = ev.target instanceof Element ? ev.target : null;
      if (!target) return;
      if (target.closest(".e0002-web-reload-btn")) {
        ev.preventDefault();
        ev.stopPropagation();
        reloadHostTab();
        return;
      }
      const pinBtn = target.closest(".hub-directory-row__pin");
      if (pinBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        const u = pinBtn.getAttribute("data-url");
        const pinKey = normalizeHudWebPinKey(u);
        if (!pinKey) return;
        if (webSheetPinnedSet.has(pinKey)) {
          webSheetPinnedUrls = webSheetPinnedUrls.filter((k) => k !== pinKey);
        } else {
          webSheetPinnedUrls = [pinKey, ...webSheetPinnedUrls];
        }
        webSheetPinnedSet = new Set(webSheetPinnedUrls);
        renderHudWebSheetList();
        try {
          chrome.runtime.sendMessage({ type: "E0002_WEB_SHEET_TOGGLE_PIN", url: u }, (resp) => {
            void chrome.runtime.lastError;
            if (resp?.ok && resp.prefs) {
              applyHudWebPrefs(resp.prefs);
              renderHudWebSheetList();
            }
          });
        } catch {
          /* ignore */
        }
        return;
      }
      const newTabBtn = target.closest(".e0002-web-newtab");
      if (newTabBtn) {
        const u = newTabBtn.getAttribute("data-url");
        if (u) {
          recordHudWebOpen(u);
          window.open(u, "_blank", "noopener");
        }
        return;
      }
      const goBtn = target.closest(".e0002-web-go");
      if (goBtn) {
        const u = goBtn.getAttribute("data-url");
        if (u) {
          recordHudWebOpen(u);
          window.location.href = u;
        }
      }
    });
  }

  async function requestAssistWithOptionalNonce(probeNonce = "", { forceRefresh = false } = {}) {
    const attemptOnce = () =>
      new Promise((resolve) => {
        try {
          chrome.runtime.sendMessage(
            {
              type: "E0002_VAULT_GET_ASSIST",
              url: window.location.href,
              service: platform.isDynamic ? "" : platform.service,
              email: hintEmail,
              browserHint: hintBrowser,
              probeNonce,
              forceRefresh: Boolean(forceRefresh),
            },
            (resp) => {
              const errMsg = chrome.runtime?.lastError?.message || "";
              if (errMsg && isContextInvalidatedError(errMsg)) {
                resolve({ __contextInvalidated: true });
                return;
              }
              resolve(errMsg ? null : resp || null);
            },
          );
        } catch (err) {
          if (isContextInvalidatedError(err?.message || err)) {
            resolve({ __contextInvalidated: true });
            return;
          }
          resolve(null);
        }
      });

    for (const delayMs of [0, 250, 750]) {
      if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      const res = await attemptOnce();
      if (res) return res;
    }
    return null;
  }

  async function loadVaultAssistAndAutoFill({ forceProfileDetect = false } = {}) {
    if (refreshInFlight) return;
    const wantMountNow = shouldMountNow();
    const curHref = window.location.href;
    if (!wantMountNow && lastDynamicProbeHref === curHref && detectedProfileCode && !authRequiredState) {
      return;
    }
    refreshInFlight = true;
    if (assistRetryTimer) {
      clearTimeout(assistRetryTimer);
      assistRetryTimer = null;
    }
    if (wantMountNow && !hudMounted) {
      ensureHudDom();
    }
    const eagerCollapsedTimer =
      !wantMountNow && !hudMounted
        ? setTimeout(() => {
            if (!hudMounted) {
              ensureHudDom();
              applyFlexibleRailTabForEnvironment({ onCheckout: isCheckoutSurface(), isIdleSurface: true, keepCollapsed: true });
              setHudCollapsed(true);
            }
          }, 900)
        : null;

    try {
      let probeNonce = "";
      let origTitle = "";
      if (forceProfileDetect) {
        probeNonce = buildZeroWidthNonce();
        origTitle = document.title;
        document.title = `${origTitle}${probeNonce}`;
        await new Promise((r) => setTimeout(r, 90));
      }

      let resp = await requestAssistWithOptionalNonce(probeNonce, { forceRefresh: forceProfileDetect });
      if (probeNonce) {
        document.title = origTitle;
      }

      // Automatic zero-width title nonce tie-breaker when profile detection is empty, ambiguous, or stale
      const needsTieBreak =
        resp &&
        !resp.__contextInvalidated &&
        (!resp.profileCode || resp.detectedProfile?.ambiguous || resp.detectedProfile?.stale);
      if (needsTieBreak && !forceProfileDetect) {
        const tieNonce = buildZeroWidthNonce();
        const prevT = document.title;
        document.title = `${prevT}${tieNonce}`;
        await new Promise((r) => setTimeout(r, 90));
        const tiedResp = await requestAssistWithOptionalNonce(tieNonce, { forceRefresh: true });
        document.title = prevT;
        if (tiedResp && !tiedResp.__contextInvalidated) {
          resp = tiedResp;
        }
      }

      if (resp?.__contextInvalidated || extensionContextInvalidated) {
        markExtensionContextInvalidated();
        return;
      }

      if (!resp) {
        // Always ensure HUD mounts across P0003 profiles (collapsed pill on non-auth/idle pages so it never blocks)
        ensureHudDom();
        if (!wantMountNow && !forceMountedByTrigger) {
          applyFlexibleRailTabForEnvironment({ onCheckout: isCheckoutSurface(), isIdleSurface: true, keepCollapsed: true });
          setHudCollapsed(true);
        }
        setStatus("Connecting to E0002 service worker...", "warn");
        const delays = [900, 2200, 4500, 8000];
        if (assistRetryCount < delays.length) {
          const waitMs = delays[assistRetryCount++];
          assistRetryTimer = setTimeout(() => {
            assistRetryTimer = null;
            void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
          }, waitMs);
        }
        return;
      }
      assistRetryCount = 0;
      lastDynamicProbeHref = curHref;

      const onCheckout = isCheckoutSurface();
      const isIdleProfileSurface = Boolean(
        platform.isDynamic &&
        !forceMountedByTrigger &&
        !onCheckout &&
        !hasAuthDomForm() &&
        !resp.hasProfileBoundService &&
        (!Array.isArray(resp.accounts) || resp.accounts.length === 0),
      );

      ensureHudDom();

      detectedProfileCode = String(resp.profileCode || resp.detectedProfile?.code || "").trim();
      if (resp.service && (!platform.isDynamic || resp.hasProfileBoundService)) {
        platform = { ...platform, service: resp.service };
      }

      if (resp.authRequired) {
        authRequiredState = true;
        accounts = [];
        activeAccount = null;
        chkCardsLoaded = false;
        syncUnifiedCheckoutCardsUi({ authRequired: true, cards: [] });
        renderHeaderAndGate();
        if (isIdleProfileSurface && !forceMountedByTrigger) {
          setHudCollapsed(true);
        }
        const probeSeq = ++p0003AutoLoginProbeSeq;
        chrome.runtime.sendMessage({ type: "E0002_AUTH_P0003_STATUS" }, (p0003) => {
          void chrome.runtime?.lastError;
          if (probeSeq !== p0003AutoLoginProbeSeq || !els.authP0003Btn) return;
          if (p0003?.hasP0003Account && !p0003.blocked8xxx) {
            const label = p0003.displayLabel || p0003.accountEmail || "P0003";
            els.authP0003Btn.textContent = `Continue with P0003 (${label})`;
            els.authP0003Btn.style.display = "inline-flex";
          } else {
            els.authP0003Btn.style.display = "none";
          }
        });
        return;
      }
      if (els.authP0003Btn) els.authP0003Btn.style.display = "none";

      authRequiredState = false;
      signedInUserLabel = String(resp.userDisplayLabel || resp.userLoginId || "").trim();
      accounts = Array.isArray(resp.accounts) ? resp.accounts.map(mergeOptimisticActionLastRuns) : [];
      activeAccount = resp.activeAccount ? mergeOptimisticActionLastRuns(resp.activeAccount) : null;
      autoMatchedFlag = Boolean(resp.autoMatched && activeAccount);
      lastTotpFetchedEpoch = activeAccount?.totpCode ? Math.floor(Date.now() / 30000) : -1;

      if (isIdleProfileSurface && !checkoutDrawerOpen && !webDrawerOpen && !actionDrawerOpen) {
        setHudCollapsed(true);
      }

      populateSelectOptions();
      renderActiveMeta();
      if (resp.ok === false && resp.error) {
        setStatus(resp.error, "warn");
      }
      if (onCheckout && !checkoutDrawerUserToggled) {
        setCheckoutDrawerOpen(true, { expandBody: true, autoTriggered: true });
      }
      await checkPendingVaultCaptureOnLoad();
      inspectPageForUnsavedCredentials();
      autoAssistCurrentScreen();
      setTimeout(autoAssistCurrentScreen, 900);

      // Flexibly route active rail tab to Web Quick Navigator on low-data / idle / authenticated browsing surfaces
      applyFlexibleRailTabForEnvironment({
        onCheckout,
        isIdleSurface: isIdleProfileSurface,
        respData: resp,
        keepCollapsed: Boolean(isIdleProfileSurface || (!wantMountNow && !forceMountedByTrigger)),
      });
      if (isIdleProfileSurface && !checkoutDrawerOpen && !forceMountedByTrigger) {
        setHudCollapsed(true);
      }

      if (!webSheetLoaded && !hudCollapsed && !document.hidden) {
        const scheduleWebPreload = () => {
          if (hudMounted && !hudCollapsed && !document.hidden && !authRequiredState && !webSheetLoaded) {
            loadHudWebSheetDirectory(false);
          }
        };
        if (typeof window.requestIdleCallback === "function") {
          window.requestIdleCallback(scheduleWebPreload, { timeout: 1200 });
        } else {
          setTimeout(scheduleWebPreload, 700);
        }
      }
    } finally {
      if (eagerCollapsedTimer) clearTimeout(eagerCollapsedTimer);
      refreshInFlight = false;
    }
  }

  // Keep TOTP countdown + tab Pause 5m timer fresh (pause DOM work while tab is hidden)
  totpTickerId = setInterval(() => {
    if (!hudMounted || document.hidden) return;
    if (isAutoFillPausedForTab()) renderAutoFillPauseControl();
    if (authRequiredState || !activeAccount?.hasTotp) return;
    const nowSec = Math.floor(Date.now() / 1000);
    const curEpoch = Math.floor(nowSec / 30);
    const rem = 30 - (nowSec % 30);
    if ((curEpoch !== lastTotpFetchedEpoch || !activeAccount.totpCode) && !totpFetchInFlight) {
      totpFetchInFlight = true;
      const targetId = activeAccount.id;
      chrome.runtime.sendMessage(
        { type: "E0002_VAULT_GENERATE_TOTP", accountId: targetId },
        (resp) => {
          totpFetchInFlight = false;
          void chrome.runtime.lastError;
          if (resp?.ok && resp.totpCode && activeAccount && activeAccount.id === targetId) {
            activeAccount.totpCode = resp.totpCode;
            activeAccount.totpRemainingSec = Number(resp.totpRemainingSec ?? rem);
            lastTotpFetchedEpoch = Math.floor(Date.now() / 30000);
            renderTotpLiveRow();
          }
        },
      );
    } else {
      activeAccount.totpRemainingSec = rem;
      renderTotpLiveRow();
    }
  }, 1000);

  // React immediately when user signs in or signs out from E0002 Popup or another tab
  chrome.storage?.onChanged?.addListener?.((changes, area) => {
    if (area === "local" && changes[STORAGE_DATA_AUTH]) {
      void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
    }
  });

  function toggleHudByShortcut() {
    const now = Date.now();
    if (now - lastHudShortcutAt < 180) return;
    lastHudShortcutAt = now;
    if (!hudMounted || !root || !document.getElementById(HUD_ID)) {
      forceMountedByTrigger = true;
      ensureHudDom();
      setHudCollapsed(false);
      void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
      return;
    }
    setHudCollapsed(!hudCollapsed);
  }

  function switchHudRailTabByShortcut(tab) {
    const now = Date.now();
    if (now - lastHudShortcutAt < 120) return;
    lastHudShortcutAt = now;
    railTabUserToggled = true;
    if (!hudMounted || !root || !document.getElementById(HUD_ID)) {
      forceMountedByTrigger = true;
      ensureHudDom();
      void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
    }
    setActiveRailTab(tab, { expand: true });
    if (authRequiredState) return;
    if (tab === "pay") {
      setCheckoutDrawerOpen(true, { expandBody: true, autoTriggered: false });
    } else if (tab === "web") {
      if (!webSheetLoaded || webSheetRows.length === 0) {
        loadHudWebSheetDirectory(false);
      } else {
        renderHudWebSheetList();
      }
      setTimeout(() => els.webSearch?.focus(), 15);
    } else if (tab === "capture") {
      openCaptureBar({ ...scanPageCredentialCandidate(), manual: true });
    }
  }

  document.addEventListener(
    "keydown",
    (ev) => {
      if (ev.repeat || ev.isComposing) return;
      const isCtrlShift = !ev.altKey && (ev.ctrlKey || ev.metaKey) && ev.shiftKey;
      const isAltOnly = ev.altKey && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey;
      if (isCtrlShift) {
        const isX = ev.code === "KeyX" || String(ev.key || "").toLowerCase() === "x";
        if (isX) {
          ev.preventDefault();
          ev.stopPropagation();
          toggleHudByShortcut();
          return;
        }
      }
      if (isAltOnly || isCtrlShift) {
        const digitMap = {
          Digit1: "vault",
          Digit2: "pay",
          Digit3: "web",
          Digit4: "action",
          Digit5: "capture",
          Numpad1: "vault",
          Numpad2: "pay",
          Numpad3: "web",
          Numpad4: "action",
          Numpad5: "capture",
        };
        const targetTab = digitMap[ev.code] || null;
        if (targetTab) {
          ev.preventDefault();
          ev.stopPropagation();
          switchHudRailTabByShortcut(targetTab);
        }
      }
    },
    true,
  );

  chrome.runtime?.onMessage?.addListener?.((msg, _sender, sendResponse) => {
    if (msg?.type === "E0002_TOGGLE_HUD_SHORTCUT") {
      toggleHudByShortcut();
      sendResponse?.({ ok: true, hudMounted, hudCollapsed });
      return false;
    }
    if (msg?.type === "E0002_AUTH_STATE_CHANGED") {
      void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
      return false;
    }
    if (msg?.type === "E0002_FILL_GENERATED_PASSWORD" && msg.password) {
      const res = fillGeneratedPasswordIntoPage(msg.password);
      setStatus(
        res.filledCount > 0
          ? `Filled generated password ${msg.password} into ${res.filledCount} field(s)!`
          : `Prepared ${msg.password} in Vault Capture Bar.`,
        "ok",
      );
      sendResponse({ ok: true, ...res });
      return false;
    }
    if (msg?.type === "E0002_SCAN_PAGE_QR") {
      void scanPageQrCodeForTotp({ openBar: true }).then((res) => sendResponse(res));
      return true;
    }
    if (msg?.type === "E0002_OPEN_MAGIC_LINK" && msg.magicLink) {
      lastExtractedMagicLink = String(msg.magicLink);
      window.location.href = lastExtractedMagicLink;
      sendResponse({ ok: true });
      return false;
    }
    if (msg?.type === "E0002_SCAN_PAGE_CONTROLS") {
      const snapshot = HUD_SSOT?.buildPageActionSnapshotSsot
        ? HUD_SSOT.buildPageActionSnapshotSsot({ maxNodes: msg.maxNodes })
        : { url: window.location.href, title: document.title || "", count: 0, truncated: false, controls: [] };
      sendResponse({ ok: true, ...snapshot });
      return false;
    }
    if (msg?.type === "E0002_RUN_SAFE_BATCH") {
      if (!HUD_SSOT?.executeSafeActionBatchSsot) {
        sendResponse({ ok: false, error: "DOM dispatcher unavailable." });
        return false;
      }
      void HUD_SSOT.executeSafeActionBatchSsot(msg.steps || []).then((res) => {
        sendResponse(res);
      });
      return true;
    }
    if (
      msg?.type === "E0002_TRIGGER_OPERATOR" &&
      (!msg.operatorId || msg.operatorId === "vault-auth-autofill")
    ) {
      forceMountedByTrigger = true;
      ensureHudDom();
      void loadVaultAssistAndAutoFill({ forceProfileDetect: true }).then(() => {
        sendResponse({
          ok: true,
          triggered: true,
          operatorId: "vault-auth-autofill",
          profileCode: detectedProfileCode,
          service: platform.service,
          matchedAccount: activeAccount?.account || null,
          authRequired: authRequiredState,
        });
      });
      return true;
    }
    return false;
  });

  // Observe SPA route / modal transitions (e.g. clicking Sign In modal or advancing Email -> Password -> OTP)
  let lastDomCheckAt = 0;
  let trailingDomCheckTimer = null;
  let lastObservedHref = window.location.href;
  const runDomTransitionEvaluation = () => {
    lastDomCheckAt = Date.now();
    if (window.location.href !== lastObservedHref) {
      lastObservedHref = window.location.href;
      checkoutDrawerUserToggled = false;
      railTabUserToggled = false;
      void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
      return;
    }
    if (!hudMounted) {
      void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
    } else if (!authRequiredState) {
      if (isCheckoutSurface() && !checkoutDrawerUserToggled && !checkoutDrawerOpen) {
        setCheckoutDrawerOpen(true, { expandBody: true, autoTriggered: true });
      } else {
        applyFlexibleRailTabForEnvironment({
          onCheckout: isCheckoutSurface(),
          isIdleSurface: Boolean(
            platform.isDynamic &&
              !forceMountedByTrigger &&
              !isCheckoutSurface() &&
              !hasAuthDomForm() &&
              (!Array.isArray(accounts) || accounts.length === 0),
          ),
          keepCollapsed: hudCollapsed,
        });
      }
      if (activeAccount) {
        autoAssistCurrentScreen();
      }
    }
  };
  let pendingHiddenDomCheck = false;
  const isHudOwnedMutationNode = (node) => {
    if (!node) return false;
    if (root && (node === root || root.contains?.(node))) return true;
    if (node instanceof Element) return Boolean(node.closest?.("[data-hub-hud]"));
    if (node.parentElement) return Boolean(node.parentElement.closest?.("[data-hub-hud]"));
    return false;
  };
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && pendingHiddenDomCheck) {
      pendingHiddenDomCheck = false;
      runDomTransitionEvaluation();
    }
  });
  const observer = new MutationObserver((records) => {
    if (document.hidden) {
      pendingHiddenDomCheck = true;
      return;
    }
    if (Array.isArray(records) && records.length > 0 && records.every((rec) => isHudOwnedMutationNode(rec.target))) {
      return;
    }
    const elapsed = Date.now() - lastDomCheckAt;
    if (elapsed < 450) {
      if (!trailingDomCheckTimer) {
        trailingDomCheckTimer = setTimeout(() => {
          trailingDomCheckTimer = null;
          runDomTransitionEvaluation();
        }, 460 - elapsed);
      }
      return;
    }
    if (trailingDomCheckTimer) {
      clearTimeout(trailingDomCheckTimer);
      trailingDomCheckTimer = null;
    }
    runDomTransitionEvaluation();
  });

  if (document.documentElement) {
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  let captureTypingTimer = null;
  const onCredentialFieldActivity = (ev) => {
    const t = ev.target;
    if (!(t instanceof HTMLInputElement) || root?.contains(t)) return;
    if (t.type === "password" || t.type === "email" || t.type === "text") {
      clearTimeout(captureTypingTimer);
      captureTypingTimer = setTimeout(() => {
        if (!hudMounted && shouldMountNow()) {
          void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
        } else {
          inspectPageForUnsavedCredentials();
        }
      }, 220);
    }
  };
  document.addEventListener("input", onCredentialFieldActivity, true);
  document.addEventListener("change", onCredentialFieldActivity, true);
  document.addEventListener(
    "submit",
    (ev) => {
      if (root?.contains(ev.target)) return;
      void persistPendingCaptureBeforeNavigation();
      inspectPageForUnsavedCredentials();
    },
    true,
  );

  const retryMountIfMissing = () => {
    if ((!hudMounted || !detectedProfileCode || authRequiredState) && !refreshInFlight) {
      assistRetryCount = Math.min(assistRetryCount, 1);
      void loadVaultAssistAndAutoFill({ forceProfileDetect: !detectedProfileCode });
    }
  };
  window.addEventListener("focus", retryMountIfMissing);
  window.addEventListener("pageshow", retryMountIfMissing);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") retryMountIfMissing();
  });

  const reportedExtendedGaps = new Set();
  const scanExtendedCaptchaSignaturesAllUrls = () => {
    try {
      if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) return;
      const bodySample = String(document.body?.innerText || "").slice(0, 700);
      const detectors = [
        {
          vendorId: "datadome",
          label: "DataDome Slider / DeviceCheck",
          canVisionFallback: true,
          recommendedProvider: "2captcha",
          match: () =>
            Boolean(
              document.querySelector('iframe[src*="captcha-delivery.com"], script[src*="datadome"], #datadome') ||
                /(?:^|;\s*)datadome=[^;]{16,}/i.test(String(document.cookie || "")),
            ),
        },
        {
          vendorId: "perimeterx",
          label: "PerimeterX / HUMAN Press & Hold",
          canVisionFallback: true,
          recommendedProvider: "capsolver",
          match: () =>
            Boolean(
              document.querySelector('#px-captcha, [id*="px-captcha" i], [class*="px-captcha" i], script[src*="px-cdn.net"]') ||
                /press\s*&\s*hold/i.test(bodySample),
            ),
        },
        {
          vendorId: "friendly_captcha",
          label: "Friendly Captcha (PoW)",
          canVisionFallback: false,
          recommendedProvider: "2captcha",
          match: () => Boolean(document.querySelector('.frc-captcha, script[src*="friendlycaptcha"], input[name="frc-captcha-solution"]')),
        },
        {
          vendorId: "mtcaptcha",
          label: "MTCaptcha Token Widget",
          canVisionFallback: true,
          recommendedProvider: "2captcha",
          match: () => Boolean(document.querySelector('#mtcaptcha, .mtcaptcha, script[src*="mtcaptcha"], input[name="mtcaptcha-verifiedtoken"]')),
        },
        {
          vendorId: "yandex_smartcaptcha",
          label: "Yandex SmartCaptcha",
          canVisionFallback: true,
          recommendedProvider: "2captcha",
          match: () => Boolean(document.querySelector('.smart-captcha, script[src*="smartcaptcha.yandexcloud.net"]')),
        },
        {
          vendorId: "tencent_captcha",
          label: "Tencent TCaptcha Slider",
          canVisionFallback: true,
          recommendedProvider: "2captcha",
          match: () => Boolean(document.querySelector('#tcaptcha_transform, script[src*="ssl.captcha.qq.com"]')),
        },
        {
          vendorId: "keycaptcha",
          label: "KeyCAPTCHA Jigsaw",
          canVisionFallback: false,
          recommendedProvider: "2captcha",
          match: () => Boolean(document.querySelector('#KeyCAPTCHA, script[src*="keycaptcha.com"]')),
        },
        {
          vendorId: "vercel_bot",
          label: "Vercel Security Checkpoint",
          canVisionFallback: false,
          recommendedProvider: "stealth_warmup",
          match: () => Boolean(document.querySelector("#vercel-challenge") || /Vercel Security Checkpoint/i.test(String(document.title || ""))),
        },
      ];
      for (const d of detectors) {
        if (!d.match()) continue;
        document.documentElement.dataset.e0002DetectedGapVendor = d.vendorId;
        const cleanHost = host.replace(/^www\./i, "").toLowerCase();
        const sigKey = `${d.vendorId}:${cleanHost}`;
        if (reportedExtendedGaps.has(sigKey)) continue;
        reportedExtendedGaps.add(sigKey);
        chrome.runtime.sendMessage({
          type: "E0002_REPORT_CAPTCHA_DISCOVERY",
          discoveries: [
            {
              vendorId: d.vendorId,
              label: d.label,
              url: String(location.href || ""),
              host: cleanHost,
              kind: d.vendorId,
              canVisionFallback: d.canVisionFallback,
              recommendedProvider: d.recommendedProvider,
              at: new Date().toISOString(),
            },
          ],
        });
      }
    } catch {
      /* ignore */
    }
  };

  void loadVaultAssistAndAutoFill({ forceProfileDetect: false });
  scanExtendedCaptchaSignaturesAllUrls();
})();
