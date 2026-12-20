document.documentElement.dataset.e0002 = "1";
document.documentElement.dataset.e0002FbAuth = "1";

const CLICK_MARK = "data-e0002-auth-clicked";

function cleanLabel(el) {
  if (!el) return "";
  return String(el.innerText || el.value || el.getAttribute("aria-label") || el.getAttribute("title") || "")
    .replace(/\s+/g, " ")
    .trim();
}

function isVisible(el) {
  if (!el || typeof el.getBoundingClientRect !== "function") return false;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 2 || rect.height <= 2) return false;
  const style = window.getComputedStyle(el);
  return style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity || "1") > 0.05;
}

function clickOnce(el, delayMs = 0) {
  if (!el || el.getAttribute(CLICK_MARK) === "1" || !isVisible(el)) return false;
  el.setAttribute(CLICK_MARK, "1");
  if (delayMs > 0) {
    setTimeout(() => {
      try {
        el.click();
      } catch {
        /* ignore */
      }
    }, delayMs);
  } else {
    try {
      el.click();
    } catch {
      /* ignore */
    }
  }
  return true;
}

function tickCaptchaSubframe() {
  const host = String(location.hostname || "").toLowerCase();
  const isCaptchaHost =
    host.includes("arkoselabs") ||
    host.includes("funcaptcha") ||
    host.includes("recaptcha") ||
    host.includes("hcaptcha");
  if (!isCaptchaHost) return false;

  // 1. Detect active visual puzzle grid/canvas FIRST (so we never click Verify before selecting tiles)
  const puzzleEl = document.querySelector(
    '#rc-imageselect, .rc-imageselect-tile, canvas, #game-core-frame, .challenge-container, button[aria-label*="image" i], div[class*="tile" i]',
  );
  if (puzzleEl && isVisible(puzzleEl)) {
    document.documentElement.dataset.e0002PuzzleReady = "1";
    document.documentElement.dataset.e0002AuthState = "captcha_puzzle_ready";
    requestBackgroundPuzzleSolve(host);
    return true;
  }

  // 2. Click Arkose / FunCaptcha / reCAPTCHA initial checkbox / Start button
  const verifySelectors = [
    'button[data-theme="home.verifyButton"]',
    "#home_children_button",
    '#recaptcha-anchor:not([aria-checked="true"])',
  ];
  for (const sel of verifySelectors) {
    const btn = document.querySelector(sel);
    if (btn && isVisible(btn)) {
      clickOnce(btn, 380);
      document.documentElement.dataset.e0002AuthState = "captcha_verify_clicked";
      return true;
    }
  }

  const allBtns = Array.from(document.querySelectorAll('button, [role="button"], input[type="button"], a[role="button"]'));
  const startBtn = allBtns.find(
    (el) =>
      el.id !== "recaptcha-verify-button" &&
      /^(start puzzle|start|bắt đầu|i'm not a robot|tôi không phải là người máy)$/i.test(cleanLabel(el)),
  );
  if (startBtn && clickOnce(startBtn, 380)) {
    document.documentElement.dataset.e0002AuthState = "captcha_verify_clicked";
    return true;
  }
  return true;
}

let lastSolveAt = 0;
let solveAttempts = 0;
let solveInFlight = false;

function extractPuzzleQuestionText() {
  const selectors = [
    ".match-game-text",
    ".text-instructions",
    "#rc-imageselect-desc-no-canonical",
    "#rc-imageselect-desc",
    '[role="heading"]',
    "h1",
    "h2",
    "h3",
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && isVisible(el)) {
      const txt = cleanLabel(el);
      if (txt.length >= 4) return txt;
    }
  }
  return "Pick the matching puzzle tile or rotate to the correct orientation.";
}

function extractCanvasBase64IfPossible() {
  const canvas = document.querySelector("canvas");
  if (!canvas || !isVisible(canvas)) return "";
  try {
    const dataUrl = canvas.toDataURL("image/png");
    if (typeof dataUrl === "string" && dataUrl.includes("base64,")) {
      return dataUrl.split("base64,")[1];
    }
  } catch {
    /* cross-origin tainted canvas — background.js will captureVisibleTab instead */
  }
  return "";
}

function getCandidatePuzzleTiles() {
  return Array.from(
    document.querySelectorAll(
      'button[aria-label*="image" i], button[aria-label*="tile" i], div[class*="tile" i][role="button"], .rc-imageselect-tile, #game-core-frame button',
    ),
  ).filter((el) => {
    if (!isVisible(el)) return false;
    const r = el.getBoundingClientRect();
    return r.width >= 24 && r.height >= 24;
  });
}

