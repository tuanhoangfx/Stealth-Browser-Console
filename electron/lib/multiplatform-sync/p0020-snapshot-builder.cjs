"use strict";

const fs = require("node:fs");
const path = require("node:path");
const {
  resolveP0002VaultDir,
  resolveServiceMatcher,
  buildMailCookieTelemetryMetadata,
  areComparableEmailsEqual,
} = require("./service-cookie-matchers.cjs");
const {
  sanitizePlaywrightCookieForVault,
} = require("./disk-sqlite-cookies.cjs");
const {
  isGoogleFamilyService,
  resolveGoogleRestrictionTargetServices,
  doesGoogleTargetRestrictionApplyToService,
  isMicrosoftFamilyService,
  hasMicrosoftUnverifiedAliasOrCooldownLock,
} = require("./live-cdp-targets.cjs");
const { isTwitterFamilyService } = require("./p0020-row-verifier.cjs");

const STALE_NON_LOGGED_IN_SPECIFIC_LABELS = new Set([
  "queued_ready_to_login",
  "queued_totp_ready",
  "totp_2fa_ready_to_heal",
  "missing_credentials",
  "account_disabled_banned",
  "wiped_cookie_requeued",
  "challenge_no_totp",
  "captcha_or_slider",
]);

const NON_OVERRIDABLE_RESTRICTED_RESULT_CODES = new Set([
  "permanently_closed_restricted",
  "appeal_submitted",
  "disabled_appeal_submitted",
  "disabled_pending_appeal",
  "account_suspended_or_logged_out",
  "anonymous_cookie_purged",
  "fb_checkpoint_282",
  "fb_checkpoint_956",
  "checkpoint",
  "account_disabled",
  "account_disabled_banned",
  "disabled_final",
  "disabled_final_282",
  "two_step_verification",
  "challenged_verification",
  "challenged_or_logged_out",
  "phone_sms_required",
  "phone_locked_abuse",
  "unowned_recovery_email",
  "mark_lost_pending_30d",
  "microsoft_challenge",
  "phone_challenge",
  "mail_challenge",
  "selfie_verification_required",
  "google_challenge",
  "password_rejected",
  "2fa_pending",
  "totp_secret_mismatch",
  "unconfirmed_caa_reg",
  "reg_unconfirmed",
  "mobile_phone_not_detached",
  "muse_ccv_checkpoint_required",
  "recovery_appeal_submitted",
]);

let _checkpointFilesCache = null;
let _checkpointFilesLoadedAt = 0;

function getDiskCheckpointCodeForProfile(profileCode = "") {
  const code = String(profileCode || "").trim().padStart(4, "0");
  if (!/^\d{4}$/.test(code)) return "";
  const nowMs = Date.now();
  if (!_checkpointFilesCache || nowMs - _checkpointFilesLoadedAt > 60_000) {
    const map = new Map();
    try {
      const vaultDir = resolveP0002VaultDir();
      const cpDir = vaultDir ? path.join(vaultDir, "checkpoints") : "";
      if (cpDir && fs.existsSync(cpDir)) {
        const files = fs.readdirSync(cpDir);
        for (const f of files) {
          const m = String(f).match(/^checkpoint-(\d{4})-(282|956|902|checkpoint)-/i);
          if (m) {
            const pCode = m[1];
            const cpCode = m[2].toLowerCase();
            if (!map.has(pCode) || cpCode === "282" || cpCode === "956") {
              map.set(pCode, cpCode);
            }
          }
        }
      }
    } catch {
      /* ignore */
    }
    _checkpointFilesCache = map;
    _checkpointFilesLoadedAt = nowMs;
  }
  return _checkpointFilesCache.get(code) || "";
}

function isUnconfirmedFacebookRegRow(row) {
  const svcLower = String(row?.service || "").trim().toLowerCase();
  if (svcLower !== "facebook") return false;
  const curSnap = row?.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : {};
  if (curSnap.mobile_farm_otp_confirmed === true && curSnap.mobile_farm_phone_detached === true) {
    return false;
  }
  const curResCode = String(curSnap.result_code || "").trim().toLowerCase();
  if (curResCode === "unconfirmed_caa_reg" || curResCode === "reg_unconfirmed" || curResCode === "mobile_phone_not_detached") {
    return true;
  }
  const combinedNotes = `${String(row?.note || "")} ${String(row?.log_tip_message || "")} ${String(curSnap.note || "")} ${String(curSnap.evidence || "")}`;
  return /(?:unconfirmed \/caa\/reg ghost|no OTP confirmed|phoneDetached=false|email=pending\s*·\s*phoneDetached=false)/i.test(
    combinedNotes,
  );
}

function isFacebookRowInCheckpointOrDisabled(row) {
  const svcLower = String(row?.service || "").trim().toLowerCase();
  if (svcLower !== "facebook") return false;
  if (isUnconfirmedFacebookRegRow(row)) return true;
  const rowStatus = String(row?.status || "").trim().toLowerCase();
  if (rowStatus === "disable" || rowStatus === "banned" || rowStatus === "appeal") return true;
  const curSnap = row?.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : {};
  const curSnapStatus = String(curSnap.status || "").trim().toLowerCase();
  const curResCode = String(curSnap.result_code || "").trim().toLowerCase();
  const curSpecific = String(curSnap.specific_label || "").trim().toLowerCase();
  const curSubState = String(curSnap.checkpoint_282_sub_state || "").trim().toLowerCase();
  const rowNote = String(row?.note || "");
  const logTip = String(row?.log_tip_message || "");
  const snapNote = String(curSnap.note || "");
  const snapEv = String(curSnap.evidence || "");
  const combinedNotes = `${rowNote} ${logTip} ${snapNote} ${snapEv}`;
  if (curSnapStatus === "challenged") return true;
  if (NON_OVERRIDABLE_RESTRICTED_RESULT_CODES.has(curResCode)) return true;
  if (/checkpoint|282|956|disabled|banned|two_step/i.test(curSpecific)) return true;
  if (Boolean(curSnap.checkpoint_url)) return true;
  if (curSubState && curSubState !== "approved_unlocked") return true;
  const explicitlyUnlocked =
    curResCode === "unlocked_checkpoint_282" ||
    curResCode === "unlocked_checkpoint_956" ||
    Boolean(curSnap.checkpoint_282_approved_at) ||
    /Unlocked from 282|Unlocked from 956/i.test(combinedNotes);
  if (
    !explicitlyUnlocked &&
    /checkpoint\s*282|checkpoint\s*956|1501092823525282|828281030927956|advanced_protection|hit Facebook login\/checkpoint|kh\u00f3a v\u0129nh vi\u1ec5n|permanently disabled|disabled_final|Die VV/i.test(
      combinedNotes,
    )
  ) {
    return true;
  }
  const code = String(row?.browser || curSnap.assigned_browser || "").trim().padStart(4, "0");
  if (!explicitlyUnlocked && /^\d{4}$/.test(code) && getDiskCheckpointCodeForProfile(code)) {
    return true;
  }
  return false;
}

function hasPlanDowngradeErrorLock(row, svcLower = "") {
  const rowStatus = String(row?.status || "").trim().toLowerCase();
  if (rowStatus !== "error") return false;
  const qSnap = row?.quota_snapshot && typeof row.quota_snapshot === "object" ? row.quota_snapshot : {};
  if (qSnap.liveProbeHealthy === false) return true;
  const planPkgTrimmed = String(row?.plan_package || "").trim();
  const hasPaidPlanPkg = Boolean(planPkgTrimmed) && !/^(?:free|normal|basic|none|-)$/i.test(planPkgTrimmed);
  const planStatusLower = String(row?.plan_status || "").trim().toLowerCase();
  const isLostOrExpired = /^(?:🚫\s*lost|lost|⌛\s*expired|expired)$/.test(planStatusLower);
  if (qSnap.liveProbeHealthy === true && hasPaidPlanPkg && !isLostOrExpired) {
    return false;
  }
  if (/(?:downgraded_free|free_plan|plan_removed)/i.test(String(qSnap.liveProbeReason || ""))) return true;
  if (/Auto-Care Live Probe[^\n]*(?:downgraded_free|free_plan)/i.test(String(row?.note || ""))) {
    return true;
  }
  const cleanSvc = String(svcLower || row?.service || "").trim().toLowerCase();
  const isPaidAiSvc = /^(?:claude|chatgpt|sora\s*openai|cursor|grok|muse|elevenlabs|capcut|heygen|perplexity)$/.test(
    cleanSvc,
  );
  if (isPaidAiSvc && !String(row?.plan_package || "").trim()) {
    const qPlanStatus = String(qSnap.planStatus || "").trim().toLowerCase();
    const orgPlan = String(qSnap?.raw?.organization?.analyticsSubscriptionPlan || "").trim().toLowerCase();
    const snapPlan = String(row?.stealth_snapshot?.ai_workspace?.plan || "").trim().toLowerCase();
    if (
      qPlanStatus === "free" ||
      orgPlan === "claude_free" ||
      snapPlan === "free" ||
      qSnap?.raw?.organization?.billingType === "none"
    ) {
      return true;
    }
  }
  return false;
}

