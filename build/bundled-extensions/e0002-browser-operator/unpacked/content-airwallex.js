/**
 * E0002 Airwallex & ElixCard Onboarding Assist (`content-airwallex.js`).
 * Enforces mandatory E0002 Login and auto-matches the active P0003 profile's Airwallex slot from P0020.
 */
(() => {
  if (window.top !== window) return;
  if (document.getElementById("e0002-airwallex-assist-hud")) return;

  const STORAGE_DATA_AUTH = "e0002-databox-auth-v1";
  const DEFAULT_EMAIL = "c16@elixcard.com";
  const AWX_SSOT = globalThis.__HUB_HUD_SSOT__ || null;

  function setNativeInputValue(el, value) {
    if (!el || value === undefined || value === null) return false;
    if (AWX_SSOT?.setNativeInputValueSsot) {
      return AWX_SSOT.setNativeInputValueSsot(el, value);
    }
    const str = String(value);
    const proto =
      el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const desc = Object.getOwnPropertyDescriptor(proto, "value");
    el.focus();
    if (desc && typeof desc.set === "function") {
      desc.set.call(el, str);
    } else {
      el.value = str;
    }
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("blur", { bubbles: true }));
    return true;
  }

  function isVisibleInput(el) {
    if (!(el instanceof HTMLInputElement)) return false;
    if (el.disabled || el.readOnly) return false;
    const type = (el.type || "text").toLowerCase();
    if (["hidden", "checkbox", "radio", "submit", "button", "file"].includes(type)) return false;
    if (AWX_SSOT?.isVisibleHudTarget) {
      return AWX_SSOT.isVisibleHudTarget(el, { minWidth: 24, minHeight: 16 });
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 24 && rect.height > 16;
  }

  function fieldHintText(el) {
    if (AWX_SSOT?.extractElementSignals) {
      return AWX_SSOT.extractElementSignals(el);
    }
    const label = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : el.closest("label");
    return [
      el.name,
      el.id,
      el.placeholder,
      el.autocomplete,
      el.getAttribute("aria-label"),
      el.getAttribute("data-testid"),
      label?.textContent,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
  }

  function readAwxContainerText(container, maxChars = 800) {
    if (!container) return "";
    if (AWX_SSOT?.readBoundedTextFast) return AWX_SSOT.readBoundedTextFast(container, maxChars);
    return String(container.textContent || "").slice(0, maxChars);
  }

  function queryAwxInputs() {
    if (AWX_SSOT?.queryAllDeep) {
      return AWX_SSOT.queryAllDeep("input", document).filter(
        (el) => isVisibleInput(el) && !el.closest("#e0002-airwallex-assist-hud"),
      );
    }
    return Array.from(document.querySelectorAll("input")).filter(
      (el) => isVisibleInput(el) && !el.closest("#e0002-airwallex-assist-hud"),
    );
  }

  function isAirwallexAuthOrOnboardingPage() {
    const p = String(window.location.pathname || "/");
    if (/\/(?:login|sign-in|signin|sign-up|signup|register|onboarding|create-account|verify|auth)/i.test(p)) {
      return true;
    }
    return Boolean(
      Array.from(document.querySelectorAll('input[type="password"]')).some(
        (el) => isVisibleInput(el) && !el.closest("#e0002-airwallex-assist-hud"),
      ),
    );
  }

  function isNonAuthAirwallexInput(input) {
    const hint = fieldHintText(input);
    if (/(?:otp|verification\s*code|one-time|search|invite|invit|member|recipient|beneficiary|share|collaborator|transfer|support|ticket)/i.test(hint)) {
      return true;
    }
    const container = input.closest?.('[role="dialog"], [aria-modal="true"], dialog, form');
    if (container) {
      const txt = readAwxContainerText(container, 800);
      if (/\b(?:invite|add\s+(?:team\s+)?member|recipient|beneficiary|transfer\s+to|mời\s+thành\s*viên)\b/i.test(txt)) {
        return true;
      }
    }
    return false;
  }

  function fillNonCaptchaSignupFields(profile = {}, onlyIfEmpty = false) {
    if (onlyIfEmpty && !isAirwallexAuthOrOnboardingPage()) {
      return [];
    }
    const inputs = queryAwxInputs();
    const filled = [];
    const email = profile.email || DEFAULT_EMAIL;
    const firstName = profile.firstName || "ElixCard";
    const lastName = profile.lastName || "Operations";
    const businessName = profile.businessName || "ElixCard Cloud";
    const password = profile.password || "";

    for (const input of inputs) {
      if (onlyIfEmpty && String(input.value || "").trim()) continue;
      if (isNonAuthAirwallexInput(input)) continue;
      const type = (input.type || "text").toLowerCase();
      const hint = fieldHintText(input);

      if (type === "email" || /\b(work\s*email|business\s*email|email)\b/i.test(hint)) {
        if (setNativeInputValue(input, email)) filled.push("email");
        continue;
      }
      if (type === "password" || /\bpassword\b/i.test(hint)) {
        if (password && setNativeInputValue(input, password)) filled.push("password");
        continue;
      }
      if (/\b(first\s*name|given\s*name|legal\s*first)\b/i.test(hint)) {
        if (setNativeInputValue(input, firstName)) filled.push("firstName");
        continue;
      }
      if (/\b(last\s*name|family\s*name|surname|legal\s*last)\b/i.test(hint)) {
        if (setNativeInputValue(input, lastName)) filled.push("lastName");
        continue;
      }
      if (/\b(business\s*name|company\s*name|legal\s*entity|organization)\b/i.test(hint)) {
        if (setNativeInputValue(input, businessName)) filled.push("businessName");
      }
    }
    return [...new Set(filled)];
  }

  function fillOtpCodeOnPage(otpCode) {
    const clean = String(otpCode || "").trim();
    const compact = /^[A-Z0-9]{3}-[A-Z0-9]{3}$/i.test(clean)
      ? clean.replace(/-/g, "").toUpperCase()
      : /^\d[\d\s-]{3,}$/.test(clean)
        ? clean.replace(/\D/g, "")
        : clean.replace(/[\s-]+/g, "");
    if (!compact) return false;
    const inputs = Array.from(document.querySelectorAll("input")).filter(
      (el) => isVisibleInput(el) && !el.closest("#e0002-airwallex-assist-hud"),
    );

    const singleCharBoxes = inputs.filter(
      (el) => Number(el.maxLength) === 1 || (el.getAttribute("inputmode") === "numeric" && el.clientWidth < 72),
    );
    if (singleCharBoxes.length >= compact.length) {
      if (AWX_SSOT?.fillOtpInputsSsot) {
        return AWX_SSOT.fillOtpInputsSsot(singleCharBoxes.slice(0, compact.length), compact, {
          highlight: true,
        });
      }
      for (let i = 0; i < compact.length; i += 1) {
        setNativeInputValue(singleCharBoxes[i], compact[i]);
      }
      return true;
    }

    const otpInput = inputs.find((el) => {
      const hint = fieldHintText(el);
      return el.autocomplete === "one-time-code" || /\b(otp|verification|security\s*code|6-digit|code)\b/i.test(hint);
    });
    if (otpInput) {
      return setNativeInputValue(otpInput, compact);
    }
    return false;
  }

  function detectEnvModeFromUrl() {
    return window.location.hostname.includes("sandbox") || window.location.hostname.includes("demo")
      ? "sandbox"
      : "production";
  }

  const AWX_ICONS = AWX_SSOT?.HUB_HUD_ICONS || {};
  const formatAwxShortcut = (combo) =>
    AWX_SSOT?.formatHubShortcutCombo ? AWX_SSOT.formatHubShortcutCombo(combo) : combo;
  const AWX_TOGGLE_SHORTCUT_LABEL = formatAwxShortcut("Ctrl+Shift+X");

  function escapeAwxHtml(raw) {
    if (AWX_SSOT?.escapeHudHtml) return AWX_SSOT.escapeHudHtml(raw);
    return String(raw ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let awxAccounts = [];
  let awxDetectedProfile = "";
  let awxDdOpen = false;
  let awxDdQuery = "";
  let lastMagicLinkUrl = "";
  let lastAwxShortcutAt = 0;
  const AWX_AUTOFILL_PAUSE_UNTIL_KEY = "e0002_awx_autofill_pause_until_v1";
  const AWX_AUTOFILL_PAUSE_MS = 5 * 60_000;
  let awxAutoFillEnabled = true;

  const awxHtml = `
    <div id="e0002-awx-hdr" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:#0b1020;border-bottom:1px solid rgba(255,255,255,0.08);border-radius:13px 13px 0 0;user-select:none;">
      <div style="display:flex;align-items:center;gap:7px;font-weight:600;font-size:12px;color:#e6e8ef;">
        <span style="display:inline-block;width:8px;height:8px;border-radius:999px;background:#10b981;"></span>
        <span>E0002 · ElixCard Assist</span>
      </div>
      <div style="display:flex;align-items:center;gap:5px;">
        <span id="e0002-awx-slot" style="font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(16,185,129,0.18);color:#6ee7b7;font-weight:600;">#----</span>
        <span id="e0002-awx-env" style="font-size:10px;padding:2px 6px;border-radius:999px;background:rgba(99,102,241,0.18);color:#c7d2fe;text-transform:uppercase;font-weight:600;">${detectEnvModeFromUrl()}</span>
        <button type="button" id="e0002-awx-min" style="background:transparent;border:none;color:#8a93b2;cursor:pointer;font-size:14px;line-height:1;padding:0 3px;" title="Minimize (${AWX_TOGGLE_SHORTCUT_LABEL})">−</button>
      </div>
    </div>

    <div id="e0002-awx-body" style="flex:1;min-height:0;padding:11px 12px;display:flex;flex-direction:column;gap:9px;">
      <div id="e0002-awx-dd-wrap" style="position:relative;display:flex;align-items:center;gap:6px;">
        <select id="e0002-awx-select" hidden aria-hidden="true">
          <option value="">Detecting Airwallex slot...</option>
        </select>
        <button type="button" id="e0002-awx-dd-trigger" class="e0002-dd-trigger e0002-awx-dd-trigger" aria-haspopup="listbox" aria-expanded="false">
          <span id="e0002-awx-dd-label" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">Detecting Airwallex slot...</span>
          <span style="display:inline-flex;align-items:center;gap:5px;flex-shrink:0;">
            <span id="e0002-awx-dd-badge" style="font-size:9.5px;padding:1px 6px;border-radius:999px;background:rgba(99,102,241,0.2);border:1px solid rgba(129,140,248,0.34);color:#c7d2fe;font-weight:600;" hidden>Auto</span>
            ${AWX_ICONS.chevronDown || '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#8a93b2" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'}
          </span>
        </button>
        <div id="e0002-awx-dd-panel" class="e0002-dd-panel e0002-awx-dd-panel" role="listbox">
          <div style="position:relative;display:flex;align-items:center;">
            <input id="e0002-awx-dd-search" class="e0002-field e0002-awx-field" type="text" placeholder="Filter #profile or email..." autocomplete="off" style="height:28px;padding-right:24px;font-size:11px;" />
            <button type="button" id="e0002-awx-dd-clear" title="Clear search" style="position:absolute;right:5px;background:transparent;border:none;color:#8a93b2;cursor:pointer;font-size:13px;line-height:1;padding:2px 4px;" hidden>×</button>
          </div>
          <div id="e0002-awx-dd-list" class="e0002-dd-list e0002-awx-dd-list"></div>
        </div>
      </div>

      <input id="e0002-awx-email" class="e0002-field e0002-awx-field" type="email" value="" placeholder="Auto-matched P0020 Airwallex email" />

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
        <button type="button" id="e0002-awx-fill-btn" class="e0002-btn e0002-btn--indigo e0002-awx-btn e0002-awx-btn--indigo">Fill Account Info</button>
        <button type="button" id="e0002-awx-otp-btn" class="e0002-btn e0002-btn--teal e0002-awx-btn e0002-awx-btn--teal">${AWX_ICONS.zap || ""}<span>Fill Mail OTP</span></button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
        <button type="button" id="e0002-awx-magic-btn" class="e0002-btn e0002-btn--sm e0002-btn--cyan e0002-awx-btn e0002-awx-btn--cyan" style="height:27px;font-size:10.5px;">${AWX_ICONS.externalLink || ""}<span>Magic Link</span></button>
        <button type="button" id="e0002-awx-webmail-btn" class="e0002-btn e0002-btn--sm e0002-awx-btn" style="height:27px;font-size:10.5px;">${AWX_ICONS.mail || ""}<span>Open Infi Mail</span></button>
      </div>

      <details style="background:#1a2140;border:1px solid rgba(42,49,88,0.9);border-radius:8px;padding:6px 9px;">
        <summary style="cursor:pointer;font-weight:600;font-size:11px;color:#cbd5e1;">Sync API Keys -> ElixCard (P0026)</summary>
        <div style="display:flex;flex-direction:column;gap:6px;margin-top:7px;">
          <input id="e0002-awx-cid" class="e0002-field e0002-awx-field" type="text" placeholder="Airwallex Client ID" style="background:#0b1020;" />
          <input id="e0002-awx-key" class="e0002-field e0002-awx-field" type="password" placeholder="Airwallex API Key" style="background:#0b1020;" />
          <button type="button" id="e0002-awx-sync-btn" class="e0002-btn e0002-btn--emerald e0002-awx-btn e0002-awx-btn--emerald">Save &amp; Bootstrap Issuing</button>
        </div>
      </details>

      <div style="margin-top:auto;display:flex;align-items:center;gap:6px;">
        <div id="e0002-awx-status" style="flex:1;min-width:0;font-size:11px;line-height:1.35;color:#8a93b2;background:#0b1020;border:1px solid rgba(42,49,88,0.7);border-radius:8px;padding:6px 9px;">
          Loading P0003 profile &amp; P0020 Airwallex vault...
        </div>
        <button type="button" id="e0002-awx-pause-btn" class="e0002-btn e0002-btn--xs" style="height:26px;padding:0 7px;flex-shrink:0;white-space:nowrap;" aria-pressed="false" title="Pause E0002 auto-fill on this tab for 5 minutes">Pause 5m</button>
        <button type="button" id="e0002-awx-reload-tab-btn" class="e0002-btn e0002-btn--xs e0002-btn--amber" style="height:26px;padding:0 9px;flex-shrink:0;white-space:nowrap;" hidden title="Reload this tab to reconnect updated E0002 Extension">Reload Page</button>
      </div>
    </div>
  `;

  const mountedAwx = AWX_SSOT?.mountHubShadowHud
    ? AWX_SSOT.mountHubShadowHud("e0002-airwallex-assist-hud", {
        widthPx: 388,
        heightPx: 344,
        styleId: "e0002-awx-ssot-style",
        html: awxHtml,
      })
    : null;
  let root = mountedAwx?.host || null;
  if (!root) {
    root = document.createElement("div");
    root.id = "e0002-airwallex-assist-hud";
    root.style.cssText = [
      "position:fixed",
      "right:16px",
      "bottom:16px",
      "z-index:2147483645",
      "width:388px",
      "height:344px",
      "font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif",
      "font-size:12px",
      "color:#e6e8ef",
      "background:#121830",
      "border:1px solid #2a3158",
      "border-radius:14px",
      "box-shadow:0 20px 48px rgba(0,0,0,0.58)",
      "overflow:visible",
      "box-sizing:border-box",
    ].join(";");
    root.innerHTML = `<style id="e0002-awx-ssot-style">${AWX_SSOT?.buildHubHudSharedCss ? AWX_SSOT.buildHubHudSharedCss("e0002-airwallex-assist-hud") : ""}</style>${awxHtml}`;
    document.documentElement.appendChild(root);
  }
  const qAwx = (sel) => (mountedAwx ? mountedAwx.query(sel) : root.querySelector(sel));

  const hdrEl = qAwx("#e0002-awx-hdr");
  const bodyEl = qAwx("#e0002-awx-body");
  const slotEl = qAwx("#e0002-awx-slot");
  const minBtn = qAwx("#e0002-awx-min");
  const ddWrapEl = qAwx("#e0002-awx-dd-wrap");
  const ddTriggerEl = qAwx("#e0002-awx-dd-trigger");
  const ddLabelEl = qAwx("#e0002-awx-dd-label");
  const ddBadgeEl = qAwx("#e0002-awx-dd-badge");
  const ddPanelEl = qAwx("#e0002-awx-dd-panel");
  const ddSearchEl = qAwx("#e0002-awx-dd-search");
  const ddClearEl = qAwx("#e0002-awx-dd-clear");
  const ddListEl = qAwx("#e0002-awx-dd-list");
  const selectEl = qAwx("#e0002-awx-select");
  const emailEl = qAwx("#e0002-awx-email");
  const fillBtn = qAwx("#e0002-awx-fill-btn");
  const otpBtn = qAwx("#e0002-awx-otp-btn");
  const magicBtn = qAwx("#e0002-awx-magic-btn");
  const webmailBtn = qAwx("#e0002-awx-webmail-btn");
  const cidEl = qAwx("#e0002-awx-cid");
  const keyEl = qAwx("#e0002-awx-key");
  const syncBtn = qAwx("#e0002-awx-sync-btn");
  const statusEl = qAwx("#e0002-awx-status");
  const pauseBtn = qAwx("#e0002-awx-pause-btn");
  const reloadTabBtn = qAwx("#e0002-awx-reload-tab-btn");

  function getAwxPauseRemainingMs() {
    try {
      const raw = Number(sessionStorage.getItem(AWX_AUTOFILL_PAUSE_UNTIL_KEY) || 0);
      if (Number.isFinite(raw) && raw > Date.now()) {
        return raw - Date.now();
      }
      if (raw) sessionStorage.removeItem(AWX_AUTOFILL_PAUSE_UNTIL_KEY);
    } catch {
      /* ignore */
    }
    return 0;
  }

  function isAwxAutoFillPaused() {
    return !awxAutoFillEnabled || getAwxPauseRemainingMs() > 0;
  }

  let lastAwxPauseRenderedText = "";
  function renderAwxPauseControl() {
    if (!pauseBtn) return;
    const remMs = getAwxPauseRemainingMs();
    const paused = !awxAutoFillEnabled || remMs > 0;
    const mins = remMs > 0 ? Math.max(1, Math.ceil(remMs / 60_000)) : 0;
    const nextText = paused ? (mins > 0 ? `Paused ${mins}m` : "Paused") : "Pause 5m";
    if (nextText === lastAwxPauseRenderedText) return;
    lastAwxPauseRenderedText = nextText;
    pauseBtn.textContent = nextText;
    pauseBtn.classList.toggle("e0002-btn--amber", paused);
    pauseBtn.setAttribute("aria-pressed", paused ? "true" : "false");
    pauseBtn.title = paused
      ? `Auto-fill paused on this tab (${mins > 0 ? `${mins}m left` : "manual"}) — click to resume`
      : "Pause E0002 auto-fill on this tab for 5 minutes";
  }

  function setStatus(text, tone = "muted") {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.style.color =
      tone === "ok" ? "#34d399" : tone === "warn" ? "#fbbf24" : tone === "err" ? "#f87171" : "#8a93b2";
  }

  function isAwxContextInvalidatedError(errOrMsg) {
    return /context\s*invalidated/i.test(String(errOrMsg || ""));
  }

  function reloadAwxHostTab() {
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

  function markAwxContextInvalidated() {
    if (reloadTabBtn) reloadTabBtn.hidden = false;
    setStatus("E0002 updated — click Reload Page to reconnect.", "warn");
  }

  reloadTabBtn?.addEventListener("click", () => reloadAwxHostTab());

  function sendAwxRuntimeMessage(payload, cb) {
    try {
      const maybePromise = chrome.runtime.sendMessage(payload, (resp) => {
        const errMsg = chrome.runtime?.lastError?.message || "";
        if (errMsg && isAwxContextInvalidatedError(errMsg)) {
          markAwxContextInvalidated();
          return;
        }
        cb(errMsg ? { ok: false, error: errMsg } : resp);
      });
      if (maybePromise && typeof maybePromise.catch === "function") {
        maybePromise.catch((err) => {
          const msg = String(err?.message || err || "");
          if (isAwxContextInvalidatedError(msg)) {
            markAwxContextInvalidated();
            return;
          }
          cb({ ok: false, error: msg });
        });
      }
    } catch (err) {
      const msg = String(err?.message || err || "");
      if (isAwxContextInvalidatedError(msg)) {
        markAwxContextInvalidated();
        return;
      }
      cb({ ok: false, error: msg });
    }
  }

  function renderAwxDropdownList() {
    if (!ddListEl) return;
    const q = awxDdQuery.trim().toLowerCase();
    if (ddClearEl) ddClearEl.hidden = q.length === 0;
    const curEmail = String(emailEl?.value || "").trim().toLowerCase();
    const checkSvg = `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2L5 8.7L9.5 3.5"/></svg>`;
    const filtered = awxAccounts.filter((a) => !q || `#${a.browser || ""} ${a.email || ""}`.toLowerCase().includes(q));
    if (filtered.length === 0) {
      ddListEl.innerHTML = `<div style="padding:10px 8px;text-align:center;color:#8a93b2;font-size:11px;">No matching Airwallex slots</div>`;
      return;
    }
    ddListEl.innerHTML = filtered
      .map((a) => {
        const isActive = Boolean(curEmail && String(a.email || "").toLowerCase() === curEmail);
        const isProfileSlot = Boolean(awxDetectedProfile && a.browser === awxDetectedProfile);
        return `
          <button type="button" class="e0002-dd-opt e0002-awx-dd-opt${isActive ? " is-active" : ""}" role="option" aria-selected="${isActive}" data-email="${escapeAwxHtml(a.email)}">
            <span style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
              <span style="font-size:10px;padding:1px 5px;border-radius:5px;background:rgba(255,255,255,0.06);color:#a5b4fc;font-weight:600;flex-shrink:0;">#${escapeAwxHtml(a.browser || "----")}</span>
              <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeAwxHtml(a.email)}</span>
            </span>
            <span style="display:inline-flex;align-items:center;gap:6px;flex-shrink:0;">
              ${isProfileSlot ? `<span style="font-size:9.5px;padding:1px 5px;border-radius:999px;background:rgba(99,102,241,0.22);color:#c7d2fe;font-weight:600;">Auto</span>` : ""}
              <span class="e0002-dd-circle e0002-awx-dd-circle">${isActive ? checkSvg : ""}</span>
            </span>
          </button>
        `;
      })
      .join("");
  }

  function syncAwxDropdownUi(resp) {
    if (Array.isArray(resp?.accounts) && resp.accounts.length > 0) {
      awxAccounts = resp.accounts;
    } else if (resp?.email) {
      awxAccounts = [{ email: resp.email, browser: resp.browser || "" }];
    }
    awxDetectedProfile = String(resp?.detectedProfile?.code || resp?.browser || "");
    const curEmail = String(resp?.email || emailEl?.value || "").trim();
    if (selectEl) {
      selectEl.innerHTML = "";
      for (const a of awxAccounts) {
        const o = document.createElement("option");
        o.value = a.email;
        o.textContent = `#${a.browser || "----"} · ${a.email}`;
        selectEl.appendChild(o);
      }
      if (curEmail) selectEl.value = curEmail;
    }
    if (ddLabelEl) {
      ddLabelEl.textContent = curEmail ? `#${resp?.browser || awxDetectedProfile || "----"} · ${curEmail}` : "Select Airwallex account";
      ddTriggerEl?.classList.toggle("is-selected", Boolean(curEmail));
    }
    if (ddBadgeEl) {
      ddBadgeEl.hidden = !resp?.autoMatched;
      ddBadgeEl.textContent = "Auto";
    }
    renderAwxDropdownList();
  }

  function setAwxDropdownOpen(nextOpen) {
    awxDdOpen = Boolean(nextOpen);
    if (!ddPanelEl || !ddTriggerEl) return;
    ddPanelEl.classList.toggle("is-open", awxDdOpen);
    ddTriggerEl.setAttribute("aria-expanded", awxDdOpen ? "true" : "false");
    if (awxDdOpen) {
      const rect = ddTriggerEl.getBoundingClientRect();
      if (rect.top < 240) {
        ddPanelEl.style.bottom = "auto";
        ddPanelEl.style.top = "calc(100% + 6px)";
      } else {
        ddPanelEl.style.top = "auto";
        ddPanelEl.style.bottom = "calc(100% + 6px)";
      }
      renderAwxDropdownList();
      setTimeout(() => ddSearchEl?.focus(), 10);
    }
  }

  const toggleAwxHudCollapsed = () => {
    setAwxDropdownOpen(false);
    const hidden = bodyEl.style.display === "none";
    bodyEl.style.display = hidden ? "flex" : "none";
    if (minBtn) {
      minBtn.textContent = hidden ? "−" : "+";
      minBtn.title = hidden ? `Minimize (${AWX_TOGGLE_SHORTCUT_LABEL})` : `Expand (${AWX_TOGGLE_SHORTCUT_LABEL})`;
    }
    mountedAwx?.setCollapsed(!hidden);
    if (hdrEl) {
      hdrEl.style.borderRadius = hidden ? "13px 13px 0 0" : "13px";
      hdrEl.style.borderBottom = hidden ? "1px solid rgba(255,255,255,0.08)" : "none";
    }
  };

  minBtn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    toggleAwxHudCollapsed();
  });

  document.addEventListener(
    "keydown",
    (ev) => {
      if (ev.repeat || ev.altKey || !(ev.ctrlKey || ev.metaKey) || !ev.shiftKey) return;
      const isX = ev.code === "KeyX" || String(ev.key || "").toLowerCase() === "x";
      if (!isX) return;
      const now = Date.now();
      if (now - lastAwxShortcutAt < 180) return;
      lastAwxShortcutAt = now;
      ev.preventDefault();
      ev.stopPropagation();
      toggleAwxHudCollapsed();
    },
    true,
  );

  chrome.runtime?.onMessage?.addListener?.((msg) => {
    if (msg?.type === "E0002_TOGGLE_HUD_SHORTCUT") {
      const now = Date.now();
      if (now - lastAwxShortcutAt < 180) return false;
      lastAwxShortcutAt = now;
      toggleAwxHudCollapsed();
    }
    return false;
  });

  ddTriggerEl?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    setAwxDropdownOpen(!awxDdOpen);
  });
  ddSearchEl?.addEventListener("input", () => {
    awxDdQuery = String(ddSearchEl.value || "");
    renderAwxDropdownList();
  });
  ddSearchEl?.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      ev.stopPropagation();
      setAwxDropdownOpen(false);
    }
  });
  ddClearEl?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    awxDdQuery = "";
    if (ddSearchEl) {
      ddSearchEl.value = "";
      ddSearchEl.focus();
    }
    renderAwxDropdownList();
  });
  ddListEl?.addEventListener("click", (ev) => {
    const btn = ev.target instanceof Element ? ev.target.closest(".e0002-awx-dd-opt") : null;
    if (!btn) return;
    ev.stopPropagation();
    const pickedEmail = String(btn.getAttribute("data-email") || "");
    setAwxDropdownOpen(false);
    if (pickedEmail && emailEl) {
      emailEl.value = pickedEmail;
      loadAndAutoFill(false);
    }
  });
  if (mountedAwx?.bindOutsideClick) {
    mountedAwx.bindOutsideClick(ddWrapEl, () => {
      if (awxDdOpen) setAwxDropdownOpen(false);
    });
  } else {
    document.addEventListener("mousedown", (ev) => {
      if (!awxDdOpen) return;
      const path = typeof ev.composedPath === "function" ? ev.composedPath() : [];
      if (ddWrapEl && !path.includes(ddWrapEl) && !(ev.target instanceof Node && ddWrapEl.contains(ev.target))) {
        setAwxDropdownOpen(false);
      }
    });
  }

  function loadAndAutoFill(onlyIfEmpty = true) {
    renderAwxPauseControl();
    const email = (emailEl?.value || "").trim();
    sendAwxRuntimeMessage({ type: "E0002_AIRWALLEX_GET_SIGNUP_ASSIST", email }, (resp) => {
      if (resp?.authRequired) {
        if (slotEl && resp.detectedProfile?.code) slotEl.textContent = `#${resp.detectedProfile.code}`;
        setStatus("Sign in to E0002 Browser Operator popup first to sync with P0020.", "warn");
        return;
      }
      if (!resp?.ok) {
        setStatus(resp?.error || "Could not load Airwallex profile from P0020.", "warn");
        return;
      }
      if (slotEl) slotEl.textContent = `#${resp.browser || resp.detectedProfile?.code || "----"}${resp.autoMatched ? " · Auto" : ""}`;
      if (resp.email && emailEl) emailEl.value = resp.email;
      syncAwxDropdownUi(resp);
      if (onlyIfEmpty && isAwxAutoFillPaused()) {
        const remMs = getAwxPauseRemainingMs();
        const mins = remMs > 0 ? Math.max(1, Math.ceil(remMs / 60_000)) : 5;
        setStatus(`Auto-fill paused (${mins}m left on this tab) — click Paused to resume.`, "warn");
        return;
      }
      const fields = fillNonCaptchaSignupFields(resp, onlyIfEmpty);
      if (fields.length > 0) {
        setStatus(`Auto-filled [${fields.join(", ")}] (#${resp.browser || "----"}).`, "ok");
      } else {
        setStatus(`Ready for #${resp.browser || "----"} (${resp.email}). CAPTCHA left untouched.`, "muted");
      }
    });
  }

  pauseBtn?.addEventListener("click", (ev) => {
    ev.stopPropagation();
    if (isAwxAutoFillPaused()) {
      awxAutoFillEnabled = true;
      try {
        sessionStorage.removeItem(AWX_AUTOFILL_PAUSE_UNTIL_KEY);
      } catch {
        /* ignore */
      }
      renderAwxPauseControl();
      setStatus("Auto-fill resumed for this tab.", "ok");
      loadAndAutoFill(true);
      return;
    }
    try {
      sessionStorage.setItem(AWX_AUTOFILL_PAUSE_UNTIL_KEY, String(Date.now() + AWX_AUTOFILL_PAUSE_MS));
    } catch {
      awxAutoFillEnabled = false;
    }
    renderAwxPauseControl();
    setStatus("Auto-fill paused for 5m on this tab — click Paused to resume.", "warn");
  });

  fillBtn?.addEventListener("click", () => loadAndAutoFill(false));

  const pollAirwallexMailbox = (navigateMagicLink = false) => {
    const email = (emailEl?.value || DEFAULT_EMAIL).trim() || DEFAULT_EMAIL;
    setStatus(`Polling Infi Mail OTP / Magic Link for ${email}...`, "muted");
    sendAwxRuntimeMessage({ type: "E0002_AIRWALLEX_FETCH_OTP", email }, async (resp) => {
      if (resp?.authRequired) {
        setStatus("Sign in to E0002 Browser Operator first.", "warn");
        return;
      }
      if (resp?.magicLink) {
        lastMagicLinkUrl = resp.magicLink;
        await navigator.clipboard.writeText(resp.magicLink).catch(() => {});
        if (navigateMagicLink || !resp.otpCode) {
          setStatus("Copied & opening Airwallex Magic Link...", "ok");
          window.location.href = resp.magicLink;
          return;
        }
      }
      if (!resp?.ok || !resp.otpCode) {
        setStatus(resp?.error || "No recent Airwallex OTP / Magic Link found yet.", "warn");
        return;
      }
      await navigator.clipboard.writeText(resp.otpCode).catch(() => {});
      const filled = fillOtpCodeOnPage(resp.otpCode);
      setStatus(
        filled
          ? `Filled OTP ${resp.otpCode} (copied to clipboard).`
          : `OTP ${resp.otpCode} copied to clipboard — paste into code field.`,
        "ok",
      );
    });
  };

  otpBtn?.addEventListener("click", () => pollAirwallexMailbox(false));
  magicBtn?.addEventListener("click", () => {
    if (lastMagicLinkUrl) {
      window.location.href = lastMagicLinkUrl;
      return;
    }
    pollAirwallexMailbox(true);
  });
  webmailBtn?.addEventListener("click", () => {
    const email = (emailEl?.value || DEFAULT_EMAIL).trim().toLowerCase();
    const targetUrl = email.endsWith("@elixcard.com") ? "https://mail.elixcard.com/" : "https://mail.infi28.com/";
    window.open(targetUrl, "_blank", "noopener");
    setStatus(`Opened ${targetUrl} in new tab.`, "ok");
  });

  syncBtn?.addEventListener("click", () => {
    const email = (emailEl?.value || DEFAULT_EMAIL).trim() || DEFAULT_EMAIL;
    const clientId = (cidEl?.value || "").trim();
    const apiKey = (keyEl?.value || "").trim();
    if (!clientId || !apiKey) {
      setStatus("Enter both Client ID and API Key.", "warn");
      return;
    }
    const envMode = detectEnvModeFromUrl();
    setStatus(`Saving ${envMode.toUpperCase()} keys to ElixCard & P0020...`, "muted");
    sendAwxRuntimeMessage(
      {
        type: "E0002_AIRWALLEX_SAVE_API_KEYS",
        envMode,
        email,
        clientId,
        apiKey,
        autoBootstrap: true,
      },
      (resp) => {
        if (resp?.authRequired) {
          setStatus("Sign in to E0002 Browser Operator first.", "warn");
          return;
        }
        if (!resp?.ok) {
          setStatus(resp?.error || "Failed to sync API keys.", "err");
          return;
        }
        const cardMsg = resp.bootstrap?.card?.last4 ? ` · Card *${resp.bootstrap.card.last4} ready` : "";
        setStatus(`Synced (${resp.verified ? "Verified" : "Saved"}${cardMsg}) -> P0020 OK.`, "ok");
      },
    );
  });

  chrome.storage?.onChanged?.addListener?.((changes, area) => {
    if (area === "local" && changes[STORAGE_DATA_AUTH]) {
      loadAndAutoFill(true);
    }
  });

  setInterval(() => {
    if (!document.hidden && isAwxAutoFillPaused()) renderAwxPauseControl();
  }, 1000);
  let awxMutTimer = null;
  let lastAwxHref = window.location.href;
  if (document.documentElement && typeof MutationObserver !== "undefined") {
    const awxObserver = new MutationObserver(() => {
      if (document.hidden || isAwxAutoFillPaused()) return;
      if (window.location.href !== lastAwxHref) {
        lastAwxHref = window.location.href;
        if (awxMutTimer) clearTimeout(awxMutTimer);
        awxMutTimer = setTimeout(() => {
          awxMutTimer = null;
          loadAndAutoFill(true);
        }, 250);
      }
    });
    awxObserver.observe(document.documentElement, { childList: true, subtree: true });
  }
  renderAwxPauseControl();
  loadAndAutoFill(true);
})();