function requestBackgroundPuzzleSolve(host) {
  const now = Date.now();
  if (solveInFlight || solveAttempts >= 4 || now - lastSolveAt < 4500) return;
  if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) return;

  solveInFlight = true;
  lastSolveAt = now;
  solveAttempts += 1;

  const tiles = getCandidatePuzzleTiles();
  const question = extractPuzzleQuestionText();
  const imageBase64 = extractCanvasBase64IfPossible();
  const subType = host.includes("recaptcha") ? "recaptcha" : "funcaptcha";

  try {
    chrome.runtime.sendMessage(
      {
        type: "E0002_SOLVE_CAPTCHA",
        question,
        imageBase64,
        tileCount: tiles.length || 6,
        viewportWidth: window.innerWidth || 1366,
        viewportHeight: window.innerHeight || 768,
        subType,
      },
      (res) => {
        solveInFlight = false;
        if (chrome.runtime.lastError || !res || !res.solved) return;
        document.documentElement.dataset.e0002SolverProvider = String(res.provider || "9router");
        const indices =
          Array.isArray(res.tileIndices) && res.tileIndices.length > 0
            ? res.tileIndices
            : res.tileIndex !== null && res.tileIndex !== undefined
              ? [Number(res.tileIndex)]
              : [];
        if (indices.length > 0) {
          let clickedAny = false;
          for (const idx of indices) {
            const tileEl = tiles[Number(idx)];
            if (
              tileEl &&
              !tileEl.classList.contains("rc-imageselect-tileselected") &&
              tileEl.getAttribute("aria-checked") !== "true"
            ) {
              try {
                tileEl.click();
                clickedAny = true;
              } catch {
                /* ignore */
              }
            }
          }
          if (clickedAny) {
            document.documentElement.dataset.e0002AuthState = "captcha_solved_clicked";
          }
          const submitBtn =
            document.querySelector("#recaptcha-verify-button") ||
            Array.from(document.querySelectorAll('button, [role="button"]')).find((b) =>
              /^(submit|verify|next|done|tiếp|xác minh)$/i.test(cleanLabel(b)),
            );
          if (submitBtn && isVisible(submitBtn)) {
            setTimeout(() => {
              try {
                submitBtn.click();
              } catch {
                /* ignore */
              }
            }, 500);
          }
        } else if (res.action === "click" && res.x > 5 && res.y > 5) {
          const target = document.elementFromPoint(Number(res.x), Number(res.y));
          if (target) {
            try {
              target.click();
              document.documentElement.dataset.e0002AuthState = "captcha_solved_clicked";
            } catch {
              /* ignore */
            }
          }
        }
      },
    );
  } catch {
    solveInFlight = false;
  }
}

