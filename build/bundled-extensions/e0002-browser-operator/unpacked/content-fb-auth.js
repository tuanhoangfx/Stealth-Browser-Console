document.documentElement.dataset.e0002 = "1";
document.documentElement.dataset.e0002FbAuth = "1";

const CLICK_MARK = "data-e0002-auth-clicked";
const CLICK_TIME_MARK = "data-e0002-clicked-at";
const reportedCaptchaSignatures = new Set();
let recaptchaExecHookRequested = false;

function reportCaptchaSignatureOnce(entry = {}) {
  if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) return;
  const vendorId = String(entry.vendorId || "custom_visual").trim().toLowerCase();
  const host = String(location.hostname || "localhost").replace(/^www\./i, "").toLowerCase();
  const key = `${vendorId}:${host}:${entry.solved === true ? "ok" : entry.solved === false ? "fail" : "seen"}`;
  if (reportedCaptchaSignatures.has(key)) return;
  reportedCaptchaSignatures.add(key);
  try {
    chrome.runtime.sendMessage({
      type: "E0002_REPORT_CAPTCHA_DISCOVERY",
      discoveries: [
        {
          vendorId,
          label: entry.label || vendorId,
          url: String(location.href || ""),
          host,
          kind: entry.kind || vendorId,
          canVisionFallback: Boolean(entry.canVisionFallback),
          recommendedProvider: entry.recommendedProvider || "",
          solved: entry.solved,
          failed: entry.failed,
          learnedProvider: entry.learnedProvider || "",
          at: new Date().toISOString(),
        },
      ],
    });
  } catch {
    /* ignore */
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("message", (ev) => {
    const d = ev?.data;
    if (ev?.source !== window || !d || d.source !== "e0002-main" || d.type !== "E0002_GRECAP_EXECUTE_REQUEST") return;
    if (!fbAuthE0002SignedIn || typeof chrome === "undefined" || !chrome.runtime?.sendMessage) {
      window.postMessage(
        { source: "e0002-cs", type: "E0002_GRECAP_EXECUTE_RESPONSE", callId: d.callId, solved: false },
        "*",
      );
      return;
    }
    const kind = d.isEnterprise ? "recaptcha_enterprise" : "recaptcha_v3";
    chrome.runtime.sendMessage(
      {
        type: "E0002_SOLVE_CAPTCHA_TOKEN",
        kind,
        isEnterprise: Boolean(d.isEnterprise),
        action: String(d.action || "submit"),
        minScore: 0.7,
        websiteURL: String(location.href || ""),
        websiteKey: String(d.sitekey || ""),
      },
      (res) => {
        const solved = Boolean(!chrome.runtime.lastError && res?.solved && res?.token);
        if (solved) {
          document.documentElement.dataset.e0002SolverProvider = String(res.provider || "yescaptcha");
          document.documentElement.dataset.e0002AuthState = d.isEnterprise
            ? "recaptcha_enterprise_hook_solved"
            : "recaptcha_v3_hook_solved";
          reportCaptchaSignatureOnce({
            vendorId: kind,
            kind,
            solved: true,
            learnedProvider: String(res.provider || "yescaptcha"),
          });
        }
        window.postMessage(
          {
            source: "e0002-cs",
            type: "E0002_GRECAP_EXECUTE_RESPONSE",
            callId: d.callId,
            solved,
            token: solved ? String(res.token) : "",
            provider: solved ? String(res.provider || "") : "",
          },
          "*",
        );
      },
    );
  });
}

function scanAndReportExtendedCaptchaGaps() {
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
            /press\s*&\s*hold/i.test(String(document.body?.innerText || "").slice(0, 800)),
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
    try {
      if (d.match()) {
        document.documentElement.dataset.e0002DetectedGapVendor = d.vendorId;
        reportCaptchaSignatureOnce({
          vendorId: d.vendorId,
          label: d.label,
          kind: d.vendorId,
          canVisionFallback: d.canVisionFallback,
          recommendedProvider: d.recommendedProvider,
        });
      }
    } catch {
      /* ignore */
    }
  }
}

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

function dispatchRealisticPointerClick(el) {
  if (!el || !isVisible(el)) return false;
  const r = el.getBoundingClientRect();
  const cx = Math.round(r.left + Math.max(2, r.width / 2));
  const cy = Math.round(r.top + Math.max(2, r.height / 2));
  const baseInit = {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: cx,
    clientY: cy,
    screenX: cx,
    screenY: cy,
    button: 0,
    buttons: 1,
    view: window,
  };
  try {
    if (typeof PointerEvent === "function") {
      el.dispatchEvent(new PointerEvent("pointerover", { ...baseInit, pointerType: "mouse", isPrimary: true }));
      el.dispatchEvent(new PointerEvent("pointerenter", { ...baseInit, bubbles: false, pointerType: "mouse", isPrimary: true }));
    }
    el.dispatchEvent(new MouseEvent("mouseover", baseInit));
    if (typeof PointerEvent === "function") {
      el.dispatchEvent(new PointerEvent("pointerdown", { ...baseInit, pointerType: "mouse", isPrimary: true }));
    }
    el.dispatchEvent(new MouseEvent("mousedown", baseInit));
    if (typeof PointerEvent === "function") {
      el.dispatchEvent(new PointerEvent("pointerup", { ...baseInit, buttons: 0, pointerType: "mouse", isPrimary: true }));
    }
    el.dispatchEvent(new MouseEvent("mouseup", { ...baseInit, buttons: 0 }));
    el.click();
    return true;
  } catch {
    try {
      el.click();
      return true;
    } catch {
      return false;
    }
  }
}

