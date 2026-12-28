# Changelog

## 2026-12-28 - Post-CAPTCHA Password/TOTP resume UX (zero widget interaction)

- Version: `0.1.72`
- Timestamp: 2026-12-28 18:14 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/E0002-browser-operator/releases/tag/v0.1.72

### Changes

- Surface clear manual CAPTCHA pause banner on Vault HUD and automatically resume Password/2FA autofill once user completes challenge

### Verification

- package-store.ps1 + ship-product.ps1 Release E0002

---
## 2026-12-28 - Sync Checkout Pause 5m & Release v0.1.71

- Version: `0.1.71`
- Timestamp: 2026-12-28 16:24 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/E0002-browser-operator/releases/tag/v0.1.71

### Changes

- Sync content-checkout Stage A/B auto-fill guard with HUD Pause 5m flag, verify regression + live 9xxx smoke, and ship GitHub Release v0.1.71

### Verification

- run-tests.mjs + ship-product.ps1 + cws-auto-submit-all.mjs

---
## 2026-12-28 - Airwallex Pause 5m, resilient P0003 E2E & CWS v0.1.70 publish

- Version: `0.1.70`
- Timestamp: 2026-12-28 16:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync Pause 5m tab toggle to Airwallex HUD, auto-heal transient background missingSw in live E2E smoke, and publish CWS v0.1.70

### Verification

- package-store.ps1 + publish-chrome-store-api.mjs

---
## 2026-12-28 - HUD Pause 5m tab toggle & CWS store package

- Version: `0.1.69`
- Timestamp: 2026-12-28 16:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add 1-click Pause 5m auto-fill toggle in E0002 HUD status bar, sweep closed P0003 profile SWs, and build validated store-clean ZIP v0.1.69

### Verification

- Extension/E0002-browser-operator/scripts/package-store.ps1

---
## 2026-12-28 - Login-only autofill guard & live 9xxx smoke

- Version: `0.1.68`
- Timestamp: 2026-12-28 16:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Block E0002 auto-fill on Invite/Share/Settings/Personal-Info modals unless explicit Login/Auth form, add families.google.com spec, and verify P0003 live 9xxx headless smoke

### Verification

- E0002 regression + generated-cols + live 9xxx P0003 smoke

---
## 2026-12-28 - Fix databox_patch_http_400 & profile data loading

- Version: `0.1.67`
- Timestamp: 2026-12-28 15:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Drop GENERATED ALWAYS stealth_status/row_scope writes causing HTTP 400, harden multi-profile whoami/nonce detection & Google ecosystem service matching

### Verification

- run-tests.mjs + hub-stealth-profile-detect.test.mjs + p0003-extension-sso-broker.test.cjs

---
## 2026-12-25 - Advance Prefilled Google Identifier Step

- Version: `0.1.66`
- Timestamp: 2026-12-25 18:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-advance Google Sign-In #identifierNext even when ?Email= pre-fills #identifierId.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-24 - CAPTCHA-Safe Google Multi-Step Login Assist & Auto-Sync

- Version: `0.1.65`
- Timestamp: 2026-12-24 18:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extend content-cursor-auth.js for accounts.google.com chooser, password/backup-password, recovery email, 2FA TOTP/backup codes, strict CAPTCHA halt, and post-login P0020 sync.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs (all 5 suites + 23 syntax checks pass)

---
## 2026-12-22 - Add Reload Page recovery to Checkout & Airwallex HUDs

- Version: `0.1.64`
- Timestamp: 2026-12-22 17:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Handle Extension context invalidated in content-checkout.js and content-airwallex.js with 1-click Reload Page recovery and Playwright tests

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-22 - Web Sheet resilience, universal HUD mount, flexible Quick Navigator, and Reload Page recovery

- Version: `0.1.63`
- Timestamp: 2026-12-22 16:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix Web Sheet SW recovery + stale cache fallback, expand E0002 HUD auto-mount to HTTP/authed Google pages, flexibly switch to Web Quick Navigator on low-data surfaces, and add inline Reload Page recovery button

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-21 - 1-Click Google OAuth HUD button via linked mail_google