function tickFacebookAuthPage() {
  const href = String(location.href || "");

  // Handle Google OAuth Account Chooser & Consent when redirected from Facebook auth_platform
  if (/accounts\.google\.com/i.test(href) && (href.includes("facebook") || document.referrer.includes("facebook"))) {
    const acctRow = document.querySelector(
      '[data-identifier]:not([data-identifier=""]), [data-email]:not([data-email=""])',
    );
    if (acctRow && clickOnce(acctRow, 300)) {
      document.documentElement.dataset.e0002AuthState = "google_account_selected";
      return;
    }
    const btns = Array.from(document.querySelectorAll('button, div[role="button"]')).filter(isVisible);
    const contBtn = btns.find((b) =>
      /^(continue|tiếp tục|allow|cho phép|confirm|xác nhận)$/i.test(cleanLabel(b)),
    );
    if (contBtn && clickOnce(contBtn, 350)) {
      document.documentElement.dataset.e0002AuthState = "google_oauth_continued";
      return;
    }
    return;
  }

  if (!/facebook\.com/i.test(href)) return;

  const isAuthRoute =
    href.includes("two_step_verification") ||
    href.includes("auth_platform") ||
    href.includes("/checkpoint/") ||
    href.includes("/login") ||
    href.includes("security_check");
  if (!isAuthRoute) return;

  if (href.includes("auth_platform/login_with_third_party")) {
    const allBtns = Array.from(
      document.querySelectorAll('div[role="button"], span[role="button"], button, a[role="button"]'),
    ).filter(isVisible);
    const googleVerifyBtn = allBtns.find((el) =>
      /(xác minh bằng google|verify with google|continue with google|tiếp tục với google|đăng nhập bằng google)/i.test(
        cleanLabel(el),
      ),
    );
    if (googleVerifyBtn && clickOnce(googleVerifyBtn, 300)) {
      document.documentElement.dataset.e0002AuthState = "clicked_verify_google";
      return;
    }
  }

  // 1. Check if 6-digit 2FA code input is already visible
  const codeInp = document.querySelector(
    'input[name="approvals_code"], input[type="tel"], input[autocomplete="one-time-code"], input[type="text"]:not([name="email"])',
  );
  if (codeInp && isVisible(codeInp) && !href.includes("/login")) {
    document.documentElement.dataset.e0002AuthState = "code_input_ready";
    return;
  }

  const allInteractive = Array.from(
    document.querySelectorAll('div[role="button"], span[role="button"], button, label, div[role="radio"], input[type="submit"]'),
  ).filter(isVisible);

  // 2. Post-2FA "Trust this device" / "Save browser" prompt
  const trustBtn = allInteractive.find((el) =>
    /^(trust this device|tin cậy thiết bị này|always confirm it's me|luôn xác nhận đó là tôi|save browser|lưu trình duyệt)$/i.test(
      cleanLabel(el),
    ),
  );
  if (trustBtn && clickOnce(trustBtn, 250)) {
    document.documentElement.dataset.e0002AuthState = "trusted_device_clicked";
    return;
  }

  // 3. 2FA Method Selector modal: choose "Authentication app" -> click "Continue"
  if (href.includes("two_step_verification")) {
    const authAppOption = allInteractive.find((el) =>
      /(authentication app|ứng dụng xác thực|google authenticator|duo mobile)/i.test(cleanLabel(el)),
    );
    if (authAppOption) {
      clickOnce(authAppOption, 120);
      const continueBtn = allInteractive.find((el) => /^(continue|tiếp tục)$/i.test(cleanLabel(el)));
      if (continueBtn) {
        clickOnce(continueBtn, 320);
        document.documentElement.dataset.e0002AuthState = "selected_auth_app";
        return;
      }
    }

    const tryAnotherBtn = allInteractive.find((el) =>
      /^(try another way|thử cách khác|choose another way|chọn cách khác|need another way to confirm\??)$/i.test(
        cleanLabel(el),
      ),
    );
    if (tryAnotherBtn && clickOnce(tryAnotherBtn, 250)) {
      document.documentElement.dataset.e0002AuthState = "clicked_try_another";
      return;
    }
  }

  // 4. Detect embedded captcha iframe and expose its bounding box for CDP Vision solver
  const captchaFrame = document.querySelector(
    'iframe[src*="arkose"], iframe[src*="funcaptcha"], iframe[src*="captcha"], iframe[src*="recaptcha"], iframe[title*="captcha" i]',
  );
  if (captchaFrame && isVisible(captchaFrame)) {
    const r = captchaFrame.getBoundingClientRect();
    document.documentElement.dataset.e0002AuthState = "captcha_iframe_active";
    document.documentElement.dataset.e0002CaptchaBox = JSON.stringify({
      x: Math.round(r.x),
      y: Math.round(r.y),
      width: Math.round(r.width),
      height: Math.round(r.height),
    });
  }
}

function isBlockedByHumanOrCheckpointGate() {
  const href = String(location.href || "");
  if (
    /\/checkpoint\/|security_check|two_step_verification|\/login\b|arkoselabs|funcaptcha|recaptcha|hcaptcha/i.test(href)
  ) {
    return true;
  }
  const bodyText = String(document.body?.innerText || "").slice(0, 4000);
  if (/confirm that you're human|xác nhận bạn là người thật|confirm you're human/i.test(bodyText)) {
    return true;
  }
  const captchaFrame = document.querySelector(
    'iframe[src*="arkose"], iframe[src*="funcaptcha"], iframe[src*="captcha"], iframe[src*="recaptcha"]',
  );
  return Boolean(captchaFrame && isVisible(captchaFrame));
}

function setNativeInputValue(el, value) {
  const proto =
    el.tagName === "TEXTAREA"
      ? Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")
      : Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
  proto?.set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
}