function clickOnce(el, delayMs = 0, { cooldownMs = 0 } = {}) {
  if (!el || !isVisible(el)) return false;
  if (cooldownMs > 0) {
    const prevAt = Number(el.getAttribute(CLICK_TIME_MARK) || 0);
    if (prevAt > 0 && Date.now() - prevAt < cooldownMs) return false;
    el.setAttribute(CLICK_TIME_MARK, String(Date.now()));
  } else {
    if (el.getAttribute(CLICK_MARK) === "1") return false;
    el.setAttribute(CLICK_MARK, "1");
  }
  if (delayMs > 0) {
    setTimeout(() => {
      dispatchRealisticPointerClick(el);
    }, delayMs);
  } else {
    dispatchRealisticPointerClick(el);
  }
  return true;
}

function tickCaptchaSubframe() {
  const host = String(location.hostname || "").toLowerCase();
  const pathname = String(location.pathname || "").toLowerCase();
  const isRecaptchaFrame = host.includes("recaptcha") || pathname.startsWith("/recaptcha/");
  const isTurnstileFrame = host.includes("challenges.cloudflare.com") || host.includes("turnstile");
  const isCaptchaHost =
    host.includes("arkoselabs") ||
    host.includes("funcaptcha") ||
    host.includes("hcaptcha") ||
    isRecaptchaFrame ||
    isTurnstileFrame;
  if (!isCaptchaHost) return false;

  // 0. If reCAPTCHA checkbox is already green inside anchor frame, signal parent readiness
  const anchorEl = document.querySelector("#recaptcha-anchor, #checkbox[role='checkbox']");
  if (anchorEl && (anchorEl.getAttribute("aria-checked") === "true" || anchorEl.classList.contains("recaptcha-checkbox-checked"))) {
    document.documentElement.dataset.e0002AuthState = "captcha_checkbox_green";
    return true;
  }

  // 1. Detect active visual puzzle grid/canvas FIRST (so we never click Verify before selecting tiles)
  const puzzleEl = document.querySelector(
    '#rc-imageselect, .rc-imageselect-tile, canvas, #game-core-frame, .challenge-container, button[aria-label*="image" i], div[class*="tile" i]',
  );
  if (puzzleEl && isVisible(puzzleEl)) {
    document.documentElement.dataset.e0002PuzzleReady = "1";
    document.documentElement.dataset.e0002AuthState = "captcha_puzzle_ready";
    requestBackgroundPuzzleSolve(host, pathname);
    return true;
  }

  // 2. Click Arkose / FunCaptcha / Google reCAPTCHA / hCaptcha / Cloudflare Turnstile initial checkbox / Start button
  const verifySelectors = [
    'button[data-theme="home.verifyButton"]',
    "#home_children_button",
    '#recaptcha-anchor:not([aria-checked="true"]) .recaptcha-checkbox-border',
    '#recaptcha-anchor:not([aria-checked="true"])',
    '#checkbox[role="checkbox"]:not([aria-checked="true"])',
    '#challenge-stage input[type="checkbox"]:not(:checked)',
    '.cb-lb input[type="checkbox"]:not(:checked)',
  ];
  for (const sel of verifySelectors) {
    const btn = document.querySelector(sel);
    if (btn && isVisible(btn)) {
      clickOnce(btn, 320, { cooldownMs: 4500 });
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

function requestBackgroundPuzzleSolve(host, pathname = "") {
  const now = Date.now();
  const cleanHost = String(host || "").toLowerCase();
  const cleanPath = String(pathname || "").toLowerCase();
  const subType = cleanHost.includes("recaptcha") || cleanPath.startsWith("/recaptcha/")
    ? "recaptcha"
    : cleanHost.includes("hcaptcha")
      ? "canvas"
      : "funcaptcha";
  const maxAttempts = subType === "funcaptcha" ? 12 : 6;
  const cooldownMs = subType === "funcaptcha" ? 3200 : 4500;
  if (solveInFlight || solveAttempts >= maxAttempts || now - lastSolveAt < cooldownMs) return;
  if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) return;

  solveInFlight = true;
  lastSolveAt = now;
  solveAttempts += 1;

  const tiles = getCandidatePuzzleTiles();
  const question = extractPuzzleQuestionText();
  const imageBase64 = extractCanvasBase64IfPossible();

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
        } else if (res.action === "text" && res.value) {
          const textInp = Array.from(document.querySelectorAll('input[type="text"], input:not([type])')).find(isVisible);
          if (textInp) setNativeInputValue(textInp, String(res.value).trim());
          const subBtn = Array.from(document.querySelectorAll('button, input[type="submit"], [role="button"]')).find(
            (b) => isVisible(b) && /^(submit|verify|next|done|continue|ti\u1ebfp|ti\u1ebfp t\u1ee5c|x\u00e1c minh|g\u1eedi)$/i.test(cleanLabel(b)),
          );
          if (subBtn) setTimeout(() => { try { subBtn.click(); } catch {} }, 350);
        } else if (res.action === "click") {
          const rStr = String(res.reason || "").toLowerCase();
          const rx = Number(res.x || 0);
          const ry = Number(res.y || 0);
          let domTarget = null;
          if (/submit match|already match|\bsubmit\b|\bverify\b/i.test(rStr) || (ry >= 408 && ry <= 455)) {
            domTarget = Array.from(document.querySelectorAll('button, a[role="button"], div[role="button"]')).find(
              (b) => isVisible(b) && /^(submit|g\u1eedi|verify|done)$/i.test(cleanLabel(b)),
            );
          } else if (/try again|match this|b\u1eaft \u0111\u1ea7u/i.test(rStr)) {
            domTarget = Array.from(document.querySelectorAll('button, a[role="button"], div[role="button"]')).find(
              (b) => isVisible(b) && /try again|th\u1eed l\u1ea1i|match this|b\u1eaft \u0111\u1ea7u/i.test(cleanLabel(b)),
            );
          } else if (/arrow|tile-pathing/i.test(rStr) || (rx >= 375 && rx <= 585 && ry >= 345 && ry <= 395)) {
            const wantsLeft = /\bleft\b|\bprev(?:ious)?\b/i.test(rStr) && !/\bright\b/i.test(rStr);
            const arrowCands = Array.from(
              document.querySelectorAll('a[role="button"], button, div[role="button"], a.right-arrow, a.left-arrow'),
            ).filter((b) => {
              if (!isVisible(b)) return false;
              const rect = b.getBoundingClientRect();
              return rect.width >= 14 && rect.width <= 120 && rect.height >= 14 && rect.height <= 120;
            });
            domTarget = arrowCands.find((b) => {
              const lbl = String(b.getAttribute("aria-label") || b.title || b.className || "").toLowerCase();
              return wantsLeft ? /prev|previous|left|back|tr\u01b0\u1edbc/i.test(lbl) : /next|right|forward|ti\u1ebfp/i.test(lbl);
            }) || null;
            if (!domTarget && arrowCands.length >= 2) {
              const sorted = arrowCands
                .filter((b) => !/submit|verify|audio|help|reload|refresh/i.test(cleanLabel(b)))
                .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
              if (sorted.length >= 2) domTarget = wantsLeft ? sorted[0] : sorted[sorted.length - 1];
            }
          }
          const target =
            domTarget ||
            (rx > 5 && rx <= window.innerWidth && ry > 5 && ry <= window.innerHeight
              ? document.elementFromPoint(rx, ry)
              : null);
          if (target) {
            try {
              dispatchRealisticPointerClick(target);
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

function injectCaptchaTokenIntoDom(token, selectors = [], callbackNames = [], extraMeta = {}) {
  const val = String(token || "").trim();
  if (!val) return false;
  let wrote = false;
  for (const sel of selectors) {
    for (const el of document.querySelectorAll(sel)) {
      setNativeInputValue(el, val);
      wrote = true;
    }
  }
  const cbCandidates = [];
  for (const el of document.querySelectorAll("[data-callback]")) {
    const cbAttr = String(el.getAttribute("data-callback") || "").trim();
    if (cbAttr && !cbCandidates.includes(cbAttr)) cbCandidates.push(cbAttr);
  }
  for (const fnName of Array.isArray(callbackNames) ? callbackNames : []) {
    const clean = String(fnName || "").trim();
    if (clean && !cbCandidates.includes(clean)) cbCandidates.push(clean);
  }
  try {
    for (const fnName of cbCandidates) {
      if (typeof window[fnName] === "function") {
        window[fnName](val);
      }
    }
    window.dispatchEvent(
      new CustomEvent("e0002:captcha-token", {
        detail: {
          token: val,
          kind: String(extraMeta.kind || ""),
          solution: extraMeta.solution || null,
        },
      }),
    );
  } catch {
    /* ignore */
  }
  if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
    try {
      chrome.runtime.sendMessage({
        type: "E0002_INVOKE_PAGE_CALLBACK",
        token: val,
        kind: String(extraMeta.kind || ""),
        solution: extraMeta.solution || null,
        callbackNames: cbCandidates,
      });
    } catch {
      /* ignore */
    }
  }
  return wrote;
}

function requestUniversalTokenSolve({
  kind,
  websiteURL,
  websiteKey = "",
  extraPayload = {},
  selectors = [],
  callbackNames = [],
  datasetState = "",
  onSolution,
}) {
  solveInFlight = true;
  lastSolveAt = Date.now();
  solveAttempts += 1;
  chrome.runtime.sendMessage(
    {
      type: "E0002_SOLVE_CAPTCHA_TOKEN",
      kind,
      websiteURL,
      websiteKey,
      ...extraPayload,
    },
    (res) => {
      solveInFlight = false;
      if (!res?.solved || !res.token) return;
      if (typeof onSolution === "function") {
        try {
          onSolution(res);
        } catch {
          /* ignore */
        }
      }
      injectCaptchaTokenIntoDom(res.token, selectors, callbackNames, {
        kind,
        solution: res.solution || null,
      });
      document.documentElement.dataset.e0002SolverProvider = String(res.provider || "yescaptcha");
      if (datasetState) {
        document.documentElement.dataset.e0002AuthState = datasetState;
      }
    },
  );
  return true;
}

function tickUniversalTokenWidgetFallback(href) {
  if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
    scanAndReportExtendedCaptchaGaps();
    if (!recaptchaExecHookRequested && document.querySelector('script[src*="recaptcha/enterprise.js"], script[src*="recaptcha/api.js"], .grecaptcha-badge')) {
      recaptchaExecHookRequested = true;
      chrome.runtime.sendMessage({ type: "E0002_INSTALL_RECAPTCHA_EXEC_HOOK" }, (hookRes) => {
        const errMsg = chrome.runtime?.lastError?.message || "";
        document.documentElement.dataset.e0002HookStatus = errMsg ? `err:${errMsg}` : JSON.stringify(hookRes || null);
      });
    }
  }
  if (solveInFlight || solveAttempts >= 3 || Date.now() - lastSolveAt < 9000) return false;
  if (typeof chrome === "undefined" || !chrome.runtime?.sendMessage) return false;

  // 1. Cloudflare Turnstile empty response token
  const tsInp = document.querySelector('input[name="cf-turnstile-response"], textarea[name="cf-turnstile-response"]');
  const tsFrame = document.querySelector('iframe[src*="challenges.cloudflare.com"], iframe[src*="turnstile"]');
  if ((tsInp || tsFrame) && !(tsInp && String(tsInp.value || "").trim().length > 20)) {
    const tsBox = document.querySelector(".cf-turnstile[data-sitekey], [data-sitekey^='0x4']");
    let tsKey = tsBox?.getAttribute("data-sitekey") || "";
    if (!tsKey && tsFrame?.src) {
      const m = String(tsFrame.src).match(/[?&/](0x4[a-zA-Z0-9_-]{10,})/);
      if (m) tsKey = m[1];
    }
    if (tsKey) {
      return requestUniversalTokenSolve({
        kind: "turnstile",
        websiteURL: href,
        websiteKey: tsKey,
        selectors: ['input[name="cf-turnstile-response"]', 'textarea[name="cf-turnstile-response"]'],
        callbackNames: ["onTurnstileOk", "turnstileCallback", "onTurnstileSuccess"],
        datasetState: "turnstile_token_injected",
      });
    }
  }

  // 2. hCaptcha empty response token (`claude.ai`, `discord.com`, etc.)
  const hcInp = document.querySelector('textarea[name="h-captcha-response"], input[name="h-captcha-response"]');
  const hcFrame = document.querySelector('iframe[src*="hcaptcha.com"]');
  if ((hcInp || hcFrame) && !(hcInp && String(hcInp.value || "").trim().length > 20)) {
    const hcBox = document.querySelector(".h-captcha[data-sitekey], [data-sitekey]");
    let hcKey = hcBox?.getAttribute("data-sitekey") || "";
    if (!hcKey && hcFrame?.src) {
      const m = String(hcFrame.src).match(/[?&#]sitekey=([0-9a-f-]{20,})/i);
      if (m) hcKey = m[1];
    }
    if (hcKey && !hcKey.startsWith("0x4") && !hcKey.startsWith("6L")) {
      return requestUniversalTokenSolve({
        kind: "hcaptcha",
        websiteURL: href,
        websiteKey: hcKey,
        selectors: [
          'textarea[name="h-captcha-response"]',
          'input[name="h-captcha-response"]',
          'textarea[name="g-recaptcha-response"]',
        ],
        callbackNames: ["onHcaptchaSuccess", "hcaptchaCallback"],
        datasetState: "hcaptcha_token_injected",
      });
    }
  }

  // 3. GeeTest v3 / v4 widget (`.geetest_holder`, `.geetest_captcha`, `[data-gt]`, `[data-captcha-id]`)
  const gtHolder = document.querySelector(
    '.geetest_holder, .geetest_captcha, .geetest_box_wrap, [data-captcha-id], [data-gt]',
  );
  const gtValidateInp = document.querySelector(
    'input[name="geetest_validate"], input[name="captcha_output"], input[name="lot_number"]',
  );
  if (gtHolder && !(gtValidateInp && String(gtValidateInp.value || "").trim().length > 10)) {
    const gtAttrId =
      gtHolder.getAttribute("data-captcha-id") ||
      document.querySelector("[data-captcha-id]")?.getAttribute("data-captcha-id") ||
      "";
    let v4CaptchaId = String(gtAttrId || "").trim();
    if (!v4CaptchaId) {
      for (const node of document.querySelectorAll('script[src*="captcha_id="], iframe[src*="captcha_id="]')) {
        const m = String(node.getAttribute("src") || "").match(/[?&]captcha_id=([a-zA-Z0-9_-]+)/);
        if (m) {
          v4CaptchaId = m[1];
          break;
        }
      }
    }
    const v3Gt = String(
      gtHolder.getAttribute("data-gt") ||
        document.querySelector('input[name="geetest_gt"]')?.value ||
        "",
    ).trim();
    const v3Challenge = String(
      gtHolder.getAttribute("data-challenge") ||
        document.querySelector('input[name="geetest_challenge"]')?.value ||
        "",
    ).trim();
    const apiServer = String(gtHolder.getAttribute("data-geetest-api") || "").trim();
    if (v4CaptchaId || (v3Gt && v3Challenge)) {
      const isV4 = Boolean(v4CaptchaId);
      return requestUniversalTokenSolve({
        kind: isV4 ? "geetest_v4" : "geetest",
        websiteURL: href,
        websiteKey: isV4 ? v4CaptchaId : v3Gt,
        extraPayload: isV4
          ? { captchaId: v4CaptchaId }
          : { gt: v3Gt, challenge: v3Challenge, geetestApiServerSubdomain: apiServer },
        selectors: isV4
          ? ['input[name="captcha_output"]', 'input[name="geetest_output"]']
          : ['input[name="geetest_validate"]', 'input[name="geetest_seccode"]'],
        callbackNames: ["onGeeTestSuccess", "geetestSuccess", "onGeetestCallback"],
        datasetState: isV4 ? "geetest_v4_token_injected" : "geetest_v3_token_injected",
        onSolution: (res) => {
          const sol = res?.solution && typeof res.solution === "object" ? res.solution : {};
          const pairs = isV4
            ? [
                ['input[name="captcha_output"]', sol.captcha_output || res.token],
                ['input[name="lot_number"]', sol.lot_number],
                ['input[name="pass_token"]', sol.pass_token],
                ['input[name="gen_time"]', sol.gen_time],
                ['input[name="captcha_id"]', sol.captcha_id || v4CaptchaId],
              ]
            : [
                ['input[name="geetest_challenge"]', sol.challenge || v3Challenge],
                ['input[name="geetest_validate"]', sol.validate || res.token],
                ['input[name="geetest_seccode"]', sol.seccode || (sol.validate ? `${sol.validate}|jordan` : "")],
              ];
          for (const [sel, v] of pairs) {
            if (!v) continue;
            document.querySelectorAll(sel).forEach((el) => setNativeInputValue(el, String(v)));
          }
        },
      });
    }
  }

  // 4. AWS WAF Captcha (`aws-waf-captcha`, `script[src*="awswaf.com"]`, `input[name="aws-waf-token"]`)
  const awsContainer = document.querySelector(
    'aws-waf-captcha, #aws-waf-captcha, [data-aws-waf], #captcha-container[data-aws-key], [id*="aws-waf" i]',
  );
  const awsScript = document.querySelector('script[src*="awswaf.com"], script[src*="captcha.awswaf.com"]');
  const awsTokInp = document.querySelector('input[name="aws-waf-token"], textarea[name="aws-waf-token"], input[name="x-aws-waf-token"]');
  const hasAwsCookie = /(?:^|;\s*)aws-waf-token=[^;]{16,}/i.test(String(document.cookie || ""));
  if ((awsContainer || awsScript || awsTokInp) && !hasAwsCookie && !(awsTokInp && String(awsTokInp.value || "").trim().length > 20)) {
    const awsKey = String(awsContainer?.getAttribute("data-aws-key") || document.querySelector("[data-aws-key]")?.getAttribute("data-aws-key") || "").trim();
    const awsValue = String(awsContainer?.getAttribute("data-aws-value") || "").trim();
    const context = String(awsContainer?.getAttribute("data-context") || "").trim();
    const iv = String(awsContainer?.getAttribute("data-iv") || "").trim();
    return requestUniversalTokenSolve({
      kind: "awswaf",
      websiteURL: href,
      websiteKey: awsKey || "awswaf",
      extraPayload: { awsKey, awsValue, context, iv },
      selectors: ['input[name="aws-waf-token"]', 'textarea[name="aws-waf-token"]', 'input[name="x-aws-waf-token"]'],
      callbackNames: ["onAwsWafSuccess", "awsWafCallback", "captchaSolvedCallback"],
      datasetState: "awswaf_token_injected",
      onSolution: (res) => {
        const cookieVal = String(res?.solution?.cookie || res?.token || "").trim();
        if (cookieVal && /^https?:/i.test(location.protocol)) {
          try {
            document.cookie = `aws-waf-token=${encodeURIComponent(cookieVal)}; path=/; SameSite=Lax`;
          } catch {
            /* ignore */
          }
        }
      },
    });
  }

  // 5. reCAPTCHA v3 / Enterprise / Invisible (`recaptcha/enterprise.js`, `.grecaptcha-badge`, `.g-recaptcha[data-sitekey]`, `render=<key>`)
  if (!(/accounts\.google\.com/i.test(href) && /\/challenge\/recaptcha/i.test(href)) && document.documentElement.dataset.e0002RecaptchaTokenInjected !== "1") {
    const enterpriseScript = document.querySelector('script[src*="recaptcha/enterprise.js"]');
    const anyRecapScript = enterpriseScript || document.querySelector('script[src*="recaptcha/api.js"]');
    const recBox = document.querySelector('.g-recaptcha[data-sitekey], [data-sitekey^="6L"]');
    const recResp = document.querySelector('textarea[name="g-recaptcha-response"], input[name="g-recaptcha-response"], input[name="recaptcha_token"], #g-recaptcha-response, [id^="g-recaptcha-response"]');
    const recBadge = document.querySelector(".grecaptcha-badge");
    const recFrame = document.querySelector('iframe[src*="recaptcha"][src*="k="]');
    const hasEmptyOrMissingTok = !(recResp && String(recResp.value || "").trim().length > 20);
    if (hasEmptyOrMissingTok && (enterpriseScript || recBox || recBadge || recFrame || anyRecapScript)) {
      let recKey = String(recBox?.getAttribute("data-sitekey") || "").trim();
      if (!recKey && recFrame?.src) {
        const m = String(recFrame.src).match(/[?&]k=([^&]+)/);
        if (m?.[1]) recKey = decodeURIComponent(m[1]);
      }
      let renderedScriptKey = "";
      if (anyRecapScript?.src) {
        const m = String(anyRecapScript.src).match(/[?&]render=([^&]+)/);
        if (m?.[1] && m[1].toLowerCase() !== "explicit") renderedScriptKey = decodeURIComponent(m[1]);
      }
      if (!recKey && renderedScriptKey) recKey = renderedScriptKey;
      if (recKey && recKey.startsWith("6L")) {
        const v3ActionEl = document.querySelector("[data-recaptcha-action], [data-action][data-sitekey^='6L']");
        const v3Action = String(
          v3ActionEl?.getAttribute("data-recaptcha-action") ||
            v3ActionEl?.getAttribute("data-action") ||
            recBox?.getAttribute("data-action") ||
            "",
        ).trim();
        const isEnterprise = Boolean(
          enterpriseScript ||
            recBox?.getAttribute("data-enterprise") === "true" ||
            document.querySelector('[data-recaptcha-enterprise="true"]'),
        );
        const isV3 = Boolean(!isEnterprise && (v3Action || (renderedScriptKey && !recBox && !recFrame)));
        return requestUniversalTokenSolve({
          kind: isV3 ? "recaptcha_v3" : isEnterprise ? "recaptcha_enterprise" : "recaptcha",
          websiteURL: href,
          websiteKey: recKey,
          extraPayload: isV3
            ? { action: v3Action || "submit", minScore: 0.7 }
            : { isEnterprise, isInvisible: Boolean(recBadge || recBox?.getAttribute("data-size") === "invisible" || !recFrame) },
          selectors: [
            'textarea[name="g-recaptcha-response"]',
            'input[name="g-recaptcha-response"]',
            'input[name="recaptcha_token"]',
            "#g-recaptcha-response",
            '[id^="g-recaptcha-response"]',
          ],
          callbackNames: isV3
            ? ["onRecaptchaV3Ok", "onRecaptchaV3Success", "onRecaptchaSuccess", "recaptchaCallback"]
            : ["onRecaptchaSuccess", "recaptchaCallback", "onEnterpriseCaptchaSuccess"],
          datasetState: isV3
            ? "recaptcha_v3_token_injected"
            : isEnterprise
              ? "recaptcha_enterprise_token_injected"
              : "recaptcha_token_injected",
          onSolution: (res) => {
            document.documentElement.dataset.e0002RecaptchaTokenInjected = "1";
            if (!document.querySelector('textarea[name="g-recaptcha-response"], input[name="g-recaptcha-response"], input[name="recaptcha_token"]')) {
              const targetForm = recBox?.closest?.("form") || document.querySelector("form");
              if (targetForm) {
                const ta = document.createElement("textarea");
                ta.name = "g-recaptcha-response";
                ta.hidden = true;
                ta.style.display = "none";
                targetForm.appendChild(ta);
                setNativeInputValue(ta, res.token);
              }
            }
          },
        });
      }
    }
  }

  // 5b. TikTok Slider / Whirl Rotate / 3D Objects Captcha (routed to OmoCaptcha / 9Router Vision)
  if (trySolveTikTokCaptcha(href)) return true;

  // 6. Universal Vision AI Fallback for any API-uncovered visual captcha (custom slider, rotate dial, OCR box, custom modal)
  return tryVisionFallbackForUnsupportedWidget(href);
}

function trySolveTikTokCaptcha(href) {
  if (!/tiktok\.com/i.test(String(href || "")) && !document.querySelector(".captcha_verify_container, #captcha-verify-image")) {
    return false;
  }
  const container = Array.from(
    document.querySelectorAll(".captcha_verify_container, #captcha-verify-container-main-page, [id*='captcha_container' i]"),
  ).find(isVisible);
  if (!container) return false;
  if (solveInFlight || solveAttempts >= 6 || Date.now() - lastSolveAt < 4500) return false;
  const bodyText = String(container.innerText || "").toLowerCase();
  const isWhirl = /rotate|whirl|xoay|fit the circle|spin/i.test(bodyText) || Boolean(container.querySelector(".captcha_verify_img_ring"));
  const is3d = /select two objects|same shape|ch\u1ecdn 2 \u0111\u1ed1i t\u01b0\u1ee3ng|gi\u1ed1ng nhau/i.test(bodyText);
  const kind = isWhirl ? "tiktok_whirl" : is3d ? "tiktok_3d" : "slider_puzzle";

  const imgEl =
    Array.from(container.querySelectorAll("#captcha-verify-image, img.captcha_verify_img--wrapper, img")).find((im) => {
      if (!isVisible(im)) return false;
      const r = im.getBoundingClientRect();
      return r.width >= 120 && r.height >= 80;
    }) || null;
  const canvasEl = Array.from(container.querySelectorAll("canvas")).find((cv) => {
    if (!isVisible(cv)) return false;
    const r = cv.getBoundingClientRect();
    return r.width >= 120 && r.height >= 80;
  }) || null;
  let imageBase64 = "";
  if (canvasEl) {
    try {
      const du = canvasEl.toDataURL("image/png");
      if (du.includes("base64,")) imageBase64 = du.split("base64,")[1];
    } catch {
      /* tainted canvas */
    }
  }
  if (!imageBase64 && imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
    try {
      const c = document.createElement("canvas");
      c.width = imgEl.naturalWidth;
      c.height = imgEl.naturalHeight;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(imgEl, 0, 0);
        const du = c.toDataURL("image/png");
        if (du.includes("base64,")) imageBase64 = du.split("base64,")[1];
      }
    } catch {
      /* cross-origin image -> background captureVisibleTab handles */
    }
  }

  solveInFlight = true;
  lastSolveAt = Date.now();
  solveAttempts += 1;
  const boxRect = (imgEl || container).getBoundingClientRect();
  chrome.runtime.sendMessage(
    {
      type: "E0002_SOLVE_CAPTCHA",
      kind,
      subType: kind,
      question: cleanLabel(container.querySelector(".captcha_verify_bar--title, [class*='title' i], p, h2")) || `Solve TikTok ${kind} captcha`,
      imageBase64,
      viewportWidth: Math.round(boxRect.width) || 340,
      viewportHeight: Math.round(boxRect.height) || 212,
    },
    (res) => {
      solveInFlight = false;
      if (chrome.runtime.lastError || !res || !res.solved) return;
      document.documentElement.dataset.e0002SolverProvider = String(res.provider || "omocaptcha");
      document.documentElement.dataset.e0002AuthState = "tiktok_captcha_applied";
      const sliderKnob = Array.from(container.querySelectorAll('.secsdk-captcha-drag-icon, [class*="drag-icon" i], [role="slider"]')).find(isVisible);
      if ((res.action === "slide" || res.action === "rotate") && sliderKnob) {
        const offsetPx = Number.isFinite(Number(res.offsetPx)) && Number(res.offsetPx) > 5
          ? Number(res.offsetPx)
          : Number.isFinite(Number(res.angleDeg))
            ? Math.max(20, Math.round((Math.abs(Number(res.angleDeg)) / 180) * 240))
            : 120;
        triggerSliderDragOnElement(sliderKnob, offsetPx);
        return;
      }
      if (Array.isArray(res.points) && res.points.length > 0 && imgEl) {
        const r = imgEl.getBoundingClientRect();
        for (const pt of res.points) {
          const cx = Math.round(r.left + Number(pt.x || 0));
          const cy = Math.round(r.top + Number(pt.y || 0));
          const target = document.elementFromPoint(cx, cy) || imgEl;
          dispatchRealisticPointerClick(target);
        }
        const subBtn = Array.from(container.querySelectorAll('.verify-captcha-submit-button, button[type="button"], button')).find(
          (b) => isVisible(b) && /confirm|submit|verify|x\u00e1c nh\u1eadn/i.test(cleanLabel(b)),
        );
        if (subBtn) setTimeout(() => clickOnce(subBtn, 120, { cooldownMs: 3000 }), 400);
      }
    },
  );
  return true;
}

function triggerSliderDragOnElement(el, offsetPx) {
  if (!el || !isVisible(el)) return false;
  const r = el.getBoundingClientRect();
  const sx = Math.round(r.left + Math.max(4, r.width / 2));
  const sy = Math.round(r.top + Math.max(4, r.height / 2));
  const delta = Math.max(12, Math.min(480, Math.round(Number(offsetPx) || 120)));
  const ex = sx + delta;
  const fire = (type, x, y, extra = {}) => {
    const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, button: 0, view: window, ...extra };
    if (type.startsWith("pointer") && typeof PointerEvent === "function") {
      el.dispatchEvent(new PointerEvent(type, { ...init, pointerType: "mouse", isPrimary: true }));
    } else {
      el.dispatchEvent(new MouseEvent(type, init));
    }
  };
  fire("pointerdown", sx, sy, { buttons: 1 });
  fire("mousedown", sx, sy, { buttons: 1 });
  const steps = 6;
  for (let i = 1; i <= steps; i += 1) {
    const cx = Math.round(sx + (delta * i) / steps);
    fire("pointermove", cx, sy, { buttons: 1 });
    fire("mousemove", cx, sy, { buttons: 1 });
  }
  fire("pointerup", ex, sy, { buttons: 0 });
  fire("mouseup", ex, sy, { buttons: 0 });
  return true;
}

function findVisibleCustomCaptchaContainer() {
  const candidates = Array.from(
    document.querySelectorAll(
      '[data-e0002-vision-captcha], .captcha-modal, .captcha-container, [class*="captcha-box" i], [id*="captcha-modal" i], [id*="verify-modal" i]',
    ),
  ).filter(isVisible);
  if (candidates.length > 0) return candidates[0];
  const anyBoxes = Array.from(document.querySelectorAll('[id*="captcha" i], [class*="captcha" i], [role="dialog"], form')).filter(isVisible);
  for (const box of anyBoxes) {
    if (box.matches('.cf-turnstile, .h-captcha, .geetest_holder, .geetest_captcha, .g-recaptcha, aws-waf-captcha, #aws-waf-captcha')) continue;
    const textInp = box.querySelector('input[type="text"]:not([name="email"]):not([type="hidden"]), input:not([type]):not([name="email"]), input[placeholder="M\u00e3" i], input[placeholder*="code" i]');
    const ocrCandidateImg = Array.from(box.querySelectorAll('img')).find((im) => {
      const r = im.getBoundingClientRect();
      return r.width >= 90 && r.width <= 480 && r.height >= 28 && r.height <= 240;
    });
    const hasVisualTarget = Boolean(
      box.querySelector('canvas, img[src*="captcha" i], img[alt*="captcha" i], img[alt*="security" i], [role="slider"], [class*="slider" i]') ||
        (textInp &&
          (ocrCandidateImg ||
            /captcha|verify|human|puzzle|slide|code|characters|k\u00fd t\u1ef1|nh\u1eadp v\u0103n b\u1ea3n t\u1eeb h\u00ecnh \u1ea3nh|x\u00e1c nh\u1eadn b\u1ea1n l\u00e0 ng\u01b0\u1eddi th\u1eadt|nghe m\u00e3 n\u00e0y/i.test(String(box.innerText || "")))),
    );
    if (hasVisualTarget) return box;
  }
  return null;
}

function tryVisionFallbackForUnsupportedWidget(_href) {
  if (document.documentElement.dataset.e0002VisionSolved === "1") return false;
  const container = findVisibleCustomCaptchaContainer();
  if (!container) return false;
  solveInFlight = true;
  lastSolveAt = Date.now();
  solveAttempts += 1;
  const tiles = getCandidatePuzzleTiles();
  const canvas = container.querySelector("canvas");
  let imageBase64 = "";
  if (canvas && isVisible(canvas)) {
    try {
      const dataUrl = canvas.toDataURL("image/png");
      if (dataUrl.includes("base64,")) imageBase64 = dataUrl.split("base64,")[1];
    } catch {
      /* tainted canvas -> background captureVisibleTab handles */
    }
  } else {
    const ocrImg = Array.from(container.querySelectorAll("img")).find((im) => {
      if (!isVisible(im)) return false;
      const r = im.getBoundingClientRect();
      return r.width >= 90 && r.width <= 480 && r.height >= 28 && r.height <= 240;
    });
    if (ocrImg && ocrImg.complete && ocrImg.naturalWidth > 0) {
      try {
        const tmp = document.createElement("canvas");
        tmp.width = ocrImg.naturalWidth;
        tmp.height = ocrImg.naturalHeight;
        const ctx = tmp.getContext("2d");
        if (ctx) {
          ctx.drawImage(ocrImg, 0, 0);
          const dataUrl = tmp.toDataURL("image/png");
          if (dataUrl.includes("base64,")) imageBase64 = dataUrl.split("base64,")[1];
        }
      } catch {
        /* cross-origin img -> background captureVisibleTab handles */
      }
    }
  }
  const hasOcrInput = Boolean(
    container.querySelector('input[type="text"]:not([name="email"]):not([type="hidden"]), input:not([type]):not([name="email"]), input[placeholder="M\u00e3" i], input[placeholder*="code" i]') &&
      !container.querySelector('[role="slider"], [class*="slider" i]'),
  );
  const question =
    cleanLabel(container.querySelector('[role="heading"], h1, h2, h3, .captcha-prompt, [class*="prompt" i], p')) ||
    extractPuzzleQuestionText();
  chrome.runtime.sendMessage(
    {
      type: "E0002_SOLVE_CAPTCHA",
      kind: hasOcrInput ? "text_ocr" : "vision_fallback",
      subType: hasOcrInput ? "text" : "vision_fallback",
      question,
      imageBase64,
      tileCount: tiles.length || 6,
      viewportWidth: window.innerWidth || 1366,
      viewportHeight: window.innerHeight || 768,
    },
    (res) => {
      solveInFlight = false;
      const solved = Boolean(!chrome.runtime.lastError && res && res.solved);
      if (!solved) {
        reportCaptchaSignatureOnce({
          vendorId: "custom_visual",
          label: "Custom Visual Challenge (Vision AI)",
          kind: hasOcrInput ? "text_ocr" : "vision_fallback",
          canVisionFallback: true,
          recommendedProvider: "9router_vision",
          solved: false,
          failed: true,
        });
        return;
      }
      reportCaptchaSignatureOnce({
        vendorId: "custom_visual",
        label: "Custom Visual Challenge (Vision AI)",
        kind: hasOcrInput ? "text_ocr" : "vision_fallback",
        canVisionFallback: true,
        recommendedProvider: String(res.provider || "9router_vision"),
        solved: true,
        learnedProvider: String(res.provider || "9router_vision"),
      });
      document.documentElement.dataset.e0002SolverProvider = String(res.provider || "9router_vision");
      document.documentElement.dataset.e0002VisionSolved = "1";
      document.documentElement.dataset.e0002AuthState = "vision_fallback_applied";

      if (res.action === "text" && res.value) {
        const textInp = Array.from(container.querySelectorAll('input[type="text"]:not([name="email"]), input:not([type]):not([name="email"]), input[placeholder="M\u00e3" i], input[placeholder*="code" i]')).find(isVisible);
        if (textInp) setNativeInputValue(textInp, String(res.value).trim());
        const submitBtn = Array.from(container.querySelectorAll('button, input[type="submit"], [role="button"]')).find(
          (b) => isVisible(b) && /^(verify|submit|confirm|check|ok|continue|ti\u1ebfp|ti\u1ebfp t\u1ee5c|x\u00e1c minh|g\u1eedi)$/i.test(cleanLabel(b)),
        );
        if (submitBtn) clickOnce(submitBtn, 180, { cooldownMs: 4000 });
        return;
      }

      if (res.action === "slide" && (Number.isFinite(Number(res.offsetPx)) || (Array.isArray(res.points) && res.points.length >= 2))) {
        const sliderEl =
          Array.from(container.querySelectorAll('[role="slider"], [class*="slider-knob" i], [class*="slider" i] button, [class*="slider" i]')).find(
            isVisible,
          ) || container;
        const delta = Number.isFinite(Number(res.offsetPx))
          ? Number(res.offsetPx)
          : Math.max(16, Math.round(Number(res.points[1].x) - Number(res.points[0].x)));
        triggerSliderDragOnElement(sliderEl, delta);
        return;
      }

      if (res.action === "rotate" && Number.isFinite(Number(res.angleDeg))) {
        const rangeEl = container.querySelector('input[type="range"]');
        if (rangeEl) setNativeInputValue(rangeEl, String(Math.round(Number(res.angleDeg))));
        window.dispatchEvent(new CustomEvent("e0002:captcha-rotate", { detail: { angleDeg: Number(res.angleDeg) } }));
        return;
      }

      if (Array.isArray(res.tileIndices) && res.tileIndices.length > 0 && tiles.length > 0) {
        for (const idx of res.tileIndices) {
          const tileEl = tiles[Number(idx)];
          if (tileEl) clickOnce(tileEl, 80, { cooldownMs: 3000 });
        }
        return;
      }

      const pts =
        Array.isArray(res.points) && res.points.length > 0
          ? res.points
          : res.x > 5 && res.y > 5
            ? [{ x: Number(res.x), y: Number(res.y) }]
            : [];
      for (const pt of pts) {
        const el = document.elementFromPoint(Number(pt.x), Number(pt.y));
        if (el) dispatchRealisticPointerClick(el);
      }
    },
  );
  return true;
}

function tickFacebookAuthPage() {
  const href = String(location.href || "");

  // Auto-advance Google `/challenge/recaptcha` Next button once reCAPTCHA token is populated or Token Fast-Path (`YesCaptcha`) solves it
  if (/accounts\.google\.com/i.test(href) && /\/challenge\/recaptcha/i.test(href)) {
    const respInp = document.querySelector('textarea[name="g-recaptcha-response"], #g-recaptcha-response, [id^="g-recaptcha-response"]');
    const tokLen = String(respInp?.value || "").trim().length;
    if (tokLen > 20) {
      const nextBtn = Array.from(document.querySelectorAll('#recaptchaNext button, button[jsname="LgbsSe"], button, input[type="submit"]')).find(
        (el) => isVisible(el) && !el.disabled && /^(next|continue|tiếp theo|tiếp tục)$/i.test(cleanLabel(el)),
      );
      if (nextBtn && clickOnce(nextBtn, 250, { cooldownMs: 5000 })) {
        document.documentElement.dataset.e0002AuthState = "google_recaptcha_next_clicked";
        return;
      }
    } else if (!solveInFlight && solveAttempts < 2 && Date.now() - lastSolveAt > 9000) {
      const recFrame = document.querySelector('iframe[src*="recaptcha"][src*="anchor"], [data-sitekey]');
      const src = String(recFrame?.getAttribute?.("src") || "");
      const m = src.match(/[?&]k=([^&]+)/);
      const sitekey = recFrame?.getAttribute?.("data-sitekey") || (m?.[1] ? decodeURIComponent(m[1]) : "");
      if (sitekey && typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        requestUniversalTokenSolve({
          kind: "recaptcha",
          websiteURL: href,
          websiteKey: sitekey,
          selectors: [
            'textarea[name="g-recaptcha-response"]',
            "#g-recaptcha-response",
            '[id^="g-recaptcha-response"]',
          ],
          callbackNames: ["onRecaptchaSuccess", "recaptchaCallback"],
          datasetState: "google_recaptcha_token_injected",
        });
      }
    }
  }

  // Universal Cloudflare Turnstile / hCaptcha Token Solver (claude.ai, cursor.sh, discord.com, etc.)
  if (tickUniversalTokenWidgetFallback(href)) return;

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

  if (!/facebook\.com/i.test(href)) {
    tickUniversalTokenWidgetFallback(href);
    return;
  }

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

const FB_AUTH_STORAGE_DATA_AUTH = "e0002-databox-auth-v1";
let fbAuthE0002SignedIn = false;

function syncAuthFlag() {
  try {
    chrome.storage?.local?.get?.([FB_AUTH_STORAGE_DATA_AUTH], (st) => {
      fbAuthE0002SignedIn = Boolean(st?.[FB_AUTH_STORAGE_DATA_AUTH]?.access_token);
      if (fbAuthE0002SignedIn) tick(false);
    });
  } catch {
    fbAuthE0002SignedIn = false;
  }
}
syncAuthFlag();
chrome.storage?.onChanged?.addListener?.((changes, area) => {
  if (area === "local" && changes[FB_AUTH_STORAGE_DATA_AUTH]) syncAuthFlag();
});

function tick(force = false) {
  try {
    if (!fbAuthE0002SignedIn) {
      document.documentElement.dataset.e0002AuthState = "auth_required";
      return;
    }
    if (document.documentElement.dataset.e0002AuthState === "auth_required") {
      document.documentElement.dataset.e0002AuthState = "signed_in";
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