- Version: `0.1.62`
- Timestamp: 2026-12-21 15:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Map P0020 mail_google and add 1-Click Google OAuth trigger + accounts.google.com handoff on E0002 HUD

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-21 - Header/Options theme toggle, Light table AA, Kalodata auto-login

- Version: `0.1.61`
- Timestamp: 2026-12-21 15:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add Kalodata SERVICE_CATALOG + Phone->Email/ToS/Code-Mode login assist, Header/Options Quick Theme, and Light table WCAG AA contrast

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-21 - Synced Dark/Light theme toggle across Popup Settings & HUD

- Version: `0.1.60`
- Timestamp: 2026-12-21 14:08 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync Hub-UI Dark/Light theme controller (e0002-hud-theme-v1) between Popup Settings modal and Floating HUD

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-20 - Add opt-in Light HUD theme toggle in Floating HUD

- Version: `0.1.59`
- Timestamp: 2026-12-20 18:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add opaque Light Hub-UI theme tokens and persistent Dark/Light header toggle synced across tabs

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-20 - Fix HUD colors on light-theme pages and lock SSO reconcile tests

- Version: `0.1.58`
- Timestamp: 2026-12-20 18:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Make Shadow DOM HUD host, shell, main panel, body, header, cards, dropdowns, and buttons opaque dark with color-scheme: dark !important and add SSO reconcile unit locks

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-20 - Fix P0003 auto-sync for legacy, expired, and peer-SSO profiles

- Version: `0.1.57`
- Timestamp: 2026-12-20 17:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Reconcile P0003 SSO state on SSE connect, allow non-manual authOrigin to follow P0003 account switches, fall back to SSO after failed refresh, and update README URL to sb-api.infi28.com

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-18 - Hub-UI stealth detector SSOT and live SSE endpoint fix

- Version: `0.1.56`
- Timestamp: 2026-12-18 18:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix STEALTH_EVENTS_URL to /api/stealth/live-events and consume shared hub-stealth-profile-detect.mjs in background and popup

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-18 - Fix profile HUD mount bugs, SSE account switch, and Web keyboard/Used filter

- Version: `0.1.55`
- Timestamp: 2026-12-18 17:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed !hasLocalAuth early-return deadlock and premature href lock so fresh profiles and SW cold wakes mount Floating HUD reliably, added P0003 SSE account switch watcher, live unpacked peer IDs, HUD Web ArrowUp/ArrowDown/Enter nav, and Popup Used quick-filter.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-18 - P0003 auto-login, HUD rail shortcuts, OS hotkeys, and Web Used cloud sync

- Version: `0.1.54`
- Timestamp: 2026-12-18 16:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added P0003-backed auto-login and Continue with P0003 flow (with Buyer 8xxx isolation), Alt+1..4 / Ctrl+Shift+1..4 HUD rail shortcuts, OS-aware shortcut tooltips & Settings/Options cards, and merge-first Web Used/Pinned cloud sync across profiles.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Ctrl+Shift+X HUD toggle shortcut and Web quick-filter pills

- Version: `0.1.53`
- Timestamp: 2026-12-17 18:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added global Ctrl+Shift+X / Command+Shift+X keyboard shortcut (MV3 commands + capture keydown with 180ms debounce) to toggle E0002 Floating HUD and Airwallex HUD between expanded (420x404 / 388x344) and compact pill (<=48px), plus one-click Web Sheet quick-filter pills (All, Pinned, TAB, Used) with live counters inside fixed 420x404 Web drawer.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Fixed 420x404 HUD across all tabs, Live TOTP copy, 4s profile SWR cache, Checkout 3DS E2E

- Version: `0.1.52`
- Timestamp: 2026-12-17 18:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enlarge and fix V2 Split-Rail HUD to 420x404 across all rail tabs (388x344 for Airwallex), add Live 1s TOTP countdown/rotation and inline Copy OTP button, add 4s whoami and assist SWR cache in background.js, and verify Stripe 3DS iframe in test-p0003-live-sw-e2e.mjs.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Promote V2 Mini Hub Split-Rail Shadow HUD and expand MV3 E2E

- Version: `0.1.51`
- Timestamp: 2026-12-17 18:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Promote Design V2 Mini Hub Split-Rail into content-cursor-auth.js with Shadow DOM CSS isolation via hub-hud-shared.ts SSOT, migrate content-airwallex.js to Shadow DOM, remove P0020 preview mock code, and expand test-p0003-live-sw-e2e.mjs.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Service-catalog IIFE SSOT, Web failover, and Web popover tests

