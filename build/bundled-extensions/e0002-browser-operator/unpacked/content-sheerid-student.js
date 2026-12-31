/**
 * E0002 SheerID Student Program Form Autofill & Email Loop Assistant (`content-sheerid-student.js`).
 *
 * Mounts inside `https://*.sheerid.com/*` (`all_frames: true`) — including ElevenLabs Student 3M
 * SheerID verification iframes (`6aa2dbd631755a24f346a046`).
 *
 * STRICT ANTI-BYPASS SAFETY INVARIANT:
 * - Never ticks, clicks, solves, or modifies Cloudflare Turnstile (`cf-turnstile` / `challenges.cloudflare.com`).
 * - Never clicks Submit (`Verify My Student Status`).
 * - Only fills Country, School, First/Last name, DOB, and Student `.edu` Email from P0020
 *   (strictly after E0002 login), leaving Turnstile + Submit strictly to human action.
 */
(() => {
  if (!/\.sheerid\.com$/i.test(window.location.hostname || "")) return;
  if (document.getElementById("e0002-sheerid-student-hud")) return;

  const HUD_ID = "e0002-sheerid-student-hud";
  const SSOT = globalThis.__HUB_HUD_SSOT__ || null;

  let hudHost = null;
  let hudShadow = null;
  let contextInvalidated = false;
  let collapsed = false;
  let currentAssist = null;
  let busyFill = false;
  let autoFilledVerificationKey = "";
  let autoFillAttempted = false;
  let customEditorOpen = false;
  let latestWebmailUrl = "";
  let statusText = "Ready to fill Student form";
  let statusTone = "info";

  function sendMsg(payload, attempt = 0) {
    if (contextInvalidated || !chrome?.runtime?.id) {
      return Promise.resolve({ ok: false, contextInvalidated: true });
    }
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(payload, (res) => {
          const err = chrome.runtime?.lastError;
          if (err) {
            const m = String(err.message || err);
            if (/Extension context invalidated/i.test(m)) {
              contextInvalidated = true;
              resolve({ ok: false, error: m });
              return;
            }
            if (attempt < 2 && /Receiving end does not exist|Could not establish connection/i.test(m)) {
              setTimeout(() => {
                sendMsg(payload, attempt + 1).then(resolve);
              }, 350 * (attempt + 1));
              return;
            }
            resolve({ ok: false, error: m });
            return;
          }
          resolve(res || { ok: false });
        });
      } catch (err) {
        resolve({ ok: false, error: String(err?.message || err) });
      }
    });
  }

  function escapeHtml(raw) {
    if (SSOT?.escapeHudHtml) return SSOT.escapeHudHtml(raw);
    return String(raw ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isFormStageVisible() {
    return Boolean(
      document.querySelector("#sid-first-name, #sid-country, #sid-email") &&
        !/check\s+your\s+email/i.test(document.body?.innerText || ""),
    );
  }

  function isEmailLoopStageVisible() {
    const txt = String(document.body?.innerText || "");
    return /check\s+your\s+email|verify@sheerid\.com|resend\s+email/i.test(txt);
  }

  function extractPageHintEmail() {
    try {
      const u = new URL(window.location.href);
      return String(u.searchParams.get("email") || "").trim().toLowerCase();
    } catch {
      return "";
    }
  }

  function extractVerificationId() {
    try {
      const u = new URL(window.location.href);
      return String(u.searchParams.get("verificationId") || "").trim();
    } catch {
      return "";
    }
  }

  function setInputVal(el, val) {
    if (!el || val === undefined || val === null) return false;
    if (SSOT?.isRestrictedHumanChallengeElement?.(el)) return false;
    if (SSOT?.setNativeInputValueSsot) {
      return SSOT.setNativeInputValueSsot(el, String(val), { blur: false });
    }
    const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
    el.focus?.();
    if (desc?.set) desc.set.call(el, String(val));
    else el.value = String(val);
    el.dispatchEvent(new InputEvent("input", { bubbles: true, data: String(val), inputType: "insertText" }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async function waitForSelector(selector, { predicate = null, timeoutMs = 3500 } = {}) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const nodes = Array.from(document.querySelectorAll(selector));
      for (const node of nodes) {
        if (!predicate || predicate(node)) return node;
      }
      await sleep(100);
    }
    return null;
  }

  function setComboboxInputText(el, val) {
    if (!el || val === undefined || val === null) return false;
    if (SSOT?.isRestrictedHumanChallengeElement?.(el)) return false;
    const str = String(val);
    const prev = String(el.value ?? "");
    try {
      el.focus?.({ preventScroll: true });
    } catch {
      /* ignore */
    }
    el.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, data: str, inputType: "insertText" }));
    const desc = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
    if (desc?.set) desc.set.call(el, str);
    else el.value = str;
    if (el._valueTracker && typeof el._valueTracker.setValue === "function") {
      try {
        el._valueTracker.setValue(prev);
      } catch {
        /* ignore */
      }
    }
    // Emit only `input` (never premature `change` or `blur`) so Downshift fetches & opens its menu cleanly
    el.dispatchEvent(new InputEvent("input", { bubbles: true, data: str, inputType: "insertText" }));
    return true;
  }

  async function selectComboboxOption(inputEl, searchText, matchTerms = [], { timeoutMs = 4500 } = {}) {
    if (!inputEl || !searchText) return false;
    if (SSOT?.isRestrictedHumanChallengeElement?.(inputEl)) return false;
    const inputId = String(inputEl.id || "").trim();
    const isSchoolInput = inputId === "sid-college-name";
    try {
      inputEl.scrollIntoView?.({ block: "center", behavior: "instant" });
    } catch {
      /* ignore */
    }
    try {
      inputEl.focus?.({ preventScroll: true });
      inputEl.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, view: window }));
      inputEl.click?.();
    } catch {
      /* ignore */
    }
    await sleep(isSchoolInput ? 120 : 60);
    setComboboxInputText(inputEl, searchText);
    await sleep(isSchoolInput ? 350 : 200);

    const searchLow = String(searchText || "").trim().toLowerCase();
    const normalizedTerms = [searchText, ...matchTerms]
      .map((t) => String(t || "").trim().toLowerCase())
      .filter(Boolean);

    const ariaControls = String(inputEl.getAttribute("aria-controls") || "").trim();
    const ctrlBase = ariaControls.replace(/-menu$/i, "");
    const ctrlPrefixSelector = ctrlBase ? `[id^="${CSS.escape(`${ctrlBase}-item-`)}"]` : "";
    const itemPrefix = inputId ? `${inputId}-item-` : "";
    const strictPrefixSelector = inputId ? `[id^="${CSS.escape(itemPrefix)}"]` : "";
    const fallbackSelector = ariaControls
      ? `#${CSS.escape(ariaControls)} [role="option"], #${CSS.escape(ariaControls)} li, [role="option"], [role="listbox"] li`
      : '[role="option"], [role="listbox"] li';
    const combinedSelector = [strictPrefixSelector, ctrlPrefixSelector, fallbackSelector].filter(Boolean).join(", ");

    const scoreOption = (el) => {
      const idLow = String(el?.id || "").toLowerCase();
      if (isSchoolInput && (idLow.startsWith("sid-country-") || idLow.startsWith("sid-birthdate"))) {
        return -1;
      }
      if (!isSchoolInput && itemPrefix && idLow.includes("-item-") && !idLow.startsWith(itemPrefix.toLowerCase())) {
        return -1;
      }
      const rect = el.getBoundingClientRect?.();
      if (!rect || rect.height <= 0) return -1;
      const txt = String(el.textContent || "").trim().toLowerCase();
      if (!txt) return -1;
      let best = 0;
      for (const term of normalizedTerms) {
        if (txt === term) best = Math.max(best, 100);
        else if (term !== searchLow && txt.includes(term)) best = Math.max(best, 85);
        else if (txt.startsWith(searchLow)) best = Math.max(best, 65);
        else if (txt.includes(term)) best = Math.max(best, 30);
      }
      return best;
    };

    const opt = await waitForSelector(combinedSelector, {
      timeoutMs,
      predicate: (el) => scoreOption(el) > 0,
    });

    const allCandidates = Array.from(document.querySelectorAll(combinedSelector))
      .map((el) => ({ el, score: scoreOption(el) }))
      .filter((x) => x.score >= (opt ? 1 : 0))
      .sort((a, b) => b.score - a.score);

    const targetOpt = allCandidates[0]?.el || opt || null;

    if (targetOpt) {
      targetOpt.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
      targetOpt.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      targetOpt.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }));
      targetOpt.click();
      await sleep(isSchoolInput ? 320 : 200);
      const stillOpen = targetOpt.isConnected && Boolean(document.getElementById(targetOpt.id || "__none__"));
      if (stillOpen || (isSchoolInput && !String(inputEl.value || "").trim())) {
        try {
          inputEl.focus?.({ preventScroll: true });
          inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", code: "ArrowDown", keyCode: 40, which: 40, bubbles: true, cancelable: true }));
          await sleep(80);
          inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
          await sleep(250);
        } catch {
          /* ignore */
        }
      }
      return Boolean(String(inputEl.value || "").trim()) || !stillOpen;
    }

    // Downshift fallback via ArrowDown + Enter
    try {
      inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", keyCode: 40, which: 40, bubbles: true, cancelable: true }));
      await sleep(80);
      inputEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
      await sleep(160);
    } catch {
      /* ignore */
    }
    return Boolean(String(inputEl.value || "").trim());
  }

  async function fillSheeridStudentForm(student) {
    if (!student || busyFill) return { ok: false, reason: "busy_or_missing_student" };
    busyFill = true;
    const filledFields = [];
    try {
      const countryEl = document.querySelector("#sid-country");
      if (countryEl && student.countryName) {
        const curCountry = String(countryEl.value || "").trim().toLowerCase();
        if (!curCountry.includes(student.countryName.toLowerCase())) {
          const okCountry = await selectComboboxOption(
            countryEl,
            student.countryName,
            [student.country, student.countryName],
            { timeoutMs: 2500 },
          );
          if (okCountry) filledFields.push("country");
        } else {
          filledFields.push("country");
        }
      }

      // Wait for #sid-college-name to become enabled after Country selection
      const schoolEl = await waitForSelector(
        '#sid-college-name, input[aria-controls*="sid-college-name"], input[aria-labelledby*="sid-college-name"]',
        {
          predicate: (el) => !el.disabled,
          timeoutMs: 3000,
        },
      );
      if (schoolEl && (student.schoolSearchQuery || student.schoolName)) {
        const schoolQuery = student.schoolSearchQuery || student.schoolName;
        let okSchool = await selectComboboxOption(
          schoolEl,
          schoolQuery,
          [student.schoolName, schoolQuery],
          { timeoutMs: 4500 },
        );
        const firstEl = document.querySelector("#sid-first-name");
        if (firstEl && student.firstName && setInputVal(firstEl, student.firstName)) {
          filledFields.push("firstName");
        }
        await sleep(120);
        // If Downshift cleared #sid-college-name on blur, re-commit strictly via Downshift ArrowDown + Enter
        if (!String(schoolEl.value || "").trim()) {
          setComboboxInputText(schoolEl, schoolQuery);
          const listItem = await waitForSelector('[id^="sid-college-name-item-"]', { timeoutMs: 3500 });
          if (listItem) {
            schoolEl.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", code: "ArrowDown", keyCode: 40, which: 40, bubbles: true, cancelable: true }));
            await sleep(80);
            schoolEl.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter", keyCode: 13, which: 13, bubbles: true, cancelable: true }));
            await sleep(250);
          }
          firstEl?.focus?.({ preventScroll: true });
          await sleep(120);
          okSchool = Boolean(String(schoolEl.value || "").trim());
        }
        if (okSchool) filledFields.push("school");
      } else {
        const firstEl = document.querySelector("#sid-first-name");
        if (firstEl && student.firstName && setInputVal(firstEl, student.firstName)) {
          filledFields.push("firstName");
        }
      }

      const lastEl = document.querySelector("#sid-last-name");
      if (lastEl && student.lastName && setInputVal(lastEl, student.lastName)) {
        filledFields.push("lastName");
      }

      const monthEl = document.querySelector("#sid-birthdate__month");
      if (monthEl && student.birthMonthName) {
        const okMonth = await selectComboboxOption(
          monthEl,
          student.birthMonthName,
          [student.birthMonthName, student.birthMonth],
          { timeoutMs: 1800 },
        );
        if (okMonth) filledFields.push("birthMonth");
      }

      const dayEl = document.querySelector("#sid-birthdate-day");
      if (dayEl && student.birthDay && setInputVal(dayEl, String(student.birthDay))) {
        filledFields.push("birthDay");
      }

      const yearEl = document.querySelector("#sid-birthdate-year");
      if (yearEl && student.birthYear && setInputVal(yearEl, String(student.birthYear))) {
        filledFields.push("birthYear");
      }

      const emailEl = document.querySelector("#sid-email");
      if (emailEl && student.email && setInputVal(emailEl, student.email)) {
        filledFields.push("email");
      }

      // Guard against late Downshift blur clearing #sid-college-name
      if (schoolEl && !String(schoolEl.value || "").trim() && (student.schoolSearchQuery || student.schoolName)) {
        const reOk = await selectComboboxOption(
          schoolEl,
          student.schoolSearchQuery || student.schoolName,
          [student.schoolName, student.schoolSearchQuery],
          { timeoutMs: 5000 },
        );
        if (reOk && !filledFields.includes("school")) filledFields.push("school");
      }

      document.documentElement.dataset.e0002SheeridFilled = "1";
      document.documentElement.dataset.e0002SheeridEmail = String(student.email || "");

      return {
        ok: filledFields.length >= 4,
        filledFields,
        studentEmail: student.email || "",
        schoolName: student.schoolName || "",
        awaitingHumanTurnstile: true,
      };
    } finally {
      busyFill = false;
    }
  }

  function buildHudStyle() {
    return `
      :host {
        all: initial;
        position: fixed;
        right: 12px;
        bottom: 12px;
        z-index: 2147483646;
        font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        font-size: 12px;
        color: #e6e8ef;
      }
      .shell {
        width: ${collapsed ? "auto" : "332px"};
        background: #121830;
        border: 1px solid #2a3158;
        border-radius: ${collapsed ? "999px" : "12px"};
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);
        padding: ${collapsed ? "6px 12px" : "10px 12px"};
        display: flex;
        flex-direction: column;
        gap: 8px;
        box-sizing: border-box;
      }
      .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-weight: 600;
        font-size: 12px;
        color: #f8fafc;
      }
      .badge {
        padding: 2px 6px;
        border-radius: 999px;
        background: rgba(192, 132, 252, 0.18);
        color: #e9d5ff;
        font-size: 10.5px;
        font-weight: 600;
      }
      .meta {
        font-size: 11px;
        color: #cbd5e1;
        background: #1a2140;
        border: 1px solid #262f56;
        border-radius: 8px;
        padding: 6px 8px;
        word-break: break-all;
      }
      .status {
        font-size: 11px;
        line-height: 1.35;
        color: ${statusTone === "ok" ? "#86efac" : statusTone === "warn" ? "#fca5a5" : "#93c5fd"};
      }
      .actions {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      button {
        cursor: pointer;
        border-radius: 7px;
        border: 1px solid #334155;
        background: #1e293b;
        color: #f1f5f9;
        font-size: 11px;
        font-weight: 600;
        padding: 5px 9px;
      }
      button.primary {
        background: #6d28d9;
        border-color: #7c3aed;
        color: #ffffff;
      }
      button.secondary {
        background: #1a2140;
        border-color: #364173;
      }
      button.toggle {
        padding: 2px 7px;
        font-size: 10.5px;
      }
      button:disabled {
        opacity: 0.55;
        cursor: default;
      }
      .custom-box {
        display: flex;
        flex-direction: column;
        gap: 5px;
        background: #171e38;
        border: 1px solid #2b3563;
        border-radius: 8px;
        padding: 7px;
      }
      .custom-box input,
      .custom-box textarea {
        width: 100%;
        box-sizing: border-box;
        border-radius: 6px;
        border: 1px solid #334155;
        background: #0f172a;
        color: #f1f5f9;
        padding: 4px 7px;
        font-size: 11px;
        font-family: inherit;
      }
      }
    `;
  }

  function ensureHud() {
    if (hudHost && hudHost.isConnected && hudShadow) return;
    hudHost = document.createElement("div");
    hudHost.id = HUD_ID;
    hudHost.setAttribute("data-hub-hud", "e0002-sheerid");
    hudShadow = hudHost.attachShadow({ mode: "open" });
    (document.body || document.documentElement)?.appendChild(hudHost);
  }

  function renderHud() {
    if (!isFormStageVisible() && !isEmailLoopStageVisible()) {
      if (hudHost?.isConnected) hudHost.style.display = "none";
      return;
    }
    ensureHud();
    if (hudHost) hudHost.style.display = "block";
    const profileCode = currentAssist?.profileCode || currentAssist?.detectedProfile?.code || "";
    const st = currentAssist?.student || null;
    const authNeeded = Boolean(currentAssist?.authRequired);
    const inEmailLoop = isEmailLoopStageVisible();
    const activeWebmailUrl = latestWebmailUrl || st?.webmailUrl || "";

    hudShadow.innerHTML = `
      <style>${buildHudStyle()}</style>
      <div class="shell">
        <div class="head">
          <div class="brand">
            <span>E0002 Student</span>
            ${profileCode ? `<span class="badge">#${escapeHtml(profileCode)}</span>` : ""}
          </div>
          <button type="button" class="toggle" data-action="toggle">${collapsed ? "Open" : "Hide"}</button>
        </div>
        ${
          collapsed
            ? ""
            : `
          ${
            st
              ? `<div class="meta"><strong>${escapeHtml(`${st.firstName} ${st.lastName}`)}</strong> · ${escapeHtml(st.birthDate)}<br/>${escapeHtml(st.email)} · ${escapeHtml(st.schoolSearchQuery || st.schoolName)}${st.mailForward ? `<br/>Forward: ${escapeHtml(st.mailForward)}` : ""}<br/><span style="color:${st.proofpointRisk ? "#fca5a5" : "#86efac"};font-weight:600;">${st.proofpointRisk ? "Proofpoint MX risk (may quarantine verify@sheerid.com)" : "Direct MX · No Proofpoint"}</span></div>`
              : ""
          }
          <div class="status">${escapeHtml(statusText)}</div>
          ${
            customEditorOpen && !inEmailLoop
              ? `<div class="custom-box">
                   <input data-custom="email" placeholder="Class / Full .edu email" value="${escapeHtml(st?.email || "")}" />
                   <input data-custom="name" placeholder="Full Name (First Last)" value="${escapeHtml(st ? `${st.firstName} ${st.lastName}` : "")}" />
                   <input data-custom="dob" placeholder="DOB YYYY-MM-DD (e.g. 2002-05-14)" value="${escapeHtml(st?.birthDate || "2002-05-14")}" />
                   <input data-custom="school" placeholder="University / College name" value="${escapeHtml(st?.schoolSearchQuery || st?.schoolName || "")}" />
                   <div class="actions">
                     <button type="button" class="primary" data-action="apply-custom">Apply & Fill</button>
                     <button type="button" class="secondary" data-action="toggle-custom">Cancel</button>
                   </div>
                   <textarea rows="3" data-custom="batch" placeholder="Batch CSV/lines: Full Name, YYYY-MM-DD, student@school.edu, School Name"></textarea>
                   <div class="actions">
                     <button type="button" class="secondary" data-action="save-batch">Save Batch Roster</button>
                     <button type="button" class="secondary" data-action="clear-batch">Clear Roster</button>
                   </div>
                 </div>`
              : ""
          }
          <div class="actions">
            ${
              authNeeded
                ? `<button type="button" class="primary" data-action="refresh">Retry E0002 Sync</button>`
                : inEmailLoop
                  ? `<button type="button" class="primary" data-action="poll-email">Check .edu Email</button>
                     ${activeWebmailUrl ? `<button type="button" class="secondary" data-action="open-webmail">Open Webmail</button>` : ""}
                     <button type="button" class="secondary" data-action="mark-claimed">Mark .edu Used</button>`
                  : `<button type="button" class="primary" data-action="fill" ${busyFill ? "disabled" : ""}>Fill Student</button>
                     <button type="button" class="secondary" data-action="rotate" ${busyFill ? "disabled" : ""}>Next .edu</button>
                     <button type="button" class="secondary" data-action="toggle-custom" ${busyFill ? "disabled" : ""}>Custom .edu</button>
                     ${activeWebmailUrl ? `<button type="button" class="secondary" data-action="open-webmail">Open Webmail</button>` : ""}`
            }
          </div>
        `
        }
      </div>
    `;

    hudShadow.querySelector('[data-action="toggle"]')?.addEventListener("click", () => {
      collapsed = !collapsed;
      renderHud();
    });
    hudShadow.querySelector('[data-action="fill"]')?.addEventListener("click", () => {
      void runLoadAndFill({ rotate: false, forceFill: true });
    });
    hudShadow.querySelector('[data-action="rotate"]')?.addEventListener("click", () => {
      void runLoadAndFill({ rotate: true, forceFill: true });
    });
    hudShadow.querySelector('[data-action="toggle-custom"]')?.addEventListener("click", () => {
      customEditorOpen = !customEditorOpen;
      renderHud();
    });
    hudShadow.querySelector('[data-action="apply-custom"]')?.addEventListener("click", () => {
      void applyCustomStudentAndFill();
    });
    hudShadow.querySelector('[data-action="save-batch"]')?.addEventListener("click", () => {
      void saveBatchRosterAndFill();
    });
    hudShadow.querySelector('[data-action="clear-batch"]')?.addEventListener("click", () => {
      void clearBatchRoster();
    });
    hudShadow.querySelector('[data-action="open-webmail"]')?.addEventListener("click", () => {
      if (activeWebmailUrl) window.open(activeWebmailUrl, "_blank", "noopener");
    });
    hudShadow.querySelector('[data-action="refresh"]')?.addEventListener("click", () => {
      void runLoadAndFill({ rotate: false, forceFill: true });
    });
    hudShadow.querySelector('[data-action="poll-email"]')?.addEventListener("click", () => {
      void pollEduEmailLoopNow();
    });
    hudShadow.querySelector('[data-action="mark-claimed"]')?.addEventListener("click", () => {
      void markEduClaimedNow();
    });
  }

  async function applyCustomStudentAndFill() {
    if (!hudShadow || busyFill) return;
    const email = String(hudShadow.querySelector('[data-custom="email"]')?.value || "").trim().toLowerCase();
    const fullName = String(hudShadow.querySelector('[data-custom="name"]')?.value || "").trim();
    const dob = String(hudShadow.querySelector('[data-custom="dob"]')?.value || "2002-05-14").trim();
    const school = String(hudShadow.querySelector('[data-custom="school"]')?.value || "").trim();
    if (!email.includes("@") || !school) {
      statusTone = "warn";
      statusText = "Enter valid .edu Email and School name.";
      renderHud();
      return;
    }
    const nameParts = fullName.split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || "Alex";
    const lastName = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "Miller";
    const dobMatch = dob.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const monthNames = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    const birthYear = dobMatch ? dobMatch[1] : "2002";
    const birthMonthNum = dobMatch ? Math.min(12, Math.max(1, Number(dobMatch[2]) || 5)) : 5;
    const birthDay = dobMatch ? String(Math.min(31, Math.max(1, Number(dobMatch[3]) || 14))) : "14";
    const isAu = /\.edu\.au$/i.test(email);
    const customStudent = {
      email,
      firstName,
      lastName,
      birthDate: `${birthYear}-${String(birthMonthNum).padStart(2, "0")}-${birthDay.padStart(2, "0")}`,
      birthYear,
      birthMonthName: monthNames[birthMonthNum - 1] || "May",
      birthDay,
      country: isAu ? "AU" : "US",
      countryName: isAu ? "Australia" : "United States",
      schoolName: school,
      schoolSearchQuery: school,
      proofpointRisk: /@mail\.broward\.edu$/i.test(email),
      webmailUrl: /@(?:live\.hccc\.edu|park\.edu|valenciacollege\.edu|mdc\.edu|smc\.edu|nvcc\.edu|flinders\.edu\.au|student\.rmit\.edu\.au)$/i.test(email)
        ? "https://outlook.office.com/mail/"
        : "https://mail.google.com/mail/u/0/#search/sheerid",
    };
    currentAssist = { ...(currentAssist || {}), ok: true, student: customStudent };
    latestWebmailUrl = customStudent.webmailUrl;
    customEditorOpen = false;
    statusTone = "info";
    statusText = `Filling custom ${email}…`;
    renderHud();
    const res = await fillSheeridStudentForm(customStudent);
    statusTone = res.ok ? (customStudent.proofpointRisk ? "warn" : "ok") : "warn";
    statusText = res.ok
      ? `Pre-filled custom ${email} — tick Cloudflare verification & click Submit.`
      : `Partial fill (${(res.filledFields || []).join(", ") || "none"}) — check form fields.`;
    renderHud();
  }

  async function saveBatchRosterAndFill() {
    if (!hudShadow || busyFill) return;
    const rawText = String(hudShadow.querySelector('[data-custom="batch"]')?.value || "").trim();
    if (!rawText) {
      statusTone = "warn";
      statusText = "Paste 1 or more student lines (Name, DOB, .edu Email, School).";
      renderHud();
      return;
    }
    const res = await sendMsg({ type: "E0002_STUDENT_SAVE_ROSTER", rawText, resetUsed: false });
    if (!res?.ok || !res?.count) {
      statusTone = "warn";
      statusText = res?.error || "No valid .edu email rows found in batch text.";
      renderHud();
      return;
    }
    customEditorOpen = false;
    statusTone = "ok";
    statusText = `Saved ${res.count} class student(s) — auto-filling first unused…`;
    renderHud();
    await runLoadAndFill({ rotate: false, forceFill: true });
  }

  async function clearBatchRoster() {
    await sendMsg({ type: "E0002_STUDENT_CLEAR_ROSTER" });
    statusTone = "info";
    statusText = "Cleared saved class roster — switched back to P0020 .edu pool.";
    renderHud();
  }

  async function runLoadAndFill({ rotate = false, forceFill = false } = {}) {
    if (busyFill) {
      return { ok: false, reason: "fill_in_progress" };
    }
    statusText = rotate ? "Loading next P0020 .edu candidate…" : "Loading P0020 Student data…";
    statusTone = "info";
    renderHud();

    const assist = await sendMsg({
      type: "E0002_STUDENT_GET_ASSIST",
      url: window.location.href,
      pageEmail: extractPageHintEmail(),
      rotate: Boolean(rotate),
    });
    currentAssist = assist;

    if (!assist?.ok || !assist?.student) {
      statusTone = "warn";
      statusText = assist?.authRequired
        ? "Sign in to E0002 extension first."
        : assist?.error || "No eligible P0020 .edu student candidate available.";
      renderHud();
      return { ok: false, error: statusText };
    }

    if (!isFormStageVisible()) {
      statusTone = "info";
      statusText = isEmailLoopStageVisible()
        ? `Check your email: click Check .edu Email for ${assist.student.email}`
        : `Ready for #${assist.profileCode || "profile"} (${assist.student.email})`;
      renderHud();
      return { ok: true, student: assist.student, filledFields: [] };
    }

    const vKey = `${extractVerificationId() || window.location.pathname}::${assist.student.email}`;
    const curFirst = String(document.querySelector("#sid-first-name")?.value || "").trim();
    const curEmail = String(document.querySelector("#sid-email")?.value || "").trim();
    if (!forceFill && autoFilledVerificationKey === vKey && curFirst && curEmail) {
      return { ok: true, alreadyFilled: true, student: assist.student };
    }

    statusText = `Filling ${assist.student.firstName} ${assist.student.lastName}…`;
    statusTone = "info";
    renderHud();

    const res = await fillSheeridStudentForm(assist.student);
    if (res.ok) {
      autoFilledVerificationKey = vKey;
      statusTone = assist.student.proofpointRisk ? "warn" : "ok";
      statusText = assist.student.proofpointRisk
        ? "Pre-filled (Proofpoint domain — verify link may hit quarantine)."
        : "Pre-filled (Direct MX) — tick Cloudflare verification & click Submit.";
    } else {
      statusTone = "warn";
      statusText = `Partial fill (${(res.filledFields || []).join(", ") || "none"}) — check form fields.`;
    }
    renderHud();
    return res;
  }

  async function pollEduEmailLoopNow() {
    if (!currentAssist?.student?.email) {
      await runLoadAndFill({ rotate: false, forceFill: false });
    }
    const email = currentAssist?.student?.email || "";
    const password = currentAssist?.student?.eduPassword || "";
    if (!email) {
      statusTone = "warn";
      statusText = "No .edu mailbox resolved to poll.";
      renderHud();
      return;
    }
    statusTone = "info";
    statusText = `Polling ${email}${currentAssist?.student?.mailForward ? ` / ${currentAssist.student.mailForward}` : ""} for verify@sheerid.com…`;
    renderHud();
    const res = await sendMsg({
      type: "E0002_STUDENT_POLL_EMAIL",
      email,
      password,
      mailForward: currentAssist?.student?.mailForward || "",
      mailRecover: currentAssist?.student?.mailRecover || "",
      webmailUrl: currentAssist?.student?.webmailUrl || "",
      url: window.location.href,
    });
    if (res?.webmailUrl) latestWebmailUrl = res.webmailUrl;
    if (res?.ok && (res.magicLink || res.verifyUrl)) {
      const link = res.verifyUrl || res.magicLink;
      statusTone = "ok";
      statusText = `Found SheerID link (${res.source || "inbox"}) — opening verification…`;
      renderHud();
      await sendMsg({
        type: "E0002_STUDENT_MARK_EDU_USED",
        email: currentAssist?.student?.email || "",
        eduRowId: currentAssist?.student?.eduRowId || "",
        eduService: currentAssist?.student?.eduService || "",
        profileCode: currentAssist?.profileCode || "",
        pageEmail: extractPageHintEmail(),
      });
      window.location.href = link;
      return;
    }
    statusTone = "warn";
    statusText = res?.error || "Verification email not in inbox yet (use Open Webmail or wait 15s).";
    renderHud();
  }

  async function markEduClaimedNow() {
    const st = currentAssist?.student;
    if (!st?.eduRowId && !st?.email) return;
    const res = await sendMsg({
      type: "E0002_STUDENT_MARK_EDU_USED",
      email: st.email || "",
      eduRowId: st.eduRowId || "",
      eduService: st.eduService || "Temp Mail",
      profileCode: currentAssist?.profileCode || "",
      pageEmail: extractPageHintEmail(),
    });
    statusTone = res?.ok ? "ok" : "warn";
    statusText = res?.ok
      ? `Marked ${st.email} claimed in P0020.`
      : res?.error || "Could not mark .edu claimed.";
    renderHud();
  }

  let tickTimer = null;
  function tick() {
    if (contextInvalidated) return;
    const formReady = isFormStageVisible();
    const emailLoopReady = isEmailLoopStageVisible();
    if (!formReady && !emailLoopReady) {
      if (hudHost?.isConnected) hudHost.style.display = "none";
      return;
    }
    renderHud();
    if (formReady && !busyFill && !autoFilledVerificationKey && !autoFillAttempted) {
      const curFirst = String(document.querySelector("#sid-first-name")?.value || "").trim();
      const curEmail = String(document.querySelector("#sid-email")?.value || "").trim();
      const hasEduEmail = /\.edu(?:\.[a-z]{2,})?$/i.test(curEmail);
      if (!curFirst || !hasEduEmail) {
        autoFillAttempted = true;
        void runLoadAndFill({ rotate: false, forceFill: true });
      }
    }
  }

  function scheduleTick() {
    if (tickTimer || contextInvalidated || document.hidden) return;
    tickTimer = setTimeout(() => {
      tickTimer = null;
      tick();
    }, 250);
  }

  tick();
  if (document.documentElement && typeof MutationObserver !== "undefined") {
    const obs = new MutationObserver(() => scheduleTick());
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }
  setInterval(tick, 2500);

  chrome.runtime?.onMessage?.addListener?.((msg, _sender, sendResponse) => {
    if (!msg || typeof msg !== "object") return false;
    if (
      msg.type === "E0002_TRIGGER_OPERATOR" &&
      (!msg.operatorId || msg.operatorId === "sheerid-student-autofill")
    ) {
      runLoadAndFill({ rotate: Boolean(msg.rotate), forceFill: true })
        .then((r) =>
          sendResponse({
            ok: Boolean(r?.ok),
            triggered: true,
            operatorId: "sheerid-student-autofill",
            ...r,
          }),
        )
        .catch((err) =>
          sendResponse({ ok: false, operatorId: "sheerid-student-autofill", error: String(err) }),
        );
      return true;
    }
    return false;
  });
})();