function runFacebookProfileWarmup(opts = {}) {
  const href = String(location.href || "");
  if (isBlockedByHumanOrCheckpointGate()) {
    document.documentElement.dataset.e0002WarmupState = "blocked_human_or_checkpoint_gate";
    const blockedRes = {
      ok: false,
      blocked: true,
      reason: "human_or_checkpoint_gate",
      url: href,
    };
    document.documentElement.dataset.e0002LastOperatorResult = JSON.stringify(blockedRes);
    return blockedRes;
  }

  let dismissedNux = false;
  let openedBioEditor = false;
  let filledBio = false;
  let filledCity = false;
  let likesClicked = 0;

  const interactive = Array.from(
    document.querySelectorAll('div[role="button"], span[role="button"], button, a[role="button"]'),
  ).filter(isVisible);

  // 1. Dismiss benign post-signup onboarding prompts without touching any security/checkpoint flows
  const nuxBtn = interactive.find((el) =>
    /^(skip|bỏ qua|not now|lúc khác|save login info|lưu thông tin đăng nhập)$/i.test(cleanLabel(el)),
  );
  if (nuxBtn && clickOnce(nuxBtn, 150)) {
    dismissedNux = true;
  }

  // 2. Complete profile Bio / City if on profile or about route
  if (/\/(me|profile\.php|about)/i.test(href)) {
    const bioTrigger = interactive.find((el) =>
      /^(add bio|thêm tiểu sử|edit bio|chỉnh sửa tiểu sử)$/i.test(cleanLabel(el)),
    );
    if (bioTrigger && clickOnce(bioTrigger, 120)) {
      openedBioEditor = true;
    }

    const bioArea = Array.from(
      document.querySelectorAll(
        'textarea[placeholder*="Describe who you are" i], textarea[placeholder*="Mô tả về bạn" i], textarea[aria-label*="Bio" i], textarea[aria-label*="Tiểu sử" i]',
      ),
    ).find(isVisible);
    if (bioArea && !String(bioArea.value || "").trim()) {
      setNativeInputValue(bioArea, String(opts.bio || "Living and working in Vietnam."));
      filledBio = true;
      const saveBtn = interactive.find((el) => /^(save|lưu)$/i.test(cleanLabel(el)));
      if (saveBtn) clickOnce(saveBtn, 250);
    }

    if (opts.city) {
      const cityInput = Array.from(
        document.querySelectorAll(
          'input[aria-label*="Current city" i], input[aria-label*="Tỉnh/Thành phố hiện tại" i], input[placeholder*="city" i]',
        ),
      ).find(isVisible);
      if (cityInput && !String(cityInput.value || "").trim()) {
        setNativeInputValue(cityInput, String(opts.city));
        filledCity = true;
      }
    }
  }

  // 3. Initial feed scroll + benign Like interactions
  try {
    window.scrollBy({ top: 360, behavior: "smooth" });
  } catch {
    window.scrollBy(0, 360);
  }
  const maxLikes = Math.max(0, Math.min(5, Number(opts.maxLikes ?? 2)));
  if (maxLikes > 0) {
    const likeBtns = Array.from(
      document.querySelectorAll('div[role="button"][aria-label="Like"], div[role="button"][aria-label="Thích"]'),
    ).filter(
      (el) =>
        isVisible(el) &&
        el.getAttribute("aria-pressed") !== "true" &&
        el.getAttribute("data-e0002-warmup-liked") !== "1",
    );
    for (const btn of likeBtns.slice(0, maxLikes)) {
      btn.setAttribute("data-e0002-warmup-liked", "1");
      try {
        btn.click();
        likesClicked += 1;
      } catch {
        /* ignore */
      }
    }
  }

  document.documentElement.dataset.e0002WarmupState = "completed";
  const result = {
    ok: true,
    blocked: false,
    operatorId: "facebook-profile-warmup",
    url: href,
    dismissedNux,
    openedBioEditor,
    filledBio,
    filledCity,
    likesClicked,
    triggered: dismissedNux || openedBioEditor || filledBio || filledCity || likesClicked > 0,
  };
  document.documentElement.dataset.e0002LastOperatorResult = JSON.stringify(result);
  return result;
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
  try {
    if (!e0002SignedIn) {
      document.documentElement.dataset.e0002AuthState = "auth_required";
      return;
    }
    if (force) {
      lastSolveAt = 0;
      solveAttempts = 0;
      document.querySelectorAll(`[${CLICK_MARK}="1"]`).forEach((el) => el.removeAttribute(CLICK_MARK));
    }
    if (tickCaptchaSubframe()) return;
    tickFacebookAuthPage();
  } catch {
    /* ignore */
  }
}

tick();
setInterval(() => tick(false), 1200);

document.addEventListener("e0002:trigger-operator", (ev) => {
  const detail = ev?.detail || {};
  if (detail?.operatorId === "facebook-profile-warmup") {
    const res = runFacebookProfileWarmup(detail.options || {});
    document.documentElement.dataset.e0002LastOperatorResult = JSON.stringify(res);
  }
});

chrome.runtime?.onMessage?.addListener?.((msg, _sender, sendResponse) => {
  if (msg?.type === "E0002_TRIGGER_OPERATOR" && msg.operatorId === "facebook-profile-warmup") {
    const res = runFacebookProfileWarmup(msg.options || {});
    sendResponse(res);
    return false;
  }
  if (
    msg?.type === "E0002_TRIGGER_OPERATOR" &&
    (!msg.operatorId ||
      msg.operatorId === "facebook-auth-2fa" ||
      msg.operatorId === "captcha-vision-solver")
  ) {
    tick(true);
    sendResponse({
      ok: true,
      operatorId: msg.operatorId || "facebook-auth-2fa",
      authState: document.documentElement.dataset.e0002AuthState || "probed",
      host: String(location.hostname || ""),
    });
    return false;
  }
  return false;
});