- Version: `0.1.50`
- Timestamp: 2026-12-17 16:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Compile service-catalog.js into e0002-service-catalog.iife.js replacing duplicate SERVICE_SPECS, normalize Direct Mode origins in popup-web-tab.js, and verify col-web-hyperlink popovers in test-popup-dom-ssot.mjs.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Classify Claude default_raven orgs as Claude Team and protect Team/Max/Ultra suffixes

- Version: `0.1.49`
- Timestamp: 2026-12-17 15:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Update vault-plan-capture.js to classify raven/default_raven organizations as Claude Team rather than Claude Pro and guard existing higher-tier plan_package labels in background.js.

### Verification

- node Extension/E0002-browser-operator/scripts/test-vault-autofill-ssot.mjs; verify-extension-packages-ssot

---
## 2026-12-17 - Fix HTTP 530 mirror failover, Mail/Password/OTP auto-fill, and P0005 Order table/tooltip SSOT

- Version: `0.1.48`
- Timestamp: 2026-12-17 14:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Hub-UI multi-mirror CF Worker failover and infi.io.vn -> infi28.com auto-healing across supabase-rest-client + background.js; fixed MutationObserver trailing SPA debounce, multi-retry Email OTP polling, and Google/Gmail service aliasing; upgraded Operators & Web tables to P0005 fixed rem tracks, 36px select col, non-clipping headers, dark-slate value/timestamp/status popovers, Hub-UI checkout frame bridge, and MV3 SW E2E smoke

### Verification

- node E:/Dev/Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Compact corner HUD auto-mount, Lucide auth modal parity, Airwallex SSOT HUD & modular split

- Version: `0.1.47`
- Timestamp: 2026-12-17 13:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-mounted collapsed bottom-right corner HUD pill on idle pages when signed in with active Profile; restored Lucide LogIn/UserPlus icons matching P0005; unified Airwallex HUD onto hub-hud-shared.iife.js; extracted bg-quota-probe.js and popup-web-tab.js

### Verification

- node E:/Dev/Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Integrate Checkout Assist into Unified HUD, fix Profile auto-show, and modularize REST/SWR

- Version: `0.1.46`
- Timestamp: 2026-12-17 13:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Merged standalone Checkout HUD into unified #e0002-cursor-auth-hud via hub-hud-shared.iife.js, auto-mounted on checkout/profile-bound pages, extracted bg-web-sheet.js, bg-checkout-vault.js, and supabase-rest-client.js

### Verification

- E0002 all 4 regression suites + 21 syntax checks + Hub-UI SSOT parity PASSED

---
## 2026-12-17 - Unify Web Sheet row pinning & frequency sorting on Hub-UI SSOT

- Version: `0.1.45`
- Timestamp: 2026-12-17 12:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added SSOT HubDirectoryRowPinButton support in HubExtensionDirectoryTable, P0020 tool_ui_prefs cloud sync, Pinned/Recent filter + frequency sorting in Popup Web tab and HUD Web drawer

### Verification

- E0002 all 4 regression suites + 18 syntax checks + Hub-UI SSOT parity PASSED

---
## 2026-12-17 - Add unified HubExtensionOptionsPage & lean CWS Store ZIP

- Version: `0.1.44`
- Timestamp: 2026-12-17 12:34 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/E0002-browser-operator/releases/tag/v0.1.44

### Changes

- Add shared @tool-workspace/hub-ui HubExtensionOptionsPage (options.html/options.js), optimize CWS Store ZIP assets, and align CWS publish v1.1 diagnostics.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Mount shared HubExtensionDirectoryTable

- Version: `0.1.43`
- Timestamp: 2026-12-17 01:29 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/E0002-browser-operator/releases/tag/v0.1.43

### Changes

- Replace raw innerHTML operator table with @tool-workspace/hub-ui HubExtensionDirectoryTable and sync bundled P0003 snapshot.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Unified API/Graph + P0020 Quota-Probe Plan/Fault sync & 264-link Web Sheet Directory