function shouldPreserveChallengedState(
  row,
  loggedIn,
  {
    isLiveWindow = false,
    hasVerifiedGoogleLiveTab = false,
    hasVerifiedGoogleAuth = false,
    gmailRestriction54Lifted = false,
    siblingRestrictionDoesNotApply = false,
    hasVerifiedMicrosoftLiveTab = false,
    hasVerifiedMicrosoftAuth = false,
    verifiedMsEmails = [],
    hasVerifiedFacebookAuth = false,
    hasExplicitServiceLogout = false,
  } = {},
) {
  const curSnap = row?.stealth_snapshot && typeof row.stealth_snapshot === "object" ? row.stealth_snapshot : {};
  const curSnapStatus = String(curSnap.status || "").trim().toLowerCase();
  const curResCode = String(curSnap.result_code || "").trim().toLowerCase();
  const curSpecific = String(curSnap.specific_label || "").trim().toLowerCase();
  const curNote = String(curSnap.note || "");
  const curSource = String(curSnap.source || "");
  const rowStatus = String(row?.status || "").trim().toLowerCase();
  const svcLower = String(row?.service || "").trim().toLowerCase();
  const hasExplicitGoogleChallengeNote =
    /(?:\[TẠM BỎ QUA|\[CHỜ SIM OTP|\[CHỜ QUÉT QR|Sai\/Lệch mã 2FA|LỆCH 2FA SECRET|Tài khoản bị Google vô hiệu hóa|Tài khoản đã bị xóa)/i.test(
      `${String(row?.note || "")} ${curNote}`,
    ) ||
    curResCode === "totp_secret_mismatch" ||
    curResCode === "phone_sms_required" ||
    curResCode === "checkpoint_qr" ||
    curSnapStatus === "quarantined_sms" ||
    curSnap.sms_quarantined === true;
  const isGoogleChallengedOrErrorRow =
    isGoogleFamilyService(svcLower) &&
    (hasExplicitGoogleChallengeNote ||
      ["error", "check_phone", "check_mail", "checkpoint_qr", "incorrect_info", "wrong_2fa", "appeal", "disable"].includes(rowStatus));
  const googleAuthVerified = Boolean((isLiveWindow && hasVerifiedGoogleLiveTab) || hasVerifiedGoogleAuth);
  const msAuthVerified = Boolean((isLiveWindow && hasVerifiedMicrosoftLiveTab) || hasVerifiedMicrosoftAuth);
  const fbAuthVerified = Boolean(hasVerifiedFacebookAuth);

  if (isUnconfirmedFacebookRegRow(row)) {
    return true;
  }
  if (hasPlanDowngradeErrorLock(row, svcLower)) {
    return true;
  }
  if (svcLower === "facebook" && fbAuthVerified && loggedIn) {
    return false;
  }

  // Never allow passive cookie scans to overwrite disabled/restricted/appealing rows
  // (e.g. Claude /restricted retains a sessionKey cookie; Facebook /checkpoint/282 & /checkpoint/956 retain c_user+xs cookies).
  const curRestrictionServices = resolveGoogleRestrictionTargetServices(
    String(curSnap.evidence || ""),
    String(curSnap.restricted_service_id || ""),
  );
  const curRestrictionAppliesToRow =
    !siblingRestrictionDoesNotApply &&
    !(
      gmailRestriction54Lifted &&
      (/restrictions\/54\b/i.test(String(curSnap.evidence || "")) || String(curSnap.restricted_service_id || "") === "54")
    ) &&
    doesGoogleTargetRestrictionApplyToService(
      curRestrictionServices ? { restrictedServices: curRestrictionServices } : null,
      svcLower,
    );
  if ((rowStatus === "disable" || rowStatus === "banned") && (!isGoogleFamilyService(svcLower) || curRestrictionAppliesToRow)) {
    return true;
  }
  if (
    isGoogleFamilyService(svcLower) &&
    (rowStatus === "appeal" || curResCode === "disabled_appeal_submitted") &&
    curRestrictionAppliesToRow &&
    !(
      (isLiveWindow && hasVerifiedGoogleLiveTab && loggedIn) ||
      (hasVerifiedGoogleAuth && loggedIn && gmailRestriction54Lifted)
    )
  ) {
    return true;
  }
  if (
    isGoogleFamilyService(svcLower) &&
    (rowStatus === "checkpoint_qr" || curResCode === "checkpoint_qr") &&
    !(googleAuthVerified && loggedIn)
  ) {
    return true;
  }
  // Preserve active 24h OTP rate-limit cooldown, live_wrong_password lock, or unverified independent alias lock
  // even when curResCode is in NON_OVERRIDABLE_RESTRICTED_RESULT_CODES or another primary Outlook session verifies.
  if (hasMicrosoftUnverifiedAliasOrCooldownLock(row, { verifiedMsEmails })) {
    return true;
  }
  if (NON_OVERRIDABLE_RESTRICTED_RESULT_CODES.has(curResCode)) {
    if (isGoogleFamilyService(svcLower) && googleAuthVerified && loggedIn) {
      return false;
    }
    if (isMicrosoftFamilyService(svcLower) && msAuthVerified && loggedIn) {
      return false;
    }
    if (svcLower === "facebook" && fbAuthVerified && loggedIn) {
      return false;
    }
    return true;
  }
  if (
    rowStatus === "appeal" &&
    (svcLower === "claude" ||
      svcLower === "facebook" ||
      (svcLower === "muse" &&
        (curResCode === "muse_ccv_checkpoint_required" ||
          curResCode === "recovery_appeal_submitted" ||
          /ccv checkpoint|checkpointrequired/i.test(`${row?.plan_issue || ""} ${curSnap?.upstream_reason || ""}`))))
  ) {
    return true;
  }
  if (
    svcLower === "muse" &&
    (curResCode === "muse_ccv_checkpoint_required" || curResCode === "recovery_appeal_submitted")
  ) {
    return true;
  }
  if (isFacebookRowInCheckpointOrDisabled(row)) return true;

  // Google leaves stale SID/SAPISID/LSID cookies on disk even when signed out or challenged on accounts.google.com.
  // Never allow passive unverified disk cookie scans to flip a challenged or explicitly logged-out Google row to logged_in.
  if (
    isGoogleFamilyService(svcLower) &&
    !googleAuthVerified &&
    (isGoogleChallengedOrErrorRow ||
      (curSnapStatus === "not_logged_in" && (curResCode === "login_page" || curResCode === "google_one_logged_out")))
  ) {
    return true;
  }

  // Microsoft (Outlook/Hotmail) also retains stale RPSSecAuth / MSPAuth cookies when locked or challenged on account.live.com.
  if (
    isMicrosoftFamilyService(svcLower) &&
    !msAuthVerified &&
    (curSnapStatus === "challenged" ||
      ["error", "check_phone", "check_mail", "incorrect_info", "appeal", "disable"].includes(rowStatus))
  ) {
    return true;
  }

  if (loggedIn) return false;
  const onboardFreshMs = Math.max(
    Date.parse(String(curSnap?.grok_email_migrated_at || "")) || 0,
    Date.parse(String(curSnap?.email_migrated_at || "")) || 0,
    Date.parse(String(curSnap?.onboarded_at || "")) || 0,
    /onboard|grok_finalize|chatgpt_onboard/i.test(String(curSnap?.source || ""))
      ? Date.parse(String(curSnap?.checked_at || row?.updated_at || "")) || 0
      : 0,
  );
  if (
    !hasExplicitServiceLogout &&
    curSnapStatus === "logged_in" &&
    onboardFreshMs > 0 &&
    Date.now() - onboardFreshMs <= 180_000
  ) {
    return true;
  }
  if (
    !hasExplicitServiceLogout &&
    curSnapStatus === "logged_in" &&
    ((curSnap.source === "p0020_live_auth_verify" && svcLower !== "adobe") ||
      curSnap.login_verified_method === "claude_api_organizations" ||
      curSnap.result_code === "claude_api_organizations" ||
      Boolean(curSnap.kyc_appeal))
  ) {
    return true;
  }
  if (
    curSnapStatus === "challenged" ||
    curSnap.auto_unlock_exhausted === true ||
    curSnap.sms_quarantined === true
  ) {
    return true;
  }
  if (
    ["appeal", "disable", "incorrect_info", "check_phone", "checkpoint_qr", "verify_phone"].includes(rowStatus) ||
    (curSnapStatus !== "logged_in" && ["check_mail", "error"].includes(rowStatus))
  ) {
    return true;
  }
  return false;
}

/**
 * Constructs the normalized `stealth_snapshot` and Supabase PostgREST `patchBody`
 * for a P0020 `twofa_accounts` row whose session state changed.
 */
function buildP0020RowSnapshotAndPatch({
  row,
  svc,
  svcLower,
  code,
  profileId,
  source,
  nowIso,
  match,
  curSnap,
  targetStatus,
  fbForcedOverride,
  gcpLiveRestriction,
  targetGcpStatus,
  targetMailCloud,
  isLiveWindow,
  cleanDebugPort,
  rowStatusLower,
  gmailRestriction54Lifted,
  rowRestrictionAppliesToService,
  pairs,
  vaultEntryCookies,
  aiUidSpec,
  verifiedAiServerUid,
  verifiedAiMethod,
  verifiedElevenLabsOnboarding,
  verifiedCapcutConnectsCount,
  verifiedCapcutSubscription,
  cachedGoogleHttpVerify,
  cachedMicrosoftHttpVerify,
  hasVerifiedGoogleLiveTab = false,
  hasVerifiedFacebookAuth,
  hasVerifiedTikTokAuth,
  cachedTikTokHttpVerify,
  hasVerifiedTwitterAuth,
  cachedTwitterHttpVerify,
  hasVerifiedInstagramAuth,
  cachedInstagramHttpVerify,
  hasVerifiedThreadsAuth,
  cachedThreadsHttpVerify,
  needsRowStatusPromotion,
  hasStaleChallengeNoteWhenLoggedIn,
  existingRowNote,
  hasFreshDecryptedPairs,
  needsBrowserAssignmentUpdate,
}) {
    const actualAccNorm = String(match.actualAccount || "").trim().toLowerCase();
    const rowAccNorm = String(row?.account || "").trim().toLowerCase();
    const isSelfAccountMatch = Boolean(
      match.resultCode === "account_mismatch" && actualAccNorm && rowAccNorm && actualAccNorm === rowAccNorm,
    );
    const nextSnap = {
      ...(curSnap || {}),
      v: 1,
      status: targetStatus,
      session_status: targetStatus,
      logged_in: Boolean(match.loggedIn),
      auth_state: match.loggedIn
        ? "authenticated"
        : targetStatus === "challenged"
          ? "challenged"
          : "not_authenticated",
      result_code: match.resultCode,
      checked_at: nowIso,
      last_synced_at: nowIso,
      source: `${source}:${svc.toLowerCase()}`,
      assigned_browser: code,
      actual_browser: code,
      mismatch: !isSelfAccountMatch && match.resultCode === "account_mismatch",
      profile_id: profileId || curSnap?.profile_id || null,
      evidence: fbForcedOverride?.evidence
        ? fbForcedOverride.evidence
        : gcpLiveRestriction?.evidence
          ? gcpLiveRestriction.evidence
          : match.loggedIn
            ? `${svc}:logged_in (${match.matchedNames.slice(0, 3).join(",")}) on #${code}`
            : !isSelfAccountMatch && match.resultCode === "account_mismatch" && match.actualAccount
              ? `${svc}:account_mismatch (${match.actualAccount} != ${row.account}) on #${code}`
              : `${svc}:not_logged_in on #${code}`,
    };
    if (fbForcedOverride?.restrictedServiceId) {
      nextSnap.restricted_service_id = String(fbForcedOverride.restrictedServiceId);
    } else if (gcpLiveRestriction) {
      nextSnap.restricted_service_id = "47";
      nextSnap.gcp_restriction_status = targetGcpStatus;
    }
    if (isLiveWindow) {
      nextSnap.live_cdp = true;
      nextSnap.debug_port = cleanDebugPort;
    } else {
      delete nextSnap.live_cdp;
      delete nextSnap.debug_port;
    }
    if (fbForcedOverride?.note) {
      nextSnap.note = fbForcedOverride.note;
    }
    if (match.loggedIn) {
      if (
        isGoogleFamilyService(svcLower) &&
        (rowStatusLower === "appeal" || rowStatusLower === "disable") &&
        (gmailRestriction54Lifted ||
          !rowRestrictionAppliesToService ||
          (isLiveWindow && hasVerifiedGoogleLiveTab && match.loggedIn))
      ) {
        nextSnap.appeal_restored = true;
      }
      const pwVerTs = Date.parse(String(curSnap?.password_verified_at || "")) || 0;
      const prevFailTs = Date.parse(String(curSnap?.checked_at || row?.stealth_checked_at || "")) || 0;
      const flaggedTs = Date.parse(String(curSnap?.password_reverify_flagged_at || "")) || 0;
      const hasExplicitWrongPwState =
        rowStatusLower === "incorrect_info" ||
        curSnap?.result_code === "wrong_password" ||
        curSnap?.specific_label === "wrong_password";
      const hasHistoricalWrongPwNote =
        /Wrong password on #|Mật khẩu không chính xác|Mật khẩu của bạn đã thay đổi|Your password was changed/i.test(existingRowNote);
      const hadUnverifiedPwFailure =
        (isGoogleFamilyService(svcLower) || isMicrosoftFamilyService(svcLower)) &&
        !fbForcedOverride &&
        ((hasExplicitWrongPwState && (!pwVerTs || (prevFailTs > 0 && pwVerTs < prevFailTs))) ||
          (!pwVerTs && hasHistoricalWrongPwNote));
      if (hadUnverifiedPwFailure) {
        nextSnap.password_reverify_needed = true;
        nextSnap.password_reverify_reason = "cookie_promoted_from_wrong_password";
        nextSnap.password_reverify_flagged_at = curSnap?.password_reverify_flagged_at || nowIso;
      } else if (curSnap?.password_reverify_needed && pwVerTs > 0 && pwVerTs >= flaggedTs) {
        delete nextSnap.password_reverify_needed;
        delete nextSnap.password_reverify_reason;
        delete nextSnap.password_reverify_flagged_at;
      }
      delete nextSnap.specific_label;
      delete nextSnap.specific_label_text;
      delete nextSnap.specific_category;
      delete nextSnap.checkpoint_url;
      delete nextSnap.checkpoint_282_sub_state;
      delete nextSnap.sms_quarantined;
      delete nextSnap.auto_unlock_exhausted;
      delete nextSnap.auto_unlock_exhausted_at;
      delete nextSnap.auto_unlock_exhausted_reason;
      delete nextSnap.exhausted_totp_secret;
      delete nextSnap.exhausted_with_password;
      delete nextSnap.cooldown_until;
      delete nextSnap.cooldown_tier;
      delete nextSnap.cooldown_hours;
      delete nextSnap.last_cooldown_reason;
      if (isGoogleFamilyService(svcLower)) {
        nextSnap.skip_web_reconcile = false;
        if (
          nextSnap.cockpit_auth_mode === "oauth_only_web_changed" ||
          nextSnap.cockpit_auth_mode === "web_challenged"
        ) {
          delete nextSnap.cockpit_auth_mode;
        }
      }
      nextSnap.note = isLiveWindow
        ? `Logged into ${svc} on #${code} (Live Window · Port ${cleanDebugPort})`
        : `Logged into ${svc} on #${code} (live session synced)`;
    } else if (
      targetStatus === "not_logged_in" &&
      /^(google_challenge|session_ambiguous|login_page|captcha_or_slider|NO_AUTH_SESSION_COOKIE)$/i.test(
        String(nextSnap.auto_unlock_exhausted_reason || nextSnap.result_code || ""),
      )
    ) {
      delete nextSnap.auto_unlock_exhausted;
      delete nextSnap.auto_unlock_exhausted_at;
      delete nextSnap.auto_unlock_exhausted_reason;
      if (nextSnap.specific_label === "auto_unlock_exhausted") {
        delete nextSnap.specific_label;
        delete nextSnap.specific_label_text;
      }
    }
    if (match.loggedIn) {
      if (String(nextSnap.session_token || "").includes("-auth-session=sso_")) {
        delete nextSnap.session_token;
      }
      if (!nextSnap.session_token || String(curSnap?.auth_state || "").toLowerCase() === "session_expired") {
        const svcMatcher = resolveServiceMatcher(svc);
        const rawCandidateList = Array.isArray(pairs) && pairs.some((c) => c && c.value) ? pairs : vaultEntryCookies;
        const candidateList = Array.isArray(rawCandidateList)
          ? rawCandidateList.filter((c) => {
              if (!c?.name || !c?.value || c.value === "disk_verified_sqlite") return false;
              if (!svcMatcher || typeof svcMatcher.match !== "function") return true;
              const d = String(c.domain || c.host_key || "").toLowerCase();
              return Boolean(svcMatcher.match(d, String(c.name || ""), c.value));
            })
          : null;
        const ck = Array.isArray(candidateList)
          ? candidateList.find(
              (c) =>
                c?.name &&
                c?.value &&
                String(c.value).length >= 6 &&
                (!isGoogleFamilyService(svcLower) ||
                  c.name === "SID" ||
                  c.name === "__Secure-1PSID" ||
                  c.name === "__Secure-3PSID" ||
                  c.name === "SAPISID" ||
                  c.name === "__Secure-1PAPISID" ||
                  c.name === "__Secure-3PAPISID" ||
                  c.name === "LSID"),
            ) || candidateList.find((c) => c?.name && c?.value && String(c.value).length >= 6)
          : null;
        if (ck) {
          nextSnap.session_token = `${ck.name}=${ck.value}`;
        }
      }
      if (aiUidSpec) {
        if (
          verifiedAiServerUid &&
          verifiedAiServerUid !== "nextauth_jwe_verified" &&
          verifiedAiServerUid !== "claude_api_organizations_verified"
        ) {
          nextSnap[aiUidSpec.key] = verifiedAiServerUid;
        }
        nextSnap.login_verified_at = curSnap?.login_verified_at || nowIso;
        nextSnap.login_verified_method = curSnap?.login_verified_method || verifiedAiMethod || "session_cookie_verified";
        if (svcLower === "elevenlabs" && verifiedElevenLabsOnboarding === true) {
          nextSnap.is_onboarding_completed = true;
        }
        if (
          svcLower === "elevenlabs" &&
          match.firebaseRefreshToken &&
          (!match.accountEmail || !row?.account || areComparableEmailsEqual(match.accountEmail, row.account))
        ) {
          nextSnap.firebase_refresh_token = match.firebaseRefreshToken;
        } else if (
          svcLower === "elevenlabs" &&
          row?.account &&
          ((match.accountEmail && !areComparableEmailsEqual(match.accountEmail, row.account)) ||
            (curSnap?.verified_email && !areComparableEmailsEqual(curSnap.verified_email, row.account)))
        ) {
          delete nextSnap.firebase_refresh_token;
          delete nextSnap.elevenlabs_email_verified;
          delete nextSnap.elevenlabs_verified_at;
          delete nextSnap.verified_email;
        }
      }
      if (svcLower === "capcut" && Number.isFinite(verifiedCapcutConnectsCount)) {
        nextSnap.passport_connects_count = verifiedCapcutConnectsCount;
        if (verifiedCapcutConnectsCount === 0) {
          delete nextSnap.verified_mail_google;
          delete nextSnap.google_oauth_verified;
        }
      }
      if (svcLower === "capcut" && verifiedCapcutSubscription && typeof verifiedCapcutSubscription === "object") {
        nextSnap.is_vip = Boolean(verifiedCapcutSubscription.isVip);
        nextSnap.vip_source = Number(verifiedCapcutSubscription.vipSource || 0);
        nextSnap.has_team_pro = Boolean(verifiedCapcutSubscription.hasTeamPro);
        if (verifiedCapcutSubscription.probeSource) {
          nextSnap.capcut_probe_source = verifiedCapcutSubscription.probeSource;
        }
        if (verifiedCapcutSubscription.spaceId) {
          nextSnap.capcut_space_id = String(verifiedCapcutSubscription.spaceId);
        }
        if (verifiedCapcutSubscription.teamExpiresAt) {
          nextSnap.team_expires_at = verifiedCapcutSubscription.teamExpiresAt;
          nextSnap.capcut_team_expires_at = verifiedCapcutSubscription.teamExpiresAt;
        }
      }
      if (isGoogleFamilyService(svcLower)) {
        nextSnap.gmail_session_ready = true;
        nextSnap.login_verified_at = curSnap?.login_verified_at || nowIso;
        nextSnap.login_verified_method = "google_list_accounts_http";
        delete nextSnap.actual_session_account;
        if (Array.isArray(cachedGoogleHttpVerify?.verifiedEmails) && cachedGoogleHttpVerify.verifiedEmails.length > 0) {
          nextSnap.verified_google_email = cachedGoogleHttpVerify.verifiedEmails[0];
        }
        const rawGoogleSource = Array.isArray(pairs) && pairs.some((c) => c && c.value) ? pairs : vaultEntryCookies;
        if (Array.isArray(rawGoogleSource) && rawGoogleSource.length > 0) {
          const mailMap = new Map();
          for (const c of rawGoogleSource) {
            const d = String(c?.domain || c?.host_key || "").toLowerCase();
            if ((d === ".google.com" || d === "google.com") && c?.name && c?.value && c.value !== "disk_verified_sqlite") {
              mailMap.set(c.name, c.value);
            }
          }
          for (const c of rawGoogleSource) {
            const d = String(c?.domain || c?.host_key || "").toLowerCase();
            if (d.includes("mail.google.com") && c?.name && c?.value && c.value !== "disk_verified_sqlite") {
              mailMap.set(c.name, c.value);
            }
          }
          if ((mailMap.has("SID") || mailMap.has("__Secure-1PSID")) && (mailMap.has("OSID") || mailMap.has("__Secure-OSID"))) {
            nextSnap.gmail_cookie_header = [...mailMap.entries()].map(([k, v]) => `${k}=${v}`).join("; ");
          }
        }
      } else if (isMicrosoftFamilyService(svcLower)) {
        nextSnap.login_verified_at = curSnap?.login_verified_at || nowIso;
        nextSnap.login_verified_method = "microsoft_login_srf_http";
        delete nextSnap.actual_session_account;
        if (Array.isArray(cachedMicrosoftHttpVerify?.verifiedEmails) && cachedMicrosoftHttpVerify.verifiedEmails.length > 0) {
          const verifiedMsEmail = String(cachedMicrosoftHttpVerify.verifiedEmails[0] || "").trim().toLowerCase();
          const curSharedPrim = String(curSnap?.shared_microsoft_credential_primary || "").trim().toLowerCase();
          const curGraphAcct = String(curSnap?.ms_graph_verified_account || "").trim().toLowerCase();
          const isForeignStandaloneRow =
            Boolean(verifiedMsEmail) &&
            String(row?.account || "").trim().toLowerCase() !== verifiedMsEmail &&
            (Boolean(curSnap?.independent_service_alias === true && !curSnap?.ms_graph_refresh_token) ||
              (curSharedPrim && curSharedPrim !== verifiedMsEmail) ||
              (curGraphAcct && curGraphAcct !== verifiedMsEmail) ||
              (curSnap?.standalone_microsoft_account === true &&
                (!curSharedPrim || curSharedPrim !== verifiedMsEmail)));
          if (!isForeignStandaloneRow) {
            nextSnap.verified_microsoft_email = cachedMicrosoftHttpVerify.verifiedEmails[0];
          }
        }
      } else if (svcLower === "facebook" && hasVerifiedFacebookAuth) {
        nextSnap.login_verified_at = curSnap?.login_verified_at || nowIso;
        nextSnap.login_verified_method = "facebook_me_http";
        delete nextSnap.actual_session_account;
      } else if (svcLower === "tiktok" && hasVerifiedTikTokAuth) {
        nextSnap.login_verified_at = curSnap?.login_verified_at || nowIso;
        nextSnap.login_verified_method = "tiktok_passport_account_info_http";
        delete nextSnap.actual_session_account;
        if (cachedTikTokHttpVerify?.tiktokUserId) {
          nextSnap.tiktok_user_id = cachedTikTokHttpVerify.tiktokUserId;
        }
        if (cachedTikTokHttpVerify?.tiktokUsername) {
          nextSnap.tiktok_username = cachedTikTokHttpVerify.tiktokUsername;
        }
      } else if (isTwitterFamilyService(svcLower) && hasVerifiedTwitterAuth) {
        nextSnap.login_verified_at = curSnap?.login_verified_at || nowIso;
        nextSnap.login_verified_method = "twitter_account_settings_http";
        delete nextSnap.actual_session_account;
        if (cachedTwitterHttpVerify?.twitterScreenName) {
          nextSnap.twitter_screen_name = cachedTwitterHttpVerify.twitterScreenName;
        }
      } else if (svcLower === "instagram" && hasVerifiedInstagramAuth) {
        nextSnap.login_verified_at = curSnap?.login_verified_at || nowIso;
        nextSnap.login_verified_method = "instagram_accounts_edit_http";
        delete nextSnap.actual_session_account;
        if (cachedInstagramHttpVerify?.instagramUserId) {
          nextSnap.instagram_user_id = cachedInstagramHttpVerify.instagramUserId;
        }
        if (cachedInstagramHttpVerify?.instagramUsername) {
          nextSnap.instagram_username = cachedInstagramHttpVerify.instagramUsername;
        }
        if (cachedInstagramHttpVerify?.instagramFullName) {
          nextSnap.instagram_full_name = cachedInstagramHttpVerify.instagramFullName;
        }
      } else if (svcLower === "threads" && hasVerifiedThreadsAuth) {
        nextSnap.login_verified_at = curSnap?.login_verified_at || nowIso;
        nextSnap.login_verified_method = "threads_session_http";
        delete nextSnap.actual_session_account;
        if (cachedThreadsHttpVerify?.threadsUserId) {
          nextSnap.threads_user_id = cachedThreadsHttpVerify.threadsUserId;
        }
        if (cachedThreadsHttpVerify?.threadsUsername) {
          nextSnap.threads_username = cachedThreadsHttpVerify.threadsUsername;
        }
      }
      nextSnap.auth_state = "authenticated";
      nextSnap.logged_in = true;
      nextSnap.session_status = "logged_in";
      if (
        nextSnap.capcut_workspace &&
        typeof nextSnap.capcut_workspace === "object" &&
        /\/(signup|login|forget-password|reset-password)\b/i.test(String(nextSnap.capcut_workspace.workspaceUrl || ""))
      ) {
        nextSnap.capcut_workspace = {
          ...nextSnap.capcut_workspace,
          workspaceUrl: "https://www.capcut.com/my-edit",
        };
      }
      if (String(nextSnap.api_key_detail || "").includes("verified session / API key active")) {
        delete nextSnap.api_key_status;
        delete nextSnap.api_key_code;
        delete nextSnap.api_key_detail;
        delete nextSnap.api_key_checked_at;
      }
    } else {
      nextSnap.logged_in = false;
      nextSnap.session_status = targetStatus;
      if (match.resultCode === "account_mismatch" && svcLower === "elevenlabs") {
        delete nextSnap.firebase_refresh_token;
        delete nextSnap.elevenlabs_email_verified;
      }
      nextSnap.auth_state =
        fbForcedOverride?.banned || match.resultCode === "account_disabled_banned"
          ? "disabled"
          : "session_expired";
      if (svcLower === "elevenlabs" && verifiedElevenLabsOnboarding === false) {
        nextSnap.is_onboarding_completed = false;
      }
      delete nextSnap.login_verified_at;
      delete nextSnap.login_verified_method;
      delete nextSnap.session_token;
      delete nextSnap.api_key_status;
      delete nextSnap.api_key_code;
      delete nextSnap.api_key_detail;
      if (isGoogleFamilyService(svcLower)) {
        delete nextSnap.gmail_session_ready;
        delete nextSnap.verified_google_email;
      }
      if (match.resultCode === "account_mismatch") {
        if (match.actualAccount) {
          nextSnap.actual_session_account = match.actualAccount;
        } else {
          delete nextSnap.actual_session_account;
        }
        // Preserve the row's own bound AI UID on account_mismatch (never overwrite or wipe it from
        // an overflowed Google/ChatGPT SSO cookie) while clearing any distinct legacy openai_user_id.
        if (aiUidSpec?.key && curSnap?.[aiUidSpec.key]) {
          nextSnap[aiUidSpec.key] = curSnap[aiUidSpec.key];
        } else if (aiUidSpec?.key) {
          delete nextSnap[aiUidSpec.key];
        }
        if (curSnap?.oai_user_id && nextSnap.openai_user_id && nextSnap.openai_user_id !== curSnap.oai_user_id) {
          delete nextSnap.openai_user_id;
        }
      } else {
        delete nextSnap.actual_session_account;
        if (aiUidSpec?.key) delete nextSnap[aiUidSpec.key];
      }
      const hasTotpSecretMismatchLock =
        isGoogleFamilyService(svcLower) &&
        fbForcedOverride?.resultCode !== "checkpoint_qr" &&
        fbForcedOverride?.resultCode !== "account_disabled" &&
        fbForcedOverride?.resultCode !== "phone_sms_required" &&
        (row.status === "wrong_2fa" ||
          curSnap?.auto_unlock_exhausted_reason === "totp_secret_mismatch" ||
          curSnap?.result_code === "totp_secret_mismatch" ||
          curSnap?.specific_label === "totp_secret_mismatch" ||
          Boolean(curSnap?.exhausted_totp_secret));
      if (fbForcedOverride?.resultCode === "checkpoint_qr") {
        delete nextSnap.exhausted_totp_secret;
        delete nextSnap.auto_unlock_exhausted_reason;
        nextSnap.status = "quarantined_sms";
        nextSnap.session_status = "quarantined_sms";
        nextSnap.specific_label = "checkpoint_qr";
        nextSnap.specific_label_text = "📷 Checkpoint QR (Quét mã QR điện thoại)";
        nextSnap.specific_category = "platform_checkpoint";
      } else if (hasTotpSecretMismatchLock) {
        nextSnap.status = "challenged";
        nextSnap.session_status = "challenged";
        nextSnap.result_code = "totp_secret_mismatch";
        nextSnap.specific_label = "totp_secret_mismatch";
        nextSnap.specific_label_text = "🔐 Sai/Lệch 2FA Secret (Incorrect 2FA)";
        nextSnap.specific_category = "dead_permanent";
        nextSnap.note =
          curSnap?.note && /lệch.*2fa|sai.*2fa|totp_secret_mismatch/i.test(String(curSnap.note))
            ? curSnap.note
            : "Sai/Lệch mã 2FA Secret (Google từ chối mã TOTP 2FA hiện tại)";
      } else if (!curSnap?.auto_unlock_exhausted && !curSnap?.sms_quarantined && targetStatus !== "challenged") {
        delete nextSnap.sms_quarantined;
        delete nextSnap.specific_label;
        delete nextSnap.specific_label_text;
        delete nextSnap.specific_category;
      }
      if (!hasTotpSecretMismatchLock && !fbForcedOverride?.note && !curSnap?.auto_unlock_exhausted && !curSnap?.sms_quarantined) {
        nextSnap.note =
          !isSelfAccountMatch && match.resultCode === "account_mismatch" && match.actualAccount
            ? `Not logged into ${svc} on #${code} (account_mismatch: session belongs to ${match.actualAccount})`
            : `Not logged into ${svc} on #${code} (${match.resultCode || "login_page"})`;
      }
    }

    const patchBody = {
      stealth_snapshot: nextSnap,
      stealth_checked_at: nowIso,
      ...(targetMailCloud ? { mail_cloud: targetMailCloud } : {}),
    };
    if (
      !match.loggedIn &&
      ((fbForcedOverride?.banned && !fbForcedOverride?.appealSubmitted) ||
        fbForcedOverride?.expired ||
        (match.resultCode === "account_mismatch" && !isSelfAccountMatch)) &&
      Array.isArray(row.stealth_cookies) &&
      row.stealth_cookies.length > 0
    ) {
      patchBody.stealth_cookies = [];
    }
    if (
      !match.loggedIn &&
      nextSnap.result_code === "totp_secret_mismatch" &&
      row.status !== "disable" &&
      row.status !== "banned" &&
      row.status !== "appeal"
    ) {
      patchBody.status = "wrong_2fa";
    } else if (
      fbForcedOverride?.rowStatus &&
      !(
        row.status === "check_phone" &&
        fbForcedOverride.rowStatus === "error" &&
        (isMicrosoftFamilyService(svcLower) ||
          String(curSnap?.result_code || "").toLowerCase() === "phone_sms_required" ||
          String(curSnap?.auto_unlock_exhausted_reason || "").toLowerCase() === "phone_sms_required")
      ) &&
      (fbForcedOverride.rowStatus === "appeal"
        ? row.status !== "appeal"
        : (fbForcedOverride.appealRejected === true && row.status === "appeal") ||
          (row.status !== "disable" && row.status !== "banned" && row.status !== "appeal"))
    ) {
      const hasExistingAppealEvidence =
        !fbForcedOverride?.appealRejected &&
        (Boolean(fbForcedOverride?.appealSubmitted || fbForcedOverride?.rowStatus === "appeal") ||
          Boolean(curSnap?.appeal_submitted || curSnap?.appeal_reference) ||
          /📋 Hồ sơ kháng nghị|Ref:\s*(TS-|ANTHR-|OAI-)/i.test(String(row.note || "")));
      if (fbForcedOverride.appealRejected === true) {
        patchBody.status = "disable";
        nextSnap.appeal_submitted = false;
        nextSnap.appeal_rejected = true;
        nextSnap.result_code = "appeal_rejected";
        nextSnap.specific_label = "appeal_rejected";
        nextSnap.specific_label_text = "❌ Kháng nghị bị từ chối (Appeal Rejected)";
        nextSnap.specific_category = "hard_challenge";
        if (fbForcedOverride.tsReference) {
          nextSnap.appeal_reference = fbForcedOverride.tsReference;
        }
      } else if (fbForcedOverride.rowStatus === "appeal" || (fbForcedOverride.rowStatus === "disable" && hasExistingAppealEvidence)) {
        patchBody.status = "appeal";
        nextSnap.appeal_submitted = true;
        nextSnap.result_code =
          fbForcedOverride.resultCode === "disabled_appeal_submitted"
            ? "disabled_appeal_submitted"
            : "appeal_submitted";
        nextSnap.specific_label = "disabled_appeal_submitted";
        nextSnap.specific_label_text = "⏳ Đã gửi đơn kháng nghị (Appeal Submitted)";
        nextSnap.specific_category = "hard_challenge";
        if (fbForcedOverride.tsReference) {
          nextSnap.appeal_reference = fbForcedOverride.tsReference;
        }
        if (fbForcedOverride.appealCreatedAt) {
          nextSnap.appeal_submitted_at = fbForcedOverride.appealCreatedAt;
        }
      } else {
        patchBody.status = fbForcedOverride.rowStatus;
      }
      if (fbForcedOverride.resultCode === "checkpoint_qr") {
        patchBody.mail_checking = "❌ Skipped";
        const nowVn = new Date(Date.now() + 7 * 3600_000);
        const dd = String(nowVn.getUTCDate()).padStart(2, "0");
        const mm = String(nowVn.getUTCMonth() + 1).padStart(2, "0");
        const yy = String(nowVn.getUTCFullYear()).slice(-2);
        const existingNoteStr = String(row.note || "").trim();
        if (/(?:💎|\bPlan\b)/i.test(existingNoteStr)) {
          const keptLines = existingNoteStr
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(
              (l) =>
                Boolean(l) &&
                !/Checkpoint Phone|\[CHỜ QUÉT QR\]|Lệch mã 2FA Secret|Sai\/Lệch mã 2FA Secret|\[TẠM BỎ QUA|^📅\s*\d{2}\/\d{2}\/\d{2}$/i.test(l),
            );
          patchBody.note = [...keptLines, `📅 ${dd}/${mm}/${yy}`, "✍️ 📷 [CHỜ QUÉT QR] Tài khoản dính Checkpoint QR điện thoại (/challenge/iap/qrcode)"].join("\n");
        } else {
          patchBody.note = `${dd}/${mm}/${yy} : 📷 [CHỜ QUÉT QR] Tài khoản dính Checkpoint QR điện thoại (/challenge/iap/qrcode)`;
        }
      }
    } else if (needsRowStatusPromotion && !hasPlanDowngradeErrorLock(row, svcLower) && row.status !== "active") {
      patchBody.status = "active";
      if (String(row.mail_checking || "").trim() === "❌ Skipped") {
        const isMailService = new Set([
          "gmail", "google mail", "googlemail", "gmail edu",
          "outlook", "hotmail", "live", "msn", "yahoo", "icloud",
          "proton", "zoho", "yandex", "gmx", "aol", "fastmail",
          "mail.com", "tutanota", "infi mail", "infix mail", "mail",
        ]).has(svcLower);
        patchBody.mail_checking =
          isMailService && match.resultCode === "inbox_ok" ? "✅ Checked" : null;
      }
    } else if (String(row.mail_checking || "").trim() === "❌ Skipped") {
      const isMailService = new Set([
        "gmail", "google mail", "googlemail", "gmail edu",
        "outlook", "hotmail", "live", "msn", "yahoo", "icloud",
        "proton", "zoho", "yandex", "gmx", "aol", "fastmail",
        "mail.com", "tutanota", "infi mail", "infix mail", "mail",
      ]).has(svcLower);
      if (!isMailService || (nextSnap?.status === "logged_in" && row.status === "active")) {
        patchBody.mail_checking =
          isMailService && match.resultCode === "inbox_ok" ? "✅ Checked" : null;
      }
    }
    if (
      hasStaleChallengeNoteWhenLoggedIn ||
      (curSnap?.password_reverify_needed && !nextSnap.password_reverify_needed) ||
      (!nextSnap.password_reverify_needed &&
        /Wrong password on #|Mật khẩu không chính xác|Mật khẩu của bạn đã thay đổi|Your password was changed/i.test(
          existingRowNote,
        ) &&
        Date.parse(String(nextSnap?.password_verified_at || curSnap?.password_verified_at || "")) > 0)
    ) {
      const keptLines = existingRowNote
        .split(/\r?\n/)
        .map((l) =>
          l
            .trim()
            .replace(
              /^(?:✍️\s*)?(?:\d{2}\/\d{2}\/\d{2}\s*:\s*)?(?:❌\s*)?Google:\s*(?:Mật khẩu không chính xác|Mật khẩu của bạn đã thay đổi[^(\n]*|Your password was changed[^(\n]*)\s*\(Wrong password on #\d+\)\s*/i,
              "",
            )
            .trim(),
        )
        .filter(
          (l) =>
            Boolean(l) &&
            !/(?:Checkpoint Phone|\[CHỜ QUÉT QR\]|\/challenge\/iap|Lệch mã 2FA Secret|Sai\/Lệch mã 2FA Secret|\[TẠM BỎ QUA|\[CHỜ SIM OTP|Wrong password on #|Mật khẩu của bạn đã thay đổi|Your password was changed|Mật khẩu không chính xác|Lệch tài khoản Outlook trên #|Microsoft identity \/ recovery verification required|Cookie sống nhưng mật khẩu DB chưa xác minh lại|^📅\s*\d{2}\/\d{2}\/\d{2}$)/i.test(
              l,
            ),
        );
      if (nextSnap.password_reverify_needed) {
        keptLines.unshift("⚠️ Cookie sống nhưng mật khẩu DB chưa xác minh lại — cần kiểm tra/đổi pass");
      }
      patchBody.note = keptLines.join("\n");
    }

    const isGoogleCloakRow = isGoogleFamilyService(svc);
    const isTelemetryOnlyMailRow = isMicrosoftFamilyService(svc);
    if (isTelemetryOnlyMailRow && Array.isArray(row.stealth_cookies) && row.stealth_cookies.length > 0) {
      // Read-Only Telemetry Metadata: CloakBrowser SQLite / MS Graph is SSOT for Outlook/Hotmail cookies.
      patchBody.stealth_cookies = null;
    }
    const rowHasPlaceholderCookies =
      Array.isArray(row.stealth_cookies) &&
      row.stealth_cookies.some((c) => !c?.value || c.value === "disk_verified_sqlite");
    const rowHasGoogleCcTld =
      isGoogleCloakRow &&
      Array.isArray(row.stealth_cookies) &&
      row.stealth_cookies.some((c) => {
        const d = String(c?.domain || "").trim().toLowerCase().replace(/^\./, "");
        return d.includes("google.") && d !== "google.com" && !d.endsWith(".google.com");
      });
    const claudeMissingCfClearance = Boolean(
      svcLower === "claude" &&
        (match.loggedIn || fbForcedOverride?.appealSubmitted) &&
        Array.isArray(pairs) &&
        pairs.some((c) => c?.name === "cf_clearance" && c?.value && /claude\.ai/i.test(String(c?.domain || c?.host_key || ""))) &&
        !(Array.isArray(row.stealth_cookies) && row.stealth_cookies.some((c) => c?.name === "cf_clearance" && c?.value)),
    );
    const fbMissingValidSessionCookies = Boolean(
      svcLower === "facebook" &&
        match.loggedIn &&
        !(
          Array.isArray(row.stealth_cookies) &&
          row.stealth_cookies.some((c) => c?.name === "c_user" && /^\d{6,20}$/.test(String(c?.value || "").trim())) &&
          row.stealth_cookies.some(
            (c) =>
              c?.name === "xs" &&
              String(c?.value || "").trim().length > 15 &&
              !/(HealedSession|1730498000|1730499200|disk_verified_sqlite|aymh_|^deleted$)/i.test(String(c?.value || "")),
          )
        ),
    );
    if (
      (match.loggedIn || (svcLower === "claude" && fbForcedOverride?.appealSubmitted)) &&
      (!Array.isArray(row.stealth_cookies) ||
        row.stealth_cookies.length === 0 ||
        rowHasPlaceholderCookies ||
        rowHasGoogleCcTld ||
        claudeMissingCfClearance ||
        fbMissingValidSessionCookies ||
        hasFreshDecryptedPairs ||
        isTelemetryOnlyMailRow)
    ) {
      const matcher = resolveServiceMatcher(svc);
      const candidateCookies =
        Array.isArray(pairs) && pairs.some((c) => c && c.value && c.value !== "disk_verified_sqlite")
          ? pairs
          : Array.isArray(vaultEntryCookies) &&
              vaultEntryCookies.some((c) => c && c.value && c.value !== "disk_verified_sqlite")
            ? vaultEntryCookies
            : null;
      if (matcher && Array.isArray(candidateCookies) && candidateCookies.length > 0) {
        const domainCookies = candidateCookies.filter((c) => {
          if (!c || !c.value || c.value === "disk_verified_sqlite") return false;
          const d = String(c.domain || c.host_key || "").toLowerCase();
          if (Array.isArray(matcher.domains)) {
            return matcher.domains.some((dom) => d.includes(dom));
          }
          if (typeof matcher.match === "function") {
            return Boolean(matcher.match(d, String(c.name || "")));
          }
          return false;
        });
        if (domainCookies.length > 0) {
          if (isTelemetryOnlyMailRow) {
            nextSnap.cookie_telemetry = buildMailCookieTelemetryMetadata(domainCookies, svc);
            delete nextSnap.mail_cookies;
            delete nextSnap.service_cookies;
          } else {
            if (isGoogleCloakRow) {
              nextSnap.cookie_telemetry = buildMailCookieTelemetryMetadata(domainCookies, svc);
              delete nextSnap.mail_cookies;
              delete nextSnap.service_cookies;
            }
            patchBody.stealth_cookies = domainCookies.map(sanitizePlaywrightCookieForVault);
          }
        }
      }
    }

    // If user solved challenge / logged in manually on P0003, promote row status back to active
    if (needsRowStatusPromotion && !hasPlanDowngradeErrorLock(row, svcLower)) {
      patchBody.status = "active";
    }
    if (needsBrowserAssignmentUpdate) {
      patchBody.browser = code;
    }
    if (svcLower === "facebook" && row?.fb_dob) {
      const rawDob = String(row.fb_dob).trim();
      const normDob = normalizeFacebookDobToDdMmYyyy(rawDob);
      if (normDob && normDob !== rawDob) {
        patchBody.fb_dob = normDob;
      }
    }

    if (match.loggedIn) {
      if (!String(row?.service_uid || "").trim()) {
        const fbCUser =
          svcLower === "facebook"
            ? String(
                (Array.isArray(pairs) ? pairs : row?.stealth_cookies || []).find((c) => c?.name === "c_user" && c?.value)
                  ?.value || (/^\d{6,25}$/.test(String(row?.account || "").trim()) ? String(row.account).trim() : ""),
              ).trim()
            : "";
        const igUidVal =
          svcLower === "instagram"
            ? String(
                cachedInstagramHttpVerify?.instagramUserId ||
                  nextSnap?.instagram_user_id ||
                  nextSnap?.ds_user_id ||
                  "",
              ).trim()
            : "";
        const thUidVal =
          svcLower === "threads"
            ? String(
                cachedThreadsHttpVerify?.threadsUserId ||
                  nextSnap?.threads_user_id ||
                  nextSnap?.ds_user_id ||
                  "",
              ).trim()
            : "";
        const ttUidVal =
          svcLower === "tiktok"
            ? String(cachedTikTokHttpVerify?.tiktokUserId || nextSnap?.tiktok_user_id || "").trim()
            : "";
        const aiUidVal =
          verifiedAiServerUid &&
          !/^(nextauth_jwe_verified|claude_api_organizations_verified)$/i.test(String(verifiedAiServerUid))
            ? String(verifiedAiServerUid).trim()
            : "";
        const inferredUid = fbCUser || igUidVal || thUidVal || ttUidVal || aiUidVal;
        if (inferredUid) patchBody.service_uid = inferredUid;
      }
      if (!String(row?.fb_display_name || "").trim()) {
        const inferredName = String(
          cachedInstagramHttpVerify?.instagramFullName ||
            nextSnap?.instagram_full_name ||
            nextSnap?.full_name ||
            "",
        ).trim();
        if (inferredName) patchBody.fb_display_name = inferredName;
      }
      if (svcLower === "tiktok" && !String(row?.tt_username || "").trim()) {
        const inferredTtUser = String(
          cachedTikTokHttpVerify?.tiktokUsername || nextSnap?.tiktok_username || "",
        ).trim();
        if (inferredTtUser) patchBody.tt_username = inferredTtUser;
      }
      // Never overwrite Gmail / Google One (or aged/partner-sourced mail) creation date with DB import `created_at`
      const isGoogleOrPartnerMail =
        svcLower === "gmail" ||
        svcLower === "google one" ||
        /gmail|c[oổ]|201x|20[0-2]\d|partner|bot tele/i.test(
          `${row?.mail_product_name || ""} ${row?.product_package || ""} ${row?.product_partner || ""}`,
        );
      if (!isGoogleOrPartnerMail && !String(row?.mail_create_date || "").trim() && row?.created_at) {
        const ts = Date.parse(String(row.created_at));
        if (Number.isFinite(ts)) {
          const vn = new Date(ts + 7 * 3600_000);
          const dd = String(vn.getUTCDate()).padStart(2, "0");
          const mm = String(vn.getUTCMonth() + 1).padStart(2, "0");
          const yy = String(vn.getUTCFullYear()).slice(-2);
          patchBody.mail_create_date = `${dd}/${mm}/${yy}`;
        }
      }
    }

    const effectiveStatusLower = String(patchBody.status || rowStatusLower || "").trim().toLowerCase();
    const rowPwStr = String(row?.password || "").trim();
    const rowHasStandardizedPassword =
      svcLower === "chatgpt"
        ? /^open[A-Za-z0-9]{2}@22222$/.test(rowPwStr)
        : /^open[A-Z]{2}@2$/.test(rowPwStr);
    const hasTerminalStandardizationStatus = new Set([
      "disable",
      "banned",
      "checkpoint_282",
      "wrong_2fa",
      "appeal",
      "suspended",
      "checkpoint_qr",
    ]).has(effectiveStatusLower);
    if (
      "needs_password_standardization" in nextSnap &&
      (rowHasStandardizedPassword || hasTerminalStandardizationStatus)
    ) {
      delete nextSnap.needs_password_standardization;
    }

  return { nextSnap, patchBody };
}

/**
 * Normalizes unambiguous Facebook DoB strings (`YYYY-MM-DD`, `M/D/YYYY` with D>12,
 * `D/M/YYYY` with D>12 or D=M, and unambiguous 2-digit years) into `DD/MM/YYYY`.
 * Ambiguous `<=12 / <=12` dates with differing numbers (e.g. `1/11/92`) are preserved untouched.
 */
function normalizeFacebookDobToDdMmYyyy(rawDob = "") {
  const trim = String(rawDob ?? "").trim();
  if (!trim) return "";
  if (/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/(19|20)[0-9]{2}$/.test(trim)) {
    return trim;
  }

  let year = 0;
  let month = 0;
  let day = 0;

  const isoMatch = /^((?:19|20)[0-9]{2})[-/.](0?[1-9]|1[0-2])[-/.](0?[1-9]|[12][0-9]|3[01])$/.exec(trim);
  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else {
    const m4 = /^([0-9]{1,2})[-/.]([0-9]{1,2})[-/.]((?:19|20)[0-9]{2})$/.exec(trim);
    const m2 = !m4 ? /^([0-9]{1,2})[-/.]([0-9]{1,2})[-/.]([0-9]{2})$/.exec(trim) : null;
    const parts = m4 || m2;
    if (!parts) return trim;

    const p1 = Number(parts[1]);
    const p2 = Number(parts[2]);
    if (m4) {
      year = Number(parts[3]);
    } else {
      const yy = Number(parts[3]);
      if (yy >= 30) year = 1900 + yy;
      else if (yy <= 12) year = 2000 + yy;
      else return trim;
    }

    if (p1 >= 13 && p1 <= 31 && p2 >= 1 && p2 <= 12) {
      day = p1;
      month = p2;
    } else if (p1 >= 1 && p1 <= 12 && p2 >= 13 && p2 <= 31) {
      day = p2;
      month = p1;
    } else if (p1 >= 1 && p1 <= 12 && p1 === p2) {
      day = p1;
      month = p2;
    } else {
      return trim;
    }
  }

  const maxDay =
    month === 2
      ? year % 400 === 0 || (year % 4 === 0 && year % 100 !== 0)
        ? 29
        : 28
      : [4, 6, 9, 11].includes(month)
        ? 30
        : 31;
  if (day < 1 || day > maxDay) return trim;

  return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${String(year)}`;
}

const FB_ABOUT_MONTH_MAP = {
  january: 1, jan: 1,
  february: 2, feb: 2,
  march: 3, mar: 3,
  april: 4, apr: 4,
  may: 5,
  june: 6, jun: 6,
  july: 7, jul: 7,
  august: 8, aug: 8,
  september: 9, sep: 9, sept: 9,
  october: 10, oct: 10,
  november: 11, nov: 11,
  december: 12, dec: 12,
};

/**
 * Extracts a canonical `DD/MM/YYYY` birthday from rendered Facebook `/me/about_contact_and_basic_info`
 * innerText in either English or Vietnamese (e.g. `['Thông tin cơ bản', '7 tháng 11', 'Ngày sinh', '1995']`
 * or `'November 7, 1995'`). Returns `""` when year or day/month cannot be confirmed unambiguously.
 */
function extractFacebookBirthdayFromAboutText(rawText = "") {
  const lines = String(rawText ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return "";

  const basicIdx = lines.findIndex((l) => /^(?:Thông tin cơ bản|Basic info|Basic information)$/i.test(l));
  const windowLines = basicIdx >= 0 ? lines.slice(basicIdx, basicIdx + 18) : lines;
  const joined = windowLines.join("\n");

  // Single-line full date: "November 7, 1995", "7 November 1995", "7 tháng 11, 1995", "7 tháng 11 năm 1995"
  let day = 0;
  let month = 0;
  let year = 0;

  const viFull = /(\d{1,2})\s+tháng\s+(\d{1,2})(?:\s*,?\s*|\s+năm\s+)((?:19|20)\d{2})/i.exec(joined);
  const enMonthFirstFull =
    /\b(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*|\s+)((?:19|20)\d{2})\b/i.exec(
      joined,
    );
  const enDayFirstFull =
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)\.?(?:\s*,?\s*|\s+)((?:19|20)\d{2})\b/i.exec(
      joined,
    );

  if (viFull) {
    day = Number(viFull[1]);
    month = Number(viFull[2]);
    year = Number(viFull[3]);
  } else if (enMonthFirstFull) {
    month = FB_ABOUT_MONTH_MAP[enMonthFirstFull[1].toLowerCase()] || 0;
    day = Number(enMonthFirstFull[2]);
    year = Number(enMonthFirstFull[3]);
  } else if (enDayFirstFull) {
    day = Number(enDayFirstFull[1]);
    month = FB_ABOUT_MONTH_MAP[enDayFirstFull[2].toLowerCase()] || 0;
    year = Number(enDayFirstFull[3]);
  } else {
    // Multi-line Facebook layout: "7 tháng 11" + "Ngày sinh" + "1995" (or "November 7" + "Birthday" + "1995")
    for (let i = 0; i < windowLines.length; i++) {
      const l = windowLines[i];
      const viDm = /^(\d{1,2})\s+tháng\s+(\d{1,2})$/i.exec(l);
      const enMd =
        /^(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)\.?\s+(\d{1,2})(?:st|nd|rd|th)?$/i.exec(
          l,
        );
      const enDm =
        /^(\d{1,2})(?:st|nd|rd|th)?\s+(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sep|sept|october|oct|november|nov|december|dec)\.?$/i.exec(
          l,
        );
      if (!viDm && !enMd && !enDm) continue;
      if (viDm) {
        day = Number(viDm[1]);
        month = Number(viDm[2]);
      } else if (enMd) {
        month = FB_ABOUT_MONTH_MAP[enMd[1].toLowerCase()] || 0;
        day = Number(enMd[2]);
      } else if (enDm) {
        day = Number(enDm[1]);
        month = FB_ABOUT_MONTH_MAP[enDm[2].toLowerCase()] || 0;
      }
      const lookahead = windowLines.slice(i + 1, i + 5);
      const yrLine = lookahead.find((x) => /^(19|20)\d{2}$/.test(x));
      if (yrLine) {
        year = Number(yrLine);
        break;
      }
      day = 0;
      month = 0;
    }
  }

  if (!year || !month || !day) return "";
  return normalizeFacebookDobToDdMmYyyy(`${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`);
}

const FORWARDING_SNAPSHOT_PRESERVE_KEYS = [
  "forwarding_mode",
  "forwarding_verified_server_side",
  "forwarding_enabled",
  "forwarding_target",
  "forwarding_domain",
  "forwarding_status",
  "forwarding_method",
  "forwarding_rule_id",
  "forwarding_rule_source",
  "owa_rule_verified_at",
  "forwarding_updated_at",
  "forwarding_verified_e2e_at",
  "infi_forwarding_hub",
  "fallback_infi_mail",
  "anti_spam_filter_enabled",
  "anti_spam_filter_sentinel",
  "google_recovery_email_verified",
  "google_recovery_email_verified_at",
  "verified_mail_recover",
  "verified_recovery_email",
  "mail_recover_verified_at",
  "mail_recover_verified_on_provider",
  "ms_graph_refresh_token",
  "recovery_email_policy_unavailable",
  "recovery_email_policy_checked_at",
  "app_password",
  "imap_app_password",
  "app_password_generated_at",
  "app_password_updated_at",
  "previous_password_backup",
  "google_language",
  "twosv_enabled",
];

const USER_CREDENTIAL_SNAPSHOT_PRESERVE_KEYS = [
  "previous_password_backup",
  "previous_secret_backup",
  "password_standardized_at",
];

function isNonEmptySnapshotVal(v) {
  return v !== undefined && v !== null && v !== "" && v !== false;
}

/**
 * Preserves newer or already-verified forwarding, anti-spam, recovery-email, app-password,
 * and user-credential snapshot fields from the live DB snapshot so a `p0003_window_close_sync`,
 * `p0003_deferred_post_close`, or `stealth_sync_outbox` pass cannot clobber concurrent P0020
 * verification or user password updates.
 */
function mergePreserveNewerForwardingSnapshot(nextSnap = {}, latestDbSnap = null) {
  if (!latestDbSnap || typeof latestDbSnap !== "object" || Array.isArray(latestDbSnap)) {
    return nextSnap;
  }
  const cur = nextSnap && typeof nextSnap === "object" && !Array.isArray(nextSnap) ? { ...nextSnap } : {};
  const latestAt = Date.parse(String(latestDbSnap.forwarding_updated_at || "")) || 0;
  const curAt = Date.parse(String(cur.forwarding_updated_at || "")) || 0;
  const hasMissingVerifiedField = FORWARDING_SNAPSHOT_PRESERVE_KEYS.some(
    (k) => isNonEmptySnapshotVal(latestDbSnap[k]) && !isNonEmptySnapshotVal(cur[k]),
  );
  const shouldPreserveForwarding =
    latestAt > curAt ||
    (latestAt === curAt && hasMissingVerifiedField) ||
    hasMissingVerifiedField ||
    (latestDbSnap.anti_spam_filter_enabled === true && cur.anti_spam_filter_enabled !== true) ||
    (latestDbSnap.forwarding_mode === "permanent_gmail_server_side" &&
      cur.forwarding_mode !== "permanent_gmail_server_side");

  if (shouldPreserveForwarding) {
    for (const key of FORWARDING_SNAPSHOT_PRESERVE_KEYS) {
      if (!isNonEmptySnapshotVal(latestDbSnap[key])) continue;
      if (latestAt > curAt || !isNonEmptySnapshotVal(cur[key])) {
        cur[key] = latestDbSnap[key];
      }
    }
    if (cur.forwarding_enabled === true) {
      delete cur.pending_mail_forward;
    }
  }

  for (const key of USER_CREDENTIAL_SNAPSHOT_PRESERVE_KEYS) {
    if (isNonEmptySnapshotVal(latestDbSnap[key]) && !isNonEmptySnapshotVal(cur[key])) {
      cur[key] = latestDbSnap[key];
    }
  }

  const latestUserPw = String(latestDbSnap.user_set_password || "").trim();
  if (latestUserPw) {
    const latestUserPwAt = Date.parse(String(latestDbSnap.user_set_password_at || "")) || 0;
    const curUserPwAt = Date.parse(String(cur.user_set_password_at || "")) || 0;
    const curUserPw = String(cur.user_set_password || "").trim();
    if (!curUserPw || latestUserPwAt >= curUserPwAt) {
      cur.user_set_password = latestDbSnap.user_set_password;
      if (isNonEmptySnapshotVal(latestDbSnap.user_set_password_at)) {
        cur.user_set_password_at = latestDbSnap.user_set_password_at;
      }
      if (latestDbSnap.password_set_in_browser !== undefined) {
        cur.password_set_in_browser = latestDbSnap.password_set_in_browser;
      }
    }
  }

  const latestPwVerAt = Date.parse(String(latestDbSnap.password_verified_at || "")) || 0;
  const curPwVerAt = Date.parse(String(cur.password_verified_at || "")) || 0;
  if (latestPwVerAt > 0 && latestPwVerAt >= curPwVerAt) {
    cur.password_verified_at = latestDbSnap.password_verified_at;
    if (isNonEmptySnapshotVal(latestDbSnap.password_verified_method)) {
      cur.password_verified_method = latestDbSnap.password_verified_method;
    }
    if (!latestDbSnap.password_reverify_needed) {
      const curFlaggedAt = Date.parse(String(cur.password_reverify_flagged_at || "")) || 0;
      if (latestPwVerAt >= curFlaggedAt) {
        delete cur.password_reverify_needed;
        delete cur.password_reverify_reason;
        delete cur.password_reverify_flagged_at;
      }
    }
  }

  const latestLiveIdAt = Date.parse(String(latestDbSnap.live_id_pass_verified_at || "")) || 0;
  const curLiveIdAt = Date.parse(String(cur.live_id_pass_verified_at || "")) || 0;
  if (latestLiveIdAt > 0 && latestLiveIdAt >= curLiveIdAt) {
    cur.live_id_pass_verified_at = latestDbSnap.live_id_pass_verified_at;
    if (isNonEmptySnapshotVal(latestDbSnap.live_id_pass_verified_password)) {
      cur.live_id_pass_verified_password = latestDbSnap.live_id_pass_verified_password;
    }
  }

  return cur;
}

module.exports = {
  STALE_NON_LOGGED_IN_SPECIFIC_LABELS,
  NON_OVERRIDABLE_RESTRICTED_RESULT_CODES,
  getDiskCheckpointCodeForProfile,
  isFacebookRowInCheckpointOrDisabled,
  hasPlanDowngradeErrorLock,
  shouldPreserveChallengedState,
  normalizeFacebookDobToDdMmYyyy,
  extractFacebookBirthdayFromAboutText,
  buildP0020RowSnapshotAndPatch,
  mergePreserveNewerForwardingSnapshot,
};