- Version: `0.1.42`
- Timestamp: 2026-12-17 01:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Combine P0020 Quota Probe API (:5198), direct MS Graph OAuth2, and in-page fault banners to verify & sync Plan/Deactivated/PastDue/Appeal safely, and add P0020 Sheet -> Web (264 links) quick-navigation directory tab in Popup and inline HUD launcher.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Unify HubExtensionAppShell chrome, AuthGateModal & hub-identity auth core

- Version: `0.1.41`
- Timestamp: 2026-12-17 00:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Mounted shared React HubExtensionAppShell (Sidebar + AppTabHeader + AuthGateModal) with structured emoji centerStats from @tool-workspace/hub-ui and unified auth-session.js + hub-workspace-profile-role.js into @dev/hub-identity templates.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Hub-UI SSOT Checkout & Airwallex HUDs plus 1-click Magic Link & Mail Recover

- Version: `0.1.40`
- Timestamp: 2026-12-17 00:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade Checkout Card Rotator and Airwallex Onboarding HUDs to Hub-UI SSOT with 31px searchable dropdowns, and add 1-click Magic Link extractor & Open Mail Recover across background, HUDs, and Popup.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Hub-UI SSOT dropdowns, 2FA QR decoder, standard password generator & Media AI plan sync

- Version: `0.1.39`
- Timestamp: 2026-12-17 00:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace all native selects in Popup and HUD with Hub-UI searchable dropdowns, add 2FA QR BarcodeDetector scanner, openXX@2 password generator, and live Plan/Credits sync for CapCut, Canva, HeyGen, Runway, Kling, Suno, and Perplexity.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-17 - Unify MV3 UI onto @tool-workspace/hub-ui React runtime

- Version: `0.1.38`
- Timestamp: 2026-12-17 00:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Mount canonical HubTablePager, HubExtensionFilterBar, HubExtensionSettingsModal, HubExtensionUserModal, Full-Tab mode, and shared brand icons from @tool-workspace/hub-ui

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-16 - E0001/E0002 SSO, P0020 Vault Capture Bar & Grok/Claude/ChatGPT Plan Sync

- Version: `0.1.37`
- Timestamp: 2026-12-16 23:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add bidirectional E0001 <-> E0002 SSO handshake, 1-click Vault Capture Bar for saving/updating passwords & 2FA secrets to P0020, and live Plan/Quota auto-sync for Grok (SuperGrok/Heavy), Claude (Pro/Max/Team), and ChatGPT (Plus/Pro/Team).

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-16 - Mandatory Hub/P0020 Login & zero-select P0003 profile service auto-fill

- Version: `0.1.36`
- Timestamp: 2026-12-16 23:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Require Hub/Data Box dual-plane login, scope all P0020 twofa_accounts queries/syncs to the signed-in user JWT, auto-detect active P0003 profile (#XXXX), and auto-fill multi-service credentials/2FA TOTP/Email OTP without manual selection.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-16 - Unify icons & shared Hub-UI chrome codebase

- Version: `0.1.35`
- Timestamp: 2026-12-16 22:23 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switched E0002 Operator icon hydration onto shared packages/hub-ui SSOT (hub-button-emoji-vanilla.mjs & hub-icon-hydration-vanilla.mjs) synced via sync-hub-vanilla-e0001.mjs.

### Verification

- node Tool/scripts/sync-hub-vanilla-e0001.mjs --check && node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-09 - Unified AI Auth Assist HUD (Cursor, Grok, ElevenLabs) + CSS SSOT Sync

- Version: `0.1.34`
- Timestamp: 2026-12-09 14:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Generalize E0002 passive Auth Assist HUD across Cursor, Grok, and ElevenLabs with tduymail/Infi Mail OTP & P0020 session sync, remove Headed auto-launches from Turnstile watchers, and sync Hub-UI popover CSS.

### Verification

- run-tests.mjs, validate-store-package.mjs, verify-js-undeclared-identifiers, cursor-turnstile-watch-and-finalize.test.mjs

---
## 2026-12-09 - Add E0002 Cursor Auth Assist HUD, tduymail OTP & P0020 sync

- Version: `0.1.33`
- Timestamp: 2026-12-09 13:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added content-cursor-auth.js and background handlers (E0002_CURSOR_GET_ASSIST, E0002_CURSOR_FETCH_OTP, E0002_CURSOR_SYNC_SESSION) for Turnstile human-assisted Cursor login, tduymail.com OTP autofill, and live P0020 dashboard sync.

### Verification

- validate-store-package (41 runtime files OK, operator-cdp.json parity OK); test-popup-dom-ssot OK

---
## 2026-12-07 - Dynamic P0020 pending 1Y Veterans lookup and auto-clear on Active status

- Version: `0.1.32`
- Timestamp: 2026-12-07 16:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Query P0020 twofa_accounts dynamically for Lost 1Y ChatGPT plans and auto-clear pending redirect once plan_status is Active.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-07 - Add Veterans 1Y shortcut, auto-redirect on pending 1Y accounts, Stripe Billing Portal auto-open, and Telegram alerts

- Version: `0.1.31`
- Timestamp: 2026-12-07 14:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Implement ok 1 2 3: Veterans 1Y HUD/Popup shortcut + background auto-redirect from google.com to veterans-claim on #0206, post-sync Stripe Billing Portal auto-open to protect card, and Telegram notifications via P0026.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-07 - Auto-pilot veterans-claim checkout & post-hCaptcha P0020 sync in headed window

- Version: `0.1.30`
- Timestamp: 2026-12-07 13:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-click Claim offer, scroll to mount lazy VN billing address on veterans-claim, avoid re-firing input events on already-filled Stripe fields, and auto-poll P0020 sync as soon as human hCaptcha completes.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-07 - Veterans-claim HUD, lazy Billing Address multi-pass & visa-5623 priority

- Version: `0.1.29`
- Timestamp: 2026-12-07 13:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Mount E0002 HUD on chatgpt.com/veterans-claim, support Claim offer + lazy elements-inner-address autofill, prioritize visa-5623 via Lenovo P0026 :8815, and pause cleanly on human CAPTCHA

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-12-05 - Support embedded oaics checkout iframe in E0002 checkout operator

- Version: `0.1.28`
- Timestamp: 2026-12-05 13:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevented re-clicking Claim free offer when embedded checkout iframe is mounted and enabled Subscribe submit across same-origin oaics checkout iframes

### Verification

- Verified E0002 content-checkout.js embedded iframe selectors

---
## 2026-11-21 - Prefer P0002 standalone worker port 6002 in E0002 solver sync

- Version: `0.1.27`
- Timestamp: 2026-11-21 22:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Put http://127.0.0.1:6002 first in P0002_BASES so extension polling never keeps Vite :3002 awake

### Verification

- node --check background.js

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `0.1.26`
- Timestamp: 2026-11-21 04:54 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 2026-11-18 - Version bump

- Version: `0.1.25`
- Timestamp: 2026-11-18 14:35 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Release v0.1.25.

### Verification

- pending

---
## 2026-11-14 - Patch bump for completed agent task

- Version: `0.1.24`
- Timestamp: 2026-11-14 02:39 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 2026-11-14 - Add Facebook profile warmup & DOM operator trigger bridge

- Version: `0.1.23`
- Timestamp: 2026-11-14 02:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add non-CAPTCHA facebook-profile-warmup handler and DOM CustomEvent bridge in content-fb-auth.js and content-groups.js.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-11-13 - Patch bump for completed agent task

- Version: `0.1.22`
- Timestamp: 2026-11-13 02:29 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 2026-11-13 - Patch bump for completed agent task

- Version: `0.1.21`
- Timestamp: 2026-11-13 02:26 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 2026-11-13 - Patch bump for completed agent task

- Version: `0.1.20`
- Timestamp: 2026-11-13 01:45 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 2026-11-12 - Disable passive ChatGPT plan sync on normal browsing and protect existing partner/buyer plans

- Version: `0.1.19`
- Timestamp: 2026-11-12 19:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Restricted automatic probeAndSyncChatGptPlan in content-checkout.js strictly to active E0002 checkout sessions and hardened background.js to skip 8xxx, buyer/sell/partner, and existing plan_package rows.

### Verification

- verifyExtensionPopupDom(E0002-browser-operator)

---
## 2026-11-12 - Enforce strict verified-email match in syncChatGptPlusPlanToDatabox

- Version: `0.1.18`
- Timestamp: 2026-11-12 18:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated background.js to call /api/billing-vault/sync-chatgpt-plan and strictly require LOWER(row.account) === LOWER(session.user.email) before updating plan_package in P0020 Data Box.

### Verification

- verifyExtensionPopupDom(E0002-browser-operator)

---
## 2026-11-12 - Max 1 Failed Card Attempt Guard and Stripe outcome reporting to P0003

- Version: `0.1.17`
- Timestamp: 2026-11-12 17:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added per-session Promo Guard (max 1 failed card attempt on OpenAI trial checkout) in content-checkout.js and reported card_declined / trial_claimed outcomes to P0003 billing-vault.

### Verification

- verifyExtensionPopupDom

---
## 2026-11-12 - 2-phase Stripe Billing Address iframe autofill before Subscribe

- Version: `0.1.16`
- Timestamp: 2026-11-12 08:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Schedule second-pass autofill (+2000ms) in content-checkout.js so dynamically mounted Stripe Billing Address iframes are populated before Subscribe click.

### Verification

- node Tool/scripts/verify-extension-e0002.mjs

---
## 2026-11-12 - Stripe & Checkout Autofill Operator + ChatGPT Plus 1m P0020 Sync

- Version: `0.1.15`
- Timestamp: 2026-11-12 03:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added content-checkout.js (all_frames: true) across chatgpt.com, stripe.com, pay.google.com, and elevenlabs.io with 1-Click Floating HUD (Autofill Card, Next Card, Fill & Subscribe, Sync P0020), cross-origin Stripe Payment/Address Element autofill, automatic card rotation on decline, and ChatGPT Plus 1m P0020 plan synchronization.

### Verification

- node Extension/E0002-browser-operator/scripts/run-tests.mjs

---
## 2026-11-11 - OmoCaptcha Active Tier Display Parity

- Version: `0.1.14`
- Timestamp: 2026-11-11 19:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added omocaptcha activeTier badge & balance rendering in E0002 Operators table and Solver rail to match P0002 Social Hub checkCaptchaSolverStatus().

### Verification

- pnpm --dir Extension/E0002-browser-operator test

---
## 2026-11-11 - Active Tab Probe Trigger & Live Captcha Diagnostic Log

- Version: `0.1.13`
- Timestamp: 2026-11-11 19:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Active Tab Probe (Tab badge, top sort, and on-demand Trigger button via E0002_TRIGGER_OPERATOR across Muse, Facebook Groups, and Facebook Auth/Captcha scripts), live recentSolves ring buffer in background worker + Log popovers, and zero-overflow responsive Operators table geometry.

### Verification

- pnpm --dir Extension/E0002-browser-operator test

---
## 2026-11-11 - Standardize E0002 popup onto Golden Hub-UI Extension Shell parity with E0001

- Version: `0.1.12`
- Timestamp: 2026-11-11 18:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded E0002 Browser Operator popup to Golden Hub-UI Extension Shell (800x600 @ 90% zoom, HubSidebarShell, AppTabHeader with Direct Mode reload badge, 31px HubFilterBar, 1-line Operators Directory Table, Hub-ADM Solver screen, Settings modal, and automated DOM geometry suite).

### Verification

- pnpm --dir Extension/E0002-browser-operator test

---
## 2026-11-10 - Instant reload-nonce broadcast listener & 15s hot-reload polling

- Version: `0.1.11`
- Timestamp: 2026-11-10 18:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added e0002-stealth-reload-nonce-v1 check in checkAndHotReloadFromStealthConsole for instant reload across open profiles.

### Verification

- POST /api/extensions/reload-open + live Chromium reload test

---
## 2026-11-10 - Restore workspace package, auto-hot-reload polling & staged toolbar auto-pin

- Version: `0.1.10`
- Timestamp: 2026-11-10 17:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Restored full E0002-browser-operator workspace tree, added /api/extensions version polling for automatic chrome.runtime.reload(), and aligned staged toolbar pin ID.

### Verification

- verifyExtensionPopupDom + headless 9xxx smoke

---
## 2026-10-28 - Automated Extension Release ZIP & SHA256 Asset Packaging

- Version: `0.1.9`
- Timestamp: 2026-10-28 21:24 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/E0002-browser-operator/releases/tag/v0.1.9

### Changes

- Wired `package:zip` / `release:zip` scripts and automated GitHub Release `.zip` + `.sha256` asset upload via `Tool/scripts/package-extension-release.mjs`.

### Verification

- `node Tool/scripts/init-product-git.mjs --code E0002 --push --release --scan-catalog`

---
## 2026-10-28 - Provision GitHub repository, ship block & Tool Hub catalog parity

- Version: `0.1.8`
- Timestamp: 2026-10-28 21:10 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/E0002-browser-operator/releases/tag/v0.1.8

### Changes

- Provisioned dedicated GitHub repository (`tuanhoangfx/E0002-browser-operator`), local `.git` + `.gitignore` + hooks, `ship` manifest block, and initial GitHub Release `v0.1.8` via unified `Tool/scripts/init-product-git.mjs` pipeline.
- Promoted `E0002` manifest status from `WIP` to `Active` and resolved the `Missing: GitHub repo` link gap in `P0004 Tool Hub`.

### Verification

- `node Extension/E0002-browser-operator/scripts/validate-store-package.mjs`
- `node Tool/scripts/init-product-git.mjs --code E0002 --push --release --scan-catalog`
- `node Tool/P0004-Tool-Hub/scripts/verify-workspace-sync-health.mjs`

---
## 2026-10-28 - Manifest import-graph & CDP contract validator

- Version: `0.1.7`
- Timestamp: 2026-10-28 19:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added scripts/validate-store-package.mjs (--print-files, manifest entry-point & dependency trace, version parity across manifest.json/package.json/tool.manifest.json/popup.html/background.js, and operator-cdp.json contract parity).

### Verification

- node Extension/E0002-browser-operator/scripts/validate-store-package.mjs

---
## 2026-10-24 - Multi-tier Captcha Solver Bridge & Config Popup (9Router Vision AI + CapSolver + 2Captcha)

- Version: `0.1.6`
- Timestamp: 2026-10-24 09:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded `background.js` with `E0002_GET_SOLVER_STATUS`, `E0002_SAVE_SOLVER_CONFIG`, and `E0002_SOLVE_CAPTCHA` handlers, auto-syncing with `P0002` `/api/stealth/captcha/config` and `/api/stealth/captcha/solve` (plus `chrome.tabs.captureVisibleTab` fallback for cross-origin tainted canvases).
- Upgraded `content-fb-auth.js` with `requestBackgroundPuzzleSolve` to extract puzzle prompts, tiles, and canvases inside sub-frames and click the winning tile/coordinate automatically.
- Upgraded `popup.html` + `popup.js` with live solver status badge, engine selector (`Auto`, `9Router Vision AI`, `CapSolver`, `2Captcha`), API key inputs, and 1-click self-test.

### Verification

- Staged into `.cloakbrowser/extension-stage` via `syncOperatorChromiumStages` and verified live 9Router Vision AI self-test.

---
## 2026-10-24 - Add content-fb-auth.js for Facebook 2FA & Captcha sub-frame operation

- Version: `0.1.5`
- Timestamp: 2026-10-24 05:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added `content-fb-auth.js` (`all_frames: true`) across `*.facebook.com`, `*.arkoselabs.com`, `*.funcaptcha.com`, and `*.recaptcha.net` to auto-click Verify/Start Puzzle buttons, auto-select `Authentication app` on 2FA challenges, auto-confirm `Trust this device`, and expose `data-e0002-auth-state` / `data-e0002-captcha-box` for CDP Vision solver.

### Verification

- Staged into `.cloakbrowser/extension-stage` via `syncOperatorChromiumStages`.

---
## 2026-10-22 - Patch bump for completed agent task

- Version: `0.1.4`
- Timestamp: 2026-10-22 00:03 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `0.1.3`
- Timestamp: 2026-10-21 16:46 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `0.1.2`
- Timestamp: 2026-10-21 15:38 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 2026-10-20 - Patch bump for completed agent task

- Version: `0.1.1`
- Timestamp: 2026-10-20 19:31 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed E0002 task.

### Verification

- pending

---
## 0.1.0 - 2026-10-20

- First build. Approves Muse scan sends to Group Feed and joins a Facebook group page that is already open.
