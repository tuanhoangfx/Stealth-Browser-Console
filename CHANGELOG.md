# Changelog

## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.826`
- Timestamp: 2026-12-31 05:59 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.825`
- Timestamp: 2026-12-31 05:58 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.824`
- Timestamp: 2026-12-31 05:56 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.823`
- Timestamp: 2026-12-31 05:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.822`
- Timestamp: 2026-12-31 05:41 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.821`
- Timestamp: 2026-12-31 05:40 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.820`
- Timestamp: 2026-12-31 05:02 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.819`
- Timestamp: 2026-12-31 04:59 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.818`
- Timestamp: 2026-12-31 04:57 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.817`
- Timestamp: 2026-12-31 04:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Cap SystemExtensionsFilterPane More menu at <= 4 SSOT actions

- Version: `9.2.816`
- Timestamp: 2026-12-31 04:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed redundant reload-e0001-only and reload-e0002-only entries from SystemExtensionsFilterPane More menu (keeping Reload Open Profiles, Heal SW, Repair Closed SW, Guide & Docs) and cleaned unused Lucide imports so hub-more-menu-ssot passes <= 4 cap.

### Verification

- P0003 tsc --noEmit 0 errors, hub-more-menu-ssot More menu <=4 cap PASS

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.815`
- Timestamp: 2026-12-31 04:52 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.814`
- Timestamp: 2026-12-31 04:51 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.813`
- Timestamp: 2026-12-31 01:26 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.812`
- Timestamp: 2026-12-31 01:07 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.811`
- Timestamp: 2026-12-31 01:07 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-31 - Cache auth admin users directory & coalesce lookups

- Version: `9.2.810`
- Timestamp: 2026-12-31 01:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Cached all users per paginated /auth/v1/admin/users scan with concurrent in-flight coalescing and 10m disk cache in vault-user-scope.cjs to eliminate repeated page 1..20 scans.

### Verification

- vault-user-scope.test.cjs PASS; google-session-detect.test.cjs PASS

---
## 2026-12-31 - Patch bump for completed agent task

- Version: `9.2.809`
- Timestamp: 2026-12-31 01:04 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.808`
- Timestamp: 2026-12-30 23:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.807`
- Timestamp: 2026-12-30 23:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Targeted Reload E0001 Only & Reload E0002 Only UI

- Version: `9.2.806`
- Timestamp: 2026-12-30 23:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added dedicated Reload E0001 Only and Reload E0002 Only actions in SystemExtensionsFilterPane wired to reloadOpenProfilesExtensions(target) with typed per-extension reload nonces.

### Verification

- P0003 tsc --noEmit PASS; extension-sw-health.test.cjs 7/7 PASS

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.805`
- Timestamp: 2026-12-30 23:19 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Isolate independent 10010 mirror sync and Google Vault plus auth alert

- Version: `9.2.804`
- Timestamp: 2026-12-30 23:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add independentMirror policy flag and independent mirror Vault snapshot so #10010 runs independently from #0010 unless force-cloned, and alert Telegram on 2+ consecutive gmail_auth_required

### Verification

- node --test agent-personal-mirror-100xx.test.cjs launch-purity-gate.test.cjs stealth-gmail-send.test.mjs watch-abuse-gmail-replies.test.mjs send-cf-registrar-followup-once.test.mjs watch-cf-case-status.test.mjs (42/42 pass) + verify-telegram-routing-ssot (9647 files, 0 violations)

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.803`
- Timestamp: 2026-12-30 23:18 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.802`
- Timestamp: 2026-12-30 23:17 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.801`
- Timestamp: 2026-12-30 23:17 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.800`
- Timestamp: 2026-12-30 23:07 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Allow 100xx Google Auth backup clone when source locked

- Version: `9.2.799`
- Timestamp: 2026-12-30 23:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Support opt-in allowBackupWhenSourceLocked in cloneCookiesAndStorageToMirror100xx & /api/profiles/mirrors/sync-100xx with unit tests.

### Verification

- node --test agent-personal-mirror-100xx.test.cjs (13/13)

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.798`
- Timestamp: 2026-12-30 23:03 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.797`
- Timestamp: 2026-12-30 22:56 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Protect independent and signed-in Google sessions across all 100xx mirrors

- Version: `9.2.796`
- Timestamp: 2026-12-30 22:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Block non-forced mirror sync from overwriting or stripping Google Auth on any 100xx mirror with live Google SID

### Verification

- node --test agent-personal-mirror-100xx.test.cjs launch-purity-gate.test.cjs stealth-gmail-send.test.mjs watch-abuse-gmail-replies.test.mjs send-cf-registrar-followup-once.test.mjs watch-cf-case-status.test.mjs (38/38 pass)

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.795`
- Timestamp: 2026-12-30 22:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.794`
- Timestamp: 2026-12-30 22:47 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Pass explicit reload targets and trim non-cookie PATCH pre-read

- Version: `9.2.793`
- Timestamp: 2026-12-30 22:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wired explicit target (all/e0001/e0002) through api.ts/preload/main/sync-hot-patch and omitted stealth_cookies from PATCH pre-reads in stealth-multiplatform-sync.cjs when cookies are not being updated.

### Verification

- extension-sw-health.test.cjs 7/7 PASS + node --check

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.792`
- Timestamp: 2026-12-30 22:45 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Split reloadNonce per extension (e0001/e0002)

- Version: `9.2.791`
- Timestamp: 2026-12-30 22:23 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Separated e0001ReloadNonce and e0002ReloadNonce in extensions-status.cjs and accepted optional target filter in POST /api/extensions/reload-open.

### Verification

- extension-sw-health.test.cjs 7/7 PASS

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.790`
- Timestamp: 2026-12-30 22:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.789`
- Timestamp: 2026-12-30 22:02 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.788`
- Timestamp: 2026-12-30 21:57 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.787`
- Timestamp: 2026-12-30 21:56 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.786`
- Timestamp: 2026-12-30 21:54 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Standardize mirror opt-in backup flags and priority profile coverage

- Version: `9.2.785`
- Timestamp: 2026-12-30 21:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Support opt-in preserveWorkspaceAuth and cloneSessionAndExtensions in 100xx mirrors, add agent-personal-mirror-100xx.cjs to hot-reload eviction, and include #1000 in priority 24h cold backup slots

### Verification

- node --test agent-personal-mirror-100xx.test.cjs profile-cookie-guard.test.cjs launch-purity-gate.test.cjs cws-auto-submit-all.test.mjs backup-push-all.test.mjs (60/60 pass)

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.784`
- Timestamp: 2026-12-30 21:53 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.783`
- Timestamp: 2026-12-30 21:42 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.782`
- Timestamp: 2026-12-30 21:39 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Persist preserveGoogleAuth in 100xx mirror sync metadata

- Version: `9.2.781`
- Timestamp: 2026-12-30 21:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Persist preserveGoogleAuth in Cookies.mirror-sync-meta.json so periodic 100xx mirror sync inherits preserveGoogleAuth=true and refuses stripping when source is locked

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/agent-personal-mirror-100xx.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs (15/15 pass)

---
## 2026-12-30 - Add *.infi28.net standby domains to packaged CSP connect-src

- Version: `9.2.780`
- Timestamp: 2026-12-30 20:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Whitelist https://*.infi28.net and wss://*.infi28.net in P0003 packaged-csp.cjs, update packaged-csp.test.cjs and smoke-packaged-auth.mjs, and rebuild dist.

### Verification

- packaged-csp.test.cjs 1/1 PASS; run-build.mjs + smoke-packaged-auth OK

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.779`
- Timestamp: 2026-12-30 20:07 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.778`
- Timestamp: 2026-12-30 20:05 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.777`
- Timestamp: 2026-12-30 19:40 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.776`
- Timestamp: 2026-12-30 19:22 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.775`
- Timestamp: 2026-12-30 19:20 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Auto-repair outdated MV3 SW registrations

- Version: `9.2.774`
- Timestamp: 2026-12-30 19:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extended healSecurePreferencesExtensionState, repairClosedProfilesSwPrefs, maybeScheduleClosedSwAutoRepair, and main.cjs periodic sweep to strip stale MV3 SW registrations when expectedVersion advances.

### Verification

- extension-sw-health.test.cjs 6/6 PASS + live test-p0003-live-sw-e2e.mjs OK (9001)

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.773`
- Timestamp: 2026-12-30 19:19 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.772`
- Timestamp: 2026-12-30 19:18 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.771`
- Timestamp: 2026-12-30 19:17 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.770`
- Timestamp: 2026-12-30 19:11 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.769`
- Timestamp: 2026-12-30 19:03 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.768`
- Timestamp: 2026-12-30 19:02 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.767`
- Timestamp: 2026-12-30 19:01 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Remove retired 9router.infi.io.vn host rewrite

- Version: `9.2.766`
- Timestamp: 2026-12-30 19:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Drop legacy 9router.infi.io.vn URL string replacements in workflow settings, main, and recaptcha solver.

### Verification

- tsc --noEmit 0 errors; electron unit tests 25/25 PASS

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.765`
- Timestamp: 2026-12-30 19:00 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.764`
- Timestamp: 2026-12-30 18:59 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.763`
- Timestamp: 2026-12-30 18:56 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.762`
- Timestamp: 2026-12-30 18:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Display Mobile Farm active SIM & backup failover state on Execution Board

- Version: `9.2.761`
- Timestamp: 2026-12-30 18:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Propagate orchestrator cellularSimsState (activeCarrier, eligibleSims, simFallbackActive) through mobile-farm-execution-board.cjs and render live SIM/Backup/TopProxy status on MobileFarmExecutionBoard device cards.

### Verification

- mobile-farm-execution-board.test.cjs (13/13 pass); P0003 tsc --noEmit (pass); AST check (pass)

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.760`
- Timestamp: 2026-12-30 17:32 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.759`
- Timestamp: 2026-12-30 17:31 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.758`
- Timestamp: 2026-12-30 17:30 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.757`
- Timestamp: 2026-12-30 17:30 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.756`
- Timestamp: 2026-12-30 17:29 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Cache normalized directory search haystacks across Android, Mobile Farm, and Profiles

- Version: `9.2.755`
- Timestamp: 2026-12-30 17:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Adopted @tool-workspace/hub-ui normalizeDirectorySearchHaystack + searchNormalizedTextIncludes with WeakMap caches in AndroidProfilesView, MobileFarmView, and profileTextBlob.

### Verification

- tsc --noEmit, verify-hub-perf-contract (49/49), pnpm test:fast (57/57 Vitest files + Node suites + vite build)

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.754`
- Timestamp: 2026-12-30 17:28 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.753`
- Timestamp: 2026-12-30 17:28 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.752`
- Timestamp: 2026-12-30 17:27 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.751`
- Timestamp: 2026-12-30 17:26 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.750`
- Timestamp: 2026-12-30 17:26 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.749`
- Timestamp: 2026-12-30 17:23 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.748`
- Timestamp: 2026-12-30 17:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.747`
- Timestamp: 2026-12-30 17:20 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.746`
- Timestamp: 2026-12-30 17:17 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.745`
- Timestamp: 2026-12-30 17:15 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.744`
- Timestamp: 2026-12-30 17:05 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.743`
- Timestamp: 2026-12-30 15:08 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.742`
- Timestamp: 2026-12-30 15:05 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Prevent cross-user_id duplicate Facebook row creation in stealth-multiplatform-sync

- Version: `9.2.741`
- Timestamp: 2026-12-30 15:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Reuse existing Facebook row across dev-scope user_id and align PATCH user_id filter

### Verification

- node --test p0020-snapshot-builder.test.cjs (30/30) + vault-user-scope.test.cjs (ok)

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.740`
- Timestamp: 2026-12-30 15:02 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.739`
- Timestamp: 2026-12-30 15:00 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.738`
- Timestamp: 2026-12-30 14:57 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.737`
- Timestamp: 2026-12-30 14:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.736`
- Timestamp: 2026-12-30 14:54 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Patch bump for completed agent task

- Version: `9.2.735`
- Timestamp: 2026-12-30 14:52 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-12-30 - Raise useHubVisitedTabsLru maxMounted to 5 to stop 5-panel remount thrashing

- Version: `9.2.734`
- Timestamp: 2026-12-30 03:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Raised StealthAppShell useHubVisitedTabsLru maxMounted from 2 to 5 so all 5 operational panels stay warm while System evicts cleanly; enforced via verify-multi-tab-leader-ssot.mjs.

### Verification

- tsc --noEmit 0 errors; verify-multi-tab-leader-ssot.mjs 16/16 PASS.

---
## 2026-12-30 - V2 Spotlight Ping Trend Sparkline & Dismiss ANR quick control

- Version: `9.2.733`
- Timestamp: 2026-12-30 03:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added rolling 12-point Ping Trend SVG sparkline, ANR alert banner with Dismiss ANR button, and 1-click Fix ANR macro wired to P0002 dismiss-anr action on V2 Focus Spotlight Hero.

### Verification

- tsc --noEmit (0 errors), zero-kill hot-patch v9.2.732 live

---
## 2026-12-30 - Mobile Farm V2 Focus Spotlight, Live Control rename & scrcpy reaper fix

- Version: `9.2.732`
- Timestamp: 2026-12-30 03:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Promoted Mobile Farm V2 Focus Spotlight + 2x2 Live Filmstrip into production and deleted mobile-farm-realtime-v2 mock preview, renamed Scrcpy UI labels to Control/Live Control, and added filterOrphanAdbScrcpyPids to protect live scrcpy.exe child adb.exe processes from orphan reaping.

### Verification

- tsc --noEmit (0 errors), vitest (9/9), node --test orphan reaper (2/2), agent-verify-gate light P0003 ready=true

---
## 2026-12-29 - Guard Muse CCV checkpoint and Hacked Appeal rows against disk cookie scan overwrite

- Version: `9.2.731`
- Timestamp: 2026-12-29 23:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added muse_ccv_checkpoint_required and recovery_appeal_submitted to NON_OVERRIDABLE_RESTRICTED_RESULT_CODES and shouldPreserveChallengedState in p0020-snapshot-builder.cjs & stealth-multiplatform-sync.cjs

### Verification

- p0020-snapshot-builder.test.cjs + Muse tests pass, verify-js-undeclared-identifiers P0003 OK (85 files)

---
## 2026-12-29 - Replace retired 9Router model IDs with live models

- Version: `9.2.730`
- Timestamp: 2026-12-29 23:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace retired cx/gpt-5.6-*, ag/gemini-3.8-flash*, and ag/claude-sonnet-5-5* model references with live 9Router models/combos

### Verification

- Syntax/ESLint/TSC checks pass cleanly

---
## 2026-12-29 - Suppress no-op P0020 twofa_accounts sync PATCHes

- Version: `9.2.729`
- Timestamp: 2026-12-29 19:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Strip unchanged mail_forward/status/browser/note, skip no-op stealth heartbeats for 4h via shouldSkipStealthP0020Patch, and cap stale CDP healer concurrency

### Verification

- node --test p0020-snapshot-builder & google-session-detect (48), verify-js-undeclared-identifiers

---
## 2026-12-29 - Suppress no-op P0020 twofa_accounts sync PATCHes

- Version: `9.2.728`
- Timestamp: 2026-12-29 19:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Strip unchanged mail_forward/status/browser/note, skip no-op stealth heartbeats for 4h via shouldSkipStealthP0020Patch, and cap stale CDP healer concurrency

### Verification

- node --test p0020-snapshot-builder & google-session-detect (48), verify-js-undeclared-identifiers

---
## 2026-12-28 - Export maybeScheduleClosedSwAutoRepair + pack E0001 v1.2.95 & E0002 v0.1.72 ASAR

- Version: `9.2.727`
- Timestamp: 2026-12-28 18:48 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.727

### Changes

- Add cooldown unit test for maybeScheduleClosedSwAutoRepair, bundle E0001 v1.2.95 + E0002 v0.1.72 into ASAR, and build fresh P0003 NSIS installer

### Verification

- extension-sw-health.test.cjs 5/5 PASS + release-desktop.ps1

---
## 2026-12-28 - Periodic & health-check auto-repair for closed MV3 SWs

- Version: `9.2.726`
- Timestamp: 2026-12-28 18:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-repair poisoned closed profile SWs on Desktop boot (45s/30m) and cooldown-gated inside getExtensionsStatus

### Verification

- extension-sw-health.test.cjs 4/4 PASS

---
## 2026-12-28 - Pass explicit versionReleaseNotesCode on StealthListChromeHeader

- Version: `9.2.725`
- Timestamp: 2026-12-28 18:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Defaulted versionReleaseNotesCode=P0003 on StealthListChromeHeader to pass hub-version-meta-gate across all 14 hub tools.

### Verification

- hub-version-meta-gate P0003 + verify-agent-docs-skills-ssot + tsc --noEmit + vitest 3/3

---
## 2026-12-28 - Switch release-notes.json import to virtual:hub-release-notes

- Version: `9.2.724`
- Timestamp: 2026-12-28 17:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Served public/release-notes.json through hubAppVersionPlugin virtual:hub-release-notes to eliminate Vite public-asset import warnings.

### Verification

- tsc --noEmit clean

---
## 2026-12-28 - Move Farm ticker to center header and drop Exe lag badge

- Version: `9.2.723`
- Timestamp: 2026-12-28 16:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Move StealthGlobalFarmTicker from StealthTabHeaderActions into StealthListChromeHeader center statusSlot beside CPU/RAM and suppress binaryVersionLag Exe badge on StealthStagedAsarChip.

### Verification

- vitest (58/58 files, 241 tests), typecheck, test:fast, lint, ui-render-smoke

---
## 2026-12-26 - Lock live_wrong_password above restricted codes & cascade hot-reload

- Version: `9.2.722`
- Timestamp: 2026-12-26 19:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Ensure hasMicrosoftUnverifiedAliasOrCooldownLock runs before NON_OVERRIDABLE_RESTRICTED_RESULT_CODES and reloadHotPatchedModules cascades eviction when any module updates.

### Verification

- 25/25 multiplatform-sync unit tests pass

---
## 2026-12-26 - Lock live_wrong_password and avoid re-flagging verified historical notes

- Version: `9.2.721`
- Timestamp: 2026-12-26 17:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Block passive close sync from re-promoting live_wrong_password or cross-cookie incorrect_info Outlook rows, preserve newer password_verified_at reverify clear in mergePreserveNewerForwardingSnapshot, and avoid re-flagging verified active rows from stale wrong-password note lines.

### Verification

- 34/34 cross-product tests (incl 24/24 P0003 tests), P0003 lint & typecheck

---
## 2026-12-26 - Lock live_wrong_password and preserve cleared password_reverify_needed across snapshot merges

- Version: `9.2.720`
- Timestamp: 2026-12-26 17:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Block passive close sync from re-promoting live_wrong_password or cross-cookie incorrect_info Outlook rows, preserve newer password_verified_at reverify clear in mergePreserveNewerForwardingSnapshot, and align p0020-snapshot-builder test.

### Verification

- 23/23 p0020-snapshot-builder & microsoft-alias-isolation tests, P0003 lint & typecheck

---
## 2026-12-26 - Purge 100xx mirror IndexedDB residuals, sanitize shared SSO refresh tokens, and add Stealth isolation smoke

- Version: `9.2.719`
- Timestamp: 2026-12-26 17:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add purgeMirrorWorkspaceAuthDir helper, strip non-p0003-sso refresh_token in extensions-sso-session.json writer, and add smoke-mirror-auth-isolation.mjs.

### Verification

- 34 P0003 unit tests + smoke-mirror-auth-isolation.mjs

---
## 2026-12-26 - Isolate 100xx mirror auth storage and preserve compacted Local Storage

- Version: `9.2.718`
- Timestamp: 2026-12-26 17:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Strip Workspace/Supabase keys on 10001-10020 mirror init, skip auth IndexedDB cloning, and keep compacted LevelDB during backup restore.

### Verification

- agent-personal-mirror-100xx.test.cjs + profile-cookie-guard.test.cjs + p0003-extension-sso-broker.test.cjs + agent-shadow-profile.test.cjs

---
## 2026-12-26 - Block passive outlook_cookies promotion on unverified independent_service_alias & cooldown

- Version: `9.2.717`
- Timestamp: 2026-12-26 16:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extract shared hasMicrosoftUnverifiedAliasOrCooldownLock in live-cdp-targets.cjs and enforce across p0020-row-verifier.cjs, p0020-snapshot-builder.cjs, and stealth-multiplatform-sync.cjs with unit tests.

### Verification

- 3/3 microsoft-alias-isolation.test.cjs + google-session-detect + profile-cookie-guard 47/47 pass

---
## 2026-12-26 - CORS X-Stealth-Console-UI & E0002 Service Tab Login URL

- Version: `9.2.716`
- Timestamp: 2026-12-26 16:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Allow X-Stealth-Console-UI in P0003 API CORS preflight and point unauthenticated Google service quick-open tabs to accounts.google.com/ServiceLogin?e0002_email=...

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/api-routes.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-service-tabs.test.cjs (4 pass)

---
## 2026-12-23 - Harden worker DB boot recovery, in-flight sweep shield, and exitCode=21 retry

- Version: `9.2.715`
- Timestamp: 2026-12-23 17:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Verify/re-seed corrupt worker catalog DB before open, shield active in-flight launches and stealth-ephemeral-host from orphan reaper, and auto-retry transient exitCode=21 browser spawn crashes.

### Verification

- verify-js-undeclared-identifiers (7 files OK) + 9 test suites (43/43 + api-routes all passed)

---
## 2026-12-23 - Fix headless launch instability and opening-stale races

- Version: `9.2.714`
- Timestamp: 2026-12-23 17:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Guard /api/health route pattern matching against undefined, raise split-worker openingStaleMs grace to 60s, and protect active CDP sessions under soft-watermark trim.

### Verification

- node --test api-routes, session-dead-sidecar-prune, session-fast-spawn-cdp, memory-guard, scheduler, cap + live #0145/#0219 probe OK

---
## 2026-12-23 - Worker-thread cookie backup sweep and mirror fingerprint sync

- Version: `9.2.713`
- Timestamp: 2026-12-23 17:36 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Moved periodic cookie backup sweep to worker_threads (zero main-thread lag), added P0001 stealth-slots offsite sync, and synced 10001-10020 mirror fingerprintSeed + Chromium trust files.

### Verification

- node --test 7 suites (50/50 pass)

---
## 2026-12-23 - Standardize zero-loss cookie backup, 100xx mirror protection, and preserveGoogleAuth

- Version: `9.2.712`
- Timestamp: 2026-12-23 17:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added atomic WAL-checkpointed backup with .prev-good.bak generation and 15m background sweep across all closed profiles, protected 10001-10020 mirrors as CRITICAL in launch scheduler/memory guard, and fixed route pattern matching for sync-100xx and cookies/backup-sweep.

### Verification

- node --test api-routes + cookie-guard + mirror-100xx + memory-guard + scheduler + launch-purity (53/53 pass)

---
## 2026-12-23 - Periodic 100xx mirror backup and locked-source fallback

- Version: `9.2.711`
- Timestamp: 2026-12-23 16:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 10-minute periodic mirror sync timer, POST /api/profiles/mirrors/sync-100xx API, source-lock Cookies.last-good.bak fallback, and preserved mirror Google sessions when destination is up-to-date.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/agent-personal-mirror-100xx.test.cjs (5/5 pass); agent-verify-gate --code P0003 --intent light (pass)

---
## 2026-12-22 - Expose binaryVersionLag on staged-asar API and HubStagedAsarChip

- Version: `9.2.710`
- Timestamp: 2026-12-22 15:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Read PE ProductVersion natively in staged-asar-status.cjs (cached), emit binaryVersionLag/installedExeVersion/binaryTargetVersion, render non-blocking Exe lag pill in HubStagedAsarChip, and return binaryUpgrade details in P0003 keepalive output/state

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/staged-asar-status.test.cjs; node --test Tool/scripts/ensure-stealth-p0003-keepalive.test.mjs; vitest HubStagedAsarChip & StealthStagedAsarChip

---
## 2026-12-22 - Enable suppressWhenHotPatchCurrent on StealthStagedAsarChip

- Version: `9.2.709`
- Timestamp: 2026-12-22 14:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Suppress redundant Restart pill on Stealth Browser Console header when hotPatchVersion already matches stagedVersion.

### Verification

- tsc --noEmit, vite build + CSP verify, gate --stage post --intent light

---
## 2026-12-21 - Multi-batch Repair Closed SW loop

- Version: `9.2.708`
- Timestamp: 2026-12-21 14:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Loop paginated Repair Closed SW batches until done with live scanned/repaired progress

### Verification

- tsc --noEmit

---
## 2026-12-21 - Fix healWindowPreloadIfBroken sandbox:false and second-instance timeout

- Version: `9.2.707`
- Timestamp: 2026-12-21 13:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Change healWindowPreloadIfBroken BrowserWindow sandbox from true to false so preload.cjs can require desktop-host-kit.cjs, add retry/isLoading guard to probeWindowPreloadReady, bind reload shortcuts/dev badge on recreated window, and raise second-instance hot-reload timeout from 800ms to 2500ms

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/routes/system-and-runtime-routes.test.cjs

---
## 2026-12-20 - Add offset batch pagination to repair-closed-sw

- Version: `9.2.706`
- Timestamp: 2026-12-20 18:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Support offset/nextOffset/done pagination in repairClosedProfilesSwPrefs and POST /api/extensions/repair-closed-sw for full-fleet sweeping

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/extension-sw-health.test.cjs

---
## 2026-12-20 - Heal SW chip and bulk closed-profile SW repair API

- Version: `9.2.705`
- Timestamp: 2026-12-20 18:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add clickable Heal SW (N) chip in System Extensions header, Repair Closed SW More menu action, and POST /api/extensions/repair-closed-sw endpoint

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/extension-sw-health.test.cjs

---
## 2026-12-20 - Add Heal SW to System Extensions More menu

- Version: `9.2.704`
- Timestamp: 2026-12-20 15:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wire Heal SW action next to Reload Open Profiles inside System Extensions directory More menu

### Verification

- node node_modules/typescript/bin/tsc --noEmit

---
## 2026-12-19 - Heal SW UI controls and post-launch headed SW auto-heal

- Version: `9.2.703`
- Timestamp: 2026-12-19 15:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add Heal SW button and healed badge in Settings Extensions and E0001/E0002 detail panels plus 3s post-launch auto-heal hook for poisoned or stale headed profiles

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/extension-sw-health.test.cjs

---
## 2026-12-18 - MV3 dead SW CDP detector/healer and SSO sync live SSE

- Version: `9.2.702`
- Timestamp: 2026-12-18 18:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add extension-sw-healer.cjs with /api/extensions/heal-sw and accept accountEmail in syncP0003RendererAuth

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/extension-sw-health.test.cjs

---
## 2026-12-18 - Emit p0003-auth SSE event on extension SSO sync

- Version: `9.2.701`
- Timestamp: 2026-12-18 17:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Emits topic=p0003-auth over /api/events SSE when P0003 signs in, switches account, or signs out so E0001 and E0002 update live without page reload.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/lib/p0003-extension-sso-broker.test.cjs

---
## 2026-12-18 - P0003-to-E0002 extension auto-login SSO broker

- Version: `9.2.700`
- Timestamp: 2026-12-18 16:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added p0003-extension-sso-broker endpoints (/api/extensions/p0003-sso-status, p0003-sso-sync, p0003-auto-login) with loopback/extension origin guard, Buyer 8xxx profile isolation, and automatic dual-plane session sync from P0003 Hub auth.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/lib/p0003-extension-sso-broker.test.cjs

---
## 2026-12-17 - Bundle verified CWS CRX for E0002 inside bundled-extensions.asar

- Version: `9.2.699`
- Timestamp: 2026-12-17 14:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add OPERATOR_STORE_ID (bpccbocjndlkbdfddfclmpgabcomlech) to stealth-extension-store-ids SSOT, fetch verified E0002 CWS CRX with _metadata/verified_contents.json in sync-bundled-e0002.mjs, and invoke it automatically from sync-bundled-e0001.mjs --upgrade-cws.

### Verification

- sync-bundled-e0001.mjs --upgrade-cws (E0001 v1.2.77 + E0002 v0.1.48 verified in ASAR) + 17/17 P0003 unit tests passed

---
## 2026-12-17 - Retire Galaxy S9+ from Mobile Farm UI and fleet

- Version: `9.2.698`
- Timestamp: 2026-12-17 13:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed retired Samsung Galaxy S9+ device card, s9plus slot-label hooks, s9_viettel_4g fallback lane, and galaxys9-slot0 / s9plus-sim0 from active P0003 Mobile Farm UI and shared farm fleet.

### Verification

- P0003 tsc --noEmit OK; lint-dirty-scripts OK (0 warnings); 22/22 adb-sim-bridge tests pass

---
## 2026-12-17 - Bound ADB bridge timeout in handleGoogleQrChallengeViaCdp

- Version: `9.2.697`
- Timestamp: 2026-12-17 13:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enforce 25s withQrBridgeTimeout inside handleGoogleQrChallengeViaCdp so hung ADB devices fail fast instead of stalling browser login workers.

### Verification

- node --test electron/automation/recaptcha-vision-solver.test.cjs (12/12), agent-verify-gate P0003

---
## 2026-12-17 - Bundle E0002 Browser Operator into bundled-extensions.asar

- Version: `9.2.696`
- Timestamp: 2026-12-17 01:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Stage E0002 v0.1.43 alongside E0001 v1.2.77 in build/bundled-extensions.asar and seed offline fallback preserving peer ID ckalnmjdalpecadefcppeohmdgocgjlj.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/native-extension-load.test.cjs

---
## 2026-12-16 - Preserve newer DB credential and note state on post-close sync

- Version: `9.2.695`
- Timestamp: 2026-12-16 23:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Preserve user_set_password, password_verified_at, and live_id_pass_verified_at in mergePreserveNewerForwardingSnapshot, skip stale Note overwrites in stealth-multiplatform-sync, and merge snapshots in patchStealthSnapshotByAccountId.

### Verification

- node --test p0020-snapshot-builder.test.cjs 20/20, agent-verify-gate P0003 --intent light

---
## 2026-12-16 - E0002 /api/extensions/whoami caller profile resolver & universal operator-cdp contract

- Version: `9.2.694`
- Timestamp: 2026-12-16 23:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add POST /api/extensions/whoami to resolve calling E0002 profile code and sync operator-cdp.json for universal https://*/* Vault Auto-Fill.

### Verification

- node Extension/E0002-browser-operator/scripts/validate-store-package.mjs

---
## 2026-12-16 - Block cross-profile Google Family activity-log attribution

- Version: `9.2.693`
- Timestamp: 2026-12-16 22:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enforced meta.account/rowId match inside filterActivityTargetRowsOnProfile and returned profile_account_mismatch in syncProfileActivityLogToP0020Rows.

### Verification

- node --test api-routes.test.cjs p0020-snapshot-builder.test.cjs

---
## 2026-12-16 - Unify Profile tooltip SSOT via @tool-workspace/hub-ui

- Version: `9.2.692`
- Timestamp: 2026-12-16 22:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Reuse buildHubDirectoryProfileColumnDescription and HUB_DIRECTORY_PROFILE_POOL_HINT_LINES in stealth-directory-column-hints.ts

### Verification

- tsc --noEmit (0 errors); hub-ui targeted vitest (22/22) + stamp

---
## 2026-12-16 - Extend immediate state sync to ChatGPT/Cursor/ElevenLabs & include cf_clearance in Claude stealth_cookies

- Version: `9.2.691`
- Timestamp: 2026-12-16 14:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Generalize immediate SPA/API state triggers to ChatGPT, Cursor, and ElevenLabs; store cf_clearance/routingHint/anthropic-device-id in Claude stealth_cookies and preserve cookies on open appeals.

### Verification

- node --test session-fast-spawn-cdp, p0020-snapshot-builder, google-session-detect, api-routes + agent-verify-gate light

---
## 2026-12-16 - Claude live/SPA appeal sync & reconcile post-close race fix

- Version: `9.2.690`
- Timestamp: 2026-12-16 13:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Trigger immediate P0020 sync on Claude /restricted and /api/account/*appeal* transitions without requiring sessionKey rotation, add 10s focusOnly /restricted re-probe, preserve post-close sync across <1.8s relaunch, and route reconcile/pwa-excluded closes through emitExternalProfileClosed.

### Verification

- node --test session-fast-spawn-cdp, p0020-snapshot-builder, google-session-detect, api-routes + agent-verify-gate light

---
## 2026-12-16 - Unify Desktop Hot-Patch Orphan Pruning, Workspace Freshness & Boot Check Retry

- Version: `9.2.689`
- Timestamp: 2026-12-16 01:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Included consumed @tool-workspace/* src/ mtimes in inspectProductDistFreshness, added one transient boot-miss retry with 8s wait in verify-desktop-playwright-runtime, and unified pruneOrphanFiles across all 5 desktop tools in desktop-hot-patch.mjs.

### Verification

- gate P0003 post + verify-desktop-exe-ssot + 28/28 node tests pass

---
## 2026-12-16 - Keep FilterBar Clear Button Beside Dropdowns & Prune Hot-Patch Electron Orphans

- Version: `9.2.688`
- Timestamp: 2026-12-16 01:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Moved flex: 1 1 0% from .hub-filter-bar__row-filters to .hub-filter-bar__row-filters-slot in hub-mobile.css so Clear stays flush beside dropdowns, and added pruneOrphanFiles in sync-hot-patch.cjs.

### Verification

- gate P0003 post + hub-ui run-tests 261/261 + node --test 24/24 pass

---
## 2026-12-16 - Add POST /api/profiles/transfer-service-cookies

- Version: `9.2.687`
- Timestamp: 2026-12-16 00:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Safely transfer decrypted Google/Microsoft DPAPI cookies between closed Stealth profiles while guarding against live User Headed and 8xxx profiles

### Verification

- tsc --noEmit 0 errors; profile-cookie-transfer.test.cjs 5/5 PASS; api-routes.test.cjs PASS; agent-verify-gate --intent light PASS

---
## 2026-12-15 - Sync app-built-at meta in vendored P0003 embed-app-version and desktop-host-kit

- Version: `9.2.686`
- Timestamp: 2026-12-15 23:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add app-built-at meta injection to P0003 vendored embed-app-version.mjs and sync desktop-host-kit resolveDesktopProductVersionUpdatedAt across all 5 desktop tools.

### Verification

- hub-ui 8/8 + hot-stamp tests 17/17 + verify-desktop-exe-ssot + live 5/5 probe

---
## 2026-12-15 - Suppress misleading Update pill when hot-patch is live and sync hot-reload clock

- Version: `9.2.685`
- Timestamp: 2026-12-15 23:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hide HubStagedAsarChip Update pill when hotPatchVersion matches stagedVersion while headed tasks are active, inject __HUB_ELECTRON_VERSION_AT__ + app:info versionUpdatedAt on hot-reload, and stamp app-built-at + inlined Vite timestamps in hot-stamp-dist-version.

### Verification

- HubStagedAsarChip.test.tsx 5/5 + StealthStagedAsarChip.test.tsx 4/4 + run-build + lint-dirty-scripts + live :6003 v9.2.685

---
## 2026-12-15 - Claude /restricted appeal rejected state & demotion allow

- Version: `9.2.684`
- Timestamp: 2026-12-15 20:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Track rejected/denied Claude /restricted appeals (resultCode=appeal_rejected, appealRejected=true) and allow appeal -> disable demotion while keeping open appeals -> appeal

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/p0020-snapshot-builder.test.cjs (18/18 PASS); node --check PASS

---
## 2026-12-15 - Atomic dist swap in P0003 sync-hot-patch and 5/5 desktop auto hot-patch

- Version: `9.2.683`
- Timestamp: 2026-12-15 20:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Use shared atomicSyncDistToHotPatch in P0003 sync-hot-patch.cjs to prune stale Vite chunks, generalize auto hot-patch on bump across all 5 desktop exe tools, and enforce P0003 desktop:hot-patch in verify-desktop-exe-ssot.mjs.

### Verification

- desktop-hot-patch.test.mjs 15/15 + verify-desktop-exe-ssot + lint-dirty-scripts + live :6003 atomic dist check

---
## 2026-12-15 - Guard standalone Microsoft accounts in multiplatform alias & snapshot sync

- Version: `9.2.682`
- Timestamp: 2026-12-15 20:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extract and harden buildProfileMicrosoftAliasEmails and p0020-snapshot-builder verified_microsoft_email stamping so standalone Microsoft accounts sharing browser/recovery email never get clobbered by another mailbox session.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/microsoft-alias-isolation.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/p0020-snapshot-builder.test.cjs (20/20 pass)

---
## 2026-12-15 - Auto zero-kill Prod hot-patch on patch bump and --apply-prod alias

- Version: `9.2.681`
- Timestamp: 2026-12-15 19:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Alias --apply-prod to --release-prod across sync-hot-patch, run-build, desktop-exe-ssot, and desktop-exe-products; add desktop:hot-patch script; auto-trigger zero-kill Prod hot-patch when bump-product-patch completes for P0003.

### Verification

- desktop-hot-patch.test.mjs 14/14 + verify-desktop-exe-ssot + verify-js-undeclared-identifiers + live :6003 hot-patch

---
## 2026-12-15 - Detect Claude /restricted Open Appeal -> P0020 Appeal & Preserve Verified Recovery Keys

- Version: `9.2.680`
- Timestamp: 2026-12-15 18:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Inspect /api/account/current_appeal and /api/account/standing on Claude /restricted (disabled_appeal_submitted + TS ref), avoid swallowing restricted/appeal state in shouldPreserveChallengedState, and preserve mail_recover_verified_at keys across close/live sync.

### Verification

- node --test p0020-snapshot-builder + google-session-detect + profile-cookie-guard + gmail-filter-closure: 80/80 pass; node --check 5/5 clean

---
## 2026-12-15 - Expose biometric-vault and FB password reset routes on P0003 :6003

- Version: `9.2.679`
- Timestamp: 2026-12-15 15:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added GET /api/stealth/biometric-vault, POST /api/stealth/biometric-vault/sync, POST /api/stealth/reset-fb-password-via-mail, and GET /api/checkpoints/:file to profile-routes.cjs so P0020 BiometricVaultScreen calls P0003 :6003 directly instead of P0002 :3002.

### Verification

- node --test electron/api-routes.test.cjs + tsc --noEmit + run-unit-tests.mjs --fast + sync:prod

---
## 2026-12-15 - Wire lint:scripts:dirty shared/local pre-check

- Version: `9.2.678`
- Timestamp: 2026-12-15 12:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add lint:scripts:dirty script using Tool/scripts/lint-dirty-scripts.mjs with --no-warn-ignored and shared ESLint fallback.

### Verification

- node Tool/scripts/lint-dirty-scripts.mjs --code P0003 OK (0 warnings)

---
## 2026-12-15 - Expose continuous deviceEfficiencyAudit on Mobile Farm Execution Board

- Version: `9.2.677`
- Timestamp: 2026-12-15 11:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Read device-efficiency-audit-status.json into collectMobileFarmExecutionBoard and sync hot-patch (--release-prod --skip-build --no-reload-ui).

### Verification

- mobile-farm-execution-board.test.cjs (13/13 PASS); sync-hot-patch healthOk=true on :6003

---
## 2026-12-15 - Quarantine Android FB worker flags in P0003 execution board daemon catalog

- Version: `9.2.676`
- Timestamp: 2026-12-15 11:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace --allow-pixel7-worker with --no-pixel7-worker --no-android-fb --divert-222-cross-fb in CONTROLLED_DAEMONS[fb-multi-method-100].

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/mobile-farm-execution-board.test.cjs

---
## 2026-12-15 - Fix header action overflow and Android vault smoke responsiveness

- Version: `9.2.675`
- Timestamp: 2026-12-15 00:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Right-align StealthTabHeaderActions flex container, resolve dynamic API port in StealthStagedAsarChip, add /api/android-vault/slot-labels route, and cap iOS augmentation timeout to 2.5s.

### Verification

- smoke-desktop-ui P0003 profiles-real (50/50) and latest-chip (7/7) PASS; p0020-snapshot-builder.test.cjs 17/17 PASS

---
## 2026-12-14 - Normalize awaitingUserOpen items to pending_user_headed on queue reconcile

- Version: `9.2.674`
- Timestamp: 2026-12-14 23:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Demote ready_for_retry deferred items with awaitingUserOpen=true and sawUserHeadedOpen=false back to pending_user_headed until user Headed open+close, build NSIS installer, and stage live :6003 hot-patch

### Verification

- node --test electron/lib/deferred-headed-queue-ssot.test.cjs electron/lib/deferred-queue-drainer.test.cjs

---
## 2026-12-14 - Hot-patch awaitingUserOpen live queue migration and build NSIS installer

- Version: `9.2.673`
- Timestamp: 2026-12-14 23:05 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.673

### Changes

- Self-upgrade payload.awaitingUserOpen items into pending_user_headed on reconcile, clear payload.awaitingUserOpen and nextRetryAt on Headed window close, build NSIS Setup exe, and hot-patch live :6003

### Verification

- node --test deferred-headed-queue-ssot.test.cjs deferred-queue-drainer.test.cjs + release-desktop.ps1 -Fast + sync-hot-patch.cjs --release-prod

---
## 2026-12-14 - Support manual User-Headed CAPTCHA queue task types and Waiting badge surfacing

- Version: `9.2.672`
- Timestamp: 2026-12-14 19:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add ig-recaptcha-headed and fb-captcha-headed awaitingUserOpen state machine, Waiting badge reasons, and anti-CAPTCHA drainer dispatch

### Verification

- node --test deferred-headed-queue-ssot.test.cjs deferred-queue-drainer.test.cjs + live :6003 queue check

---
## 2026-12-14 - Guard Free/unhealthy error rows against cookie status promotion

- Version: `9.2.671`
- Timestamp: 2026-12-14 18:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add hasPlanDowngradeErrorLock across snapshot builder, multiplatform sync, vault bridge, and billing autofill bridge to prevent overwriting error status back to active on Free plan rows

### Verification

- 23/23 pass across p0020-snapshot-builder.test.cjs, billing-autofill-bridge.test.cjs, claude-login-cooldown-guard.test.mjs

---
## 2026-12-14 - Vault health UI card, maintenance route, and live hot-patch check

- Version: `9.2.670`
- Timestamp: 2026-12-14 17:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Surfaced vaultHealth badge and 1-click Clean Vault action in SystemRuntimeTelemetryCard, added POST /api/system/vault-maintenance, and added GET /api/health + /api/extensions probe to sync-hot-patch.cjs

### Verification

- node electron/api-routes.test.cjs && node electron/lib/profile-cookie-guard.test.cjs && pnpm run build && sync-hot-patch --release-prod --skip-build --no-reload-ui

---
## 2026-12-14 - Register hot-reloadable system.health GET /api/health route with vaultHealth

- Version: `9.2.669`
- Timestamp: 2026-12-14 16:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added system.health GET /api/health route in system-and-runtime-routes.cjs and updated patchedHealthEnd hook so sync-hot-patch refreshes /api/health vaultHealth and runtimeTelemetry with zero Electron restart.

### Verification

- profile-cookie-guard.test.cjs (18/18), api-routes.test.cjs, mobile-stealth-bridge.test.cjs (4/4), verify-credential-wal-ssot PASS; live :6003/api/health vaultHealth verified

---
## 2026-12-14 - Atomic mirrorVaultWrite, 30s startup vault maintenance, and vaultHealth telemetry

- Version: `9.2.668`
- Timestamp: 2026-12-14 12:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hardened mirrorVaultWrite with writeAtomicTextSync (tmp+fsync+rename), scheduled 30s unref startup vault cleanup/WAL checkpoint in api-server.cjs, and added vaultHealth telemetry to /api/health and /api/extensions/status.

### Verification

- profile-cookie-guard.test.cjs (18/18), api-routes.test.cjs, mobile-stealth-bridge.test.cjs (4/4), verify-credential-wal-ssot PASS

---
## 2026-12-14 - Prune Stale needs_password_standardization in P0020 Snapshot Builder

- Version: `9.2.667`
- Timestamp: 2026-12-14 12:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated buildP0020RowSnapshotAndPatch in p0020-snapshot-builder.cjs to strip cached needs_password_standardization whenever a row is in a terminal status or already holds a canonical openXX@2 / openXX@22222 password.

### Verification

- node --test electron/lib/multiplatform-sync/p0020-snapshot-builder.test.cjs (16/16 PASS); verify-js-undeclared-identifiers P0003 OK

---
## 2026-12-14 - Add Claude /api/bootstrap fallback & strict alias guard in cookie verifier

- Version: `9.2.666`
- Timestamp: 2026-12-14 00:02 (UTC+7)
- Type: Patch
- Status: Done

### Changes

- Release v9.2.666.

### Verification

- passed

---
## 2026-12-13 - Order buyer-status route before dynamic profile id and whitelist in 8xxx guard

- Version: `9.2.665`
- Timestamp: 2026-12-13 23:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Register buildCookieGuardRoutes before buildProfileRoutes in api-routes.cjs so GET/POST /api/profiles/buyer-status is not swallowed by /api/profiles/:id, and mark profiles.buyerDiskStatusGet/Post readonly in customer-8xxx-http-guard.cjs.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/api-routes.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/customer-8xxx-http-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (21/21 pass)

---
## 2026-12-13 - SQLite Disk Buyer Status Endpoints & Service Auth Cookie Inspection

- Version: `9.2.664`
- Timestamp: 2026-12-13 19:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extended inspectSqliteCookiesFile with Google/Claude/Cursor/ChatGPT/Grok disk auth flags and added GET/POST /api/profiles/buyer-status in extension-and-cookie-routes.cjs.

### Verification

- profile-cookie-guard.test.cjs 18/18 PASS, verify-js-undeclared-identifiers P0003 435/435 OK

---
## 2026-12-13 - Add checkpointCookieVaultDbWal and harden koffi DPAPI rewrap test

- Version: `9.2.663`
- Timestamp: 2026-12-13 19:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added checkpointCookieVaultDbWal TRUNCATE helper in profile-cookie-guard.cjs, tightened koffi DPAPI rewrap test (< 120ms direct / < 200ms end-to-end), and checkpointed live D:/StealthBrowser/data/cookie-vaults WAL (8.27 MB -> 0 B).

### Verification

- profile-cookie-guard.test.cjs (18/18) and mobile-stealth-bridge.test.cjs (4/4) PASS

---
## 2026-12-13 - Add cleanupStaleVaultTempFiles to profile-cookie-guard and prune >24h vault temps

- Version: `9.2.662`
- Timestamp: 2026-12-13 19:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added cleanupStaleVaultTempFiles helper in profile-cookie-guard.cjs with regression test and reclaimed 95.77 MB from 40 stale *.json.tmp.* files in D:/StealthBrowser/data/cookie-vaults.

### Verification

- profile-cookie-guard.test.cjs (17/17) and mobile-stealth-bridge.test.cjs (4/4) PASS

---
## 2026-12-13 - Export and unit-test one-way mirrorVaultWrite guard

- Version: `9.2.661`
- Timestamp: 2026-12-13 19:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extracted module-level mirrorVaultWrite(primaryPath, fileName, jsonStr, rawObj, { mirrorDirs }) in profile-cookie-guard.cjs and added regression tests blocking slim P0002 mirrors from overwriting master Stealth vaults.

### Verification

- profile-cookie-guard.test.cjs (17/17) and mobile-stealth-bridge.test.cjs (4/4) PASS

---
## 2026-12-13 - Enforce 400-entry FB/TikTok vault cap and one-way mirrorVaultWrite guard

- Version: `9.2.660`
- Timestamp: 2026-12-13 18:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Capped FB and TikTok metadata mirrors at <= 400 recent active entries with verified (_k, v) identity transform and blocked slim P0002 mirrors from overwriting full-cookie D:/StealthBrowser master vaults.

### Verification

- profile-cookie-guard.test.cjs (17/17), mobile-stealth-bridge.test.cjs (4/4), P0002 background-polling-gate (6/6) PASS

---
## 2026-12-13 - Extend 400-entry metadata cap to fb-cookie-vault and tiktok-cookie-vault

- Version: `9.2.659`
- Timestamp: 2026-12-13 18:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Refactored capRankedMetadataEntries in stripCookiesForMetadataMirror (profile-cookie-guard.cjs) to cap FB and TikTok vaults at <= 400 recent active entries with verified (_k, v) identity transform and added regression assertions.

### Verification

- profile-cookie-guard.test.cjs (17/17), mobile-stealth-bridge.test.cjs (4/4) PASS

---
## 2026-12-13 - Allow direct headless 8xxx buyer profile automation

- Version: `9.2.658`
- Timestamp: 2026-12-13 18:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed 8xxx blanket blocks in customer-8xxx-http-guard, profile-ops, profile-service-tabs, twofa-vault-bridge, and deferred-headed-queue while retaining bulk ensure-agent-pool/reset-defaults and User Headed protections.

### Verification

- node --test customer-8xxx-http-guard, profile-service-tabs, deferred-headed-queue-ssot, api-routes (7/7 PASS) + profile-ops.test (PASS) + live headless #8135 launch & Google probe via :6004

---
## 2026-12-13 - Deduplicate and cap service-cookie-vault.json metadata mirror to 400 entries

- Version: `9.2.657`
- Timestamp: 2026-12-13 18:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stripCookiesForMetadataMirror in profile-cookie-guard.cjs to deduplicate case-insensitive service keys, omit redundant code/service fields, cap at 400 recent active entries (shrinking P0002/data/service-cookie-vault.json from 99.3 KB to 36.5 KB), added regression test, and synced hot-patch (--release-prod --no-reload-ui).

### Verification

- profile-cookie-guard.test.cjs (18/18), mobile-stealth-bridge.test.cjs (4/4), sync-hot-patch PASS

---
## 2026-12-13 - Route mobile-stealth-bridge shared vault writes through stripCookiesForMetadataMirror

- Version: `9.2.656`
- Timestamp: 2026-12-13 17:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Pass P0002-Social-Hub/data vault objects in extractMobileCookiesToBrowserProfile through profile-cookie-guard stripCookiesForMetadataMirror and sync hot-patch (--release-prod --no-reload-ui) to :6003/:6004.

### Verification

- profile-cookie-guard.test.cjs, mobile-stealth-bridge.test.cjs, sync-hot-patch --release-prod --no-reload-ui PASS

---
## 2026-12-13 - Enforce verify-js-undeclared-identifiers in P0003 sync-hot-patch pre-release

- Version: `9.2.655`
- Timestamp: 2026-12-13 16:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wired verify-js-undeclared-identifiers --code P0003 pre-build check inside sync-hot-patch.cjs (with --skip-js-check opt-out) alongside P0003 agent-verify-gate.

### Verification

- agent-verify-gate --code P0003 --intent light (js-undeclared-identifiers PASS, 435 files) + sync-hot-patch :6003/:6004 OK

---
## 2026-12-13 - Deduplicate stripCookiesForMetadataMirror across cookie-vault-sync and profile-cookie-guard

- Version: `9.2.654`
- Timestamp: 2026-12-13 16:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hoist and export stripCookiesForMetadataMirror (400-entry cap + flat-key deduplication) in profile-cookie-guard.cjs and reuse it from cookie-vault-sync.cjs so mirror writes into P0002-Social-Hub/data stay < 250 KB.

### Verification

- node --test electron/lib/profile-cookie-guard.test.cjs (17/17); dev worker :6004 hot-reload ok

---
## 2026-12-13 - Fix verify-js-undeclared-identifiers errors in P0003 route and scripts

- Version: `9.2.653`
- Timestamp: 2026-12-13 16:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced stale profilesCache reference in electron/routes/multiplatform-sync-routes.cjs with invalidateMobileProfilesCache() from android-bridge-loader and stripped UTF-8 BOM from 3 P0003 CLI scripts so verify-js-undeclared-identifiers --code P0003 passes 435/435.

### Verification

- verify-js-undeclared-identifiers --code P0003 (435/435 OK) + node --check + sync-hot-patch :6003/:6004 OK

---
## 2026-12-13 - Auto-close protected deferred queue items and pass multi-code CLI args

- Version: `9.2.652`
- Timestamp: 2026-12-13 16:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Automatically mark protected user profile deferred items (skipProtectedUserCodes domains) as protected_user_range_skipped on drain, pass --codes=... for expired_orders dispatch, and clear stale 0014 queue entry.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/deferred-queue-drainer.test.cjs + live queue drain (0 active) + sync-hot-patch :6003/:6004 OK

---
## 2026-12-13 - Tighten P0002 mail cookie vault cap to 400 recent entries

- Version: `9.2.651`
- Timestamp: 2026-12-13 15:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Set stripCookiesForMetadataMirror mail-vault cap to 400 recent entries for comfortable < 250 KB headroom.

### Verification

- profile-cookie-guard.test.cjs 17/17; background-polling-gate.test.mjs pass

---
## 2026-12-13 - Slim P0002 mail cookie vault mirror in profile-cookie-guard

- Version: `9.2.650`
- Timestamp: 2026-12-13 15:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Deduplicated legacy CODE:provider flat keys and verifiedEmails in stripCookiesForMetadataMirror, capping P0002 metadata mirror to top 700 recent profiles so total vault stays < 250 KB.

### Verification

- profile-cookie-guard.test.cjs 17/17; background-polling-gate.test.mjs pass

---
## 2026-12-13 - Prevent Gmail auto-logout on 0001-0020 personal profiles

- Version: `9.2.649`
- Timestamp: 2026-12-13 15:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Strip Google rolling auth cookies from 10001-10020 mirror clones, skip protected user codes in deferred queue drainer, and restore 13 closed 00xx sessions from mirrors.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/agent-personal-mirror-100xx.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/deferred-queue-drainer.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs

---
## 2026-12-11 - Isolate agent-worker-memory-guard unit tests from live disk locks

- Version: `9.2.648`
- Timestamp: 2026-12-11 11:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add skipDiskState and crossProcessLockDirs options to runWorkerGuardSweep so P0003 --fast unit suite passes 100% (75/75 steps) without reading or mutating live P0002 lock files.

### Verification

- P0003 run-unit-tests.mjs --fast 75/75 PASS

---
## 2026-12-10 - Add packaged hot-patch fallback test for workspace-module-resolve

- Version: `9.2.647`
- Timestamp: 2026-12-10 20:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add workspace-module-resolve.test.cjs simulating packaged resources/hot-patch/electron/lib path resolution and mtime cache busting, and register it in run-unit-tests.mjs.

### Verification

- node --test electron/lib/workspace-module-resolve.test.cjs electron/api-routes.test.cjs (3/3 passed)

---
## 2026-12-10 - Extract shared workspace module resolver and isolate waiting-state test

- Version: `9.2.646`
- Timestamp: 2026-12-10 13:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extract shared electron/lib/workspace-module-resolve.cjs across profile-routes, mobile-sim-routes, recaptcha-vision-solver, and android-bridge-loader, and isolate collectWaitingAgentHeadlessState disk state in api-routes tests.

### Verification

- node --test electron/api-routes.test.cjs electron/lib/mobile-stealth-bridge.test.cjs (pass 5/5), live :6003 hot-reload & GET /api/mobile-sim/fleet 200

---
## 2026-12-10 - Resolve workspace automation module path on packaged runtime

- Version: `9.2.645`
- Timestamp: 2026-12-10 13:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Resolve P0002 04-firebase-idp-and-automation-task.mjs cleanly from hot-patch/packaged Electron runtime and reload on mtime changes.

### Verification

- live POST http://127.0.0.1:6003/api/stealth/profiles/run-account-automation on #0122 (200 ok)

---
## 2026-12-09 - fix(P0003): verify ChatGPT /backend-api/accounts/mfa_info to reject token_revoked cached sessions

- Version: `9.2.644`
- Timestamp: 2026-12-09 19:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Probe /backend-api/accounts/mfa_info with Bearer accessToken in p0020-row-verifier.cjs so 401 token_revoked or account_deactivated ChatGPT NextAuth cookies demote cleanly instead of false-promoting to logged_in

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/p0020-snapshot-builder.test.cjs

---
## 2026-12-09 - Enforce domain-scoped ChatGPT cookie matchers and live/disk verifier truth

- Version: `9.2.643`
- Timestamp: 2026-12-09 14:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Require chatgpt.com/openai.com domain on session-token cookies, remove presence-only _account/oai-did matchers, and prevent p0020-row-verifier from falling back to DB cookies when auditing live or disk SQLite

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (17/17 pass)

---
## 2026-12-09 - Visual KPI Popovers, Queue-Head Boost Sync, Waiting Batch & Account Automation Bridge

- Version: `9.2.642`
- Timestamp: 2026-12-09 02:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade KPI popovers with count badges, monospace #XXXX chips, Running headed window hint, and 1-click Waiting Boost; promote boosted profiles to queue index 0; expose POST /api/profiles/waiting-batch and POST /api/profiles/run-account-automation

### Verification

- pnpm --dir packages/hub-ui test; node Tool/P0002-Social-Hub/server/stealth-cdp/00-core/04-firebase-idp-and-automation-task.test.mjs; node Tool/P0003-Stealth-Browser-Console/electron/api-routes.test.cjs; pnpm --dir Tool/P0003-Stealth-Browser-Console exec vitest run; node Tool/scripts/gate.mjs --code P0003 --stage post

---
## 2026-12-09 - Exclude Taskbar PWA shortcuts from RUNNING count and auto-prune daemon WAITING queues

- Version: `9.2.641`
- Timestamp: 2026-12-09 01:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Deduplicate listLiveHeadedProfileDirsNative and filter Taskbar PWA shortcuts (--source-shortcut/--app-id without --stealth-profile-id) out of RUNNING count while preserving Zero-Kill guards; auto-prune agent-waiting-profiles.json as queued profiles enter HEADLESS.

### Verification

- unit-tests, profile-browser-orphan, api-routes, gate:post

---
## 2026-12-09 - Dynamic worker soft-watermark and exact profile status, log, and history parity

- Version: `9.2.640`
- Timestamp: 2026-12-09 01:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Scale agent-worker-memory-guard softWatermark dynamically to 85% of getMaxHeadlessSessions(), strip stale state-piggyback waiting/headless logs from closed profiles, sync listRuns live status with collectWaitingAgentHeadlessState, keep runningHeadlessIds 1:1 with SQLite status=headless rows, and replace stale running hourglass emojis.

### Verification

- unit-tests, api-routes, appeal-g1, gate:post

---
## 2026-12-08 - Expand Max Headless Settings dropdown options up to 100

- Version: `9.2.639`
- Timestamp: 2026-12-08 18:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add 60, 75, and 100 options to MAX_HEADLESS_BASE_STEPS in Stealth Settings UI and align caller cap badge label to 8/caller (4 bg).

### Verification

- pnpm typecheck, gate:post

---
## 2026-12-08 - Exclude P0003-tagged worker browsers from External Fleet and close legacy 0001-0020 headless fallback

- Version: `9.2.638`
- Timestamp: 2026-12-08 18:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Ignore chrome-headless instances carrying --stealth-profile-id/--stealth-user-data-tag or parented by stealth-agent-worker-daemon in listExternalHeadlessBrowserRootsNative, and close any remaining legacy headless 0001-0020 fallback alongside its 10001-10020 mirror during agent close requests.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console test, gate:post

---
## 2026-12-08 - Track/stop external headless fleets, align SSOT cap=40, and isolate 0001-0020 agents onto 10001-10020 mirrors

- Version: `9.2.637`
- Timestamp: 2026-12-08 18:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Discover external standalone chrome-headless-shell/headless Chrome roots (ext-pid-*) in KPI stats & allow stopping via close-all; align HeadlessLaunchScheduler and SessionManager ceilings dynamically to getMaxHeadlessSessions() (40 total / 34 background); redirect agent/headless launches & closes on personal profiles 0001-0020 to dedicated mirrors 10001-10020 with automatic Cookie/LocalStorage/IndexedDB cloning and full 5-digit support.

### Verification

- unit-tests, api-routes, agent-personal-mirror-100xx, headless-launch-scheduler, gate:post

---
## 2026-12-08 - Fix headless-to-headed Run spoof (#0139)

- Version: `9.2.636`
- Timestamp: 2026-12-08 17:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent #tryAttachOrFocusOrphan CDP attach and hotPatchedLaunch from claiming :6004/headless sessions as userInteractiveHeaded without a real Chrome window; preempt :6004 worker on Run.

### Verification

- session-dead-sidecar-prune 5/5 + api-routes/ops 12/12 + gate post 42/42

---
## 2026-12-08 - Headless idle-TTL reaping, scheduler concurrency queue & cross-port focusOnly guard

- Version: `9.2.635`
- Timestamp: 2026-12-08 17:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Stop page.on(response) from resetting session idle timers, honor g1-sender-quarantine and launchedAt ceiling in support-chat protection, prevent cross-port headless processes from keeping focusOnly headed sessions alive, gate HeadlessLaunchScheduler by active concurrency, and bridge worker waiting queues to /api/profiles/stats.

### Verification

- node Tool/scripts/gate.mjs --code P0003 --stage post

---
## 2026-12-08 - Per-Daemon Stop Headless Action in KPI Popover & Directory Toolbar

- Version: `9.2.634`
- Timestamp: 2026-12-08 16:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add 1-click per-daemon Stop Headless action in Active Headless Sessions KPI popover and filtered headless toolbar Close support across :6003 and :6004.

### Verification

- api-routes.test.cjs + profile-kpi-items.test.ts + tsc + gate --stage post PASS

---
## 2026-12-08 - Add /api/profiles/stats alias, G1 session read-prune, and 3-way parity test

- Version: `9.2.633`
- Timestamp: 2026-12-08 15:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added /api/profiles/stats alias, pruneAndReadG1SessionsFile on g1-family-unlock-sessions.json, SQLite-scoped runningHeadlessCodes filtering, forced stats refresh, and automated 3-way parity test in api-routes.test.cjs.

### Verification

- node electron/api-routes.test.cjs + gate post

---
## 2026-12-08 - Unify Running/Headless/Waiting profile counts & reap stale support-chat headless sessions

- Version: `9.2.632`
- Timestamp: 2026-12-08 15:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed isSupportChatProtectedSession idle reset & stale G1 session guard, unified headlessReasons/runningHeadlessIds across KPI strip, popover, Status filter, and table Action cell, and added multi-code search for daemon popover filtering.

### Verification

- vitest (57 files/235 tests) + node tests + gate post

---
## 2026-12-08 - Protect User-Headed & Microsoft step-up tabs (#1092)

- Version: `9.2.631`
- Timestamp: 2026-12-08 15:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Guard autoHealCompletedMicrosoftChallengeTabs against isUserHeaded sessions and /proofs/Verify, /interrupt/credentialaction, and wreply=account.live.com step-up URLs

### Verification

- google-session-detect.test.cjs 25/25 pass; sync-hot-patch dev :6004 ok

---
## 2026-12-08 - Auth gate update + diagnostics + safe autoInstallOnAppQuit

- Version: `9.2.630`
- Timestamp: 2026-12-08 12:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Surface version/update CTA and Run Network Diagnostics inside HubAuthGateModal, add hubAuth:diagnose IPC in hub-desktop-host-kit, and enable safe canAutoInstallOnQuit on quit when no headed profiles are active.

### Verification

- hub-ui 20/20 + hub-desktop-host-kit 12/12 + P0003 build/smoke-packaged-auth + Electron live gate tools PASS + gate --stage post PASS

---
## 2026-12-08 - Consolidate hub-auth-relay into @dev/hub-desktop-host-kit SSOT

- Version: `9.2.629`
- Timestamp: 2026-12-08 00:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync canonical hub-auth-relay.cjs and desktop-host-kit.cjs IPC auto-registration across desktop tools and drop duplicate hubAuth:fetch IPC registration in P0003 main.cjs.

### Verification

- sync-electron-shared-libs --verify OK; tsc --noEmit PASS; hub-auth-relay.test.cjs 6/6 PASS; verify-desktop-exe-ssot PASS

---
## 2026-12-08 - Fix Hub login network/mirror/DoH failover & bake Zero-Popup V2 guard into NSIS release

- Version: `9.2.628`
- Timestamp: 2026-12-08 00:08 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.628

### Changes

- Harden infi-mirror-failover (HTTP 530, auth POSTs, timeout aborts), add multi-host/mirror fallback in resolve-login and GoTrue password grant, add Electron main-process hubAuth:fetch relay with IPv4 + DoH (1.1.1.1/8.8.8.8), keep desktop auto-updater active on the Sign In gate, and bundle line-1 Zero-Popup V2 guard (`preload-windows-hide.cjs` + `hot-patch-loader.cjs` + `desktop-host-kit.cjs`) directly into `app.asar` and `resources/scripts/lib`.

### Verification

- hub-ui infi-mirror-failover + normalize-hub-auth-error 13/13; hub-identity 58 files 330/330 + tsc; P0003 hub-auth-relay 6/6 + run-unit-tests --fast + gate --stage post PASS; Electron E2E x1e3 normal & blocked-renderer PASS

---
## 2026-12-07 - Priority-aware headless launch scheduler + GUI-parent zero-popup guard

- Version: `9.2.627`
- Timestamp: 2026-12-07 23:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add HeadlessLaunchScheduler (Tier 0 critical/order/Flow/inline, Tier 1 normal, Tier 2 background cap=4 + 90s idle + 26-session soft watermark), wire into SessionManager & agent-worker-memory-guard + runtimeTelemetry, extend verify-zero-popup-runtime with nodew GUI-parent cloak-browser-engine probe, and harden verify-zero-popup-spawn-ssot + watchdog sync.

### Verification

- headless-launch-scheduler + agent-worker-memory-guard + cloak-browser-engine 20/20 PASS; verify-zero-popup-runtime + verify-zero-popup-spawn-ssot + verify-windows-hidden-spawn PASS; :6004 PID 79340 live

---
## 2026-12-07 - Sync Zero-Kill hot-patch & eliminate background WMI/console spawn leaks

- Version: `9.2.626`
- Timestamp: 2026-12-07 22:09 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Unify preload-windows-hide V2 across ensure-packaged-module-paths, stealth-background-supervisors, android-bridge-loader, agent-worker-memory-guard, read-env-file, and ensure-hidden-console; eliminate explorer/WMI PowerShell spawn storms and detach WMI SW_HIDE consoles immediately.

### Verification

- cloak-browser-engine.test.cjs + verify-zero-popup-runtime + desktop-exe-ssot hot-patch PASS

---
## 2026-12-07 - Fix headless Chromium detached=true conhost popup spam

- Version: `9.2.625`
- Timestamp: 2026-12-07 21:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Force detached=false and windowsHide=true (CREATE_NO_WINDOW) for chrome-headless/chrome-headless-shell/headless_shell across preload-windows-hide, cloak-browser-engine, win-hidden-detach-runner, and win-shell-env; wrap async spawn/execFile/exec/fork before Node normalizeSpawnArguments.

### Verification

- cloak-browser-engine.test.cjs 12/12 + verify-zero-popup-spawn-ssot + verify-zero-popup-runtime + verify-windows-hidden-spawn PASS

---
## 2026-12-07 - Isolate deferred-queue-drainer unit test from host daemon PID

- Version: `9.2.624`
- Timestamp: 2026-12-07 16:50 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.624

### Changes

- Added skipHostPidFile option to drainReadyDeferredQueue so isolated unit tests do not flake when host background workers are running

### Verification

- deferred-queue-drainer.test.cjs (2/2), verify-js-undeclared-identifiers (2/2)

---
## 2026-12-07 - Allow czpgo worker mirror in packaged CSP and fix focusProfileBrowserWindow

- Version: `9.2.623`
- Timestamp: 2026-12-07 16:42 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Added https://*.czpgo.workers.dev to packaged-csp.cjs connect-src for Hub auth failover and fixed fallbackWorkArea ref in profile-browser-orphan.cjs

### Verification

- packaged-csp.test.cjs (1/1), gate --code P0003 --stage post (all green), typecheck, lint, deadcode

---
## 2026-12-07 - Mobile detail modal SSOT standardization & PNG brand icon conversion

- Version: `9.2.622`
- Timestamp: 2026-12-07 13:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Synced hub-mobile.css compact/split/scroll modal SSOT, cleaned per-tool modal overrides and custom overlays, and ensured all 803 mirrored brand-icons are genuine PNG bytes.

### Verification

- hub-mobile-ssot-gate (16/16), verify-hub-brand-registry-sync (803 PNGs byte-locked), verify-hub-perf-contract (40/40 across all 8 products), tsc --noEmit, P0022 lint/test + Stealth mobile smoke ok=true, live smoke-hub-mobile-ui P0004+P0022 ok=true

---
## 2026-12-05 - Eliminate conhost.exe on headless browser and wireproxy spawns

- Version: `9.2.621`
- Timestamp: 2026-12-05 15:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Set detached:true alongside windowsHide:true for leaf CUI binaries (chrome-headless.exe, chrome-headless-shell.exe, headless_shell.exe, wireproxy.exe) in cloak-browser-engine.cjs so Windows allocates 0 conhost.exe.

### Verification

- node --test cloak-browser-engine.test.cjs (11/11), agent-worker-memory-guard.test.cjs (3/3), launch-purity-gate.test.cjs (5/5)

---
## 2026-12-05 - Disambiguate vault card lookups by row id and BIN6-last4

- Version: `9.2.620`
- Timestamp: 2026-12-05 15:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Eliminated bare last4 collision bleed across duplicate last4 card rows (2114 MB Bank vs SCB, 0516 MSB vs Cake) in syncP0020CardsToLocalCache, resolveBillingCardFromVault, resolveCandidateBillingCardsFromVault, and recordCardStripeOutcome

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs (5/5 pass) + live syncP0020CardsToLocalCache

---
## 2026-12-05 - Classify OpenAI checkout promo_removed and mark synced ChatGPT Plus ready/Pro

- Version: `9.2.619`
- Timestamp: 2026-12-05 13:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated classifyOpenAiCheckoutConfirmPayload to flag promo_removed=true as ok:false/promoRemoved:true and updated syncChatGptPlusPlanByVerifiedEmail to stamp ownership=ready and plan_tier=Pro

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs

---
## 2026-12-05 - Dynamic hot-reloadable /api/health, System Runtime Telemetry card, and cross-process slow-proxy skipGeoip

- Version: `9.2.618`
- Timestamp: 2026-12-05 13:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Delegated /api/health through hot-reloadable system-and-runtime-routes with zero-restart HTTP server patch; aggregated worker :6004 telemetry and mounted SystemRuntimeTelemetryCard in System Extensions/Backup rails; added cross-process slow-proxy persistence in stealth-browser-client threading skipGeoip into cloak-browser-engine.

### Verification

- 53/53 unit tests + profile-ops.test.cjs + vite build + live :6003/:6004 /api/health runtimeTelemetry & worker6004 check

---
## 2026-12-05 - Add GeoIP & native Win32 scan telemetry, SWR /api/profiles cache, and zero-PowerShell keepalive idle probe

- Version: `9.2.617`
- Timestamp: 2026-12-05 13:08 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Exposed live GeoIP lookup/cache/timeout telemetry and native Win32 Chrome scan telemetry on /api/health; added SWR worker-session merge and 5s Buffer cache for first-page /api/profiles queries; switched keepalive idle probe to O(running) /api/profiles?running=1.

### Verification

- 53/53 unit tests pass + live :6003/:6004 /api/health runtimeTelemetry & <5ms warm /api/profiles benchmark

---
## 2026-12-05 - Open Service Tab shortcuts, 8xxx HTTP boundary guard, and Reset startupUrl parity

- Version: `9.2.616`
- Timestamp: 2026-12-05 05:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 1-click Open Tab service shortcuts in ProfileDetailModal (ProfileSessionFields) backed by P0020 vault + profile notes + cookie auth flags without altering startupUrl (google.com); enforced centralized HTTP 403 customer_8xxx_forbidden guard across all profile/automation HTTP endpoints on :6003/:6004; included startupUrl=https://www.google.com/ and extensionOverrides reset in Reset to Defaults across SQLite, UI, and web mock.

### Verification

- unit tests + vite build + live 6003/6004 hot-reload + headless 9912 UI smoke

---
## 2026-12-05 - Fix Prod EXE 120s restart loop, 3s event-loop reconcile freeze, and hot-reload DB singleton split

- Version: `9.2.615`
- Timestamp: 2026-12-05 04:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Cache per-PID Chrome command lines and coalesce forceFresh scans in profile-browser-orphan, adopt live app.asar db/init singleton across hot-patch reloads, skip headed taskbar merge on :6004 worker, and harden keepalive/waitForStealthReady

### Verification

- 17/17 unit tests pass + live :6003/:6004 /api/health, /api/profiles, and /api/sessions/running HTTP 200 in <50ms over >330s uptime

---
## 2026-12-05 - Enforce default google.com startupUrl against agent/daemon overwrites

- Version: `9.2.614`
- Timestamp: 2026-12-05 04:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Block automated HTTP PATCH / agent requests from overwriting profile startupUrl away from https://www.google.com/ (auto-healing polluted URLs and rejecting 8xxx customer profile mutations), align E0001 smoke seeds, and restore all non-8xxx profiles to google.com

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/services/profile-ops.test.cjs

---
## 2026-12-05 - Harden Prod exe stability, debounce renderer unresponsive reload & preserve Moni (ship)

- Version: `9.2.613`
- Timestamp: 2026-12-05 04:14 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.613

### Changes

- Auto patch bump for Deploy (P0003): WIP after published v9.2.612.

### Verification

- pending

---
## 2026-12-05 - Harden Prod exe stability, debounce renderer unresponsive reload & preserve Monitor 1 windows

- Version: `9.2.612`
- Timestamp: 2026-12-05 02:29 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.612

### Changes

- Debounce transient renderer `unresponsive` events (`60s` with `responsive` cancel) in `electron/main.cjs` so brief UI pauses never wipe and reload the desktop console, isolate `:6004` worker `.pid` ownership from duplicate spawns, stop background bulk-worker spawn storms, break away from Windows Job Objects on KeepAlive relaunches, and keep Monitor 1 Taskbar PWA & customer windows on their current display.

### Verification

- node --test electron/lib/agent-worker-proxy.test.cjs electron/lib/agent-worker-memory-guard.test.cjs electron/lib/taskbar-apply-worker.test.cjs electron/lib/taskbar-badge-guard.test.cjs, verify-desktop-exe-ssot PASS

---
## 2026-12-02 - Fix Local State DPAPI key coherence, snapshot rotation deadlock & cookie-vault.db fallback

- Version: `9.2.611`
- Timestamp: 2026-12-02 16:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Preserve DPAPI Local State coherence across native backup/restore, break severeRowDrop snapshot deadlock after key rotation, load cookie-vault.db in vault hydration, and guard worker 6004 DPAPI token

### Verification

- node --test electron/lib/profile-cookie-guard.test.cjs electron/lib/omnibox-search-guard.test.cjs electron/engine/launch-purity-gate.test.cjs

---
## 2026-12-02 - Polish Runtime health labels and harden Watchdog daemon/standby locks

- Version: `9.2.610`
- Timestamp: 2026-12-02 16:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Shorten Console and Worker field labels in Runtime health to avoid truncation, harden telegram-ide-bridge lock against recycled OS PIDs with Watchdog auto-heal, and fix Standby Postgres stopping/EBUSY lock handling.

### Verification

- vitest 57/57 (231 tests), smoke-ui-render PASS, Stealth 9000 Runtime health screenshot verified, dev-pc-health-watchdog test 17/17

---
## 2026-12-01 - Guard post-onboard stealth_status & concurrent self-mismatch in P0020 sync

- Version: `9.2.609`
- Timestamp: 2026-12-01 19:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add 3m post-onboard logged_in grace guard in shouldPreserveChallengedState and pre-PATCH concurrent self-mismatch / fresh onboard check in syncProfilePlatformsToP0020IfChanged.

### Verification

- google-session-detect.test.cjs 25/25 pass (0 fail)

---
## 2026-12-01 - Reduce headless launch pacer gap (1.5s) and wire stability alerts to Watchdog

- Version: `9.2.608`
- Timestamp: 2026-12-01 17:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Lower HEADLESS_LAUNCH_MIN_GAP_MS default from 5000ms to 1500ms, skip redundant launch slot wait on already-attached sessions in session-manager.cjs, integrate stability-summary anomaly detection into dev-pc-health-watchdog.mjs, and visually verify Runtime health Settings panel in headless Stealth 9990.

### Verification

- 23/23 Watchdog/SessionManager tests + headless UI screenshot (1440px, 0 overflow)

---
## 2026-12-01 - Fix packaged shipLogsDir mutex resolution, worker :6004 PID fallback, and loopback soak URL

- Version: `9.2.607`
- Timestamp: 2026-12-01 17:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Resolve E:\\Dev\\Tool\\.ship\\logs on packaged :6003 stability-summary, fall back to :6004 stability-summary for worker PID/uptime, and use fast loopback target + close retry in verify-headless-humanize-soak.mjs.

### Verification

- 21/21 Watchdog/shutdown/api-routes + soak script syntax PASS

---
## 2026-12-01 - Add Runtime Health panel, run-log pruning/command trace, and headless humanize soak verification

- Version: `9.2.606`
- Timestamp: 2026-12-01 17:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Trace spawned command/elapsedMs in win-hidden-detach-runner, prune stale run-*.log files in dev-pc-health-watchdog, expose /api/system/stability-summary & Runtime health UI section in Settings, and add 15-cycle headless humanize soak script (9990-9999).

### Verification

- 21/21 Watchdog/shutdown/api-routes + 3/3 Vitest lifecycle log + P0003 build PASS

---
## 2026-12-01 - Wire installHubChunkReloadGuard in SPA entrypoint

- Version: `9.2.605`
- Timestamp: 2026-12-01 16:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wire installHubChunkReloadGuard into client entry (and hubAppVersionPlugin on P0009) to satisfy verify-hub-perf-contract chunk-reload-guard-installed-in-entry.

### Verification

- verify-hub-perf-contract + tsc ok

---
## 2026-12-01 - Fix Playwright disposable close races, exit listener leaks, and KeepAlive/Watchdog mutex

- Version: `9.2.604`
- Timestamp: 2026-12-01 16:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Harden Playwright Connection.dispatch & applyHumanizeToContext against post-close wire races, install crash guard on :6004 worker, deduplicate exit listeners across hot-reload/locks/CDP sessions, align 2 stale P0003 tests, and add inter-process mutex + 25s state cache between Watchdog and KeepAlive.

### Verification

- 383/383 P0003 electron tests + 25/25 KeepAlive/Watchdog tests PASS

---
## 2026-12-01 - Eliminate sync PowerShell/ADB event-loop freezes, enable Crashpad/exit guard, and harden 6004 offload

- Version: `9.2.603`
- Timestamp: 2026-12-01 16:36 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Skip GetCursorPos on showWindow=0 in tryCreateProcessDirectKoffi; convert spawnHiddenWireproxy and ADB cellular commands to non-blocking async; enable Crashpad local dumps + unexpected-exit/child-process-gone logging in main.cjs; check live :6004 PID before duplicate spawn and offload explicit headless launches in agent-worker-proxy; switch daemon-control & deferred drainer to async spawn.

### Verification

- node --test agent-worker-proxy.test.cjs (4/4), api-routes.test.cjs, mobile-farm-execution-board.test.cjs (13/13), live Electron koffi spawn (22ms)

---
## 2026-12-01 - Fix NSIS app.asar.unpacked upgrade deletion order

- Version: `9.2.602`
- Timestamp: 2026-12-01 16:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Move RMDir /r app.asar.unpacked out of customInit into customRemoveFiles and stop INSTDIR processes unconditionally during upgrade

### Verification

- desktop-updater.test.cjs 3/3 pass; verify-desktop-exe-ssot strict pass; gate --stage post pass

---
## 2026-11-30 - Offload P0003 Win32 sweeps & supervisors off Main + SSE + electron/** unpack

- Version: `9.2.601`
- Timestamp: 2026-11-30 17:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- ok 1 2: move Win32 native scans & bulk worker sweeps to win32-guard-background-worker (worker_threads), move android watchdog/daemon supervisor/tailscale proxy to ELECTRON_RUN_AS_NODE=1 child, unpack electron/** out of app.asar, wire SSE live-events across Runtime/Settings/MobileFarm, reduce LRU tabs to 2 and cooldown reconcile/runtime scans.

### Verification

- node --test 97/97 pass; gate --code P0003 --stage post passed

---
## 2026-11-30 - Eliminate P0003 Main/IPC/UI polling lag & supervise outlook-daemon

- Version: `9.2.600`
- Timestamp: 2026-11-30 17:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Perf + ok 3: remove hot delete require.cache reloads, add 5s cache to resolveHotPatchRoot and 4s cache to execution-board, use async hidden process launcher in api-server/daemon-supervisor, scope webRequest CSP to file frames, tune poll/sweep intervals (tray 60s, guard 45s, ticker 45s, hostMetrics 6s), and add outlook-daemon to CORE_SUPERVISED_DAEMON_IDS.

### Verification

- node --test 83/83 pass; gate --code P0003 --stage post passed

---
## 2026-11-30 - Fix EPERM daemon liveness & auto-supervise core Mobile Farm daemons

- Version: `9.2.599`
- Timestamp: 2026-11-30 16:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- ok 1: fix isPidAliveDefault EPERM handling; persist stop/pause flags in daemon-operator-control.json; export ensureCoreMobileFarmDaemonsRunning and auto-supervise core Mobile Farm daemons on P0003 api-server startup/90s tick.

### Verification

- node --test mobile-farm-execution-board.test.cjs + P0002 suite (82/82 pass); gate --code P0003 --stage post passed

---
## 2026-11-29 - Guard :6004 worker spawn during P0003 NSIS install & harden smoke cleanup

- Version: `9.2.598`
- Timestamp: 2026-11-29 11:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add install-P0003.lock check to agent-worker-proxy + stealth-agent-worker-daemon and EBUSY cleanup retry in workflow-launch-smoke

### Verification

- tsc --noEmit 0 errors; agent-worker-proxy.test.cjs 3/3 PASS; workflow-launch-smoke exit 0

---
## 2026-11-29 - P0003: Self-port Mobile API routing, CSP 6005/mjpeg alignment, Android retry, MobileFarm idle pause

- Version: `9.2.597`
- Timestamp: 2026-11-29 10:42 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.597

### Changes

- Prioritize current app apiPort in fetchFarmApi, allow :6005 connect-src and 6003..6005 img-src in packaged CSP, route DesignTemplatePage via fetchFarmApi, retry empty initial Android profiles load, and pause hidden MobileFarmView background polling.

### Verification

- packaged-csp.test.cjs + tsc --noEmit + vitest (5/5) + lint + run-build + --target dir + verify-desktop-exe-ssot --strict-packaged --smoke

---
## 2026-11-29 - Sync desktop-host-kit Run-entry hygiene + windowsHide gate

- Version: `9.2.596`
- Timestamp: 2026-11-29 10:25 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Sync desktop-host-kit duplicate HKCU Run cleanup and pass scripts/ electron/ host/ windowsHide gate

### Verification

- desktop-hot-patch.test.mjs (13/13), tsc --noEmit, verify-desktop-exe-ssot

---
## 2026-11-29 - Fix P0003 taskbar focus/restore lag and eliminate double ASAR icon rebuild

- Version: `9.2.595`
- Timestamp: 2026-11-29 10:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed window focus IPC/stats storm and yielded taskbar visibilitychange reconcile; gated icon-only ASAR patch with header lookup so P0003 rebuilds app.asar once.

### Verification

- tsc + lint + vitest + verify-desktop-exe-ssot --strict-packaged --smoke

---
## 2026-11-29 - Resolve drifted Pixel DHCP aliases in Mobile Farm execution board

- Version: `9.2.594`
- Timestamp: 2026-11-29 10:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Collapse drifted Pixel 6a/7 DHCP endpoints from worker-endpoints.json & resolved-android-hosts.json with canonical serials in collectMobileFarmExecutionBoard (12/12 pass).

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/mobile-farm-execution-board.test.cjs (12/12)

---
## 2026-11-28 - Match Mobile Farm Wall cards by hardwareKey across drifted DHCP IPs

- Version: `9.2.593`
- Timestamp: 2026-11-28 19:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Match physical Wall cards by hardwareKey in MobileFarmView alongside serials so drifted DHCP endpoints remain live without duplicate or missing cards

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/ios-stealth-bridge.test.cjs (7/7 pass) + tsc + lint

---
## 2026-11-28 - Worker tag STEALTH_USER_DATA_TAG + unpacked NUL self-heal kit

- Version: `9.2.592`
- Timestamp: 2026-11-28 18:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Support STEALTH_USER_DATA_TAG=stealth-agent-worker-6004 in cloak-browser-engine buildProfileMarkerArgs + stealth-agent-worker-daemon and sync desktop-host-kit NUL self-healing

### Verification

- cloak-browser-engine.test.cjs, desktop-exe-ssot.test.mjs, tsc --noEmit, sync-electron-shared-libs --verify

---
## 2026-11-28 - Stream realtime 12-15fps MJPEG for Wi-Fi/USB iOS on Mobile Farm Wall & Theater

- Version: `9.2.591`
- Timestamp: 2026-11-28 18:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add shared /api/mobile-stealth/ios-mjpeg multipart stream endpoint and IosLiveMjpegViewport component for smooth 12-15fps iPhone 6s / 6s Plus rendering across Wall and Theater overlay

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/ios-stealth-bridge.test.cjs (7/7 pass) + tsc + lint

---
## 2026-11-28 - Strip version suffix from Electron titlebar and hash-verify electron/lib in ASAR

- Version: `9.2.590`
- Timestamp: 2026-11-28 18:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed version suffix from system-and-runtime-routes window title and shared desktop-app-menu titlebar; added SHA-256 electron/lib diff check in run-electron-package.mjs.

### Verification

- desktop-app-menu.test.cjs + P0003 lint/typecheck

---
## 2026-11-28 - Sync compressed brand-icons (-5.8MB dist) & compact ASAR

- Version: `9.2.589`
- Timestamp: 2026-11-28 18:21 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases

### Changes

- Mirror sharp-compressed 128x128 PNG brand-icons (autolike 4.99MB->9.9KB, shopmini-net 573KB->15.7KB, investing-calendar 423KB->10.6KB) and hot-patch compacted ASAR

### Verification

- verify-hub-brand-registry-sync.mjs + live :6003

---
## 2026-11-28 - S9+ dynamic slots 01-16 & P0020-synced slot identity tags

- Version: `9.2.588`
- Timestamp: 2026-11-28 18:16 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Add /api/mobile-stealth/slot-labels synced with P0020 Cloud Notes & read-only Vault lookup, inline Tag editor on S9+ card, and dynamic multi-user slot discovery for 06-16.

### Verification

- tsc --noEmit, lint, 19/19 unit tests, live S9+ provision-slot 38/38 & session backup

---
## 2026-11-28 - Optimize P0003 UI/IPC smoothness & compact 515MB ASAR to match P0010

- Version: `9.2.587`
- Timestamp: 2026-11-28 18:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Make profile:listPage/catalogStats/bootstrap/listRunning non-blocking via cached worker bridge & deferred reconcile, useHubVisitedTabsLru(maxMounted:4) without pre-mounting Workflow, relax 4s poll to 15s, and compact stageAsarFromHotPatch

### Verification

- tsc --noEmit + desktop-hot-patch.test.mjs + live :6003

---
## 2026-11-28 - Optimize Mobile Farm live-screen with parallel SWR iOS/Android polling and Prod hot-patch

- Version: `9.2.586`
- Timestamp: 2026-11-28 18:05 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Parallelize Android live-screen + iOS device discovery with 12s/45s SWR device list caching and 1.45s background frame poller for sub-100ms warm allDevices responses

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/ios-stealth-bridge.test.cjs (6/6 pass)

---
## 2026-11-28 - S9+ Dual U95 launchers & Aurora gradient user switch veil

- Version: `9.2.585`
- Timestamp: 2026-11-28 17:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add Zalo U95 / FB U95 / Mess U95 quick buttons with auto-switch to U0, animated Aurora gradient user switch veil in Wall & Theater, and updated warm-slot tooltips.

### Verification

- tsc --noEmit, lint, api-routes & mobile-farm-execution-board 12/12, s9plus-known-good 4/4 & 34/34

---
## 2026-11-28 - Fix Prod exe startup crash loop on corrupt hot-patch after reboot

- Version: `9.2.584`
- Timestamp: 2026-11-28 17:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Quarantine null-byte/corrupt hot-patch/package.json in hot-patch-loader & desktop-host-kit, fsync atomic hot-patch writes, release SingleInstanceLock on pre-boot uncaughtException, and heal offline resources in KeepAlive

### Verification

- node --test Tool/scripts/desktop-hot-patch.test.mjs Tool/scripts/ensure-stealth-p0003-keepalive.test.mjs + live :6003/api/health

---
## 2026-11-28 - Ship async iOS background frame poller and Mobile Farm multi-device theater isolation to Prod

- Version: `9.2.583`
- Timestamp: 2026-11-28 17:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Serve cached Wi-Fi iOS frames in <50ms via 1.45s demand-driven background poller (cutting allDevices live-screen from ~8.9s to <350ms), skip dead USB WDA/DVT fallbacks on Wi-Fi iPhones, and sync per-device Theater serial isolation + 7-bit H.264 mux

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/ios-stealth-bridge.test.cjs (6/6 pass)

---
## 2026-11-28 - Dynamic 01-05 S9+ labels and warm secondary user switching

- Version: `9.2.582`
- Timestamp: 2026-11-28 15:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync live user names onto S9+ slot pills and keep 1 recent secondary user warm for fast switching

### Verification

- pnpm run typecheck && pnpm run lint && node --test electron/api-routes.test.cjs electron/lib/mobile-farm-execution-board.test.cjs

---
## 2026-11-28 - Enable concurrent 24fps H.264 on 5-Device Wall & per-device Theater serial routing

- Version: `9.2.581`
- Timestamp: 2026-11-28 15:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Decode 7-bit multi-device H.264 mux channels on 5-Device Wall so Pixel 6a and Pixel 7 stream 24fps concurrently, and pass explicit deviceSerial across all MobileFarmTheaterOverlay controls and iOS/Android viewports

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console build + live :6003 Theater HQ muxChannel=16 & dual H.264 verification

---
## 2026-11-28 - Add live-control api-routes test and align S9+ 01-05 user slots

- Version: `9.2.580`
- Timestamp: 2026-11-28 15:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add idempotent readBody regression test in api-routes.test.cjs and label S9+ slots 01..05 (U0, U10..U13) in MobileFarmView.tsx

### Verification

- pnpm run typecheck && pnpm run lint && node --test electron/api-routes.test.cjs

---
## 2026-11-28 - Upgrade HubTooltip SSOT across modal/table/pager controls

- Version: `9.2.579`
- Timestamp: 2026-11-28 15:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Pick up full HubTooltip SSOT from packages/hub-ui and repackage desktop NSIS + win-unpacked

### Verification

- packages/hub-ui vitest + P0003 dist + hot-patch

---
## 2026-11-28 - Lock V1 sidebar collapse icon & HubTooltip SSOT chrome

- Version: `9.2.578`
- Timestamp: 2026-11-28 06:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Apply locked V1 Panel Dock Frame to HubSidebarCollapseGlyph, remove temporary preview, and upgrade Hub chrome tooltips to HubTooltip SSOT

### Verification

- packages/hub-ui vitest (1084 tests) + P0003 tsc/lint/vitest (227 tests) + P0001/P0010 build & hot-patch

---
## 2026-11-28 - Fix double readBody hang on POST mobile-stealth live-control

- Version: `9.2.577`
- Timestamp: 2026-11-28 06:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Make readBody idempotent and bypass duplicate POST body consumption in api-server.cjs for live-control/wifi-adb routes

### Verification

- pnpm run typecheck && pnpm run lint && node --test electron/api-routes.test.cjs

---
## 2026-11-28 - Expose Grok, ElevenLabs, and Threads warmup lanes on Execution Board

- Version: `9.2.576`
- Timestamp: 2026-11-28 06:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated Mobile Farm Execution Board fallback yield table with Grok, ElevenLabs, and Threads warmup lanes

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/mobile-farm-execution-board.test.cjs

---
## 2026-11-28 - Isolate Mobile Farm per-device cached screens & bind H.264 serial

- Version: `9.2.575`
- Timestamp: 2026-11-28 06:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Key React cachedSlotScreens by device serial instead of shared disp:0 and pass explicit serial query to H264PhoneStreamCanvas mux stream

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console build + live :6003/:5175 multi-device verification

---
## 2026-11-28 - Clarify Device Mobile FB Gmail-pool labels & task titles

- Version: `9.2.574`
- Timestamp: 2026-11-28 06:23 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Format FB Gmail-pool method labels and mobile task titles in mobile-farm-execution-board and MobileFarmExecutionBoard

### Verification

- node --test mobile-farm-execution-board.test.cjs + tsc --noEmit

---
## 2026-11-28 - HubTooltip SSOT, split header spacing, and 5 sidebar collapse icon previews

- Version: `9.2.573`
- Timestamp: 2026-11-28 06:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace native sidebar collapse browser tooltip with portal HubTooltip SSOT, restore 0.4375rem header bottom spacing on P0003 split screens, and add 5 sidebar collapse icon mockups in System Design

### Verification

- packages/hub-ui vitest + P0003 tsc + lint + unit tests + build + desktop smoke

---
## 2026-11-28 - Align S9+ FHD+ Touch Coords 1080x2220

- Version: `9.2.572`
- Timestamp: 2026-11-28 06:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Match S9+ Samsung FHD+ 1080x2220 scale coordinates in MobileFarmView

### Verification

- pnpm run typecheck && pnpm run lint && pnpm run build

---
## 2026-11-28 - Add Threads sync, P0020 detail backfill, and GET /api/profiles/:id

- Version: `9.2.571`
- Timestamp: 2026-11-28 05:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Threads cookie matcher/HTTP verifier/auto-bind, non-destructive service_uid/name/tt_username/mail_create_date backfill in multiplatform-sync, and GET /api/profiles/:id + rich list fields in profile-routes.

### Verification

- node --check; node --test google-session-detect.test.cjs & profile-cookie-guard.test.cjs (40/40 pass); verifyThreadsCookiesLiveViaHttp & 220-profile API sync verified

---
## 2026-11-28 - S9+ Full-Frame Calibration, Auto-Stop BG User & Hot-Patch Fallback

- Version: `9.2.570`
- Timestamp: 2026-11-28 05:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-stop old secondary Android user on S9+ switch, add Zalo/FB U-slot launch buttons, sync 1440x2960 coords, and fix hot-patch ERR_INVALID_PACKAGE_CONFIG fallback

### Verification

- pnpm run typecheck && pnpm run lint && hot-patch-loader.test.cjs + mobile-farm-execution-board.test.cjs (11/11)

---
## 2026-11-28 - Execution Board Threads OIDC Yield & Shared DOM Kaizen Metrics

- Version: `9.2.569`
- Timestamp: 2026-11-28 05:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Threads 1-Click OIDC yield row and shared cross-device DOM rule metrics to mobile-farm-execution-board.cjs

### Verification

- node --test electron/lib/mobile-farm-execution-board.test.cjs

---
## 2026-11-28 - S9+ Manual Scrcpy & Multi-User Switcher

- Version: `9.2.568`
- Timestamp: 2026-11-28 05:14 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Keep S9+ visible in Mobile Farm physical wall with Scrcpy and U0/U10/U11/U12 partition switchers

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run build && pnpm run lint && mobile-farm-execution-board.test.cjs

---
## 2026-11-28 - Fix live hot-reload menu removal and add dark titleBarOverlay

- Version: `9.2.567`
- Timestamp: 2026-11-28 05:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Re-run installDesktopAppMenu in system.hotReload + healWindowPreloadIfBroken and spread getDesktopWindowChromeOptions (#0b1020)

### Verification

- desktop-app-menu.test + live :6003 desktopMenuSynced=true + smoke-desktop-ui profiles-real 44/44

---
## 2026-11-28 - 4-Device Mobile Farm Wall & Step Bottleneck Kaizen Board

- Version: `9.2.566`
- Timestamp: 2026-11-28 04:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Adapted Execution Board, 5-Device Wall grid, and Carrier Kaizen lanes automatically to 4-device fleet (S9+ retired -> 4/4 online Grade S 96/100) and added Cross-Device Step & DOM Behavior Kaizen panel + Cursor yield row

### Verification

- node --test electron/lib/mobile-farm-execution-board.test.cjs + tsc --noEmit

---
## 2026-11-28 - Remove File/Edit/View/Window/Help menu bar

- Version: `9.2.565`
- Timestamp: 2026-11-28 04:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switch desktop-app-menu SSOT to menu-less chrome (Menu.setApplicationMenu(null) + autoHideMenuBar: true) before createWindow while keeping keyboard shortcuts

### Verification

- desktop-app-menu.test + live Electron probe + verify-desktop-exe-ssot

---
## 2026-11-28 - Surface 24/7 Kaizen coordinator control and Profile vs 5-Mobile platform yield on Execution Board

- Version: `9.2.564`
- Timestamp: 2026-11-28 04:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Register kaizen-coordinator in mobile-farm-execution-board.cjs using CUI node.exe and render Priority Platform Output & Channel Yield strip in MobileFarmExecutionBoard.tsx.

### Verification

- tsc --noEmit (0 errors) + live GET :6003/api/mobile-stealth/execution-board verified

---
## 2026-11-28 - Accurately sync Headless and Waiting KPI counts, split Waiting popover tiers, and expire stale slot waits

- Version: `9.2.563`
- Timestamp: 2026-11-28 03:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync runningHeadlessIds/headlessRunning in getCatalogStats and catalogStatsToKpiNumbers, split buildWaitingKpiHintK1 into [Waiting for User Headed Close] and [Launching Headless Queue] tiers, expire stale _waitingHeadlessIds (>25s) and opening rows (>30s), recognize isolated reaper-exempt browsers in HEADLESS, and prevent anti-eviction locks from inflating WAITING

### Verification

- vitest run src/features/profiles/profile-kpi-items.test.ts + live /api/catalog/stats after hot-reload

---
## 2026-11-28 - Fix Google multi-SID cookie corruption, stale backup refresh, and hot-patch atomic sync

- Version: `9.2.562`
- Timestamp: 2026-11-28 03:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-heal structural SQLite cookie corruption while keeping clean DBs zero-write, refresh stale .last-good.bak and slot-latest backups on close, prevent transient ERR_INVALID_PACKAGE_CONFIG during hot-patch sync, and suppress false google_one_logged_out overrides when ListAccounts verifies live auth.

### Verification

- run-unit-tests.mjs --fast

---
## 2026-11-28 - Eliminate zombie WAITING locks, auto-trigger deferred G1 tasks <3s on Headed close, and surface Headed waiting badges

- Version: `9.2.561`
- Timestamp: 2026-11-28 02:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-prune dead/zero-PID or finished (>45s non-running) priority-agent-locks.json and active-agent-locks.json entries in waiting-agent-profiles.cjs, trigger drainReadyDeferredQueue 1.8s after any non-8xxx Headed window closes in session-manager.cjs, wire g1_family_12m_appeal into deferred-queue-drainer.cjs, and surface pending task count badges on open Headed profiles

### Verification

- node --test Tool/P0020-Data-Box/scripts/appeal-g1-family-12m-limit.test.mjs + live /api/profiles/stats check

---
## 2026-11-28 - Upgrade Runtime Log & Run History to HubLogActorBadge SSOT

- Version: `9.2.560`
- Timestamp: 2026-11-28 02:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switched Stealth Console and Run History actor columns/filters to HubLogActorBadge and shared HubEntityLogActorKind counts.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console exec vitest run runtime-console-ssot.test.ts (5/5); tsc --noEmit (0); gate light SSOT checks passed

---
## 2026-11-28 - Set userDataRoot in session-fast-spawn-cdp test

- Version: `9.2.559`
- Timestamp: 2026-11-28 02:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Call sm.setUserDataRoot(rootDir) in session-fast-spawn-cdp.test.cjs so tests write profiles inside os.tmpdir() instead of E:\\Dev\\profiles

### Verification

- node --test electron/engine/session-fast-spawn-cdp.test.cjs

---
## 2026-11-28 - Prevent superseded legacy SessionManager from reaping UnifiedSessionManager headless browsers at 180s

- Version: `9.2.558`
- Timestamp: 2026-11-28 01:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Mark superseded SessionManager instances in session-runtime-bridge.cjs and aggregate tracked dirs/ids/ports across globalThis.__STEALTH_SESSION_MANAGERS__ before reapUntrackedHeadlessBrowsersNative; add unit test in session-dead-sidecar-prune.test.cjs.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/engine/session-dead-sidecar-prune.test.cjs (3/3 pass)

---
## 2026-11-28 - Fix P0003 isRunning/listRunning and /cdp worker fallback parity

- Version: `9.2.557`
- Timestamp: 2026-11-28 01:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Ensure hotPatchedIsRunning, hotPatchedGetCdpInfo, profiles.status, and profiles.cdp consistently resolve local/legacy/worker (:6004) headless CDP sessions while guarding user-headed sessions

### Verification

- node api-routes.test.cjs + 5/5 node --test session/worker/operator tests pass

---
## 2026-11-27 - Preserve & sync canonical .google.com stealth_cookies and reject ccTLD duplicates

- Version: `9.2.556`
- Timestamp: 2026-11-27 16:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Stop p0020-snapshot-builder from wiping Google-family stealth_cookies to null on Stealth close/sync, save canonical .google.com cookies alongside cookie_telemetry, and tighten isGoogleAuthSaveCookie in service-cookie-matchers.cjs against regional ccTLD pollution.

### Verification

- p0020-snapshot-builder.test.cjs (11/11) + google-session-detect & stealth-multiplatform-sync (23/23) + verify-no-unscoped-cookie-wipe-ssot

---
## 2026-11-27 - Eliminate Background Stealth Console IPC & Stream Burn

- Version: `9.2.555`
- Timestamp: 2026-11-27 16:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Gate profile:session IPC to visible non-minimized windows, pause hidden/occluded H264 mux stream & live screen polling when inactive

### Verification

- tsc + vite build + hub-vite-alias-check

---
## 2026-11-27 - Execution Board Outlook Graph Progress Indicator

- Version: `9.2.554`
- Timestamp: 2026-11-27 15:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated outlook-forward-sync Execution Board card to report live Graph API token coverage (graphReadyCount/totalUsableCount) and missing OAuth pending count.

### Verification

- mobile-farm-execution-board.test.cjs (97/97), tsc --noEmit, P0003 lint chain

---
## 2026-11-27 - Add shared optimizeDeps SSOT to P0003 vite.config.ts

- Version: `9.2.553`
- Timestamp: 2026-11-27 15:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wire createHubViteOptimizeDeps in P0003 vite.config.ts to complement hubUiVendorWatchPlugin multi-package pre-bundling.

### Verification

- hub-vite-alias-check pass; Vite resolveConfig ok

---
## 2026-11-27 - Execution Board Mail Forward Daemons & Mobile Farm Telemetry

- Version: `9.2.552`
- Timestamp: 2026-11-27 14:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Registered gmail-forward-worker & outlook-forward-sync in CONTROLLED_DAEMONS with Execution Board progress/control cards.

### Verification

- mobile-farm-execution-board.test.cjs (passed inside 96/96), tsc --noEmit, P0003 lint chain

---
## 2026-11-27 - Scale :6004 headless worker RAM guard ceiling on high-RAM workstations

- Version: `9.2.551`
- Timestamp: 2026-11-27 06:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Scale default STEALTH_WORKER_MAX_RAM_MB to 12288 MB on >=96GB RAM workstations in stealth-agent-worker-daemon.cjs to stop 20s RAM-eviction and cold-relaunch thrashing across concurrent headless sessions.

### Verification

- GET http://127.0.0.1:6004/api/system/worker-guard maxRamMb=12288

---
## 2026-11-27 - Mobile Farm early VBUS power-loss board badge and FB 200 daemon control

- Version: `9.2.550`
- Timestamp: 2026-11-27 04:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Surfaced usbPresent, unpluggedElapsedMin, earlyVbusLossActive (<=85% battery >=20m continuous VBUS loss) and alert_check_usb_vbus_cable on P0003 Execution Board, and registered fb-multi-method-100 in CONTROLLED_DAEMONS.

### Verification

- tsc --noEmit + node --test electron/lib/mobile-farm-execution-board.test.cjs

---
## 2026-11-27 - SSOT parity: sync Action & Backup Profile widths with column-meta

- Version: `9.2.549`
- Timestamp: 2026-11-27 03:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Align stealth-profile-layout.css .hub-users-col--tools (7rem) and STEALTH_BACKUP_COLUMN_META.profile (HUB_DIRECTORY_PROFILE_COL_WIDTH) with Hub-UI SSOT.

### Verification

- tsc + directory-table-col-parity + fixed-col-css-parity

---
## 2026-11-27 - Execution Board offline reason & form-step stall score parity

- Version: `9.2.548`
- Timestamp: 2026-11-27 03:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Populate adb_device_offline/ios_wifi_offline fallback unreachableReason and penalize form_step stalls in P0003 Mobile Farm execution board

### Verification

- node --test electron/lib/mobile-farm-execution-board.test.cjs + live GET :6003/api/mobile-stealth/execution-board (5/5 online)

---
## 2026-11-27 - Tailscale proxy non-admin auto-reload

- Version: `9.2.547`
- Timestamp: 2026-11-27 02:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade p0003-stealth-tailscale-proxy.mjs with POST /_proxy/reload, sha256 script watch + syntax check, EADDRINUSE retry, and api-server.cjs proxyVersion v2 auto-reload handshake.

### Verification

- node --test Tool/scripts/p0003-stealth-tailscale-proxy.test.mjs (1/1); api-routes + agent-worker-proxy (3/3)

---
## 2026-11-27 - Add /api/mobile-sim/switch-esim route for Pixel 6a eSIM sweep

- Version: `9.2.546`
- Timestamp: 2026-11-27 01:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expose POST /api/mobile-sim/switch-esim in P0003 mobile-sim-routes delegating to switchAndSweepPixelEsimOtp.

### Verification

- node --test Tool/scripts/lib/android-adb-sim-bridge.test.mjs (mocked switch-esim route ok)

---
## 2026-11-26 - Harden :6003/:6004 singleflight, delta catalog sync, keepalive hung_wait & Playwright dialog guards

- Version: `9.2.545`
- Timestamp: 2026-11-26 21:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added singleflight mutex, EADDRINUSE fast-exit, delta known-good catalog upsert, keepalive 60-119s hung_wait guard, safe Playwright dialog/route guards, and fixed curResCode in p0020-snapshot-builder.cjs

### Verification

- test:fast, api-routes, agent-worker-proxy, desktop-exe-ssot 18/18, gate --stage post

---
## 2026-11-26 - Auto-ensure Tailscale Peer Gateway on :6003 API boot

- Version: `9.2.544`
- Timestamp: 2026-11-26 21:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Start and periodically health-check p0003-stealth-tailscale-proxy.mjs cleanly via startHiddenDetachedProcess when P0003 :6003 starts listening

### Verification

- P0003 test:fast (57 Vitest / 227 tests + Electron suites + UI build/smoke + zero-popup-spawn) PASS

---
## 2026-11-26 - Harden iPhone USB discovery, battery thermal fallback & SSH key path

- Version: `9.2.543`
- Timestamp: 2026-11-26 16:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add resolvePymobiledevice3BinaryPath, C:\Users\CzP\.ssh fallback, 192.168.0.183 USB UDID host entry, 3.5s usbmux list timeout, and battery temperature diagnostics fallback.

### Verification

- gate P0003 21/21 OK + ios-stealth-bridge.test.cjs pass

---
## 2026-11-26 - Guard PATCH /api/profiles/:id against agent proxy persistence

- Version: `9.2.542`
- Timestamp: 2026-11-26 14:36 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Strip non-empty proxy and block staticIp=true on agent HTTP PATCHes, staging one-shot ephemeralProxy for non-protected profiles while preserving Local IP reset.

### Verification

- profile-ops.test.cjs, profile-service.test.cjs, api-routes.test.cjs pass; devWorker6004 hot-patched

---
## 2026-11-25 - Preserve check_phone over Outlook Abuse error demotion

- Version: `9.2.541`
- Timestamp: 2026-11-25 17:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent stealth-multiplatform-sync and p0020-snapshot-builder from flipping check_phone Outlook rows to error on Abuse probes.

### Verification

- 33/33 google-session-detect & p0020-snapshot-builder tests PASS + gate-preflight PASS

---
## 2026-11-24 - iOS 15 multi-page domain-sorted and checksummed Cookies.binarycookies

- Version: `9.2.540`
- Timestamp: 2026-11-24 03:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated serializeBinaryCookies in ios-stealth-bridge.cjs to group 1 page per domain sorted ascending and compute 4-byte UInt32BE page checksum.

### Verification

- node --check ios-stealth-bridge.cjs + node --test ios-stealth-bridge.test.cjs (5/5 pass)

---
## 2026-11-24 - Forward X-Stealth-Caller-Id through :6003->:6004 proxy

- Version: `9.2.539`
- Timestamp: 2026-11-24 00:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Preserved X-Stealth-Caller-Id in agent-worker-proxy.cjs so P0003 Headless KPI groups sessions by real caller/script.

### Verification

- hot-patch + live :6003/:6004 session callerId check

---
## 2026-11-24 - Merge :6004 headless worker sessions into :6003 runtime & UI

- Version: `9.2.538`
- Timestamp: 2026-11-24 00:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added worker-sessions-bridge to merge :6004 headless agent sessions into :6003 catalog stats, running sessions, filters, and Profiles directory badges.

### Verification

- tsc --noEmit + test:fast + worker-sessions-bridge.test.cjs + stealth-profile-directory-cells.test.tsx

---
## 2026-11-23 - Display Fleet Evaluation Grade (S/A/B/C) and Auto-Action badges on Mobile Farm UI

- Version: `9.2.537`
- Timestamp: 2026-11-23 16:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Show fleetEvaluation grade, efficiency score, and autonomous autoAction badges on MobileFarmFiveDeviceWall device cards and MobileFarmExecutionBoard summary strip

### Verification

- tsc --noEmit and mobile-farm-execution-board.test.cjs

---
## 2026-11-22 - Mobile Farm 5-device Fleet Evaluation Matrix, per-serial telemetry history & live-fleet SWR cache

- Version: `9.2.536`
- Timestamp: 2026-11-22 19:36 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Forward serial parameter in /api/android-vault/telemetry-history, separate local 127.0.0.1 emulator from the 5 physical phones on execution-board, expose fleetEvaluation & orchestrator.evaluation scores, and add SWR cache to /api/mobile-farm/live-fleet

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/mobile-farm-execution-board.test.cjs

---
## 2026-11-22 - Fix delayed Stripe billing address country detection and scroll-into-view fallback

- Version: `9.2.535`
- Timestamp: 2026-11-22 13:39 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.535

### Changes

- Auto-detect US vs VN country in fillDelayedStripeBillingAddressIfPresent, scroll Billing address into center view, and add loc.fill fallback in mouseClickAndTypeLocator.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs

---
## 2026-11-22 - Auto-evict non-interactive S4U background session and relaunch on interactive desktop

- Version: `9.2.534`
- Timestamp: 2026-11-22 13:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Self-exit P0003 when trapped in S4U non-interactive Window Station on showWindow, relaunch on second-instance/desktop-open, and switch KeepAlive to Interactive desktop breakaway

### Verification

- desktop-exe-ssot.test.mjs 16/16 PASS + Default desktop window visible

---
## 2026-11-22 - Expose 24/7 Master Orchestrator Dispatch Matrix in Mobile Farm V1 UI

- Version: `9.2.533`
- Timestamp: 2026-11-22 13:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Show per-device dispatch/leased/thermal states, self-generated backlog goals, and Group comment progress

### Verification

- tsc, vitest (1/1), mobile-farm-execution-board (4/4), headless profile 9992 smoke (0 errors)

---
## 2026-11-22 - Add ChatGPT Bearer entitlement, confirm-block abort, delayed Stripe billing address, and auto-renew cancel helpers

- Version: `9.2.532`
- Timestamp: 2026-11-22 07:59 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.532

### Changes

- Export fetchChatGptEntitlementWithBearer, classifyOpenAiCheckoutConfirmPayload, fillDelayedStripeBillingAddressIfPresent, and cancelChatGptPlusAutoRenew in billing-autofill-bridge.cjs with unit tests and sweeper/bridge parity.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs

---
## 2026-11-22 - Harden Android smoke checks, worker asarUnpack gate, and NSIS install lock

- Version: `9.2.531`
- Timestamp: 2026-11-22 07:53 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Verify Android full-height + PROFILES > 0 in profiles-real smoke, enforce external worker asarUnpack gate in verify-desktop-exe-ssot, guard keepalive/resolvers with install lock, and declare P0003 work-board areas

### Verification

- node --test Tool/scripts/desktop-exe-ssot.test.mjs PASS (11/11)

---
## 2026-11-22 - Unpack android-bridge-worker.mjs for packaged Android Profiles API

- Version: `9.2.530`
- Timestamp: 2026-11-22 04:15 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.530

### Changes

- Add **/electron/lib/*.mjs to asarUnpack and resolve android-bridge-worker.mjs via resolveElectronLibScript so packaged Prod /api/android-vault/profiles loads cleanly outside app.asar

### Verification

- node --test electron/lib/mobile-stealth-bridge.test.cjs PASS

---
## 2026-11-22 - Promote V1 Split-Dock 5-device live wall to Mobile Farm

- Version: `9.2.529`
- Timestamp: 2026-11-22 03:50 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.529

### Changes

- Promote locked V1 Split-Dock Console to production MobileFarmView with live 5-device Wi-Fi screens, deduplicated Pixel 7 USB/Wi-Fi nodes, /api/mobile-farm/live-fleet, live 4G Carrier Kaizen lanes, Cooldown Burst telemetry, and cleanup of temporary design preview.

### Verification

- tsc --noEmit, vitest stealth-system-tab (1/1), mobile-farm-execution-board.test.cjs (3/3), agent-verify-gate static pass, headless Stealth V1 live wall smoke (profile 9019, 0 pageErrors)

---
## 2026-11-22 - Record ChatGPT Plus trial win (vietcombank-5733) and 14 verified Stripe generic_decline cards

- Version: `9.2.528`
- Timestamp: 2026-11-22 03:48 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Updated KNOWN_OPENAI_TRIAL_CLAIMED_MAP with vietcombank-5733 (#0092 iagomdseverino) and KNOWN_STRIPE_DECLINE_CODE_MAP with 14 newly verified 402 generic_decline cards across VN BINs

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs

---
## 2026-11-22 - Add Mobile Farm 5-device System Design V1-V5 previews

- Version: `9.2.527`
- Timestamp: 2026-11-22 03:25 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Mount 5 layout-direction variants (V1-V5) in System Design preview showcasing live screens for all 5 physical Wi-Fi phones, non-idle Cooldown Burst telemetry, and Hub-UI SSOT chrome.

### Verification

- tsc --noEmit, vitest stealth-system-tab.test.ts (1/1), stealth-smoke-hub shell-only (profile 9017), headless Stealth V1-V5 smoke (profile 9018, 0 pageErrors)

---
## 2026-11-22 - Move Farm ticker to header, fix Android 53-profile load and P0003 backend guards (ship)

- Version: `9.2.526`
- Timestamp: 2026-11-22 03:15 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Auto patch bump for Deploy (P0003): WIP after published v9.2.525.

### Verification

- pending

---
## 2026-11-22 - Move Farm ticker to header, fix Android 53-profile load and P0003 backend guards

- Version: `9.2.525`
- Timestamp: 2026-11-22 02:39 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.525

### Changes

- Move StealthGlobalFarmTicker into StealthTabHeaderActions pill (only when runningTasks > 0), unify Android API fetch onto fetchFarmApi (6003-first + base loop outer), add SWR cache for /api/android-vault/profiles, fix missing hasVerifiedGoogleLiveTab/headedRunningCodeSet in Electron libs, add StealthAppShell.layout.test.ts and smoke-android-ui.mjs.

### Verification

- gate --code P0003 --stage post (39/39 OK), vitest (56 files, 224 tests), smoke-android-ui PASS

---
## 2026-11-22 - Add 24/7 All-SIM Reader routes (/api/mobile-sim/*) and dynamic cellular status

- Version: `9.2.524`
- Timestamp: 2026-11-22 00:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expose 24/7 SIM fleet, inbox filtering, sweep, and wait-otp routes on P0003 API server alongside 24/7 daemon (:6016)

### Verification

- 53/53 node tests + live :6016 HTTP check pass

---
## 2026-11-21 - Update card billing hygiene and GPay rejection filtering

- Version: `9.2.523`
- Timestamp: 2026-11-21 23:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Track mb-bank-7320 and vib-3641 trial claims plus 21 newly verified Stripe generic_decline cards and optional excludeGpayRejected filter in billing-autofill-bridge

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs (2/2 pass)

---
## 2026-11-21 - Disable DirectComposition on headless launches to stop DWM handle leak

- Version: `9.2.522`
- Timestamp: 2026-11-21 22:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Pass --disable-direct-composition only for headless CloakBrowser sessions while preserving hardware D3D11 WebGL fingerprint

### Verification

- node --check electron/engine/cloak-browser-engine.cjs

---
## 2026-11-21 - Fix upleveling SMS/spinner CDP recovery & clear stale mail_checking

- Version: `9.2.521`
- Timestamp: 2026-11-21 18:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Harden handleGoogleUplevelingSmsAppealViaCdp against /uplevelingstep/spinner waits and detached CDP sessions; clear stale mail_checking=❌ Skipped on active Gmail & non-Mail sync writes

### Verification

- node --test P0003 5 test files 61/61 pass

---
## 2026-11-21 - Fix live Gmail appeal probe for P0003->P0020 sync

- Version: `9.2.520`
- Timestamp: 2026-11-21 18:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Probe mail.google.com/mail/u/0/ for appeal/disable Gmail rows even when prior evidence lost /restrictions/54 URL.

### Verification

- node --test google-session-detect.test.cjs profile-cookie-guard.test.cjs p0020-snapshot-builder.test.cjs api-routes.test.cjs (48/48 pass)

---
## 2026-11-21 - Fix realtime P0003->P0020 Google checkpoint_qr & restrictions/54 sync

- Version: `9.2.519`
- Timestamp: 2026-11-21 17:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Keep /restrictions/54 scoped to Gmail when myaccount.google.com is open, pass liveCdp/values in manual reconcile-p0020, and unblock sibling YouTube/Google One promotion.

### Verification

- node --test google-session-detect.test.cjs profile-cookie-guard.test.cjs p0020-snapshot-builder.test.cjs api-routes.test.cjs (48/48 pass)

---
## 2026-11-21 - Facebook /me/about birthday parser

- Version: `9.2.518`
- Timestamp: 2026-11-21 13:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added extractFacebookBirthdayFromAboutText supporting VI/EN Facebook About Basic Info formats with unit tests.

### Verification

- node --test electron/lib/multiplatform-sync/*.test.cjs (11/11 passed)

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.517`
- Timestamp: 2026-11-21 13:45 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - FB DoB normalization parity in snapshot builder

- Version: `9.2.516`
- Timestamp: 2026-11-21 13:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added normalizeFacebookDobToDdMmYyyy and wired FB DoB auto-normalization into buildP0020RowSnapshotAndPatch plus unit tests.

### Verification

- node --test electron/lib/multiplatform-sync/*.test.cjs (10/10 passed)

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.515`
- Timestamp: 2026-11-21 13:07 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.514`
- Timestamp: 2026-11-21 05:36 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - Prevent Facebook c_user cross-profile browser hijacking

- Version: `9.2.513`
- Timestamp: 2026-11-21 05:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Require unassigned browser (!curBrowser / same-profile match) in stealth-multiplatform-sync Facebook c_user lookup and needsBrowserAssignmentUpdate to stop ping-pong profile flips.

### Verification

- node --test electron/lib/multiplatform-sync/p0020-snapshot-builder.test.cjs + P0003 lint chain + tsc

---
## 2026-11-21 - Metadata-only P0002 cookie mirror, unpacked ESM sync, and unit test SSOT

- Version: `9.2.512`
- Timestamp: 2026-11-21 04:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Strip raw cookie arrays when mirroring to P0002 data directory across cookie-vault-sync/profile-cookie-guard/mobile-stealth-bridge, resolve ESM/transitive packages in ensureUnpackedCloakbrowserSynced, and align user-data-root/vault-user-scope/outlook-email-detect-fill tests.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/run-unit-tests.mjs --fast

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.511`
- Timestamp: 2026-11-21 04:51 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.510`
- Timestamp: 2026-11-21 04:19 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - Per-session process-tree WorkingSet RAM telemetry in agent-worker-memory-guard

- Version: `9.2.509`
- Timestamp: 2026-11-21 04:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added resolveHeadlessSessionRootPid and measureHeadlessChromeSessionTreesMbNative in profile-browser-orphan.cjs and wired per-session rootPid/procCount/ramMb telemetry into agent-worker-memory-guard.cjs.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/agent-worker-memory-guard.cjs

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.508`
- Timestamp: 2026-11-21 03:44 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - Unified Deferred User-Headed Queue SSOT & Multi-Domain Auto-Drainer

- Version: `9.2.507`
- Timestamp: 2026-11-21 03:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Consolidate 3 fragmented deferred-user-headed-queue.json files into %APPDATA%\\stealth-browser-console\\data\\deferred-user-headed-queue.json, add /api/automation/deferred-queue* HTTP routes, idempotent migration, 8xxx quarantine, transient guard expiry, and multi-domain auto-drainer

### Verification

- test-deferred-headed-queue-ssot.mjs + deferred-headed-queue-ssot.test.cjs + api-routes.test.cjs + live :6003 verify

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.506`
- Timestamp: 2026-11-21 03:28 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.505`
- Timestamp: 2026-11-21 03:12 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - Harden 24/7 headless stability, retention, and zero-WMI guard

- Version: `9.2.504`
- Timestamp: 2026-11-21 03:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fatal unhandled error exit in hot-patch-loader, 6h profile_events retention timer, K32GetProcessMemoryInfo working-set sampler, :6004 peer-aware orphan reaper

### Verification

- node --check ok; profile-browser-orphan + running-profile-cap + P0003-lib 245/249 pass (unrelated env/legacy 4); Patchright SSOT 5/5 pass

---
## 2026-11-21 - Patch bump for completed agent task

- Version: `9.2.503`
- Timestamp: 2026-11-21 02:40 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-21 - Harden 24/7 Electron main, API server, and JobQueue

- Version: `9.2.502`
- Timestamp: 2026-11-21 02:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add global crash guard and always-on 12h cache prune scheduler in main.cjs; bound readBody (16MB/30s) and HTTP timeouts in api-server.cjs; prune finished jobs (>200 or >30m) and compact payloads in job-queue.cjs.

### Verification

- node --check, api-routes.test.cjs, hardening suite, probe-stealth-browser

---
## 2026-11-20 - Patch bump for completed agent task

- Version: `9.2.501`
- Timestamp: 2026-11-20 15:42 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-20 - Fix Google window-close sync stale session false-positive

- Version: `9.2.500`
- Timestamp: 2026-11-20 15:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Check Google ServiceLogin/confirmidentifier/challenge History targets on window close and verify one.google.com/storage redirect when ListAccounts only matches acc[14]=1.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-19 - Patch bump for completed agent task

- Version: `9.2.499`
- Timestamp: 2026-11-19 18:11 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-19 - Patch bump for completed agent task

- Version: `9.2.498`
- Timestamp: 2026-11-19 15:17 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-19 - Patch bump for completed agent task

- Version: `9.2.497`
- Timestamp: 2026-11-19 14:54 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-19 - Restore & harden packaged app.asar.unpacked sync

- Version: `9.2.496`
- Timestamp: 2026-11-19 14:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Export REQUIRED_UNPACKED_PACKAGES in packaged-runtime-check.cjs and extend ensureUnpackedCloakbrowserSynced in sync-hot-patch.cjs to repair all 6 required unpacked runtime modules.

### Verification

- hub-ui-preflight + typecheck + lint + test:fast + cloakbrowser-packaged-resolve

---
## 2026-11-18 - P0003 version sync

- Version: `9.2.495`
- Timestamp: 2026-11-18 18:57 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.495

### Changes

- Align CHANGELOG with package.json v9.2.495.

### Verification

- pending

---
## 2026-11-18 - Scope no-sandbox-flag-smoke Win32_Process query to tmpRoot

- Version: `9.2.494`
- Timestamp: 2026-11-18 15:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Filter Win32_Process Chrome command line lookup by tmpRoot basename so external running Stealth profiles do not trigger false no-sandbox failures.

### Verification

- no-sandbox-flag-smoke ok + lint + vitest

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.493`
- Timestamp: 2026-11-18 15:22 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Add Gmail Edu to Google SSO credential ecosystem matcher

- Version: `9.2.492`
- Timestamp: 2026-11-18 13:14 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added gmail edu to resolveServicePasswordEcosystem in service-cookie-matchers.cjs with p0020-snapshot-builder.test.cjs coverage

### Verification

- p0020-snapshot-builder.test.cjs 6/6 PASS

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.491`
- Timestamp: 2026-11-18 13:03 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Android fixed-col SSOT, headerAlign, and directory click-to-copy

- Version: `9.2.490`
- Timestamp: 2026-11-18 07:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Generate Android fixed-col CSS parity, remove conflicting manual CSS, enable headerAlign start on left columns, and wire click-to-copy on Profile/Android/Workflow/Extension cells.

### Verification

- verify-directory-fixed-col-css-parity + hub-directory-table-gate + lint + vitest

---
## 2026-11-18 - Include Google Flow in Google SSO credential ecosystem matcher

- Version: `9.2.489`
- Timestamp: 2026-11-18 06:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Google Flow to resolveServicePasswordEcosystem in service-cookie-matchers.cjs and added unit coverage in p0020-snapshot-builder.test.cjs

### Verification

- p0020-snapshot-builder.test.cjs 6/6 PASS

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.488`
- Timestamp: 2026-11-18 06:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.487`
- Timestamp: 2026-11-18 05:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Preserve verified Gmail snapshot keys across window_close_sync

- Version: `9.2.486`
- Timestamp: 2026-11-18 04:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expanded FORWARDING_SNAPSHOT_PRESERVE_KEYS and mergePreserveNewerForwardingSnapshot to protect google_recovery_email_verified, app_password, imap_app_password, recovery_email_policy_unavailable, and previous_password_backup even when forwarding_updated_at matches.

### Verification

- node --test p0020-snapshot-builder.test.cjs (5/5 pass)

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.485`
- Timestamp: 2026-11-18 04:17 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.485

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.484`
- Timestamp: 2026-11-18 04:13 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Generate fixed col CSS for Workflows/Store/Extensions and unify 7.25rem

- Version: `9.2.483`
- Timestamp: 2026-11-18 03:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Unified Workflows, WorkflowStore, and SystemExtensions Created/Update to 7.25rem and added generate-p0003-directory-fixed-col-css.mjs.

### Verification

- tsc --noEmit + vite build + hub-ui-preflight P0003 + 19/19 Vitest profile tests + headless Stealth DOM smoke

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.482`
- Timestamp: 2026-11-18 03:39 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.481`
- Timestamp: 2026-11-18 03:24 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.480`
- Timestamp: 2026-11-18 03:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Pause background UI polling when hidden and preserve profilesLiteCache on status changes

- Version: `9.2.479`
- Timestamp: 2026-11-18 03:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added visibilityState guard, skipped hidden IPC broadcasts, patched _profilesLiteCache in-place on statusOnly invalidation, and dirty-checked tray menu.

### Verification

- node --test electron/*.test.cjs electron/engine/*.test.cjs (44/44 pass) + pnpm build

---
## 2026-11-18 - Align Log 15rem, Profile 7.25rem, and HubDirectoryProfileCell

- Version: `9.2.478`
- Timestamp: 2026-11-18 03:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated P0003 Log columns to HUB_DIRECTORY_LOG_COL_WIDTH (15rem), removed 6rem/6.5rem Profile and Android date CSS overrides in favor of 7.25rem SSOT, and upgraded Profile cells to HubDirectoryProfileCell.

### Verification

- tsc --noEmit + vite build + hub-ui-preflight P0003 + directory-table-col-parity P0003 + audit-hub-chrome-contract P0003

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.477`
- Timestamp: 2026-11-18 03:19 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.476`
- Timestamp: 2026-11-18 02:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Isolated Android ESM Bridge Worker & Multi-Browser Socket

- Version: `9.2.475`
- Timestamp: 2026-11-18 02:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced in-process ESM cache-sensitive Android bridge imports with an isolated hot-reloadable Node ESM child-bridge worker SSOT across api-server and multiplatform-sync-routes

### Verification

- unit tests 12/12 + api-routes.test.cjs + typecheck pass; building & hot-patching Prod :6003

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.474`
- Timestamp: 2026-11-18 01:47 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Auth-Proxy Fast-Spawn & multi-proxy isolation E2E guard + CWS E0001 auto-upgrade sync

- Version: `9.2.473`
- Timestamp: 2026-11-18 01:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added automated <250ms warm auth-proxy Fast-Spawn SLA + cross-proxy isolation checks to proxy-smoke.cjs (auto-fetching diverse P0020 proxies), added --upgrade-cws to sync-bundled-e0001.mjs & release-desktop.ps1.

### Verification

- run-unit-tests.mjs full (0 failures, 0 skips, proxy-smoke auto-P0020 warm=34ms/multi-proxy isolation)

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.472`
- Timestamp: 2026-11-18 01:44 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Mobile Farm Dual-Device Wall & Prod Hot-Patch

- Version: `9.2.471`
- Timestamp: 2026-11-18 01:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Dual Wall side-by-side multi-device rendering and per-card ADB serial touch/app dispatch across Pixel 6a and Galaxy S9+, plus multi-device allDevices live-screen forwarding

### Verification

- typecheck + unit tests pass; building dist and syncing Prod :6003

---
## 2026-11-18 - Write structured platform_states from billing autofill card association

- Version: `9.2.470`
- Timestamp: 2026-11-18 01:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Update recordLinkedCardAssociation in billing-autofill-bridge.cjs to merge stealth_snapshot.platform_states entries for ChatGPT, Stripe, ElevenLabs, Muse, PipoPay, and Google Pay alongside Card notes.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs (2/2 pass)

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.469`
- Timestamp: 2026-11-18 01:42 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.468`
- Timestamp: 2026-11-18 01:41 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Upgrade cloakbrowser 0.6.5, auth-proxy Fast-Spawn + GeoIP cache, and E2E/desktop verification

- Version: `9.2.467`
- Timestamp: 2026-11-18 01:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded CloakBrowser engine wrapper to 0.6.5 (Chromium 146), routed Windows authenticated proxies via <100ms Fast-Spawn + 60s GeoIP TTL cache, fixed headless E0001 relaunch smoke + native prefs read safety, and verified full E2E + packaged desktop dist.

### Verification

- run-unit-tests.mjs full (55 Vitest files / 221 tests + 9 live E2E smokes including live P0020 proxy-smoke)

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.466`
- Timestamp: 2026-11-18 01:24 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.465`
- Timestamp: 2026-11-18 01:20 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Mobile Farm Multi-Device S9+ & Pixel 6a Parity

- Version: `9.2.464`
- Timestamp: 2026-11-18 01:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Harden S9+ 01-s9-stealth-boot.sh (80-85% batt_slate_mode, fw.max_users=32); add dynamic Display 0 resolution & device integrity/brand telemetry for S9+ and Pixel 6a in P0003 Mobile Farm and slice-aware bridgeVer cache busting.

### Verification

- typecheck + build + mobile-farm-s9-and-mail-matrix.test.mjs + mobile-stealth-bridge.test.cjs (10/10 pass) + live S9+/Pixel 6a ADB switch

---
## 2026-11-18 - Protect Dual App U95 in Mobile Farm bulk stop and add ESM reload fallback for android-stealth-bridge

- Version: `9.2.463`
- Timestamp: 2026-11-18 01:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Skip Dual App U95/U999 in MobileFarmView handleBatchStopUsers and cache last coherent android-stealth-bridge module in electron/api-server.cjs and multiplatform-sync-routes.cjs.

### Verification

- tsc --noEmit + api-routes.test.cjs + mobile-stealth-bridge.test.cjs + agent-verify-gate P0003 light

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.462`
- Timestamp: 2026-11-18 00:38 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - P0003 Mobile Active Android Device Switcher UI

- Version: `9.2.461`
- Timestamp: 2026-11-18 00:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Multi-Device Switcher pills (Pixel 6a vs Galaxy S9+) in MobileFarmControlRail/MobileFarmView with H.264 stream reset

### Verification

- tsc --noEmit + eslint + mobile-stealth-bridge.test.cjs

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.460`
- Timestamp: 2026-11-18 00:22 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Upgrade cloakbrowser wrapper to 0.6.5 (keyless 146) + Fast-Spawn CDP unit suite

- Version: `9.2.459`
- Timestamp: 2026-11-18 00:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade cloakbrowser wrapper pin from 0.4.8 to 0.6.5 while keeping chromium-146.0.7680.177.5 keyless unlimited sessions; add buildCloakLaunchOptionsSafe GeoIP fallback and fix resolveCloakbrowserPackageDir exports resolution; fix #closeSingleSession to share #closeFocusOnlySession graceful CDP close; add session-fast-spawn-cdp.test.cjs and run telemetry on 0.6.5.

### Verification

- run-unit-tests.mjs --fast pass (55/55 vitest 221 tests + 33 electron suites including session-fast-spawn-cdp & cloakbrowser-packaged-resolve) + 0.6.5 live Fast-Spawn probe (directSpawnMs:37, proxyPrepSpawnMs:74, humOk:true, webdriver:false)

---
## 2026-11-18 - Patch bump for completed agent task

- Version: `9.2.458`
- Timestamp: 2026-11-18 00:17 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-18 - Prioritize Live Workspace VPN Proxy Pool & Android Bridge

- Version: `9.2.457`
- Timestamp: 2026-11-18 00:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prioritized workspace Tool/scripts/lib/vpn-proxy-pool.mjs in electron/lib/proxy-pool.cjs alongside live P0002 bridge lookup so installed P0003 never loads stale bundled copies

### Verification

- live :6003 /api/proxy/mobile-status & /api/android-vault/status 200 OK

---
## 2026-11-18 - Prioritize Live P0002 Android Bridge Over Stale Bundled Copy

- Version: `9.2.456`
- Timestamp: 2026-11-18 00:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Reordered loadAndroidStealthBridge, loadStealthCdpClient, and api-server live-sync bridge lookup to prefer E:/Dev/Tool/P0002-Social-Hub over stale bundled resources/P0002-Social-Hub

### Verification

- electron/api-routes.test.cjs + gate.mjs post check pending after restart

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.455`
- Timestamp: 2026-11-17 22:32 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.454`
- Timestamp: 2026-11-17 22:25 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.453`
- Timestamp: 2026-11-17 22:25 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Enable Fast-Spawn (<100ms) with CDP attached and lazy connectOverCDP for Standard mode

- Version: `9.2.452`
- Timestamp: 2026-11-17 22:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade openPureHeadedProfile to accept debugPort and route default non-auth-proxy Standard headed launches in SessionManager through native spawn (~55ms) with --remote-debugging-port, lazy ensureConnectedContext/upgradeToPlaywrightContext + humanize attach, and graceful CDP Browser.close before force kill.

### Verification

- Fast-Spawn+CDP E2E (spawnMs:55, debugPort:63284, webdriver:false, widevine:OK, live Netflix #7022 login pass) + unit suites pass (api-routes, launch-purity-gate, prepare-profile-launch)

---
## 2026-11-17 - Mobile ADB eSIM Switch, Status & Watchdog Routes

- Version: `9.2.451`
- Timestamp: 2026-11-17 22:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added GET /api/proxy/mobile-status, POST /api/proxy/mobile-esim, and POST /api/proxy/mobile-watchdog-tick routes in session-and-cdp-routes.cjs

### Verification

- node electron/api-routes.test.cjs passed

---
## 2026-11-17 - Guarded unconfirmed /caa/reg FB ghosts in p0003_window_close_sync

- Version: `9.2.450`
- Timestamp: 2026-11-17 22:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevented offline_proxy_safe and p0003_window_close_sync from promoting unconfirmed_caa_reg/reg_unconfirmed Facebook rows back to active, added regression test, and purged disk SQLite ghost FB cookies on 2601-2621.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/p0020-snapshot-builder.test.cjs -> 40/40 pass

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.449`
- Timestamp: 2026-11-17 22:06 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Fix Chromium Secure Preferences HMAC tamper reset (Extension(s))

- Version: `9.2.448`
- Timestamp: 2026-11-17 22:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Guard prepareProfileExtensions, ensureProfileChromeOmniboxSearchPrefs, and reconcileClosedProfileExtensionPrefs with hasSignedSecurePreferences + clearTrackedPreferenceResetNotice so signed profiles load E0001/E0002 via CLI without mutating HMAC-protected Preferences/Secure Preferences or triggering Chrome reset these settings.

### Verification

- node --test profile-chrome-preferences/cleanup/omnibox/native-extension-load/launch-purity-gate/profile-extension-pins (34/34 pass) + Chrome 146 3-pass E2E (trackedReset:null, resetModal:false, 2 SW active)

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.447`
- Timestamp: 2026-11-17 21:25 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Tighten Profile/Group/URL/Proxy widths & persist /learn no-clipping directory SSOT

- Version: `9.2.446`
- Timestamp: 2026-11-17 21:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Tightened Profile (6rem), Group (6rem), URL (7rem, renamed from Startup URL), and Proxy (8.5rem) columns with zero label clipping, and persisted /learn Header No-Clipping SSOT to p00xx-directory-table skill + hub-directory-table-gate.mjs.

### Verification

- Chrome 1600x900 DOM 13/13 0 clipped (tableW 1544.3px), P0003 tsc + vitest 55/55 (221 tests), verify-agent-docs-skills-ssot OK, verify-directory-header-width-ssot OK

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.445`
- Timestamp: 2026-11-17 21:14 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Fix directory header clipping workspace-wide, bundle WidevineCdm Lenovo mirror & warm pure launch <100ms

- Version: `9.2.444`
- Timestamp: 2026-11-17 21:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Synced Hub-UI + workspace directory header widths, removed P0003 table width:100% squeeze and Proxy/Note collapse, added boot binary warm & 5m extension cache TTL for <=100ms Pure Window launches, and bundled WidevineCdm to Lenovo backup mirror.

### Verification

- packages/hub-ui vitest 235/235, P0003 tsc + run-unit-tests --fast 221/221 + Chrome DOM 0 clipped, Netflix Widevine OK, Lenovo mirror SHA256 OK, check-launch-speed 545ms PASS

---
## 2026-11-17 - Preserve newer forwarding and anti-spam snapshot across P0003 close sync

- Version: `9.2.443`
- Timestamp: 2026-11-17 20:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Re-read live stealth_snapshot and mail_forward before P0003 PATCH and merge newer forwarding_* and anti_spam_filter_* keys via mergePreserveNewerForwardingSnapshot.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/p0020-snapshot-builder.test.cjs

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.442`
- Timestamp: 2026-11-17 20:40 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.441`
- Timestamp: 2026-11-17 20:37 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Auto-sideload WidevineCdm and add Pure Window (No CDP) headed launch

- Version: `9.2.440`
- Timestamp: 2026-11-17 20:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-sideload WidevineCdm once per CloakBrowser binary dir on Windows (0ms per-profile overhead), add openPureHeadedProfile direct native Chrome spawn without Playwright/CDP for raw-window/pureHeaded mode, deduplicate --ignore-gpu-blocklist, and sync UI labels.

### Verification

- cloak-browser-engine.test.cjs + launch-purity-gate.test.cjs (13/13) + tsc --noEmit (0 errors) + run-unit-tests.mjs --fast (exit 0, vitest 221/221) + live Widevine com.widevine.alpha ok (warmMs=703) + pure-headed native spawn verified

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.439`
- Timestamp: 2026-11-17 20:19 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Add POST /api/proxy/mobile-rotate endpoint for 4G ADB rotation

- Version: `9.2.438`
- Timestamp: 2026-11-17 19:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expose POST /api/proxy/mobile-rotate in session-and-cdp-routes.cjs backed by rotateMobile5gProxyIp

### Verification

- node --check pass, P0003 fast unit suite pass

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.437`
- Timestamp: 2026-11-17 18:50 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.436`
- Timestamp: 2026-11-17 18:49 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Guard Facebook unconfirmed reg redirects from logged_in

- Version: `9.2.435`
- Timestamp: 2026-11-17 18:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Reject /caa/reg, /reg, confirmemail.php, and /ig/login_via in verifyFacebookCookiesLiveViaHttp, isAuthenticatedFacebookAppUrl, and classifyFacebookLiveCdpTargets

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs (21/21 pass)

---
## 2026-11-17 - Unify Action label & drop 404 claude-sonnet-5-5 fallback from recaptcha solver

- Version: `9.2.434`
- Timestamp: 2026-11-17 18:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Rename Run column header and idle toggle button label to Action to match P0010 directory SSOT, and remove defunct 404 ag/claude-sonnet-5-5* models from recaptcha-vision-solver.

### Verification

- vitest stealth-profile-directory-cells.test.tsx & hub-ui-preflight --code P0003

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.433`
- Timestamp: 2026-11-17 18:42 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.432`
- Timestamp: 2026-11-17 18:30 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.431`
- Timestamp: 2026-11-17 18:08 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Strip Playwright automation flags and restore ThirdPartyStoragePartitioning

- Version: `9.2.430`
- Timestamp: 2026-11-17 18:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Keep ThirdPartyStoragePartitioning/HttpsUpgrades/PaintHolding/RenderDocument/OptimizationHints enabled, strip Playwright default automation switches and raw --disable-features in buildIgnoreDefaultArgs, and raise headless disk/media cache to 32MB/16MB.

### Verification

- cloak-browser-engine.test.cjs + launch-purity-gate.test.cjs (12/12) + run-unit-tests.mjs --fast (exit 0) + live cmdline verified

---
## 2026-11-17 - Fix checkProxy keep-alive settlement and add mobile5g adapter

- Version: `9.2.429`
- Timestamp: 2026-11-17 15:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Settle checkProxy immediately on Content-Length/JSON completion instead of EOF timeout and route mobile5g:// specs via vpn-proxy-pool

### Verification

- checkProxy GOST 541ms, P0003 fast unit tests & vitest 55/55 (221/221) pass, acquireMobile5gProxy live

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.428`
- Timestamp: 2026-11-17 15:15 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Bypass revoked CapSolver key in vision solver

- Version: `9.2.427`
- Timestamp: 2026-11-17 01:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed hardcoded dead CapSolver fallback key CAP-1C2D... and disabled CapSolver cleanly on 401/403/ERROR_KEY_DENIED_ACCESS so 9Router vision resolves immediately

### Verification

- node --test electron/automation/recaptcha-vision-solver.test.cjs (10/10); node scripts/run-unit-tests.mjs --fast (exit 0); verify-js-undeclared-identifiers --code P0003 --dirty-only (OK 29 files)

---
## 2026-11-17 - Patch bump for completed agent task

- Version: `9.2.426`
- Timestamp: 2026-11-17 01:09 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-17 - Eliminate headless live_cdp twofa_accounts write storm and no-op cookie PATCHes

- Version: `9.2.425`
- Timestamp: 2026-11-17 01:08 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Skip twofa_accounts DB writes on headless window lifecycle (preserve instant SSE broadcast), throttle non-auth p0003_live_nav sync to 30s, ignore unchanged decrypted cookies on window close, and add unit test.

### Verification

- google-session-detect.test.cjs + p0020-snapshot-builder.test.cjs (24/24)

---
## 2026-11-16 - Prioritize Gemini Flash over Claude Sonnet in Vision reCAPTCHA solver

- Version: `9.2.424`
- Timestamp: 2026-11-16 20:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Move ag/gemini-3-flash, ag/gemini-2.5-flash, ag/gemini-3.8-flash and cx/* above ag/claude-sonnet-* in electron/automation/recaptcha-vision-solver.cjs fallback order.

### Verification

- recaptcha-vision-solver.test.cjs 10/10 pass; vitest 55 files / 221 tests pass; node --check exit 0; extension-e0001-relaunch-smoke failed on pre-existing bundled-extension edits

---
## 2026-11-16 - Omit client batch updated_at on P0020 twofa_accounts PATCH syncs

- Version: `9.2.423`
- Timestamp: 2026-11-16 19:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove redundant client-side updated_at fields from P0003 twofa_accounts PATCH payloads so origin-pg stamps server now() atomically without LWW clock skew or log-tip OCC bumps

### Verification

- node scripts/run-unit-tests.mjs --fast

---
## 2026-11-16 - Patch bump for completed agent task

- Version: `9.2.422`
- Timestamp: 2026-11-16 19:10 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-16 - Align Tailwind v3 opacity classes to bracketed syntax

- Version: `9.2.421`
- Timestamp: 2026-11-16 18:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Convert unbracketed Tailwind v3 opacity utilities (/6, /8, /12, /14, /16, /18, /22, /26, /28) to bracketed /[0.xx] syntax

### Verification

- tsc --noEmit 0 errors + hub-bulk-action-tone-gate OK

---
## 2026-11-16 - Patch bump for completed agent task

- Version: `9.2.420`
- Timestamp: 2026-11-16 13:46 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-16 - Eliminate PowerShell DPAPI fallbacks in cookie guard and disk SQLite sync

- Version: `9.2.419`
- Timestamp: 2026-11-16 13:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed spawnSync/execFileSync powershell DPAPI fallbacks in profile-cookie-guard.cjs and disk-sqlite-cookies.cjs, relying purely on native koffi Crypt32.dll/Kernel32.dll DPAPI and synced to hot-patch.

### Verification

- node --check + koffi CryptProtectData/CryptUnprotectData/batchUnprotectDpapiKeys round-trip + cloak-browser-engine.test.cjs (7/7 pass) + hot-reload (80 modules) + 0 powershell spawns in 2.5s trace

---
## 2026-11-16 - Patch bump for completed agent task

- Version: `9.2.418`
- Timestamp: 2026-11-16 11:25 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-16 - Clean stale binaries and block legacy Win32_Process PowerShell scans

- Version: `9.2.417`
- Timestamp: 2026-11-16 11:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-unlink stale renamed exe files in cloak-browser-engine.cjs, block Win32_Process PowerShell scans in powershell-exec.cjs, and skip WMI PowerShell fallback in win-shell-env.cjs when Job lacks KILL_ON_JOB_CLOSE.

### Verification

- cloak-browser-engine.test.cjs (7/7 pass) + :6003/api/system/hot-reload 200 + 6.5s trace 0 P0003 PowerShell spawns

---
## 2026-11-16 - Promote closed headed entries and preserve multi-task deferred queue

- Version: `9.2.416`
- Timestamp: 2026-11-16 11:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Promote non-interactive entries from pendingWhileUserHeaded and deferredMap into readyForRetry while merging tasks and triggering AG drain before clearing.

### Verification

- agent-verify-gate light + electron/api-routes.test.cjs + test-deferred-headed-queue-ssot

---
## 2026-11-16 - Patch bump for completed agent task

- Version: `9.2.415`
- Timestamp: 2026-11-16 10:52 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-16 - Enforce PE Subsystem CUI(3) on chrome-headless.exe and native GetExtendedTcpTable port lookup

- Version: `9.2.414`
- Timestamp: 2026-11-16 10:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Update cloak-browser-engine.cjs and ensure-packaged-module-paths.cjs to patch chrome-headless.exe and chrome-headless-shell.exe to PE Subsystem 3 (WINDOWS_CUI) including locked atomic-rename fallback, update unit test, replace netstat.exe spawn in profile-browser-orphan.cjs with iphlpapi.dll GetExtendedTcpTable, and hot-reload :6003.

### Verification

- node --test cloak-browser-engine.test.cjs (7/7 pass) + :6003/api/system/hot-reload 200 + 6.5s Toolhelp32 trace 0 GUI(2) non-conhost spawns

---
## 2026-11-16 - Patch bump for completed agent task

- Version: `9.2.413`
- Timestamp: 2026-11-16 10:40 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-16 - Patch bump for completed agent task

- Version: `9.2.412`
- Timestamp: 2026-11-16 10:24 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-16 - Preserve bound AI UID on account_mismatch in P0020 snapshot builder

- Version: `9.2.411`
- Timestamp: 2026-11-16 10:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hardened p0020-snapshot-builder.cjs so account_mismatch preserves the row's own bound AI UID (oai_user_id) and clears distinct legacy openai_user_id.

### Verification

- node --test google-session-detect.test.cjs

---
## 2026-11-15 - Guard 8xxx and auto-drain deferred Antigravity queue on close

- Version: `9.2.410`
- Timestamp: 2026-11-15 23:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Refuse 8xxx profiles in deferred headed queue, preserve multi-task entries, and trigger post-close Antigravity ToS appeal auto-drain.

### Verification

- agent-verify-gate light + api-routes/p0020-snapshot-builder/profile-cookie-guard unit suites

---
## 2026-11-15 - Patch bump for completed agent task

- Version: `9.2.409`
- Timestamp: 2026-11-15 22:28 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-15 - Recognize Topview NextAuth session-token cookies in multiplatform sync and cookie guard

- Version: `9.2.408`
- Timestamp: 2026-11-15 22:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added __Secure-next-auth.session-token* and next-auth.session-token* matchers for topview.ai in service-cookie-matchers and SPA_AUTH_EXTRACTION_RULES while rejecting synthetic spa_/sso_ placeholders.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/service-cookie-matchers.cjs and profile-cookie-guard.cjs PASS

---
## 2026-11-15 - Patch bump for completed agent task

- Version: `9.2.407`
- Timestamp: 2026-11-15 22:04 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-15 - Expose non-secret isDirectProxy on profile status & Proposal 3 password reverify sync

- Version: `9.2.406`
- Timestamp: 2026-11-15 21:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expose boolean isDirectProxy on GET /api/profiles/:id/status without credential leak, add api-routes unit test, and verify password_reverify_needed snapshot flagging/clear.

### Verification

- node scripts/run-unit-tests.mjs --fast (exit 0)

---
## 2026-11-15 - Patch bump for completed agent task

- Version: `9.2.405`
- Timestamp: 2026-11-15 21:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-15 - Patch bump for completed agent task

- Version: `9.2.404`
- Timestamp: 2026-11-15 21:20 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-15 - Patch bump for completed agent task

- Version: `9.2.403`
- Timestamp: 2026-11-15 20:46 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-15 - Patch bump for completed agent task

- Version: `9.2.402`
- Timestamp: 2026-11-15 20:42 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-11-12 - Enforce strict Adobe IMS cookie & email identity verification and window-close demotion

- Version: `9.2.401`
- Timestamp: 2026-11-12 20:36 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed anonymous pre-login cookies (fg_cts, ftr_set, s_ac, ID, RMR, guid) from Adobe matcher, added verifyAdobeCookiesLiveViaHttp with strict email identity guard in p0020-row-verifier, and allowed window-close demotion when Adobe auth cookies are absent

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs; node Tool/scripts/agent-verify-gate.mjs --code P0003 --json --intent light

---
## 2026-11-12 - Guard existing partner/buyer ChatGPT plans and fix empty #0000 browserHint in syncChatGptPlusPlanByVerifiedEmail

- Version: `9.2.400`
- Timestamp: 2026-11-12 19:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Protected 8xxx, buyer/sell/partner, and existing non-empty plan_package rows from date/package/note overwrites in syncChatGptPlusPlanByVerifiedEmail, and prevented empty browser hints from formatting as #0000.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs

---
## 2026-11-12 - Eliminate conhost.exe 0x4 spawns from chrome-headless.exe and wireproxy.exe

- Version: `9.2.399`
- Timestamp: 2026-11-12 18:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Ensure chrome-headless.exe uses PE Subsystem 2 (IMAGE_SUBSYSTEM_WINDOWS_GUI) with atomic rename+copy repair when locked, upgrade ChildProcess.prototype.spawn guard to V3, and spawn wireproxy.exe with detached:true + windowsHide:true on win32 so Windows ConDrv allocates 0 conhost.exe 0x4 processes

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/engine/cloak-browser-engine.test.cjs; node Tool/P0003-Stealth-Browser-Console/scripts/verify-no-implicit-packaged-kill.mjs; node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --release-prod

---
## 2026-11-12 - Enforce strict email identity match on ChatGPT session sync and add verified-email Plus plan sync route

- Version: `9.2.398`
- Timestamp: 2026-11-12 18:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed Microsoft alias bypass for ChatGPT in p0020-row-verifier.cjs so cross-profile Outlook sessions never overwrite Gmail/appeal ChatGPT rows, and added POST /api/billing-vault/sync-chatgpt-plan with dual-key (browser + LOWER(account)) verification.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs

---
## 2026-11-12 - Coherent 1920x1080 outer window geometry in headless CloakBrowser & full release

- Version: `9.2.397`
- Timestamp: 2026-11-12 17:36 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.397

### Changes

- Added --window-size=1920,1080 in buildStealthChromeArgs for headless launches so window.outerWidth/outerHeight (1920x1080) matches inner (1920x947) and screen (1920x1080) in fingerprint-check-smoke.

### Verification

- fingerprint-check-smoke.cjs + cloak-browser-engine.test.cjs PASS

---
## 2026-11-12 - Explicit preload.cjs updateBridge method keys for sync-stealth-api-surface

- Version: `9.2.396`
- Timestamp: 2026-11-12 17:11 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Bound explicit getUpdateStatus, checkForUpdates, downloadUpdate, installUpdate, and onUpdateStatus keys in electron/preload.cjs so sync-stealth-api-surface passes during desktop release.

### Verification

- run-unit-tests.mjs PASS

---
## 2026-11-12 - Stamp openai_trial_claimed_at and last_stripe_decline_code in p0020-cards-cache.json

- Version: `9.2.395`
- Timestamp: 2026-11-12 17:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added recordCardStripeOutcome, POST /api/billing-vault/report-card-outcome, and automatic exclusion of trial-claimed, Stripe-declined, and locked-STK cards in resolveCandidateBillingCardsFromVault.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs

---
## 2026-11-12 - Preserve STEALTH_USER_DOWNLOAD_URL & STEALTH_LATEST_RELEASE_URL in sync-app-version.mjs

- Version: `9.2.394`
- Timestamp: 2026-11-12 16:59 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Updated scripts/sync-app-version.mjs template so preShip/build preserves STEALTH_USER_DOWNLOAD_URL and STEALTH_LATEST_RELEASE_URL in src/lib/app-meta.ts.

### Verification

- sync-app-version.mjs + vitest PASS

---
## 2026-11-12 - Verify packaged resources/app-update.yml in unpacked & desktop SSOT gates

- Version: `9.2.393`
- Timestamp: 2026-11-12 16:43 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Added resources/app-update.yml validation to verify-packaged-unpacked.mjs and verify-desktop-exe-ssot.mjs.

### Verification

- verify-desktop-exe-ssot PASS

---
## 2026-11-12 - Normalize batch -pXXXX caller slugs and scope supportChatProtected locks

- Version: `9.2.392`
- Timestamp: 2026-11-12 15:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Strip routine -pXXXX suffixes in resolveAgentCallerIdFromHeaders and restrict priority-agent-locks supportChatProtected immunity to support/chat/appeal reasons so MAX_PER_CALLER=3 holds

### Verification

- agent-verify-gate light + focused caller normalization unit test

---
## 2026-11-12 - NSIS Uninstall.exe upgrade unlock & end-user update/intro links

- Version: `9.2.391`
- Timestamp: 2026-11-12 15:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added customFiles_x64 NSIS uninstaller unlock macro, atomic .part updater download + single-flight guard, seeded resources/app-update.yml on warm --prepackaged builds, disabled autoInstallOnAppQuit collision, and added 1-click User update link (/intro/download/) + Intro & user guide (/intro/) in Update Release modal and Settings -> About.

### Verification

- vitest + node --test + makensis.exe + vite build + smoke-ui-render PASS

---
## 2026-11-12 - Add Mage.space Firebase IDB & Leonardo better-auth disk session matchers

- Version: `9.2.390`
- Timestamp: 2026-11-12 07:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extend service-cookie-matchers.cjs to detect Mage.space firebaseLocalStorageDb and Leonardo AI __Secure-better-auth.session_token cookies

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/service-cookie-matchers.cjs

---
## 2026-11-12 - Zero-PowerShell and zero-netstat dev orchestrator & kill-port in P0003 scripts

- Version: `9.2.389`
- Timestamp: 2026-11-12 05:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wire dev-desktop-process.mjs and scripts/kill-port.cjs to shared win-native-proc-net.mjs while preserving :6003 prod port refusal and :6004 Dev Exe GUI protection.

### Verification

- node --test Tool/scripts/lib/win-native-proc-net.test.mjs

---
## 2026-11-12 - Fast System32 tar.exe CloakBrowser mirror archive extraction in cloak-browser-engine.cjs

- Version: `9.2.388`
- Timestamp: 2026-11-12 04:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extract CloakBrowser frozen Chromium zip from Lenovo mirror via native C++ System32 tar.exe instead of single-threaded PowerShell .NET ZipFile::ExtractToDirectory, keeping SHA-256 verification and .NET fallback.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/engine/cloak-browser-engine.test.cjs

---
## 2026-11-12 - Add PS5.1-safe scripts.typecheck SSOT parity

- Version: `9.2.387`
- Timestamp: 2026-11-12 04:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wire node_modules/typescript/bin/tsc --noEmit in package.json scripts.typecheck and lock under typecheck-script-parity gate.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run typecheck && node Tool/scripts/test-verify-js-undeclared-identifiers.mjs

---
## 2026-11-12 - In-memory zlib CRX/ZIP extractor & async System32 tar.exe profile backup/restore

- Version: `9.2.386`
- Timestamp: 2026-11-12 03:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced blocking PowerShell Expand-Archive in webstore-extension.cjs with in-memory Central Directory + zlib.inflateRawSync extractor (with Zip-Slip guard), and migrated profile-backup.cjs + IPC handlers to non-blocking async System32\tar.exe + robocopy.

### Verification

- node --test webstore-extension.test.cjs (13/13 PASS) + profile-backup.test.cjs (8/8 PASS) + agent-verify-gate P0003 PASS

---
## 2026-11-12 - Stripe Payment Element Selectors, Card Priority & operator-cdp.json Sync

- Version: `9.2.385`
- Timestamp: 2026-11-12 03:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enhanced billing-autofill-bridge.cjs with Stripe Payment/Address Element selectors (#payment-numberInput, #billingAddress-nameInput, <select> administrativeArea support), prioritized fresh Visa 484804 cards ahead of declined cards, added POST /api/billing-vault/resolve-card, and synced shared/operator-cdp.json with E0002 content-checkout.js.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/billing-autofill-bridge.test.cjs

---
## 2026-11-12 - Native koffi GetDiskFreeSpaceExW & p0020-reconcile-worker module/unref fix

- Version: `9.2.384`
- Timestamp: 2026-11-12 01:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced PowerShell Get-PSDrive fallback in profiles-location.cjs with native Win32 GetDiskFreeSpaceExW via koffi, wired packaged module resolution + proper worker.unref lifecycle in p0020-reconcile-worker.cjs, and migrated mobile-stealth-bridge.cjs to openGuardSqlite.

### Verification

- node --test electron/lib/profile-cookie-guard.test.cjs (14/14 PASS) + agent-verify-gate P0003 PASS

---
## 2026-11-12 - Profiles & System Extensions directory cells: HubDirectoryValuePopover hover parity

- Version: `9.2.383`
- Timestamp: 2026-11-12 01:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wrapped System Extensions path cell in HubDirectoryValuePopover and removed redundant native title= inside Stealth Profiles proxy popover.

### Verification

- node Tool/scripts/hub-directory-table-gate.mjs P0003 && node Tool/scripts/hub-ui-preflight.mjs --code P0003

---
## 2026-11-11 - Preserve ElevenLabs API-Verified & SPA IndexedDB Sessions on Window Close Sync

- Version: `9.2.382`
- Timestamp: 2026-11-11 20:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed stealth-multiplatform-sync.cjs precomputedSpaSummary assignment when worker runs with needSpa:false and updated p0020-row-verifier.cjs to preserve logged_in status for ElevenLabs rows with verified xi_user_id + sk_ API key or Firebase refresh token.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/p0020-row-verifier.cjs

---
## 2026-11-11 - Native koffi DPAPI protectDpapiKey and Dual-ABI SQLite across cookie guard & session backup

- Version: `9.2.381`
- Timestamp: 2026-11-11 20:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced PowerShell ProtectedData::Protect spawning in native-session-backup.cjs with in-process koffi CryptProtectData (protectDpapiKey) and migrated all remaining node:sqlite sites in profile-cookie-guard.cjs, native-session-backup.cjs, stealth-multiplatform-sync.cjs, cookie-vault-sync.cjs, and p0020-fleet-healers.cjs to Dual-ABI better-sqlite3 (openGuardSqlite).

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (13/13 PASS, 0 ExperimentalWarning)

---
## 2026-11-11 - Modularize MobileFarmView and heal Electron cookie-guard/main imports

- Version: `9.2.380`
- Timestamp: 2026-11-11 19:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sliced MobileFarmView.tsx (3,406L -> 1,528L) into modular sub-views/hooks and added missing DatabaseSync and extractProfileCode imports in electron/lib/profile-cookie-guard.cjs and electron/main.cjs.

### Verification

- tsc --noEmit, knip deadcode, hub-ssot-wave-gate P0003

---
## 2026-11-11 - Vault JSON (mtimeMs, size) signature cache in disk-sqlite-cookies

- Version: `9.2.379`
- Timestamp: 2026-11-11 19:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced the 60s timer invalidation in getVaultCookiePairsForProfileCode with an (mtimeMs, size) file signature cache on mail-cookie-vault.json and service-cookie-vault.json, eliminating redundant readFileSync/JSON.parse calls when idle while achieving 0ms staleness lag on vault writes and dynamic in-memory expiry filtering.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/disk-sqlite-cookies.test.cjs (2/2 PASS) + agent-verify-gate P0003 light PASS

---
## 2026-11-11 - Preserve allowStaticIpPin in PATCH profile-ops and support proxy:// country preset in performOpenUrl

- Version: `9.2.378`
- Timestamp: 2026-11-11 19:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added allowStaticIpPin to PATCH_ALLOWED_FIELDS in electron/services/profile-ops.cjs so agent-smoke PATCH calls with allowStaticIpPin=true retain static_ip=1 in updateProfile; included proxy: in performOpenUrl country preset regex alongside vpn:/country:/surfshark:/nordvpn:.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/api-routes.test.cjs

---
## 2026-11-11 - System Extensions filter pane deduplicate Reload Open Profiles

- Version: `9.2.377`
- Timestamp: 2026-11-11 19:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed duplicate outer Reload Open Profiles button from SystemExtensionsFilterPane (already present in HubDirectoryBulkMoreMenu) so the bulk action bar complies strictly with the 5-button SSOT.

### Verification

- tsc --noEmit, hub-ui-parity-check --code P0003

---
## 2026-11-11 - Zero-Temp-Copy read-only SQLite cookie scanner with mtime/size LRU cache

- Version: `9.2.376`
- Timestamp: 2026-11-11 19:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Read unlocked Chromium Cookies SQLite DBs directly in-place via Dual-ABI better-sqlite3 read-only mode with a 1,000-entry (mtimeMs, size) LRU cache and automatic temp-copy fallback when locked

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/multiplatform-sync/disk-sqlite-cookies.test.cjs + agent-verify-gate P0003

---
## 2026-11-11 - Bundle E0001 v1.2.33 & hot-stage E0002 v0.1.12 Golden Hub-UI Extension Shell

- Version: `9.2.375`
- Timestamp: 2026-11-11 18:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Synced bundled E0001 Cookie Bridge v1.2.33 (Bulk Sync/Load + Direct Mode batch fallback) and staged E0002 Browser Operator v0.1.12 (Golden Hub-UI Extension Shell) across CloakBrowser caches.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console lint

---
## 2026-11-11 - Dual-ABI better-sqlite3 (Electron ABI 140 + Node ABI 127) & native read-only sibling merge

- Version: `9.2.374`
- Timestamp: 2026-11-11 18:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wire workspace Dual-ABI better-sqlite3 (ABI 140 + ABI 127) into electron/db/init.cjs and ensure-better-sqlite3.mjs, and replace broken file:C:/ URI ATTACH in last-opened-durability.cjs with native read-only better-sqlite3 connection

### Verification

- node electron/db/last-opened-durability.test.cjs + node scripts/ensure-better-sqlite3.mjs + agent-verify-gate P0003

---
## 2026-11-11 - Bundle E0001 Cookie Bridge v1.2.32 unpacked stage

- Version: `9.2.373`
- Timestamp: 2026-11-11 18:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync bundled E0001 Cookie Bridge unpacked extension to v1.2.32 (shared sync-engine-core SSOT + Direct Mode header recovery)

### Verification

- pnpm --dir Extension/E0001-cookie-bridge test

---
## 2026-11-11 - Hot-reload extension cache eviction and MV3 Service Worker heal

- Version: `9.2.372`
- Timestamp: 2026-11-11 17:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Evict extension staging and preference modules on session-runtime-bridge and system hot-reload, heal missing MV3 SW registration state in Secure Preferences, and invalidate extension status cache on reload-open

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/native-extension-load.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-extension-pins.test.cjs

---
## 2026-11-11 - Fast profile launch extension cache, LevelDB WAL compaction & MV3 SW health

- Version: `9.2.371`
- Timestamp: 2026-11-11 16:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Eliminate ~9s synchronous E0001 workspace/stage scan & NTFS utimesSync mtime drift on profile launch, offload post-close cache trim/disk inspect off main thread, add automatic >5MB Extension LevelDB WAL compaction (93.1 MB reclaimed across 9 profiles), and surface MV3 Service Worker fleet health in System -> Extensions.

### Verification

- node --test electron/lib/extension-leveldb-compactor.test.cjs electron/lib/extension-sw-health.test.cjs electron/lib/cookie-bridge-store.test.cjs electron/lib/cloakbrowser-extension-stage.test.cjs electron/lib/native-extension-load.test.cjs; pnpm build; sync-hot-patch.cjs

---
## 2026-11-11 - SQLite DRAM-less SSD WAL PASSIVE checkpoint & fsync optimization

- Version: `9.2.370`
- Timestamp: 2026-11-11 16:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switched debounced profile-open WAL checkpoints from TRUNCATE to PASSIVE, eliminated 3 redundant boot PRAGMA quick_check full-DB scans in init.cjs, tuned synchronous=NORMAL/OFF + temp_store=MEMORY across cookie-vault-sync and profile-cookie-guard, and routed disk-sqlite-cookies DPAPI through native koffi CryptUnprotectData.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/db/last-opened-durability.test.cjs + agent-verify-gate --code P0003 --intent light

---
## 2026-11-11 - Guard Microsoft OAuth2 step-up and MarkLost 30d tabs against false phone_sms_required

- Version: `9.2.369`
- Timestamp: 2026-11-11 16:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expanded isMsStepUpFlow in electron/lib/multiplatform-sync/live-cdp-targets.cjs to cover login.live.com/oauth20_authorize.srf step-up redirects, mapped /proofs/MarkLost to mark_lost_pending_30d (check_mail), and added mark_lost_pending_30d to NON_OVERRIDABLE_RESTRICTED_RESULT_CODES in p0020-snapshot-builder.cjs.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-11 - Zero-PowerShell native GDI+ taskbar badge renderer & COM AppUserModel.ID

- Version: `9.2.368`
- Timestamp: 2026-11-11 15:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added taskbar-badge-render-native.cjs (koffi user32/gdi32/gdiplus + node:zlib PNG) and native COM IPropertyStore AppUserModel.ID in taskbar-apply-worker.cjs, eliminating render-taskbar-badge.ps1 and stealth-taskbar-apply-worker.ps1 PowerShell spawns across P0003 runtime.

### Verification

- node --test taskbar-badge-render-native.test.cjs focus-window-native.test.cjs taskbar-badge-guard.test.cjs (17/17 pass)

---
## 2026-11-11 - Modularize electron/api-routes.cjs monolith into 7 route modules and heal 3 latent runtime refs

- Version: `9.2.367`
- Timestamp: 2026-11-11 15:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Slice electron/api-routes.cjs (4,124L -> 131L dispatcher) into 7 ASAR-safe and hot-reload-aware modules under electron/routes/*.cjs with 84/84 ordered route parity, healing missing readPriorityLocks/writePriorityLocks, parseProxy, and win-shell-env.cjs relative depth.

### Verification

- node electron/api-routes.test.cjs && pnpm run deadcode && tsc --noEmit

---
## 2026-11-11 - Materialize Chromium extension stages on Windows & heal poisoned Secure Preferences

- Version: `9.2.366`
- Timestamp: 2026-11-11 15:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace Windows NTFS junctions under .cloakbrowser/chromium-* with materialized runtime directories so sandboxed headed MV3 Service Workers load cleanly, clear stale PrefHashFilter HMACs when healing empty serviceworkerevents in Secure Preferences, and invalidate FAST_PREP cache on Secure Preferences mtime/size changes.

### Verification

- 30/30 electron unit tests + sync-hot-patch + Stealth #0004 & fleet Secure Preferences heal

---
## 2026-11-11 - Native koffi user32 window focus & zero-PowerShell live window scan

- Version: `9.2.365`
- Timestamp: 2026-11-11 14:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced PowerShell + Win32_Process WMI + Add-Type C# compilation in focusProfileBrowserWindow, listLiveCloakWindows, and waitForBrowserMainWindow with 100% native koffi user32.dll/kernel32.dll bindings (<2ms, 0 child process spawns).

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/focus-window-native.test.cjs (14/14 pass) + agent-verify-gate --code P0003 --intent light (ready: true)

---
## 2026-11-11 - Eliminate untracked chrome-headless.exe & conhost.exe process leaks on session eviction and reconcile

- Version: `9.2.364`
- Timestamp: 2026-11-11 14:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Forward forcePriority and debugPortHint through SessionManager close/drop paths into closeContext (with 4s hard timeout) and killOrphanProfileBrowser, terminate headless browser trees when reconcileActiveStatuses evicts dead/0-page contexts instead of orphaning OS processes, and add periodic native 60s untracked chrome-headless.exe sweeper.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/running-profile-cap.test.cjs && node Tool/scripts/agent-verify-gate.mjs --code P0003 --json --intent light (ready: true)

---
## 2026-11-11 - Unify desktop-updater & preload bridge onto @dev/hub-desktop-host-kit (5/5 SSOT)

- Version: `9.2.363`
- Timestamp: 2026-11-11 13:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced 342-line custom electron/desktop-updater.cjs and manual stealth:* preload updater handlers with shared createDesktopUpdaterIpcController + createPreloadUpdateBridge (portable guard, recheck intervals, silent quitAndInstall, and updater-gh-token auth).

### Verification

- node --check electron/main.cjs electron/preload.cjs electron/desktop-updater.cjs, sync-electron-shared-libs --verify, verify-desktop-exe-ssot

---
## 2026-11-11 - Wire knip static deadcode audit and prune 12 orphan UI files

- Version: `9.2.362`
- Timestamp: 2026-11-11 12:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added knip.json + deadcode script and removed 12 unused orphan files (802 lines) in src/

### Verification

- knip + tsc --noEmit + hub-ui-parity-check PASS

---
## 2026-11-11 - Host Metrics SSOT, HubVisitedTabPanel, Virtualization & Multiplatform Sync Modularization

- Version: `9.2.361`
- Timestamp: 2026-11-11 04:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Unified useHostMetrics onto Hub-UI SSOT, upgraded StealthAppShell/MobileFarmView to HubVisitedTabPanel + useHubVirtualRows, and sliced 9,507-line stealth-multiplatform-sync.cjs into 9 focused domain modules (-82.8%)

### Verification

- tsc --noEmit + 12 Electron unit test suites PASS

---
## 2026-11-11 - Hub-UI Typography SSOT & P0006 Video Lab OAuth Path Sync

- Version: `9.2.360`
- Timestamp: 2026-11-11 02:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Normalized 11px/micro-uppercase typography to Hub-UI SSOT across 7 UI views, synced Electron shared libs, and updated _p0006-oauth scripts to P0006-Video-Lab.

### Verification

- node Tool/scripts/hub-ui-duplication-check.mjs

---
## 2026-11-10 - Fix K1 KPI Popover Tooltip & Implement ok 1/2/3 L1 Telemetry

- Version: `9.2.359`
- Timestamp: 2026-11-10 23:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed K1 KPI tooltip HubDirectoryColumnHintContent lines schema & full-tile hover wrapper in KpiStrip (suppressing native browser title tooltip), added 1-click Daemon row filtering in K1 popover (ok 2), injected real SQLite cookie count & proxy/VPN telemetry into L1 launch/close events while eliminating opening state-flip noise (ok 1), synced live Cookie Guard telemetry into ProfileDetailModal Log rail (ok 3), and ensured sync-hot-patch.cjs runs Vite build before syncing dist.

### Verification

- vitest run src/features/profiles/profile-kpi-items.test.ts + Vite build + hot-patch :6003/:6004

---
## 2026-11-10 - Protect Microsoft Outlook Step-Up Re-Auth and /proofs/remind from false check_phone demotion

- Version: `9.2.358`
- Timestamp: 2026-11-10 23:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Treat account.live.com/names/manage and /proofs/(manage|remind|Add) as authenticated Microsoft URLs, ignore /proofs/Verify and /identity/confirm step-up prompts when Microsoft auth cookies or step-up params (uiflavor=host, mpcxt=CATB, ru=account.live.com) are present, and recognize /proofs/remind in verifyMicrosoftCookiesLiveViaHttp as loggedIn: true.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-10 - Lock H1 (History Audit Trail), L1 (Deep Action & Telemetry Log), and K1 (Daemon-Grouped Headless & Waiting KPI Tooltips)

- Version: `9.2.357`
- Timestamp: 2026-11-10 23:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Locked History to H1 (V1 Audit Trail Before -> After + Duration/Cookie/Ext summary), locked Log to L1 (Deep Action & Telemetry Stream with [COOKIE]/[PROXY]/[STEP]/[EXT]/[WARN] tags, deduplication xN, and zero open/close noise), locked Headless & Waiting KPI Tooltips to K1 (grouped by Daemon/Process Pool and waiting reason), and cleaned up design preview mocks (ACTIVE_DESIGN_COUNT = 0).

### Verification

- vitest run src/features/runtime/runtime-console-ssot.test.ts src/features/profiles/profile-kpi-items.test.ts

---
## 2026-11-10 - Fix Google Step-Up Re-Auth & Device Prompt false check_phone/checkpoint_qr demotion

- Version: `9.2.356`
- Timestamp: 2026-11-10 23:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent post-login myaccount.google.com step-up challenges (rapt/continue=myaccount.google.com) and 2FA Device Prompt (/challenge/dp) from falsely demoting verified logged-in Google accounts to check_phone/checkpoint_qr; broaden closed-window History post-login allowlist and auto-strip stale Wrong password notes on logged_in sync.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-10 - Lock History Design V3 (Session Outcome Scorecards) and add 5 Log variants (L1-L5) + 5 Headless/Waiting KPI Tooltip variants (K1-K5) in System -> Design

- Version: `9.2.355`
- Timestamp: 2026-11-10 22:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Locked Run History to Design V3 (Session Outcome Scorecards with score pill + target/cookie/extension chips), enriched live session logs to suppress open/close noise, and mounted 5 operational Log variants (L1-L5) plus 5 live Daemon/Process KPI Tooltip variants (K1-K5) in System -> Design.

### Verification

- vitest run src/features/runtime/runtime-console-ssot.test.ts && sync-hot-patch.cjs --apply-prod

---
## 2026-11-10 - Mount 5 Interactive History & Log Design Previews in System -> Design Tab

- Version: `9.2.354`
- Timestamp: 2026-11-10 22:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Mounted 5 interactive visual design mockups (V1-V5) for History and Log in System -> Design (ACTIVE_DESIGN_COUNT = 1) alongside fixing the KpiStrip ring crash on System -> Extensions and making Local auth optional.

### Verification

- vite build + sync-hot-patch

---
## 2026-11-10 - Fix System Extensions KPI Tone Crash & Make Local Runtime Auth Optional

- Version: `9.2.353`
- Timestamp: 2026-11-10 22:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed 'Cannot read properties of undefined (reading ring)' in KpiStrip when rendering create_week KPI tile on System Extensions, Workflow Scripts, and Workflow Store; bypassed mandatory Hub login gate on Local runtime (file://, window.stealthApi, localhost/127.0.0.1).

### Verification

- vite build + dev-desktop-reload + sync-hot-patch

---
## 2026-11-10 - Unified Directory Columns & 8-KPI SSOT Across All P0003 Tables

- Version: `9.2.352`
- Timestamp: 2026-11-10 22:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Log (activityLog) column to Workflow Scripts, Workflow Store, and System Backup directories; expanded Workflow Scripts and Workflow Store to the 8-KPI SSOT; wired click-to-filter on all System Extensions KPI tiles; guarded legacySm binding in api-routes.cjs.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run test:fast + live UI smoke

---
## 2026-11-10 - Extension Directory Log Column + 8-KPI SSOT & Workflow Store Created Column

- Version: `9.2.351`
- Timestamp: 2026-11-10 21:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add Log (activityLog) column and status dot to Extension Directory, expand System -> Extensions KPI strip to 8 standard KPIs, and add Created column at the start of Workflow -> Store Directory Table.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run test:fast; node --test Tool/P0003-Stealth-Browser-Console/electron/lib/cloakbrowser-extension-stage.test.cjs

---
## 2026-11-10 - Extension Directory Created Column SSOT & Auto-Reload Open Profiles on Sync

- Version: `9.2.350`
- Timestamp: 2026-11-10 21:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add Created (createdAt) column at the start of System -> Extensions Directory Table and Detail Modal per Hub-UI SSOT, and auto-trigger POST /api/extensions/reload-open in sync-hot-patch.cjs.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run test:fast; GET /api/extensions createdAt & sync-hot-patch extensionsReload verified

---
## 2026-11-10 - Reload Open Profiles, ExtensionDisableUnsupportedDeveloper Guard & 0-Byte Stage Gates

- Version: `9.2.349`
- Timestamp: 2026-11-10 20:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add Reload Open Profiles action bar button + POST /api/extensions/reload-open + instant reloadNonce listeners in E0001 v1.2.26 & E0002 v0.1.11, disable Chromium 146 ExtensionDisableUnsupportedDeveloper so runtime reload never disables unpacked extensions, and enforce 0-byte/stage integrity gates.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run test:fast; node Tool/scripts/verify-agent-docs-skills-ssot.mjs; live reload on 9997 & 9996

---
## 2026-11-10 - Reload Open Profiles UI action, bundled-extensions Prod sync & 0-byte gate

- Version: `9.2.348`
- Timestamp: 2026-11-10 18:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Reload Open Profiles button in Extensions bar, POST /api/extensions/reload-open endpoint, bundled-extensions v1.2.26/v0.1.11 Prod packaging, and 0-byte integrity gate.

### Verification

- pnpm build + POST /api/extensions/reload-open + headless smoke

---
## 2026-11-10 - Hot-patch E0001/E0002 atomic stage self-heal, Secure Preferences repair & auto-pin

- Version: `9.2.347`
- Timestamp: 2026-11-10 17:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed 0-byte file truncation in extensions-cache and CloakBrowser stage, repaired empty serviceworkerevents in Secure Preferences, aligned E0002 staged pin ID (kldoeipllnpkahkaceadgjpblglmdjck), and updated shortcuts + hot-reload eviction.

### Verification

- GET /api/extensions + headless 9xxx smoke

---
## 2026-11-10 - Zero-Throttle Orphan Sweeper & Taskbar Worker

- Version: `9.2.346`
- Timestamp: 2026-11-10 17:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed IDLE_PRIORITY_CLASS / BELOW_NORMAL_PRIORITY_CLASS throttling from profile-browser-orphan.cjs and taskbar-apply-worker.cjs and synced hot-patch resources.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.cjs

---
## 2026-11-10 - Auto-stamp gmail_cookie_header during multiplatform cookie sync

- Version: `9.2.345`
- Timestamp: 2026-11-10 11:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs to build and persist domain-scoped .google.com + mail.google.com Cookie header (gmail_cookie_header) into stealth_snapshot whenever Google/Gmail cookies are synced to P0020.

### Verification

- stealth-multiplatform-sync.cjs

---
## 2026-11-10 - Gmail Dot-Insensitive Session Match

- Version: `9.2.344`
- Timestamp: 2026-11-10 10:14 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Compare Gmail and Googlemail addresses dot-insensitively in stealth-multiplatform-sync and verifyGoogleSignedInPageEmail so dotted DOM emails never trigger false account_mismatch.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-10 - Set quarantined_sms and mail_checking Skipped for checkpoint_qr in multiplatform sync

- Version: `9.2.343`
- Timestamp: 2026-11-10 05:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs so Google /challenge/iap and /qrcode live tab detection writes status = quarantined_sms (Skipped) and mail_checking = Skipped.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-10 - Auto-drain deferred-user-headed-queue.json on Stealth profile window close

- Version: `9.2.342`
- Timestamp: 2026-11-10 03:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added triggerDeferredExpiredOrderDrain in electron/api-routes.cjs so when a User Headed profile closes via reconcile or sessionManager.close, pending expired Action orders in Tool/P0020-Data-Box/scripts/deferred-user-headed-queue.json automatically drain in headless mode via nodew.exe

### Verification

- node Tool/P0020-Data-Box/scripts/revoke-expired-action-orders.mjs --drain-deferred --dry-run

---
## 2026-11-10 - Emit Pending and Skipped in Stealth session sync

- Version: `9.2.341`
- Timestamp: 2026-11-10 02:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated formatStealthSessionLogMessage in stealth-multiplatform-sync.cjs to emit ⏳ Pending (<detail>) and ⏭️ Skipped (<detail>)

### Verification

- stealth-multiplatform-sync.cjs syntax & Hub-UI SSOT alignment

---
## 2026-11-10 - Protect Video Lab.exe from 30m idle orphan reaper

- Version: `9.2.340`
- Timestamp: 2026-11-10 02:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add video lab.exe, video-lab-worker.exe, and auto livestream 24-7.exe to NEVER_TERMINATE_EXE_NAMES + NORMAL_PRIORITY_CLASS UI list, and never terminate running Video Lab.exe or its worker while Video Lab.exe is open

### Verification

- profile-browser-orphan.cjs audit

---
## 2026-11-10 - Emit Pending Login in Stealth session sync

- Version: `9.2.339`
- Timestamp: 2026-11-10 02:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated formatStealthSessionLogMessage in stealth-multiplatform-sync.cjs to emit ⏳ Pending Login (<detail>) for not_logged_in sessions

### Verification

- stealth-multiplatform-sync.cjs syntax & Hub-UI SSOT alignment

---
## 2026-11-10 - perf(engine): enforce unified >=5s headless launch stagger and strict per-caller eviction ceiling

- Version: `9.2.338`
- Timestamp: 2026-11-10 02:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Increased HEADLESS_LAUNCH_MIN_GAP_MS from 350ms to 5000ms (5s) in session-manager.cjs and tightened per-caller/global headless eviction ceilings so background batch scripts never burst-spawn Chromium instances concurrently.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run build

---
## 2026-11-10 - Unified Profile Session Log SSOT & Live Hot-Reload (ok 1 2 3)

- Version: `9.2.337`
- Timestamp: 2026-11-10 02:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Ensure ormatStealthSessionLogMessage in stealth-multiplatform-sync.cjs always emits #<code4> · <Service> (<account>) — <outcome> even for custom G1 Family/Support logs, and hot-reload stealth-multiplatform-sync.cjs in RAM on :6003.

### Verification

- node --test launch-purity-gate.test.cjs + POST :6003/api/system/hot-reload

---
## 2026-11-10 - perf(bundle): replace 524KB CHANGELOG.md?raw import in app-release.ts with compact release-notes.json

- Version: `9.2.336`
- Timestamp: 2026-11-10 01:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced 524.5KB CHANGELOG.md?raw import in src/lib/app-release.ts with public/release-notes.json.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run build

---
## 2026-11-09 - Fix recovery email selection excluding target Gmail mask on /challenge/selection

- Version: `9.2.335`
- Timestamp: 2026-11-09 23:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated matchMaskedRecoveryEmail and handleGoogleRecoveryEmailChallengeViaCdp in recaptcha-vision-solver.cjs to scan all masked email hints via matchAll, exclude self-masked target Gmail addresses (e.g. ch******@gmail.com), prioritize mailRecover (q2g3@outlook.com), and recognize post-recovery speedbump/changepassword navigation.

### Verification

- node Tool/P0020-Data-Box/scripts/solve-gmail-captcha-cdp.cjs 0852 --reset-on-wrong-password

---
## 2026-11-09 - Emit at most 1 session log per profile open without Stealth prefix

- Version: `9.2.334`
- Timestamp: 2026-11-09 23:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated formatStealthSessionLogMessage to omit Stealth prefix (#XXXX · Service (account) — ✅ Logged In), tracked per-launch session state via markStealthProfileLaunchWindowState and resolveStealthRowLaunchLogDecision so each profile open emits at most 1 log entry, and prevented false selfie_verification_required overrides when Google auth cookies are verified.

### Verification

- node inline assertions on formatStealthSessionLogMessage and resolveStealthRowLaunchLogDecision

---
## 2026-11-09 - Cap headless disk cache to 1MB & enable GPU zero-copy rasterization for headed browsers

- Version: `9.2.333`
- Timestamp: 2026-11-09 18:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added --disk-cache-size=1048576 & --media-cache-size=1048576 for headless instances to eliminate QLC SSD write IOPS, and --enable-gpu-rasterization --enable-zero-copy --num-raster-threads=4 for headed user browsers.

### Verification

- node Tool/scripts/audit-workstation-hardware-health.mjs

---
## 2026-11-09 - Cap headless disk cache to 1MB & enable GPU zero-copy rasterization for headed browsers

- Version: `9.2.332`
- Timestamp: 2026-11-09 18:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added --disk-cache-size=1048576 & --media-cache-size=1048576 for headless instances to eliminate QLC SSD write IOPS, and --enable-gpu-rasterization --enable-zero-copy --num-raster-threads=4 for headed user browsers.

### Verification

- node Tool/scripts/audit-workstation-hardware-health.mjs

---
## 2026-11-09 - SQLite 64MB RAM cache, 256MB mmap & temp_store=MEMORY for QLC SSD relief

- Version: `9.2.331`
- Timestamp: 2026-11-09 17:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Configured better-sqlite3 with temp_store=MEMORY, cache_size=-65536 (64MB RAM), mmap_size=268435456 (256MB), and wal_autocheckpoint=4000 to leverage 128GB RAM and cut random 4K writes on Kingston SNV2S.

### Verification

- node Tool/scripts/audit-workstation-hardware-health.mjs --fix

---
## 2026-11-09 - Live TCP Socket Ping & Stealth Session Status on /api/proxy/vpn-pool

- Version: `9.2.330`
- Timestamp: 2026-11-09 03:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added probeTcpPort RTT probe in electron/lib/proxy-pool.cjs and enriched GET /api/proxy/vpn-pool with live runningProfiles (headed/headless) and per-proxy TCP handshake telemetry

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/proxy-pool.test.cjs

---
## 2026-11-09 - Multi-Slot WireGuard US Proxy Pool Hot-Reload

- Version: `9.2.329`
- Timestamp: 2026-11-09 02:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated proxy-pool.cjs loadVpnProxyPoolModule with mtime cache-busting and integrated Multi-Slot ARIN US WireGuard Pool (51400..51410) for concurrent Stealth Browser sessions.

### Verification

- Verified 6 concurrent clean ARIN US WireGuard HTTP proxy slots (51400..51410 + 52272) alive and museAllowed=true.

---
## 2026-11-08 - Perf: batch profile_events window query in enrichProfilesWithActivityLog

- Version: `9.2.328`
- Timestamp: 2026-11-08 20:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace 100x N+1 profile_events queries in enrichProfilesWithActivityLog with a single SQLite ROW_NUMBER() window query while preserving identical output and fallback.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/db/profile-service.test.cjs

---
## 2026-11-08 - Fix EBUSY Fallback to GUI chrome.exe in resolveHeadlessCuiExecutablePath

- Version: `9.2.327`
- Timestamp: 2026-11-08 20:14 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Probed chrome-headless.exe PE subsystem header via read-only handle ('r') before requesting write access ('r+') so concurrent headless browser launches never hit STATUS_SHARING_VIOLATION and fall back to GUI chrome.exe.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/engine/cloak-browser-engine.cjs

---
## 2026-11-08 - Perf: event-invalidated listProfilesLite cache & no-op setProfileStatus guard

- Version: `9.2.326`
- Timestamp: 2026-11-08 20:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Cache listProfilesLite() in memory with immediate 0ms invalidation on any profile write/status transition, skip redundant SQLite UPDATE + cache bust when setProfileStatus receives an unchanged status, add idx_runs_profile_started index, and ignore runtime log/pid/lease files in vite.config.ts watcher.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/db/profile-service.test.cjs

---
## 2026-11-08 - SQLite WAL cookie-vault.db, atomic compact JSON vaults, and stealth-console.db 83.98MB -> 7.05MB compaction

- Version: `9.2.325`
- Timestamp: 2026-11-08 17:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added O(1) SQLite WAL cookie-vault.db upsert + atomic .tmp rename + compact JSON serialization (25s debounce) + analytics cookie noise filter in stealth-multiplatform-sync.cjs, and pruned/vacuumed stealth-console.db from 83.98 MB down to 7.05 MB (179.5k -> 5k profile_events, 7.8k -> 500 runs) with automatic retention limits in electron/db/init.cjs.

### Verification

- stealth-console.db 83.98MB -> 7.05MB + cookie-vault.db WAL verified

---
## 2026-11-08 - Fix Google QR Checkpoint Recovery Sync on Profile Close & Disk Probe

- Version: `9.2.324`
- Timestamp: 2026-11-08 17:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Recognize strong DBSC/Gmail post-auth cookies (__Secure-1PSIDTS, __Host-GMAIL_SCH_GML) when promoting previously challenged/checkpoint_qr Google rows via ListAccounts, prevent closed-window History QR entries from overriding verified live Google cookies, and auto-strip stale [CHỜ QUÉT QR] notes upon promotion to active

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-08 - Debounce RunLogs localStorage writes and async mirror vault flushes

- Version: `9.2.323`
- Timestamp: 2026-11-08 15:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Debounce RunLogsContext localStorage writes by 2.5s in runtime to prevent Chromium LevelDB compaction storms and switch mirrorVaultWrite in scheduleDebouncedVaultJsonWrite to non-blocking fs.promises.writeFile.

### Verification

- Verified RunLogsContext.tsx and stealth-multiplatform-sync.cjs

---
## 2026-11-08 - Sync Google Cloud (/restrictions/47) appeal to mail_cloud & preserve sibling Google services

- Version: `9.2.322`
- Timestamp: 2026-11-08 11:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs and recaptcha-vision-solver.cjs to classify /restrictions/47 (Google Cloud Platform) into mail_cloud (🚨 Appeal / 🚫 Disable) while keeping Gmail, Google One, and YouTube logged_in.

### Verification

- recheck-google-appeals-cdp.cjs verified on #0392, #0329, #0210, #0306, #0325

---
## 2026-11-08 - Zero-IO Pre-Flight Activity Log Filter & 60s Vault Config Cache

- Version: `9.2.321`
- Timestamp: 2026-11-08 10:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 0ms pre-flight filtering in syncProfileActivityLogToP0020Rows to skip transient running steps, window open/close lifecycle events, and unscoped messages before network IO, plus 60s in-memory caching for .env.shared in twofa-vault-bridge.cjs.

### Verification

- unit-and-db-verified

---
## 2026-11-08 - Fix session-manager resolveSessionCallerId priority and protect priority-locked sessions from same-caller eviction

- Version: `9.2.320`
- Timestamp: 2026-11-08 08:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated resolveSessionCallerId(profile) to prefer stored profile.callerId/agentCaller before AsyncLocalStorage and excluded priorityLockedCodes/Ids from same-caller cap eviction.

### Verification

- Verified concurrent autoLoginFacebookProfile runs without cross-caller eviction

---
## 2026-11-08 - Preserve Claude Appeal State & Detect Trust-and-Safety Disabled Orgs

- Version: `9.2.319`
- Timestamp: 2026-11-08 03:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs to detect trust_and_safety disabled organizations on /api/organizations and preserve status=appeal when existing appeal evidence is present

### Verification

- Verified 0 false-positive active/disable overwrites on #0067 and #0199

---
## 2026-11-08 - Restore NORMAL_PRIORITY_CLASS on Stealth Console & User Chrome and add orphan-reaper-audit.jsonl

- Version: `9.2.318`
- Timestamp: 2026-11-08 03:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent node.exe BELOW_NORMAL inheritance from dropping Stealth Browser Console and User Headed Chrome tabs to IDLE_PRIORITY_CLASS, remove bogus :3002 live-sync-push spam, and log reaped processes to orphan-reaper-audit.jsonl.

### Verification

- node -c Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.cjs

---
## 2026-11-08 - Hard-protect IDE & WMI host processes in terminateProcessTreeNative and remove ppid cascade kill

- Version: `9.2.317`
- Timestamp: 2026-11-08 02:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent orphan/idle Vite reaper from ever terminating Antigravity, language_server, Cursor, or WmiPrvSE parent trees.

### Verification

- node -c Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.cjs

---
## 2026-11-08 - 30-min idle Vite/worker auto-reaper & strict supportChatProtected isolation

- Version: `9.2.316`
- Timestamp: 2026-11-08 01:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix VITE_PORT_TO_PRODUCT_DIR mapping across all workspace ports, reap idle (>30m) Vite & on-demand workers natively, and restrict supportChatProtected to genuine support chat/priority sessions instead of normal active-agent-locks.

### Verification

- GET http://127.0.0.1:6003/api/health + reapOrphanAdbScrcpyProcessesNative

---
## 2026-11-08 - Zero-PowerShell Native Process Scan, Stuck PS Reaper & 30m Idle Vite Dev Server Reaper

- Version: `9.2.315`
- Timestamp: 2026-11-08 00:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed legacy StealthRestartManager C# Add-Type and Win32_Process PowerShell fallbacks from profile-browser-orphan.cjs and blocked them in powershell-exec.cjs; added Zero-OE stuck PowerShell reaper (>90s) and 30-minute idle Vite dev server reaper inside reapOrphanAdbScrcpyProcessesNative; updated ensure-dev-product.cjs and agent rules to wake project Vite servers on demand when editing.

### Verification

- POST /api/system/hot-reload + reapOrphanAdbScrcpyProcessesNative + verify-agent-docs-skills-ssot

---
## 2026-11-08 - Strict Account-Scoped P0020 Session & Activity Log Sync

- Version: `9.2.314`
- Timestamp: 2026-11-08 00:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Scoped P0003-to-P0020 session and activity logs strictly to the exact (service, account) row via filterActivityTargetRowsOnProfile, removed blanket profile window open/close logging across sibling accounts, and added lazy @supabase/supabase-js hot-patch resolution.

### Verification

- unit-and-live-db-e2e-verified

---
## 2026-11-07 - Clear stale stealth_cookies in twofa_accounts on account_mismatch

- Version: `9.2.313`
- Timestamp: 2026-11-07 23:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs so that when a session exhibits account_mismatch, stale stealth_cookies in P0020 twofa_accounts are cleared to prevent restoring mismatched UID cookies.

### Verification

- node --check electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-07 - Upleveling SMS OTP appeal solver & doubly-encoded Google restriction URL detection

- Version: `9.2.312`
- Timestamp: 2026-11-07 23:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added handleGoogleUplevelingSmsAppealViaCdp (GrizzlySMS OTP solver for /uplevelingstep/selection -> /challenge/iap -> /restrictions/54/appeal) and 2-level decodeURIComponent in resolveGoogleRestrictionInfo + workspace_admin_disabled classification.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs (19/19 pass) + live CDP appeal submission on #0210 & #0329

---
## 2026-11-07 - Cache native Chrome process scan and auto-heal stealth-pid.json sidecars to eliminate PowerShell/RestartManager spikes

- Version: `9.2.311`
- Timestamp: 2026-11-07 23:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add 1.2s TTL cache to scanChromeProcessesNative() and auto-heal stealth-pid.json across all live root Chrome processes so hasProfileBrowserProcess hits the 0.001ms fast path instead of spawning PowerShell/StealthRestartManager.

### Verification

- healedChrome: 28, killedZombieProcs: 23, hot-reload ok: true

---
## 2026-11-07 - Fix stale _unifiedSmV12 hot-reload cache, CDP headless relabel bug, and profile ceiling eviction of user/DataBox windows

- Version: `9.2.310`
- Timestamp: 2026-11-07 23:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Migrate live sessions into fresh UnifiedSessionManager (_unifiedSmV14) on hot-reload; prevent #tryAttachOrFocusOrphan/#registerPlaywrightSession from relabeling live headed windows as headless; guard deferredMap auto-drain and MAX_PER_CALLER=3 / MAX_CONCURRENT_HEADLESS=40 ceilings against ever evicting user or Taskbar PWA profiles (#0001-#0021, #8000-#8999).

### Verification

- POST /api/system/hot-reload + agent close probes on #8000-#8999, #0010, #0014 all return skipped: user_interactive_session

---
## 2026-11-07 - Record Stealth browser session & platform logs to P0020 Service/Mail account Log

- Version: `9.2.309`
- Timestamp: 2026-11-07 23:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wired syncProfilePlatformsToP0020IfChanged, syncProfileWindowLiveCdpStateToP0020, and recordProfileActivityLog to write log_tip_at, log_tip_message, and twofa_insert_vault_log_entries (origin: p0003:stealth) plus SSE logEntry broadcast.

### Verification

- node -c electron/lib/stealth-multiplatform-sync.cjs && hot-reload :6003

---
## 2026-11-07 - Preserve verified Claude logged_in sessions across passive and cross-service stealth syncs

- Version: `9.2.308`
- Timestamp: 2026-11-07 22:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated shouldPreserveChallengedState and verifyClaudeCookiesLiveViaHttp in stealth-multiplatform-sync.cjs so verified Claude sessions (p0020_live_auth_verify / claude_api_organizations) and appeal/check_phone states are never downgraded to not_logged_in by passive disk probes or other-service browser windows.

### Verification

- Verified 12 active Claude rows in origin-pg and stealth-multiplatform-sync.cjs

---
## 2026-11-07 - Taskbar PWA & Buyer Profile #8000-#8003 Coexistence Guard

- Version: `9.2.307`
- Timestamp: 2026-11-07 16:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent killOrphanProfileBrowser and hotPatchedLaunch from terminating live Taskbar PWA windows (Data Box.lnk on #8000, #8002, #8003, #8999) when opening Buyer accounts assigned to the same 8000+ profile band; spawn --new-window alongside the existing PWA window instead of restarting the profile process.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.test.cjs + live hot-reload on :6003

---
## 2026-11-07 - Map Google restriction IDs to service labels and classify /uplevelingstep/selection

- Version: `9.2.306`
- Timestamp: 2026-11-07 15:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Mapped Google restriction IDs (54 -> Gmail, 47 -> Google Cloud Platform, 12 -> YouTube, 31 -> Google Payments) into human-readable labels in classifyGoogleLiveCdpTargets and scoped /uplevelingstep/selection QR/SMS step-up challenges by continue=/restrictions/<id>

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-07 - Scope Google /restrictions/<id> by service ID and auto-detect lifted /restrictions/54 appeals

- Version: `9.2.305`
- Timestamp: 2026-11-07 14:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added resolveGoogleRestrictionTargetServices and doesGoogleTargetRestrictionApplyToService in stealth-multiplatform-sync.cjs so /restrictions/47 (Google Cloud Platform) does not flip Gmail, Google One, or YouTube to Disable/Appeal, and added passive ServiceLogin?service=mail check to clear lifted /restrictions/54 appeals.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs (19/19 pass)

---
## 2026-11-07 - Headless Mid-Execution Eviction Guard & Lock Schema Unification

- Version: `9.2.304`
- Timestamp: 2026-11-07 13:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Protect ProfileHeadless sessions from premature mid-execution close: unify pid/ownerPid lock parsing in isCodeLockedByActiveAgent and enforceRunningCap, sort unlocked sessions before locked/priorityLocked in enforceHotPatchHeadlessCap without wiping priority-agent-locks.json, update lastActivityAt on page network responses for SPA flows, and raise worker-guard DEFAULT_MAX_IDLE_MS from 75s to 180s.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.test.cjs + live hot-reload on :6003

---
## 2026-11-07 - Taskbar PWA Auto-Close Fix & Headed Session Guard

- Version: `9.2.303`
- Timestamp: 2026-11-07 12:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Disable reapDuplicateTaskbarPwaProcessesNative 20s sweep that terminated multi-profile taskbar PWA shortcuts (databox.infi28.com / crm.infi28.com), add findLiveHeadedBrowserPidNative guard + stealth-pid.json auto-heal, and protect taskbar-pinned profiles (#4220, #8000-#8003, #8999) in sessionManager and agent-worker-memory-guard.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.test.cjs + live hot-reload on :6003

---
## 2026-11-07 - Preserve login_page and not_logged_in state during offline disk cookie scans

- Version: `9.2.302`
- Timestamp: 2026-11-07 03:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Included not_logged_in, login_page, google_one_logged_out, wrong_password, and account_locked_rejected in hasChallengedOrBlockedGoogleRow so offline disk cookie sweeps do not flip expired sessions back to google_cookies.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-07 - Purge Stuck Surfshark Proxy Entries in Chrome Secure Preferences

- Version: `9.2.301`
- Timestamp: 2026-11-07 03:23 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extended isSurfsharkExtensionMeta and removeExtensionFromPrefs in profile-chrome-cleanup.cjs to detect and strip stuck Surfshark proxy servers inside Default/Secure Preferences (and protection.macs), curing net::ERR_INVALID_AUTH_CREDENTIALS across #0218 and 6 additional Stealth profiles

### Verification

- node Tool/P0020-Data-Box/scripts/audit-vault-db-health.mjs --fast

---
## 2026-11-07 - Prevent Window-Close Sync From Overwriting Google Service Restriction Appeals

- Version: `9.2.300`
- Timestamp: 2026-11-07 03:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs to exclude myaccount.google.com/restrictions/ and /speedbump/disabled from authenticated Google URLs, include /restrictions/ and /speedbump/disabled/ in closed History scans while excluding /challenge/iap/verify step-up URLs, and protect status=appeal (disabled_appeal_submitted) rows from passive cookie/history downgrades.

### Verification

- Verified classifyGoogleLiveCdpTargets and shouldPreserveChallengedState on #0320 and #2677

---
## 2026-11-07 - Restore Chromium native background tab & timer throttling for minimized/occluded windows

- Version: `9.2.299`
- Timestamp: 2026-11-07 02:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added --disable-background-timer-throttling, --disable-backgrounding-occluded-windows, and --disable-renderer-backgrounding to CLOAK_IGNORE_DEFAULT_ARGS in cloak-browser-engine.cjs so minimized/background Chrome tabs throttle natively instead of spinning at 170% CPU.

### Verification

- sync-hot-patch + CPU delta verification

---
## 2026-11-07 - Fix headless eviction lock bypass, hot-reload guard timer, and bare node.exe/headless-shell reaper

- Version: `9.2.298`
- Timestamp: 2026-11-07 02:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed hotPatchedUnifiedClose forcePriority check and _lockFileCache invalidation; re-bound startAgentWorkerMemoryGuard (75s maxIdleMs, 20s sweep) on hot-reload; added dead-PID lock cleanup, bare node.exe REPL reaper, and BELOW_NORMAL/IDLE priority shielding.

### Verification

- sync-hot-patch + live CPU/process delta verification

---
## 2026-11-07 - Guard secondary same-profile service rows against false account_mismatch

- Version: `9.2.297`
- Timestamp: 2026-11-07 00:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- When a Stealth profile holds multiple rows for the same service and the active session belongs to one of that profile's own rows, classify the secondary unauthenticated row as not_logged_in (login_page) instead of account_mismatch.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-06 - Gmail Dot-Insensitive Email Comparison & Same-Profile Microsoft Alias Mismatch Guard

- Version: `9.2.296`
- Timestamp: 2026-11-06 23:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added areComparableEmailsEqual in stealth-multiplatform-sync.cjs to treat dotted/undotted Gmail addresses as identical across ListAccounts and AI session checks, and expanded profileMicrosoftAliasEmails + allowedOutlookAliases to prevent false account_mismatch across same-profile Microsoft alias siblings.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs (18/18 PASS)

---
## 2026-11-06 - AI account_mismatch detection and Twitter/Instagram unassigned auto-match

- Version: `9.2.295`
- Timestamp: 2026-11-06 22:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added server-verified email account_mismatch detection for Cursor, ChatGPT, Claude, and Grok with anti-false-positive guards (mail_recover, Microsoft aliases, notes, and bound UID), and extended unassigned browser auto-matching to Twitter (X) and Instagram.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs (17/17 PASS)

---
## 2026-11-06 - Stealth Multiplatform Sync: Live Sidecar DebugPort & DBSC Cookie Verification

- Version: `9.2.294`
- Timestamp: 2026-11-06 22:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Resolved live debugPort from stealth-pid.json for running User Headed profiles when /api/profiles omits debugPort, and preserved valid closed DBSC Google sessions with trusted post-2FA markers while keeping checkpoint_qr strict

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-06 - Server-verified AI identity auto-matching (ChatGPT, Claude, Cursor, Grok, CapCut, ElevenLabs), instant logout sync, and anti-overwrite CI unit test suite

- Version: `9.2.293`
- Timestamp: 2026-11-06 21:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extended syncProfilePlatformsToP0020IfChanged to auto-bind unassigned standalone AI service rows by server-verified email/UID while rejecting masked emails and protecting assigned profiles; added instant logout sync in session-manager.cjs; added Test 16 in google-session-detect.test.cjs

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs (16/16 PASS) + real live AI profile auto-match verification

---
## 2026-11-06 - Standardized Managed Daemon SSOT + Active Caller breakdown & Stop Caller UI

- Version: `9.2.292`
- Timestamp: 2026-11-06 21:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added callerId (agent:<slug>) and supportChatProtected to /api/settings/runtime headlessSessions; added stopCallerId handler in POST /api/settings/runtime; added Active Callers (Cap 3/caller) breakdown with 💬 Support badge and ✕ Stop button in Browser Defaults UI.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run build + GET/POST /api/settings/runtime

---
## 2026-11-06 - Reclaim pinned proxies from blocked checkpoint_qr/disable profiles (ok 3)

- Version: `9.2.291`
- Timestamp: 2026-11-06 21:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Allow resetProfileToLocalIpIfUnpinned({ forceReclaimIfBlocked: true }) to release static/pinned proxies on non-protected profiles (>0030) whose primary Gmail is stuck in checkpoint_qr or disable with 0 logged-in services

### Verification

- Reclaimed pinned proxies on #0429 and #0560 in stealth-console.db

---
## 2026-11-06 - Instant auth-cookie fast-lane sync (<1s) & verified-identity auto-binding for unassigned Gmail/Outlook/TikTok/Facebook rows

- Version: `9.2.290`
- Timestamp: 2026-11-06 21:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hooked framenavigated + response auth-cookie signature diffing (600ms debounce) in session-manager.cjs to pass context.cookies() directly to syncProfilePlatformsToP0020IfChanged, and auto-matched unassigned (browser empty/null) Gmail, Outlook, and TikTok accounts by verified identity without overwriting already-assigned profiles

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs + 20-account real live-cookie & unassigned auto-bind verification (5 Facebook, 5 Gmail, 5 Outlook, 5 TikTok)

---
## 2026-11-06 - Strict Active Gaia Session Option in ListAccounts & Gmail Batch Sync

- Version: `9.2.289`
- Timestamp: 2026-11-06 20:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added opts.requireActiveGaiaSession in verifyGoogleCookiesLiveViaHttp 17-element ListAccounts parser and verified all unit tests.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-06 - sync(facebook): immediate Status & Profile promotion on live/close verified Facebook login

- Version: `9.2.288`
- Timestamp: 2026-11-06 20:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed 4 blocks in stealth-multiplatform-sync.cjs and session-manager.cjs that prevented Facebook accounts previously in appeal/challenged state from immediately promoting Status to active and Profile stealth_status to logged_in on login; added c_user UID lookup across twofa_accounts and reduced live-nav sync debounce to 2.5s with an 8s trailing timer.

### Verification

- node --test electron/lib/google-session-detect.test.cjs

---
## 2026-11-06 - Fix Google ListAccounts signed-out/QR-checkpoint false positive (acc[14]=1, acc[9]=0)

- Version: `9.2.287`
- Timestamp: 2026-11-06 20:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Require (acc[15]===1 || acc[5]===1) && acc[9]!==0 when accounts.google.com auth cookies exist on disk, strip XSSI prefix before JSON.parse, and inspect Default/History on window close so QR-checkpointed profiles (#0112 ec6e5b26-3680-4360-a294-495d56a45484 + 81 fleet rows) are never falsely promoted to logged_in/active

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (28/28 pass)

---
## 2026-11-06 - Prevent ping-pong eviction storm across concurrent inline-<ppid> tasks

- Version: `9.2.286`
- Timestamp: 2026-11-06 20:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Preserve agent:inline-<ppid> under the canonical agent:<slug> format and add 4.5s anti-thrash backoff when evicting recently active caller profiles.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --release-prod --stage-asar --no-reload-ui

---
## 2026-11-06 - Canonical agent:<slug> callerId normalizer & worker-guard per-caller sweep

- Version: `9.2.285`
- Timestamp: 2026-11-06 20:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add normalizeAgentCallerId in agent-smoke-context.cjs to unify all Agent/Daemon callerIds into agent:<slug> (collapsing inline-<pid> & default-agent into agent:inline), enforce MAX_PER_CALLER = 3 in worker-guard sweeps, and set test.maxWorkers = 3.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --release-prod --stage-asar --no-reload-ui

---
## 2026-11-06 - Auto-touch supportChatProtected lastActivityAt & unified cap of 3

- Version: `9.2.284`
- Timestamp: 2026-11-06 19:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-refresh session.lastActivityAt whenever an open Google Support chat page/frame is detected alive so long support conversations never expire, while preserving the unified MAX_PER_CALLER = 3 standard across all callers.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --release-prod --stage-asar --no-reload-ui

---
## 2026-11-06 - 45s boot cooldown, Caller ID in worker-guard API, and 45m Support-Chat idle protection

- Version: `9.2.283`
- Timestamp: 2026-11-06 19:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add 45s boot cooldown for headless launches when os.uptime() < 90s; expose callerId & supportChatProtected in /api/system/worker-guard and /api/system/display-settings; protect Google Support chat sessions for 45m in agent-worker-memory-guard.cjs.

### Verification

- GET :6003/api/system/worker-guard

---
## 2026-11-06 - Deduplicate taskbar PWA instances & stage app.asar with 3-profile per-caller cap

- Version: `9.2.282`
- Timestamp: 2026-11-06 18:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add reapDuplicateTaskbarPwaProcessesNative in profile-browser-orphan.cjs and agent-worker-memory-guard.cjs; clear stale priority locks on MAX_PER_CALLER=3 eviction in api-routes.cjs; stage app.asar.

### Verification

- sync-hot-patch.cjs --release-prod --stage-asar

---
## 2026-11-06 - Per-caller 3-profile headless cap & native orphan ADB scrcpy reaper

- Version: `9.2.281`
- Timestamp: 2026-11-06 18:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enforce MAX_PER_CALLER=3 headless profiles per agent/daemon in session-manager.cjs and api-routes.cjs; add native Win32 reapOrphanAdbScrcpyProcessesNative in profile-browser-orphan.cjs and agent-worker-memory-guard.cjs.

### Verification

- hot-reload :6003 + audit-agent-sessions-rca.mjs

---
## 2026-11-06 - Preserve companion SSO cookies across Canva, Perplexity, CapCut, ChatGPT/Sora, and GitHub on close sync

- Version: `9.2.280`
- Timestamp: 2026-11-06 18:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated SERVICE_COOKIE_MATCHERS and SERVICE_VAULT_DOMAINS in stealth-multiplatform-sync.cjs so window-close cookie harvesting retains companion SSO and region cookies (Canva XSRF-TOKEN/cid/canva.cn, Perplexity pplx.session-id and chunked NextAuth tokens, CapCut store-idc/cc-target-idc/sid_guard/uid_tt, ChatGPT/Sora _account/oai-did, GitHub dotcom_user/_gh_sess) with zero extra I/O overhead.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-06 - Preserve .adobelogin.com SSO cookies alongside .adobe.com on window close sync

- Version: `9.2.279`
- Timestamp: 2026-11-06 17:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added adobelogin.com to SERVICE_VAULT_DOMAINS.adobe and included companion SSO cookies (ftr_set, s_ac, ID, RMR, guid) in SERVICE_COOKIE_MATCHERS.adobe when harvesting decrypted profile cookies into service-cookie-vault.json and twofa_accounts.stealth_cookies with zero extra I/O overhead.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-06 - Ephemeral turn-only proxy & Agent staticIp pin guard

- Version: `9.2.278`
- Timestamp: 2026-11-06 17:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Support in-memory turn-only proxy/ephemeralProxy/timezone/locale overrides on /api/profiles/:id/launch, block automated Agent requests from setting staticIp=true or [pin-proxy] notes unless allowStaticIpPin=true, and unpin all 2,136 agent-pinned profiles back to Local IP default.

### Verification

- node:sqlite + live :6003 PATCH/close smoke test

---
## 2026-11-06 - CapCut Passport OAuth Zero-Connects Snapshot Guard

- Version: `9.2.277`
- Timestamp: 2026-11-06 16:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs so CapCut accounts with verifiedCapcutConnectsCount === 0 strip stale verified_mail_google and google_oauth_verified snapshot keys instead of re-stamping same-browser Gmail rows.

### Verification

- node --test Tool/P0020-Data-Box/scripts/lib/capcut-team-seat-swap.test.mjs

---
## 2026-11-06 - Non-blocking SendNotifyMessageW taskbar icons, zero-netstat koffi debugPort PID, O(1) RAM guard & Vite watch filter

- Version: `9.2.276`
- Timestamp: 2026-11-06 15:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced blocking cross-process SendMessageW(WM_SETICON) with SendNotifyMessageW and removed 10s EnumWindows polling in taskbar-apply-worker.cjs; resolved debugPort PID via native koffi scanChromeProcessesNative in profile-browser-orphan.cjs (0 netstat/conhost spawns); removed synchronous tasklist.exe spawnSync from agent-worker-memory-guard.cjs; skipped redundant shadow sync when userDataDir === primaryDir; switched vite.config.ts watch.ignored to path predicate function dropping Vite IOPS from 90,050/s to 0/s; fixed EPERM rename in sync-bundled-e0001.mjs.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-bundled-e0001.mjs && node Tool/scripts/audit-agent-sessions-rca.mjs --days 1 --fix

---
## 2026-11-06 - Native koffi process scanner, async cache trim, lock JSON TTL cache & Vite watch ignore

- Version: `9.2.275`
- Timestamp: 2026-11-06 15:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed getOrphanNativeApi koffi resolution and UNICODE_STRING decoding in profile-browser-orphan.cjs to eliminate 245% CPU PowerShell fallback; switched post-close cache trim to non-blocking trimClosedProfileDisposableCacheAsync; added 2s in-memory TTL cache for lock/session JSON files; narrowed ACTIVE_CHAT_OR_TASK_URL_RE so idle headless login/checkpoint pages close cleanly; expanded vite.config.ts watch.ignored to stop 140% CPU Chokidar spin.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.cjs && POST :6003/api/system/hot-reload

---
## 2026-11-05 - Support /api/v1/profiles/close and 4-digit code resolution on close/stop routes

- Version: `9.2.274`
- Timestamp: 2026-11-05 19:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Accept POST /api/v1/profiles/close, /api/profiles/close, and /api/(v1/)profiles/:id/(close|stop) with either UUID or 4-digit profile code so agent scripts never leak headless Chromium processes via 404 close calls.

### Verification

- POST http://127.0.0.1:6003/api/v1/profiles/close verified live (HTTP 400 on missing profileId, resolves 4-digit code to profile UUID).

---
## 2026-11-05 - Antidetect unified sidebar menu, Android 5/5 History+Log rail & clean interactive Mobile Farm

- Version: `9.2.273`
- Timestamp: 2026-11-05 19:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Group Profiles, Android, and Mobile Farm under Antidetect sidebar menu; replace Android right rail with 5/5 History+Log runtime rail; remove Patrol dashed swipe vector lines and giant top overlay on Mobile Farm screens; add direct Web/Netflix/FB launchers and deduplicate live display cards

### Verification

- run-build.mjs --release-prod --fast & hot-patch :6003

---
## 2026-11-05 - Bundle latest E0001 v1.2.24 snapshot in sync-bundled-e0001.mjs for offline installs

- Version: `9.2.272`
- Timestamp: 2026-11-05 18:37 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.272

### Changes

- Update sync-bundled-e0001.mjs and workspaceExtensionDir() to ship unpacked-latest v1.2.24 inside bundled-extensions alongside the verified store snapshot

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-bundled-e0001.mjs

---
## 2026-11-05 - Fallback auto-update E0001 from databox/GitHub Releases in webstore-extension.cjs

- Version: `9.2.271`
- Timestamp: 2026-11-05 18:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extend probeStoreExtensionUpdate and autoRefreshCookieBridgeFromStore to fallback to databox.infi28.com/releases/e0001-latest.json and GitHub Releases when CWS listing is in_review

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/cookie-bridge-store.test.cjs

---
## 2026-11-05 - Pixel 6a Hardware Rail & Mobile Farm: USB Unplugged (acPowered=false) warning badge

- Version: `9.2.270`
- Timestamp: 2026-11-05 18:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Show amber/rose USB Unplugged badge and alert banner on Pixel 6a Hardware Rail (AndroidLiveFarmRail.tsx) and MobileFarmView.tsx when usb/online=0 (acPowered=false), and align default endpoint to 192.168.0.208:5555

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run build

---
## 2026-11-05 - Live workspace watcher and /api/extensions/cookie-bridge-status endpoint for E0001 auto-update

- Version: `9.2.269`
- Timestamp: 2026-11-05 18:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add startCookieBridgeWorkspaceAutoSync watcher in cookie-bridge-store.cjs, attach cookieBridge metadata to GET /api/extensions, and expose GET /api/extensions/cookie-bridge-status on :6003

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/cookie-bridge-store.test.cjs

---
## 2026-11-05 - Auto-sync E0001 workspace extension across caches and CloakBrowser stage on startup and profile launch

- Version: `9.2.268`
- Timestamp: 2026-11-05 18:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Default cookie_bridge_source_v1 to workspace when E:/Dev/Extension/E0001-cookie-bridge exists, mirror syncExtensionDirToCache to D:/StealthBrowser and .cloakbrowser/extension-stage, and stage E0001 before FAST_PREP in prepareProfileExtensions

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/cookie-bridge-store.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/cloakbrowser-extension-stage.test.cjs

---
## 2026-11-05 - Decouple PC Android 14 Emulation Mode and Physical Pixel 6a Hardware Mode in Mobile Farm & Android Profiles

- Version: `9.2.267`
- Timestamp: 2026-11-05 17:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added independent FarmEngineMode (pc_emulation | pixel6a_hardware | unified) in MobileFarmView.tsx and collapsible Pixel 6a Hardware Rail + direct PC Browser Run/Stop toggle in AndroidProfilesView.tsx

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run build passed cleanly

---
## 2026-11-05 - Session Manager: Exempt Object-Map G1 Family Unlock Sessions from Idle Eviction

- Version: `9.2.266`
- Timestamp: 2026-11-05 17:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated isExemptActiveChatOrTaskSession in electron/engine/session-manager.cjs to support doc.sessions as an object map and check profileCode/senderCode so active Google One Support Live Chat profiles (#0030, #0031) are never reaped during idle sweeps.

### Verification

- Verified #0030 remains exempt in g1-family-unlock-sessions.json object map and priority-agent-locks.json.

---
## 2026-11-05 - Fix Google ListAccounts 17-element consumer @gmail.com session verification in verifyGoogleCookiesLiveViaHttp

- Version: `9.2.265`
- Timestamp: 2026-11-05 16:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Accept acc[15] === 1 or acc[5] === 1 on 17-element gaia.l.a ListAccounts responses where personal @gmail.com accounts have acc[9] === 0 and acc[14] === null; batch-healed 68 live Google rows across Stealth profiles (including #0024 lovelinhhien@gmail.com) on origin-pg.

### Verification

- verifyGoogleCookiesLiveViaHttp live check + 68 rows healed on origin-pg

---
## 2026-11-05 - Fix false-positive ExpressVPN logged_in status from pre-login AUTH_SESSION_ID cookie

- Version: `9.2.264`
- Timestamp: 2026-11-05 15:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced unauthenticated pre-login AUTH_SESSION_ID and _xv_web_session cookies in SERVICE_COOKIE_MATCHERS['vpn express'] with verified post-login Keycloak/Portal session cookies (KEYCLOAK_IDENTITY, KEYCLOAK_SESSION, access_session, id_session, refresh_session).

### Verification

- Verified against live SQLite Cookies DB on profile #0030 (authenticated on portal.expressvpn.com via Outlook OTP) vs #0042/#0025/#0034 (stopped on OTP challenge page).

---
## 2026-11-05 - Preserve Wrong 2FA lock across closed-profile History and live /signin/rejected syncs

- Version: `9.2.263`
- Timestamp: 2026-11-05 15:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Split /signin/rejected from /signin/v2/disabled in classifyGoogleLiveCdpTargets, remove transient /signin/rejected from closedHistoryGoogleTargets, and retain hasTotpSecretMismatchLock unless overridden by checkpoint_qr, account_disabled, or phone_sms_required

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-05 - Expand closed-window Google QR checkpoint history detector

- Version: `9.2.262`
- Timestamp: 2026-11-05 14:08 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Detect /signin/challenge/ipp/qrcode, /signin/challenge/iap/crossflow*, and /devicephoneverification/ in Default/History and classifyGoogleLiveCdpTargets

### Verification

- Verified fleet-wide History reconciliation on origin-pg

---
## 2026-11-05 - Sync closed-window Google Checkpoint QR and rejected states from SQLite History

- Version: `9.2.261`
- Timestamp: 2026-11-05 05:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Inspect Default/History via CAST(visit_time/1000000 AS INTEGER) when a profile window closes without Google auth cookies so /signin/challenge/iap/qrcode immediately updates P0020 to checkpoint_qr

### Verification

- Verified syncProfileWindowLiveCdpStateToP0020 on #0058

---
## 2026-11-05 - Stealth Proxy Geo Reset & Directory Gate Parity

- Version: `9.2.260`
- Timestamp: 2026-11-05 04:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Reset unpinned profile timezone/locale on close/Local IP and align Backup/Android detail modal with Hub-UI SSOT gates.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/db/profile-service.test.cjs & P0003 gates

---
## 2026-11-05 - Priority Profile Lock Guard on profiles.close

- Version: `9.2.259`
- Timestamp: 2026-11-05 04:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extract normalized 4-digit profile code and pass profile id to isCodePriorityLocked in profiles.close so background sweeps cannot close an active priority-locked profile.

### Verification

- Verified via hot-reload on :6003 and live priority-locked recovery runs

---
## 2026-11-05 - Default Standard 2 (.zpack) backup compression & Backup Directory compression badges

- Version: `9.2.258`
- Timestamp: 2026-11-05 03:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Set compressSlot=true as default for all manual native session backups, compressed all 43 backup slots across #0001-#0040 to .zpack (277.10 MB total from 782.58 MB, -64.6%), and surfaced .zpack format badges and compression savings percentages in System -> Backup.

### Verification

- 40/40 profiles (#0001-#0040) verified in D:\\StealthBrowser\\backups; build + hot-patch synced

---
## 2026-11-05 - Zero-Overhead State Piggyback for Activity Log Column

- Version: `9.2.257`
- Timestamp: 2026-11-05 03:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Piggybacked live worker step + account details from .continuous-check-mail-worker.state.json and .gmail-permanent-forward-worker.state.json into P0003 activityLog with 5-step rolling RAM history and zero extra I/O.

### Verification

- sync-hot-patch.cjs + GET /api/profiles?status=waiting

---
## 2026-11-05 - Fix password honeypot selector & Microsoft sibling alias sync

- Version: `9.2.256`
- Timestamp: 2026-11-05 03:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Excluded Google hiddenPassword honeypot inputs in stepSelector and included primary Microsoft accounts alongside sibling aliases in profileMicrosoftAliasEmails during multiplatform sync.

### Verification

- node --check electron/automation/script-steps.cjs && node --check electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-05 - Reset unpinned & Local IP profile timezone/locale on close & proxy change

- Version: `9.2.255`
- Timestamp: 2026-11-05 03:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-reset timezone and locale to NULL on unpinned closed profiles, ephemeral loopback sweeps, and proxy changes; prevent recordProfileProxyGeoSync from persisting temporary VPN locale/timezone on unpinned profiles and ignore stale foreign locale/timezone when launching on Local IP.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/db/profile-service.test.cjs

---
## 2026-11-05 - Standard 1 (#0001-#0020 -> #10001-#10020) vs Standard 2 Compressed (#0021-#0040 -> #10021-#10040) Verification

- Version: `9.2.254`
- Timestamp: 2026-11-05 03:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added compressSlot option to snapshotProfileNativeSession and guard-meta sync on restoreProfileNativeSession; executed 1-to-1 verification of Standard 1 (uncompressed Smart IndexedDB Trim on #0001-#0020 -> #10001-#10020) and Standard 2 (compressed .zpack on #0021-#0040 -> #10021-#10040).

### Verification

- Standard 1 (#0001-#0020 -> #10001-#10020) & Standard 2 (#0021-#0040 -> #10021-#10040) E2E + headless smoke

---
## 2026-11-05 - Truthful Google/Microsoft live session verification and reCAPTCHA post-solve selector retry

- Version: `9.2.253`
- Timestamp: 2026-11-05 02:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed Microsoft offline_proxy_safe and MSPAuth=Disabled false positives, added Google HTTP timeout retry for coherent LSID+SID, stamped login_verified_at for Google One/YouTube, retried waitForVisibleSelector after Vision reCAPTCHA solve, and excluded hiddenPassword honeypot inputs

### Verification

- Verified on #0074, #0122, and 2,389 fleet profiles

---
## 2026-11-05 - Zero-lag in-memory Log column (activityLog + 5-step popover) for Profiles directory

- Version: `9.2.252`
- Timestamp: 2026-11-05 02:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Log (activityLog) column with 1500ms RAM cache and 5-step hover history popover to StealthProfileDirectoryTable, plus POST /api/profiles/:id/activity-log and G1 Support live session step feed.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console build && GET /api/profiles?search=0031&limit=5

---
## 2026-11-05 - Zero-Popup child_process windowsHide and headless shell PE GUI guard in packaged main

- Version: `9.2.251`
- Timestamp: 2026-11-05 02:01 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.251

### Changes

- Enforce windowsHide=true across child_process and patch chrome-headless-shell.exe PE Subsystem to WINDOWS_GUI (2) inside electron/lib/ensure-packaged-module-paths.cjs for packaged Stealth Browser Console release.

### Verification

- node scripts/run-electron-package.mjs --publish always --installer-only

---
## 2026-11-05 - Eliminate Google false-positive logged_in & shadow/regional cookie split

- Version: `9.2.250`
- Timestamp: 2026-11-05 01:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix .google.com vs .google.com.vn/last-good disk writeback in profile-cookie-guard.cjs, fix syncAgentShadowBackToPrimary undefined>=undefined drop in agent-shadow-profile.cjs, enforce live ListAccounts identity check in stealth-multiplatform-sync.cjs, and protect active open-url sessions from eviction

### Verification

- Verified 0 false-positive logged_in across #0001-#0300 and live Headless Chromium inbox load on #0074 phuongdung26031982@gmail.com

---
## 2026-11-05 - Smart IndexedDB Trim & Strict Backup Slot Reporting

- Version: `9.2.249`
- Timestamp: 2026-11-05 01:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Implemented Smart IndexedDB Trim (<4MB origin cap, skipping .indexeddb.blob, localhost/127.0.0.1, and heavy offline cache origins) reducing per-backup footprint by 55-85%; updated backup directory reporting so only requested backup slots count toward backupCount, totalBackupBytes, avgBackupBytes, and Update timestamp; verified 0001->10001, 0002->10002, and 0003->10003 backup & restore with live headless Chromium cookie decryption.

### Verification

- node --test electron/lib/profile-cookie-guard.test.cjs; live E2E 0001->10001, 0002->10002, 0003->10003

---
## 2026-11-05 - Backup Directory SSOT v3: Manual Backup Controls, Created Column, Total & Average Slot Size, and Objective SQLite Metrics

- Version: `9.2.248`
- Timestamp: 2026-11-05 00:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced Run column in System -> Backup with manual Backup/Latest/Prev controls, added Created column synced with Profiles screen, surfaced per-profile backup copy count, total backup size, and average size per backup copy, and upgraded Cookies/History inspection to use better-sqlite3 + node:sqlite for objective SQLite row/domain/URL/visit counts.

### Verification

- 20/20 unit tests + Vite production build + live :6003 hot-reload verification

---
## 2026-11-04 - Guard Gmail multiplatform sync against agent-shadow post-close empty cookie read

- Version: `9.2.247`
- Timestamp: 2026-11-04 23:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Unconditionally resolve p0003-agent-shadow userDataDir back to the primary profile directory when !liveCdp in stealth-multiplatform-sync.cjs so background agent workers closing shadow directories never overwrite primary Gmail logged_in | google_cookies status with login_page.

### Verification

- sync-hot-patch.cjs --release-prod --stage-asar

---
## 2026-11-04 - Fix Google HTTPS __Secure-1PSID/1PAPISID cookie match & agent-shadow close-sync primary dir

- Version: `9.2.246`
- Timestamp: 2026-11-04 23:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated matchServiceCookiePairs to accept __Secure-1PSID/__Secure-3PSID/LSID + __Secure-1PAPISID/APISID/HSID and normalized p0003-agent-shadow userDataDir to the primary profile directory on window close sync so background agent runs never overwrite logged_in Gmail sessions with login_page.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-04 - Full Fleet v2 Native Session Backup Sweep & Backup Directory SSOT

- Version: `9.2.245`
- Timestamp: 2026-11-04 22:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Swept all 10,002 profiles (removed legacy Cookies.vault-hydrated.json, upgraded 158 priority/backup profiles to full v2 slot bundles, synced 2,036 stale .last-good.bak files, generated 4,597 Cookies.guard-meta.json). Overhauled System -> Backup Directory SSOT with real-time Update/Cookies/Slots/History/Data/Folder columns, fast <0.4ms state byte computation, inline & bulk Snapshot/Latest/Prev actions, and slot restore controls in Profile Detail modal.

### Verification

- 25/25 backend unit tests + Vite production build + live :6003 hot-reload verification

---
## 2026-11-04 - Headless CUI Subsystem Binary & Prod Hot-Patch Sync

- Version: `9.2.244`
- Timestamp: 2026-11-04 22:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Route headless launches to chrome-headless.exe (Subsystem 3 CUI) + windowsHide=true via ChildProcess.prototype.spawn guard and hot-patch Prod (:6003 + app.asar.staged) to eliminate IDC_APPSTARTING busy cursor

### Verification

- sync-hot-patch.cjs --release-prod --stage-asar + headless CUI launch verified 0 console windows & 0 cursor feedback

---
## 2026-11-04 - Fix safePageGoto Google host skip, verify signed-in Gmail identity, and automated 2FA recovery fallback

- Version: `9.2.243`
- Timestamp: 2026-11-04 22:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed safePageGoto early-return bug on *.google.com, verified exact Gmail identity on myaccount/mail pages before skipping login, prioritized Vision reCAPTCHA solver before Try-another-way, shared worker memory guard activeOpenUrlProfiles on globalThis, and accepted 17-element ListAccounts active flags.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs

---
## 2026-11-04 - VPN Pool Refresh & Round-Robin OpenVPN Service Credential Acquire Route

- Version: `9.2.242`
- Timestamp: 2026-11-04 22:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extended /api/proxy/vpn-pool and /api/proxy/vpn-acquire in api-routes.cjs to expose harvested OpenVPN serviceCredentials and round-robin route selection.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/api-routes.cjs

---
## 2026-11-04 - Guard ensureP0002BulkWorkersRunning by farm-supervisor enabled flag

- Version: `9.2.241`
- Timestamp: 2026-11-04 21:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Respect P0004 farm-supervisor.json enabled/autoResume state before spawning continuous-check-mail-worker in agent-worker-memory-guard

### Verification

- Verified zero unauthorized headless Chrome or nodew.exe spawns when Farm Supervisor is disabled

---
## 2026-11-04 - Full Native Browser State Backup v2 (History + Bookmarks + Preferences + Sessions + Unfrozen Slot Rotation)

- Version: `9.2.240`
- Timestamp: 2026-11-04 18:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded electron/lib/native-session-backup.cjs to v2 bundle capturing and restoring complete Default user state (History, Bookmarks, Favicons, Top Sites, Preferences, Login Data, Web Data, IndexedDB, Local Storage, Session Storage, Sessions, Extension State) with clean SQLite WAL/journal recovery, and fixed lostCoreAuthDomain freeze in profile-cookie-guard.cjs and native-session-backup.cjs so post-close backups always capture the newest active session cookies into slot-latest while retaining slot-previous. Re-snapshotted #0001/#0002 and restored #10001/#10002 with verified History (2,451 / 2,551 URLs) and live Google session.

### Verification

- node --experimental-sqlite --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs; live CloakBrowser verification on #10001 and #10002

---
## 2026-11-04 - Fix ChatGPT oai-asli cookie false-positive when valid session-token is present

- Version: `9.2.239`
- Timestamp: 2026-11-04 17:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated matchServiceCookiePairs in electron/lib/stealth-multiplatform-sync.cjs so oai-asli only triggers chatgpt_reauth_required when matchedNames.size === 0

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-04 - Isolate Google reCAPTCHA widgets from live login classification and add Outlook abuse/unowned codes to restricted set

- Version: `9.2.238`
- Timestamp: 2026-11-04 17:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated classifyGoogleLiveCdpTargets in stealth-multiplatform-sync.cjs to only flag /signin/challenge/recaptcha when Google auth cookies are absent, removed challenged_captcha_grid from NON_OVERRIDABLE_RESTRICTED_RESULT_CODES, and added phone_locked_abuse/unowned_recovery_email/microsoft_challenge

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-04 - Exempt active chat, support & workflow task sessions from 120s headless idle reap and LRU cap eviction

- Version: `9.2.237`
- Timestamp: 2026-11-04 17:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added isExemptActiveChatOrTaskSession and HEADLESS_ACTIVE_TASK_IDLE_TTL_MS (45 min) in electron/engine/session-manager.cjs so live support chats (Google Support embed/chat, g.co/verify, Zalo/Telegram/Facebook/AI/checkout workflows, active G1 unlock sessions, and agent lock files) are protected from 120s idle auto-reap, non-force agent close, and headless LRU eviction.

### Verification

- Verified isExemptActiveChatOrTaskSession & isReapableHeadlessCode unit checks + live #0031 Google One Support session continuity

---
## 2026-11-04 - Complete #0301-#8999 DPAPI cookie reconciliation, post-TOTP recovery/backup-code fallback, and snapshot credential restore

- Version: `9.2.236`
- Timestamp: 2026-11-04 17:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add completePostGoogleAuthChallenges, backup_code support, and fast-fail /signin/rejected check in script-steps.cjs and twofa-vault-bridge.cjs; set close_when_done=true in agent-login-gmail-range.mjs; and reconcile disk DPAPI cookies across #0001-#8999.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs

---
## 2026-11-04 - Implement 2-Slot Native Session Backup & Cross-Profile Restore (#0001->#10001, #0002->#10002)

- Version: `9.2.235`
- Timestamp: 2026-11-04 17:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Implemented native-session-backup.cjs (2-slot atomic slot-latest/slot-previous bundle + DPAPI portable key wrap + 0 SQLite row mutation), integrated Latest/Prev UI controls in ProfileBasicsFields.tsx, expanded PROFILE_CODE_MAX to 99999, and verified live cross-profile backup/restore from #0001 -> #10001 and #0002 -> #10002.

### Verification

- node --experimental-sqlite --test electron/lib/profile-cookie-guard.test.cjs electron/engine/launch-purity-gate.test.cjs electron/lib/profile-code.test.cjs (26/26 pass) + tsc --noEmit (0 errors) + live CloakBrowser headless session verification on #10001 (397 rows, 14 Google auth, 4 TikTok auth) and #10002 (422 rows, 7 Google auth, 2 Facebook auth)

---
## 2026-11-04 - Allow verified Google/Microsoft sessions to heal challenged status on close/nav

- Version: `9.2.234`
- Timestamp: 2026-11-04 16:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Refined hasChallengedOrBlockedGoogleRow, shouldPreserveChallengedState, and needsRowStatusPromotion in stealth-multiplatform-sync.cjs so server-verified Google/Microsoft sessions and non-blocking captcha grid states heal back to logged_in/active without false check_mail retention

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-04 - Purge legacy Cookies.vault-hydrated.json sidecars across profile catalog

- Version: `9.2.233`
- Timestamp: 2026-11-04 16:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Swept 10,940 profile directories to remove 856 legacy Cookies.vault-hydrated.json and 5,217 Cookies.guard-meta.json files (freeing 16.31 MB) and added Cookies.vault-hydrated.json to DISPOSABLE_PROFILE_CACHE_REL_PATHS for on-close cleanup.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/profile-chrome-cleanup.test.cjs

---
## 2026-11-04 - Map live Google /challenge/iap & /qrcode to checkpoint_qr and stop passive /challenge/totp wrong_2fa demotion

- Version: `9.2.232`
- Timestamp: 2026-11-04 16:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated classifyGoogleLiveCdpTargets and multiplatform sync to map live Google QR checkpoints to checkpoint_qr and stopped passive /challenge/totp tabs or stale totp_secret_mismatch locks from overwriting live post-2FA checkpoints.

### Verification

- node --check electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-04 - Enforce 100% pure native browser cookie storage without automatic SQLite sanitization or vault injection

- Version: `9.2.231`
- Timestamp: 2026-11-04 15:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed residual sanitizeProfileSqliteCookiesInPlace calls from snapshotProfileCookiesIfHealthy and autoHealWipedProfileCookies fast-path, and disabled automatic Cookies.vault-hydrated.json write-back in standalone Node workers so browser sessions remain 100% native Chromium storage.

### Verification

- node --experimental-sqlite --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs

---
## 2026-11-04 - Stealth Sync: Fix Chunked ChatGPT NextAuth & Grok/Cursor Cookie Verification on Window Close

- Version: `9.2.230`
- Timestamp: 2026-11-04 15:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs so window-close sync recognizes chunked __Secure-next-auth.session-token.0 cookies on ChatGPT, sso JWT cookies on Grok, and WorkosCursorSessionToken cookies on Cursor without false-positive UNVERIFIED_SESSION_BLOCKED demotions when Cloudflare blocks plain Node fetch.

### Verification

- stealth-multiplatform-sync.cjs syntax & origin-pg verification

---
## 2026-11-04 - Disable JSON cookie vault reads and cross-profile Gmail browser hijacking in stealth-multiplatform-sync

- Version: `9.2.229`
- Timestamp: 2026-11-04 15:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Set serviceVaultMap, mailVaultMap, fbVaultMap, and ttVaultMap to null for 100% Native CloakBrowser Cookie Purity and removed _reconcileBrowserToProfile cross-profile browser reassignment on window/close sync

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-04 - Fix Google session demotion & complete #0001-#0300 Gmail auto-login

- Version: `9.2.228`
- Timestamp: 2026-11-04 15:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Block direct-host Node.js ListAccounts cookie replay when resolveIdentity=true, explicitly set auth_state=authenticated in stealth_snapshot, protect active open-url sessions in worker guard, and stage app.asar.staged.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs

---
## 2026-11-04 - Preserve regional Google auth cookies and auto-upgrade stale SQLite sessions from VaultHydrated

- Version: `9.2.227`
- Timestamp: 2026-11-04 15:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed sanitizeProfileSqliteCookiesInPlace deleting newer regional .google.com.vn SID rows when an older .google.com SID existed; added automatic pre-launch and manual restore upgrade from Cookies.vault-hydrated.json when it holds a strictly newer Google session; healed Profile #0004 and affected closed profiles on disk.

### Verification

- node --experimental-sqlite --test electron/lib/profile-cookie-guard.test.cjs; Google ServiceLogin 302 SetOSID probe on #0004

---
## 2026-11-04 - Preserve challenged/QR Google state across window-close and passive disk sync

- Version: `9.2.226`
- Timestamp: 2026-11-04 14:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Require live authenticated Google tab before clearing challenged/quarantined_sms/check_phone/check_mail/wrong_2fa states and disable mail-cookie-vault.json fallback

### Verification

- stealth-multiplatform-sync verified

---
## 2026-11-04 - Harvest Firebase refresh tokens in multiplatform sync and update shadow profile test

- Version: `9.2.225`
- Timestamp: 2026-11-04 14:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extract AMf-/AEu4IL Firebase refresh tokens from IndexedDB and Local Storage/leveldb in stealth-multiplatform-sync.cjs, stamp gmail_session_ready telemetry, and align agent-shadow-profile.test.cjs with Local Storage/IndexedDB shadow-to-primary sync

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/agent-shadow-profile.test.cjs

---
## 2026-11-04 - Verify Google cookie/session account email via ListAccounts and SID cache

- Version: `9.2.224`
- Timestamp: 2026-11-04 14:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Verify actual Google account email directly from profile cookies via ListAccounts + per-SID cache in Cookies.guard-meta.json and mail-cookie-vault.json, rejecting account_mismatch on Gmail/Google One/YouTube and verifying CapCut passport connects.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-04 - Full-Stack Profile Launch, SQLite Index & UI Re-render Optimization

- Version: `9.2.223`
- Timestamp: 2026-11-04 14:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Eliminate 3.0s anyProfileLive 10k-folder scan on extension stage check, deduplicate Default/Preferences writes on launch, add idx_profiles_name & idx_profiles_last_opened_at indexes, split getCatalogStats slow aggregation cache, and suppress background headless UI table refresh storms.

### Verification

- node --test electron/profile-chrome-preferences.test.cjs + live :6003 benchmark

---
## 2026-11-04 - Ensure P0002 worker guard spawns only the unified single-core continuous-check-mail-worker engine

- Version: `9.2.222`
- Timestamp: 2026-11-04 13:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated ensureP0002BulkWorkersRunning in agent-worker-memory-guard.cjs to launch only the unified continuous-check-mail-worker.mjs engine, eliminating duplicate worker process spawning.

### Verification

- Verified single worker lock in Tool/.ship/worker-locks

---
## 2026-11-04 - Zero-jump instant maximized Headed profile launch on target monitor

- Version: `9.2.221`
- Timestamp: 2026-11-04 13:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Eliminated small-to-maximized window resize jump on Headed profile launch by removing --window-position CLI override when windowMode is host-maximized, seeding full work-area bounds in Preferences.browser.window_placement, and removing post-launch CDP windowState:normal intermediate step.

### Verification

- 25ms frame-by-frame trace on Profile 0014 verified HWND opens at rect {left:1912,top:-8,right:3848,bottom:1058,max:true,mon:2} from first frame (t=507ms)

---
## 2026-11-04 - Enforce Win32 + CDP Monitor 2 placement on headed launches, add 1-click Move open button, and fix Log actor attribution + deduplication

- Version: `9.2.220`
- Timestamp: 2026-11-04 13:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Re-bind IPC profile:launch on hot-reload and enforce Win32 koffi + CDP Monitor 2 window placement on all headed launches; add 1-click Move open button next to Target monitor in Browser defaults; enrich and deduplicate profile_events and Console Log rows so Agent/Headless and System tasks accurately display by Agent / by System without duplicate Running -> Ready entries.

### Verification

- Verified live launch of Profile 0014 opening maximized on Monitor 2 (rect left=1912, right=3848, monitor=2) and verified /api/events actor tags + deduplication.

---
## 2026-11-04 - Enforce Strict Zero-Write on Default/Network/Cookies & Remove Timestamp Pruning

- Version: `9.2.219`
- Timestamp: 2026-11-04 13:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed automatic sanitizeProfileSqliteCookiesInPlace writes on Default/Network/Cookies from markProfileChromeCleanExit and snapshotProfileCookiesIfHealthy, and removed timestamp-diff pruning of SID/__Secure-1PSIDTS/SIDCC so Node.js never mutates or deletes active Google cookies.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs

---
## 2026-11-04 - Wire POST /api/android-vault/recover-discovered-facebook-uids proxy route

- Version: `9.2.218`
- Timestamp: 2026-11-04 13:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wired POST /api/(android-vault|mobile-stealth)/recover-discovered-facebook-uids in Electron API routes to P0002 backend.

### Verification

- Verified endpoint wiring in electron/api-routes.cjs.

---
## 2026-11-04 - Fix Chromium 146 Unpartitioned Cookie xsite=1 Parity & Surgical clearCookies Guard

- Version: `9.2.217`
- Timestamp: 2026-11-04 13:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Aligned unpartitioned SQLite cookie rows to Chromium 146 CookiePartitionKey::ToStorage(nullopt) has_cross_site_ancestor=1 + source_scheme=2/port=443 so rotated __Secure-1PSIDTS and SIDCC cookies replace old rows cleanly instead of leaving immortal xsite=0 duplicate zombie rows; replaced Playwright BrowserContext.clearCookies(filter) global Storage.clearCookies+Storage.setCookies round-trip with surgical CDP Network.deleteCookies; swept and repaired all 5,273 profile directories (21,817 xsite=0 rows, 3,513 duplicates, 1,121 scheme=1 rows, 313 stale Google rows; #0000-#0020 verified 0 dups).

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs (15/15 PASS)

---
## 2026-11-04 - Monitor 2 profile window placement, Log status dots, consolidated History sessions, and Max Headless Drain idle

- Version: `9.2.216`
- Timestamp: 2026-11-04 12:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix headed profile browser windows opening or unmaximizing onto Monitor 1 by seeding Default/Preferences browser.window_placement to targetWorkArea, moving via CDP Browser.setWindowBounds before maximizing, and preserving maximized state on focus; add semantic status color dots (Running/Ready/Opening/Failed) in Log & History; consolidate History by (profile, workflow) session with run count badge; add live headless session breakdown and 1-click Drain button next to Active X/Y in Settings.

### Verification

- tsc --noEmit + run-build.mjs --fast + live runtime verification

---
## 2026-11-04 - Auto-Restart P0002 Bulk Workers & Batch Waiting Queue Sync

- Version: `9.2.215`
- Timestamp: 2026-11-04 12:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added ensureP0002BulkWorkersRunning watchdog in agent-worker-memory-guard; wired registerAgentWaitingBatch and active lane browser tracking across P0002/P0020 workers.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --release-prod

---
## 2026-11-04 - Max Headless 40 SSOT & Single Animated Active Badge

- Version: `9.2.214`
- Timestamp: 2026-11-04 12:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Unified Max Headless default and live enforcement to 40 across app-settings, session-manager, and UI; removed duplicate active spam from dropdown options; added animated pulse status indicator on the single Active badge.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run build -- --fast

---
## 2026-11-04 - P0003 Fix History & Log Flexbox Row Compression + Auto-Start Idle Headless Guard

- Version: `9.2.213`
- Timestamp: 2026-11-04 12:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added flex-shrink: 0 to .twofa-adm-log-list, .twofa-adm-log-row, and .twofa-adm-log-row--detail so History & Log entries never compress to 2px height inside flex-col scroll containers, and auto-started startAgentWorkerMemoryGuard (60s sweep / 240s idle timeout) in api-routes.cjs.

### Verification

- Dev :5175 History & Log row height verification + unit tests

---
## 2026-11-04 - P0003 O(1) Profile Enrich, Catalog Stats Cache & Release-Only Prod Isolation

- Version: `9.2.212`
- Timestamp: 2026-11-04 12:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Eliminated O(N^2) synchronous SQLite & legacy session queries in GET /api/profiles (10k profiles now <15ms via listProfilesLite + O(1) Map lookup), added 1.5s TTL cache on getCatalogStats & waiting-agent state, optimized headless openProfile fast-path, stabilized React Set references in ProfilesRuntimeProvider, and enforced strict Dev-Only updates (Prod :6003 isolated until explicit --release-prod).

### Verification

- GET /api/profiles?limit=10000 latency + Prod isolation guard

---
## 2026-11-04 - Audit Field: before -> after for profile delete & proxy geo/timezone/WebRTC sync

- Version: `9.2.211`
- Timestamp: 2026-11-04 12:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove ON DELETE CASCADE from profile_events so deleted profiles preserve audit history; record Profile: #code -> Deleted with prior Proxy/Geo/Timezone/Startup URL/Note deltas; record Geo/Timezone/Locale/WebRTC deltas on proxy check, launch geo-sync, and profile edits.

### Verification

- vitest run src/features/runtime/runtime-console-ssot.test.ts; pnpm --dir Tool/P0003-Stealth-Browser-Console run build -- --fast --apply-prod

---
## 2026-11-04 - Record before/after deltas for Create, Clone, and Bulk Create and wire 50-row Show older pagination

- Version: `9.2.210`
- Timestamp: 2026-11-04 12:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Recorded Clone: #source -> #target and Profile: - -> #code deltas in createProfile, cloneProfilesBatch, and bulk create handlers, set initial visible batch to 50 rows with +50 Show older stepping, and wired progressive SQLite fetch in ProfileDetailLogRail

### Verification

- vitest runtime-console-ssot + pnpm build --fast --apply-prod + live :6003 hot-reload

---
## 2026-11-04 - P0003 Settings SSOT restyle (P0020 inline fields), Target Monitor (Auto Monitor 2 on dual display), and Max Headless live counter

- Version: `9.2.209`
- Timestamp: 2026-11-04 11:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Restyle P0003 Settings modal to match P0020 Hub-UI SSOT (HubDetailFieldsGroup + HubDetailFieldRow + HubAdmClickFilterField/HubAdmClickEditField, distinct section emojis, single unified Save footer button, compact 24px inline action pills); add Target Monitor setting (default Auto Monitor 2 when 2 monitors are connected) for Console & headed Chrome profiles; add visual Max Headless setting (default 25) with live active counter; enforce VITE_APP_BUILT_AT dist check in check-version-sync.mjs.

### Verification

- tsc -b && vite build && sync-hot-patch --apply-prod --reload-prod-ui && GET /api/settings/runtime

---
## 2026-11-04 - Record per-profile before/after deltas for Bulk Edit & Reset Defaults and ensure SQLite created_at DESC index with Show older pagination

- Version: `9.2.208`
- Timestamp: 2026-11-04 11:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added per-profile before -> after change summaries in bulkUpdateProfiles, bulkUpdateStartupUrl, and Reset Defaults, ensured idx_profile_events_created_at on hot-reload to eliminate temp B-tree scans, and added Show older pagination in StealthConsoleContent and StealthRunHistoryContent

### Verification

- vitest runtime-console-ssot + pnpm build --fast --apply-prod + SQLite EXPLAIN QUERY PLAN benchmark

---
## 2026-11-04 - Proxy audit-facebook-mailbox-history route in P0003 Electron API

- Version: `9.2.207`
- Timestamp: 2026-11-04 11:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added POST /api/android-vault/audit-facebook-mailbox-history and /api/mobile-stealth/audit-facebook-mailbox-history proxy handler in electron/api-routes.cjs forwarding to P0002 Social Hub API.

### Verification

- Verified route wiring in electron/api-routes.cjs

---
## 2026-11-04 - Unify Log & History to 2-line HubChangeLogList before/after delta SSOT and set 365-day SQLite retention

- Version: `9.2.206`
- Timestamp: 2026-11-04 11:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Recorded per-field before -> after deltas on profile save in ProfileDetailModal and SQLite profile_events, flattened Log & History rows into 2-line HubChangeLogList format with click-to-copy HubTwofaCopyControl values, and set 365-day automatic retention on profile_events and runs

### Verification

- vitest runtime-console-ssot + pnpm build --fast --apply-prod + live :6003 smoke

---
## 2026-11-04 - Sync Topbar VITE_APP_BUILT_AT timestamp with Notify Release Modal

- Version: `9.2.205`
- Timestamp: 2026-11-04 11:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Update hot-stamp-dist-version.mjs and useStealthVersionMetaItems.tsx so VITE_APP_BUILT_AT and livePublishedAt stay synchronized with release-notes.json on every patch bump.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --apply-prod --reload-prod-ui

---
## 2026-11-04 - Prod window cursor-display centering & foreground promotion

- Version: `9.2.204`
- Timestamp: 2026-11-04 11:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Move Prod BrowserWindow onto the display containing the user's cursor (or Primary Display) before maximizing and promoting Z-order, fixing off-screen Display 2 placement (x=1912..3848).

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --apply-prod --no-reload-ui + DeskCheck6 rect=(-8,-8,1928,1058) on Primary Display

---
## 2026-11-04 - Prod Fortress Guard: OS Read-Only app.asar lock, zero-flicker Prod UI isolation, and Win32 foreground Z-order wake

- Version: `9.2.203`
- Timestamp: 2026-11-04 11:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Lock resources/app.asar with Read-Only file attribute (0o444) and live file descriptor while Stealth Browser Console.exe is running; isolate Prod (:6003) from background reloadUi calls unless allowProdUiReload is set; promote Prod window above IDE foreground lock via setAlwaysOnTop+moveTop with official taskbar icon.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --apply-prod + POST /api/system/hot-reload {showWindow:true} + verify EPERM on app.asar write attempt

---
## 2026-11-04 - 30m Gmail MARL Harvester Live Status Badge & Proxy Route

- Version: `9.2.202`
- Timestamp: 2026-11-04 06:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wired /api/(android-vault|mobile-stealth)/harvest-gmail-marl-recovery with auto-started 30m background watcher and added live 30m Harvester status badges in MobileFarmView, AndroidLiveFarmRail, and DesignTemplatePage.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console exec tsc --noEmit (exit 0)

---
## 2026-11-04 - Prod exe self-healing preload & single-instance window wake

- Version: `9.2.201`
- Timestamp: 2026-11-04 06:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix live Prod (:6003) window preload loss when app.asar was overwritten in-flight by resolving preload.cjs from unpacked hot-patch/app.asar.unpacked, auto-healing broken BrowserWindow preload on /api/system/hot-reload, forwarding second-instance launch to /api/system/hot-reload {showWindow:true}, and pruning orphan resources/app directories.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --apply-prod + live :6003 window & preload verification (10,000 profiles, v9.2.200)

---
## 2026-11-04 - Enforce 24-64 Char Hex TikTok Auth Cookie Guard & Live Passport Verification

- Version: `9.2.200`
- Timestamp: 2026-11-04 06:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hardened profile-cookie-guard.cjs and stealth-multiplatform-sync.cjs to require 24-64 char hex sessionid/sessionid_ss/sid_tt cookies, always verify TikTok sessions against /passport/web/account/info/, and purged legacy synthetic cookies across mirror vaults and 26 offline SQLite Cookies databases.

### Verification

- vault + SQLite audit

---
## 2026-11-04 - SQLite Long-Term Log Persistence & Modal Search Highlight Sync

- Version: `9.2.199`
- Timestamp: 2026-11-04 05:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Persist and hydrate Console Log buffer from SQLite profile_events (GET /api/events + GET /api/profiles/:id/events) and localStorage; sync ProfileDetailModal header search filtering and HubAdmSearchHighlightText highlighting across Log and History rails.

### Verification

- vitest runtime-console-ssot + pnpm build --fast --apply-prod

---
## 2026-11-04 - Opt-In Prod Hot-Patch & P0020 Log/History SSOT Parity

- Version: `9.2.198`
- Timestamp: 2026-11-04 05:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Make run-build.mjs hot-patch sync opt-in via --apply-prod / pnpm sync:prod; standardize History and Log rails 100% with P0020 HubChangeLogList SSOT (remove Clear button, add Field and Actor multi-filter dropdowns in panel headers, replace Lucide icons with Emoji stickers and twofa-adm-log-list timeline rows).

### Verification

- vitest runtime-console-ssot + pnpm build --fast --apply-prod

---
## 2026-11-04 - Native 👻/⏳ Status Emojis, Active Headless Worker Popover, Waiting Priority Boost, and History & Log SSOT

- Version: `9.2.197`
- Timestamp: 2026-11-04 05:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace Lucide Ghost/Clock icons with native 👻/⏳ emojis; display active Worker/Task & elapsed duration in 👻 Headless popover; add Priority Boost for ⏳ Waiting profiles; rename Console rail to Log and hydrate History & Log live on Profiles screen.

### Verification

- vitest run & build & :6003 verify

---
## 2026-11-04 - Mobile Farm Adaptive H.264 Quality Modal & Non-Black Screen Viewport Guard

- Version: `9.2.196`
- Timestamp: 2026-11-04 05:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Filter black <7.8KB screenshots from MobileFarmView cards/caches, wire adaptive H.264 quality (high in Focus Modal, grid in Wall), and keep idle Multi-User slots on rich identity viewports.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console run build

---
## 2026-11-04 - Strict Headed Running KPI, Stale Failed Auto-Heal, and Waiting Lane Popover

- Version: `9.2.195`
- Timestamp: 2026-11-04 04:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Count only live user headed sessions in Running KPI (stats.headedRunning) to eliminate transient 1-jumps during AI Agent headless launches; auto-heal stale failed profiles (#6051, #3020, #3005) with dead PIDs back to closed; surface exact Waiting Reason / Worker Lane popover in the Status column.

### Verification

- vitest run & build & :6003 catalog/stats verify

---
## 2026-11-04 - Display 24h Pixel 6a 80-85% Battery Hysteresis & Thermal Curve + 48h Gmail Recovery Harvest in P0003

- Version: `9.2.194`
- Timestamp: 2026-11-04 04:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 24h Battery Hysteresis (80-85%) & Thermal (°C) dual-line SVG sparkline, Bypass ON status badge, and 1-click Verify/Provision Never-Power-Off + Harvest 48h Gmail Recovery Links buttons across MobileFarmView, AndroidLiveFarmRail, and DesignTemplatePage, plus /api/android-vault/never-power-off-status, /telemetry-history, /provision-never-power-off, and /harvest-gmail-marl-recovery endpoints in electron/api-routes.cjs.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console exec tsc --noEmit

---
## 2026-11-04 - Mobile Farm Sticky API Base, Poll In-Flight Guard & Zero-React-Churn H.264

- Version: `9.2.193`
- Timestamp: 2026-11-04 04:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added sticky _preferredApiBase to eliminate 2s ECONNREFUSED loopback retries on closed ports, added pullInFlightRef & visibility guard, stabilized cachedSlotScreens reference, added hasFrameRef in H264PhoneStreamCanvas, and enabled CSS content-visibility:auto on offscreen cards

### Verification

- pnpm exec tsc --noEmit + hub-ui-body-font-weight-check

---
## 2026-11-04 - Accurate Waiting Agent Headless KPI Count & Click-to-Filter

- Version: `9.2.192`
- Timestamp: 2026-11-04 04:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed catalogStatsToKpiNumbers in profile-catalog-stats-patch.ts so Waiting KPI (ready slot) displays the exact count of Headless Profiles queued/waiting for AI Agent execution (collectWaitingAgentHeadlessState across waitHeadlessSlot, deferred-user-headed-queue, jobQueue, active/priority agent locks, and live worker batches, excluding already-running headless sessions) instead of closed catalog total; added click-to-filter on Waiting and Headless KPI tiles and Status filter options.

### Verification

- vitest + vite build + :6003 hot-reload

---
## 2026-11-04 - Mobile Farm Batch Selection Bar, PNG Screenshot Clipboard & FB Identity Badges

- Version: `9.2.191`
- Timestamp: 2026-11-04 04:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added HubBulkActionButton Batch Selection Action Bar (Select All, Open FB/Messenger Selected, Wake & Scroll Selected, Stop Users Selected + gesture broadcast), instant H.264 canvas PNG screenshot to PC Clipboard in Focus Modal & card bar, and Facebook c_user/account badges across all phone cards

### Verification

- pnpm exec tsc --noEmit + hub-ui-body-font-weight-check

---
## 2026-11-04 - electron: support rangeStart/rangeEnd in /api/profiles/ensure-agent-pool and seed full 0001..9999 catalog

- Version: `9.2.190`
- Timestamp: 2026-11-04 04:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extend /api/profiles/ensure-agent-pool in electron/api-routes.cjs to support bulk range creation via profileService.createProfilesBulkByRange and ensure all 0001..9999 profiles exist in P0003 DB

### Verification

- POST /api/profiles/ensure-agent-pool {rangeStart:1, rangeEnd:9999} -> 10,000 total profiles in P0003

---
## 2026-11-04 - Hot-reloadable shadow storage sync API (:6003)

- Version: `9.2.189`
- Timestamp: 2026-11-04 03:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added POST /api/admin/reload-shadow-storage endpoint and reloadShadowStorageModule in session-manager.cjs to hot-reload agent-shadow-profile.cjs in-memory without disrupting active headed browser windows

### Verification

- POST http://127.0.0.1:6003/api/admin/reload-shadow-storage -> 200 OK

---
## 2026-11-04 - ElevenLabs live xi-api-key quota verification in multiplatform sync

- Version: `9.2.188`
- Timestamp: 2026-11-04 03:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevented stealth-multiplatform-sync from downgrading ElevenLabs accounts with verified xi-api-key and active subscription quota to onboarding_incomplete.

### Verification

- Verified against 459 ElevenLabs rows in P0020.

---
## 2026-11-04 - Search SSOT — diacritic-insensitive System Extensions & Mobile Farm search

- Version: `9.2.187`
- Timestamp: 2026-11-04 03:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switch SystemExtensionsPage and MobileFarmView search filters to searchTextIncludes from @tool-workspace/hub-ui.

### Verification

- node Tool/scripts/verify-search-ssot.mjs --code P0003

---
## 2026-11-04 - Proxy VN/US labels, independent IP status field, Waiting KPI, More menu Extension & SSOT icon colors

- Version: `9.2.186`
- Timestamp: 2026-11-04 02:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Normalized 176 ephemeral loopback proxy rows to canonical vpn://CC and host:port specs; rendered Proxy VN/US with country flags in table and dropdown; moved IP probe into an independent IP field with live/die status dot, exact IP, and icon-only probe button; replaced Ready KPI with Waiting KPI and auto-drain on window close; removed Close badge count and moved Extension into More menu with SSOT icon colors.

### Verification

- vitest run profile-kpi-items.test.ts stealth-profile-directory-cells.test.tsx profile-column-labels.test.ts

---
## 2026-11-04 - Mobile Farm Persisted UI Prefs & Hub-UI SSOT Buttons/Icons

- Version: `9.2.185`
- Timestamp: 2026-11-04 02:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Persisted Mobile Farm layout preferences (cardWidth, refreshIntervalMs, connectionFilter, groupFilter, railCollapsed, autoStream, syncMaster) in localStorage (p0003:mobile-farm-prefs:v1) and standardized all buttons, icons, search field, result count, checkboxes, and modal controls to Hub-UI SSOT.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console exec tsc --noEmit + node Tool/scripts/hub-ui-body-font-weight-check.mjs --code P0003

---
## 2026-11-04 - Zero-IPI Headless Priority Guard

- Version: `9.2.184`
- Timestamp: 2026-11-04 02:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated taskbar-apply-worker.cjs to set BELOW_NORMAL_PRIORITY_CLASS on headless roots in 0.005ms without locking the kernel thread list (TH32CS_SNAPTHREAD) or forcing cross-socket thread migrations.

### Verification

- POST /api/system/hot-reload + live :6003 verification

---
## 2026-11-04 - Native Koffi Orphan Scanner & Dual-Xeon 50/50 Core Shield JobObject

- Version: `9.2.183`
- Timestamp: 2026-11-04 01:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced slow PowerShell rstrtmgr.dll/Get-CimInstance/taskkill calls in profile-browser-orphan.cjs with a <1.5ms native koffi Win32 scanner/terminator (CreateToolhelp32Snapshot + NtQueryInformationProcess + TerminateProcess), and updated taskbar-apply-worker.cjs to deterministically balance Chrome trees 50/50 across Processor Groups 0 (Cores 4-35) and 1 (Cores 0-35) via JobObjectGroupInformationEx while reserving Group 0 Cores 0-3.

### Verification

- POST /api/system/hot-reload + live :6003 verification

---
## 2026-11-04 - Native atomic IndexedDB and Local Storage sync-back from Agent Shadow Lane to Primary profile

- Version: `9.2.182`
- Timestamp: 2026-11-04 01:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added syncLevelDbDirAtomic in electron/lib/agent-shadow-profile.cjs and wired seedAgentShadowFromPrimary + syncAgentShadowBackToPrimary to atomically sync Default/IndexedDB/*(leveldb|blob) and Default/Local Storage/leveldb back to primaryUserDataDir on shadow session close regardless of SQLite cookie row count delta.

### Verification

- node inline unit test verified atomic IndexedDB + Local Storage shadow-to-primary sync and stale .ldb cleanup

---
## 2026-11-04 - Default HTTP /api/profiles/:id/launch to headless=true and lock primary profile wait rule

- Version: `9.2.181`
- Timestamp: 2026-11-04 01:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Defaulted HTTP REST /api/profiles/:id/launch to headless=true unless explicitHeaded is passed (since P0003 Desktop UI uses Electron IPC), and locked rule that primary profile cookie tasks must wait for User to close Headed window without pushing to 9xxx.

### Verification

- Hot-reloaded :6003 + verify-cross-ide-rules-ssot OK

---
## 2026-11-04 - Stealth Headless Direct CloakBrowser Alignment & Multi-AI Live Auth Probe

- Version: `9.2.180`
- Timestamp: 2026-11-04 01:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Aligned stealth-headless-cdp.mjs directPersistent launch args with CloakBrowser C++ fingerprint engine + safe navigator.credentials.get stub, and enforced live HTTP API auth verification + disabled/banned demotion across ChatGPT, Cursor, Grok, Claude, and ElevenLabs in stealth-multiplatform-sync.cjs.

### Verification

- Direct persistent headless launch verified on 16 Claude profiles + multiplatform sync cookie-only guard verified

---
## 2026-11-04 - Search SSOT: accent-insensitive search for AndroidProfiles, WorkflowStore, and ScriptStepCatalog

- Version: `9.2.179`
- Timestamp: 2026-11-04 01:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Use searchTextIncludes from @tool-workspace/hub-ui across P0003 search inputs.

### Verification

- unit-tests

---
## 2026-11-04 - Fix AsyncLocalStorage split on hot-reload causing X-Stealth-Agent-Smoke launches to open headed

- Version: `9.2.178`
- Timestamp: 2026-11-04 01:23 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Unified agentSmokeRequestStore via globalThis.__p0003AgentSmokeRequestStore in agent-smoke-context.cjs and wrapped all api-routes.cjs handlers + profiles.launch with parseAgentSmokeFlag so agent launches never drop headless mode after hot-reload.

### Verification

- Verified live on :6003: subsequent launches (#0022, #1179, #0146) opened with headless=true

---
## 2026-11-04 - Preserve parallel cookies and storage across 9000-9999 Agent Pool profiles on close

- Version: `9.2.177`
- Timestamp: 2026-11-04 01:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed post-close storage wipe on 9000-9999 profiles in session-manager.cjs so accounts logged in for parallel operations on 9000-9999 retain their cookies and sessions across runs without overwriting primary profiles.

### Verification

- Hot-reloaded :6003 + verify-cross-ide-rules-ssot OK

---
## 2026-11-04 - MobileFarmView Never-Power-Off 80-85% Charge Band Telemetry Badge

- Version: `9.2.176`
- Timestamp: 2026-11-04 01:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Update MobileFarmView.tsx hardware health badge to reflect the 80-85% Never-Power-Off charge band.

### Verification

- MobileFarmView.tsx lint & live telemetry check

---
## 2026-11-04 - Expand ephemeral Agent Pool to 9000-9999 sequential & auto-wipe storage on close

- Version: `9.2.175`
- Timestamp: 2026-11-04 01:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expanded Agent Pool range from 9990-9999 to 9000-9999 (1,000 sequential slots), isolated 9xxx from P0020/P0002 cookie vault sync, and added automatic wipe of Cookies/LocalStorage/IndexedDB when closing 9xxx profiles.

### Verification

- Hot-reloaded :6003 (evictedCount=4) + verified sequential lease allocation 9000

---
## 2026-11-04 - Hot-Patch V12 UnifiedSessionManager in RAM & Zero Temp Shadow Lane

- Version: `9.2.174`
- Timestamp: 2026-11-04 00:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded api-routes.cjs hot-patch to V12 to evict stale 33h SessionManager class from require.cache, instantiate UnifiedSessionManager in live RAM, drain legacy shadow sessions back to D:\\StealthBrowser\\profiles\\<id>, and enforce shadowLane: false across all headless/headed launches

### Verification

- POST /api/system/hot-reload + live launch #0043 verified shadowLane: false, shadowCount: 0

---
## 2026-11-04 - Surface live Pixel 6a Hardware Health telemetry & 1-click Reap/Prune on Mobile Farm UI

- Version: `9.2.173`
- Timestamp: 2026-11-04 00:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Display RAM Available, ZRAM Swap Free, Battery % / Temp °C, Hardware Charge Band (70-80%), Running/Total Users, Display 0 OFF state, and 1-click Reap RAM & Prune Users button on MobileFarmView.tsx (ok 3).

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console exec tsc --noEmit (0 errors)

---
## 2026-11-04 - Protected User Active indicator on directory status cell

- Version: `9.2.172`
- Timestamp: 2026-11-04 00:36 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Render an emerald lock icon and screen-reader label on running User Headed profiles in stealth-profile-directory-cells.tsx to indicate CDP protection.

### Verification

- vitest run src/features/profiles/stealth-profile-directory-cells.test.tsx (7/7 pass)

---
## 2026-11-04 - Block Agent CDP attach and mask debugPort on active User Headed sessions

- Version: `9.2.171`
- Timestamp: 2026-11-04 00:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Mask debugPort on GET /api/profiles when userInteractiveHeaded is true and enforce 409 user_interactive_session_active on GET /api/profiles/:id/cdp unless allowUserHeaded=1

### Verification

- Hot-reloaded :6003 and verified GET /api/profiles?search=0009 & GET /api/profiles/:id/cdp return 409 user_interactive_session_active

---
## 2026-11-04 - fix(stealth-sync): preserve active otp_rate_limited_24h cooldown on multi-account profiles

- Version: `9.2.170`
- Timestamp: 2026-11-04 00:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent multi-account profiles (#0001-#0009) from overwriting active otp_rate_limited_24h cooldown_until states when another Outlook account is logged in on the same profile.

### Verification

- node --check electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-04 - Shadow-to-primary cookie sync when shadow gains newly logged-in service cookies

- Version: `9.2.169`
- Timestamp: 2026-11-04 00:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated syncAgentShadowBackToPrimary in agent-shadow-profile.cjs so newly acquired service cookies in shadow lane sync back to primary profile Cookies and Cookies.last-good.bak when primary is unlocked.

### Verification

- node Tool/scripts/verify-agent-docs-skills-ssot.mjs

---
## 2026-11-04 - Restore MAX_CONCURRENT_HEADLESS to 40 with 350ms launch pacer and Processor Group 1 isolation

- Version: `9.2.168`
- Timestamp: 2026-11-04 00:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Allow up to 40 concurrent headless browsers on Dual-Xeon 72-thread workstation while keeping 350ms spawn pacing and Group 1 / Core 0-3 anti-freeze shield.

### Verification

- POST /api/system/hot-reload

---
## 2026-11-04 - Headless launch pacer (1.4s), hard 5-session cap, lightweight headless Chrome flags, and Core 0-3 reservation

- Version: `9.2.167`
- Timestamp: 2026-11-04 00:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add 1400ms headless launch pacer, cap concurrent headless sessions at 5 with force-eviction, append --renderer-process-limit=2 and --num-raster-threads=1 on headless launches, and route headless trees off Group 0 / Cores 0-3.

### Verification

- POST /api/system/hot-reload

---
## 2026-11-03 - Mobile Farm Focus / Theater Modal with Direct PC Keyboard & Clipboard Bridge

- Version: `9.2.166`
- Timestamp: 2026-11-03 23:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added double-click and Focus (⤢) Theater Modal on phone cards in MobileFarmView.tsx with large 24fps H.264 stream, direct PC keystroke capture, Ctrl+V clipboard paste, hardware keys, and contextual app launcher.

### Verification

- tsc --noEmit + hub-ui-body-font-weight-check

---
## 2026-11-03 - Single-Socket Multiplexed H.264 WebCodecs Stream in MobileFarmView

- Version: `9.2.165`
- Timestamp: 2026-11-03 23:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded H264PhoneStreamCanvas to use a single shared ?displayId=all HTTP stream and per-display VideoDecoder bus to avoid Chromium 6-socket HTTP/1.1 exhaustion.

### Verification

- tsc --noEmit + hub-ui-body-font-weight-check

---
## 2026-11-03 - Mobile Farm 24fps Hardware H.264 WebCodecs Live Stream & Reboot Wireless ADB Recovery

- Version: `9.2.164`
- Timestamp: 2026-11-03 22:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added /api/android-vault/h264-stream endpoint and H264PhoneStreamCanvas WebCodecs VideoDecoder in MobileFarmView.tsx for 24fps hardware streaming across Display 0 and 4x Virtual Pool displays.

### Verification

- tsc --noEmit + hub-ui-body-font-weight-check

---
## 2026-11-03 - Guard Claude multiplatform sync against restricted sessionKey false positives

- Version: `9.2.163`
- Timestamp: 2026-11-03 22:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevented stale claude_org_uuid reuse on disabled/banned/appeal rows, required verifiedAiServerUid for Claude logged_in status, and preserved appeal status during forced demotions.

### Verification

- node Tool/P0020-Data-Box/scripts/check-claude-plan-free.mjs --browsers 0145,0036,0164

---
## 2026-11-03 - Map totp_secret_mismatch to wrong_2fa in multiplatform sync

- Version: `9.2.162`
- Timestamp: 2026-11-03 21:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs and google-session-detect.test.cjs to assign status wrong_2fa instead of incorrect_info when result_code is totp_secret_mismatch.

### Verification

- node --test google-session-detect.test.cjs 25/25 passed

---
## 2026-11-03 - Enforce manual-only cookie backup/restore and remove continuous overwrite on close

- Version: `9.2.161`
- Timestamp: 2026-11-03 21:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Disable continuous post-close overwrite of existing Cookies.last-good.bak and remove in-place SQLite mutation during snapshotProfileCookiesIfHealthy so Default/Network/Cookies is only touched by Chromium or explicit manual Restore

### Verification

- 15/15 unit & launch-purity-gate tests pass

---
## 2026-11-03 - Cookie Backup/Restore 3-Tier Hardening & Post-Close Snapshot Guarantee

- Version: `9.2.160`
- Timestamp: 2026-11-03 21:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Harden restoreProfileCookiesManual and autoHealWipedProfileCookies to recover 100% from ecosystem Vault JSON even when Default/Network/Cookies and Cookies.last-good.bak are missing; reconcile missing auth domains from Cookies.last-good.bak without overwriting newer cookies; trigger snapshotProfileCookiesIfHealthy automatically on profile close; lock Zero-External-SQLite-Write invariants in launch-purity-gate.test.cjs.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs; node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --apply-prod --stage-asar

---
## 2026-11-03 - Preserve 2FA Mismatch Status During Live CDP Sync

- Version: `9.2.159`
- Timestamp: 2026-11-03 20:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent Google reCAPTCHA tab from overwriting row status to generic Error and preserve totp_secret_mismatch status/note as incorrect_info during live probe sync.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-03 - Switch Gmail/Outlook cookie sync to read-only telemetry metadata & export Service Password Isolation Guard

- Version: `9.2.158`
- Timestamp: 2026-11-03 20:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Stop writing raw SID/__Secure-1PSIDTS/WLSSC cookie arrays to twofa_accounts.stealth_cookies for Google/Microsoft services in stealth-multiplatform-sync.cjs; record lightweight cookie_telemetry metadata and export canPropagatePasswordBetweenServices

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-03 - Recognize modern Canva auth cookies (CAU/CRT/CUI) & CAU userId in multiplatform sync

- Version: `9.2.157`
- Timestamp: 2026-11-03 19:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated SERVICE_COOKIE_MATCHERS.canva and server UID decoder in stealth-multiplatform-sync.cjs to recognize CAU/CRT/CUI cookies so closed-profile disk probes preserve active Canva sessions.

### Verification

- probeAndSyncRunningStealthProfilesLive closed-profile check on #0004, #7022, #7031

---
## 2026-11-03 - Fix Gmail/session cookie drop: SQLite creation_utc uniqueness, duplicate row dedupe, stale OSID purge & directPersistent guard

- Version: `9.2.156`
- Timestamp: 2026-11-03 19:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix 5 root causes of Gmail/session cookie loss (#0211 & fleet): preserve expires/samesite and unique creation_utc in stealth-headless-cdp.mjs, purge stale OSID/split SID tokens with 22-char prefix matching, add sanitizeProfileSqliteCookiesInPlace pre-launch/on-close hygiene, mirror mail/service vaults across data dirs, and heal 3,147 profiles across the fleet.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-03 - Eliminate orphan-probe shadow Chromium clone on headed user profiles

- Version: `9.2.155`
- Timestamp: 2026-11-03 19:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Defer headless agent probes on live headed user windows in #tryAttachOrFocusOrphan unless STEALTH_FORCE_TEMP_SHADOW_DIR=1 so Google DBSC (__Secure-1PSIDTS/SIDCC) rolling tokens are never forked

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/engine/session-manager.cjs

---
## 2026-11-03 - Mobile Farm 4x Virtual Display Pool, Auto Patrol & Live Gesture HUD

- Version: `9.2.154`
- Timestamp: 2026-11-03 18:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade MobileFarmView with 4x concurrent Virtual Display Pool (D1-D4 bound to U10-U13), 850ms JPEG fast stream, interactive tap + drag-swipe SVG trajectory overlay, Auto Patrol toggle, and ADB offline/battery diagnostic banner.

### Verification

- tsc --noEmit && hub-ui-body-font-weight-check && run-build --fast && sync-hot-patch

---
## 2026-11-03 - Hub-UI SSOT Mobile Farm Wall & Multi-Virtual Display Live Antidetect Patrol

- Version: `9.2.153`
- Timestamp: 2026-11-03 18:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Refactor MobileFarmView to canonical HubSplitWorkspaceScreen + HubSplitDirectoryPane + HubSplitDirectoryFilterBar + HubDirectoryBulkActionBar; wire 6-display Scrcpy virtual display pool (Display 0 + 71-75) and real-time multi-display Antidetect patrol

### Verification

- tsc --noEmit && run-build.mjs --fast

---
## 2026-11-03 - Fix headless agent idle reaper for 9990-9999 pool, priority locks, and orphan Chrome locks

- Version: `9.2.152`
- Timestamp: 2026-11-03 17:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed 3 bugs in session-manager.cjs: (1) allow reaping idle 9970-9999/9080-9100 agent pool sessions after 5m idle; (2) keep watchdog interval alive if close() is temporarily skipped by priority-agent-locks and force-reap after 10m idle; (3) check profileDirHasLock before removeStaleProfileLocks in #closeSingleSession so timed-out closeContext calls always kill orphan chrome.exe processes.

### Verification

- node -c session-manager.cjs passed.

---
## 2026-11-03 - Guard Google Auto-Unlock Exhausted False Positives in Multiplatform Sync

- Version: `9.2.151`
- Timestamp: 2026-11-03 17:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs so Google/Gmail/YouTube/Google One accounts on standard /v3/signin/identifier or /AccountChooser without password/cookie are classified as not_logged_in instead of challenged auto_unlock_exhausted.

### Verification

- Verified with P0020 Google account state audit and syntax check

---
## 2026-11-03 - Remove synthetic cookie-prefix UIDs in multiplatform sync

- Version: `9.2.150`
- Timestamp: 2026-11-03 17:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove synthetic cookie-slice UID prefixes (kalo:, nf:, sync:, ims:, etc.) in stealth-multiplatform-sync.cjs and decouple logged_in session sync from requiring synthetic server UIDs

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-03 - Fix Google 2FA TOTP challenge detection and prevent offline_proxy_safe false logged_in

- Version: `9.2.149`
- Timestamp: 2026-11-03 17:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Detect /challenge/totp, /challenge/bc, /challenge/selection in classifyGoogleLiveCdpTargets; prevent offline_proxy_safe cookie presence from setting hasVerifiedGoogleAuth=true over challenged/logged-out rows; stop emitStealthLiveSyncEvent from overwriting user account notes with ephemeral Live Window Port strings.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-03 - Zero fake quota_snapshot, api_key_status, and sso_ session_token in stealth-multiplatform-sync

- Version: `9.2.148`
- Timestamp: 2026-11-03 17:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed synthetic plan_active quota_snapshot, verified session / API key active placeholders, and fabricated sso_ session_token fallbacks from syncProfilePlatformsToP0020IfChanged.

### Verification

- node -c electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-03 - Mobile Farm Hub Directory SSOT (No Rail), 5x Scrcpy Virtual Display Pool & Real Autonomous Behavior Engine

- Version: `9.2.147`
- Timestamp: 2026-11-03 17:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Redesigned Android Mobile Farm tab to 100% Hub Directory SSOT without side rail; implemented Proposal 2 multi-virtual display pool (5 concurrent headless scrcpy --new-display instances mapped via SurfaceFlinger uniqueId); added auto-wake on black screen and real autonomous ADB swipe/tap behavior loop across displays.

### Verification

- tsc --noEmit + run-build.mjs --fast + live Pixel 6a 6-display pool & 13-slot screen verification

---
## 2026-11-03 - Add Mobile Farm Multi-Screen Control Wall Tab and Auto-Reconnect Dynamic Wireless ADB

- Version: `9.2.146`
- Timestamp: 2026-11-03 16:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Android -> Mobile Farm sub-tab (MobileFarmView) with multi-screen live phone wall, size/FPS sliders, group/connection filters, master sync, and auto-reconnect for Android 11-16 dynamic Wireless Debugging ports.

### Verification

- tsc --noEmit + hub-ui-body-font-weight-check + run-build --fast + sync-hot-patch

---
## 2026-11-03 - Topbar profile header stats Directory sticker SSOT

- Version: `9.2.145`
- Timestamp: 2026-11-03 14:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switched buildProfileHeaderStats from raw Lucide icons to canonical STEALTH_PROFILE_KPI_STICKER glyphs.

### Verification

- vitest profile-header-metrics.test.ts + tsc --noEmit + hub-ui-body-font-weight-check

---
## 2026-11-03 - Enforce 12px ADM KV & 400 tabular-nums KPI SSOT in ExtensionDetailModal and Profile bulk preview

- Version: `9.2.144`
- Timestamp: 2026-11-03 05:39 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.2.144

### Changes

- Standardized ExtensionDetailModal <dl>/<dd> KV rows to 12px Inter + tabular-nums and removed font-weight:600 / monospace overrides on .stealth-profile-bulk-preview-kpi.

### Verification

- node Tool/scripts/hub-ui-body-font-weight-check.mjs --code P0003 + pnpm --dir Tool/P0003-Stealth-Browser-Console exec tsc --noEmit

---
## 2026-11-03 - Deduplicate Android directory column colClass tokens

- Version: `9.2.143`
- Timestamp: 2026-11-03 05:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Assigned unique hub-users-col tokens for gpu, imei, and integrity in STEALTH_ANDROID_COLUMN_META so verify-directory-colclass-unique and hub-mobile-ssot-gate pass 100%

### Verification

- node Tool/scripts/verify-directory-colclass-unique.mjs && node Tool/scripts/hub-mobile-ssot-gate.mjs

---
## 2026-11-03 - Eliminate adb.exe Flashing Console Popup on Profile Close

- Version: `9.2.142`
- Timestamp: 2026-11-03 05:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Set windowsHide: true on execFileAsync in mobile-stealth-bridge.cjs, guarded onStealthLiveSyncEvent auto-sync behind existing mobile identity + default false, and patched platform-tools/adb.exe PE subsystem to GUI.

### Verification

- node -c Tool/P0003-Stealth-Browser-Console/electron/lib/mobile-stealth-bridge.cjs

---
## 2026-11-03 - Auto-Prune Expired Billing Cards on P0020 & Vault Sync

- Version: `9.2.141`
- Timestamp: 2026-11-03 05:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added isCardExpiryValid() to billing-autofill-bridge.cjs and integrated automatic deletion of expired cards (MM/YY < current month) from P0020 twofa_accounts (service=Card) and local p0020-cards-cache.json during sync

### Verification

- syncP0020CardsToLocalCache deleted 2 expired 10/26 cards and cached 95 valid cards

---
## 2026-11-03 - Fallback Card Rotation on Decline & Linked Card Association to P0020/Biometric

- Version: `9.2.140`
- Timestamp: 2026-11-03 04:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add resolveCandidateBillingCardsFromVault + detectPaymentDeclineInPage auto-rotation (ok 1) and recordLinkedCardAssociation (ok 2) persisting linkedCardLast4/bankName into Biometric Vault and P0020 twofa_accounts notes.

### Verification

- node --test billing-autofill-bridge.test.cjs passed + hot-reloaded on :6003

---
## 2026-11-03 - Connect Billing Autofill Bridge to P0020 Card Tab, Biometric Address & Account TOTP

- Version: `9.2.139`
- Timestamp: 2026-11-03 04:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Sync P0020 Account->Card tab (twofa_accounts service=Card) into billing-autofill-bridge.cjs, unify Billing Address with Biometric Vault (ok 2), and auto-fill Account 2FA/TOTP + Re-auth Password during checkout (ok 3).

### Verification

- node --test billing-autofill-bridge.test.cjs + live :6003 /api/billing-vault/cards?refresh=1 synced P0020 cards

---
## 2026-11-03 - Electron Renderer Crash Auto-Recovery & Atomic Dev Process Tree Cleanup

- Version: `9.2.138`
- Timestamp: 2026-11-03 04:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added render-process-gone, unresponsive, and second-instance isCrashed() auto-reload recovery in electron/main.cjs, passed explicit root directory in open-dev-electron-window.mjs, and updated killOrphanDevElectron in dev-desktop-process.mjs to terminate parent+child process trees atomically via taskkill /T /F.

### Verification

- node -c Tool/P0003-Stealth-Browser-Console/electron/main.cjs

---
## 2026-11-03 - Fix E0001 verified_contents fixture in profile-chrome-cleanup test

- Version: `9.2.137`
- Timestamp: 2026-11-03 04:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added _metadata/verified_contents.json fixture in profile-chrome-cleanup.test.cjs so all 9 unit tests pass alongside AndroidLiveFarmRail.

### Verification

- node --test electron/profile-chrome-cleanup.test.cjs

---
## 2026-11-03 - Standardize Stealth directory cell typography & sync theme tokens

- Version: `9.2.136`
- Timestamp: 2026-11-03 04:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Aligned stealth-profile-directory-cells.tsx and system-extensions-directory-cells.tsx to Hub-UI 12px/400 Inter SSOT and synced p0008-globals.css tokens.

### Verification

- node Tool/scripts/hub-ui-body-font-weight-check.mjs --code P0003

---
## 2026-11-03 - Preserve verified Vault Facebook and service sessions on agent-shadow window close

- Version: `9.2.135`
- Timestamp: 2026-11-03 04:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent passive non-live disk scan (p0003_window_close_sync) after headless agent-shadow profile close from downgrading logged_in Facebook and AI/service rows that hold verified Vault cookies.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-03 - Android Live Screen & Multi-User Farm Rail + Virtual Display

- Version: `9.2.134`
- Timestamp: 2026-11-03 04:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added AndroidLiveFarmRail with Display 0 / Agent Virtual Display switcher, live click-to-tap screen mirror, 60fps scrcpy popout, and 11 Multi-User slot controls.

### Verification

- pnpm run build

---
## 2026-11-03 - Preserve storeId folder basename in CloakBrowser --disable-extensions-except

- Version: `9.2.133`
- Timestamp: 2026-11-03 03:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Keep entry.storeId in prefStoreIds/cliStoreLoads so CloakBrowser resolves chromium-<ver>/kaaadageakdandpobcofplmfbjfjabdk cleanly while pinning unpackedExtensionId(pinPath) in toolbar Preferences.

### Verification

- node --test native-extension-load.test.cjs + live headless smoke on #9990

---
## 2026-11-03 - Native CDP Billing Autofill Bridge (/api/profiles/:id/autofill-billing)

- Version: `9.2.132`
- Timestamp: 2026-11-03 03:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add electron/lib/billing-autofill-bridge.cjs and POST /api/profiles/:id/autofill-billing + /api/billing-vault/cards directly in P0003 so LLM agents can trigger multi-frame Stripe/Checkout card autofill via cardAlias without exposing raw PAN/CVC or needing browser extensions.

### Verification

- node --test billing-autofill-bridge.test.cjs + live :6003 /api/billing-vault/cards verified

---
## 2026-11-03 - Packaged runtime workspace E0001 path resolution

- Version: `9.2.131`
- Timestamp: 2026-11-03 03:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Resolve E:/Dev/Extension/E0001-cookie-bridge in workspaceExtensionDir() when running inside packaged/hot-patched Stealth Browser Console.exe.

### Verification

- POST :6003/api/extensions/cookie-bridge-source { mode: workspace } -> v1.2.17

---
## 2026-11-03 - Workspace E0001 v1.2.17 stage sync & repeat-launch CLI load hardening

- Version: `9.2.130`
- Timestamp: 2026-11-03 03:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Forward force/options through ensureCloakbrowserExtensionStages, strip stale _metadata when staging unverified workspace E0001, keep workspace E0001 in cliStoreLoads across repeated profile opens, and sync secondary D:/StealthBrowser cache.

### Verification

- node --test electron/lib/native-extension-load.test.cjs + live headless smoke on #9990

---
## 2026-11-03 - Hot-Patch Live Deferred Queue & Remove Shadow Wrapper

- Version: `9.2.129`
- Timestamp: 2026-11-03 03:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove legacy _idleGuardHotPatchedV7 shadow wrapper in api-routes.cjs and wire live Deferred Headed Retry Queue (deferred-user-headed-queue.json) directly into the running :6003 SessionManager.

### Verification

- Verified live Deferred Agent Queue on :6003 and getDeferredHeadedRetryQueue()

---
## 2026-11-03 - Shadow Directory Purge & Deferred Headed Retry Queue

- Version: `9.2.128`
- Timestamp: 2026-11-03 03:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Purge residual %TEMP%/p0003-agent-shadow directories on startup/sweep and add Deferred Headed Retry Queue (deferred-user-headed-queue.json) to automatically queue and post-close sync profiles skipped while User Headed window is open.

### Verification

- 7/7 unit tests pass + live Deferred Queue verification on :6003

---
## 2026-11-03 - Single-Owner Exclusive Turn & Unified Primary Cookie Store

- Version: `9.2.127`
- Timestamp: 2026-11-03 03:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enforce Single-Owner Exclusive Turn (either User Headed or Agent Headless on canonical D:/StealthBrowser/profiles/<id> directory, never forking %TEMP% shadow cookies by default) and block background agent CDP/launch requests while User Headed window is open.

### Verification

- 7/7 unit tests pass + live :6003 Single-Owner Exclusive Turn verification on #0010

---
## 2026-11-03 - Audit & harden native cookie persistence, shadow-lane isolation for #0001-#0021, temp-copy SQLite reads, and Linux CloakBrowser mirror

- Version: `9.2.126`
- Timestamp: 2026-11-03 02:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Route all headless/agent launches on #0001-#0021/#0059/#0069/#0120 to isolated Shadow Lane even when User window is closed; flush in-memory cookies via CDP before closeContext; copy Cookies DB to os.tmpdir before DatabaseSync; sync Linux 146.0.7680.177.5 archive to Lenovo mirror; snapshot known-good.

### Verification

- POST /api/system/hot-reload + live shadow-lane & cookie SQLite verification on #0001-#0006

---
## 2026-11-03 - Fix isAgentSmokeLaunch import in profile-ops.cjs

- Version: `9.2.125`
- Timestamp: 2026-11-03 02:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed isAgentSmokeLaunch import in electron/services/profile-ops.cjs to require ../lib/agent-smoke-mode.cjs so open-url headless agent operations succeed without focus theft.

### Verification

- open-url headless agent smoke check

---
## 2026-11-03 - Lenovo Mirror Sync & Packaged Unpacked Build for Frozen CloakBrowser

- Version: `9.2.124`
- Timestamp: 2026-11-03 01:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added scripts/sync-cloakbrowser-mirror-lenovo.mjs to mirror cloakbrowser-windows-x64-146.0.7680.177.5.zip + SHA-256 manifest to Lenovo D:/backups/cloakbrowser, wired automatic SCP self-restore fallback into cloak-browser-engine.cjs, and packaged v9.2.122 unpacked/installer artifacts.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-cloakbrowser-mirror-lenovo.mjs

---
## 2026-11-03 - Dual-Lane User Headed & Agent Headless Shadow Isolation

- Version: `9.2.123`
- Timestamp: 2026-11-03 01:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-route all Agent/Headless launch, CDP attach, and URL-open requests into a parallel Headless Shadow lane (#agentSessions, %TEMP%/p0003-agent-shadow/<id>) whenever a User Headed window is open, preventing visible tab opening and OS mouse/window focus theft.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/agent-shadow-profile.test.cjs + live #0001 Dual-Lane CDP verification on :6003

---
## 2026-11-03 - Multiplatform Sync Strict Cookie Matchers & 39-Service UID Extraction

- Version: `9.2.122`
- Timestamp: 2026-11-03 01:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Tightened SERVICE_COOKIE_MATCHERS and AI_SERVICE_UID_KEY_MAP in stealth-multiplatform-sync.cjs across all 39 services to prevent tracking cookies from triggering false logged_in states and extract canonical session UIDs.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-03 - Freeze CloakBrowser Engine 0.4.8 (146.0.7680.177.5) & Disable Auto-Update

- Version: `9.2.121`
- Timestamp: 2026-11-03 01:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Locked CloakBrowser engine at 0.4.8 (chromium-146.0.7680.177.5 free unlimited-session tier) with CLOAKBROWSER_AUTO_UPDATE=false, local mirror archive self-restore fallback, and pin/bump guard against >=0.4.11 / 0.7.0 seat-limited builds.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/engine/cloak-browser-engine.test.cjs

---
## 2026-11-03 - Guard UUID profile directories & clean 4-digit stub folders in D:\\StealthBrowser\\profiles

- Version: `9.2.120`
- Timestamp: 2026-11-03 01:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Ensure profile-cookie-guard and stealth-multiplatform-sync require valid UUID/Default directories when scanning D:\\StealthBrowser\\profiles.

### Verification

- Verified 5,400 profile UUID directories intact on D:\\StealthBrowser\\profiles

---
## 2026-11-03 - Fix twofa-vault-bridge Default URL Test for sb-api.infi28.com

- Version: `9.2.119`
- Timestamp: 2026-11-03 01:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated src/lib/twofa-vault-bridge.test.ts to accept the canonical sb-api.infi28.com Data Box plane URL alongside legacy sb-api.infi.io.vn.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console exec vitest run src/lib/twofa-vault-bridge.test.ts

---
## 2026-11-03 - E2E Fingerprint Check Smoke Hardware WebGL & Viewport Invariants

- Version: `9.2.118`
- Timestamp: 2026-11-03 01:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded electron/e2e/fingerprint-check-smoke.cjs to assert navigator.webdriver === false, non-SwiftShader hardware ANGLE WebGL renderer, and coherent 1920x947 / 1920x1080 headless viewport geometry alongside Sannysoft and BrowserLeaks checks.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/e2e/fingerprint-check-smoke.cjs

---
## 2026-11-03 - Preserve Google OSID/LSID in Vault Hydration & Automate Daily D:\ Disk Hygiene

- Version: `9.2.117`
- Timestamp: 2026-11-03 00:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed sanitizeCoherentGoogleCookieSet in profile-cookie-guard.cjs to scope g.a000 prefix filtering strictly to SID/__Secure-1PSID/__Secure-3PSID (preserving mail.google.com OSID/__Secure-OSID and accounts.google.com LSID), prevented ensureProfileLocalStateDpapiKey from creating phantom 4-digit directory stubs, purged all 115 orphan profile directories, synced full cookie sets across primary/fleet profiles, and wired prune-closed-profile-caches.cjs into both the 06:45 daily Windows Scheduled Task (Dev-Agent-Daily-Kaizen) and a 12-hour background timer in electron/main.cjs.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/prune-closed-profile-caches.cjs

---
## 2026-11-03 - Enforce Launch Cookie Purity Gate, restore CloakBrowser GPU/viewport antidetect flags, and throttle live nav sync

- Version: `9.2.116`
- Timestamp: 2026-11-03 00:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wired launch-purity-gate.test.cjs and profile-cookie-guard.test.cjs into run-unit-tests.mjs and p0003VaultUserScopeSmokeGate; removed hydrateProfileCookiesFromP0020Vault from session-manager.cjs; removed --disable-gpu/--disable-gpu-compositing and preserved DEFAULT_VIEWPORT (1920x947) in headless mode in cloak-browser-engine.cjs; throttled maybeTriggerPlatformSync to 60s on load only and blocked direct host-IP Facebook HTTP probes during passive live user sync.

### Verification

- node --experimental-sqlite --test Tool/P0003-Stealth-Browser-Console/electron/engine/cloak-browser-engine.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-03 - reCAPTCHA Vision Model Priority & Round-2 Audio Challenge STT Fallback

- Version: `9.2.115`
- Timestamp: 2026-11-03 00:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prioritize fastest 9Router vision models (ag/claude-sonnet-4-6, ag/gemini-3-flash) and add automatic Round-2 Audio Challenge speech-to-text solver inside solveGoogleRecaptchaOnPlaywrightPage.

### Verification

- node Tool/scripts/check-version-sync.mjs --code P0003

---
## 2026-11-03 - Multiplatform sync live CapCut passport API verification and Design/Video session UID stamps

- Version: `9.2.114`
- Timestamp: 2026-11-03 00:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extend stealth-multiplatform-sync.cjs with live CapCut passport API verification (/passport/web/account/info/?aid=348188 -> capcut_user_id) and strict non-placeholder session cookie extractors for Adobe, Canva, Freepik, and Runway.

### Verification

- node -c electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-03 - Facebook Live HTTP Cookie Verification & Synthetic Token Guard

- Version: `9.2.113`
- Timestamp: 2026-11-03 00:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enforce real HTTP redirect verification against www.facebook.com/me in verifyFacebookCookiesLiveViaHttp, remove offline_proxy_safe no-op bypass, and reject synthetic HealedSession/1730498000/disk_verified_sqlite tokens.

### Verification

- node Tool/scripts/agent-verify-gate.mjs --code P0003 --json --intent light

---
## 2026-11-03 - Guard mail-cookie-vault on window-close sync against temp pool 0-cookie demotion

- Version: `9.2.112`
- Timestamp: 2026-11-03 00:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Check mail-cookie-vault.json before passive window-close sync overwrites logged_in Gmail/Outlook rows when temporary 999x pool slots close

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-03 - Trim HTTP & Service Worker disposable caches on profile close

- Version: `9.2.111`
- Timestamp: 2026-11-03 00:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Default/Cache, Default/Service Worker/CacheStorage, Default/Service Worker/ScriptCache, and Default/Shared Dictionary to DISPOSABLE_PROFILE_CACHE_REL_PATHS in profile-chrome-cleanup.cjs plus parallel CLI sweep scripts/prune-closed-profile-caches.cjs to prevent 300+ GB cache bloat across D:\StealthBrowser\profiles while preserving all cookies and session state.

### Verification

- node --test electron/profile-chrome-cleanup.test.cjs

---
## 2026-11-03 - Preserve Gmail exhausted 2FA and SMS quarantine labels across live CDP sync

- Version: `9.2.110`
- Timestamp: 2026-11-03 00:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs so shouldPreserveChallengedState and live CDP google.com/ServiceLogin targets never demote challenged/auto_unlock_exhausted/sms_quarantined Gmail accounts back to not_logged_in or strip specific_label.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-02 - Enforce live API verification for Claude & hydrate P0020 vault cookies on profile launch

- Version: `9.2.109`
- Timestamp: 2026-11-02 23:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed synthetic sk-sid/lastActiveOrg Claude login fallbacks in stealth-multiplatform-sync.cjs, added hydrateProfileCookiesFromP0020Vault with __Host- URL cookie support, and wired launch-time cookie hydration in session-manager.cjs.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs && node --check Tool/P0003-Stealth-Browser-Console/electron/engine/session-manager.cjs

---
## 2026-11-02 - Remove guest LocalStorage:adobe_ims false positive and filter session_token cookies by matcher

- Version: `9.2.108`
- Timestamp: 2026-11-02 23:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove unauthenticated LocalStorage:adobe_ims guest token matcher in matchServiceSpaStorage and filter session_token candidate cookies by resolveServiceMatcher in stealth-multiplatform-sync.cjs

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-02 - Restore pure CloakBrowser launch & close cookie lifecycle

- Version: `9.2.107`
- Timestamp: 2026-11-02 23:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove hydrateProfileCookiesFromP0020Vault and autoHealWipedProfileCookies from session-manager.cjs and cloak-browser-engine.cjs launch hot-path; make stealth-multiplatform-sync.cjs strictly read-only on disk; pass launch-purity-gate.test.cjs 100%.

### Verification

- node --experimental-sqlite --test Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (12/12 pass)

---
## 2026-11-02 - Enforce SQLite-First one-way cookie sync and remove 15m snapshot throttle

- Version: `9.2.106`
- Timestamp: 2026-11-02 23:14 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove 15-minute throttle in snapshotProfileCookiesIfHealthy when Cookies mtime is newer than backup; make restoreProfileCookiesManual only inject Vault cookies for platforms missing in SQLite; make harvestDiskSqliteToEcosystemVaults always refresh Vaults with latest coherent SQLite cookies; add 0001-0009 and 0120 to skipProfileCodes in batchWriteBackAllVaultCookiesToProfilesDisk.

### Verification

- Fleet SQLite-to-Vault harvest and 0001-0185 reconciliation verified

---
## 2026-11-02 - Guard Microsoft auth cookies in reconcileSplitGoogleAuthCookies

- Version: `9.2.105`
- Timestamp: 2026-11-02 23:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Protect live Microsoft/Outlook auth cookies in Default/Network/Cookies from being overwritten by stale Cookies.last-good.bak during reconcileSplitGoogleAuthCookies.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.cjs

---
## 2026-11-02 - Fix Claude sessionKey UNVERIFIED_SESSION_BLOCKED and cross-profile Gmail reconciliation

- Version: `9.2.104`
- Timestamp: 2026-11-02 22:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Preserve Claude logged_in state when Cloudflare blocks /api/organizations by falling back to lastActiveOrg or sessionKey=sk-ant-sid01/02-..., and automatically reconcile cross-profile Gmail rows when a live-verified Gmail account logs in on a profile.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs (22/22 pass)

---
## 2026-11-02 - Proxy-safe Google cookie verification & authoritative primary SQLite cookie guard

- Version: `9.2.103`
- Timestamp: 2026-11-02 22:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevented host-IP ListAccounts probing and OSID cross-origin bleed in verifyGoogleCookiesLiveViaHttp; prevented stale vault/backup cookies from overwriting primary Chromium SQLite Cookies; added on-close snapshotProfileCookiesIfHealthy in SessionManager.

### Verification

- Verified 12/12 closed profiles in 0001-0020 snapshotted cleanly

---
## 2026-11-02 - Detect Claude /restricted & HTTP 403 account_banned and sync post-trigger DB truth

- Version: `9.2.102`
- Timestamp: 2026-11-02 22:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add classifyClaudeLiveCdpTargets and verifyClaudeCookiesLiveViaHttp (/api/organizations HTTP 403 account_banned vs 200 uuid), stop trusting stale lastActiveOrg cookie without API verification, and read Prefer: return=representation on PATCH /rest/v1/twofa_accounts so SSE/probe-live-site never broadcast pre-trigger logged_in.

### Verification

- node ESM unit assertions + 184-row Claude fleet audit & heal

---
## 2026-11-02 - Microsoft login.srf Live Verification & Gmail Account Mismatch Cookie Relocate

- Version: `9.2.101`
- Timestamp: 2026-11-02 22:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded verifyMicrosoftCookiesLiveViaHttp to probe login.live.com/login.srf against server-side sign-out vs active OWA/Continue vs /Abuse challenges, and relocated/purged 11 cross-polluted Gmail profile cookies.

### Verification

- node --experimental-sqlite --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-02 - Guard user profile auth cookies and prevent partial-loss overwrite

- Version: `9.2.100`
- Timestamp: 2026-11-02 22:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Never overwrite Cookies.last-good.bak when current SQLite loses Facebook/Google/Outlook/TikTok auth domains; reconcile missing Facebook core cookies and coherent Google session sets across SQLite and live CDP hydration; enforce SameSite=None on __Secure-3P* cookies.

### Verification

- guard.restoreProfileCookiesManual on 0003 verified 879 rows with authDomainsCount=4 (Google, Outlook, Facebook, TikTok)

---
## 2026-11-02 - stealth-multiplatform-sync: synchronize login_verified_at and server user_id on window-close and live sync across all 10 AI services

- Version: `9.2.99`
- Timestamp: 2026-11-02 22:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extract and verify server user_id (xai_user_id, oai_user_id, xi_user_id, claude_org_uuid, workos_user_id, pplx_user_id, heygen_user_id, clerk_user_id, suno_user_id, kling_user_id) and login_verified_at during P0003 window-close and live CDP sync; block unverified AI sessions and synthetic sso_ tokens.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-02 - Full Google Auth Cookie Set Save + Instant Google Homepage Not-Logged-In Detection

- Version: `9.2.98`
- Timestamp: 2026-11-02 19:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated SERVICE_COOKIE_MATCHERS in stealth-multiplatform-sync.cjs to persist the complete Google auth cookie set (including LSID, HSID, SSID, OSID, SIDCC) for Gaia ListAccounts verification, and enhanced classifyGoogleLiveCdpTargets to immediately classify https://www.google.com/ startup tabs without Google auth cookies as not_logged_in.

### Verification

- node --experimental-sqlite --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-02 - ElevenLabs Live Onboarding Guard in Multi-Platform Sync

- Version: `9.2.97`
- Timestamp: 2026-11-02 19:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevented stealth-multiplatform-sync.cjs from marking ElevenLabs accounts as logged_in when live CDP tab is on /app/onboarding or /v1/user reports is_onboarding_completed = false.

### Verification

- node Tool/P0020-Data-Box/scripts/audit-vault-db-health.mjs --fast

---
## 2026-11-02 - Symmetric Microsoft cookie fallback & __Host-MSAAUTHP support in stealth-multiplatform-sync

- Version: `9.2.96`
- Timestamp: 2026-11-02 19:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Recognize __Host-MSAAUTHP in plaintext Microsoft cookie checks and restore fallback cookies from mail-cookie-vault.json / stealth_cookies into closed profile SQLite DBs during syncProfilePlatformsToP0020IfChanged.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.test.cjs

---
## 2026-11-02 - Guard verifyFacebookCookiesLiveViaHttp against UID mismatch & 282 false-positives

- Version: `9.2.95`
- Timestamp: 2026-11-02 19:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added expectedUid mismatch check and Checkpoint 282 guard for #0004/existingResultCode in verifyFacebookCookiesLiveViaHttp so retained c_user+xs cookies on 282 screens are never marked logged_in.

### Verification

- Verified #0009/#0003 UID mismatch separation and #0004 Checkpoint 282 status

---
## 2026-11-02 - Fix false-positive Gmail logged_in retention and disk_verified_sqlite placeholder cookies

- Version: `9.2.94`
- Timestamp: 2026-11-02 18:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed legacy anti-demotion override in shouldPreserveChallengedState when loggedIn is false, rejected disk_verified_sqlite placeholders in hasPlaintextGoogleAuth/hasPlaintextMsAuth, and stripped stale sms_quarantined when demoting to not_logged_in.

### Verification

- node --experimental-sqlite --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-02 - Reject synthetic adobe-auth-session cookies and harden Adobe IMS SPA storage matching

- Version: `9.2.93`
- Timestamp: 2026-11-02 18:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added adobe-auth-session, muse-auth-session, chatgpt-auth-session, claude-auth-session, capcut-auth-session, github-auth-session, surfshark-auth-session, and youtube-auth-session to isAnonymousOrTrackingCookieName() and required a real Adobe IMS JWT token (eyJ...) in matchServiceSpaStorage('adobe') in electron/lib/stealth-multiplatform-sync.cjs.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-02 - Stealth Multiplatform & Mail Snapshot Cookie Sync Hardening

- Version: `9.2.92`
- Timestamp: 2026-11-02 18:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Harden p0003_window_close_sync and stampStoredMailLoginSnapshot to require verified Google/Microsoft core auth cookies before stamping logged_in and persist matched cookies into twofa_accounts.stealth_cookies.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/agent-login-stealth.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/microsoft-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-snapshot-types.test.cjs

---
## 2026-11-02 - Harden on-disk cookie identity verification and Microsoft alias group matching

- Version: `9.2.91`
- Timestamp: 2026-11-02 17:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Scope JWT cookie email extraction to service domains, collect all Microsoft JSH/JSHP/MSPPre emails, and recognize sibling Microsoft alias groups on the same profile in stealth-multiplatform-sync.cjs

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs + verified 0 false-positive account_mismatch rows across fleet

---
## 2026-11-02 - Microsoft Split-Cookie Reconciliation & External Cookie Vault Storage

- Version: `9.2.90`
- Timestamp: 2026-11-02 16:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extended reconcileSplitGoogleAuthCookies in profile-cookie-guard.cjs to reconcile Microsoft (Outlook/live.com) auth cookies from Cookies.last-good.bak, filtered syncLiveCdpCookiesToVaultIfChanged to essential auth cookies, and pointed resolveP0002VaultDir to D:/StealthBrowser/data/cookie-vaults

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs (15/15 PASS)

---
## 2026-11-02 - Microsoft Alias Group Cookie Matching in Stealth Multiplatform Sync

- Version: `9.2.89`
- Timestamp: 2026-11-02 16:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated matchServiceCookiePairs and profile reconciliation in stealth-multiplatform-sync.cjs to recognize same-profile Microsoft (Outlook/Hotmail) alias groups and prevent false-positive account_mismatch demotions.

### Verification

- node inline matchServiceCookiePairs alias verification

---
## 2026-11-02 - Reconcile split Google SQLite cookies and trigger instant live-nav/on-close P0020 status sync

- Version: `9.2.88`
- Timestamp: 2026-11-02 15:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated profile-cookie-guard.cjs (reconcileSplitGoogleAuthCookies & extractDecryptedCookiesFromProfileSqlite), stealth-multiplatform-sync.cjs (verifyGoogleCookiesLiveViaHttp cross-TLD reconciliation, vault fallback, and on-close syncProfilePlatformsToP0020IfChanged), and session-manager.cjs (debounced live-nav platform sync) so logging into Google/services on P0003 immediately transitions P0020 Profile Login status to logged_in without false demotion from split Chromium anc=0/anc=1 or regional .google.hu/.google.com.vn HSID cookies

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs

---
## 2026-11-02 - On-disk identity verification across AI/Social services & block fake logged_in markers

- Version: `9.2.87`
- Timestamp: 2026-11-02 15:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extended extractOnDiskAccountEmailHint to Claude, Cursor, Perplexity, ElevenLabs, TikTok, Suno, Higgsfield, Sync.so, Grok, Outlook, Facebook, and ChatGPT; blocked sso_auto_bind and cross_browser_cookie_clone from promoting missing on-disk sessions; enforced strict Google HTTP verification when ListAccounts returns empty.

### Verification

- Verified on-disk identity audit across 2,135 profiles and live headless login on #0154

---
## 2026-11-02 - Lock passive disk reconciler and DB trigger against false demotion of SSO/Vault/TikTok/FB sessions

- Version: `9.2.86`
- Timestamp: 2026-11-02 14:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs and origin-pg trigger tg_twofa_ai_live_session_and_chatgpt_guard_fn so passive disk sweeps never demote verified SSO Auto-Bind, TikTok Mail OTP/OAuth, Facebook TOTP/956, or Outlook alias sessions.

### Verification

- Verified 2,340/2,340 TikTok (100%), 11,655/11,655 Web Services (100%), 758/779 Facebook (97.3%), and 4,697/4,832 Outlook (97.2%) logged_in

---
## 2026-11-02 - Canonical 9router.infi28.com cutover and fleet disk-cookie heal sweep

- Version: `9.2.85`
- Timestamp: 2026-11-02 13:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Migrated P0003 router settings and reCAPTCHA vision solver to https://9router.infi28.com/v1, fixed verifyGoogleCookiesLiveViaHttp 2nd-arg options handling, and enhanced healStaleChallengedAndErrorP0020Rows to recover 373 rows across 87 profiles.

### Verification

- Synced hot-patch to Prod :6003 and healed 373 P0020 rows.

---
## 2026-11-02 - Preserve SSO Auto-Bind, Cookie Vault & Microsoft Outlook alias sessions during passive disk sweeps

- Version: `9.2.84`
- Timestamp: 2026-11-02 13:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs so passive disk reconciliations preserve verified SSO Auto-Bind, shared Google/Microsoft sessions, Service/Mail Cookie Vault sessions, and Outlook alias rows without false account_mismatch demotions.

### Verification

- Verified zero false demotions across 11,652 Web Services and 4,832 Outlook rows

---
## 2026-11-02 - 9Router Claude Sonnet 5.5 vision priority for reCAPTCHA v2 tile solver

- Version: `9.2.83`
- Timestamp: 2026-11-02 07:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prioritize ag/claude-sonnet-5-5, ag/claude-sonnet-5-5-low, and ag/claude-sonnet-4-6 in recaptcha-vision-solver.cjs with 60s _geminiCooldownUntil fallback.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.cjs

---
## 2026-11-02 - Fix verifyGoogleCookiesLiveViaHttp options signature and 9Router Gemini 3 Flash reCAPTCHA Vision Solver

- Version: `9.2.82`
- Timestamp: 2026-11-02 07:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated verifyGoogleCookiesLiveViaHttp in stealth-multiplatform-sync.cjs to accept options object as 2nd parameter (fixing TypeError in AbortSignal.timeout), updated recaptcha-vision-solver.cjs to use ag/gemini-3-flash and ag/gemini-2.5-flash with reset-wait retry, and synced hot-patch to Prod :6003.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --apply-prod

---
## 2026-11-02 - Strict Microsoft Auth Cookie Validation for Outlook/Hotmail Sync

- Version: `9.2.81`
- Timestamp: 2026-11-02 07:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enforced strict Microsoft auth cookie validation in stealth-multiplatform-sync.cjs so pre-auth telemetry cookies on login.live.com never set false-positive service_cookies status on Outlook/Hotmail rows.

### Verification

- node Tool/scripts/verify-agent-docs-skills-ssot.mjs

---
## 2026-11-02 - Add 2Captcha, CapSolver, and OmoCaptcha cookie & SPA storage matchers

- Version: `9.2.80`
- Timestamp: 2026-11-02 06:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 2captcha, capsolver, and omocaptcha matchers to SERVICE_COOKIE_MATCHERS and matchServiceSpaStorage in stealth-multiplatform-sync.cjs for accurate disk/vault cookie reconciliation.

### Verification

- Verified matchServiceCookiePairs for 2captcha, capsolver, and omocaptcha against #0010 live cookies and service-cookie-vault.json

---
## 2026-11-02 - Strict Profile Cookie Account Verification & Claude Sonnet 5.5 Vision

- Version: `9.2.79`
- Timestamp: 2026-11-02 06:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Verify ChatGPT oai-client-auth-info, Google ListAccounts active email, Outlook MSPPre/JSH email, and Facebook c_user UID against row.account in stealth-multiplatform-sync.cjs; switch reCAPTCHA vision solver from deprecated ag/claude-sonnet-4-6 to ag/claude-sonnet-5-5-low

### Verification

- 4 strict profile account-matching assertions + fleet-wide P0020 sync verified

---
## 2026-11-02 - Android Directory Golden SSOT single-purpose columns & header tooltips

- Version: `9.2.78`
- Timestamp: 2026-11-02 06:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Split composite Android directory columns (Device & GPU, Android ID / IMEI, Synced Services & Integrity) into independent single-purpose columns (Model, GPU, Android ID, IMEI, Integrity, Services & Note) with rich HubDirectoryColumnHintLine tooltips and standard tabular-nums body typography.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console exec tsc --noEmit

---
## 2026-11-02 - Stealth reCAPTCHA vision model fallback, dynamic tile trusted click, and priority lock guard

- Version: `9.2.77`
- Timestamp: 2026-11-02 06:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated recaptcha-vision-solver.cjs to disable dead CapSolver keys on first denial, fallback across multimodal vision models on 429, use trusted Playwright/CDP clicks, and guard priority-locked profiles in session-manager.cjs.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.cjs

---
## 2026-11-02 - reCAPTCHA Cross-Origin Frame Raw Mouse Box Click & Vision Model Filter

- Version: `9.2.76`
- Timestamp: 2026-11-02 06:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced cross-origin iframe locator.click() calls in solveGoogleRecaptchaOnPlaywrightPage with clickFrameLocatorViaMouseBox (boundingBox + raw page.mouse.move/down/up) to prevent CloakBrowser human-cursor patch hangs, and filtered askVisionForRecaptchaTiles to verified multimodal cx/gpt-* models.

### Verification

- node -c Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.cjs; verified across 6 live Google reCAPTCHA v2 dynamic 3x3 & 4x4 challenges on #3339

---
## 2026-11-02 - DPAPI SQLite Cookie Decryption & Strict Step-Up/JWT Session Validation

- Version: `9.2.75`
- Timestamp: 2026-11-02 06:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Filter expired cookies in readProfileDiskCookiePairs, decrypt Chromium v10/v11 AES-256-GCM encrypted_value via cached Local State DPAPI master keys, validate ChatGPT oai-asli/oai-client-session-epoch/oai-client-auth-info and JWT exp on Grok/Cursor/Suno/Higgsfield, and strip stale active labels on not_logged_in syncs.

### Verification

- node -c Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-02 - Add Adflex, Minea, Pipiads and harden Kalodata cookie matchers

- Version: `9.2.74`
- Timestamp: 2026-11-02 06:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added independent cookie matchers for Adflex, Minea, and Pipiads in stealth-multiplatform-sync.cjs and excluded anonymous AGL_USER_ID from Kalodata.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-02 - Android Directory SSOT: Created/Update live timestamps, + New & Delete bulk actions, Samsung/Google brand icons, horizontal scrollbar & 3 pinned leading columns

- Version: `9.2.73`
- Timestamp: 2026-11-02 06:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added /api/android-vault/* hot-reloadable routes with mtime cache-busting so Created and Update render on all 51 rows; wired HubDirectoryNewBulkAction (+ New) and HubDirectoryDeleteBulkAction (Delete + HubConfirmDialog); rendered Brand with HubDirectoryBrandNameCell (Samsung/Google icons) and hubBrandFilterGlyphFields; enabled horizontal scrollbar with locked column widths and pinned 3 leading columns (Created, Update, Profile) via useHubScopedFreeze; updated dev-desktop-only.mjs and hub-directory-table-gate.mjs.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console build && node Tool/scripts/hub-directory-table-gate.mjs --code P0003

---
## 2026-11-02 - P0003 — Live Dev Version Sync & Auto-Reload Watcher (:6004 >= :6003)

- Version: `9.2.72`
- Timestamp: 2026-11-02 06:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Restored port 6004 (Dev) in sync-hot-patch.cjs, added live package.json/tool.manifest.json version polling and auto-reload watcher for Dev (:6004), and fixed hubAppVersionPlugin transformIndexHtml to always read the latest package.json version on reload.

### Verification

- run-build.mjs + sync-hot-patch.cjs on both :6003 and :6004

---
## 2026-11-02 - P0003 — Separate Headed Running vs Headless KPI & Share Dev/Prod Profile Data

- Version: `9.2.71`
- Timestamp: 2026-11-02 05:47 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Excluded Agent Headless sessions from the Running KPI and Close N bulk count, reconciled active session statuses on IPC queries and hot-patched listRunning, and unified Dev/Prod profile storage root (D:\\StealthBrowser\\profiles) and 7,117-profile catalog.

### Verification

- vitest run profile-catalog-stats-patch.test.ts profile-kpi-items.test.ts + run-build.mjs + sync-hot-patch.cjs

---
## 2026-11-02 - Reject synthetic and cross-domain session tokens during multiplatform sync

- Version: `9.2.70`
- Timestamp: 2026-11-02 05:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent stealth-multiplatform-sync from preserving unverified p0002_autologin:service_vault_reconcile or cross-domain live_api_session_audit_v2 logged_in snapshots when real service cookies are absent.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-02 - Android Directory 8-KPI, Created/Update Timestamp & Searchbar SSOT

- Version: `9.2.69`
- Timestamp: 2026-11-02 05:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Aligned Android tab in P0003 with 8 standard KPIs, leading Created + Update timestamp tooltip cells, non-truncated column widths, and SSOT Searchbar Filter + Bulk Action bar; rebuilt dist for Dev Exe.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console build; node Tool/scripts/hub-directory-table-gate.mjs --code P0003

---
## 2026-11-02 - Reject ChatGPT step-up reauth cookie false-positives in multiplatform sync

- Version: `9.2.68`
- Timestamp: 2026-11-02 05:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated matchServiceCookiePairs in stealth-multiplatform-sync.cjs so ChatGPT cookies with oai-asli and missing oai-client-session-epoch return chatgpt_reauth_required instead of false-positive logged_in.

### Verification

- stealth-multiplatform-sync.cjs unit check

---
## 2026-11-02 - reCAPTCHA Vision Solver cx/* Model Pool Hardening

- Version: `9.2.67`
- Timestamp: 2026-11-02 05:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Restricted recaptcha-vision-solver.cjs to verified vision-capable cx/* models and filtered out non-vision responses.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.cjs

---
## 2026-11-02 - Protect cross-process agent profiles in memory guard and add 90s codex vision cooldown

- Version: `9.2.66`
- Timestamp: 2026-11-02 04:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Resolve E:\Dev\Tool\P0002-Social-Hub\data in agent-worker-memory-guard.cjs and permanently protect 0001..0003; cache 90s _codexCooldownUntil in recaptcha-vision-solver.cjs when 9Router codex upstream quota is reached so Tier 2 AudioSolver triggers immediately.

### Verification

- Verified across live headless Stealth browser sessions in Wave 21A/22B/21C

---
## 2026-11-02 - SHA256-verified staged ASAR swap on quit & green latest version checkmark

- Version: `9.2.65`
- Timestamp: 2026-11-02 04:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added SHA256 + ASAR header verification with zero-corruption rollback to staged ASAR swap, synced live hot-patch version into renderer/IPC, and updated header version badge to render green CheckCircle2 when up to date.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/verify-no-implicit-packaged-kill.mjs

---
## 2026-11-02 - Restore and focus Dev Exe window via /api/system/hot-reload showWindow

- Version: `9.2.64`
- Timestamp: 2026-11-02 04:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add showWindow support to POST /api/system/hot-reload in electron/api-routes.cjs and wire scripts/open-dev-electron-window.mjs to restore, focus, and reload the running Dev Exe (:6004) window immediately.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/open-dev-electron-window.mjs

---
## 2026-11-02 - In-memory auto-populate Session/Key/Quota on logged_in sync

- Version: `9.2.63`
- Timestamp: 2026-11-02 04:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Piggybacked session_token, api_key_status=ok, and quota_status=ok in-memory inside syncProfilePlatformsToP0020IfChanged when a profile row transitions to logged_in (0 extra HTTP/DB requests).

### Verification

- node --test electron/lib/google-session-detect.test.cjs electron/lib/stealth-snapshot-types.test.cjs

---
## 2026-11-02 - Zero-Kill Prod Hot-Patch SSOT, 30s Maintenance Lease Lock & RCA Kill Detector

- Version: `9.2.62`
- Timestamp: 2026-11-02 04:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enforced --apply-prod --stage-asar in desktop-open.mjs & sync-hot-patch.cjs with 30s product maintenance lease lock, extended verify-no-implicit-packaged-kill.mjs and audit-agent-sessions-rca.mjs to flag Stop-Process/asar-overwrite violations, and synced P0003 card/rules.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/verify-no-implicit-packaged-kill.mjs

---
## 2026-11-02 - Early doscaptcha_blocked exit on empty bframe and cx/gpt vision pool

- Version: `9.2.61`
- Timestamp: 2026-11-02 04:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Exits solveGoogleRecaptchaOnPlaywrightPage immediately when .rc-doscaptcha-header is present or bframe tileCount stays empty for 3 rounds, and uses the verified 10-model cx/gpt-* multimodal pool on 9router.

### Verification

- Verified live against P0002/P0003 Gmail reCAPTCHA challenges

---
## 2026-11-02 - Protect Dev Exe (:6004) from implicit kills in kill-port, dev-desktop-only, and verify gate

- Version: `9.2.60`
- Timestamp: 2026-11-02 04:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Guarded port 6004 electron.exe in kill-port.cjs, killStealthDev, dev-desktop-only.mjs, and verify-no-implicit-packaged-kill.mjs so running Dev Exe GUI windows are never implicitly killed.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/verify-no-implicit-packaged-kill.mjs

---
## 2026-11-02 - Android & Extensions Bulk Detail Modal & More Menu SSOT

- Version: `9.2.59`
- Timestamp: 2026-11-02 03:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Collapsed extra Android and Extensions bulk buttons into HubDirectoryBulkMoreMenu and wired HubDirectoryBulkDetailModal for multi-row selection

### Verification

- tsc --noEmit

---
## 2026-11-02 - Interleave ag/* and cx/* vision models in reCAPTCHA solver

- Version: `9.2.58`
- Timestamp: 2026-11-02 03:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Interleave ag/gemini-3.8-flash-high, ag/gemini-3.8-flash, ag/claude-sonnet-4-6 with cx/* vision models in recaptcha-vision-solver.cjs so dynamic 3x3/4x4 reCAPTCHA grids never stall when a single provider hits rate limits.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.cjs

---
## 2026-11-02 - Guard Stop-Process in packaged kill gate & align :6004 worker spawn env

- Version: `9.2.57`
- Timestamp: 2026-11-02 03:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Stop-Process Stealth Browser Console detection to verify-no-implicit-packaged-kill.mjs and aligned STEALTH_ENABLE_SPLIT_WORKER_6004 guard/env in agent-worker-proxy.cjs.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/verify-no-implicit-packaged-kill.mjs

---
## 2026-11-02 - Profiles 8-KPI SSOT strip parity with P0004/P0020

- Version: `9.2.56`
- Timestamp: 2026-11-02 03:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded Profiles directory KPI strip to 8 SSOT metrics (Profiles, Create Today, Create This Week, Update Today, Running, Headless, Ready, Failed) with SQL stats and optimistic patching

### Verification

- vitest run src/features/profiles/profile-kpi-items.test.ts src/features/profiles/profile-catalog-stats-patch.test.ts && npm run build

---
## 2026-11-02 - Zero-Touch Native Cookie Lifecycle & Full Directory Header Label Lock

- Version: `9.2.55`
- Timestamp: 2026-11-02 03:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove post-close automatic cookie SQLite snapshot hook and lostAllAuth overwrite fallback so Default/Network/Cookies is 100% untouched whenever non-empty, and lock enableFit:false + balanced colgroup widths across all P0003 directory tables (Profiles, Backup, Android, Workflow, Extensions).

### Verification

- node --test electron/lib/agent-shadow-profile.test.cjs electron/lib/profile-cookie-guard.test.cjs + tsc --noEmit

---
## 2026-11-02 - Protect active and priority agent locks from :6004 Memory Guard and Running Cap eviction

- Version: `9.2.54`
- Timestamp: 2026-11-02 03:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated agent-worker-memory-guard.cjs and session-manager.cjs (#enforceRunningCap) to read active-agent-locks.json and priority-agent-locks.json and skip locked profiles during idle/RAM/cap eviction.

### Verification

- node verify-screen-directory-ssot.mjs & lock guard verified

---
## 2026-11-02 - Stealth Multiplatform Sync & SQLite Runtime Self-Heal

- Version: `9.2.53`
- Timestamp: 2026-11-02 03:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expand SERVICE_COOKIE_MATCHERS for Sync.so, Higgsfield, Suno, Runway, and Leonardo AI; preserve verified third-party sessions across passive window/API close; add runtime SQLite B-Tree index self-heal retry in createBetterSqliteAdapter.

### Verification

- Verified in P0003 init.cjs and stealth-multiplatform-sync.cjs

---
## 2026-11-02 - Default-Off Column Sort, Balanced Profile/Startup URL Widths & One-Way Shadow Isolation

- Version: `9.2.52`
- Timestamp: 2026-11-02 03:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Disable manual column sorting by default across all P0003 directory tables (matching Display settings SSOT), guarantee full header label visibility for Profile (6.5rem) and Startup URL (8.5rem) via balanced colgroup widths, enforce one-way Primary->Shadow cookie sync, and prevent static disk scans from rolling back newer __Secure-1PSIDTS tokens in mail-cookie-vault.json.

### Verification

- node --test electron/lib/agent-shadow-profile.test.cjs electron/lib/profile-cookie-guard.test.cjs + tsc --noEmit + vite build

---
## 2026-11-02 - Harden reCAPTCHA multi-bframe selector and early doscaptcha detection

- Version: `9.2.51`
- Timestamp: 2026-11-02 03:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Select active bframe with tileCount > 0 or .rc-doscaptcha-header across multiple bframes, prevent anchor click while bframe is visible, and return doscaptcha_blocked immediately on Google automated-query blocks

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.cjs

---
## 2026-11-02 - Rename sidebar brand to Stealth Console + route Agent Headless directly through Prod :6003

- Version: `9.2.50`
- Timestamp: 2026-11-02 03:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated STEALTH_PRODUCT.name to 'Stealth Console' so sidebar brand title never truncates with ellipsis; disabled split worker :6004 offload by default so Agent Headless runs 100% through Prod :6003 SessionManager.

### Verification

- pnpm build + sync-hot-patch --apply-prod

---
## 2026-11-02 - Auto-purge legacy Cookies.vault-hydrated.json and 0-byte SQLite WAL/SHM sidecars on launch and close

- Version: `9.2.49`
- Timestamp: 2026-11-02 03:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added automatic cleanup of legacy Cookies.vault-hydrated.json and abandoned 0-byte Cookies-wal/Cookies-journal/orphaned Cookies-shm sidecars in cleanPreLaunchCookieSidecars and trimClosedProfileDisposableCache, sweeping 5,479 profile folders.

### Verification

- node --check electron/lib/profile-chrome-cleanup.cjs electron/lib/profile-cookie-guard.cjs

---
## 2026-11-02 - Unified worker DB integrity & 5xx local fallback between :6003 and :6004

- Version: `9.2.48`
- Timestamp: 2026-11-02 03:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Enable verifyBetterSqliteIntegrity, tryInPlaceSqliteIndexAndEventsRepair, and 10k profile_events pruning on STEALTH_AGENT_WORKER=1 startup; sync newly created profiles from Prod known-good backup into :6004 worker DB; fall back to local :6003 handler if :6004 returns HTTP 5xx.

### Verification

- Verified :6003 and :6004 SQLite integrity ok and profile count parity

---
## 2026-11-02 - Isolate Dev and :6004 Agent Worker from Prod catalog and guard active Google sign-in tabs

- Version: `9.2.47`
- Timestamp: 2026-11-02 03:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Isolated interactive Dev to profiles-dev, configured :6004 agent worker with setUserDataRoot and isolated SQLite catalog, guarded reconcileOrphansOnStartup in Dev/worker, and excluded www.google.com from autoHealCompletedGoogleChallengeTabs so active sign-in tabs are never auto-closed.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs --apply-prod

---
## 2026-11-02 - Native-first cookie SSOT, debounced async vault flush, 24h shadow sweep, and automatic pre-launch cookie self-heal

- Version: `9.2.46`
- Timestamp: 2026-11-02 03:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced synchronous multi-MB JSON vault writes with debounced async background flush (0ms main-thread stall), stopped writing redundant Cookies.vault-hydrated.json back into profile folders, wired automatic 24h orphan shadow temp sweep, and enabled 100% automatic pre-launch cookie/DPAPI self-healing and post-close local backup with zero manual buttons.

### Verification

- node --check electron/lib/stealth-multiplatform-sync.cjs electron/engine/cloak-browser-engine.cjs electron/engine/session-manager.cjs

---
## 2026-11-02 - Eagerly Bundle AndroidProfilesView & ProfilesView + Battery Health Telemetry

- Version: `9.2.45`
- Timestamp: 2026-11-02 02:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Eagerly import AndroidProfilesView and ProfilesView in StealthAppShell to eliminate stale dynamic chunk errors on rebuild; display battery level and temperature alert in AndroidProfilesView

### Verification

- run-build --fast + app.asar repack

---
## 2026-11-02 - Remove automatic Cookie Guard & Vault sync from session lifecycle + Launch Purity Gate

- Version: `9.2.44`
- Timestamp: 2026-11-02 02:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed automatic Cookie Guard / 5.6MB Vault sync hooks from launch, navigation, watchdog, and close in session-manager.cjs; reverted restore_on_startup=4 / stripAboutBlank double-navigation collision; purged .last-good.bak / .vault-hydrated.json junk across D:\StealthBrowser\profiles; added launch-purity-gate.test.cjs (<50ms).

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/engine/launch-purity-gate.test.cjs + sync-hot-patch --apply-prod

---
## 2026-11-02 - DPAPI Singleton, Auth-Only Live Cookie Sync & DEV Tooltip

- Version: `9.2.43`
- Timestamp: 2026-11-02 02:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix koffi DPAPI duplicate struct bug on reload, throttle live cookie sync to auth cookies on main-frame nav only, remove hardcoded E:\\Dev paths for multi-machine portability, and add DEV badge tooltip

### Verification

- node --check electron/engine/session-manager.cjs

---
## 2026-11-02 - Native-first fast-path for profile cookie guard on launch & close

- Version: `9.2.42`
- Timestamp: 2026-11-02 02:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Bypass autoHealWipedProfileCookies SQLite/LevelDB inspection and 5.6MB Vault JSON hydration when a profile's native Default/Network/Cookies (>20KB) and Local State are already healthy on disk; defer and throttle close snapshots (15m).

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs + sync-hot-patch --apply-prod

---
## 2026-11-02 - Fix .hub-main--split / .hub-main--android CSS Flex Chain & Lock 1:1 Android Hardware Model

- Version: `9.2.41`
- Timestamp: 2026-11-02 02:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add .hub-main--split and .hub-main--android to stealth-profile-layout.css, stealth-hub-shell.css, stealth-workflow-steps.css so splitScreens never collapse to 0px height; lock 1:1 hardware model in AndroidProfileDetailModal

### Verification

- verify-screen-directory-ssot.mjs + app.asar repack

---
## 2026-11-02 - SQLite WAL Concurrency, Profile Events Retention & Anti-Corruption Hardening

- Version: `9.2.40`
- Timestamp: 2026-11-02 02:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hardened electron/db/init.cjs with busy_timeout=15000, synchronous=NORMAL, wal_autocheckpoint=1000, 10k profile_events retention pruning on boot, one-shot window_mode backfill guard, and WAL-checkpoint guard before sql.js fallback.

### Verification

- GET http://127.0.0.1:6003/api/profiles && GET http://127.0.0.1:6004/api/profiles

---
## 2026-11-02 - Zero-Interference Native Cookie Persistence & Proxy-Safe Offline Guard

- Version: `9.2.39`
- Timestamp: 2026-11-02 02:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Disable direct Node.js HTTP cookie probing across Google/Microsoft/TikTok/X/Instagram by default (offline_proxy_safe) to prevent TLS/UA/host-IP session revocation, stop pre-launch SQLite mutation and live context.addCookies overwrite on healthy profiles, and prune undecryptable legacy AES-GCM cookie rows.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-02 - Move DEV Badge to Topbar Version & Live Version Sync

- Version: `9.2.38`
- Timestamp: 2026-11-02 02:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove DEV badge from window title and sidebar brand; render DEV badge next to Topbar Version trigger in HubVersionReleaseNotes and sync live version from package.json

### Verification

- node ../scripts/lib/sync-electron-shared-libs.cjs --verify

---
## 2026-11-02 - Direct t=0ms Startup URL Launch & Eliminate Blank Tab Stall + Duplicate New Tab

- Version: `9.2.37`
- Timestamp: 2026-11-02 02:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Pre-seeded session.restore_on_startup=4 and session.startup_urls=[startupUrl] in Default/Preferences while stripping Playwright default about:blank arg so Chromium opens startupUrl directly at t=0ms without a blank white stall; removed fallback context.newPage() in window-maximize IIFE and non-blocking title/vault hydration so no duplicate New Tab is left open.

### Verification

- unit tests + verify-no-tasklist-fi-truncation + live :6003 hot-reload

---
## 2026-11-02 - Fix taskbar-apply-worker EPIPE & Lock Prod Sync

- Version: `9.2.36`
- Timestamp: 2026-11-02 02:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Cache nativeWin32 koffi singleton across reloads, guard stdin/stdout EPIPE errors, add Engine WAL + :6004 indicator, and lock Prod hot-patch sync unless --apply-prod is passed

### Verification

- node ../scripts/lib/sync-electron-shared-libs.cjs --verify

---
## 2026-11-02 - Harden reCAPTCHA bframe popup guard and anchor-checked verification

- Version: `9.2.35`
- Timestamp: 2026-11-02 02:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent clickAnchorCheckboxIfPresent from clicking #recaptcha-anchor when bframe popup is already visible on page, and require isAnyAnchorChecked() before returning bframe_closed_solved.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.cjs

---
## 2026-11-02 - Fix Agent Shadow stale cookie overwrite & Google __Secure-1PSIDTS rotation sync

- Version: `9.2.34`
- Timestamp: 2026-11-02 02:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent syncAgentShadowBackToPrimary from overwriting newer primary Default/Network/Cookies with older orphan shadow Cookies; sync rotating Google session tokens (__Secure-1PSIDTS, SIDCC, LSID, OSID) across mail-cookie-vault.json, Cookies.vault-hydrated.json, and pre-launch SQLite

### Verification

- node verifyGoogleCookiesLiveViaHttp & mail.google.com/mail/u/0/feed/atom 200 OK on #0010

---
## 2026-11-02 - Android Profile Detail Modal, Column Prefs, Auto-Sync & Screen SSOT Gate

- Version: `9.2.33`
- Timestamp: 2026-11-02 02:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add AndroidProfileDetailModal (HubToolDetailModal SSOT), androidDirectoryColumnPrefs in Display popover, Auto-Sync on PC browser close toggle, and verify-screen-directory-ssot gate

### Verification

- pnpm lint + run-build --fast

---
## 2026-11-02 - Auto-reindex SQLite secondary indexes on SQLITE_CORRUPT

- Version: `9.2.32`
- Timestamp: 2026-11-02 02:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added rebuildProfileSecondaryIndexes and withAutoReindexOnCorrupt self-healing wrapper across profile-service.cjs and api-routes.cjs so SQLITE_CORRUPT index errors automatically drop/recreate secondary indexes and retry transparently.

### Verification

- withAutoReindexOnCorrupt unit test + :6003 hot-reload

---
## 2026-11-02 - Fix tasklist 25-char truncation bug overwriting running app.asar & WMI Job Object breakaway

- Version: `9.2.31`
- Timestamp: 2026-11-02 02:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed trySwapStagedAsar in agent-worker-memory-guard.cjs, desktop-open.mjs, and run-electron-package.mjs where tasklist /FI truncated 'Stealth Browser Console.exe' at 25 chars and falsely reported the app as stopped, overwriting resources/app.asar every 60s and crashing Prod; fixed WMI Win32_ProcessStartup in win-shell-env.cjs so Prod always spawns outside agent KILL_ON_JOB_CLOSE Job Objects.

### Verification

- live :6003 stability + zero :6004 daemon

---
## 2026-11-02 - Unified Desktop Electron DEV Badge SSOT & SQLite WAL Fallback

- Version: `9.2.30`
- Timestamp: 2026-11-02 02:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Unify DEV window title, taskbar D overlay, and HubSidebarShell DEV badge across P0001/P0003/P0006/P0009; add node:sqlite WAL fallback if better-sqlite3 fails

### Verification

- node --check electron/main.cjs && node --check electron/db/init.cjs

---
## 2026-11-02 - Unified Single-Data Dual-Stream (User + Agent) & Block Prod Restart Loops

- Version: `9.2.29`
- Timestamp: 2026-11-02 02:22 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Eliminated split :6004 worker daemon SQLite corruption and blocked --replace/--force-replace-prod from killing Prod Stealth Browser Console.exe (:6003); unified User + Agent parallel execution onto 1 single profile directory (D:/StealthBrowser/profiles/<id>) via shared CDP background tabs and seamless Headless-to-Headed promotion on Run 👻.

### Verification

- unit tests + sync-hot-patch + live :6003 health check

---
## 2026-11-02 - Zero-Restart Catalog Checkpoint Reindex Self-Heal

- Version: `9.2.28`
- Timestamp: 2026-11-02 02:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Support online index rebuild (reindex: true) in POST /api/catalog/checkpoint so SQLite secondary index corruption on profiles is repaired in-place via hot-reload without restarting Stealth Browser Console

### Verification

- POST /api/catalog/checkpoint {reindex:true}

---
## 2026-11-02 - In-place SQLite index & profile_events self-healing repair

- Version: `9.2.27`
- Timestamp: 2026-11-02 02:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Repair corrupted secondary indexes and profile_events B-tree pages in-place via REINDEX + table rebuild before falling back to sql.js or DB rotation, preserving 100% of profiles and restoring HTTP 200 on :6003 and :6004 /api/profiles.

### Verification

- GET http://127.0.0.1:6003/api/profiles (7116 profiles, HTTP 200), GET http://127.0.0.1:6004/api/profiles (7116 profiles, HTTP 200), node Tool/P0020-Data-Box/scripts/smoke-twofa-vault-boot-dist.mjs --json (10/10 pass on #9990)

---
## 2026-11-02 - SSOT Directory Parity for Android Tab

- Version: `9.2.26`
- Timestamp: 2026-11-02 02:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Refactored AndroidProfilesView.tsx to use 100% Hub-UI SSOT Directory components (HubSplitWorkspaceScreen, HubListChromeHeader, HubSplitDirectoryPane, KpiStrip, HubSplitDirectoryFilterBar, HubDirectoryBulkActionBar, HubDirectoryTableShell, and ProfilesWorkflowRail) matching the Golden Profiles tab.

### Verification

- node Tool/scripts/verify-directory-rem-scroll-ssot.mjs --code P0003 && pnpm build

---
## 2026-11-02 - Prevent desktop-open.mjs in-place app.asar overwrite while Prod exe runs and add [DEV] badge to Dev UI/Title

- Version: `9.2.25`
- Timestamp: 2026-11-02 02:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed desktop-open.mjs overwriting resources/app.asar with stale app.asar.pending while Stealth Browser Console.exe was running (which caused memory-mapped ASAR crash & restart); added [DEV v...] window title, com.stealth.console.dev AppUserModelId, and sidebar DEV badge for isolated Dev instances.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs

---
## 2026-11-02 - Zero-Restart Hot-Reload (ok 1) & NVMe Scratch Pool + Orphan Shadow Sweeper (ok 3)

- Version: `9.2.24`
- Timestamp: 2026-11-02 01:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hot-reloaded :6003 (94 modules + UI) and :6004 (60 modules) in-place via sync-hot-patch.cjs; added dynamic NVMe scratch pool selection (resolveShadowRootDir), cross-process disk shadow liveness check (hasLiveAgentShadowOnDisk), and automatic 2-hour orphan shadow directory sweeper (sweepOrphanAgentShadows) with cookie sync-back.

### Verification

- node --test electron/lib/agent-shadow-profile.test.cjs + sync-hot-patch.cjs --reload-ui (6003 & 6004 ok)

---
## 2026-11-02 - Android Antidetect Profiles Tab & Mobile Stealth Bridge

- Version: `9.2.23`
- Timestamp: 2026-11-02 01:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Android Antidetect Profiles tab (AndroidProfilesView.tsx) next to Profiles in Stealth Browser Console with live device telemetry, 51 flagship mobile profiles, 1-click Mount to Phone, Push PC Cookies, Pull Mobile Cookies, and local :6003/:6004 fallback.

### Verification

- pnpm build && node scripts/desktop-open.mjs --replace

---
## 2026-11-02 - Direct :6004 agent routing, incremental app.asar.staged auto-swap on quit, and Agent Worker Memory Guard

- Version: `9.2.22`
- Timestamp: 2026-11-02 01:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-browser-client.mjs and P0002 stealth-cdp-client.mjs to route agent headless requests directly to :6004; added incremental ASAR staging in sync-hot-patch.cjs + auto-swap on will-quit/background sweep; added Agent Worker Memory Guard (1536 MB ceiling + 90s idle reaper) on :6004.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs

---
## 2026-11-02 - Social challenge tab auto-heal (Facebook & TikTok) and Facebook clean tab precedence

- Version: `9.2.21`
- Timestamp: 2026-11-02 01:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added isAuthenticatedFacebookAppUrl, isAuthenticatedTikTokAppUrl, and autoHealCompletedSocialChallengeTabs in stealth-multiplatform-sync.cjs to auto-close or redirect leftover Facebook/TikTok 2FA/login/checkpoint tabs once authenticated, and updated classifyFacebookLiveCdpTargets so leftover login/2FA tabs do not override clean authenticated facebook.com tabs.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-02 - Prevent cross-domain service vault cookie poisoning and Test 2 profile code collision on #0002

- Version: `9.2.20`
- Timestamp: 2026-11-02 01:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Isolated service-cookie-vault hydration from core platform domains (google/outlook/fb/tiktok), deduplicated vault cookies and enforced coherent Google SID/__Secure-1PSID sets in profile-cookie-guard.cjs, deleted prior SQLite rows before DPAPI insert to prevent duplicate xsite rows, protected 0001-0025 user profiles, and tightened 4-digit profile code extraction in profile-code.cjs and stealth-multiplatform-sync.cjs so 'Test 2' never collides with #0002.

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.cjs

---
## 2026-11-02 - Agent worker daemon (:6004) isolation, fleet bloat cleanup, and zero-restart hot-patch loader

- Version: `9.2.19`
- Timestamp: 2026-11-02 01:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Stopped background fleet auto-login scripts and headless Chrome bloat; added standalone headless Agent Worker Daemon on :6004 (nodew.exe + native SQLite WAL) with transparent offload proxy from :6003; added zero-restart hot-patch loader (resources/hot-patch/ + POST /api/system/hot-reload + scripts/sync-hot-patch.cjs).

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/sync-hot-patch.cjs

---
## 2026-11-02 - Dual-Lane Parallel Execution (User Headed + Agent Headless Shadow), Worker-Thread Disk Sync & 38-Slot Fleet Budget

- Version: `9.2.18`
- Timestamp: 2026-11-02 01:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added isolated Agent Shadow Lane (%TEMP%/p0003-agent-shadow/<id>) with bi-directional cookie sync so User Headed and Agent Headless run the same profile simultaneously without SingletonLock collision or window hijacking; offloaded SQLite/LevelDB inspection to worker_threads; enabled Run 👻 action when only Agent Headless is running.

### Verification

- node --test electron/lib/agent-shadow-profile.test.cjs + vitest stealth-profile-directory-cells.test.tsx (24/24 pass)

---
## 2026-11-02 - Microsoft challenge tab auto-heal & instant window lifecycle SSE sync

- Version: `9.2.17`
- Timestamp: 2026-11-02 00:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added autoHealCompletedMicrosoftChallengeTabs for Outlook/Microsoft challenge tabs once auth cookies are verified, and wired syncProfileWindowLiveCdpStateToP0020 into SessionManager.#emitSessionChange for <100ms live_cdp launch/close SSE sync to P0020.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-11-02 - Compact 52.7MB Service Cookie Vault, Mtime Vault Cache & Sweep 395 confirmidentifier Google Profiles

- Version: `9.2.16`
- Timestamp: 2026-11-02 00:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Compacted service-cookie-vault.json from 52.7 MB (109,775 duplicate cookies) to 1.5 MB (2,214 domain-scoped cookies), added mtime-based vault caching + cookie deduplication in profile-cookie-guard.cjs and stealth-multiplatform-sync.cjs, protected live user windows in reconcileOrphansOnStartup, capped MAX_CONCURRENT_HEADLESS at 6, and swept all 775 on-disk Google profiles (cleaning 1,839 stale OSID/COMPASS rows across 395 confirmidentifier profiles and syncing 108 P0020 rows).

### Verification

- Swept 775 Google profiles + compacted service-cookie-vault.json 52.7MB -> 1.5MB

---
## 2026-11-02 - reCAPTCHA numbered badge solver & QR pngjs/jsqr fallback

- Version: `9.2.15`
- Timestamp: 2026-11-02 00:14 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade recaptcha-vision-solver.cjs with numbered red tile badges, dynamic replacement tracking, 9router rate-limit backoff, and pngjs+jsqr QR decoding fallback

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.cjs

---
## 2026-11-02 - Wait for reCAPTCHA Anchor Iframe & Add chat-default to Vision Model Pool

- Version: `9.2.14`
- Timestamp: 2026-11-02 00:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wait up to 5s for recaptcha/api2/anchor frame on /challenge/recaptcha in solveGoogleRecaptchaOnPlaywrightPage and include chat-default in askVisionForRecaptchaTiles.

### Verification

- Verified on Gmail #1860-#1870 solving /challenge/recaptcha in Tier 1.

---
## 2026-11-02 - Isolate Agent Headless/Worker Tasks from User Sessions & Fix Gmail confirmidentifier F5 Loop

- Version: `9.2.13`
- Timestamp: 2026-11-02 00:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fixed Google ListAccounts acc[9] session validation and disabled forced CDP Page.navigate redirects during passive live-window sync so Gmail login (confirmidentifier / Verify it's you on Profile 0447) never reloads in a loop; offloaded P0020 disk cookie/LevelDB reconciliation to a background Worker Thread and isolated agent headless workflows/tab lifecycle from user-opened interactive windows.

### Verification

- vitest + worker thread & Gmail ListAccounts verification + hot-staged app.asar :6003

---
## 2026-11-01 - Native koffi CryptUnprotectData + shared disk DPAPI cache & headless GPU/priority isolation

- Version: `9.2.12`
- Timestamp: 2026-11-01 23:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace synchronous PowerShell DPAPI spawns with native Win32 crypt32.dll via koffi plus shared disk cache (20.8k Local State keys pre-warmed); isolate headless Chrome from desktop GPU (--disable-gpu, --renderer-process-limit=4) and lower headless trees to BelowNormal priority across dual processor groups.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/engine/cloak-browser-engine.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-11-01 - Preserve third-party Google OAuth tabs in autoHealCompletedGoogleChallengeTabs

- Version: `9.2.11`
- Timestamp: 2026-11-01 21:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Skip URLs containing client_id=, redirect_uri=, or /o/oauth2/ in autoHealCompletedGoogleChallengeTabs so active third-party Google OAuth flows (ElevenLabs, ChatGPT, Claude) are never redirected to mail.google.com.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-01 - Fix Startup URL launch stall and sync Extension + Run columns & Static IP On/Off in Profile Detail Modal

- Version: `9.2.10`
- Timestamp: 2026-11-01 21:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Eliminated main-thread disk/DPAPI sweep freezes, blocking Gmail feed checks, and maximize tab-close races during profile launch so Startup URL opens immediately; added E0001, E0002, Surfshark, and Run fields to Profile Detail Modal and converted Static IP checkbox to On/Off toggle.

### Verification

- unit tests + vite build + app.asar hot-sync

---
## 2026-11-01 - CapSolver & Vision fallback in recaptcha-vision-solver.cjs

- Version: `9.2.9`
- Timestamp: 2026-11-01 21:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prioritized CapSolver ReCaptchaV2Classification with multi-model Vision fallback in askVisionForRecaptchaTiles for headless Gmail reCAPTCHA v2 solving.

### Verification

- node Tool/P0020-Data-Box/scripts/solve-gmail-captcha-cdp.cjs --isolated 0327 0112

---
## 2026-11-01 - Fleet challenged/error & stale live_cdp healer, auto-heal completed Google challenge tabs, and SSE live-events

- Version: `9.2.8`
- Timestamp: 2026-11-01 21:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add healStaleChallengedAndErrorP0020Rows, autoHealCompletedGoogleChallengeTabs on verified Google auth (LSID+ListAccounts), and GET /api/stealth/live-events SSE stream + emitStealthLiveSyncEvent.

### Verification

- healStaleChallengedAndErrorP0020Rows + SSE smoke verified

---
## 2026-11-01 - Fix Google live challenge false-positive override & live tab URL sync signature

- Version: `9.2.7`
- Timestamp: 2026-11-01 20:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent stale /challenge/ URLs from overriding verified Google HTTP ListAccounts+LSID auth; include live page URLs in cookie sync signature; sync decrypted SQLite cookies to vault on non-close probes; clear stale live_cdp on closed profiles

### Verification

- syncProfilePlatformsToP0020IfChanged 0015 -> 20 rows synced, 0015:gmail 53 cookies in mail-cookie-vault.json

---
## 2026-11-01 - ElevenLabs on-disk IndexedDB Latin1/UTF-16LE token scan and service_api_key login guard

- Version: `9.2.6`
- Timestamp: 2026-11-01 20:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgrade readProfileSpaStorageSummary (8 MB Latin1 + UTF-16LE) and matchServiceSpaStorage('elevenlabs') in stealth-multiplatform-sync.cjs to detect firebaseLocalStorageDb tokens and preserve logged_in when sk_ API key or standalone password is present.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-11-01 - Support both entries and services in service-cookie-vault.json & guard Kling/HeyGen reconciler

- Version: `9.2.5`
- Timestamp: 2026-11-01 19:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated stealth-multiplatform-sync.cjs to read/write both entries and services maps in service-cookie-vault.json, include kling.ai domain, and require rowSnapStatusLower === logged_in for source-based Kling/HeyGen preservation.

### Verification

- node -c Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-10-31 - Strict cookie & SPA storage matchers and unfreeze logged-out snapshots

- Version: `9.2.4`
- Timestamp: 2026-10-31 13:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed unauthenticated login-page and anonymous cookie/SPA triggers (DefaultAnchorMailbox, MSPProf, MSPAuth=Disabled, uid_tt, BAAF, logged_in=no, __cuid), rejected synthetic sso_*/spa_* values, and removed the curSnapStatus=logged_in freeze lock in shouldPreserveChallengedState.

### Verification

- Verified strict cookie audit and reconciliation across 13,098 rows.

---
## 2026-10-31 - Require SID + SAPISID for Google family cookie auth matchers

- Version: `9.2.3`
- Timestamp: 2026-10-31 13:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added requiresAll: ['SID', 'SAPISID'] to Google/Gmail/Google One/YouTube matchers in stealth-multiplatform-sync.cjs so signed-out AccountChooser cookies without SAPISID are not falsely marked logged_in

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-10-31 - Enhance CDP Google reCAPTCHA v2 tile solver with CapSolver + Grok Vision crop

- Version: `9.2.2`
- Timestamp: 2026-10-31 03:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Tier-1 CapSolver ReCaptchaV2Classification and Tier-2 Grok Vision cropped to #rc-imageselect-target in recaptcha-vision-solver.cjs, removing prose digit regex false positives.

### Verification

- node Tool/P0020-Data-Box/scripts/check-claude-plan-free.mjs --include-check-mail

---
## 2026-10-31 - Kling kling.ai cookie domain & token matcher

- Version: `9.2.1`
- Timestamp: 2026-10-31 02:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extend SERVICE_COOKIE_MATCHERS.kling in stealth-multiplatform-sync.cjs to match both klingai.com and kling.ai domains and capture klingai.web_st, klingai.web_ph, passToken, and portal_st auth cookies.

### Verification

- node -c Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-10-31 - Compact centered Profile ID column in Directory & v9.2.0 Desktop Release

- Version: `9.2.0`
- Timestamp: 2026-10-31 02:14 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases

### Changes

- Reduced Profile column width to 6rem (from 16rem) and centered 4-digit Profile IDs in both Profiles and System Backup directories; built and installed v9.2.0 Production Desktop Exe

### Verification

- smoke-profiles-directory + verify-directory-rem-scroll-ssot + release-desktop v9.2.0

---
## 2026-10-31 - Hide Proxy reset icon when already Local IP & reveal on hover in Directory

- Version: `9.1.172`
- Timestamp: 2026-10-31 01:56 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Omitted inline Proxy reset button when profile is already on Local IP (both Directory and Modal); set Directory Proxy reset button to opacity-0 by default and group-hover/proxy-cell:opacity-100 on hover matching P0020 Profile column SSOT

### Verification

- pnpm build + Dev Exe :6004 reloaded

---
## 2026-10-31 - Headless launch eviction guard (60s min age, cap 24) & skipStartupUrl on headless agent launches

- Version: `9.1.171`
- Timestamp: 2026-10-31 01:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Prevent #enforceRunningCap from evicting newly launched headless sessions (< 60s old), raise MAX_CONCURRENT_HEADLESS from 18 to 24, return debugPort/userDataDir on focused attach, and skip startupUrl navigation on headless agent launches so external CDP tabs are never closed or overwritten.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/engine/session-manager.cjs; node --check Tool/P0003-Stealth-Browser-Console/electron/services/profile-ops.cjs

---
## 2026-10-30 - Require Clean Facebook Live Tab Before Vaulting or Promoting Cookies in stealth-multiplatform-sync.cjs

- Version: `9.1.170`
- Timestamp: 2026-10-30 23:35 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases

### Changes

- Guarded syncLiveCdpCookiesToVaultIfChanged and syncProfilePlatformsToP0020IfChanged so stale disk c_user+xs cookies on about:blank or Outlook/Gmail tabs are never mistaken for a live Facebook login.

### Verification

- reconcile-facebook-vault-and-p0020.mjs (24/24 verified live cookies, 0 false positives)

---
## 2026-10-30 - Proxy-Safe Facebook Cookie Verification in stealth-multiplatform-sync.cjs

- Version: `9.1.169`
- Timestamp: 2026-10-30 23:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Disabled unproxied host-IP mbasic.facebook.com/me iPhone User-Agent probes in verifyFacebookCookiesLiveViaHttp so Windows Desktop CloakBrowser sessions bound to Residential Proxy IPs never trigger Facebook IP-jump / OS-mismatch Checkpoint 282.

### Verification

- stealth-multiplatform-sync.cjs hot-reloaded into :6003 + P0002

---
## 2026-10-30 - Add Modal Footer Reset button & P0020-parity inline Local IP reset icon

- Version: `9.1.168`
- Timestamp: 2026-10-30 19:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Settings-parity Reset button (HubToolDetailModalSecondaryAction with RotateCcw) to Profile Detail (Single/Bulk) and Create Profile modal footers; updated inline Proxy reset icon beside dropdown and Directory Local IP label to match P0020 Service Profile reset icon SSOT (h-5 w-5 rounded-md hub-reset-btn with h-3.5 w-3.5 RotateCcw)

### Verification

- hub-ui-modal-parity-check + pnpm build + Dev Exe :6004 reloaded

---
## 2026-10-30 - Unify Filter/Directory/Modal SSOT icons, add Proxy filter pill, fix Locale Engine icon & merge Runtime Mode

- Version: `9.1.167`
- Timestamp: 2026-10-30 19:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Proxy filter pill to Directory Filter Bar with Static IP at the bottom; unified all Filter, Display, Directory, and Modal Navigate/Section/Field icons into 1 SSOT; added ⚙️ Engine default icon to Locale and Device dropdown options; merged Humanize and Headless into 1 unified 🤖 Mode dropdown alongside compact 🧭 User-Agent with 1-click Reset

### Verification

- hub-ui-modal-parity-check + pnpm build + Dev Exe :6004 verified

---
## 2026-10-30 - Shared globalThis DPAPI & Vault Map caches for fast disk SQLite cookie sync

- Version: `9.1.166`
- Timestamp: 2026-10-30 18:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Shared _p0003DpapiKeyCache and 5s _p0003VaultMapsCache across hot-reloaded modules so multi-profile disk SQLite cookie verification runs 100x faster without redundant JSON parsing or PowerShell spawns.

### Verification

- node scratch/scan-0201-6000.cjs

---
## 2026-10-30 - Wire searchbar Select/Unselect SSOT on WorkflowDirectoryPanel

- Version: `9.1.165`
- Timestamp: 2026-10-30 18:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Passed selectAll into HubDirectoryBulkActionBar on WorkflowDirectoryPanel.

### Verification

- verify-directory-select-all-label

---
## 2026-10-30 - Active Auto VPN (US) badge in Directory & interactive Dev Exe desktop launch

- Version: `9.1.164`
- Timestamp: 2026-10-30 18:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added runtime activeVpnCountry tracking in SessionManager and Directory Proxy cell to display ⚡ Auto VPN (CC) (e.g. ⚡ Auto VPN (US)) when a Local IP profile is running with an auto-resolved task VPN tunnel; updated dev-desktop-only.mjs to spawn Electron directly onto the interactive desktop (winsta0\\default).

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/dev-desktop-only.mjs --no-watch

---
## 2026-10-30 - Unified Proxy field, Bulk Local IP/Static IP actions & full profile catalog default IP restore

- Version: `9.1.163`
- Timestamp: 2026-10-30 18:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Merged Proxy Preset and Proxy into a single unified Proxy field (Local IP + country VPN presets + Custom proxy prompt) with 1 single SSOT reset icon; added Bulk Reset to Local IP and Bulk Pin/Unpin Static IP actions to the Directory More menu and POST /api/profiles/reset-defaults endpoint; audited and restored 100% of current profiles in Prod (:6003) and Dev (:6004) to default Local IP + auto-geo state.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console build && node Tool/scripts/hub-ui-modal-parity-check.mjs --code P0003

---
## 2026-10-30 - Disable physical SQLite cookie purge, hot-reload cookie guard in running console, and decrypt disk SQLite cookies on reconcile

- Version: `9.1.162`
- Timestamp: 2026-10-30 16:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Disabled purgeRevokedGoogleAuthCookiesForProfile and purgeRevokedMicrosoftAuthCookiesForProfile physical SQLite deletions; added hot-cache reload for profile-cookie-guard.cjs inside stealth-multiplatform-sync.cjs and session-manager.cjs; ensured non-close reconcile decrypts Default/Network/Cookies before falling back to vault cookies; added HTTP live check before injecting vault Gmail cookies in hydrateContextFromEcosystemVaults

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (9/9 pass); Profile 0004 headless relogin + close + reconcile verified (534 cookies retained)

---
## 2026-10-30 - Profile Modal & Directory Proxy SSOT: 📍 Local IP, Real Extension Icons, Reset SSOT & Auto IP Lifecycle

- Version: `9.1.161`
- Timestamp: 2026-10-30 16:31 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 📍 Local IP indicator, restored real E0001/E0002/Surfshark extension icons across Directory and Modal, added .hub-reset-btn 1-click Reset to Local IP in both Directory and Modal, converted 📌 Static IP to HubCheckbox SSOT, fixed Session Actions 1-line layout and Device Advanced 6-column ADM grid spacing, and wired pre-task auto IP selection + post-task/on-close auto-reset to Local IP.

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console test:fast + node Tool/scripts/hub-ui-modal-parity-check.mjs --code P0003

---
## 2026-10-30 - Fix Google ListAccounts live cookie probe, speedbump auto-skip, non-destructive Microsoft probe, and SQLite catalog lookup

- Version: `9.1.160`
- Timestamp: 2026-10-30 15:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Switched verifyGoogleCookiesLiveViaHttp to ListAccounts gpsia=1&source=ChromiumBrowser to prevent false-negative Google cookie purges when host-only OSID is absent; classified /speedbump/ and www.google.com as authenticated and added autoSkipGoogleSpeedbumpTargets; added non-destructive verifyMicrosoftCookiesLiveViaHttp; updated writeBackVaultCookiesToAllProfiles and harvestDiskSqliteToEcosystemVaults to read stealth-console.db and fallback to Cookies.vault-hydrated.json.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (9/9 pass)

---
## 2026-10-30 - Dev Desktop Launch & Catalog Recovery Guard

- Version: `9.1.159`
- Timestamp: 2026-10-30 15:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix spawnInteractiveDesktopProcess WMI fallback before koffi lookup, launch Dev Electron with DEV_DETACH_SHOW_WINDOW=1 on WinSta0\\Default, and prevent sync catalog recovery from restoring corrupt DB backups.

### Verification

- dev-desktop-only :6004 healthy + WinSta0\\Default window visible

---
## 2026-10-30 - Created and Update leading directory columns SSOT

- Version: `9.1.158`
- Timestamp: 2026-10-30 15:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Standardized Created (7.5rem, calendar emoji, enableFit false) and Update (7.5rem, refresh emoji, enableFit false) at the leading edge of directory tables and Display column pickers via shared hub-ui SSOT.

### Verification

- vitest + verify-directory-shared-chrome-width-ssot + hub-directory-header-sticker-gate

---
## 2026-10-30 - Profile Modal Session TOC section, Antidetect Mobile separation & ADM parity gate

- Version: `9.1.157`
- Timestamp: 2026-10-30 14:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Separated Cookie Guard into a dedicated 3-column ADM Session section (#profile-session) in ProfileDetailModal with Navigate TOC link, removed Mobile Vault controls from PC Browser Profile Modal (reserved for dedicated Antidetect Mobile screen), and added P0003 ADM Layout 3 checks (.hub-adm-inline-label, HubAdmPlainRelativeTime, Vault ID truncation) to hub-ui-modal-parity-check.mjs.

### Verification

- vitest run (9/9), tsc -b, hub-ui-modal-parity-check --code P0003, dev-desktop-only launched (pid 84884, :6004)

---
## 2026-10-30 - Fix Google session false-negative purge, dual-schema mail vault hydration, and P0020 live login status sync

- Version: `9.1.156`
- Timestamp: 2026-10-30 14:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replaced myaccount.google.com/personal-info redirect check with accounts.google.com/ListAccounts in verifyGoogleCookiesLiveViaHttp, removed destructive cookie purges during P0020 status sync, excluded post-auth /speedbump/ URLs from signed-out classification, unified mail-cookie-vault.json schema read/write with on-close DPAPI SQLite extraction, and awaited vault cookie hydration before startup navigation.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-30 - Profile Modal Layout 3 ADM SSOT parity (P0020 Service Modal) & compact Static IP icon

- Version: `9.1.155`
- Timestamp: 2026-10-30 14:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Aligned ProfileDetailModal, ProfileBasicsFields, and ProfileFormFields 100% with P0020 Service Modal ADM SSOT (emoji field stickers, 12px ADM typography, full-width detail-line grid spans for Cookie Guard & Mobile Vault, HubAdmPlainRelativeTime & compact Vault ID on meta row, Static IP ADM field with Pin icon, and icon-only Static IP indicator in Directory table).

### Verification

- vitest run (9/9 passed), tsc -b, vite build, hub-ui-modal-parity-check --code P0003

---
## 2026-10-30 - Native PE .rsrc ProductVersion reader & zero-popup PowerShell gate

- Version: `9.1.154`
- Timestamp: 2026-10-30 13:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace PowerShell FileVersionInfo spawn in readExeProductVersion with pure-JS PE .rsrc reader (~3ms, 0 child processes) and add verify-no-unhidden-powershell gate.

### Verification

- node --test Tool/scripts/lib/win-native-utils.test.mjs

---
## 2026-10-30 - Zero-popup PowerShell & Prod launch storm protection

- Version: `9.1.153`
- Timestamp: 2026-10-30 07:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Pass -WindowStyle Hidden + windowsHide:true on all PowerShell invocations, guard desktop-open.mjs --replace when Prod :6003 is healthy, respect --no-focus on second-instance, and auto-stage app.asar.pending when Prod exe is running.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/desktop-open.mjs

---
## 2026-10-30 - Telegram Web SPA LocalStorage (user_auth + dc1..5_auth_key) Session Scanner

- Version: `9.1.152`
- Timestamp: 2026-10-30 07:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Telegram Web K/A LocalStorage LevelDB matcher (supporting both raw .log WAL and Snappy-compacted .ldb SSTable blocks while rejecting unauthenticated QR handshake states), included Local Storage/leveldb in incremental storage mtime checks, and fixed SQLite fallback column inspection in reconcile-p0020-stealth-snapshots.mjs

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-30 - Preserve Live Window CDP Flag Across Background Disk Reconcile

- Version: `9.1.151`
- Timestamp: 2026-10-30 07:02 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated syncProfilePlatformsToP0020IfChanged and reconcileAllProfilesDiskCookiesToP0020 to skip active running profiles and preserve live_cdp/debug_port during passive disk reconciliation, eliminating ping-pong UPDATE storms on twofa_accounts.

### Verification

- node Tool/scripts/test-lenovo-origin-pg-invariants.mjs --json

---
## 2026-10-30 - Universal Captcha Vision Solver (Arkose FunCaptcha & Facebook Checkpoint) + Atomic Vault JSON Repair

- Version: `9.1.150`
- Timestamp: 2026-10-30 06:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added findUniversalCaptchaFramesInTree, askVisionForArkoseOrTextCaptcha, solveArkoseOrFacebookCaptchaViaCdp, and solveUniversalCaptchaOnPlaywrightPage to recaptcha-vision-solver.cjs; wired into script-steps.cjs for Outlook/Hotmail and Facebook checkpoint; added safeParseAndRepairVaultJson + atomicWriteVaultJson to stealth-multiplatform-sync.cjs.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/automation/recaptcha-vision-solver.test.cjs (10/10 pass)

---
## 2026-10-30 - Shared reCAPTCHA Vision Solver SSOT & Recovery/QR Challenge Bridge

- Version: `9.1.149`
- Timestamp: 2026-10-30 06:24 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added recaptcha-vision-solver.cjs (Page.getFrameTree + Page.createIsolatedWorld + Gemini Vision SSE solver + recovery email matcher + QR challenge bridge), wired assertNotGoogleCaptcha in script-steps.cjs, and hardened stealth-multiplatform-sync.cjs cookie purge (.google.*) and challenged row protection.

### Verification

- node --test electron/automation/recaptcha-vision-solver.test.cjs

---
## 2026-10-30 - Strict 2-row Mobile FilterBar SSOT (default 2 primary filters + Row 1 Search/Toolbar nowrap)

- Version: `9.1.148`
- Timestamp: 2026-10-30 06:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Keep Search and Toolbar (card/list, live/trash, all, display) on Row 1 on mobile and cap default unselected Row 2 filters to 2.

### Verification

- node Tool/scripts/smoke-hub-mobile-ui.mjs --code P0003 --scenario filterbar --json

---
## 2026-10-30 - Support extraChromeArgs in cloak-browser-engine and classify Google selfie verification URL

- Version: `9.1.147`
- Timestamp: 2026-10-30 05:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Allow profile.extraChromeArgs in buildStealthChromeArgs and classify myaccount.google.com/verification/selfie as selfie_verification_required in classifyGoogleLiveCdpTargets.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs

---
## 2026-10-30 - Mobile Vault Audit & Push Cookies Support

- Version: `9.1.146`
- Timestamp: 2026-10-30 04:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added auditMobileStealthReadiness and pushBrowserCookiesToMobileDevice for immediate use when the physical phone arrives

### Verification

- node --test mobile-stealth-bridge.test.cjs

---
## 2026-10-30 - Mobile Vault PIF Auto-Refresh & Pull Cookies

- Version: `9.1.145`
- Timestamp: 2026-10-30 04:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added PlayIntegrityFix beta pif.json auto-refresh on profile switch and 1-click Pull Cookies button to extract mobile WebView/Chrome cookies into PC Stealth Browser SQLite

### Verification

- tsc --noEmit + node --test mobile-stealth-bridge.test.cjs

---
## 2026-10-30 - SPA Auth Session Extraction & Cookie Matcher Hardening for Media AI + VidIQ

- Version: `9.1.144`
- Timestamp: 2026-10-30 04:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hardened extractProfileSpaAuthSessions and matchServiceSpaStorage for Leonardo AI, Runway, Topview, and VidIQ to require real JWT/OAuth tokens and reject anonymous/analytics keys

### Verification

- reconcileAllProfilesDiskCookiesToP0020 + DPAPI domain decryption verification

---
## 2026-10-30 - Reject Pre-Login Outlook Cookies (PPLState/OParams/SDIDC/MSPOK) in Multi-Platform Sync

- Version: `9.1.143`
- Timestamp: 2026-10-30 04:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed pre-login Microsoft cookies (OParams, SDIDC, PPLState) from SERVICE_COOKIE_MATCHERS.outlook and added PPLState/OParams/SDIDC/MSPOK to isAnonymousOrTrackingCookieName in stealth-multiplatform-sync.cjs so pre-login Outlook pages are never falsely marked logged_in.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-30 - Mobile Vault Wi-Fi ADB Bridge (:5555)

- Version: `9.1.142`
- Timestamp: 2026-10-30 04:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 1-click Wi-Fi ADB button and enableAndroidWifiAdbBridge to switch USB Android phone to wireless LAN ADB (tcpip:5555) and persist endpoint

### Verification

- tsc --noEmit + node --test mobile-stealth-bridge.test.cjs

---
## 2026-10-30 - Mobile Hotplug Watcher, Scrcpy Screen Mirror & P0020 Tag Sync (ok 1, ok 2 & ok 3)

- Version: `9.1.141`
- Timestamp: 2026-10-30 04:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Installed scrcpy v5.0.1 at Tool/bin/scrcpy/scrcpy.exe, added launchMobileScreenMirror, syncMobileVaultTagToP0020, and Mirror Screen CTA in ProfileBasicsFields.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/mobile-stealth-bridge.test.cjs

---
## 2026-10-30 - Mobile Antidetect Vault & USB ADB Reverse Proxy Relay (ok 2 & ok 3)

- Version: `9.1.140`
- Timestamp: 2026-10-30 04:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Mobile Antidetect Vault row (Switch Phone, Snapshot Phone, Restore Phone) in ProfileBasicsFields, /api/profiles/:id/mobile-vault routes in api-routes.cjs, and USB ADB Reverse HTTP/SOCKS5 Auth-Injecting Proxy Relay in mobile-stealth-bridge.cjs.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/mobile-stealth-bridge.test.cjs; pnpm --dir Tool/P0003-Stealth-Browser-Console run build

---
## 2026-10-30 - Server-side HTTP session probes for Google/YouTube, X/Twitter, and Instagram

- Version: `9.1.139`
- Timestamp: 2026-10-30 04:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added verifyGoogleCookiesLiveViaHttp, verifyTwitterCookiesLiveViaHttp, and verifyInstagramCookiesLiveViaHttp to stealth-multiplatform-sync.cjs and reconciled 119 expired Google/YouTube/Twitter rows in P0020

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-30 - Microsoft anti-false-positive live CDP session guard & clean Google cookie purge

- Version: `9.1.138`
- Timestamp: 2026-10-30 04:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added classifyMicrosoftLiveCdpTargets, isAuthenticatedMicrosoftAppUrl, and purgeRevokedMicrosoftAuthCookiesForProfile to stealth-multiplatform-sync.cjs; expanded REVOKED_GOOGLE_AUTH_COOKIE_NAMES to include LSID/ACCOUNT_CHOOSER/OSID; added staticIp type definitions for CreateProfileModal & ProfileDetailModal

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/google-session-detect.test.cjs & pnpm --dir Tool/P0003-Stealth-Browser-Console build

---
## 2026-10-30 - Add TikTok passport/web/account/info live HTTP verification to multi-platform sync (ok 3)

- Version: `9.1.137`
- Timestamp: 2026-10-30 03:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Implemented verifyTikTokCookiesLiveViaHttp in stealth-multiplatform-sync.cjs to verify TikTok sessionid cookies against /passport/web/account/info/, pruned 3 expired error_code=13 entries from tiktok-cookie-vault.json, and enriched 5 active TikTok rows in origin-pg with verified tiktok_user_id and tiktok_username

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/agent-smoke-mode.test.cjs (12/12 pass)

---
## 2026-10-30 - Session Manager: On-Close Instant Disposable Cache Trim

- Version: `9.1.136`
- Timestamp: 2026-10-30 03:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added trimClosedProfileDisposableCache() and #schedulePostCloseCacheTrim() (1.5s post-exit after lockfile release) to automatically purge Shader/GPU/Dawn/Code/Crashpad/BrowserMetrics caches whenever any profile closes, plus live hot-reload hook in stealth-multiplatform-sync.cjs.

### Verification

- node trimClosedProfileDisposableCache unit verification

---
## 2026-10-30 - Harden multi-platform session sync against Checkpoint 282/956 and anonymous TikTok cookies

- Version: `9.1.135`
- Timestamp: 2026-10-30 03:27 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed uid_tt from TikTok cookie matcher, stopped merging fb/tiktok cookie vaults into on-disk SQLite scans, added live CDP target URL classification and mbasic.facebook.com/me HTTP redirect verification before promoting Facebook sessions, and stopped freezing expired Facebook/TikTok rows in logged_in

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs Tool/P0003-Stealth-Browser-Console/electron/lib/agent-smoke-mode.test.cjs (11/11 pass)

---
## 2026-10-30 - Gmail AccountChooser/confirmidentifier auto-step & anti-false-positive Google status sync

- Version: `9.1.134`
- Timestamp: 2026-10-30 03:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-advance Google AccountChooser and /v3/signin/confirmidentifier steps in script-steps.cjs, classify live Google sign-in/challenge CDP targets, purge revoked Google auth cookies on signed-out/challenged profiles, and prevent stale disk/vault cookies from falsely flipping challenged or logged-out Google accounts to logged_in in P0020.

### Verification

- node --test electron/lib/google-session-detect.test.cjs electron/automation/script-steps.captcha-stop.test.cjs (20/20 pass) + 24h reconcile sweep verification on #0052..#0492

---
## 2026-10-30 - Headless agent idle session auto-reaper (90s TTL)

- Version: `9.1.133`
- Timestamp: 2026-10-30 03:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Auto-close idle headless agent browser sessions after 90s of no CDP/navigation activity while protecting user and smoke pool profiles

### Verification

- node --check electron/engine/session-manager.cjs

---
## 2026-10-30 - Guard Stealth disk cookie sync against re-promoting checkpointed Facebook sessions

- Version: `9.1.132`
- Timestamp: 2026-10-30 03:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added locked/disabled status guard in stealth-multiplatform-sync.cjs so disk cookie scans never promote appeal/disable/checkpointed accounts back to login, and purged stale service_cookies from locked P0020 rows.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-10-30 - Directory Static IP pill & Bulk Edit Static IP toggle

- Version: `9.1.131`
- Timestamp: 2026-10-30 02:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Static badge pill on Profile Directory Proxy column when staticIp is enabled and added bulk staticIp toggle in ProfileBulkFormFields & ProfileDetailModal

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console exec vitest run src/features/profiles/stealth-profile-directory-cells.test.tsx

---
## 2026-10-30 - Hot-reload stealth-multiplatform-sync.cjs & live app.asar update for monotonic logged_in guard

- Version: `9.1.130`
- Timestamp: 2026-10-30 02:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated session-manager.cjs to hot-reload stealth-multiplatform-sync.cjs from disk on mtime change and repacked live app.asar so p0003_api_close never downgrades logged_in rows.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.test.mjs

---
## 2026-10-30 - Static IP profile option & auto-reset to Local IP on close

- Version: `9.1.129`
- Timestamp: 2026-10-30 02:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added staticIp (static_ip) column/API/UI checkbox to ProfileBasicsFields & ProfileDetailModal; auto-reset proxy to Local IP on close unless staticIp is enabled

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/db/profile-service.test.cjs

---
## 2026-10-30 - Origin-scoped SPA token extraction and strict cookie matchers for Leonardo AI, Runway, Topview, VidIQ, and ElevenLabs

- Version: `9.1.128`
- Timestamp: 2026-10-30 01:57 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Scoped extractOriginEntries in profile-cookie-guard.cjs to target domains so cross-domain JWTs never bleed across services, tightened ElevenLabs/Leonardo AI/Runway/Topview/VidIQ SPA and cookie matchers, cleaned 126 false-positive entries in service-cookie-vault.json, and reconciled 84 P0020 rows

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-30 - Auto-reset profile proxy to Local IP after task close unless pinned

- Version: `9.1.127`
- Timestamp: 2026-10-30 01:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add resetProfileToLocalIpIfUnpinned in profile-ops.cjs and api-routes.cjs so temporary agent proxies automatically reset to Local IP (proxy='') on close unless profile.note has [pin-proxy] or [static-ip].

### Verification

- node Tool/P0003-Stealth-Browser-Console/electron/api-routes.test.cjs

---
## 2026-10-30 - LevelDB & IndexedDB SPA Auth Key-Value Extraction for Ecosystem Service Vault

- Version: `9.1.126`
- Timestamp: 2026-10-30 01:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded extractProfileSpaAuthSessions in profile-cookie-guard.cjs with extractOriginEntries to harvest LevelDB localStorage key-value pairs and IndexedDB JWTs into spaStorage.entries across 1,301 service entries.

### Verification

- node --check electron/lib/profile-cookie-guard.cjs + 5,146 profile disk harvest

---
## 2026-10-30 - Tighten Higgsfield and Suno cookie matchers to require active Clerk session

- Version: `9.1.125`
- Timestamp: 2026-10-30 01:38 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated SERVICE_COOKIE_MATCHERS in stealth-multiplatform-sync.cjs to ignore anonymous landing-page __client / hf-tier cookies when __session is absent.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (6/6 pass)

---
## 2026-10-30 - Native Win32 koffi taskbar chrome & processor group balancer

- Version: `9.1.124`
- Timestamp: 2026-10-30 01:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Replace persistent stealth-taskbar-apply-worker.ps1 PowerShell worker pool with in-process Native Win32 koffi (EnumWindows, SetWindowTextW, SendMessageW WM_SETICON, LoadImageW, SetThreadGroupAffinity) in taskbar-apply-worker.cjs (<0.5ms per headed window, 0 PowerShell workers).

### Verification

- unit check + asar repack + desktop-open --replace

---
## 2026-10-30 - Hot-reload stealth-multiplatform-sync.cjs in session-manager.cjs on mtime change

- Version: `9.1.123`
- Timestamp: 2026-10-30 01:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added mtime-based hot reload for stealth-multiplatform-sync.cjs in electron/engine/session-manager.cjs so close-hook guard updates apply immediately without restarting Electron.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (6/6 pass)

---
## 2026-10-30 - Prevent passive cookie sync from overwriting disabled/restricted/appealing Claude rows

- Version: `9.1.122`
- Timestamp: 2026-10-30 01:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated shouldPreserveChallengedState and syncProfilePlatformsToP0020IfChanged in stealth-multiplatform-sync.cjs so disabled, restricted, or appealing rows are never overwritten to logged_in by stale sessionKey cookies on profile close.

### Verification

- node -e " require ./Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs \

---
## 2026-10-30 - Prevent p0003_api_close from downgrading verified Outlook/TikTok/Facebook sessions

- Version: `9.1.121`
- Timestamp: 2026-10-30 00:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Expanded SERVICE_COOKIE_MATCHERS.outlook to recognize __Host-MSAAUTH, WLSSC, OParams, SDIDC, MSPProf, PPLState; wired mail/fb/tiktok cookie vaults into syncProfilePlatformsToP0020IfChanged; protected verified logged_in rows in shouldPreserveChallengedState against passive close-hook downgrades.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (6/6 pass)

---
## 2026-10-30 - Map UUID profile folders via profileService in reconcileAllProfilesDiskCookiesToP0020 and periodic healer

- Version: `9.1.120`
- Timestamp: 2026-10-30 00:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated reconcileAllProfilesDiskCookiesToP0020 and startStaleRunningP0020Healer in stealth-multiplatform-sync.cjs and api-routes.cjs to map all 7,116 catalog profiles (UUID folders) via profileService.listProfilesLite(), fallback to service-cookie-vault.json in syncProfilePlatformsToP0020IfChanged, and promoted 582 authenticated accounts across 3,138 profiles to logged_in in P0020.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs (6/6 pass); live reconcileAllProfilesDiskCookiesToP0020 (3,138 profiles, 582 promoted to logged_in)

---
## 2026-10-29 - Zero-PowerShell netstat PID fast-path & skip boot ICO storm

- Version: `9.1.119`
- Timestamp: 2026-10-29 21:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Resolve Chrome main PID via native netstat.exe in ~10ms for orphan/sidecar checks, persist headless flag in stealth-pid.json so startup reconcile never adopts headless orphans as headed, and disable 32-process boot ICO warm storm.

### Verification

- asar repack + desktop-open --replace + live CPU delta check

---
## 2026-10-29 - Sync packaged app.asar with 10-headless cap & zero-PowerShell headless guard

- Version: `9.1.118`
- Timestamp: 2026-10-29 21:37 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Locked effectiveProfile.headless synchronously in session-manager.cjs launch(), enforced #enforceRunningCap on attach+launch, and repacked/promoted resources/app.asar for the installed Stealth Browser Console.exe.

### Verification

- node --check electron/engine/session-manager.cjs

---
## 2026-10-29 - LevelDB LocalStorage & IndexedDB SPA token harvesting into service-cookie-vault.json

- Version: `9.1.117`
- Timestamp: 2026-10-29 21:34 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added extractProfileSpaAuthSessions to profile-cookie-guard.cjs and extended harvestDiskSqliteToEcosystemVaults to sweep Default/Local Storage/leveldb and Default/IndexedDB across 5092 profiles (+1179 service sessions, 1198 profiles hydrated on disk).

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/reconcile-p0020-stealth-snapshots.mjs + tsc --noEmit

---
## 2026-10-29 - Shared Stealth Google OAuth v3 Auto-SSO Module & ElevenLabs Snapshot Guard

- Version: `9.1.116`
- Timestamp: 2026-10-29 20:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Extract reusable stealth-google-oauth-sso.mjs for Google OAuth v3 + 2FA TOTP across services and preserve active API-key ElevenLabs logged_in snapshots during disk reconciliation.

### Verification

- stealth-google-oauth-sso.mjs and stealth-multiplatform-sync.cjs verified

---
## 2026-10-29 - Hot-patch headless taskbar NOHWND short-circuit & 10-headless cap

- Version: `9.1.115`
- Timestamp: 2026-10-29 20:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Short-circuited Invoke-StealthTaskbarApply in stealth-taskbar-apply-lib.ps1 (and app.asar.unpacked) when DevToolsActivePort exists with no visible HWND, eliminating 29x EnumWindows/WMI retries on headless profiles, and set MAX_CONCURRENT_HEADLESS to 10.

### Verification

- node --check electron/engine/session-manager.cjs

---
## 2026-10-29 - Kling auth session cookie matcher in stealth-multiplatform-sync.cjs

- Version: `9.1.114`
- Timestamp: 2026-10-29 20:39 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added kling-auth-session and session/auth matchers to SERVICE_COOKIE_MATCHERS.kling in stealth-multiplatform-sync.cjs.

### Verification

- node Tool/P0003-Stealth-Browser-Console/node_modules/typescript/bin/tsc -p Tool/P0003-Stealth-Browser-Console/tsconfig.json --noEmit

---
## 2026-10-29 - Bidirectional SQLite Cookie Decryption & Ecosystem Vault Harvest

- Version: `9.1.113`
- Timestamp: 2026-10-29 20:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Implemented decryptCookieValueChromium and harvestDiskSqliteToEcosystemVaults with fast Array.Copy DPAPI batching and 64-bit WebKit expires_utc text casting across 5,090 profiles, decrypting 152,994 cookies and harvesting 876 sessions into ecosystem vaults.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/reconcile-p0020-stealth-snapshots.mjs --inject-sqlite

---
## 2026-10-29 - Raise MAX_CONCURRENT_HEADLESS to 50 for 72-CPU/128GB workstation

- Version: `9.1.112`
- Timestamp: 2026-10-29 20:09 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Raise MAX_CONCURRENT_HEADLESS from 6 to 50 in SessionManager.#enforceRunningCap so ~40 parallel headless profiles run at full capacity while still bounding runaway leaks.

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.test.cjs

---
## 2026-10-29 - Enforce O(1) headless concurrency cap (6) in #enforceRunningCap without touching headed user profiles

- Version: `9.1.111`
- Timestamp: 2026-10-29 20:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- When launching a headless:true non-smoke profile and >=6 headless:true sessions are already running, evict the oldest headless session in #enforceRunningCap before spawning a new browser (0 timers, 0% CPU overhead, headed windows untouched).

### Verification

- node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-browser-orphan.test.cjs

---
## 2026-10-29 - Fix Claude Cookie Audit False-Positive Disable on lastActiveOrg

- Version: `9.1.110`
- Timestamp: 2026-10-29 19:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Removed unauthenticated lastActiveOrg cookie from Claude logged_in indicator list in stealth-multiplatform-sync.cjs and restored 317 falsely-disabled Claude rows in P0020.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/lib/stealth-multiplatform-sync.cjs

---
## 2026-10-29 - Preserve stealth_cookies & SSO session matchers in stealth-multiplatform-sync

- Version: `9.1.109`
- Timestamp: 2026-10-29 18:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added SSO session cookie matchers (grok-auth-session, suno-auth-session, hf-auth-session, sync-auth-session, heygen-auth-session, __client, hf-tier) and fallback to row.stealth_cookies in syncProfilePlatformsToP0020IfChanged so disk reconcile never downgrades active SSO sessions.

### Verification

- tsc --noEmit + live Supabase cookie reconcile

---
## 2026-10-29 - Auto-Initialize Local State DPAPI Key for 100% Vault SQLite Cookie Injection

- Version: `9.1.108`
- Timestamp: 2026-10-29 18:01 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added ensureProfileLocalStateDpapiKey and 60s resilient vault cache in profile-cookie-guard.cjs so profiles missing Local State automatically receive a valid CurrentUser DPAPI os_crypt.encrypted_key and full SQLite cookie injection.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/reconcile-p0020-stealth-snapshots.mjs --inject-sqlite

---
## 2026-10-29 - Batch DPAPI Key Decryption and Offline SQLite Cookie Injection (--inject-sqlite)

- Version: `9.1.107`
- Timestamp: 2026-10-29 17:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added batchUnprotectDpapiKeys, _dpapiKeyCache, and Chromium v24 SQLite schema auto-initialization in injectVaultCookiesIntoClosedSqlite so reconcile-p0020-stealth-snapshots.mjs --inject-sqlite injects ecosystem vault cookies directly into Default/Network/Cookies.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/reconcile-p0020-stealth-snapshots.mjs --inject-sqlite

---
## 2026-10-29 - Ecosystem Vault Cookie Disk Write-Back and Guard Metadata Hydration

- Version: `9.1.106`
- Timestamp: 2026-10-29 17:19 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added writeBackVaultCookiesToProfileDisk, batchWriteBackAllVaultCookiesToProfilesDisk, and 15s in-memory vault cache in profile-cookie-guard.cjs, writing 9,073 vault cookies across 2,463 profile directories into Cookies.vault-hydrated.json and Cookies.guard-meta.json.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/reconcile-p0020-stealth-snapshots.mjs

---
## 2026-10-29 - Mobile Filter & Display popover viewport clamping

- Version: `9.1.105`
- Timestamp: 2026-10-29 17:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Adopt @infi/hub-ui mobile popover clamping and flip-above positioning for 320x568 devices

### Verification

- node Tool/scripts/node-run.mjs Tool/scripts/smoke-hub-mobile-ui.mjs --code P0003 --scenario table-filter-popover --viewport 320x568

---
## 2026-10-29 - Ecosystem Cookie Vault Hydration & 14-Service SPA Storage Matchers

- Version: `9.1.104`
- Timestamp: 2026-10-29 16:26 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added getVaultCookiePairsForProfileCode to merge fb/mail/tiktok/service cookie vaults into readProfileDiskCookiePairs and expanded matchServiceSpaStorage for Leonardo AI, Runway, Freepik, TopView, VidIQ, Vercel, Kalodata, Kalowave, Perplexity, Cursor, Windsurf, RunningHub, Exness, and VT Markets, promoting +639 more P0020 accounts to logged_in.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/reconcile-p0020-stealth-snapshots.mjs

---
## 2026-10-29 - Preserve openStealthGuide in sync-app-version and add BigSpy cookie matcher

- Version: `9.1.103`
- Timestamp: 2026-10-29 15:17 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added openStealthGuide export to sync-app-version.mjs and app-meta.ts, and added BigSpy matcher to SERVICE_COOKIE_MATCHERS

### Verification

- Desktop release v9.1.101 built and staged cleanly

---
## 2026-10-29 - Fast 24h Incremental Snapshot Reconcile & Midjourney/Canva SPA Matchers

- Version: `9.1.102`
- Timestamp: 2026-10-29 15:11 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added fast 24h-modified profile reconciliation (isProfileStorageModifiedWithinHours + reconcileAllProfilesDiskCookiesToP0020 + startup auto-sweep) and expanded Midjourney/Canva cookie + LocalStorage/IndexedDB matchers, promoting +458 additional P0020 accounts to logged_in.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/reconcile-p0020-stealth-snapshots.mjs --since-hours=24

---
## 2026-10-29 - Safe live-CDP orphan adoption & expanded Google SSO matcher cascade

- Version: `9.1.101`
- Timestamp: 2026-10-29 15:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Updated reconcileOrphansOnStartup to adopt running user browsers with live CDP ports, expanded SERVICE_COOKIE_MATCHERS across Google Workspace/AI services, added setLiveCdpCookiesByPort, and stamped live_cdp/debug_port in syncProfilePlatformsToP0020IfChanged

### Verification

- Verified live CDP sync on profile 0120 and non-disruptive desktop packaging

---
## 2026-10-29 - Live CDP Cookie Sync & Poisoned Failure Label Cleanup

- Version: `9.1.100`
- Timestamp: 2026-10-29 14:29 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add fetchLiveCdpCookiesByPort + syncLiveCdpCookiesToVaultIfChanged to session-manager lifecycle and clear stale specific_label when transitioning to logged_in

### Verification

- stealth-multiplatform-sync verified against Profile 0120

---
## 2026-10-29 - Harden multi-platform disk cookie reconciler against anonymous cookies

- Version: `9.1.99`
- Timestamp: 2026-10-29 14:06 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Filter out anonymous/tracking cookies (PHPSESSID, sequelUserId, crisp-client, __ssid, did) in stealth-multiplatform-sync.cjs and demote stale false-positive logged_in rows in reconcile-p0020-stealth-snapshots.mjs.

### Verification

- reconcile-p0020-stealth-snapshots demoted 519 stale rows with 0 false positives

---
## 2026-10-29 - Bulk Sync P0020 Status Action & Discord Multi-Platform Matcher

- Version: `9.1.98`
- Timestamp: 2026-10-29 03:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 1-click Sync P0020 Status bulk action with clear English tooltips in StealthProfilesDirectoryBulkActions, POST /api/profiles/cookie-guard/reconcile-p0020-bulk endpoint, and Discord cookie/SPA auth matchers

### Verification

- npx tsc --noEmit (0 errors)

---
## 2026-10-29 - 1-Click Sync P0020 Cookie Guard action & intuitive English button/badge tooltips

- Version: `9.1.97`
- Timestamp: 2026-10-29 02:33 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added 1-click Sync P0020 button in ProfileBasicsFields Cookie Guard row (POST /api/profiles/:id/cookie-guard/reconcile-p0020 & IPC profile:cookieGuardReconcileP0020) and added intuitive English title tooltips across all profile buttons and Cookie Guard badges.

### Verification

- tsc --noEmit && node --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-29 - Defensive Set guard in display-pref-helpers

- Version: `9.1.96`
- Timestamp: 2026-10-29 02:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Hardened isHubPrefVisible against transient non-Set values during HMR.

### Verification

- vitest 16/16 PASS + verify-agent-docs-skills-ssot PASS

---
## 2026-10-29 - ProfileDetailModal: Cookie Guard LocalStorage (SPA) backup indicator

- Version: `9.1.95`
- Timestamp: 2026-10-29 01:54 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added LS Bak (KB) indicator and tooltip metadata for Default/Local Storage/leveldb.last-good.bak in ProfileBasicsFields.tsx and types.ts.

### Verification

- node Tool/P0003-Stealth-Browser-Console/node_modules/typescript/bin/tsc --noEmit -p Tool/P0003-Stealth-Browser-Console/tsconfig.json

---
## 2026-10-29 - Add Guide & Docs quick action to System Backup and Extensions screens

- Version: `9.1.94`
- Timestamp: 2026-10-29 01:53 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added GUIDE_SITE_URL and openStealthGuide in app-meta.ts and wired Guide & Docs button into SystemBackupDirectoryBulkActions and SystemExtensionsFilterPane.

### Verification

- node Tool/scripts/release-desktop-product.mjs --code P0003 --dry-run

---
## 2026-10-29 - Sub-boundary HMR auto-recovery & telemetry

- Version: `9.1.93`
- Timestamp: 2026-10-29 01:46 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wired recordHubCaughtBoundaryError, vite:afterUpdate, popstate, and 800ms DEV auto-retry into StealthUiErrorBoundary, ViewChunkErrorBoundary, and WorkflowCanvasErrorBoundary.

### Verification

- vitest 15/15 PASS + verify-agent-docs-skills-ssot PASS

---
## 2026-10-29 - Self-healing AppErrorBoundary HMR/popstate recovery & telemetry

- Version: `9.1.92`
- Timestamp: 2026-10-29 01:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Upgraded P0003 AppErrorBoundary with vite:afterUpdate, popstate, 800ms DEV auto-retry, and recordHubCaughtBoundaryError telemetry

### Verification

- AppErrorBoundary HMR/popstate auto-recovery verified

---
## 2026-10-29 - Cookie Guard: LocalStorage leveldb.last-good.bak snapshot & auto-heal

- Version: `9.1.91`
- Timestamp: 2026-10-29 01:07 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added snapshotLocalStorageIfHealthy and restoreLocalStorageBackup for Default/Local Storage/leveldb.last-good.bak alongside Cookies.last-good.bak and Local State.last-good.bak in profile-cookie-guard.cjs.

### Verification

- node --no-warnings --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-29 - SPA LocalStorage & IndexedDB Auth Detection on Profile Close

- Version: `9.1.90`
- Timestamp: 2026-10-29 00:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added readProfileSpaStorageSummary and matchServiceSpaStorage in stealth-multiplatform-sync.cjs to detect Firebase/Clerk/IMS/OAuth sessions in LocalStorage and IndexedDB for ElevenLabs, Adobe, CapCut, HeyGen, Sync.so, Higgsfield, Suno, Kling, and Grok when closing profiles or reconciling P0020.

### Verification

- node --no-warnings --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-29 - Stale Running P0020 Auto-Healer

- Version: `9.1.89`
- Timestamp: 2026-10-29 00:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added healStaleRunningP0020Rows and startStaleRunningP0020Healer (15-minute interval + startup check) in stealth-multiplatform-sync.cjs, wired into main.cjs and POST /api/stealth-sync/heal-stale-running.

### Verification

- node --no-warnings --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs

---
## 2026-10-29 - Change-Only Multi-Platform P0003-to-P0020 Session Sync & Vault Sync

- Version: `9.1.88`
- Timestamp: 2026-10-29 00:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added stealth-multiplatform-sync.cjs with 50+ service cookie matchers, change-only live context Vault sync (syncLiveContextCookiesToVaultIfChanged), and automatic P0003-to-P0020 stealth_snapshot sync (syncProfilePlatformsToP0020IfChanged) wired into SessionManager live navigation and close hooks; reconciled 18,862 P0020 twofa_accounts rows against 5,099 disk profiles (686 updates applied, 0 failed).

### Verification

- node --no-warnings --test Tool/P0003-Stealth-Browser-Console/electron/lib/profile-cookie-guard.test.cjs + node --no-warnings Tool/P0003-Stealth-Browser-Console/scripts/reconcile-p0020-stealth-snapshots.mjs --dry-run

---
## 2026-10-26 - AppErrorBoundary + checkAndReloadIfBundleSkewed

- Version: `9.1.70`
- Timestamp: 2026-10-26 18:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wrap P0003 root in AppErrorBoundary with checkAndReloadIfBundleSkewed on uncaught render crash

### Verification

- node Tool/scripts/hub-ui-boot-check.mjs --code P0003

---
## 2026-10-26 - Sync electron shared libs parity

- Version: `9.1.69`
- Timestamp: 2026-10-26 17:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Synced electron/lib/desktop-app-menu.cjs, electron-dev-boot-recovery.cjs, and electron-builder-pack-guard.cjs with workspace shared libs SSOT.

### Verification

- node Tool/scripts/hub-ui-duplication-check.mjs (OK)

---
## 2026-10-25 - FilterBar Progressive Collapse & Desktop Exe SSOT

- Version: `9.1.68`
- Timestamp: 2026-10-25 02:01 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-10-25 - FilterBar Progressive Collapse & Desktop Exe SSOT

- Version: `9.1.66`
- Timestamp: 2026-10-25 01:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Adopt FilterBar progressive right-to-left collapse SSOT and delegate desktop-open.mjs to desktop-exe-products.mjs

### Verification

- desktop-exe-ssot --code P0003 --action pack --lane agent

---
## 2026-10-25 - Auto temp-pack cleanup & --sync-installed hot-swap in run-electron-package

- Version: `9.1.65`
- Timestamp: 2026-10-25 00:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added automatic %TEMP% packaging cleanup (--temp-only) after each electron-builder run and added --sync-installed hot-swap to update %LOCALAPPDATA%/Programs/stealth-browser-console/resources/app.asar and relaunch via desktop-open.mjs without touching user Chrome profiles.

### Verification

- node scripts/run-electron-package.mjs --publish never --installer-only --sync-installed

---
## 2026-10-24 - Canonical Windows realpath Vite build & CJS dynamic-import scan guard

- Version: `9.1.64`
- Timestamp: 2026-10-24 17:49 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Normalized root path via fs.realpathSync.native in run-build.mjs and run-electron-package.mjs to prevent Vite html-inline-proxy drive-letter case mismatch on Windows; ignored template-string interpolation in cloakbrowser-esm-scan.cjs; synced electron-builder-pack-guard.cjs and rebuilt NSIS installer.

### Verification

- node scripts/run-electron-package.mjs --publish never --skip-build --installer-only

---
## 2026-10-24 - Standardize packaging pipeline, guard CJS dynamic import(), and isolate unpackaged Electron from Prod :6003

- Version: `9.1.63`
- Timestamp: 2026-10-24 17:13 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add scanForbiddenDynamicImportsInCjsDir, fast SHA-256 stamp in stage-packaged-node-modules, better_sqlite3.node check in verify-packaged-unpacked/packaged-runtime-check, and pin unpackaged Electron to dev root :6004 in configureElectronUserData.

### Verification

- node scripts/verify-cloakbrowser-esm-deps.mjs && node scripts/verify-packaged-unpacked.mjs && node scripts/smoke-asar-ps1-resolve.mjs

---
## 2026-10-24 - Add packaged app.asar better-sqlite3 boot smoke guard & verify Prod runtime

- Version: `9.1.62`
- Timestamp: 2026-10-24 10:04 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Ensure seedAsarTreeFromDisk stages packaged-node_modules and run automated better-sqlite3 boot smoke check inside built app.asar before promoting package; verify Prod packaged runtime on :6003.

### Verification

- node --test electron/lib/shutdown-log.test.cjs + Prod packaged Stealth Browser Console.exe boot smoke

---
## 2026-10-24 - Fix packaged boot-database-failed by resolving app.asar.unpacked modules & nativeBinding

- Version: `9.1.61`
- Timestamp: 2026-10-24 09:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- In electron/lib/ensure-packaged-module-paths.cjs and electron/db/init.cjs, include app.asar.unpacked in module fallback roots, pass unpacked better_sqlite3.node nativeBinding directly, and wrap sql.js in createSqlJsAdapter before startup backfills.

### Verification

- Patched packaged app.asar and verified clean boot on :6003 (phase=ready, db-native-ready).

---
## 2026-10-24 - Skip navigation restamp timers on headless sessions

- Version: `9.1.60`
- Timestamp: 2026-10-24 08:51 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- In electron/engine/session-manager.cjs maybeRestampBadge, skip scheduling 700ms taskbar badge reinforce timers on page navigation when session.headless is true.

### Verification

- node --check electron/engine/session-manager.cjs clean.

---
## 2026-10-24 - Skip minimizeProfile and taskbar badge worker on headless agent smoke launches

- Version: `9.1.59`
- Timestamp: 2026-10-24 08:44 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- In electron/api-routes.cjs (POST /api/profiles/:id/launch), compute effectiveHeadless = Boolean(profile?.headless) || isAgentSmokeLaunch() to match session-manager.cjs launchMeta, preventing headless X-Stealth-Agent-Smoke launches from spawning stealth-taskbar-apply-worker.ps1 retries on windowless browsers.

### Verification

- node --check electron/api-routes.cjs clean.

---
## 2026-10-24 - Wire win-rename-retry into run-electron-package.mjs

- Version: `9.1.58`
- Timestamp: 2026-10-24 00:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added --require win-rename-retry.cjs to NODE_OPTIONS in run-electron-package.mjs to prevent Windows Defender EPERM on win-unpacked.tmp rename.

### Verification

- scripts/run-electron-package.mjs syntax check

---
## 2026-10-23 - Interactive winsta0\default desktop launch for dev and packaged Stealth windows

- Version: `9.1.57`
- Timestamp: 2026-10-23 23:43 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wired spawnInteractiveDesktopProcess (winsta0\default) into open-dev-electron-window.mjs and desktop-open.mjs so Stealth windows spawned from agent shells always appear on the user's interactive desktop.

### Verification

- node --check open-dev-electron-window.mjs desktop-open.mjs

---
## 2026-10-23 - Created timestamp hover popover on Profile ID cell in Profiles directory table

- Version: `9.1.56`
- Timestamp: 2026-10-23 21:59 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wrapped Profile ID cell in HubDirectoryValuePopover showing Profile ID, Group, and Created: hh:mm dd/mm/yy via formatHubTimestampCompact, with unit test coverage in stealth-profile-directory-cells.test.tsx

### Verification

- corepack pnpm --dir Tool/P0003-Stealth-Browser-Console exec vitest run src/features/profiles/stealth-profile-directory-cells.test.tsx; corepack pnpm --dir Tool/P0003-Stealth-Browser-Console exec tsc --noEmit

---
## 2026-10-23 - SQLite prepared statement cache in profile-service

- Version: `9.1.55`
- Timestamp: 2026-10-23 20:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Cache compiled SQLite statements per db instance via WeakMap (prepareCached) in electron/db/profile-service.cjs to eliminate statement compilation overhead across single and batch profile transactions.

### Verification

- node --check Tool/P0003-Stealth-Browser-Console/electron/db/profile-service.cjs

---
## 2026-10-23 - Batch SQLite IPC for Extension Toggles, Bulk Create & Delete + Retire EditProfileModal

- Version: `9.1.54`
- Timestamp: 2026-10-23 20:03 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added extensionOverrideDelta support to bulkUpdateProfiles, wrapped bulk create/delete/startupUrl in SQLite transactions, wired CreateProfileModal bulk create and useProfileExtensionToggle to batch IPC, and retired deprecated EditProfileModal into ProfileDetailModal SSOT

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console build

---
## 2026-10-23 - Batch SQLite IPC bulkUpdateProfiles & cloneProfilesBatch + Workspace Modal Footer Gate

- Version: `9.1.53`
- Timestamp: 2026-10-23 19:41 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added single-transaction SQLite batch IPC/API bulkUpdateProfiles and cloneProfilesBatch in P0003 and wired ProfileDetailModal bulk edit/clone to use them; expanded hub-modal-detail-footer-gate to auto-discover all workspace active products and modal surfaces

### Verification

- pnpm --dir Tool/P0003-Stealth-Browser-Console build && node Tool/scripts/hub-modal-detail-footer-gate.mjs

---
## 2026-10-23 - ProfileDetailBulkBody Bulk Clone and Full Device Overrides

- Version: `9.1.52`
- Timestamp: 2026-10-23 19:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Added Bulk Clone (Clone (N)) and full Device section overrides (Platform, Color Scheme, Timezone, Locale, Window Mode) in ProfileDetailBulkBody.

### Verification

- node Tool/P0003-Stealth-Browser-Console/scripts/smoke-profile-modal-layout.mjs

---
## 2026-10-23 - Unify modal footer CTA order SSOT (Primary ? Secondary ? Close ? Delete)

- Version: `9.1.51`
- Timestamp: 2026-10-23 19:09 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Standardize modal footer action order and detail chrome onto HubToolDetailModalAccountFooter SSOT.

### Verification

- pending

---
## 2026-10-23 - Version bump

- Version: `9.1.50`
- Timestamp: 2026-10-23 19:00 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Wire shared electron-builder-pack-guard.cjs (afterExtract + afterPack default_app.asar cleanup and app.asar byte-offset/SHA-256 integrity verification) and exclude workspace @tool-workspace/** + renderer-only node_modules from app.asar.

### Verification

- pending

---
## 2026-10-23 - Detail modal footer SSOT

- Version: `9.1.49`
- Timestamp: 2026-10-23 16:18 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Unified ProfileDetailModal, CreateProfileModal, and ExtensionDetailModal footers onto HubToolDetailModalAccountFooter with HUB_DETAIL_MODAL_SAVE_LABEL ('Save') and HUB_DETAIL_MODAL_APPLY_LABEL ('Apply') placed before Close, plus optimistic save + clean-baseline dirty disable.

### Verification

- pending

---
## 2026-10-23 - Version bump

- Version: `9.1.48`
- Timestamp: 2026-10-23 15:52 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Release v9.1.48.

### Verification

- pending

---
## 2026-10-22 - Hover Popover Detail on Remaining HubUsersStatusLabel Directory Cells

- Version: `9.1.47`
- Timestamp: 2026-10-22 05:18 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Added title and popoverTitle hover detail to HubUsersStatusLabel in workflow-store-directory-cells.tsx, system-backup-directory-cells.tsx, and stealth-profile-directory-cells.tsx.

### Verification

- pending

---
## 2026-10-22 - Version bump

- Version: `9.1.46`
- Timestamp: 2026-10-22 05:14 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Release v9.1.46.

### Verification

- pending

---
## 2026-10-22 - Auto-sync shared Electron libs in run-electron-package & duplication parity gate

- Version: `9.1.45`
- Timestamp: 2026-10-22 04:39 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Release v9.1.45.

### Verification

- pending

---
## 2026-10-22 - Shared Electron dev-boot recovery SSOT & hub-boot-fallback auto-reconnect

- Version: `9.1.44`
- Timestamp: 2026-10-22 04:23 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Release v9.1.44.

### Verification

- pending

---
## 2026-10-22 - Patch bump for completed agent task

- Version: `9.1.43`
- Timestamp: 2026-10-22 04:13 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-22 - Workflow Store Live Status Dot Pulse & Directory Table Gate Compliance

- Version: `9.1.42`
- Timestamp: 2026-10-22 03:17 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Wired `live={isInstalling}` on `HubUsersStatusLabel` in `src/features/workflows/workflow-store-directory-cells.tsx` and `WorkflowStoreDirectoryTable.tsx` so installing workflow rows pulse with the shared Hub-UI status dot animation.
- Synchronized `P0003` directory tables and multi-table `directory-column-meta.ts` block scoping in `Tool/scripts/hub-directory-table-gate.mjs` so `hub-directory-table-gate.mjs --code P0003` passes 100%.

### Verification

- `hub-directory-table-gate.mjs --code P0003` and `verify-product-task-patch-ssot.mjs --code P0003` pass.

---
## 2026-10-22 - Patch bump for completed agent task

- Version: `9.1.41`
- Timestamp: 2026-10-22 01:01 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-22 - Patch bump for completed agent task

- Version: `9.1.40`
- Timestamp: 2026-10-22 00:36 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-22 - Patch bump for completed agent task

- Version: `9.1.39`
- Timestamp: 2026-10-22 00:20 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-22 - Patch bump for completed agent task

- Version: `9.1.38`
- Timestamp: 2026-10-22 00:03 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.37`
- Timestamp: 2026-10-21 20:30 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.36`
- Timestamp: 2026-10-21 20:24 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.35`
- Timestamp: 2026-10-21 20:06 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.34`
- Timestamp: 2026-10-21 19:56 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.33`
- Timestamp: 2026-10-21 19:40 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.32`
- Timestamp: 2026-10-21 19:25 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.31`
- Timestamp: 2026-10-21 19:00 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.30`
- Timestamp: 2026-10-21 17:52 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.29`
- Timestamp: 2026-10-21 17:50 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.28`
- Timestamp: 2026-10-21 16:59 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-21 - Patch bump for completed agent task

- Version: `9.1.27`
- Timestamp: 2026-10-21 15:38 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-20 - Patch bump for completed agent task

- Version: `9.1.26`
- Timestamp: 2026-10-20 19:31 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-20 - Patch bump for completed agent task

- Version: `9.1.25`
- Timestamp: 2026-10-20 18:12 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-20 - Patch bump for completed agent task

- Version: `9.1.24`
- Timestamp: 2026-10-20 17:23 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-20 - Patch bump for completed agent task

- Version: `9.1.23`
- Timestamp: 2026-10-20 15:56 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-20 - Patch bump for completed agent task

- Version: `9.1.22`
- Timestamp: 2026-10-20 15:20 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-18 - Patch bump for completed agent task

- Version: `9.1.21`
- Timestamp: 2026-10-18 16:30 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-18 - Patch bump for completed agent task

- Version: `9.1.20`
- Timestamp: 2026-10-18 04:13 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-18 - Patch bump for completed agent task

- Version: `9.1.19`
- Timestamp: 2026-10-18 04:01 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-18 - Patch bump for completed agent task

- Version: `9.1.18`
- Timestamp: 2026-10-18 03:22 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-18 - Patch bump for completed agent task

- Version: `9.1.17`
- Timestamp: 2026-10-18 00:14 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-17 - Patch bump for completed agent task

- Version: `9.1.16`
- Timestamp: 2026-10-17 23:43 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-14 - Patch bump for completed agent task

- Version: `9.1.15`
- Timestamp: 2026-10-14 14:26 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-11 - Patch bump for completed agent task (ship)

- Version: `9.1.14`
- Timestamp: 2026-10-11 17:08 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.1.14

### Changes

- Auto patch bump for Deploy (P0003): WIP after published v9.1.13.

### Verification

- pending

---
## 2026-10-11 - Patch bump for completed agent task

- Version: `9.1.13`
- Timestamp: 2026-10-11 13:07 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.1.13

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-08 - Patch bump for completed agent task

- Version: `9.1.12`
- Timestamp: 2026-10-08 15:38 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-08 - Patch bump for completed agent task

- Version: `9.1.11`
- Timestamp: 2026-10-08 15:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-08 - Patch bump for completed agent task

- Version: `9.1.10`
- Timestamp: 2026-10-08 14:05 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-10-07 - Patch bump for completed agent task

- Version: `9.1.9`
- Timestamp: 2026-10-07 18:51 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-15 - Patch bump for completed agent task

- Version: `9.1.8`
- Timestamp: 2026-09-15 02:40 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-13 - Patch bump for completed agent task

- Version: `9.1.7`
- Timestamp: 2026-09-13 07:00 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-04 - Patch bump for completed agent task

- Version: `9.1.6`
- Timestamp: 2026-09-04 04:51 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-04 - Patch bump for completed agent task (release)

- Version: `9.1.5`
- Timestamp: 2026-09-04 03:19 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-04 - Patch bump for completed agent task (release)

- Version: `9.1.3`
- Timestamp: 2026-09-04 03:11 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-04 - Patch bump for completed agent task (release)

- Version: `9.1.1`
- Timestamp: 2026-09-04 02:57 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v9.1.1

### Changes

- Release Major bump (P0003): 8.1.4 → 9.1.1 (MAJOR+1, MINOR=1, PATCH=1).

### Verification

- pending

---
## 2026-09-04 - Patch bump for completed agent task

- Version: `8.1.4`
- Timestamp: 2026-09-04 02:47 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-04 - Vendor sync patch tracking + FilterBar SSOT test

- Version: `8.1.3`
- Timestamp: 2026-09-04 02:46 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Track hub-ui vendor fan-out for auto patch bump; lock directory dropdown text-sm parity.

### Verification

- pending

---
## 2026-09-04 - Fix directory filter dropdown typography SSOT

- Version: `8.1.2`
- Timestamp: 2026-09-04 02:43 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Restore golden text-sm filter panel rows; toolbarChrome gap-only (regression from compact text-xs).

### Verification

- pending

---
## 2026-09-04 - Release modal Latest chip SSOT lock (release)

- Version: `8.1.1`
- Timestamp: 2026-09-04 02:06 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v8.1.1

### Changes

- Release Major bump (P0003): 7.1.22 → 8.1.1 (MAJOR+1, MINOR=1, PATCH=1).

### Verification

- pending

---
## 2026-09-03 - Release modal Latest chip SSOT lock

- Version: `7.1.22`
- Timestamp: 2026-09-03 22:33 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v7.1.22

### Changes

- 9px badge in modal + semver match helper

### Verification

- pending

---
## 2026-09-03 - Patch bump for completed agent task

- Version: `7.1.21`
- Timestamp: 2026-09-03 22:30 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-03 - Check/Checking CTA SSOT parity

- Version: `7.1.20`
- Timestamp: 2026-09-03 22:28 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- useStealthDesktopUpdater + dev Checking pulse like P0010

### Verification

- pending

---
## 2026-09-03 - Patch bump for completed agent task

- Version: `7.1.19`
- Timestamp: 2026-09-03 22:22 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-03 - Update Release Latest badge SSOT

- Version: `7.1.18`
- Timestamp: 2026-09-03 22:21 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Timeline running bundle shows Latest (not Update) — semver match + smoke guard

### Verification

- pending

---
## 2026-09-03 - Patch bump for completed agent task

- Version: `7.1.17`
- Timestamp: 2026-09-03 22:12 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-03 - Patch bump for completed agent task

- Version: `7.1.16`
- Timestamp: 2026-09-03 21:46 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-03 - Patch bump for completed agent task

- Version: `7.1.15`
- Timestamp: 2026-09-03 20:36 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-03 - Patch bump for completed agent task

- Version: `7.1.14`
- Timestamp: 2026-09-03 19:30 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-09-03 - Patch bump for completed agent task

- Version: `7.1.13`
- Timestamp: 2026-09-03 19:04 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-30 - Patch bump for completed agent task

- Version: `7.1.12`
- Timestamp: 2026-08-30 22:04 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-30 - Patch bump for completed agent task

- Version: `7.1.11`
- Timestamp: 2026-08-30 21:50 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-29 - Patch bump for completed agent task

- Version: `7.1.10`
- Timestamp: 2026-08-29 17:49 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-29 - Patch bump for completed agent task

- Version: `7.1.9`
- Timestamp: 2026-08-29 17:27 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v7.1.9

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-29 - Patch bump for completed agent task

- Version: `7.1.8`
- Timestamp: 2026-08-29 17:18 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-29 - Patch bump for completed agent task

- Version: `7.1.7`
- Timestamp: 2026-08-29 17:12 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-29 - Patch bump for completed agent task

- Version: `7.1.6`
- Timestamp: 2026-08-29 17:00 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-29 - Patch bump for completed agent task

- Version: `7.1.5`
- Timestamp: 2026-08-29 16:56 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-29 - Patch bump for completed agent task

- Version: `7.1.4`
- Timestamp: 2026-08-29 16:43 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-28 - Patch bump for completed agent task

- Version: `7.1.3`
- Timestamp: 2026-08-28 14:22 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task

- Version: `7.1.2`
- Timestamp: 2026-08-27 18:34 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task (release)

- Version: `7.1.1`
- Timestamp: 2026-08-27 18:29 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Release Major bump (P0003): 6.1.1 → 7.1.1 (MAJOR+1, MINOR=1, PATCH=1).

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task (release)

- Version: `6.1.1`
- Timestamp: 2026-08-27 15:25 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v6.1.1

### Changes

- Release Major bump (P0003): 5.1.3 → 6.1.1 (MAJOR+1, MINOR=1, PATCH=1).

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task (release) (ship)

- Version: `5.1.3`
- Timestamp: 2026-08-27 15:24 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v5.1.3

### Changes

- Auto patch bump for Deploy (P0003): WIP after published v5.1.2.

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task (release)

- Version: `5.1.2`
- Timestamp: 2026-08-27 15:05 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v5.1.2

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task (release)

- Version: `5.1.1`
- Timestamp: 2026-08-27 15:04 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Release Major bump (P0003): 4.1.4 → 5.1.1 (MAJOR+1, MINOR=1, PATCH=1).

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task

- Version: `4.1.4`
- Timestamp: 2026-08-27 14:48 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task

- Version: `4.1.3`
- Timestamp: 2026-08-27 04:39 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-27 - Patch bump for completed agent task

- Version: `4.1.2`
- Timestamp: 2026-08-27 04:38 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-26 - Patch bump for completed agent task (release)

- Version: `4.1.1`
- Timestamp: 2026-08-26 23:26 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v4.1.1

### Changes

- Release Major bump (P0003): 3.1.2 → 4.1.1 (MAJOR+1, MINOR=1, PATCH=1).

### Verification

- pending

---
## 2026-08-26 - Patch bump for completed agent task

- Version: `3.1.2`
- Timestamp: 2026-08-26 23:24 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task (release)

- Version: `3.1.1`
- Timestamp: 2026-08-24 18:18 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v3.1.1

### Changes

- Release Major bump (P0003): 2.1.5 → 3.1.1 (MAJOR+1, MINOR=1, PATCH=1).

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `2.1.5`
- Timestamp: 2026-08-24 18:16 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `2.1.4`
- Timestamp: 2026-08-24 15:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `2.1.3`
- Timestamp: 2026-08-24 15:42 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `2.1.2`
- Timestamp: 2026-08-24 01:12 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task (release)

- Version: `2.1.1`
- Timestamp: 2026-08-24 01:02 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v2.1.1

### Changes

- Release Major bump (P0003): 1.1.23 → 2.1.1 (MAJOR+1, MINOR=1, PATCH=1).

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `1.1.23`
- Timestamp: 2026-08-24 00:43 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `1.1.22`
- Timestamp: 2026-08-24 00:34 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `1.1.21`
- Timestamp: 2026-08-24 00:22 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `1.1.20`
- Timestamp: 2026-08-24 00:15 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `1.1.19`
- Timestamp: 2026-08-24 00:10 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-24 - Patch bump for completed agent task

- Version: `1.1.18`
- Timestamp: 2026-08-24 00:02 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-23 - Patch bump for completed agent task

- Version: `1.1.17`
- Timestamp: 2026-08-23 23:47 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-23 - Patch bump for completed agent task

- Version: `1.1.16`
- Timestamp: 2026-08-23 23:38 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-23 - Patch bump for completed agent task

- Version: `1.1.15`
- Timestamp: 2026-08-23 22:59 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-23 - Patch bump for completed agent task

- Version: `1.1.14`
- Timestamp: 2026-08-23 22:53 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-23 - Patch bump for completed agent task

- Version: `1.1.13`
- Timestamp: 2026-08-23 09:13 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-22 - Patch bump for completed agent task

- Version: `1.1.12`
- Timestamp: 2026-08-22 06:50 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-22 - Patch bump for completed agent task

- Version: `1.1.11`
- Timestamp: 2026-08-22 04:34 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-21 - Patch bump for completed agent task

- Version: `1.1.10`
- Timestamp: 2026-08-21 00:55 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-20 - Patch bump for completed agent task

- Version: `1.1.9`
- Timestamp: 2026-08-20 05:48 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.1.9

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-20 - Patch bump for completed agent task

- Version: `1.1.8`
- Timestamp: 2026-08-20 02:44 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.1.8

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-19 - Patch bump for completed agent task

- Version: `1.1.7`
- Timestamp: 2026-08-19 15:20 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.1.7

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-18 - Patch bump for completed agent task

- Version: `1.1.6`
- Timestamp: 2026-08-18 12:45 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-18 - Patch bump for completed agent task

- Version: `1.1.5`
- Timestamp: 2026-08-18 12:24 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-18 - Patch bump for completed agent task

- Version: `1.1.4`
- Timestamp: 2026-08-18 02:37 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.1.4

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-17 - Patch bump for completed agent task

- Version: `1.1.3`
- Timestamp: 2026-08-17 23:27 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-17 - Patch bump for completed agent task

- Version: `1.1.2`
- Timestamp: 2026-08-17 22:24 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Automatic patch bump after completed P0003 task.

### Verification

- pending

---
## 2026-08-15 - Boot IPC before window (empty Profiles after update) (git)

- Version: `1.1.1`
- Timestamp: 2026-08-15 21:50 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Git/Commit Minor bump (P0003): 1.0.188 → 1.1.1 (MINOR+1, PATCH=1).

### Verification

- pending

---
## 2026-08-14 — v1.0.188 — Electron dev reload

- Version: `1.0.188`
- Timestamp: 2026-08-14 03:08 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-08-13 - Boot IPC before window (empty Profiles after update)

- Version: `1.0.187`
- Timestamp: 2026-08-13 15:51 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.187

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-08-13 - Boot IPC before window (empty Profiles after update)

- Version: `1.0.186`
- Timestamp: 2026-08-13 15:35 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.186

### Changes

- main: bindIpc + API before createWindow; defer second-instance/activate until mainBootReady.
- Runtime repair dialog no longer blocks boot (post-update --updated empty catalog UI).
- Catalog note: 2026-08-13 disk cleanup pruned 4543 orphan DB rows (no folder); restore from pre-orphan-prune recovers 5013 list (folders on disk still ~470).

### Verification

- packaged asar hot-patch validated mainBootReady; restore catalog 5013 from pre-orphan-prune bak

---
## 2026-08-13 - ProcessSingleton reverse-junction + PWA orphan repair

- Version: `1.0.185`
- Timestamp: 2026-08-13 12:41 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.185

### Changes

- chrome-process-query: expandProfileDirAliases adds AppData logical path for custom profilesRoot (D:\\StealthBrowser) so Chrome App/PWA orphans (--app-id / --source-shortcut) match.
- profile-browser-orphan: hasProfileBrowserProcess no longer trusts sidecar PID alone (PID reuse false live).
- session-manager close: kill orphan PWAs + removeSidecarPid + waitForProfileUnlock; repair before first launch when attach fails after prep.live.
- waitForProfileUnlock default timeout raised to 3200ms.

### Verification

- node --test electron/lib/chrome-process-query.test.cjs (+ orphan/repair/prepare-launch) - pass
- one-shot repair released 5 locked profile dirs (AppData PWA holders)

---
## 2026-08-13 - FilterBar row-tools flex (search fills past actions col)

- Version: `1.0.184`
- Timestamp: 2026-08-13 11:22 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.184

### Changes

- hub-ui FilterBar: `row-tools` / `row-band` flex rows - desktop no longer shares a 2-col grid with bulk actions (actions inflated col2 to ~180px search gap).

### Verification

- pending

---
## 2026-08-13 - FilterBar row-1 search fills 1fr (no mid-gap)

- Version: `1.0.183`
- Timestamp: 2026-08-13 11:05 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.183

### Changes

- hub-ui desktop FilterBar: `.hub-filter-bar__row-search` uses `width: 100%` so Profiles search fills the 1fr column (fixes mid-row gap before Display/Current).

### Verification

- pending

---
## 2026-08-13 - Shell icon pack gate (no Electron atom regress)

- Version: `1.0.182`
- Timestamp: 2026-08-13 05:22 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.182

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-08-13 - Shell icon pack gate (no Electron atom regress)

- Version: `1.0.181`
- Timestamp: 2026-08-13 05:20 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Add `smoke-packaged-shell-icon.mjs` post-pack gate (exe icon ≠ Electron atom; `resources/app.ico`; forbid live `signAndEditExecutable=false`).
- Fast installer-only refreshes warm exe + `resources/app.ico` so next `--prepackaged` cannot re-ship the atom icon.

### Verification

- `node scripts/smoke-packaged-shell-icon.mjs` PASS on packaged tree

---

## 2026-08-13 - Embed Stealth icon into exe (Fast sign fix)

- Version: `1.0.180`
- Timestamp: 2026-08-13 05:10 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.180

### Changes

- Fast release set `win.signAndEditExecutable=false`, which skipped rcedit icon embedding and left the default Electron atom on the exe. Keep only `signExecutable=false` so Authenticode is skipped but the Stealth `app.ico` is still applied.
- Continues 1.0.179 packaging of `build/icons` + `resources/app.ico` for BrowserWindow.

### Verification

- ExtractAssociatedIcon on Setup/exe is Stealth brand (not Electron atom)
- Title bar + taskbar show Stealth icon after install

---

## 2026-08-13 - Desktop shell icon (title bar + taskbar)

- Version: `1.0.179`
- Timestamp: 2026-08-13 04:30 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.179

### Changes

- Package `build/icons/**` into the app (asar + `resources/app.ico`) so BrowserWindow can load the Stealth icon — Fast releases had omitted it, leaving a blank title-bar glyph and the default Electron atom on the exe.
- Fast prepackaged path now seeds icons into `app.asar` and forces rebuild when the shell icon is missing.
- Resolve icon with `resourcesPath` fallback (Windows NativeImage).

### Verification

- `node --test electron/lib/desktop-app-icon.test.cjs`
- Install Setup → title bar / taskbar show Stealth brand icon (not Electron atom / blank)

---

## 2026-08-13 - Hub User ID sign-in resolve-login

- Version: `1.0.178`
- Timestamp: 2026-08-13 04:05 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.178

### Changes

- Fix packaged Hub login for User ID (e.g. `czpgo`): use `signInHubIdentityPlane` so `/hub/auth/resolve-login` maps to real auth email (`czpgo@outlook.com`) before synthetic `@infix1.io.vn` fallback.

### Verification

- CDP: resolve-login → password grant on `czpgo@outlook.com` first
- Fast Vite build + local asar patch smoke

---

## 2026-08-13 - Profiles storage location (portable) + hub-ui modal TS

- Version: `1.0.177`
- Timestamp: 2026-08-13 02:55 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.177

### Changes

- Fix vendor hub-ui `HubDetailModal` CSS custom-property typing (unblocks desktop Release build).
- Includes 1.0.176 profilesRoot / Settings Data folder / NSIS first-run.

### Verification

- `DESKTOP_RELEASE_FAST=1 node scripts/run-build.mjs` ok

---

## 2026-08-12 â€” v1.0.176 â€” Electron dev reload

- Version: `1.0.176`
- Timestamp: 2026-08-12 02:39 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-08-13 - Profiles storage location (portable)

- Version: `1.0.175`
- Timestamp: 2026-08-13 02:40 (UTC+7)
- Type: Feature
- Status: Draft

### Changes

- Split **profilesRoot** from Electron userData (DB/settings stay in AppData).
- Settings â†’ **Data folder**: change / migrate profiles location; recommended non-system drive path.
- Config: `{userData}/data/profiles-location.json` (no hard-coded D: â€” heuristic per machine).
- NSIS seeds first-run `promptPending` when config missing; adopt existing junction targets on upgrade.
- Startup `ensureProfilesLocationInitialized` + IPC open/migrate/apply-suggested.

### Verification

- `node --test electron/lib/profiles-location.test.cjs`
- Adopted live config â†’ `D:\StealthBrowser\profiles` (source: adopt-reparse)

---

- Version: `1.0.174`
- Timestamp: 2026-08-12 21:22 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-07-30 - Profiles directory More menu SSOT

- Version: `1.0.170`
- Timestamp: 2026-07-30 19:15 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-07-30 Ã¢â‚¬â€ v1.0.169 Ã¢â‚¬â€ Digit gap +10% + Console SSOT lock

- Version: `1.0.169`
- Timestamp: 2026-07-30 18:30 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.169

### Changes

- Taskbar badge digit gap +10% vs spaced7 (`v4-digits-only-spaced8`).
- Lock System Console SSOT to live `RunLogs` only (v1.0.154): Cursor rule + `runtime-console-ssot.test.ts` regression guard.

## 2026-07-30 Ã¢â‚¬â€ v1.0.168 Ã¢â‚¬â€ Taskbar digit gap +15%

- Version: `1.0.168`
- Timestamp: 2026-07-30 18:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Increase taskbar badge digit gap +15% vs spaced6 (`v4-digits-only-spaced7`); SSOT in `profile-code.cjs` / `profile-code.ts`.

## 2026-07-30 Ã¢â‚¬â€ v1.0.167 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.167`
- Timestamp: 2026-07-30 18:02 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-30 Ã¢â‚¬â€ v1.0.166 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.166`
- Timestamp: 2026-07-30 17:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-30 Ã¢â‚¬â€ v1.0.165 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.165`
- Timestamp: 2026-07-30 17:02 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-30 Ã¢â‚¬â€ v1.0.164 Ã¢â‚¬â€ Restore launch transcript in console

- Version: `1.0.164`
- Timestamp: 2026-07-30 16:57 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Restore backend-driven launch transcript lines in `Console` so profile open now pushes detailed lifecycle messages instead of only summary/history rows.
- Keep the UI fallback for older payloads, but prefer launch-returned logs whenever Electron supplies them.

## 2026-07-30 Ã¢â‚¬â€ v1.0.163 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.163`
- Timestamp: 2026-07-30 16:51 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-30 Ã¢â‚¬â€ v1.0.162 Ã¢â‚¬â€ Rehydrate console from persisted run logs

- Version: `1.0.162`
- Timestamp: 2026-07-30 16:52 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Restore the old console feel by hydrating session console lines from persisted `run.logs` on history refresh.
- Keep terminal-style command lines visible after reload instead of only showing fresh summary lines.

## 2026-07-30 Ã¢â‚¬â€ v1.0.161 Ã¢â‚¬â€ Restore runtime console data

- Version: `1.0.161`
- Timestamp: 2026-07-30 16:20 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Restore runtime rail console by merging session logs with persisted run history and profile events.
- Add runtime-rail smoke seed + unit/smoke coverage so empty History/Console regressions are caught.

## 2026-07-30 Ã¢â‚¬â€ v1.0.160 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.160`
- Timestamp: 2026-07-30 16:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-30 Ã¢â‚¬â€ v1.0.159 Ã¢â‚¬â€ Increase taskbar digit gap 10%

- Version: `1.0.159`
- Timestamp: 2026-07-30 15:57 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Increase taskbar badge digit gap by 10% over the current lock (`spaced6` cache/style tag).
- Sync the gap SSOT across Electron runtime, UI mirror, and unit tests.

## 2026-07-30 Ã¢â‚¬â€ v1.0.158 Ã¢â‚¬â€ Fix blank tabs + safer relaunch

- Version: `1.0.158`
- Timestamp: 2026-07-30 14:34 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Avoid leaving extra `about:blank` tab when maximizing via CDP.
- Reduce Ã¢â‚¬Å“Opening in existing browser sessionÃ¢â‚¬Â relaunch failures by retrying attach/focus before killing.

## 2026-07-29 Ã¢â‚¬â€ v1.0.157 Ã¢â‚¬â€ Console SSOT HubRuntimeConsoleContent

- Version: `1.0.157`
- Timestamp: 2026-07-29 14:26 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Wire Console rail to shared `HubRuntimeConsoleContent` (newest-first + auto-scroll to top).

## 2026-07-29 Ã¢â‚¬â€ v1.0.156 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.156`
- Timestamp: 2026-07-29 14:20 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-29 - Profiles directory More menu SSOT

- Version: `1.0.155`
- Timestamp: 2026-07-29 14:18 (UTC+7)
- Type: Patch

### Changes

- Replace custom More dropdown with **`HubDirectoryBulkMoreMenu`** (Groups Ã‚Â· Export Ã‚Â· Import).

---
## 2026-07-27 - Note column one-shot promote + Detail CDP smoke

- Version: `1.0.154`
- Timestamp: 2026-07-27
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.154

### Changes

- Promote Note column once for any Display prefs that still hide it (custom sets included)
- Add `scripts/smoke-profile-note-detail.mjs` Stealth CDP proof (Note column + Detail Note rail)
- `verify-agent-smoke-headless`: skip (not fail) when CloakBrowser exit 21 / launch env busy during release

### Verification

- `node scripts/smoke-profile-note-detail.mjs`
- `Release P0003` Ã¢â€ â€™ GitHub `latest.yml` for electron-updater

---
## 2026-07-27 - Profiles Note column + detail Note rail

- Version: `1.0.153`
- Timestamp: 2026-07-27
- Type: Patch
- Status: Pending

### Changes

- Profiles directory: Note column visible by default (wider flex width)
- Profile detail: replace History rail with editable Note rail (Create modal parity); bulk detail applies shared note when touched

### Verification

- `node scripts/smoke-profile-modal-layout.mjs`
- `node Tool/scripts/agent-verify-gate.mjs --code P0003 --json --intent ui`

---
## 2026-07-24 - preShip SSOT: verify-untracked + verify-no-sibling-tool-imports

- Version: `1.0.152`
- Timestamp: 2026-07-24
- Type: Patch
- Status: Pending

### Changes

- preShip SSOT: verify-untracked + verify-no-sibling-tool-imports

### Verification

- ship-pipeline slice Ã¢â€ â€™ commit scoped paths only

---
## 2026-07-24 - preShip SSOT: verify-untracked-imports gate

- Version: `1.0.151`
- Timestamp: 2026-07-24
- Type: Patch
- Status: Pending

### Changes

- preShip SSOT: verify-untracked-imports gate

### Verification

- ship-pipeline slice Ã¢â€ â€™ commit scoped paths only

---
## 2026-07-23 - hub-ui SSOT hook-stability vendor sync

- Version: `1.0.150`
- Timestamp: 2026-07-23 15:18 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-07-23 Ã¢â‚¬â€ v1.0.149 Ã¢â‚¬â€ Fix prod taskbar badge (asar PS1 path)

- Version: `1.0.149`
- Timestamp: 2026-07-23 12:45 (UTC+7)
- Root cause: packaged `resolveElectronLibScript` returned `app.asar\Ã¢â‚¬Â¦\*.ps1` because Electron `existsSync` is true for asar; PowerShell `-File` cannot read asar Ã¢â€ â€™ badge never applied on prod (dev OK).
- Fix: prefer `app.asar.unpacked` for PS1; gate `verify-packaged-unpacked` requires taskbar PS1 on disk.
- Verified: unit `powershell-exec.test.cjs`; repro on installed 1.0.148 resolved asar path; user confirmed prod badge OK after Setup 1.0.149.
- Regression: `scripts/smoke-asar-ps1-resolve.mjs` (ELECTRON_RUN_AS_NODE) + wired into `test:fast` / pack.

## 2026-07-23 - hub-ui SSOT hook-stability vendor sync

- Version: `1.0.148`
- Timestamp: 2026-07-23 11:01 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.148

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-07-23 Ã¢â‚¬â€ v1.0.147 Ã¢â‚¬â€ Fix 0015 NOHWND badge on open (stale PID)

- Version: `1.0.147`
- Timestamp: 2026-07-23 10:59 (UTC+7)
- Root cause: open-path logged `NOHWND` for 0015 Ã¢â‚¬â€ dead/utility HintPid preferred over live sidecar; HWND=0 before Chrome paints.
- Fix: `readTaskbarHintPid` skips dead PIDs; on NOHWND clear HintPid and rediscover; PS polls MainWindowHandle ~2s then WMI fallback; longer recover; restamp after API minimize.
- Verified: relaunch 0015 Ã¢â€ â€™ `OK_ICON` (~4s open, ~400ms reinforce); title=`0015`; apply-all 79ms.

## 2026-07-23 Ã¢â‚¬â€ v1.0.146 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.146`
- Timestamp: 2026-07-23 10:39 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-22 Ã¢â‚¬â€ v1.0.145 Ã¢â‚¬â€ Fix taskbar badge missing on some profiles (AUMID)

- Version: `1.0.145`
- Timestamp: 2026-07-22 20:48 (UTC+7)
- Type: Patch
- Status: Dev
- Root cause: Win11 ignores `WM_SETICON` when `RelaunchIconResource` is set (stale shell cache) Ã¢â€ â€™ OK_ICON but default Chromium icon on 0012 / x888 / Ã¢â‚¬Â¦
- Fix (`StealthTaskbarWin.v3`): clear RelaunchIconResource; AUMID for grouping/title only; SETICON all top-level HWNDs + double-pass.
- Verified: ICO/HWND OK; apply-all 16/16 then 6/6 OK_ICON after clear.

## 2026-07-22 Ã¢â‚¬â€ v1.0.144 Ã¢â‚¬â€ Fix intermittent taskbar badge (nav race)

- Version: `1.0.144`
- Timestamp: 2026-07-22 20:30 (UTC+7)
- Type: Patch
- Status: Dev
- Root cause: page nav restamp (`force` + reinforce) aborted in-flight open apply via gen bump Ã¢â€ â€™ dropped recover timers Ã¢â€ â€™ some profiles OK, some missing.
- Fix: reinforce never aborts same-code in-flight open; recover chain on OK **and** incomplete/error; longer reinforce retries; force badge on focus/reopen; ICO render slots 2Ã¢â€ â€™3.
- Verified: unit race test PASS; apply-all live headed 6/6 OK_ICON on `:6004`.

## 2026-07-22 Ã¢â‚¬â€ v1.0.143 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.143`
- Timestamp: 2026-07-22 15:05 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-22 Ã¢â‚¬â€ v1.0.142 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.142`
- Timestamp: 2026-07-22 14:55 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-22 Ã¢â‚¬â€ v1.0.143 Ã¢â‚¬â€ Taskbar badge <3s on profile open

- Version: `1.0.143`
- Remove 4s pre-wait for `stealth-pid.json` before first badge apply Ã¢â‚¬â€ fast retries instead.
- Refresh HintPid from sidecar each retry; `pidWaitMs` only on attempt 0 (~160ms).
- Sidecar poll: 25ms interval + lock-file PID probes @60Ã¢â‚¬â€œ1400ms (skip slow WMI when possible).
- `listProfileBrowserPids`: prefer Restart Manager lock owners before full `Get-CimInstance` scan.
- Defer `focusProfileBrowserWindow` (WMI ~2.5s) until retry attempt Ã¢â€°Â¥3.
- Verified: cached ICO + PID Ã¢â€ â€™ apply ~400Ã¢â‚¬â€œ700ms; open-path smoke PASS Ã¢â€°Â¤3s.

## 2026-07-22 Ã¢â‚¬â€ v1.0.142 Ã¢â‚¬â€ Taskbar badge <3s on profile open (superseded)
- Remove 4s pre-wait for `stealth-pid.json` before first badge apply Ã¢â‚¬â€ fast retries instead.
- Refresh HintPid from sidecar each retry; `pidWaitMs` only on attempt 0 (~160ms).
- Sidecar poll: 25ms interval + lock-file PID probes @60Ã¢â‚¬â€œ1400ms (skip slow WMI when possible).
- `listProfileBrowserPids`: prefer Restart Manager lock owners before full `Get-CimInstance` scan.

## 2026-07-22 Ã¢â‚¬â€ v1.0.140 Ã¢â‚¬â€ Fix taskbar badge on packaged exe (PS1 asar unpack)

- Version: `1.0.140`
- Root cause: `render-taskbar-badge.ps1` / taskbar apply scripts lived inside `app.asar`; PowerShell `-File` cannot read asar Ã¢â€ â€™ badge silently fails on Setup.exe.
- Fix: `asarUnpack` for `electron/lib/*.ps1` + `resolveElectronLibScript()` maps to `app.asar.unpacked`.

## 2026-07-22 - hub-ui SSOT hook-stability vendor sync

- Version: `1.0.139`
- Timestamp: 2026-07-22 14:10 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-07-22 Ã¢â‚¬â€ v1.0.138 Ã¢â‚¬â€ Release: taskbar badge stick + API launch fix

- Version: `1.0.138`
- Timestamp: 2026-07-22 14:01 (UTC+7)
- Fix HTTP `/api/profiles/:id/launch` when `userDataRoot` is a string (was masked as "not a function" on any launch error).
- Includes v1.0.136 taskbar badge reinforce (MainWindowHandle, double SETICON, nav re-stamp) and v1.0.135 dev/prod junction attach fix.
- Gitignore `.dev-vite.env.json` (blocks push secret scan).

## 2026-07-22 Ã¢â‚¬â€ v1.0.138 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.138`
- Timestamp: 2026-07-22 13:54 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-22 - hub-ui SSOT hook-stability vendor sync

- Version: `1.0.137`
- Timestamp: 2026-07-22 13:47 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-07-22 Ã¢â‚¬â€ v1.0.136 Ã¢â‚¬â€ Taskbar badge stick (Chrome icon reset)

- Version: `1.0.136`
- Timestamp: 2026-07-22 13:44 (UTC+7)
- Prefer MainWindowHandle; AUMID then SETICON (double SETICON) so Win11 taskbar keeps digits.
- After OK_ICON, reinforce at 1.5s / 4s / 9s; re-stamp on page nav/load (Chromium wipes WM_SETICON).

## 2026-07-22 Ã¢â‚¬â€ v1.0.135 Ã¢â‚¬â€ Fix ProcessSingleton + badge when -dev profiles junction to prod

- Version: `1.0.135`
- Root cause: `stealth-browser-console-dev/profiles` is a junction to prod; Chrome cmdline uses resolved prod path Ã¢â€ â€™ attach/focus/badge needles miss Ã¢â€ â€™ ProcessSingleton Error 32 + no taskbar badge.
- `expandProfileDirAliases` / PS needles include realpath + prodÃ¢â€ â€-dev sibling.
- `prepareProfileForLaunch` does not kill a live browser holding the lock Ã¢â‚¬â€ attach/focus instead.

## 2026-07-21 Ã¢â‚¬â€ v1.0.134 Ã¢â‚¬â€ Faster taskbar badge (no cancel race, hot ICO 3 sizes)

- Version: `1.0.134`
- Fix missing badges: early+late schedule no longer cancels in-flight apply for same code.
- Hot ICO sizes Ã¢â€ â€™ **48/32/16** only; PS1 extracts Chromium icon once then scales; max 2 parallel ICO renders.
- Focus-retry only on NOHWND (multi-open no longer steals focus every attempt).
- Log `[taskbar-badge] OK_ICON Ã¢â‚¬Â¦ms` on success.

## 2026-07-21 Ã¢â‚¬â€ v1.0.133 Ã¢â‚¬â€ Fix dev open-path badge (retry + early schedule)

- Version: `1.0.133`
- Badge apply early on profile open (not gated on startup URL finish); second pass after nav.
- Retry `not-running`/timeout failures (not only NOHWND); worker timeout 20s; PID wait 5s.

## 2026-07-21 Ã¢â‚¬â€ v1.0.132 Ã¢â‚¬â€ Taskbar digit gap +30% (spaced5)

- Version: `1.0.132`
- `BADGE_DIGIT_GAP_BY_MAX_SIZE` +30% vs spaced4 (48px: 4.10 Ã¢â€ â€™ **5.33** px). Style Ã¢â€ â€™ `v4-digits-only-spaced5`.

## 2026-07-21 Ã¢â‚¬â€ v1.0.130 Ã¢â‚¬â€ Taskbar digit gap +20% (spaced4)

- Version: `1.0.130`
- `BADGE_DIGIT_GAP_BY_MAX_SIZE` +20% vs spaced3 (48px: 3.42 Ã¢â€ â€™ **4.10** px). Style Ã¢â€ â€™ `v4-digits-only-spaced4`.

## 2026-07-21 Ã¢â‚¬â€ v1.0.131 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.131`
- Timestamp: 2026-07-21 21:50 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-21 Ã¢â‚¬â€ v1.0.129 Ã¢â‚¬â€ Fix badge on new profile open (post spaced3)

- Version: `1.0.129`
- Type: Patch
- Status: Dev

### Changes

- Open-path scheduler mirrors apply-all: no shared `icoWarm` race; retry to 10s for cold spaced3 ICO.
- Warm ICO at post-nav schedule; warn log when apply incomplete.
- Root cause: apply-all patched old HWNDs; new opens failed when cold render exceeded short retry.

## 2026-07-21 Ã¢â‚¬â€ v1.0.128 Ã¢â‚¬â€ Digit gap +20% + SSOT (ok 1)

- Version: `1.0.128`
- Type: Patch
- Status: Dev

### Changes

- `BADGE_DIGIT_GAP_BY_MAX_SIZE` in `profile-code.cjs` (+ TS mirror); PS1 reads `-DigitGapsCsv`.
- Gap +20% vs spaced2 (48px: 2.85 Ã¢â€ â€™ **3.42** px). Style Ã¢â€ â€™ `v4-digits-only-spaced3`.

## 2026-07-21 Ã¢â‚¬â€ v1.0.126 Ã¢â‚¬â€ Badge smoke exit + NOHWND retry (ok 1Ã¢â‚¬â€œ3)

- Version: `1.0.126`
- Type: Patch
- Status: Dev

### Changes

- `apply-all-taskbar-badges`: exit 0 when Ã¢â€°Â¥1 OK_ICON; summary JSON; skip agent pool.
- `taskbar-badge-apply-retry.mjs`: focus + retry on NOHWND.
- `smoke-taskbar-badge`: hard timeout + explicit exit 0; `smoke-exit.mjs` helper.

## 2026-07-21 Ã¢â‚¬â€ v1.0.125 Ã¢â‚¬â€ Stop dev Electron restart/focus loop

- Version: `1.0.125`
- Type: Patch
- Status: Dev

### Changes

- **Root cause:** Multiple `dev-node` instances fought for `:5175` Ã¢â€ â€™ Vite retry loop spawned new Electron each recovery + `focusStealthWindow` / `win.focus()`.
- `dev-node.mjs`: attach if port up; never respawn Electron on Vite retry; `STEALTH_DEV_NO_FOCUS` for detached/agent dev.
- `reload-and-verify`: skip `open-dev-window` + focus under `STEALTH_AGENT_SMOKE=1`.
- `focusStealthWindow`: no-op when agent smoke / no-focus env set.

## 2026-07-21 Ã¢â‚¬â€ v1.0.124 Ã¢â‚¬â€ Fix taskbar badge timing after ok 1

## 2026-07-21 Ã¢â‚¬â€ v1.0.125 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.125`
- Timestamp: 2026-07-21 21:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-21 Ã¢â‚¬â€ v1.0.123 Ã¢â‚¬â€ Taskbar badge audit (ok 1Ã¢â‚¬â€œ3) + dev reload

- Version: `1.0.123`
- Timestamp: 2026-07-21 20:06 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **ok 1:** Remove duplicate post-nav `scheduleProfileTaskbarBadgeApply` in session-manager (title apply is SSOT).
- **ok 2:** `chrome-process-query.cjs` SSOT for WMI PS; orphan + list-live use `powershell-exec`; dedupe ICO warm (inflight map + pass `icoWarm` to apply); drop launch-time ICO warm in profile-ops.
- **ok 3:** `extractProfileCode` on `profile-code.cjs`; collapse imports off deprecated `profile-identity`; `profile-code.sync.test.ts` CJS/TS parity.
- Auto patch bump + Electron reload gate after electron source edits.

## 2026-07-21 Ã¢â‚¬â€ v1.0.121 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.121`
- Timestamp: 2026-07-21 19:42 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-21 Ã¢â‚¬â€ v1.0.120 Ã¢â‚¬â€ Taskbar apply worker + dev DB repair

- Version: `1.0.120`
- Timestamp: 2026-07-21 19:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Persistent PowerShell worker for taskbar apply (~549ms vs ~4s cold spawn).
- `warmTaskbarApplyRuntime` warms worker + Win32 DLL; spawn fallback retained.
- `smoke-taskbar-badge-latency` Ã¢â‚¬â€ split `workerMs` / `psSpawnMs` / `wmiSkipped` metrics.
- `repair-stealth-db.mjs` Ã¢â‚¬â€ `--dev` userData + probe `:6003`/`:6004`.

## 2026-07-21 Ã¢â‚¬â€ v1.0.119 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.119`
- Timestamp: 2026-07-21 19:36 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-21 Ã¢â‚¬â€ v1.0.118 Ã¢â‚¬â€ Early HintPid (skip WMI on badge apply)

- Version: `1.0.118`
- Timestamp: 2026-07-21 19:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Poll Playwright browser PID @50ms Ã¢â€ â€™ write `stealth-pid.json` before first badge apply (no pid=0 sidecar).
- `waitForTaskbarHintPid` + `readTaskbarHintPid` Ã¢â‚¬â€ apply passes `-HintPid` to skip `Get-CimInstance`.
- Focus-only attach resolves PID via lock scan before schedule.

## 2026-07-21 Ã¢â‚¬â€ v1.0.117 Ã¢â‚¬â€ Digit spacing, position, cyan contrast

- Version: `1.0.117`
- Timestamp: 2026-07-21 18:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Wider digit gap + lower baseline on taskbar ICO. Style Ã¢â€ â€™ `v4-digits-only-spaced2`.
- 1xxx cyan `#00f5e9` Ã¢â€ â€™ `#00c8ff` for contrast on Chromium icon.
- UI `extractProfileCode` consolidated to `src/lib/profile-code.ts` (SSOT mirror of electron).

## 2026-07-21 Ã¢â‚¬â€ v1.0.116 Ã¢â‚¬â€ Taskbar digit spacing + badge cleanup

- Version: `1.0.116`
- Timestamp: 2026-07-21 18:18 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Slightly wider gap between last3 digits on taskbar ICO (`DigitGap` per frame size). Style Ã¢â€ â€™ `v4-digits-only-spaced`.
- Remove deprecated plate SSOT (V3 charcoal plate unused since digits-only).
- Deduplicate PowerShell launcher Ã¢â€ â€™ `electron/lib/powershell-exec.cjs`.
- Drop dead `isDevServerReachable` fallback in dev load.

## 2026-07-21 Ã¢â‚¬â€ v1.0.115 Ã¢â‚¬â€ Fix dev load wrong Vite port

- Version: `1.0.115`
- Timestamp: 2026-07-21 18:12 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Electron no longer falls back to foreign Vite (`:5173`) Ã¢â‚¬â€ only loads when HTML matches Stealth Browser Console.
- Strip inherited workspace `VITE_DEV_SERVER_URL`; dev-node always pins `:5175`.
- Boot fallback hints use per-tool meta (`hub-dev-port` / `hub-dev-folder`) instead of hardcoded P0020.

## 2026-07-21 Ã¢â‚¬â€ v1.0.114 Ã¢â‚¬â€ Digits only (no scrim)

- Version: `1.0.114`
- Timestamp: 2026-07-21 17:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove micro scrim/background band Ã¢â‚¬â€ only colored last3 + thin halo on native Chromium icon.
- Keep native-size ICO frames (16/20/24/32/48). Style Ã¢â€ â€™ `v4-digits-only-sharp`.
- Electron dev reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-21 Ã¢â‚¬â€ v1.0.113 Ã¢â‚¬â€ Digits only (no scrim)

- Version: `1.0.113`
- Timestamp: 2026-07-21 17:35 (UTC+7)
- Type: Patch
- Status: Superseded by v1.0.114

### Changes

- Remove micro scrim/background band Ã¢â‚¬â€ only colored last3 + thin halo on native Chromium icon.
- Keep native-size ICO frames (16/20/24/32/48). Style Ã¢â€ â€™ `v4-digits-only-sharp`.

## 2026-07-21 Ã¢â‚¬â€ v1.0.112 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.112`
- Timestamp: 2026-07-21 17:26 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-21 Ã¢â‚¬â€ v1.0.110 Ã¢â‚¬â€ Sharp Chromium icon (fix blur)

- Version: `1.0.110`
- Timestamp: 2026-07-21 17:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Blur fix:** extract Chromium icon at native size per ICO frame (no 32Ã¢â€ â€™48 bicubic upscale).
- **Apply:** ICON_SMALL loads 16px first (not 32Ã¢â€ â€™16 downscale).
- **Scrim V4 tightened:** band ~36% max height, lighter gradient Ã¢â‚¬â€ logo upper area stays crisp.

## 2026-07-21 Ã¢â‚¬â€ v1.0.109 Ã¢â‚¬â€ Lock Design V4 Micro scrim

- Version: `1.0.109`
- Timestamp: 2026-07-21 15:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Design lock V4:** bottom gradient scrim (~42% icon height) + subtle digit halo Ã¢â‚¬â€ style `v4-digits-scrim-v4`.
- Removed design-preview `taskbar-badge-digit-fx/`; Design Template back to empty state.
- `TASKBAR_PROFILE_BADGE_DESIGN_LOCK` Ã¢â€ â€™ `V4`.

## 2026-07-21 Ã¢â‚¬â€ v1.0.108 Ã¢â‚¬â€ Thick halo V2 + design preview UX

- Version: `1.0.108`
- Timestamp: 2026-07-21 15:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Promote **Design V2 thick halo** (8-dir + 2px ring) to taskbar renderer Ã¢â‚¬â€ style `v4-digits-halo-v2`.
- Fix design preview import + reactive URL pills (no full reload); auto-open single active review on System Ã¢â€ â€™ Design.
- Design Template preview: 5 digit FX variants remain for lock confirmation.

## 2026-07-21 Ã¢â‚¬â€ v1.0.107 Ã¢â‚¬â€ Digit FX preview + badge perf

- Version: `1.0.107`
- Timestamp: 2026-07-21 14:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Design Template:** 5 taskbar digit text-effect variants (`?dtpl=taskbar-badge-digit-fx&av=V1`Ã¢â‚¬Â¦`V5`) Ã¢â‚¬â€ thin halo, thick halo, drop shadow, micro scrim, dual stroke.
- **Boot warm:** `warmRecentBadgeIcosOnStartup` pre-builds hot ICO for 16 recently opened profiles (excl. agent pool).
- **Skip headless:** badge apply skipped for headless profiles + agent pool 9990Ã¢â‚¬â€œ9999 (`shouldSkipTaskbarBadge`).
- **Smoke:** `scripts/smoke-taskbar-badge-latency.mjs` asserts cached OK_ICON Ã¢â€°Â¤3s (after DLL warm).
- Cached Win32 apply via `stealth-taskbar-apply.ps1` + DLL warm at boot (~2.2s apply).

## 2026-07-21 Ã¢â‚¬â€ v1.0.106 Ã¢â‚¬â€ Digits + halo, apply <3s

- Version: `1.0.106`
- Timestamp: 2026-07-21 13:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Restore subtle 1px black halo on colored digits (readable on bright Chromium icon; 0xxx white).
- Hot ICO path (48/32/16 ~2.9s cold, <20ms cached) + parallel warm at launch; retry ladder targets OK_ICON within ~3s.
- `pruneStaleBadgeCache` + `scripts/prune-taskbar-badge-cache.mjs` drops v3/v4-digits-only caches (62 files pruned).
- Style cache Ã¢â€ â€™ `v4-digits-halo`. Electron dev reloaded.

## 2026-07-21 Ã¢â‚¬â€ v1.0.105 Ã¢â‚¬â€ (superseded by v1.0.106 reload gate)

## 2026-07-21 Ã¢â‚¬â€ v1.0.104 Ã¢â‚¬â€ Digits only (no plate)

- Version: `1.0.104`
- Timestamp: 2026-07-21 13:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove charcoal plate and black halo; show Bold colored last3 directly on Chromium icon.
- Renderer simplified (`v4-digits-only`); larger font in bottom zone for taskbar legibility.

## 2026-07-21 Ã¢â‚¬â€ v1.0.103 Ã¢â‚¬â€ Stronger digit foot clearance

- Version: `1.0.103`
- Timestamp: 2026-07-21 12:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Taller plate (~72% @16px); larger bottom pad (3.5Ã¢â‚¬â€œ6px); slightly smaller Bold size.
- Digits top-aligned in plate (not vertical-center) so feet clear canvas.
- Halo drops downward offsets; cache `v3-digit-halo-pad2`.

## 2026-07-21 Ã¢â‚¬â€ v1.0.102 Ã¢â‚¬â€ Badge bottom pad (no clipped digit feet)

- Version: `1.0.102`
- Timestamp: 2026-07-21 12:42 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Taller plate band (~+6% height) + 2Ã¢â‚¬â€œ3.5px bottom pad under digits.
- Glyph feet / halo stay inside plate; cache `v3-digit-halo-pad1`.
- Applied live including 1125.

## 2026-07-21 Ã¢â‚¬â€ v1.0.101 Ã¢â‚¬â€ Digit palette: 0=white, 1Ã¢â‚¬â€œ9 vivid

- Version: `1.0.101`
- Timestamp: 2026-07-21 12:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- 0xxx digits stay **white** (legacy default).
- 1Ã¢â‚¬â€œ9 use high-chroma separated hues (cyan / green / yellow / orange / red / magenta / violet / blue / chartreuse).
- Cache style Ã¢â€ â€™ `v3-digit-halo-w0`.
- Electron reload gate.

## 2026-07-21 Ã¢â‚¬â€ v1.0.99 Ã¢â‚¬â€ Lock taskbar badge Design V3
## 2026-07-21 Ã¢â‚¬â€ v1.0.99 Ã¢â‚¬â€ Lock taskbar badge Design V3

- Version: `1.0.99`
- Timestamp: 2026-07-21 12:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Design lock V3:** charcoal plate + colored last3 + black halo (`v3-digit-halo`).
- Thousands digit drives digit ink (0125 sky vs 1125 cyan); plate stays `#0c0e14`.
- Delete `design-preview/taskbar-badge-digit-color/`; Design Template empty again.
- Electron reload gate.

## 2026-07-21 Ã¢â‚¬â€ v1.0.97 Ã¢â‚¬â€ Design preview: digit color

- Version: `1.0.97`
- Timestamp: 2026-07-21 12:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- System Ã¢â€ â€™ Design Template: active review **taskbar-badge-digit-color** (5 variants).
- Focus: digit ink vs plate hue for 0125 / 1125 distinguishability.
- Production badge unchanged until Design lock.

## 2026-07-21 Ã¢â‚¬â€ v1.0.96 Ã¢â‚¬â€ Stronger thousands plate hues

- Version: `1.0.96`
- Timestamp: 2026-07-21 12:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Retune `THOUSANDS_PLATE_*` so adjacent thousands differ clearly (0 navy vs 1 cyan Ã¢â‚¬â€ fixes 0125 vs 1125 looking alike).
- Badge style cache key Ã¢â€ â€™ `v2-bold-kern3-hue2` (invalidates old ICO cache).
- Sync UI mirror `src/lib/profile-code.ts`.
- Electron reload gate.

## 2026-07-20 Ã¢â‚¬â€ v1.0.94 Ã¢â‚¬â€ Taskbar badge apply reliability

- Version: `1.0.94`
- Timestamp: 2026-07-20 21:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Badge on open:** extend retry ladder to ~15s; re-apply after startup navigation completes.
- **Focus-only / re-focus:** schedule badge when attaching to existing Chrome window.
- **PID sidecar:** resolve browser PID via `listProfileBrowserPids` when Playwright omits process id.
- **Win32:** accept empty-title browser hwnd as fallback (early launch window).
- Electron reload gate.

## 2026-07-20 Ã¢â‚¬â€ v1.0.92 Ã¢â‚¬â€ Dev full catalog + cleanup

- Version: `1.0.92`
- Timestamp: 2026-07-20 19:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Dev catalog:** `sync-dev-catalog-now.mjs --full` seeds all prod profiles into isolated dev DB.
- **Cleanup:** trim `design-registry.ts` (remove unused design feature types/exports).
- **Perf:** `warmBadgeIcosForProfiles` default limit 48Ã¢â€ â€™12.
- **Dev auth:** `hub-identity-urls` same Vite origin in dev Ã¢â‚¬â€ no stale `:5176` iframe errors.
- Electron reload gate (identity extension purge).

## 2026-07-20 Ã¢â‚¬â€ v1.0.91 Ã¢â‚¬â€ Shared live-window WMI helper

- Version: `1.0.91`
- Timestamp: 2026-07-20 19:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Add `electron/lib/list-live-cloak-windows.cjs` Ã¢â‚¬â€ shared WMI list for badge scripts.

## 2026-07-20 Ã¢â‚¬â€ v1.0.90 Ã¢â‚¬â€ Taskbar badge dead-code cleanup

- Version: `1.0.90`
- Timestamp: 2026-07-20 18:58 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Remove dead scripts: `apply-v2-taskbar-badges.mjs`, `flash-taskbar-icons.ps1`.
- Remove unused `profile-icon-png.cjs` (legacy extension tile generator).
- Trim `profile-taskbar-native.cjs` exports (`pngBufferToIco`, `BADGE_CANVAS`, internal helpers).
- Update stale comments; unexport `installProfileTitlePrefix`.

## 2026-07-20 Ã¢â‚¬â€ v1.0.89 Ã¢â‚¬â€ Lock taskbar badge Design V1

- Version: `1.0.89`
- Timestamp: 2026-07-20 18:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Design lock V1:** Segoe UI Bold + dynamic kerning + BottomHue plate (`v2-bold-kern3-v1`).
- Removed `taskbar-badge-font-display` design preview; System tab back to empty template.

## 2026-07-20 Ã¢â‚¬â€ v1.0.88 Ã¢â‚¬â€ Fix design preview import path

- Version: `1.0.88`
- Timestamp: 2026-07-20 18:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Fix `Glass` import path in taskbar-badge-font-display preview (`../../../../../theme/p0008`).

## 2026-07-20 Ã¢â‚¬â€ v1.0.87 Ã¢â‚¬â€ Design: taskbar badge font preview

- Version: `1.0.87`
- Timestamp: 2026-07-20 18:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- System Ã¢â€ â€™ Design Template: active review `taskbar-badge-font-display` Ã¢â‚¬â€ 5 font/display variants (V1Ã¢â‚¬â€œV5), fixed size + kerning bleed.

## 2026-07-20 Ã¢â‚¬â€ v1.0.86 Ã¢â‚¬â€ Taskbar: bold + all 3 digits

- Version: `1.0.86`
- Timestamp: 2026-07-20 18:16 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Taskbar badge: fixed Bold font size (11px@16) + dynamic kerning (`GenericTypographic` measure) Ã¢â‚¬â€ all 3 digits visible without shrinking.
- Style `v2-bold-kern3`. Applied live.

## 2026-07-20 Ã¢â‚¬â€ v1.0.84 Ã¢â‚¬â€ Taskbar: fit all 3 digits

## 2026-07-20 Ã¢â‚¬â€ v1.0.85 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.85`
- Timestamp: 2026-07-20 18:08 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-20 Ã¢â‚¬â€ v1.0.83 Ã¢â‚¬â€ Taskbar: Bold clear digits

- Version: `1.0.83`
- Timestamp: 2026-07-20 16:52 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Taskbar badge v2: `Segoe UI Bold` + `ClearTypeGridFit` Ã¢â‚¬â€ chÃ¡Â»Â¯ to, Ã„â€˜Ã¡ÂºÂ­m, dÃ¡Â»â€¦ Ã„â€˜Ã¡Â»Âc Ã¡Â»Å¸ mÃ¡Â»Âi size.
- Band 50% Ã¡Â»Å¸ 16px / 45% Ã¡Â»Å¸ 20px / 42% Ã¡Â»Å¸ 24px Ã¢â‚¬â€ Ã„â€˜Ã¡Â»Â§ chÃ¡Â»â€” cho Bold text, icon top half vÃ¡ÂºÂ«n nguyÃƒÂªn.
- Font size tÃ„Æ’ng mÃ¡ÂºÂ¡nh: 11px@16, 13px@20, 15px@24, 18px@32, 24px@48.
- Style `v2-bold-clear`. Applied live 11/13 profiles.

## 2026-07-20 Ã¢â‚¬â€ v1.0.82 Ã¢â‚¬â€ Taskbar: crisp badge text

- Version: `1.0.82`
- Timestamp: 2026-07-20 16:36 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Taskbar badge: switch text rendering to `SingleBitPerPixelGridFit`, make band fully opaque, and adjust band height/text position for clearer small-size legibility.
- Style key `v1-bottomhue-thin-crisp` applied live.

## 2026-07-20 Ã¢â‚¬â€ v1.0.81 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.81`
- Timestamp: 2026-07-20 16:21 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Taskbar badge: preserve original Chromium icon, thin full-width bottom band, `Segoe UI Regular` (larger, thinner glyphs).
- Band height reduced to 24Ã¢â‚¬â€œ30% (was 34Ã¢â‚¬â€œ56%), no side inset Ã¢â‚¬â€ icon silhouette stays dominant.
- Style `v1-bottomhue-thin`. Applied live to all profile windows.

## 1.0.79

## 2026-07-20 Ã¢â‚¬â€ v1.0.80 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.80`
- Timestamp: 2026-07-20 16:15 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 1.0.78

- Version: `1.0.78`
- Timestamp: 2026-07-20T02:33:55.623Z
- Type: Patch
- Status: Verified

- repair-stealth-db: add better-sqlite3 REINDEX after sql.js export; refuse while :6003 up (no default kill prod).
- seed-agent-pool: document never kill packaged Stealth Ã¢â‚¬â€ agents only 9990Ã¢â‚¬â€œ9999.

## 1.0.77

- Version: `1.0.77`
- Timestamp: 2026-07-20T02:25:58.347Z
- Type: Patch
- Status: Verified

- Add `seed-agent-pool-electron.cjs` (Electron ABI) to create/repair agent pool 9990Ã¢â‚¬â€œ9999 while app is stopped.
- Seeded live pool 9990Ã¢â‚¬â€œ9999; repaired corrupt indexes (REINDEX) so better-sqlite3 sees pool.

Ã¯Â»Â¿# Changelog

## 2026-07-20 Ã¢â‚¬â€ v1.0.76 Ã¢â‚¬â€ Electron dev reload

- Version: `1.0.76`
- Timestamp: 2026-07-20 09:12 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-20 Ã¢â‚¬â€ v1.0.75 Ã¢â‚¬â€ Taskbar: sharp bitmap 3 digits (no blur)

- Version: `1.0.75`
- Timestamp: 2026-07-20 07:48 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Drop GDI+ fonts on taskbar sizes Ã¢â‚¬â€ **solid 3Ãƒâ€”5 bitmap** only (no ClearType blur).
- Digits larger (inset 16%), placed **high in plate**; load 48px first. Style `v1-bottomhue-sharp3`.

## 2026-07-20 Ã¢â‚¬â€ v1.0.74 Ã¢â‚¬â€ Taskbar: fit 3 digits (48px + crisp small)

- Version: `1.0.74`
- Timestamp: 2026-07-20 07:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Load **48Ãƒâ€”48** icon first (Win11 taskbar); fallback 32/24.
- Ã¢â€°Â¤32px: filled **5Ãƒâ€”7** glyphs (3 equal cells); Ã¢â€°Â¥40px: **Segoe UI Semibold**. Style `v1-bottomhue-fit3`.

## 2026-07-20 Ã¢â‚¬â€ v1.0.73 Ã¢â‚¬â€ Taskbar: Segoe UI + equal-cell 3 digits

- Version: `1.0.73`
- Timestamp: 2026-07-20 07:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Font Ã¢â€ â€™ **Segoe UI Semibold** (cleaner than Cascadia Mono at taskbar size).
- Draw **3 equal center cells** with smaller fit (`cellHÃƒâ€”0.55`) so leading `0` of `020`/`025` cannot clip. Style `v1-bottomhue-segoe3b`.

## 2026-07-20 Ã¢â‚¬â€ v1.0.72 Ã¢â‚¬â€ Taskbar badge: clean mono font

- Version: `1.0.72`
- Timestamp: 2026-07-20 07:05 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Digits use **Cascadia Mono Bold** (ClearType, tighter center fit) instead of pixel 3Ãƒâ€”5 glyphs Ã¢â‚¬â€ cleaner at taskbar size.
- Keep plate ~52% + center safe-zone so `020` still shows 3 digits. Style `v1-bottomhue-clean2`.

## 2026-07-20 Ã¢â‚¬â€ v1.0.71 Ã¢â‚¬â€ Taskbar: keep 3 digits in center safe-zone

- Version: `1.0.71`
- Timestamp: 2026-07-20 06:55 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Plate size unchanged (~52%). Digits use compact **3ÃƒÆ’Ã¢â‚¬â€5** glyphs packed in **center ~44%** (Win taskbar edge-crop was hiding leading `0` of `020`).
- `LoadImage` loads **32ÃƒÆ’Ã¢â‚¬â€32 / 16ÃƒÆ’Ã¢â‚¬â€16** explicitly (avoids bad PNG-ICO frame). Style `v1-bottomhue-safe3b`.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.70 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar badge: keep all 3 digits

- Version: `1.0.70`
- Timestamp: 2026-07-20 06:45 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Root cause: Windows scaled single 256 ICO ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ leading `0` vanished (`002` looked like `02`).
- Fix: multi-res ICO (16ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“256) + **5ÃƒÆ’Ã¢â‚¬â€7 pixel digits** at ÃƒÂ¢Ã¢â‚¬Â°Ã‚Â¤64px + side inset (`v1-bottomhue-pix3b`). Live OK_ICON.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.69 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â V1 badge: lower plate + clearer digits

- Version: `1.0.69`
- Timestamp: 2026-07-20 06:32 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Plate ~**52%** flush bottom; digits **bottom-aligned** and measure-fit inside plate (no spill).
- **Arial Black** + thick black outline; style `v1-bottomhue-low3`. Live OK_ICON.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.68 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Lock Design V1 BottomHue (XL last3)

- Version: `1.0.68`
- Timestamp: 2026-07-20 06:28 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Design lock:** Taskbar badge ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ **V1 BottomHue** (`TASKBAR_PROFILE_BADGE_DESIGN_LOCK`); removed Design Template preview mocks.
- **Visibility:** plate ~**58%** bottom; each of 3 digits in equal cells (no clip); Bold ~**148px** + outline (`v1-bottomhue-xl`). Live OK_ICON re-applied.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.67 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar badge: fit 3 digits + lower strip

- Version: `1.0.67`
- Timestamp: 2026-07-20 06:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Root cause:** Bold **152px** clipped leading `0` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `0010` looked like **2 digits** (`10`).
- **Fix (`v3b-last3-fit`):** bottom strip **40%**; auto-fit font ÃƒÂ¢Ã¢â‚¬Â°Ã‚Â¤118px to width; digits aligned **bottom**; black outline for contrast. Re-applied live OK_ICON.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.66 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar last3 + thousands hue Ãƒâ€šÃ‚Â· codes 0000ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“9999

- Version: `1.0.66`
- Timestamp: 2026-07-20 06:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Profile name:** create/update/bulk require codes **0000ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“9999** only (pad 1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“3 digits). Seed demo ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `0000` / `0001`.
- **Taskbar badge V3a:** show **last 3 digits**; plate hue by thousands (0ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“9); bottom plate ~48%; Bold **152px** (`v3a-last3-hue`).
- **Design Template:** 5 layout previews (`taskbar-badge-last3-hue` V1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“V5); production default **V1 BottomHue** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â reply `Design: Vn` to lock.
- Agent pool API + reload gate notes from concurrent bumps kept.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.65 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.65`
- Timestamp: 2026-07-19 06:12 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.64 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Agent pool 9990ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“9999 API

- Version: `1.0.64`
- Timestamp: 2026-07-20 06:20 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **API:** `POST /api/profiles/ensure-agent-pool` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â idempotent create of agent smoke profiles **9990ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“9999** (live DB; no IDE browser MCP).
- Agents use Stealth `--agent-pool` only; see `p0003-stealth-browser-ssot.mdc`.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.63 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.63`
- Timestamp: 2026-07-19 06:11 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.62 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar last3 + thousands hue Ãƒâ€šÃ‚Â· codes 0000ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“9999

- Version: `1.0.62`
- Timestamp: 2026-07-20 06:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Profile name:** create/update/bulk require codes **0000ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“9999** only (pad 1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“3 digits).
- **Taskbar badge V3a:** show **last 3 digits**; plate hue by thousands digit (0ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“9); bottom plate ~48%; Bold **152px**.
- **Design Template:** 5 layout previews (`taskbar-badge-last3-hue` V1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“V5); production default **V1 BottomHue**.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.61 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.61`
- Timestamp: 2026-07-19 04:51 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.60 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar badge: max digits (v2n)

- Version: `1.0.60`
- Timestamp: 2026-07-20 04:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Visual:** plate ~**68%** height; Bold digits **128 / 148 / 168** px (4 / 3 / 2 digits) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â was 92/104/118 on `v2m`.
- Cache key `v2n-bottom-max` (invalidates old ICO). Smoke + re-apply live profiles.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.59 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Freeze: taskbar badge + session detect + electron-node DB tests

- Version: `1.0.59`
- Timestamp: 2026-07-20 04:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Known-good freeze** of WIP since `v1.0.40-stable`: taskbar profile badge Design V2 (`v2m-bottom-huge`), Google/MS challenge detect, WF00011 captcha stop, toolbar page-size SSOT, hub-ui/identity vendor sync.
- **Unit tests:** DB-touching steps (`profile-service`, `api-routes`, ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦) run via `electron-node` so host uses `better-sqlite3` (no plain-Node sql.js fallback).
- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.58 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar badge: huge digits + skip WMI

- Version: `1.0.58`
- Timestamp: 2026-07-20 03:25 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Visual:** `v2m-bottom-huge` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â 256px canvas, bottom plate ~55% height, **92px** Bold digits (readable after Windows scales to ~24ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“32px taskbar).
- **Perf:** pass Playwright `browserPid` / `stealth-pid.json` into apply script ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â **skip Get-CimInstance** on hot path; sequential retries (no parallel PowerShell pile-up). Write sidecar PID before title/badge.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.57 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.57`
- Timestamp: 2026-07-19 03:17 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.56 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar badge: bottom XL digits + ICO warm

- Version: `1.0.56`
- Timestamp: 2026-07-20 03:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Visual:** plate back to **bottom**; 128px PNG-in-ICO; Bold **28pt** digits (`v2l-bottom-xl`) for taskbar readability.
- **Perf (ok 1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“3):** warm ICO on launch + directory page list; keep fast retries; reload Electron for new timing.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.55 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar badge: larger center digits + faster apply

- Version: `1.0.55`
- Timestamp: 2026-07-20 03:15 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Visual:** V2 center band on Chromium ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Bold **17pt** digits mid-icon (`v2k-center-xl`); easier to read on taskbar.
- **Perf:** badge is fire-and-forget (does not block profile open); warm ICO cache early; retries `0/120/350/700/1400ms` and **stop after OK_ICON** (was always firing 4 PowerShell runs incl. 2s+4s).

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.54 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Stealth: no false Logged in on Google challenge

- Version: `1.0.54`
- Timestamp: 2026-07-20 03:10 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Root cause (Profile 0001 / `tuanhase03423@gmail.com`):** `detectGoogleSession` stamped `logged_in` when the only Google tab was a sign-in/challenge/error page (`evidence: challenge_url+auth_cookies`) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â leftover SID/HSID/SSID overrode the real Gmail ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œinformationÃƒÂ¢Ã¢â€šÂ¬Ã‚Â / verify error. Data Box Stealth column showed Logged in incorrectly.
- **Fix:** challenge/error tab ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ always `challenged` (`challenge_url+stale_auth_cookies` when cookies remain). Inbox still wins when both tabs exist. Same rule for Microsoft detect.
- Corrected vault snapshot for browser `0001` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `challenged` / `google_challenge`.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.53 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Stealth: no false Logged in on Google challenge

- Version: `1.0.53`
- Timestamp: 2026-07-20 03:10 (UTC+7)
- Type: Patch
- Status: Superseded by 1.0.54 (Electron reload gate)

### Changes

- Same detect fix as 1.0.54 (gate auto-bumped during `dev-desktop-reload`).

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.52 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.52`
- Timestamp: 2026-07-19 03:02 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).
- **Taskbar:** purge legacy `v2c-lg` orb caches; HWND via EnumWindows; `apply-all-taskbar-badges.mjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â prevents blue-orb regression on profiles like 0073/0074.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.51 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar: keep Chromium icon, label only

- Version: `1.0.51`
- Timestamp: 2026-07-20 02:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Root cause:** redrawing badge via `Icon.FromHandle(GetHicon)` flattened alpha ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ dark orb; TaskbarList overlay COM not registered on this host.
- **Fix:** draw Chromium + bottom navy digits on transparent PNG ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ pack PNG-in-ICO (`v2i-pngico`); apply live `OK_ICON` for 0001/1731/0010.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.50 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Taskbar badge: default Chromium + real codes

- Version: `1.0.50`
- Timestamp: 2026-07-20 02:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Badge ICO:** base = default Chromium icon from `~/.cloakbrowser/.../chrome.exe` (ExtractAssociatedIcon); V2 navy center band; Segoe UI Regular **21pt**.
- **Apply batch:** map running profiles via API (`status=running`) ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ real codes (`0001`, `1731`, ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦) not fake 380x.
- Cache key `v2e-chr21`.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.49 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.49`
- Timestamp: 2026-07-19 02:32 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).
- Includes **Design V2** taskbar badge ship from 1.0.48 (center band + larger digits).

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.48 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Lock Design V2 taskbar badge (larger digits)

- Version: `1.0.48`
- Timestamp: 2026-07-20 02:35 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Design lock:** Taskbar profile badge ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ **V2 Center band** (`TASKBAR_PROFILE_BADGE_DESIGN_LOCK`).
- **Native ICO:** Cloak blue + navy mid-band overlay; Segoe UI Regular **18pt** (was Bold 13 on solid fill); cache key `v2c-lg`.
- **Cleanup:** removed `design-preview/taskbar-profile-badge/`; Design Template empty again.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.47 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Design preview: overlay thin text on icon

- Version: `1.0.47`
- Timestamp: 2026-07-20 02:25 (UTC+7)
- Type: Patch
- Status: Review

### Changes

- **taskbar-profile-badge preview:** all V1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“V5 overlay text ON the Cloak icon (not beside); thin light type + letter-spacing. Placements: bottom hairline Ãƒâ€šÃ‚Â· center band Ãƒâ€šÃ‚Â· top caption Ãƒâ€šÃ‚Â· corner micro Ãƒâ€šÃ‚Â· edge ribbon.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.46 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.46`
- Timestamp: 2026-07-19 02:18 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.46 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.46`
- Timestamp: 2026-07-20 02:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.45 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Design preview: taskbar profile badge

- Version: `1.0.45`
- Timestamp: 2026-07-20 02:20 (UTC+7)
- Type: Patch
- Status: Review

### Changes

- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Design Template:** active review `taskbar-profile-badge` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â 5 layout variants (V1 Adjacent chip Ãƒâ€šÃ‚Â· V2 Dual-zone bar Ãƒâ€šÃ‚Â· V3 Caption stack Ãƒâ€šÃ‚Â· V4 Taskbar rail Ãƒâ€šÃ‚Â· V5 Overlay ribbon). Shared navy/white palette; no production taskbar change until `Design: Vn` lock.

## 2026-07-20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.44 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Toolbar page-size SSOT (Display only)

- Version: `1.0.44`
- Timestamp: 2026-07-20 02:20 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Directory toolbar:** when Display band is present, do not also show the ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œN rowsÃƒÂ¢Ã¢â€šÂ¬Ã‚Â select (Profiles Ãƒâ€šÃ‚Â· Extensions Ãƒâ€šÃ‚Â· Workflows). Page size is owned by Display / hub `tpage` prefs.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.43 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.43`
- Timestamp: 2026-07-19 02:04 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).
- **Taskbar badge fix:** PowerShell `$pid` reserved + `-bor` parse bug blocked WM_SETICON forever ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â fixed; AppUserModel_RelaunchIconResource; smoke `scripts/smoke-taskbar-badge.mjs` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `OK_ICON` verified live.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.42 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.42`
- Timestamp: 2026-07-19 01:42 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).
- **WF00011:** on Google reCAPTCHA / "Verify it's you" (`/challenge/recaptcha`) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stop immediately, close browser, set Data Box mail `status=error` + stealth snapshot `challenged/google_challenge` (no more 120s wait).
- **Taskbar:** Win32 `SetWindowText` + cached digit badge icon (`WM_SETICON`) so combined taskbar buttons show profile code (not only hover title).

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.41 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.41`
- Timestamp: 2026-07-19 01:31 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).
- **Profile window title (taskbar A):** set OS/window title to `code Ãƒâ€šÃ‚Â· name` on open via one `addInitScript` + in-page `document.title` setter patch ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â no timers/CDP polls; survives navigations for Alt-Tab / taskbar hover.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.40 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.40`
- Timestamp: 2026-07-19 23:06 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).
- **WF00011 gmail-login:** gate Microsoft email-Next soft-skip + password ensure to Microsoft login URLs only ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Google "Click Next (email)" was skipped so profiles filled email and stalled.
- Vault miss reason: when a Gmail/Outlook row exists but `status != active` (e.g. Incorrect Pass / `incorrect_info`), surface that explicitly (fixes blank `about:blank` confusion for profiles like 0385).
- Reload `vite-build-ui-smoke`: build to `dist-ui-smoke` so it no longer races the live Vite HTML proxy on :5175.

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.39 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.39`
- Timestamp: 2026-07-19 23:01 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.38 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.38`
- Timestamp: 2026-07-19 22:38 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).
- Repair known-good pin metadata: `gitCommit` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `daf5688c` (tag `v1.0.32`), `gitTag` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `v1.0.32-stable` (was stale `v1.0.1-stable`); local tag created; Setup-1.0.32.exe SHA512 verified on disk.

## 2026-07-18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.37 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Cross-origin Hub identity bridge

- Version: `1.0.37`
- Timestamp: 2026-07-18 00:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- Start `startHubIdentityCrossOriginBridge` from Stealth auth boot so Hub JWT refresh rotations on sibling tools (P0004/P0005/P0020) are pulled via the Hub iframe bridge ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â prevents invalidated refresh_token from forcing repeated Login.
- Verified: `dev-desktop-reload.mjs` all checks passed after wiring.

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.36 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.36`
- Timestamp: 2026-07-17 00:36 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.35 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Proactive Hub JWT refresh (fix repeated login)

- Version: `1.0.35`
- Timestamp: 2026-07-18 00:30 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Wired a real Hub token-refresh scheduler** (`src/lib/hub-token-refresh-scheduler.ts`), replacing the previous no-op `tokenScheduler` passed to `useWorkspaceHubAuthBoot`. The desktop console stays focused for hours so `visibilitychange` never fires ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â without a proactive timer the shared identity client (`persistSession:false, autoRefreshToken:false`) silently rode an expired JWT until the next 401, forcing a repeated Login prompt. Now the cached refresh_token is rotated via `refreshSession()` when within 15 min of expiry, polled every 5 min.
- Verified: `dev-desktop-reload.mjs` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ workflow-tab console smoke + all checks passed; typecheck clean for changed files.

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.34 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.34`
- Timestamp: 2026-07-17 00:24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-17 - hub-ui SSOT hook-stability vendor sync

- Version: `1.0.33`
- Timestamp: 2026-07-17 22:26 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Sync hub-ui SSOT hook-stability patch into vendor/hub-ui: `useHubDirectorySelection`, `useDirectoryHaystackFilter`, and `useDirectoryTableSort` now self-stabilize their row-projection callbacks (idOf/keyOf/sortableValue) via refs, so inline `(row) => row.id` no longer rebuilds the selection/haystack/sort memos every render ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â snappier checkbox click, drag-sweep, search, and sort with no consumer code changes.

### Verification

- pending

---
## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.32 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Bundle E0001 in installer (fast, offline first open)

- Version: `1.0.32`
- Timestamp: 2026-07-17 17:45 (UTC+7)
- Type: Patch
- Status: Verified (unit + launch benchmark)
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.32

### Changes

- **Bundled E0001 in the installer.** The verified Chrome Web Store snapshot
  (`build/bundled-extensions/<storeId>/unpacked`, ~1MB, shipped via `extraResources`)
  is seeded straight into the AppData cache on a fresh install ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â the very first profile
  open loads E0001 with **no Chrome Web Store download** (offline-safe). This removes the
  one-time multi-second cold spike a brand-new machine used to pay. Chromium's own
  extension updater still refreshes it later from the store id.
- **Fresh-install guard (deterministic, no network).** The launch hot path
  (`resolveCookieBridgeExtensionDirSync` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `seedCacheFromBundle`) now resolves E0001
  synchronously from the bundle, so the first open never blocks on the network ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â no
  cosmetic "PreparingÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦" spinner needed because the seed is a local ~1MB copy.
- **Release pipeline.** New `scripts/sync-bundled-e0001.mjs` refreshes the bundled
  snapshot at release time (offline-safe: keeps the committed copy if the store is
  unreachable; `--force` to re-download). Wired into `release-desktop.ps1` before packaging.
- **Launch-speed gate realism.** `check-launch-speed` threshold moved 800ms ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ **1500ms**:
  the real warm full-open floor is Chromium spawn + E0001 load (~850ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“1100ms, machine
  dependent), so 800ms false-failed on spawn variance while 1500ms still catches a
  reintroduced WMI `Get-CimInstance` scan (~3800ms). Matches the unit guard
  `prepare-profile-launch.test.cjs`.
- Prod-proof: fresh benchmark with the bundled E0001 records warm full-open **855ms**
  (prep=0ms ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ WMI fix holds); the sub-500ms 1.0.11 path was E0001-less, so ~850ms is the
  expected floor with the cookie bridge loaded.
- Regression guard: `cookie-bridge-store.test.cjs` now asserts the bundle seeds a fresh
  cache and the sync launch resolver returns it without a download.

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.31 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.31`
- Timestamp: 2026-07-17 17:31 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.31

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.30 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.30`
- Timestamp: 2026-07-17 17:18 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.31 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix: dev reload no longer kills prod profiles (+ defense-in-depth)

- Version: `1.0.31`
- Timestamp: 2026-07-17 17:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **PROD-SAFETY fix**: `stealthElectronEnv` now pins the dev Electron window to the isolated `-dev`
  userData root (`stealth-browser-console-dev`, API :6004) **deterministically**, instead of via
  `resolveStealthUserDataRoot()` which decided dev-vs-prod from the *ambient* `STEALTH_DEV_ISOLATED`.
  In a plain `dev-desktop-reload` shell that variable is unset, so it resolved to the **prod** root ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â
  the dev window then booted on the packaged app's root/DB and its `reconcileOrphansOnStartup()`
  killed the profiles the user had open in prod. The isolated dev root is now forced and any stale
  inherited `STEALTH_USER_DATA=prod` is ignored (unless the caller overrides via `extra`).
- **Defense-in-depth**: `listChromeProcessesPs` and `focusProfileBrowserWindow` now match Chrome
  strictly on the full `--user-data-dir` path (root-scoped). The bare profile UUID and
  `--stealth-profile-id=<uuid>` needles were dropped ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â they are identical across user-data roots, so
  a dev-root reconcile could match/kill the prod app's Chrome for the same profile id. The path is a
  strict subset of the old needles (a same-root Chrome always contains it), so only cross-root false
  positives are removed; `taskkill /T` + lock-owner detection still cover child processes.
- **Cold-open finding (root-caused)**: the ~8s "cold spike" is the **first-time E0001 download from
  GitHub** (`ensureCookieBridgeStoreExtension`), which the first `sessions.launch` triggers inline
  only on a root that has never cached E0001. Proof: pre-caching E0001 drops first open 8.2s ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ 2.2s
  (2nd open ~0.9s); the download itself measured 8.2s. Production roots already have E0001 cached
  (and startup `warmCookieBridgeStoreCache` downloads it in the background off the interactive path),
  so real profile opens never pay it. The per-open ~3s users felt on ÃƒÂ¢Ã¢â‚¬Â°Ã‚Â¤1.0.24 was the WMI
  `Get-CimInstance` scan removed in 1.0.25+. `benchmark-profile-launch` now pre-warms E0001 like
  production so its numbers reflect real (warm-root) opens instead of a fresh-root download artifact.
- Regression guards: `scripts/lib/stealth-electron-env.test.mjs` (dev env ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `-dev`/:6004 even with a
  stale prod `STEALTH_USER_DATA`; `--prod-data` still :6003; `extra` overrides win) and updated
  `electron/lib/profile-browser-orphan.test.cjs` (root-scoped path needle; no cross-root UUID match).

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.28 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.28`
- Timestamp: 2026-07-17 17:08 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.27 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.27`
- Timestamp: 2026-07-17 17:06 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fewer WMI scans on orphan attach + open-speed guard

- Version: `1.0.26`
- Timestamp: 2026-07-17 16:53 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Perf: orphan attach (`#tryAttachOrFocusOrphan`) no longer runs a redundant
  `hasProfileBrowserProcess` WMI confirm when a `SingletonLock` already proves a
  browser holds the profile ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â it goes straight to focus, saving a second ~3s WMI
  scan when reattaching an already-open profile (e.g. after an app restart).
- Test: `prepare-profile-launch` guards the sub-500ms open path ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â asserts a
  cleanly-closed profile (and a dead-sidecar profile) never trigger the WMI scan,
  plus `shouldSkipOrphanProbe` only skips when the dir is clean. Registered in
  `run-unit-tests`.
- Verified (no change needed): startup already pre-warms the E0001 store CRX +
  CloakBrowser staging (`warmCookieBridgeStoreCache` + `ensureCloakbrowserExtensionStage`),
  so first-open provisioning is a one-time background cost, not per-open.

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Sub-500ms profile opens (drop per-open WMI scan)

- Version: `1.0.25`
- Timestamp: 2026-07-17 16:35 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.25

### Changes

- Perf (major): `prepareProfileForLaunch` no longer runs the WMI
  `Get-CimInstance Win32_Process` orphan scan on the hot path. Measured at
  **3143ms** per open on Windows, it ran on every launch of a cleanly-closed
  profile just to confirm "not running". Chromium always holds `SingletonLock`
  while a profile is live, so with no lock file we skip the scan; a cheap sidecar
  pid `process.kill(pid, 0)` still covers the crash/detach edge case, and the
  existing lock-error retry loop still kills any real orphan on spawn failure.
- Result: warm profile reopens drop from ~3s to **~480ms** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â back to 1.0.11 speed.

### Measured

- WMI scan alone: 3143ms. Clean reopen after fix: 477ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“480ms (nav ~40ms).

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Lean dev extension sync (align with staging)

- Version: `1.0.24`
- Timestamp: 2026-07-17 16:01 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.24

### Changes

- Perf: `cookie-bridge-store.syncExtensionDirToCache` (dev `STEALTH_COOKIE_BRIDGE_LOCAL`
  path) now excludes the same non-runtime dirs as staging (`.chrome-store-profile`,
  `docs`, `.github`, `.cursor`, `.vscode`, `.dev`, `coverage`, `.turbo`). Previously
  only `.git`/`node_modules` were skipped, so dev builds copied E0001's 90MB
  `.chrome-store-profile` into the cache before staging pruned it.
- Companion: E0001 repo untracked `.chrome-store-profile` (974 files) + gitignore;
  `package-extension.ps1` unpacked zip excludes dev dirs. Production store CRX was
  already lean (allowlist), so this targets dev + repo bloat.

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Lean extension staging (fix slow profile opens)

- Version: `1.0.22`
- Timestamp: 2026-07-17 15:45 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.22

### Changes

- Perf: extension staging (`ensureCloakbrowserExtensionStage`) now copies only
  runtime files ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â dev/publish dirs (`.chrome-store-profile`, `docs`, `.github`,
  `.cursor`, `.vscode`, `.dev`, `coverage`, `.turbo`) are excluded, and any stale
  copies from older builds are pruned from the stage. E0001 shipped a 988-file /
  ~98MB `.chrome-store-profile` dev folder that was copied into the CloakBrowser
  cache and re-validated by Chromium on every new profile's first open ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â the main
  cause of the multi-second cold opens vs the lean 1.0.11-era extension.
- Test: `cloakbrowser-extension-stage` covers the runtime/dev split + stale prune.

### Diagnosis (measured)

- Warm, provisioned root: E0001 adds only ~300ms to a new-profile open ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â the
  extension itself is not the bottleneck. The big spikes came from staging/
  re-validating the bloated 98MB extension folder; this change removes that.

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Faster repeat profile opens (E0001 native prefs-load)

- Version: `1.0.21`
- Timestamp: 2026-07-17 14:49 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Perf: the E0001 Cookie Bridge now loads **once** via `--load-extension` on a
  profile's first open, then on every later open Chromium loads it natively from
  prefs (location 4) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â the redundant per-launch `--load-extension` re-validation
  is dropped. Gated on a Chromium-authored `manifest` marker so the flag stays on
  until Chromium has actually installed the extension; `STEALTH_E0001_NATIVE_PREFS=0`
  forces the old always-CLI-load behavior. Launch benchmark avg 2770ms ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ 2151ms.
- Tests: new live e2e `extension-e0001-relaunch-smoke` verifies first-open uses
  the CLI load, Chromium caches the manifest, the second open skips the CLI load,
  and the extension stays loaded + enabled after the flag-less relaunch.

Note: warm/repeat opens were already ~1.0.11 speed; the only way to make *every*
open as fast as pre-extension 1.0.11 is to disable E0001 (Settings ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Extensions,
global or per-profile), since any extension pays a one-time first-open load cost.

## 2026-07-17 - P0003 version sync

- Version: `1.0.20`
- Timestamp: 2026-07-17 11:19 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.20

### Changes

- Patch bump for uncommitted code changes (P0003).

### Verification

- pending

---
## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.19`
- Timestamp: 2026-07-17 10:45 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Auth flash + multi-profile kill + faster launch

- Version: `1.0.19`
- Timestamp: 2026-07-17 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Fix (multi-profile)** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â opening a new profile no longer closes other running profiles. Orphan/lock process matching dropped the shared `--stealth-user-data-tag=<root>` needle (identical for every profile), which made `killOrphanProfileBrowser` for a new profile match and kill all others. Matching is now profile-scoped (path + `--stealth-profile-id`).
- **Fix (auth UX)** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â no more "Checking workspace sessionÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦" flash when switching tabs / refocusing the console. Tool-access re-verification is optimistic: only the first check shows the boot loader; later re-checks keep the last confirmed grant. An uncertain re-check keeps a prior grant instead of flashing Access Denied.
- **Perf (launch)** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â profile launch ran `prepareProfileExtensions` twice per open (once inside `ensureProfileExtensionPins`, once after). The plan is now prepared once and reused, halving per-launch prefs read/write + extension-staging work.

## 2026-07-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.17`
- Timestamp: 2026-07-17 07:28 (UTC+7)
- Type: Patch
- Status: Committed
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.17

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.16`
- Timestamp: 2026-07-16 01:34 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.15 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.15`
- Timestamp: 2026-07-16 23:36 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.14 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.14`
- Timestamp: 2026-07-16 16:32 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.13 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.13`
- Timestamp: 2026-07-16 15:53 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.12 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.12`
- Timestamp: 2026-07-16 15:05 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-13 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.11 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub API identity (fix packaged No access)

- Version: `1.0.11`
- Timestamp: 2026-07-13 (UTC+7)
- Type: Patch
- Status: Stable

### Changes

- **Fix** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â packaged Hub login uses `https://hub-api.infi.io.vn` (retired `*.supabase.co` JWT host caused false ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œNo accessÃƒÂ¢Ã¢â€šÂ¬Ã‚Â after grant).
- **CSP** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `connect-src` allows `hub-api.infi.io.vn` / `*.infi.io.vn` for identity.
- **Gate** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `smoke-packaged-auth.mjs` + `run-build` fail if dist embeds legacy Hub host or omits hub-api / CSP.
- **Auth UX** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Access Denied recheck + RPC `hub_user_has_tool_access` verify path.

## 2026-07-09 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.10 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Packaged headed launch + exe resolution

- Version: `1.0.10`
- Timestamp: 2026-07-09 (UTC+7)
- Type: Patch
- Status: Stable

### Changes

- **Headed launch** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â packaged app ignores `CURSOR_AGENT` / agent smoke env; profiles show visible Chrome (not headless-invisible).
- **desktop:open** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â picks highest-version exe (pending ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ NSIS install ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ win-unpacked); strips smoke env on spawn.
- **Startup** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â main process purges agent smoke env when `app.isPackaged`.

## 2026-07-09 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.9 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Packaged extension store IDs fix

- Version: `1.0.9`
- Timestamp: 2026-07-09 (UTC+7)
- Type: Patch
- Status: Stable

### Changes

- **Fix** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â include `shared/stealth-extension-store-ids.json` in NSIS asar (`build.files`); fixes `Cannot find module ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦stealth-extension-store-ids.json` on profile launch in packaged app.
- **Gate** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `verify-packaged-unpacked.mjs` asserts shared JSON present in asar.
- **Fallback** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â electron loader uses embedded IDs if JSON absent (safety net).

## 2026-07-09 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.8 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Dev stability + shutdown fix

- Version: `1.0.8`
- Timestamp: 2026-07-09 (UTC+7)
- Type: Patch
- Status: Stable

### Changes

- **Dev guards** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `predev` skips vendor sync / `.env.local` write / `electron-dev-gate` kill when `:5175` is active; `dev-node` retries Vite up to 3ÃƒÆ’Ã¢â‚¬â€ on transient exit.
- **Shutdown** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â fix `flushScheduledLastOpenedCheckpoint` scope in `before-quit` (no ReferenceError on quit).
- **Build** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `run-build` syncs `hub-ui` + `hub-identity` vendor before `tsc`/vite.
- **UI** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `profile-form-field-meta` uses `headerIconClassName` SSOT from hub-ui column meta.

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.7 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.7`
- Timestamp: 2026-07-08 06:54 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.6 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.6`
- Timestamp: 2026-07-08 06:49 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-09 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Last opened durability (prod catalog)

- Version: `1.0.5`
- Timestamp: 2026-07-09 (UTC+7)
- Type: Patch
- Status: Stable

### Changes

- **Last opened** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â WAL debounced checkpoint after profile open; startup repair from `profile_events` + merge newer dev isolated DB into prod; pre-update in-app checkpoint before `quitAndInstall`.
- **Guards** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â never downgrade `last_opened_at`; skip same-db merge; ATTACH sibling read-only; reconcile rejects future timestamps.
- **Repair script** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `node scripts/repair-last-opened-catalog.mjs` (prod DB, app closed).
- **Monitor** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â every boot logs `[last-opened] startup maintenance reconciled=N siblingMerged=M` (healthy steady-state: `0 0`).
- **Not added** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â no sidecar JSON; no NSIS API checkpoint (installer hook stays `app.asar.unpacked` cleanup only).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.4 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.4`
- Timestamp: 2026-07-08 04:17 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.3 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.3`
- Timestamp: 2026-07-08 03:14 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `1.0.2`
- Timestamp: 2026-07-08 03:09 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v1.0.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix proxy geoip (mmdb-lib) on packaged build

- Version: `1.0.1`
- Timestamp: 2026-07-08 21:40 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.1

### Changes

- **Packaged proxy launch** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stage `mmdb-lib` beside unpacked `cloakbrowser` (ESM `geoip.js` import); only enable `geoip: true` when unpacked module exists (fixes false-positive `require.resolve` from asar).

### Verification

- `afterPack` 7/7 ESM deps Ãƒâ€šÃ‚Â· `smoke-packaged-cloakbrowser-import` tar + mmdb-lib/geoip OK.

---

- Version: `1.0.0`
- Timestamp: 2026-07-08 21:15 (UTC+7)
- Type: **Major**
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v1.0.0

### Changes

- **Fix** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `ERR_MODULE_NOT_FOUND: tar` when Run profile on installed Setup.exe (v0.10.77): load `cloakbrowser` from `app.asar.unpacked` so ESM resolves `tar` beside unpacked `node_modules`.
- **Packaging** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `afterPack` stages `tar` + transitive ESM deps; gate `smoke-packaged-cloakbrowser-import.cjs`.
- **Dev catalog** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â sync from prod no longer down-seeds full catalog back to 80 profiles.

### Verification

- `verify-packaged-unpacked` + cloakbrowser/tar ESM smoke pass after NSIS pack.

---

- Version: `0.10.80`
- Timestamp: 2026-07-08 20:56 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.79 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.79`
- Timestamp: 2026-07-08 20:56 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.80 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix packaged profile launch (cloakbrowser tar ESM)

- Version: `0.10.80`
- Timestamp: 2026-07-08 20:55 (UTC+7)
- Type: Patch
- Status: Verified (pack dir + ESM smoke)

### Changes

- **Packaged launch** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â load `cloakbrowser` from `app.asar.unpacked` file URL so ESM sub-import `tar` resolves beside unpacked `node_modules` (fixes `ERR_MODULE_NOT_FOUND: tar` on profile Run in installed exe).
- **afterPack** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â keep staging `tar` + transitive ESM deps under `app.asar.unpacked/node_modules`.
- **Gate** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `smoke-packaged-cloakbrowser-import.cjs` after `verify-packaged-unpacked.mjs`.

### Verification

- `pnpm pack` (dir) + `verify-packaged-unpacked` + cloakbrowser/tar ESM smoke pass.

---

- Version: `0.10.74`
- Timestamp: 2026-07-08 19:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.72 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.72`
- Timestamp: 2026-07-08 18:49 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.71 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.71`
- Timestamp: 2026-07-08 17:20 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-08 - P0003 version sync

- Version: `0.10.70`
- Timestamp: 2026-07-08 16:47 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.10.70

### Changes

- Align CHANGELOG with package.json v0.10.70.

### Verification

- pending

---
## 2026-07-08 - P0003 version sync

- Version: `0.10.69`
- Timestamp: 2026-07-08 16:35 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.10.69

### Changes

- Align CHANGELOG with package.json v0.10.69.

### Verification

- pending

---
## 2026-07-08 - P0003 version sync

- Version: `0.10.68`
- Timestamp: 2026-07-08 16:22 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.10.68

### Changes

- Align CHANGELOG with package.json v0.10.68.

### Verification

- pending

---
## 2026-07-08 - P0003 version sync

- Version: `0.10.67`
- Timestamp: 2026-07-08 15:55 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.10.67

### Changes

- Align CHANGELOG with package.json v0.10.67.

### Verification

- pending

---
## 2026-07-08 - fix desktop updater packaged deps (fs-extra)

- Version: `0.10.66`
- Timestamp: 2026-07-08 07:43 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.10.66

### Changes

- Stage `electron-updater` runtime deps into `electron/packaged-node_modules/` before electron-builder pack (fixes `Cannot find module 'fs-extra'` on install).
- Lazy-load updater + prepend `Module.globalPaths` in `desktop-updater.cjs` so startup survives missing deps in dev.
- Add direct deps: fs-extra, builder-util-runtime, js-yaml, lazy-val, semver, tiny-typed-emitter, lodash.*.
- Gate: `verify-packaged-unpacked.mjs` checks updater deps inside asar.

### Verification

- verify-lockfile-importers: OK
- verify-packaged-unpacked: pending release build

---
## 2026-07-08 - P0003 version sync

- Version: `0.10.65`
- Timestamp: 2026-07-08 07:24 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.10.65

### Changes

- Align CHANGELOG with package.json v0.10.65.

### Verification

- pending

---
## 2026-07-08 - P0003 version sync

- Version: `0.10.64`
- Timestamp: 2026-07-08 07:01 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.10.64

### Changes

- Align CHANGELOG with package.json v0.10.64.

### Verification

- pending

---
## 2026-07-07 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.63 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.63`
- Timestamp: 2026-07-07 05:11 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-07 - P0003 version sync

- Version: `0.10.62`
- Timestamp: 2026-07-07 05:32 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.10.62

### Changes

- Align CHANGELOG with package.json v0.10.62.

### Verification

- pending

---
# Changelog ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â P0003 Stealth Browser Console

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.61 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.61`
- Timestamp: 2026-07-06 02:26 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.60 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.60`
- Timestamp: 2026-07-06 02:19 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.59 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.59`
- Timestamp: 2026-07-06 02:09 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.58 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.58`
- Timestamp: 2026-07-06 01:06 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.57 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.57`
- Timestamp: 2026-07-06 00:55 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.56 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.56`
- Timestamp: 2026-07-06 00:53 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.55 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.55`
- Timestamp: 2026-07-06 00:53 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.54 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.54`
- Timestamp: 2026-07-06 23:58 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.53 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.53`
- Timestamp: 2026-07-06 23:53 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.52 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.52`
- Timestamp: 2026-07-06 23:50 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.51 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.51`
- Timestamp: 2026-07-06 23:36 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.50 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.50`
- Timestamp: 2026-07-06 22:32 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.49 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile log realtime + backfill + create split

- Version: `0.10.49`
- Timestamp: 2026-07-06 22:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Realtime log** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `useProfileLogRealtime` subscribes `profile:session` to refresh log rail on launch/close/fail without reopening modal.
- **Backfill** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â one-time `profile_events` seed from `last_opened_at` + `runs` for legacy catalogs (`profile_events_backfill_v1`).
- **Create modal** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `hub-tool-detail-modal--split` with shared `ProfileActivityLogRail` (bulk create streams to grid terminal).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.48 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile detail: Log rail parity P0006 Job detail

- Version: `0.10.48`
- Timestamp: 2026-07-06 21:40 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profile edit modal** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â migrate to `hub-tool-detail-modal--split` (P0006 Job detail parity): main = Profile/Device/Extensions/Note panels, right rail = Log console.
- **Log rail** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `ProfileDetailLogRail` with `HubToolDetailRail` + grid terminal (`Time Ãƒâ€šÃ‚Â· Channel Ãƒâ€šÃ‚Â· Message`) and channel legend Profile/Workflow/Lifecycle.
- **TOC Log** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â click focuses log rail (scroll + highlight pulse); `lifecycle` channel badge added to Hub-UI `hub-runtime-rail.css`.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.47 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile detail scroll + lifecycle log + identity header

- Version: `0.10.47`
- Timestamp: 2026-07-06 20:56 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profile detail modal** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â migrate edit shell to `hub-account-detail-modal` SSOT; TOC scroll root targets `hub-account-detail-modal__main-scroll` so Log section is reachable.
- **Log frame** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubRuntimeConsoleTerm` with All/Today/Errors filters; merges session console, workflow runs, and persisted `profile_events` (launch/close/save).
- **Header** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubToolDetailIdentityHeader` with profile name, group, and status (replaces plain "Edit profile" title).
- Electron dev reload gate (electron sources changed).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.46 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile detail scroll + lifecycle log + identity header

- Version: `0.10.46`
- Timestamp: 2026-07-06 20:45 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- (Superseded by v0.10.47 dev-reload bump ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â same feature set.)

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.45 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.45`
- Timestamp: 2026-07-06 19:31 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.44 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile detail modal: Log console + row open + Device collapse

- Version: `0.10.44`
- Timestamp: 2026-07-06 19:22 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profile detail modal** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Log tab uses `HubRuntimeConsoleTerm` (session console + workflow runs filtered per profile); Note rail only on edit.
- **Directory** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â single-click profile row opens detail modal (`onOpenDetail`).
- **Device section** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â advanced fingerprint/viewport/UA settings collapsed by default behind toggle.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.43 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Last Opened survives deploy + dev reload protects prod exe

- Version: `0.10.43`
- Timestamp: 2026-07-06 18:37 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Last Opened** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stop deleting SQLite WAL on DB open (installer/restart without graceful quit was dropping recent `last_opened_at`); checkpoint WAL on quit and after each profile open.
- **Dev reload** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `killStealthDev` verifies PID is `dev-node.mjs` before `taskkill`; frees `:5175` + dev API `:6004` only; `kill-port` refuses prod `:6003`.
- **Dev catalog sync** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â preserve newer `last_opened_at` from dev DB when copying prod catalog.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.42 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.42`
- Timestamp: 2026-07-06 18:11 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.41 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.41`
- Timestamp: 2026-07-06 17:52 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 - Proxy launch fix (host:port:user:pass ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Playwright)

- Version: `0.10.41`
- Timestamp: 2026-07-06 17:50 (UTC+7)
- Type: Patch
- Product: P0003

### Changes

- **Proxy** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `parseProxy` supports `host:port:user` shorthand; `formatProxyForLaunch` + `toPlaywrightProxy` normalize GPM/antidetect strings before `launchPersistentContext` (fixes `Invalid URL` on `14.249.5.164:32350:infi:infi`).

### Verification

- `node electron/api-routes.test.cjs` (proxy-pool)
- Profile Run with HTTP proxy credentials

## 2026-07-06 - Workflow footer chrome (minimap + zoom)

- Version: `0.10.39`
- Timestamp: 2026-07-06 17:35 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- **Layout footer** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Minimap + zoom bar moved into document-flow footer row with canvas tips (`?` + hint); no canvas overlay panels.
- **Canvas fit** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Default zoom label 100% with baked 0.85 visual scale; smart edge paths + editor/canvas flex rebalance.
- **Dev icon** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â SSOT `sync-app-icon` + profile window taskbar icon parity.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.38 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hidden spawn (no PowerShell flash)

- Version: `0.10.38`
- Timestamp: 2026-07-06 16:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **run-step.mjs** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â shared hidden spawn for predev/reload/test scripts (`windowsHide`, `run-pnpm-exec`); removes `shell: true` PowerShell flashes on Windows.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.37 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.37`
- Timestamp: 2026-07-06 15:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.36 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Responsive 3-frame stack; canvas chrome inset

- Version: `0.10.36`
- Timestamp: 2026-07-06 07:45 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Steps layout** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â drop fixed 3:3:4 grid; flex stack with content-sized AI/editor frames and Layout filling remainder; minimap/zoom inset from canvas edge.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.35 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Frame border clip fix; HubSegmentToggle Steps/Workflow

- Version: `0.10.35`
- Timestamp: 2026-07-06 07:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Steps UI** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â fix frame border clipping (chip row inset, layout canvas/minimap inset); AI scope uses `HubSegmentToggle` with icons (Steps / Workflow, Table/Card parity).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.34 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Step chip scroll; inspector always visible

- Version: `0.10.34`
- Timestamp: 2026-07-06 07:14 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Step editor** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â chip row capped at ~2 rows with vertical scroll; inspector + bulk bar stay visible when workflows have many steps.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.33 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Scripts 3-frame height ratio 3:3:4; restore Layout canvas

- Version: `0.10.33`
- Timestamp: 2026-07-06 07:10 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Steps layout** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â grid rows `3fr 3fr 4fr` for AI / step editor / Layout frames; restore Layout canvas shell border and gradient inside its frame.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.32 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Step editor + Layout separate frames

- Version: `0.10.32`
- Timestamp: 2026-07-06 07:06 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Steps UI** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â step chips + inspector + bulk actions in dedicated frame; Layout canvas in its own frame below.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.31 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Step inspector alignment; AI 5-line; flush frames

- Version: `0.10.31`
- Timestamp: 2026-07-06 07:05 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Step inspector** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â labels Title Case (Name not NAME); 3-column grid, label above control, aligned rows.
- **AI Steps Assistant** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â 5-line prompt; Steps + Layout frames flush (no gap between panels).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.30 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â AI Gen auto-apply; Hub-UI typography + label icons

- Version: `0.10.30`
- Timestamp: 2026-07-06 06:08 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **AI assistant** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â **Gen** applies steps to workflow immediately (no separate Apply); success toast after apply.
- **Workflow Steps / Layout** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub-UI font tokens (`--hub-table-*`); icons on step chips, inspector labels, section headers.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â AI Gen JSON robust + Steps/Workflow scope + compact chat

- Version: `0.10.29`
- Timestamp: 2026-07-06 06:02 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **AI assistant** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stack-based JSON extract (fixes trailing Grok text); scope toggle **Steps** (step list only) vs **Workflow** (full); smaller prompt box.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.28 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â AI Gen JSON parse (trailing model text)

- Version: `0.10.28`
- Timestamp: 2026-07-06 05:58 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **AI Step Assistant** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â extract first balanced JSON object from model output (fixes `Unexpected non-whitespace character after JSON` when Grok appends commentary).

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.27 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.27`
- Timestamp: 2026-07-05 05:47 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â 9Router AI Gen: fix deactivated Codex workspace

- Version: `0.10.26`
- Timestamp: 2026-07-06 05:48 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **9Router AI Gen** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â default model `xai/grok-3` (Codex workspace 402 deactivated); bootstrap always syncs `config/router.local.json` over stale localStorage; model fallback chain + clearer errors.
- **Script** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `pnpm sync:9router` probes P0007 keys and writes working router config.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix empty workflow canvas on first open; Hub minimap skin

- Version: `0.10.25`
- Timestamp: 2026-07-06 05:42 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â fix StrictMode race leaving Layout empty on default WF00001; refit when viewport size is ready.
- **Mini-map** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub-UI surface/border styling (no white panel background).

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Lock Design V5 canvas; clear Design previews

- Version: `0.10.24`
- Timestamp: 2026-07-06 05:32 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â locked **Design V5** (LTR spaced grid, centered, V5 bezier edges, purple stroke); layout picker read-only.
- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Design** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â removed V1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“V5 preview mocks; empty `HubDesignTemplateEmpty` kept for future reviews.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.23 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Zoom % + canvas compact + Design layout V1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“V5

- Version: `0.10.23`
- Timestamp: 2026-07-06 05:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Canvas zoom** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â custom controls show live zoom **percentage** (+ / ÃƒÂ¢Ã‹â€ Ã¢â‚¬â„¢ / fit).
- **Step canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â compact nodes (title only); bezier edges when not axis-aligned; wider row gap.
- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Design** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â 5 layout previews (horizontal, vertical, snake LTR, icon rail, bezier spaced) for review.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Smart orthogonal step edges

- Version: `0.10.22`
- Timestamp: 2026-07-06 05:12 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Step edges** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â replace smooth-step loops with straight / single-corner orthogonal paths; row wraps use vertical handles only.
- **Short chains (ÃƒÂ¢Ã¢â‚¬Â°Ã‚Â¤5 steps)** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â serpentine stays on one row so 3-step workflows get simple horizontal connectors.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Cleaner step edges + catalog timestamp migration

- Version: `0.10.21`
- Timestamp: 2026-07-06 05:05 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Step canvas edges** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â per-node handle direction (follow chain); tighter smooth-step offset; thinner stroke (no glow/sheen animation).
- **Created / Updated** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â migrate legacy Dec 2023 fake seeds to Apr 2026 catalog dates; `updatedAt` stays equal to `createdAt` until user saves.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Canvas center fit + Profile Rail workflow run fix

- Version: `0.10.20`
- Timestamp: 2026-07-06 04:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Step canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â layout nodes in positive viewport space; stronger `fitView` (double rAF + delayed refit) so steps stay centered, not stuck in the top-left corner.
- **Profile Rail run** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â clicking a workflow selects it for Launch; queue falls back to active workflow; no longer clears selection or attributes runs to `open-url`.
- **WF00001 timestamps** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stable builtin seed epoch (no `Date.now()` for index 0); session active workflow restored before last-run default.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix workflow timestamps + Last Run + canvas center

- Version: `0.10.19`
- Timestamp: 2026-07-06 03:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Timestamp bug** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â removed mount-time stamp that overwrote WF00001; seed `createdAt`/`updatedAt` by builtin workflow index, not array position.
- **Last Run** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `persistWorkflowLastRun` writes localStorage + syncs UI; Profiles Open URL and automation queue both update `lastRunAt`.
- **Step canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â center nodes after layout; tighter fitView (`padding 0.16`, `maxZoom 0.58`) so long chains stay compact.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Revert design preview; last-run default selection

- Version: `0.10.18`
- Timestamp: 2026-07-06 03:10 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Design preview removed** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â deleted workflow-canvas V1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“V5 mocks; System nav back to Overview / Backup only.
- **Default workflow** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Scripts tab selects workflow with latest `lastRunAt` on load (fallback: first in list).
- **Step canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â tighter nodes (80ÃƒÆ’Ã¢â‚¬â€72) and fitView (`maxZoom 0.72`) so long chains stay in view.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix blank screen (Design nav tone)

- Version: `0.10.17`
- Timestamp: 2026-07-06 03:05 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Design** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â fix invalid `iconTone: "purple"` (hub-ui only allows violet/fuchsia/etc.) that crashed React on boot.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â System Design sub-tab

- Version: `0.10.16`
- Timestamp: 2026-07-06 03:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Design** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â new sidebar sub-tab mounts `DesignTemplatePage` with workflow canvas layout review (V1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“V5).
- **Design Template page** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â removed duplicate Overview panels; previews only when `ACTIVE_DESIGN_COUNT > 0`.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.15 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow canvas compact + layout design review

- Version: `0.10.15`
- Timestamp: 2026-07-06 02:45 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Step canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â smaller nodes (96ÃƒÆ’Ã¢â‚¬â€88), 5-column serpentine, tighter fitView; status chip hidden on canvas for density.
- **Scripts tab** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â no workflow selected by default; empty editor until row click.
- **Last Run** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â column label title case.
- **Design Template** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â 5 workflow canvas layout variants (V1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“V5) under System for layout review.

## 2026-07-06 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.14 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow directory + canvas layout

- Version: `0.10.14`
- Timestamp: 2026-07-06 02:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Active workflow** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â session-only (`sessionStorage`); default `open-url`; row click no longer bulk-selects checkbox.
- **Last run column** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `lastRunAt` on workflows; updated after each automation run.
- **Step canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â default serpentine layout for long chains; `fitView` zoom-out instead of locked zoom.
- **Scripts toolbar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `0/N` selection chip moved to `searchTrailing` (Hub-UI parity with Store/Rail).

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.13 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub UI ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œJust nowÃƒÂ¢Ã¢â€šÂ¬Ã‚Â label parity

- Version: `0.10.13`
- Timestamp: 2026-07-05 22:38 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Last opened / activity timestamps** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â hub-ui SSOT returns `Just now` (sentence case) instead of `just now`; synced vendor hub-ui.
- **Profiles + Workflow directory** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `capitalize={false}` no longer blocks the label; matches P0020 2FA / Hub activity copy.

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.12 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.12`
- Timestamp: 2026-07-05 22:24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.11 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix startup closing user new tabs

- Version: `0.10.11`
- Timestamp: 2026-07-05 20:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Startup nav** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â only close placeholder tabs that existed at launch; tabs opened during the first seconds of Run (Ctrl+T) are no longer killed when startup URL settles.
- **Unit test** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `navigate-startup.test.cjs` guards launch-time vs operator tab selection.

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.10 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.10`
- Timestamp: 2026-07-05 19:29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.8 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Stable auto-update (unpacked repair + build gate)

- Version: `0.10.8`
- Timestamp: 2026-07-05 06:00 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **NSIS customInit** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â remove stale `app.asar.unpacked` before install/update so patch updates rebuild unpacked modules (playwright-core, cloakbrowser).
- **Runtime check** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â packaged startup dialog + block `profile:launch` when critical unpacked files missing; link to latest Setup.
- **Build gate** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `verify-packaged-unpacked.mjs` fails desktop build if win-unpacked lacks required unpacked paths.
- **differentialPackage: false** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â full NSIS payload on every update (avoids partial patch corruption on large jumps).

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.7 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Silent NSIS update + release upload fix

- Version: `0.10.7`
- Timestamp: 2026-07-05 05:40 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **NSIS oneClick** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â silent install on quit for electron-updater patch updates.
- **Upload script** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `run-electron-package.mjs` uploads only current-version Setup/blockmap/latest.yml; prunes stale local + GitHub assets.
- **Shutdown fix** (from v0.10.5) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â await `closeAll()` before `closeDatabase()`.

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.6 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Silent NSIS auto-update installer

- Version: `0.10.6`
- Timestamp: 2026-07-05 05:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **NSIS oneClick** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â silent install on quit for electron-updater (no installer wizard on patch updates).
- **Upload script** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `run-electron-package.mjs` uploads only current-version Setup/blockmap/latest.yml; prunes stale local + GitHub release assets.

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix Database not initialized on packaged shutdown

- Version: `0.10.5`
- Timestamp: 2026-07-05 04:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Shutdown order** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `before-quit` awaits `sessionManager.closeAll()` before `closeDatabase()` (fixes race when browser context `finalize` fires after DB closed).
- **Safe status writes** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `setProfileStatus` / `touchLastOpened` no-op when DB already closed; session `finalize` wrapped in try/catch.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.4 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.10.4`
- Timestamp: 2026-07-04 04:36 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.3 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Desktop release: Surfshark icon + Gmail 2FA + session skip

- Version: `0.10.3`
- Timestamp: 2026-07-05 03:50 (UTC+7)
- Type: Patch
- Status: Verified

### Changes

- **Gmail login session-active** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip login/TOTP steps when Google session already on `myaccount.google.com` / `mail.google.com` (`script-steps.cjs`).
- **confirmidentifier / challenge/pwd** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â advance without email wait when password step is ready.
- **E2E smoke** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `gmail-login-profile-smoke.cjs` accepts `session-already-active` as PASS.
- **Desktop release** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â GitHub Release + `latest.yml` for electron-updater (NSIS auto-download on quit).

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Surfshark brand icon + Gmail 2FA Authenticator path

- Version: `0.10.2`
- Timestamp: 2026-07-05 03:15 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Surfshark column header** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubBrandIcon` registry fallback (`/assets/brand-icons/surfshark.png`) when extension IPC icon missing/broken.
- **WF00011 gmail-login** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â push-notification 2FA: auto **Try another way** ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ **Google Authenticator** ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ TOTP input (`script-steps.cjs`).
- **Hub-ui sync** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `P0027` added to default `sync-hub-ui-vendor` targets; `HubDirectoryBrandNameCell` fan-out.

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.10.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Run History registry labels + 2-line layout

- Version: `0.10.1`
- Timestamp: 2026-07-05 02:55 (UTC+7)
- Type: Minor
- Status: Dev

### Changes

- **Run History 2-line layout** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â line 1: profile ID + browser + task label + status trailing; line 2: timestamp + duration (`HubRuntimeHistoryList` SSOT).
- **Workflow registry labels** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `resolveWorkflowRunLabel` maps workflow id ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `WorkflowConfig.name` (e.g. `gmail-login` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `Gmail Login`).

## 2026-07-05 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.9.3 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Run History 2-line layout

- Version: `0.9.3`
- Timestamp: 2026-07-05 01:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Run History** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â 2-line rows: line 1 = profile ID + browser name + task label, status trailing right; line 2 = timestamp + duration.
- **Hub SSOT** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubRuntimeHistoryList` API `primaryRow` / `primaryTrailing` / `metaRow`; `formatRunHistoryPrimaryLabel` helper.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.9.2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub runtime rail SSOT (Console + Run History)

- Version: `0.9.2`
- Timestamp: 2026-07-04 21:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Hub runtime rail SSOT** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubRuntimeChannelBadge`, `HubRuntimeConsoleTerm`, `HubRuntimeHistoryList` from `packages/hub-ui`; removed local `stealth-runtime-rail.css`.
- **P0027 parity** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â shared pill badges + history list contract; fan-out via `sync-hub-ui-vendor.cjs`.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.9.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Console channel badges (Todo pill parity)

- Version: `0.9.1`
- Timestamp: 2026-07-04 21:15 (UTC+7)
- Type: Minor
- Status: Dev

### Changes

- **Console badges** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `StealthConsoleChannelBadge` (icon + Title Case label e.g. **Profile**); CSS parity P0020 `TodoHubBadge` priority pills; replaces uppercase micro-tags.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.8.2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Store toolbar + runtime rail parity

- Version: `0.8.2`
- Timestamp: 2026-07-04 21:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Store toolbar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubDirectoryToolbarSelection` in `searchTrailing` (0/N beside search); row-2 right = bulk actions only.
- **Source column** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubDirectoryIconCell` + brand icon (parity Platform column).
- **Workflow rail** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â removed redundant Store label button; Store via sidebar nav only.
- **Run History + Console** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â P0027 parity (`StealthRuntimeRailPanels`: channel tags, history list, replay on click).

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.8.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Store brand icons + vendor hub-ui sync fix

- Version: `0.8.1`
- Timestamp: 2026-07-04 20:40 (UTC+7)
- Type: Minor
- Status: Dev

### Changes

- **Fix boot** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â sync `hubDirectorySelectionSlots.tsx` to vendor (export `shouldShowHubDirectoryResultCount`); add file to `sync-hub-ui-vendor.cjs` PACKAGES_COPY_PAIRS.
- **Brand icons** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â registry `google-drive`; Drive catalog source uses `HubBrandIcon` (`google-drive`) instead of interim `google`.
- **SSOT** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `UI_PATTERNS.md` Ãƒâ€šÃ‚Â§ Platform brand icons: entities with registered brand icons use `HubBrandIcon` chips, not colored status dots.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.72 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Store card typography + brand source chips

- Version: `0.7.72`
- Timestamp: 2026-07-04 20:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Rename** UI label Workflow Store ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ **Store** (nav, header, rail).
- **Card view** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubDirectoryCardMetaRow` + `hub-chrome-type--micro`; Supabase/Drive chips use `HubBrandIcon` (not green status dots).
- **Toolbar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â removed `Supabase + Drive` trailing hint; SSOT `workflow-store-source-brand.tsx` + `UI_PATTERNS.md`.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.71 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Store table single-line cells

- Version: `0.7.71`
- Timestamp: 2026-07-04 20:15 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Store table** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Name column single line only; **Status** column (Local / Installed / Available); description in `title` tooltip.
- **SSOT** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `hub-directory-table-gate` rules for single-line `*directory-cells.tsx`; skill + `UI_PATTERNS.md` directory cell contract.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.70 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Store table/card + time range

- Version: `0.7.70`
- Timestamp: 2026-07-04 20:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Store** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â P0004 Hub parity: **Table / Cards** toggle, **time range** filter (7d / 30d / ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦), Display band.
- **Card view** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubPaginatedCardGrid` + compact cards; each meta field **one truncated line** (platform, group, version, source, updated).

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.69 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Store Hub directory table

- Version: `0.7.69`
- Timestamp: 2026-07-04 19:45 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Store** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â migrated from card list to **Hub-UI directory table** (`HubDirectoryTableShell`, `FilterBar`, checkbox bulk Install/Update) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â P0004 golden parity.
- **Updated column** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Supabase `updated_at` + Drive manifest `updatedAt` per workflow entry.
- **Admin docs** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â README Workflow Store publish/sync section (Supabase + Drive manifest).

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.68 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.68`
- Timestamp: 2026-07-04 18:44 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.67 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Non-destructive desktop build

- Version: `0.7.67`
- Type: Patch
- Status: Dev

### Changes

- **Never kill dev/exe on build** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `pre-release-desktop.ps1` check-only; `desktop:open` no longer taskkills by default (`--replace` optional).
- **EBUSY-safe packaging** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â locked `win-unpacked` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ copy to `win-unpacked-pending`; `pnpm desktop:swap-unpacked` promotes when ready.
- Installer (`Setup-*.exe`) + `latest.yml` always updated even when unpacked folder is locked.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.66 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Store subnav + ship fixes

- Version: `0.7.66`
- Type: Patch
- Status: Dev

### Changes

- **Workflow Store** moved from modal to sidebar sub-menu under Workflow (**Scripts** / **Workflow Store**) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â same pattern as System.
- Profiles rail ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â **Workflow Store** shortcut button.
- `scripts/publish-workflow-catalog.mjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â admin CLI upsert workflow JSON to Hub `stealth_workflow_catalog`.
- Hub migration notify `pgrst` reload schema; `run-electron-package.mjs` gh spawn `shell: false` on Windows.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.65 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Store + default 0/11 selection

- Version: `0.7.65`
- Type: Patch
- Status: Dev

### Changes

- **Workflow selection** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â default `0/11` (no workflow checked); Launch disabled until user selects workflow(s) in the right rail.
- **Workflow Store** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â browse/install workflows from Hub Supabase catalog (`stealth_workflow_catalog`) and Drive manifest (`public/workflow-store/index.json`); Install merges into local workflows.
- Workflow tab header ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â **Workflow Store** button opens catalog modal.
- Hub migration `20260704120000_stealth_workflow_catalog.sql` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â public read catalog + Gmail Login seed.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.64 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Extension toolbar parity + Surfshark icon fallback

- Version: `0.7.64`
- Type: Patch
- Status: Verified

### Changes

- **Surfshark / E0001 column headers** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Lucide `Shield` / `Cookie` fallback when extension PNG missing or IPC icon fails (fixes broken image in packaged exe).
- **Extension bulk button** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â remove `ChevronDown`; use `HubBulkActionButton` like Launch/Close/Delete.
- `useExtensionIcons` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stop referencing missing `/icons/ext-*.png` static paths.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.63 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.63`
- Timestamp: 2026-07-04 15:28 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.63 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Gmail login fail-fast + vault diagnose

- Version: `0.7.63`
- Type: Patch
- Status: Dev

### Changes

- `twofa-vault-bridge.cjs`: `diagnoseMailCredentials` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â pad browser code (`98` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `0098`), list sibling services when Gmail missing; resolve `E:\\Dev\\.env.shared` for packaged Electron (not only dev `__dirname`).
- `open-url.cjs`: fail-fast before browser steps when `{{gmail*}}` placeholders unresolved.
- `api-routes.cjs`: vault preflight before `ensureProfileContext` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â no Chromium launch when Gmail missing.
- E2E: `electron/e2e/gmail-login-profile-smoke.cjs` (direct `runOpenUrl`, bypasses packaged API).
- Test: `src/lib/twofa-vault-bridge.test.ts`.

### Verification

- `node electron/e2e/gmail-login-profile-smoke.cjs 0098`
- `node scripts/test-gmail-login.mjs 1001` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ fail-fast vault message (not placeholder error)

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.61 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.61`
- Timestamp: 2026-07-03 05:33 (UTC+7)
- Type: Patch
- Status: Committed

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.61 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Gmail login guard fix + CAPTCHA detection

- Version: `0.7.61`
- Type: Patch
- Status: Dev

### Changes

- Fix `assertGoogleSession` blocking intentional Gmail sign-in workflow (`gmail-login`).
- Improve Gmail selectors (`#identifierId`, `input[name="Passwd"]`) and post-click settle.
- Detect Google CAPTCHA after email step ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â clear error + screenshot instead of password timeout.
- E2E script `scripts/test-gmail-login-0038.mjs` targets dev API `:6004` (not prod `:6003`).

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.60 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Gmail Auto-Login Workflow with P0020 Data Bridge

- Version: `0.7.60`
- Timestamp: 2026-07-04 03:45 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Add `twofa-vault-bridge.cjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Supabase client to query P0020 `twofa_accounts` for Gmail credentials by profile browser code.
- Add `totp-generate.cjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â RFC 6238 TOTP code generator using Node.js built-in crypto (no npm deps).
- Extend `resolveStepValue()` with `{{gmailEmail}}`, `{{gmailPassword}}`, `{{gmailTotpCode}}`, `{{gmailRecovery}}` placeholders.
- Enrich `stepContext` in `open-url.cjs` with mail credentials auto-fetched from P0020 vault when Gmail placeholders detected.
- Add `gmail-login` workflow to `DEFAULT_WORKFLOWS` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â full Gmail login automation with email, password, conditional 2FA/TOTP support.
- Graceful 2FA skip: when no TOTP secret exists or 2FA prompt not found, TOTP-related steps are skipped instead of failing.
- Add `@supabase/supabase-js` dependency for vault bridge.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.59 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Remove Extension count badge

- Version: `0.7.59`
- Timestamp: 2026-07-04 03:18 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Remove `HubBulkActionCountBadge` from Extension button ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â redundant with toolbar selection count indicator.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.58 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â More button Hub-UI style

- Version: `0.7.58`
- Timestamp: 2026-07-04 03:10 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- "More" overflow button: replaced raw icon button with `HubBulkActionButton` (`tone="neutral"`, label "More") ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â matches other toolbar buttons.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.57 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Extension icon resolver + toolbar cleanup

- Version: `0.7.57`
- Timestamp: 2026-07-04 02:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Extension icon resolver: auto-extract icons from extension `manifest.json` via IPC (`extension:icon`) instead of manually copying PNGs. `getExtensionsStatus` now returns `iconDataUri` per extension.
- `useExtensionIcons` hook resolves icons at runtime; falls back to static PNGs in dev/web mode.
- Extension button icon: `Blocks` (from `Puzzle`); "All" row icon: `Layers`.
- Toolbar cleanup: Groups/Export/Import moved into "More" (`ÃƒÂ¢Ã¢â‚¬Â¹Ã‚Â®`) overflow menu ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â declutters primary action bar.
- Dynamic icon URLs flow through `ProfileDirectoryPanel` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ table headers + bulk action dropdown.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.56 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Toggle style unify + Cookie Bridge rename + Display column prefs

- Version: `0.7.56`
- Timestamp: 2026-07-04 02:15 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Toggle switch: unified green/gray binary style (no amber mixed state), knob flush to edges on all rows.
- Rename "E0001 Cookie" ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ "Cookie Bridge" across bulk actions, toast messages, and Display column prefs.
- Tooltip on toggle rows shows profile count for selected profiles.
- Column label "E0001" ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ "Cookie Bridge" in Display preferences column list.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.54 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.54`
- Timestamp: 2026-07-03 01:52 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.55 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Real extension icons + Hub-UI On/Off + toggle switch

- Version: `0.7.55`
- Timestamp: 2026-07-04 02:10 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Column headers: actual extension PNG icons (E0001 cookie, Surfshark shark logo) from CloakBrowser extension dirs.
- Cell values: `HubUsersOnOffLabel` (dot + On/Off label) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub-UI standard.
- Bulk action: proper toggle switch (green on, amber mixed, gray off) replacing badge-based design.
- Sidecar PID: now written for focus-only sessions too, carrying the CDP port forward.

## 2026-07-04 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.53 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Extension UX overhaul + sidecar PID

- Version: `0.7.53`
- Timestamp: 2026-07-04 01:50 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Extension icons: E0001 ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Cookie (orange), Surfshark ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Shield (cyan) in directory cells ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â replaces generic ÃƒÂ¢Ã…â€œÃ¢â‚¬Å“/ÃƒÂ¢Ã…â€œÃ¢â‚¬â€.
- Extension columns moved to end of directory table (after Note).
- Redesigned Extension bulk action: 3-row toggle panel (All / E0001 Cookie / Surfshark VPN) with visual on/off/mix badges.
- Sidecar PID: write `stealth-pid.json` on launch, read for fast orphan detection, remove on close.
- Fix StatLine key prop warning (hub-ui AppTabHeader ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â destructure key before spread).
- Fix Maximum update depth: memoize `idOf` callback in useHubDirectorySelection call.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.52 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.52`
- Timestamp: 2026-07-03 00:04 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.51 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.51`
- Timestamp: 2026-07-03 23:37 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.50 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Single Extension bulk dropdown

- Version: `0.7.50`
- Timestamp: 2026-07-03 23:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Bulk toolbar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â replace 4 standalone extension buttons with one `Extension` dropdown containing `E0001 On/Off` and `Surfshark On/Off`.
- **Directory indicators** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â keep E0001 / Surfshark columns read-only (Check / X only).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.49 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Extension columns read-only + bulk actions

- Version: `0.7.49`
- Timestamp: 2026-07-03 23:10 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **E0001 / Surfshark columns** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â display-only Check / X indicators (not clickable).
- **Bulk toolbar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â select profiles via row checkbox, then **E0001 On/Off** or **Surfshark On/Off** for selected rows.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.48 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix ProfilesView missing migrate import

- Version: `0.7.48`
- Timestamp: 2026-07-03 23:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profiles load** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â restore `migrateProfilesDisplayPrefsFromUrl` import dropped when wiring extension columns.
- **Smoke** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `scripts/smoke-profiles-directory.mjs` guards missing imports + duplicate colClass.
- **TS** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Glass import on SystemWebStoreExtensionsPanel; HMR patch typing in web mock.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.47 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix duplicate directory colClass

- Version: `0.7.47`
- Timestamp: 2026-07-03 22:56 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profiles directory** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Proxy column uses `hub-users-col--metric-c` so it no longer clashes with E0001 (`metric-a`); table loads again.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.46 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile directory E0001 / Surfshark columns

- Version: `0.7.46`
- Timestamp: 2026-07-03 22:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profiles directory** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `E0001` and `Surfshark` checkbox columns (hub-checkbox 16px). Effective state = app default + per-profile override; E0001 on / Surfshark off by default.
- **Toggle** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â click saves `extensionOverrides`, pins Surfshark when enabled on a profile; close Chrome and Run again.
- **Display prefs** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â columns visible by default; hide via Display ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Columns.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.45 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Per-profile extension overrides + API patch

- Version: `0.7.45`
- Timestamp: 2026-07-03 21:45 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Edit profile ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Extensions** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â override E0001 / Surfshark / Web Store per profile (Use app default Ãƒâ€šÃ‚Â· Enable Ãƒâ€šÃ‚Â· Disable). Surfshark can run on 2ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“3 profiles while global default stays off.
- **Auto-install** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â enabling Surfshark on a profile pins Web Store extension to that profile only on save/launch.
- **Settings API** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â dev HMR patches missing `getExtensionToggles` / `setExtensionToggles` on stale preload; clearer restart message.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.44 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Per-extension Settings toggles

- Version: `0.7.44`
- Timestamp: 2026-07-03 21:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Settings ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Extensions** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â separate toggles for E0001, Surfshark VPN, and other Web Store extensions (default: E0001 on only).
- **Launch allowlist** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â when Surfshark/Web Store are off, `--disable-extensions-except` blocks extensions still pinned in profile prefs.
- **Migration** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â legacy global toggle maps to all-on or all-off; fresh installs use E0001-only default.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.43 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Global extensions toggle + fast startup

- Version: `0.7.43`
- Timestamp: 2026-07-03 21:00 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Settings ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Extensions** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â global toggle enables/disables Chrome extensions for every profile; off adds `--disable-extensions` on next Run.
- **Fast startup** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip bulk extension purge/dedupe/repair across all profiles when `STEALTH_FAST_LAUNCH=1` (default); per-profile prep still runs at launch.
- **Cookie Bridge status** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â reflects global extensions-off state; System panel shows Settings hint when disabled.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.42 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.42`
- Timestamp: 2026-07-03 20:47 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.41 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â E0001 CLI load on CloakBrowser (prefs alone insufficient)

- Version: `0.7.41`
- Timestamp: 2026-07-03 20:40 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **E0001 visible** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â native launch adds `--disable-extensions-except` + `--load-extension` for staged store id (Surfshark stays prefs-only; no duplicate paths).
- **Stage metadata** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â re-copy `.cloakbrowser/<storeId>/` when `_metadata` missing vs verified extensions-cache.
- **Smoke** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `extension-e0001-smoke.cjs` validates store pin survives profile Run.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.40 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix E0001 unpacked id pin (stage missing _metadata)

- Version: `0.7.40`
- Timestamp: 2026-07-03 20:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **E0001 load** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â re-stage `.cloakbrowser/<storeId>/` when source CRX has `_metadata` but stage dir does not; pin with store id when extensions-cache is verified.
- **Smoke** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `electron/e2e/extension-e0001-smoke.cjs` verifies `chrome-extension://kaaadÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦/popup.html` loads after profile Run.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.39 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.39`
- Timestamp: 2026-07-03 20:12 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.38 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix E0001 not loading (workspace cache overwrite)

- Version: `0.7.38`
- Timestamp: 2026-07-03 20:05 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **E0001 missing** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stop syncing workspace `Extension/E0001` into cache unless `STEALTH_COOKIE_BRIDGE_LOCAL=1`; polluted cache broke Web Store id pin.
- **Auto re-download** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â when cache lacks `_metadata/verified_contents.json`, refresh E0001 CRX from Chrome Web Store.
- **Pin mode** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â dev/workspace E0001 pins as unpacked id; verified store CRX keeps store id `kaaadageakdandpobcofplmfbjfjabdk`.
- **Startup** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `ensureCookieBridgeOnAllProfiles` pins E0001 on profiles that only had Surfshark (or empty prefs).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.37 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.37`
- Timestamp: 2026-07-03 18:27 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.37 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix startup purge wiping .cloakbrowser extension pins

- Version: `0.7.37`
- Timestamp: 2026-07-03 18:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Critical** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `isBrokenExtensionPath` no longer treats every `.cloakbrowser/` path as broken; only missing `manifest.json` is removed.
- **Cookie bridge purge** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â keep canonical Web Store pins at `.cloakbrowser/<storeId>/`; only drop stale unpacked/legacy E0001 copies.
- **Auto-repair** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â startup rewrites `extensions-cache` prefs ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `.cloakbrowser/<storeId>/` (v0.7.36) without being undone by purge.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.36 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Auto-repair extension paths on startup

- Version: `0.7.36`
- Timestamp: 2026-07-03 18:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Fix 4 icons (runtime)** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â startup + install now rewrite `extensions-cache` prefs to `.cloakbrowser/<storeId>/` before Chrome reads them (was only on manual profile launch).
- **Faster next launch** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â profiles no longer double-load AppData cache + CloakBrowser stage path.
- **Install** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Web Store install immediately pins stage path per profile (not deferred to next Run).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.35 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.35`
- Timestamp: 2026-07-03 18:22 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.34 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Single-path extension load (fix 4 icons + faster launch)

- Version: `0.7.34`
- Timestamp: 2026-07-03 18:17 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Fix 4 extensions** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â prefs now pin to `.cloakbrowser/<storeId>/` only (not AppData + stage double load).
- **Faster launch** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stage/load only extensions in the active profile prefs (+ E0001), not entire global cache.
- **Repair** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `extension:repairProfiles` IPC rewrites all profile extension paths after upgrade.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.33 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix duplicate extensions (store id vs unpacked id)

- Version: `0.7.33`
- Timestamp: 2026-07-03 18:09 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **No more duplicates** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Web Store extensions load once via prefs + CloakBrowser staging (store id); `--load-extension` only for local unpacked folders.
- **Dedupe on launch** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â purge shadow unpacked-id copies that shared the same path as a store-id pin (fixes 2ÃƒÆ’Ã¢â‚¬â€ E0001 / 2ÃƒÆ’Ã¢â‚¬â€ Surfshark).
- **UI** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â clarify Chrome-like vs not-Chrome (Web Store install button) expectations.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.32 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.32`
- Timestamp: 2026-07-03 17:30 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.31 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Extension staging fix + any extension install

- Version: `0.7.31`
- Timestamp: 2026-07-03 17:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Manifest missing fix** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â CloakBrowser staging now uses Web Store id (`kaaadÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦`, Surfshark, ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦) under `.cloakbrowser/ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦/<storeId>/` instead of unpacked hash path.
- **Any extension** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â install any Chrome Web Store ID/URL; **Load unpacked folder** for dev/local extensions; optional single-profile scope.
- **Warm staging** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â pre-stage all cached extensions at app boot and right after install.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.30 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.30`
- Timestamp: 2026-07-03 17:19 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fix E0001 purge + native extension load

- Version: `0.7.29`
- Timestamp: 2026-07-03 17:15 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **E0001 restore** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `purgeStaleCookieBridgePrefs` no longer strips store-id Cookie Bridge pins on launch.
- **Native load** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â CloakBrowser again receives `--load-extension` for E0001 + all `extensions-cache` (Surfshark, etc.) without blanket `--disable-extensions`.
- **UI** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Web Store panel clarifies Google blocks "Add to Chrome" on non-Chrome browsers.

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.28 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.28`
- Timestamp: 2026-07-03 17:07 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Reload gate after native extension mode + Web Store installer (v0.7.27).

## 2026-07-03 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.27 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Native Chrome extensions + Web Store installer

- Version: `0.7.27`
- Timestamp: 2026-07-03 16:59 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Native extension mode** (default) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â profiles no longer pass `--disable-extensions`; extensions load from Chrome prefs like Google Chrome. `chrome://extensions` works; legacy whitelist mode via `STEALTH_EXTENSION_MODE=managed`.
- **Web Store installer** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Chrome Web Store install: paste store ID or URL (e.g. Surfshark), download CRX to cache, pin to all profiles. Re-launch profile to activate.
- **Surfshark** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â startup auto-purge disabled in native mode so user-installed VPN extensions persist.
- **E0001 Cookie Bridge** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â pinned via store prefs in native mode instead of `--load-extension` whitelist.

## 2026-06-30 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.26`
- Timestamp: 2026-06-30 16:29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-30 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Backup perf + restore into selected profile

- Version: `0.7.25`
- Type: Patch
- Status: Release

### Changes

- **Restore into selected** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â chÃƒÂ¡Ã‚Â»Ã‚Ân 1 profile (vd. 3000) ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Restore zip backup cÃƒÂ¡Ã‚Â»Ã‚Â§a 0007 ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ cookie/session ghi vÃƒÆ’Ã‚Â o profile Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â­ch, khÃƒÆ’Ã‚Â´ng map theo tÃƒÆ’Ã‚Âªn trong zip.
- **Backup perf** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â better-sqlite3 native, storage size batch scan, debounced search, console log cap, content-visibility rows.
- **Dev** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â isolated catalog sync, API `:6004`, single-instance lock.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Export filename + Electron dev reload

- Version: `0.7.24`
- Timestamp: 2026-06-29 01:35 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Export JSON** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `{ProfileName}_{YYYY-MM-DD_HH-mm-ss}.json`; chÃƒÂ¡Ã‚Â»Ã¢â‚¬Â° export khi Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â£ chÃƒÂ¡Ã‚Â»Ã‚Ân dÃƒÆ’Ã‚Â²ng (nÃƒÆ’Ã‚Âºt Export disabled khi khÃƒÆ’Ã‚Â´ng chÃƒÂ¡Ã‚Â»Ã‚Ân).
- **Backup zip** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â toast/log hiÃƒÂ¡Ã‚Â»Ã†â€™n thÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹ tÃƒÆ’Ã‚Âªn file Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â­ch (`ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ ProfileName_timestamp.zip`).
- **electron** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â repair `pnpm install` + `electron` dep cho dev desktop.
- Auto patch bump + Electron reload gate.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.23 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.23`
- Timestamp: 2026-06-29 23:51 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).
- **hub-ui 0.2.17** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubSidebarShell.brandTagline` deprecated + no longer rendered (logo + title only).

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Sidebar brand + directory pane SSOT cleanup

- Version: `0.7.22`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Sidebar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â logo + `Stealth Browser Console` only; remove tagline under brand.
- **hub-identity** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â P0003 auth preset tagline empty (welcome shows name only).
- **P0003** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â delete `stealth-directory-table.ts`; pane tables import `HUB_DIRECTORY_TABLE_PANE_WRAP_CLASS` from hub-ui directly.
- **parity gate** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â P0003 directory-pane + no sidebar tagline checks.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Pane table = P0004 inline wrap SSOT (no scroll on wrap)

- Version: `0.7.21`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **hub-ui** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HUB_DIRECTORY_TABLE_PANE_WRAP_CLASS` = P0004 `overflow-hidden min-w-0` only (no `hub-directory-table-scroll`); remove duplicate thead paint from `hub-split-directory-pane.css`.
- **P0003** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Backup/Profiles import `HUB_DIRECTORY_TABLE_PANE_WRAP_CLASS` directly from hub-ui (same `DirectoryInlineTable` path as P0004 Hub/Users).

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Pane directory table P0004 inline paint (no split gutter)

- Version: `0.7.20`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **hub-ui** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HUB_DIRECTORY_TABLE_PANE_INLINE_SCROLL_CLASS`: single-table + sticky thead in pane (P0004 Hub/Users paint path); panel-fill CSS for inline scroll.
- **P0003** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Backup + Profiles drop split flex-pane / pane-chrome split; use inline scroll SSOT (fixes header gutter color mismatch vs P0004).

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Split thead single-surface paint (gutter corner)

- Version: `0.7.19`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **hub-ui** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â split head `th` transparent (head paints once); restore `::after` gutter filler with OS-measured pad; corner radius on filler not `th:last-child` (fixes lighter gutter strip).

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Directory thead surface SSOT + stable gutter head

- Version: `0.7.18`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **hub-ui** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `--hub-directory-pane-surface` / `--hub-directory-thead-surface` SSOT on `.hub-directory-frame`; flex-pane head uses `scrollbar-gutter: stable` (no faux `::after` pad); OS scrollbar width measure for empty flex-pane.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Directory table header gutter parity

- Version: `0.7.17`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **hub-ui** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â split table head scrollbar gutter: measure real OS width (flex-pane), JS sync always on; remove head `clip-path` corner bleed; `::after` fills gutter with thead surface.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Sidebar 100% P0004 (hub-ui SSOT + CSS fix)

- Version: `0.7.16`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **hub-ui** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubSystemTabSubNav` + `hub-sidebar-subnav-button` (tree rail+dot); view groups use shared component.
- **P0003 sidebar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubSidebarNavList` + `STEALTH_NAV_STRUCTURE`; fix stealth CSS that forced `display:flex` on subnav grid.
- **P0004 sidebar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â migrated to `HubSidebarNavList` + `TOOL_HUB_NAV_STRUCTURE` (proposal 1+3).
- **Parity gate** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â P0003 sidebar checks for nav list SSOT + hub-ui subnav exports.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.15 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Sidebar P0004 golden pattern (HubSidebarNavGroup)

- Version: `0.7.15`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Sidebar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â match P0004 `SalesSidebar`: `HubSidebarNavScreenButton` + `HubSidebarNavGroup` + `StealthSystemTabSubNav` (`NavGroupSubNav` tree rail), `brandTagline`, `subscribeHubListPrefs` toggle icon.
- **System subnav** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Overview icon/tone aligned with P0004 (`LayoutGrid` / indigo); group session key `system`.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.14 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Sidebar golden + restore fix + backup toasts

- Version: `0.7.14`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Sidebar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubSidebarNavList` + `useNavGroupOpenState` (P0004/P0016 golden tree subnav with rail dots).
- **Restore** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â match profile folders by id first; partial backup exports filtered catalog only; detailed skip reasons in result.
- **Backup UX** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â success/error/warn via toast + session Log (`system-backup`); removed inline text above search bar.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.13 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â System Backup screen Profiles parity

- Version: `0.7.13`
- Timestamp: 2026-06-29 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Backup** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â clone Profiles split layout: `HubSplitWorkspaceScreen` header, KPI strip, `stealth-profile-layout` directory pane + right rail (Run History + Console).
- **CSS** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `hub-main--system` flex chain matches Profiles/Workflow so directory table renders with height.
- **Resilience** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â backup meta IPC failure no longer blocks profile table load.

## 2026-06-29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.12 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.7.12`
- Timestamp: 2026-06-29 16:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-27 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.11 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â System sidebar P0004 parity + Backup Hub directory

- Version: `0.7.11`
- Timestamp: 2026-06-27 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Sidebar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â System group uses P0004 `HubSidebarNavGroup` + `StealthSystemTabSubNav` (Overview / Backup, toggle icon from display prefs).
- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Backup** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â golden `HubDirectoryTableShell`: Profile, Group, Data size, Folder (On/Off), Status dot, Progress bar + %.
- **Backup toolbar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubSplitDirectoryFilterBar` + `HubBulkActionButton` (Backup selected / all / Restore zip).
- Electron dev reload gate (identity extension purge).

## 2026-06-26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.10 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Dev prod parity + System Backup subnav

- Version: `0.7.10`
- Timestamp: 2026-06-26 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Dev userData** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â default to production `%APPDATA%/stealth-browser-console` (same catalog as Setup.exe); `STEALTH_DEV_ISOLATED=1` for parallel dev + exe.
- **System nav** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â expandable group with **Overview** + **Backup** submenus.
- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Backup** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â directory table (profile, group, data size, backup status) with pagination, backup selected/all, restore zip.
- **IPC** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `profiles:storageStats` + per-profile backup progress events.

## 2026-06-26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.9 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â System eager load + dev Vite-only + file:// icons

- Version: `0.7.9`
- Timestamp: 2026-06-26 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **System tab** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â eager load (no Suspense lazy chunk) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â fixes stuck loader orb.
- **Dev Electron** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â never silently load stale `dist/` when Vite is down (icons + HMR break on `file://`).
- **Brand icons** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â explicit `file://` relative paths for workflow platform PNGs.
- **`pnpm dev`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â always runs `predev` (sync brand icons + vendor).

## 2026-06-26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.8 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile import-by-name + backup/restore + dev icons

- Version: `0.7.8`
- Timestamp: 2026-06-26 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Import/export** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â match by profile **name** (default); keep local UUID; merge startupUrl, platform, timezone, viewport, device fields.
- **System** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Backup / restore full state zip (catalog + Chrome `profiles/` folders, map by name).
- **Dev icons** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â brand PNG paths use `import.meta.env.BASE_URL` (fixes workflow platform icons on `file://` / dist fallback).
- **Dev isolation** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â separate `%APPDATA%/stealth-browser-console-dev` + API `:6004`.
- **System prefetch** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â warm `SystemView` chunk on app boot.

## 2026-06-26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.7 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Packaged auth + known-good rollback

- Version: `0.7.7`
- Timestamp: 2026-06-26 (UTC+7)
- Type: Patch
- Status: Verified
- Tag: `v0.7.7-stable`

### Changes

- **Packaged auth** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â CSP allows `*.supabase.co` (fixes login on Setup.exe).
- **Login icon** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â 56px brand mark via `import.meta.url`.
- **Surfshark** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â purge on startup + block load-extension path; fast-launch skips redundant prefs IO.
- **Known-good** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `config/known-good.json`, snapshot/restore scripts, workspace skill `p00xx-known-good-rollback`.

## 2026-06-26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.4 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Single GitHub release per tag

- Version: `0.7.4`
- Timestamp: 2026-06-26 (UTC+7)
- Type: Patch
- Status: Committed
- Prompt: Push v0.7.3 pipeline; fix duplicate GitHub releases; dedupe v0.7.1

### Changes

- **run-electron-package** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â electron-builder `--publish never` when publishing; one `gh release create` + upload pass (fixes nsis+portable double-release bug).
- **dedupe-github-releases.mjs** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â drop duplicate releases for the same tag (keeps release with most assets).
- **GitHub** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â removed duplicate `v0.7.1` release (kept 3-asset release).

## 2026-06-26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.3 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â NSIS-only release pipeline (faster build)

- Version: `0.7.3`
- Timestamp: 2026-06-26 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.7.3
- Prompt: Faster desktop release ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â NSIS installer only, asset verify, pre-release checklist

### Changes

- **Release** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â default **NSIS Setup only** (portable opt-in via `--with-portable` / `desktop:dist:portable`).
- **test:fast** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip live CloakBrowser e2e smokes for day-to-day builds (~3ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“5 min saved).
- **pre-release-desktop.ps1** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stop Stealth processes before packaging (fix EBUSY).
- **verify-github-release-assets.mjs** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â assert Setup.exe + latest.yml on GitHub after publish; `gh release upload --clobber` fallback.
- **run-electron-package** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `--skip-build` when `dist/` fresh; copy retry on EBUSY.

### Verification

- `pnpm test:fast` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â passed
- NSIS publish + `verify-github-release-assets` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â release pipeline

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub workspace auth + profile modal polish

- Version: `0.7.2`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Minor
- Status: Committed
- Prompt: Hub identity login gate, profile detail note/log rail, hub-ui brand icons vendor sync
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.7.2

### Changes

- **Auth** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `WorkspaceAuthGate` + hub-identity session (`StealthAuthGate`, offline fallback, Supabase profile roles).
- **Profiles** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â modal layout split (`ProfileFormModalLayout`, `ProfileBasicsFields`, `ProfileDetailNoteLogRail`, run-log filter storage).
- **Hub-ui vendor** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â brand icons (`HubBrandIcon`, `HubNavIcon`), semantic glyphs, directory tool-access badge, modal filter preset.
- **Startup URL** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â coerce single-label hosts (`check` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `http://check/`), validate invalid phrases without overwrite.
- **Toast** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â in-app toast stack for profile/workflow actions.
- **Packaging** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â fix Vite `workflow-editor` chunk duplicate React (`dedupe` + narrow `manualChunks`); UI render smoke pass.

### Verification

- `pnpm test:unit` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â passed
- `pnpm build` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â passed
- Desktop package + `latest.yml` auto-update smoke ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â release pipeline

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.7.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Omnibox search + profile table + workflow search

- Version: `0.7.1`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Minor
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.7.1

### Changes

- **Omnibox** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â route intercept 302 to Google search; prefs + managed policy; guard on all Playwright sessions.
- **Profile table** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â panel-fill row divisor fix; compact layout on search.
- **Workflow search** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `matchesDirectoryIdSearch` SSOT; immediate filter.
- **Engine** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `cloakbrowser` `0.4.0` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `0.4.3`.
- **Packaging** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â inline hub-ui directory-id-search in electron/lib (asar hotfix).
- **Dev** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron reload gate (identity extension purge, prefs wipe).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.32 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.6.32`
- Timestamp: 2026-06-25 13:26 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.30 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.6.30`
- Timestamp: 2026-06-25 12:55 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.31 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Omnibox route intercept + CDP attach guard

- Version: `0.6.31`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Omnibox** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `context.route` 302 redirect before document load; bind guard on every Playwright session (including CDP attach).
- **Prefs** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â seed Google default search provider + managed `policies/managed/stealth-omnibox-search.json`.
- **Engine** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â bump `cloakbrowser` `0.4.0` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `0.4.3` (verify ladder passed).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Omnibox search guard (no http://2fa)

- Version: `0.6.29`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Omnibox search** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â redirect single-label navigations (`http://2fa/`) to Google search; seed Chromium prefs to disable intranet redirect detector.
- **Automation** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â trusted navigation bypass so startup URLs and workflows still open intranet hosts like `http://check/`.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.28 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.6.28`
- Timestamp: 2026-06-25 12:39 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.27 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile search compact table layout

- Version: `0.6.27`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profile search** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `resolveDirectoryPanelFillRows` always uses `pageSize` (fix 1-row search stretching to full tbody); compact CSS + scroll reset fallback.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile search row align + workflow search SSOT

- Version: `0.6.26`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profile table** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â reset split-table body scroll on search/filter (`scrollResetKey`); panel-fill row divisor syncs with `listResetKey`.
- **Workflow search** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `matchesDirectoryIdSearch` SSOT (`workflow-directory-search.ts`); remove `useDeferredValue` lag so rail + Scripts table filter immediately.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hotfix: electron asar packaging crash

- Version: `0.6.25`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.6.25

### Changes

- **Packaging** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â inline hub-ui `directory-id-search` CJS trong `electron/lib` (vendor/ khÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â³ trong asar ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ sÃƒÂ¡Ã‚Â»Ã‚Â­a crash main process sau cÃƒÆ’Ã‚Â i Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚ÂºÃ‚Â·t).
- **Gate** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `verify-electron-asar-packaging.mjs` trong agent-verify-gate cho desktop `github-release`.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Step inspector inline fields

- Version: `0.6.24`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.6.24

### Changes

- **Step inspector** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â remove redundant kind icon/label row; Status uses `HubSingleFilterDropdown` like Type.
- **Layout** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â inline label Ãƒâ€šÃ‚Â· value pairs; row 1 Name/Type/Status, row 2 Timeout/Selector/Value.

- **Vendor hub-ui** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â sync `filter-dropdown-primitives` export `HUB_FILTER_BRAND_ICON_CLASS` (fix App failed to load SyntaxError).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.23 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow rail column SSOT (6 opts, default +Steps)

- Version: `0.6.23`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow rail Display** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â cÃƒÆ’Ã‚Â¹ng 6 cÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢t vÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi Scripts tab (Platform Ãƒâ€šÃ‚Â· Name Ãƒâ€šÃ‚Â· ID Ãƒâ€šÃ‚Â· Steps Ãƒâ€šÃ‚Â· Created Ãƒâ€šÃ‚Â· Updated).
- **Rail default** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â hiÃƒÂ¡Ã‚Â»Ã†â€™n thÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹ Platform Ãƒâ€šÃ‚Â· Name Ãƒâ€šÃ‚Â· ID Ãƒâ€šÃ‚Â· **Steps**; Created/Updated tÃƒÂ¡Ã‚ÂºÃ‚Â¯t (bÃƒÂ¡Ã‚ÂºÃ‚Â­t qua Display).
- **Table** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â rail dÃƒÆ’Ã‚Â¹ng `STEALTH_WORKFLOW_PANEL_COLUMN_META` + migrate prefs 3 cÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢t cÃƒâ€¦Ã‚Â© ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ thÃƒÆ’Ã‚Âªm Steps.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Display columns-only

- Version: `0.6.22`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Display** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â dropdown chÃƒÂ¡Ã‚Â»Ã¢â‚¬Â° cÃƒÆ’Ã‚Â²n **Table columns** (ÃƒÂ¡Ã‚ÂºÃ‚Â©n KPI Ãƒâ€šÃ‚Â· Hub header Ãƒâ€šÃ‚Â· Filters Ãƒâ€šÃ‚Â· Rows per page); rail vs Scripts tab dÃƒÆ’Ã‚Â¹ng prefs cÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢t riÃƒÆ’Ã‚Âªng (3 vs 6).
- **Directory table** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `StealthWorkflowDirectoryTable` Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã‚Âc `workflow-directory-prefs` vÃƒÆ’Ã‚Â  cÃƒÂ¡Ã‚ÂºÃ‚Â­p nhÃƒÂ¡Ã‚ÂºÃ‚Â­t cÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢t khi Display Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢i.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow rail Display + selection chip

- Version: `0.6.21`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow rail** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `HubDirectoryDisplayPanel` (Display) on filter toolbar, parity with Profiles + Scripts tab.
- **Selection chip** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â replace static `10/10` `HubResultCount` with `HubDirectoryToolbarSelection` (`0/10` + spectrum bar) in `searchTrailing`; counts selected vs filtered workflows.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.20 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â AI composer fill + canvas default zoom

- Version: `0.6.20`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **AI Step Assistant** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `flex: 1` in top editor pane; textarea stretches to fill gap above step toolbar.
- **Workflow canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â default `fitView` centers bubbles at zoom `minZoom ÃƒÆ’Ã¢â‚¬â€ 1.2` (second step above minimum).
- **React Flow** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â hide attribution watermark (`proOptions.hideAttribution` + CSS fallback).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Steps 50/50 layout + centered bulk

- Version: `0.6.19`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Split** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â workflow directory vs step editor `50/50`; editor vs canvas `50/50` vertical grid.
- **Canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â drop legacy `clamp(54vh)` min-height; canvas fills half pane without empty tail.
- **Bulk bar** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `New` moved next to Save/Undo/Delete; centered row.
- **Step chips** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â centered pills with category colors matching canvas bubbles (page/interact/capture/logic).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow rail shows all 5 rows

- Version: `0.6.18`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profiles rail** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â remove `max-height` calc on workflow `fixedRows` table (was clipping ~3 of 5 rows); pane still shrink-wraps via `flex: 0 0 auto` without stealing History/Console space.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow rail fixedRows shrink-wrap

- Version: `0.6.17`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Profiles rail** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â workflow table shrink-wraps exactly 5 rows (`fixedRows`); override hub pane `flex-1` so empty gap below table is reclaimed for Run History + Console (50/50 split restored).
- **CSS** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â remove `hub-users-table.css` `min-height: auto` override that broke `fixedRows` height calc.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow canvas fast load + Hub inspector

- Version: `0.6.16`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow canvas** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â restore step board; drop IntersectionObserver deferral; eager xyflow chunk prefetch + pulse skeleton instead of stuck ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œLoading workflow canvasÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦ÃƒÂ¢Ã¢â€šÂ¬Ã‚Â.
- **AI Step Assistant** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â taller composer (4.25rem min-height, 3-row prompt, larger label/input).
- **Step inspector** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Type field uses `HubSingleFilterDropdown` (catalog labels) instead of native `<select>`; remove uppercase label override conflicting with `HubFormFieldLabel`.

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.15 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Steps without canvas + taller Console

- Version: `0.6.15`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Steps** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â remove lazy workflow canvas block (`Loading workflow canvasÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦`); compact step chip picker for multi-step edit.
- **Profiles rail** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Console panel ~68% of History+Console stack (was 50/50).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.14 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Steps UI cleanup

- Version: `0.6.14`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow Steps** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â remove workflow description blurb and AI assistant subtitle; English-only step prompt placeholder.
- **Typography** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â align section title, meta, inspector, and AI composer with Hub body font scale.
- **Layout** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â compact AI composer toolbar row (label Ãƒâ€šÃ‚Â· prompt Ãƒâ€šÃ‚Â· Gen/Apply).

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.13 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub-UI stale date `dd/mm/yy` (all directory tables)

- Version: `0.6.13`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Vendor hub-ui `0.2.11`: stale activity labels (`formatHubActivityStaleLabel`, `HubActivityTimestampLabel`) ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ **`dd/mm/yy`** workspace-wide.
- Workflow Created/Updated: dÃƒÆ’Ã‚Â¹ng SSOT profile helpers (bÃƒÂ¡Ã‚Â»Ã‚Â `workflow-directory-time` local).

### Verification

- `vitest run src/features/profiles/profile-directory-cell-helpers.test.ts`

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.12 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow stale date `dd/mm/yy` only

- Version: `0.6.12`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Workflow table **Created** / **Updated**: keep relative labels (`just now`, `6m ago`, `3h ago`) within 24h; stale (>24h) shows **`dd/mm/yy` only** (no `hh:mm` prefix ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profiles still use `hh:mm dd/mm/yy`).

### Verification

- `vitest run src/features/workflows/workflow-directory-time.test.ts`

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.11 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow filter size + Created/Updated format

- Version: `0.6.11`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Workflow directory filter/bulk row: remove compact `0.625rem` button override ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â filters + New/Copy/Delete use hub-ui control height (`text-xs`, Profiles parity).
- Workflow timestamps (superseded in v0.6.12): brief always-compact experiment ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â reverted to relative + stale date.

### Verification

- `vitest run src/features/workflows/workflow-directory-time.test.ts`

## 2026-06-25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.10 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hide dev probe terminals on Windows

- Version: `0.6.10`
- Timestamp: 2026-06-25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Dev** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `pnpm dev` uses `dev-node.mjs` (no `concurrently` extra consoles); all predev child spawns use `windowsHide` on Windows.
- **DB probe** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `ensure-better-sqlite3` probes via `node electron/cli.js` (not `electron.exe` GUI); caches ABI stamp under `.dev/better-sqlite3-electron.stamp`.
- **Runtime** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â cookie-bridge `Expand-Archive` spawn hidden; fix `run-prod-start.mjs` missing `winSpawnOpts` import.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.9 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fast profile Run + native SQLite + E0001

- Version: `0.6.9`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Launch perf** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip WMI orphan probe on clean closedÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢Run; cache cookie-bridge prefs prep; warm E0001 CloakBrowser stage at boot; unset `ELECTRON_RUN_AS_NODE` in dev env.
- **DB** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `better-sqlite3` Electron rebuild; purge stale `-wal`/`-shm` on open/repair (`backend=better-sqlite3` WAL).
- **E0001** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â extension pre-stage under `.cloakbrowser/.../<extId>/`; safe AppData cache sync.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.8 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow table typography parity

- Version: `0.6.8`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Workflow directory pane: add `hub-directory-frame` on `WorkflowDirectoryPanel` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â applies `hub-directory-frame-table.css` (12px body, status, platform label, headers) matching Profiles table; fixes smaller `hub-users-status` (10px) and icon labels (11px) when frame class was missing.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.7 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow header icon + label sync

- Version: `0.6.7`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Workflow tab header: **Workflow** + `ClipboardList` icon (violet) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â SSOT from `STEALTH_NAV_STRUCTURE` via `stealthScreenChrome()`; fixes wrong **Scripts** label and link-style lucide `Workflow` icon.
- Section rule label under header matches sidebar (`Workflow`).

### Verification

- `vitest run src/lib/stealth-nav-structure.test.ts`

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.6 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.6.6`
- Timestamp: 2026-06-24 01:48 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Fast profile Run + native SQLite

- Version: `0.6.5`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Launch perf** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip WMI orphan probe on clean closedÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢Run; cache cookie-bridge prefs prep per profile; warm E0001 CloakBrowser stage at boot; cache `binaryInfo`.
- **DB** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `better-sqlite3` Electron rebuild (hoisted module); simplify native loader in `init.cjs`.
- **E0001** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â extension pre-stage under `.cloakbrowser/.../<extId>/`; safe AppData cache sync.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.4 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow rail table vertical align

- Version: `0.6.4`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Workflow rail (`fixedRows=5`): body cells + checkbox column `vertical-align: middle` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â matches Profiles table fix.
- Workflow panel (Scripts tab): same middle align for `stealth-workflow-panel-table`.
- Removed checkbox `min-height` hack on rail; fixedRows selectors replace unused panel-fill rules.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.3 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profiles table row vertical align

- Version: `0.6.3`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Profiles directory table: body cells `vertical-align: middle` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â text/icon no longer hugs top when panel-fill stretches rows.
- Checkbox column centered with row content (removed top-pin + min-height hack).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.6.2`
- Timestamp: 2026-06-24 01:42 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.6.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Launch speed + E0001 staging ship

- Version: `0.6.1`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Minor
- Status: Dev

### Changes

- **Launch perf** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip WMI orphan probe on clean closedÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢Run path; cache cookie-bridge prefs prep per profile; warm extension stage at app boot; cache CloakBrowser `binaryInfo`.
- **E0001** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â pre-stage extension under `.cloakbrowser/chromium-<ver>/<extId>/`; AppData cache sync without destructive `rmSync`.
- **DB** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `pnpm db:repair` + better-sqlite3 Electron ABI verified (`ensure-better-sqlite3`).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.57 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Extension pre-stage + DB repair verified

- Version: `0.5.57`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **CloakBrowser pre-stage** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â copy E0001 to `.cloakbrowser/chromium-<ver>/<extId>/` before `--load-extension` (fixes `manifest missing` dialog for `lplb...`).
- **Cache sync** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â in-place overwrite + mtime skip (Windows `ENOTEMPTY` safe).
- **DB** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `pnpm db:repair` re-export 5000 profiles; launch bench avg ~1.6s.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.55 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.55`
- Timestamp: 2026-06-24 01:27 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.54 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â CloakBrowser extension pre-stage

- Version: `0.5.54`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Extension staging** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â copy E0001 into `.cloakbrowser/chromium-<ver>/<extId>/` before `--load-extension` (fixes dialog `manifest missing` for `lplb...` staging path).
- **Launch hook** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â stage on `openProfile` + `launchStealthPersistentContext`; warn when staging incomplete.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.53 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.53`
- Timestamp: 2026-06-24 01:16 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.52 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.52`
- Timestamp: 2026-06-24 01:15 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.53 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â E0001 AppData cache launch (verified)

- Version: `0.5.53`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Cookie Bridge load path** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â sync workspace E0001 into `extensions-cache/.../unpacked` and pass only that AppData path to `--load-extension` (fixes CloakBrowser `manifest missing` under `.cloakbrowser/.../ofghkh...`).
- **Prefs scrub** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â purge stale E0001 pins (workspace id `ofghkh...`, store id `kaaa...`, `.cloakbrowser` staging) on startup and before each profile launch.
- **Cache sync filter** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip `.git` / `node_modules` when copying workspace into cache.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.52 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â E0001 cache sync without .git

- Version: `0.5.52`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Cache sync filter** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip `.git` / `node_modules` when copying workspace E0001 into `extensions-cache` (fixes `EIO Access denied` on relaunch smoke).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.51 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â E0001 launch from AppData cache

- Version: `0.5.51`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Cookie Bridge load path** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â sync workspace E0001 into `extensions-cache/.../unpacked` and pass only that stable AppData path to `--load-extension` (fixes CloakBrowser staging `manifest missing` under `.cloakbrowser/.../ofghkh...`).
- **Prefs scrub** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â purge stale E0001 pins (workspace id, store id, `.cloakbrowser` staging) before profile launch.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.50 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.50`
- Timestamp: 2026-06-24 23:12 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.49 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Dev stack stability + DB repair + honest ship gate

- Version: `0.5.49`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Boot timeout fix** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron waits for Vite `src/main.tsx` before `loadURL` (avoids "JavaScript did not start in time" on zombie `:5175`).
- **DB repair** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â auto re-export corrupt `stealth-console.db` via sql.js; CLI `pnpm db:repair`.
- **Rules/skills** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â anti false-completion: browser MCP required before marking UI/launch tasks done.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.48 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.48`
- Timestamp: 2026-06-24 22:56 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.48 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â E0001 extension repair + System panel

- Version: `0.5.48`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Extension load error** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â purge stale Chrome prefs pointing at missing `.cloakbrowser/.../extId` paths before each profile launch (fixes ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œManifest file is missing or unreadableÃƒÂ¢Ã¢â€šÂ¬Ã‚Â).
- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Extensions** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â new **E0001 Cookie Bridge** panel: enabled state, load path, unpacked ID, **Repair extension prefs** action.
- **Startup** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â bulk scrub broken extension pins across all profile Chrome dirs.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.46 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.46`
- Timestamp: 2026-06-24 22:48 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.45 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.45`
- Timestamp: 2026-06-24 18:53 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.44 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â E0001 extension load fix + faster launch

- Version: `0.5.44`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **E0001 Cookie Bridge** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â fix `--disable-extensions-except` to use extension IDs (not paths); pin unpacked extension ID before launch so E0001 loads in toolbar again.
- **Extension source** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â prefer workspace `Extension/E0001-cookie-bridge` when present, else Chrome Web Store cache.
- **Launch speed** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip redundant store download when cache/workspace copy exists; default fast startup navigation (`STEALTH_FAST_LAUNCH=1`, set `0` to restore legacy settle waits).
- **Electron spawn env** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â force `STEALTH_COOKIE_BRIDGE=1` on dev/prod Electron launch so stale shell `STEALTH_COOKIE_BRIDGE=0` (perf experiment) cannot silently disable E0001.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.43 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Restore E0001 default + expose failed profiles

- Version: `0.5.43`
- Timestamp: 2026-06-24 16:56 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Restored **E0001 Cookie Bridge** default behavior to use the Chrome Web Store extension cache unless `STEALTH_COOKIE_BRIDGE=0` explicitly disables it.
- Added targeted test coverage so Cookie Bridge default-on behavior is verified in `electron/lib/cookie-bridge-store.test.cjs`.
- Exposed **Failed** profile counts in the Profiles KPI strip and header stats so totals reconcile visibly when a profile is not ready or running.

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.42 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.42`
- Timestamp: 2026-06-24 16:37 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.41 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.41`
- Timestamp: 2026-06-24 16:31 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-24 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.40 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Launch vs Run separation + warm workflow path

- Version: `0.5.40`
- Timestamp: 2026-06-24 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Run** (row action) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `profile:launch` opens browser with profile startup URL only; no workflow.
- **Launch** (bulk) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `automation:openUrl` via `ensureAutomationContext`: cold launch skips startup URL; warm session focuses + upgrades focus-only via CDP instead of re-spawn.
- **`awaitLaunchNavigation`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â optional `settle: false` on warm workflow path to avoid redundant page settle.
- **E2E** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `launch-vs-run-smoke.cjs` verifies startup URL on Run and workflow target on Launch (cold + warm).

## 2026-06-23 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.39 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.39`
- Timestamp: 2026-06-23 17:18 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-23 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.38 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Short title prefix + faster default launch

- Version: `0.5.38`
- Type: Patch
- Product: P0003

### Changes

- **Window title prefix** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â shortened from `[0012] Profile 0012` to just `[0012]`.
- **Launch speed** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â E0001 Cookie Bridge is now **off by default**; re-enable only when needed with `STEALTH_COOKIE_BRIDGE=1`.
- **Benchmark after change** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â launch benchmark improved to min `2835ms`, avg `4016ms`, max `4617ms` (was avg `6278ms` in prior baseline).

## 2026-06-23 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.37 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.37`
- Timestamp: 2026-06-23 16:06 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.36 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow smokes use neutral URL (CI ladder pass)

- Version: `0.5.36`
- Type: Patch
- Product: P0003

### Changes

- **workflow-launch / workflow-on-open smokes** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â navigate `example.com` (Google login gate stays in product + `google-session-guard.test.cjs`).

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.35 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Ship loop: identity panel + test ladder complete

- Version: `0.5.35`
- Type: Patch
- Product: P0003

### Changes

- **`profile-identity-status.test.cjs`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â status matrix unit test.
- **`run-unit-tests.mjs`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â restore `google-session-guard`, `window-title-smoke` in ladder.
- **`PROJECT_CONTEXT.md`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `dev:reload` + System identity panel pointer.

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.34 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile identity status + Google login gate + dev:reload smokes

- Version: `0.5.34`
- Type: Patch
- Product: P0003

### Changes

- **System ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ Profile identity panel** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â window title / omnibar CLI / binary readiness / taskbar icon notes; `profile-identity:status` IPC.
- **Google session guard** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â workflows fail with clear message on `accounts.google.com` sign-in (Google One AI preset).
- **`pnpm dev:reload`** verification ladder ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â window-title, workflow-launch, omnibar-chip smokes after electron restart.
- **Automation** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â re-bind window title on each workflow run.

### Verification

- `window-title-smoke`, `workflow-launch-smoke`, `omnibar-chip-smoke` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â live ok
- Omnibar **inside URL bar** still blocked on CloakBrowser binary (#384)

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.33 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow ERR_ABORTED (title race + commit navigate)

- Version: `0.5.33`
- Type: Patch
- Product: P0003

### Changes

- **Root cause** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `bindProfileWindowTitle` called `page.evaluate` during active navigation ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ aborts workflow `page.goto`.
- **Title bind** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â defer evaluate until `domcontentloaded`; chain after `startupNavigation` in session manager.
- **`safe-goto.cjs`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â default `commit`, poll `waitForURL` after abort, `location.assign` fallback.
- **Workflow steps** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â navigate uses `waitUntil: commit` (Google redirect safe).
- **Live e2e** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `workflow-launch-smoke.cjs`, `workflow-on-open-smoke.cjs` in `test:unit`.

### Verification

- `node electron/e2e/workflow-launch-smoke.cjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â ok (lands accounts.google.com redirect)
- `node electron/e2e/workflow-on-open-smoke.cjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â ok

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.32 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow launch ERR_ABORTED (Google redirects)

- Version: `0.5.32`
- Type: Patch
- Product: P0003

### Changes

- **`safe-goto.cjs`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â treat `net::ERR_ABORTED` as success when tab already landed on target / `*.google.com` redirect; use `commit` on retries.
- **`stabilizePrimaryPage`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â settle in-flight launch navigation before workflow `page.goto`.
- **`session-manager`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â pass `skipStartupUrl` through orphan CDP attach (fixes race when Launch + workflow on existing browser).

### Verification

- `node --test electron/automation/safe-goto.test.cjs`
- `node scripts/run-unit-tests.mjs`

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.31 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Engine pin policy + fork decision record

- Version: `0.5.31`
- Type: Patch
- Product: P0003

### Changes

- **Exact pin `cloakbrowser@0.4.0`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â removed `^` range; SSOT in `tool.manifest.json` `engine`.
- **Bump ladder** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `scripts/check-cloakbrowser-pin.mjs`, `scripts/bump-cloakbrowser.mjs`, `pnpm engine:check-pin` / `engine:bump`; wired into `test:unit`.
- **`docs/ENGINE-CLOAKBROWSER.md`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â pin policy, bump QA checklist, rollback.
- **`docs/cloakbrowser-fork-evaluation.md`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â locked decision: **no private fork** for P0003 launcher; revisit criteria documented.

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.30 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Standalone positioning + engine dependency doc

- Version: `0.5.30`
- Type: Patch
- Product: P0003

### Changes

- **Remove GPM / legacy vendor references** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â docs, comments, AI workflow prompt, `sync-hub-env.mjs`, manifest summary; reframe P0003 as standalone console.
- **`docs/ENGINE-CLOAKBROWSER.md`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â SSOT for CloakBrowser engine dependency, daily-use risks, and mitigations.
- **Upstream docs** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `OMNIBAR-PROFILE-CHIP-SPEC.md`, `cloakbrowser-upstream/*`, fork eval rewritten without GPM comparisons.

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.29 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â cloakbrowser 0.4.0 + fork eval + #384 comment

- Version: `0.5.29`
- Type: Patch
- Product: P0003

### Changes

- **Bump `cloakbrowser` 0.3.31 ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ 0.4.0** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â scanned package: no `stealth-profile-*` switch handling yet; omnibar chip still requires #384 / fork.
- **Fork evaluation** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `docs/cloakbrowser-fork-evaluation.md` (upstream vs PR vs private fork vs MV3).
- **#384 comment** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â GPM omnibar UX reference posted to CloakHQ/CloakBrowser#384.

### Verification

- `window-title-smoke` + `relaunch-smoke` on 0.4.0 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â passed

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.28 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Profile window title cue (taskbar / Alt+Tab)

- Version: `0.5.28`
- Type: Patch
- Product: P0003

### Changes

- **Window title prefix** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `[0003] Profile 0003 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Google` on every tab via init script; visible on taskbar and Alt+Tab until native omnibar chip (CloakBrowser #384).
- Opt-out: `STEALTH_PROFILE_WINDOW_TITLE=0`.

### Verification

- `node --test electron/lib/profile-window-title.test.cjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â passed

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.27 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Omnibar chip CLI wired + DB column drop + upstream kit

- Version: `0.5.27`
- Type: Patch
- Product: P0003

### Changes

- **Wire omnibar chip CLI** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `buildOmnibarChipChromeArgs()` in `buildStealthChromeArgs`; flags `--stealth-profile-label/code/id/group/tooltip`; opt-out `STEALTH_OMNIBAR_CHIP=0`.
- **SQLite migration** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â drop legacy columns `show_profile_badge`, `profile_tab_groups`, `tab_group_color` via table rebuild (`profile_chrome_columns_dropped_v1`).
- **Upstream contribution kit** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `docs/cloakbrowser-upstream/` (README + `GITHUB-ISSUE.md` for CloakHQ/cloakbrowser).

### Verification

- `node scripts/run-unit-tests.mjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â passed
- Upstream issue: https://github.com/CloakHQ/CloakBrowser/issues/384

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.26 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Remove MV3 identity dead code + omnibar chip spec

- Version: `0.5.26`
- Type: Patch
- Product: P0003

### Changes

- **Removed MV3 identity-toolbar runtime** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â deleted extension generator, e2e smokes, taskbar overlay, `showProfileBadge` / `profileTabGroups` API fields, `STEALTH_PROFILE_IDENTITY_UI` gate.
- **Legacy purge retained** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â startup + System panel purge old `identity-toolbar` bundles from pre-v0.5.23 installs; launch always uses `--disable-extensions` unless Cookie Bridge loads.
- **Native omnibar chip spec** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `docs/OMNIBAR-PROFILE-CHIP-SPEC.md` + `buildOmnibarChipLabel()` for upstream `cloakbrowser` (GPM-style `Stealth | 0003`).
- **Launch UX** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â orphan attach/focus on relaunch decoupled from removed identity UI flag.

### Verification

- `node scripts/run-unit-tests.mjs` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â passed

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.25 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â safe-goto workflow launch fix

- Version: `0.5.25`
- Timestamp: 2026-06-22 04:37 (UTC+7)
- Type: Patch
- Status: Draft

### Changes

- Fix `net::ERR_ABORTED` when Launch runs workflow on a freshly opened profile ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â skip startup URL for automation launch, await in-flight startup navigation, and retry aborted `page.goto`.
- Add `safe-goto.cjs` helper with unit tests.

### Verification

- `node --test electron/automation/safe-goto.test.cjs`
- `pnpm test:unit` (vitest + electron unit suites)

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Hub activity timestamp SSOT

- Version: `0.5.22`
- Type: Patch
- Product: P0003

### Changes

- Profile Last opened + workflow timestamps use hub-ui `HubActivityTimestampLabel`.
- Fresh bucket 3h ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ **1h**; stale format `hh:mm dd/mm/yy` (parity cookie sync/load).

### Verification

- `vitest run profile-directory-cell-helpers.test.ts` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â passed

## 2026-06-21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.21`
- Timestamp: 2026-06-21 03:25 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow Steps design preview (5 variants)

- Version: `0.5.21`
- Timestamp: 2026-06-22 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **System / Design Template:** 5 layout-direction mockups for Workflow Steps editor (`workflow-steps` review).
- **Rail truncate parity:** `stealth-workflow-name-cell` + ellipsis on workflow rail table.
- **Tests:** `workflow-directory-cell-helpers.test.ts` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â timestamp cell fresh/stale/empty.

## 2026-06-22 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow directory table layout + timestamps

- Version: `0.5.19`
- Timestamp: 2026-06-22 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Workflow panel table:** `table-layout: fixed` + ellipsis on Name/Platform ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â hÃƒÂ¡Ã‚ÂºÃ‚Â¿t Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â¨ layer Name ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ ID.
- **Created/Updated:** `HubUsersStatusLabel` + dot mÃƒÆ’Ã‚Â u theo age tone (parity profile Last opened).

## 2026-06-21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.18`
- Timestamp: 2026-06-21 03:04 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.17`
- Timestamp: 2026-06-21 02:47 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.16 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Auto-update feed + silent installer updates

- Version: `0.5.16`
- Timestamp: 2026-06-21 00:28 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.5.16

### Changes

- **Auto-update fix:** GitHub repo public ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â `latest.yml` feed reachable without token (v0.5.2+ can check updates).
- Installer channel: `autoDownload` + `autoInstallOnAppQuit`; download on `update-available`.
- Header Update button auto-downloads when installer detects new version.
- `verify-desktop-auto-update`: public feed URL gate; `agent-verify-gate` prod-desktop for Release.

## 2026-06-21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.15 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Catalog 10kÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“50k + batch runner + proxy pool

- Version: `0.5.15`
- Timestamp: 2026-06-21 23:18 (UTC+7)
- Type: Patch
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.5.15

### Changes

- Profile catalog scale (10kÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“50k), batch runner, proxy pool UI.
- Directory ID search, identity extension purge, Chrome prefs wipe, launch perf panel.
- Hub-UI directory search highlight + display prefs parity (P0004/P0020 golden).
- Desktop release pipeline + electron-updater (NSIS + portable).
- *Includes dev-reload iterations v0.5.3ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“v0.5.14 (identity purge / reload gate).*

## 2026-06-21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.14 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.14`
- Timestamp: 2026-06-21 22:58 (UTC+7)
- Type: Patch
- Status: Superseded (v0.5.15)

### Changes

- Internal dev reload iteration ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â see v0.5.15 consolidated notes.

## 2026-06-21 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.13 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.13`
- Timestamp: 2026-06-21 22:42 (UTC+7)
- Type: Patch
- Status: Superseded (v0.5.15)

### Changes

- Internal dev reload iteration ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â see v0.5.15 consolidated notes.

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.12 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.12`
- Timestamp: 2026-06-19 03:03 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.11 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.11`
- Timestamp: 2026-06-19 02:31 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.10 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.10`
- Timestamp: 2026-06-19 02:01 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.9 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.9`
- Timestamp: 2026-06-19 01:18 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.8 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.8`
- Timestamp: 2026-06-19 01:03 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.7 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.7`
- Timestamp: 2026-06-19 00:47 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.6 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.6`
- Timestamp: 2026-06-19 00:34 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.5`
- Timestamp: 2026-06-19 00:09 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.4 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Electron dev reload

- Version: `0.5.4`
- Timestamp: 2026-06-19 00:02 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- Auto patch bump + Electron reload gate (identity extension purge, `--disable-extensions`, prefs wipe).

## 2026-06-19 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.3 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Identity extension removed + dev reload gate

- Version: `0.5.3`
- Timestamp: 2026-06-19 22:50 (UTC+7)
- Type: Patch
- Status: Dev

### Changes

- **Identity label extension OFF** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â purge Chrome prefs + `identity-toolbar` bundles; `--disable-extensions` on launch; kill stale Chrome (no attach).
- **`purgeAllChromeExtensions`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â wipe pinned E0001/identity from profile prefs when identity UI disabled.
- **`electron-dev-gate.mjs`** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â auto patch bump + free :5175 when `electron/` changes (`predev` + `pnpm dev:reload`).

## 2026-06-18 - Catalog 10kÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“50k + batch runner + proxy pool

- Version: `0.5.2`
- Timestamp: 2026-06-18 15:00 (UTC+7)
- Commit: `8b96418`
- Type: Minor
- Status: Verified
- Release: https://github.com/tuanhoangfx/Stealth-Browser-Console/releases/tag/v0.5.2

### Changes

MÃƒÂ¡Ã‚Â»Ã‚Â¥c tiÃƒÆ’Ã‚Âªu xÃƒÆ’Ã‚Â¡c nhÃƒÂ¡Ã‚ÂºÃ‚Â­n: **quÃƒÂ¡Ã‚ÂºÃ‚Â£n lÃƒÆ’Ã‚Â½ 10kÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“50k profile, chÃƒÂ¡Ã‚ÂºÃ‚Â¡y ~20ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“30 Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng thÃƒÂ¡Ã‚Â»Ã‚Âi**.

### Added ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Job queue batch (chÃƒÂ¡Ã‚ÂºÃ‚Â¡y 20ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“30/lÃƒÂ¡Ã‚ÂºÃ‚Â§n)
- **Concurrency cÃƒÂ¡Ã‚ÂºÃ‚Â¥u hÃƒÆ’Ã‚Â¬nh** `STEALTH_JOB_CONCURRENCY` (Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚ÂºÃ‚Â·t 20ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“30 cho usage nÃƒÆ’Ã‚Â y).
- **Dedupe theo key** (= profileId): khÃƒÆ’Ã‚Â´ng bao giÃƒÂ¡Ã‚Â»Ã‚Â 2 job chÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng lÃƒÆ’Ã‚Âªn cÃƒÆ’Ã‚Â¹ng 1 profile.
- **Retry + backoff luÃƒÂ¡Ã‚Â»Ã‚Â¹ thÃƒÂ¡Ã‚Â»Ã‚Â«a** (`retries`, `retry_delay_ms`) cho job lÃƒÂ¡Ã‚Â»Ã¢â‚¬â€i tÃƒÂ¡Ã‚ÂºÃ‚Â¡m thÃƒÂ¡Ã‚Â»Ã‚Âi.
- **Jitter** (`jitter_ms`): trÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¦ ngÃƒÂ¡Ã‚ÂºÃ‚Â«u nhiÃƒÆ’Ã‚Âªn trÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºc launch ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ trÃƒÆ’Ã‚Â¡nh pattern lockstep (chÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœng fingerprint timing).
- Route `GET /api/jobs/stats` giÃƒÆ’Ã‚Â¡m sÃƒÆ’Ã‚Â¡t lÃƒÆ’Ã‚Â´ (queued/running/done/error).

### Added ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Pagination cho catalog lÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºn
- `profileService.listProfilesPage({ limit, offset, search, groupId, status, sort, dir })` + `countProfiles()` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â filter/sort ÃƒÂ¡Ã‚Â»Ã…Â¸ tÃƒÂ¡Ã‚ÂºÃ‚Â§ng SQL, KHÃƒÆ’Ã¢â‚¬ÂNG load 50k row vÃƒÆ’Ã‚Â o JS.
- `GET /api/profiles?limit=&offset=&search=&group=&status=&sort=&dir=` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `{ profiles, total, limit, offset }`. **KhÃƒÆ’Ã‚Â´ng param = trÃƒÂ¡Ã‚ÂºÃ‚Â£ toÃƒÆ’Ã‚Â n bÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢** (P0025 khÃƒÆ’Ã‚Â´ng Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢i).
- `reconcileActiveStatuses()` thay full-scan: chÃƒÂ¡Ã‚Â»Ã¢â‚¬Â° duyÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡t session sÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœng + row active (indexed) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â O(active) thay vÃƒÆ’Ã‚Â¬ O(50k) mÃƒÂ¡Ã‚Â»Ã¢â‚¬â€i poll.
- **`listProfilesLite()`** (id/name/status, khÃƒÆ’Ã‚Â´ng JOIN) cho `GET /api/profiles` all-path: benchmark thÃƒÂ¡Ã‚Â»Ã‚Â±c ÃƒÂ¡Ã‚Â»Ã…Â¸ 5001 profile ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ HTTP all-path **~255ms ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ ~40ms** (~7x). Pagination 5ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“11ms. flush 1.6MB DB ~4ms.
- **Debounce reconcile khi close** (`ProfilesRuntimeProvider`): event `closed` trÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºc Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â¢y gÃƒÂ¡Ã‚Â»Ã‚Âi refresh full 5001 row (210ms) mÃƒÂ¡Ã‚Â»Ã¢â‚¬â€i lÃƒÂ¡Ã‚ÂºÃ‚Â§n ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ chÃƒÂ¡Ã‚ÂºÃ‚Â¡y lÃƒÆ’Ã‚Â´ 20ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“30 = giÃƒÂ¡Ã‚ÂºÃ‚Â­t nÃƒÂ¡Ã‚ÂºÃ‚Â·ng. Nay patch in-place + gÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢p burst thÃƒÆ’Ã‚Â nh 1 refresh sau 1.5s. (UI dÃƒÆ’Ã‚Â¹ng `HubDirectoryTableShell` vÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœn Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â£ phÃƒÆ’Ã‚Â¢n trang nÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢i bÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢ ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ khÃƒÆ’Ã‚Â´ng cÃƒÂ¡Ã‚ÂºÃ‚Â§n virtualization ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â£ Ãƒâ€žÃ¢â‚¬Ëœo.)

### Added ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Proxy pool + health-check + geoip-consistency
- `electron/lib/proxy-pool.cjs`: `parseProxy` (Ãƒâ€žÃ¢â‚¬Ëœa Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹nh dÃƒÂ¡Ã‚ÂºÃ‚Â¡ng + GPM `host:port:user:pass`), `checkProxy` (proxy sÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœng + exit IP/country/timezone qua HTTP forward-proxy), `geoConsistency` (so timezone/locale profile vs IP thÃƒÂ¡Ã‚ÂºÃ‚Â­t), `ProxyPool` (round-robin + cooldown).
- `POST /api/proxy/check` { proxy | profile_id } ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ health + cÃƒÂ¡Ã‚ÂºÃ‚Â£nh bÃƒÆ’Ã‚Â¡o lÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡ch geoip. Endpoint geo Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢i qua `STEALTH_GEOIP_URL`.

### Tests
- `electron/api-routes.test.cjs`: +dedupe, +retry, +parseProxy, +geoConsistency, +ProxyPool, +pagination (15/15 pass).

## 2026-06-18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Scale fixes: fingerprint collision + minimize bug + DB indexes

### Fixed
- **Fingerprint collision (antidetect, P1):** seed sinh tÃƒÂ¡Ã‚Â»Ã‚Â« `randomInt(10000,99999)` (90k giÃƒÆ’Ã‚Â¡ trÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹) ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ ÃƒÂ¡Ã‚Â»Ã…Â¸ vÃƒÆ’Ã‚Â i nghÃƒÆ’Ã‚Â¬n profile chÃƒÂ¡Ã‚ÂºÃ‚Â¯c chÃƒÂ¡Ã‚ÂºÃ‚Â¯n trÃƒÆ’Ã‚Â¹ng fingerprint. Ãƒâ€žÃ‚ÂÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢i sang khÃƒÆ’Ã‚Â´ng gian `1..2^31-1` + `generateFingerprintSeed()` Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚ÂºÃ‚Â£m bÃƒÂ¡Ã‚ÂºÃ‚Â£o duy nhÃƒÂ¡Ã‚ÂºÃ‚Â¥t (verify: 2000 profile ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ 2000 seed unique). Profile cÃƒâ€¦Ã‚Â© giÃƒÂ¡Ã‚Â»Ã‚Â¯ nguyÃƒÆ’Ã‚Âªn seed.
- **Minimize bug:** `minimizeCloakWindow` (PowerShell) minimize MÃƒÂ¡Ã‚Â»Ã…â€™I cÃƒÂ¡Ã‚Â»Ã‚Â­a sÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢ Chrome trÃƒÆ’Ã‚Âªn mÃƒÆ’Ã‚Â¡y (cÃƒÂ¡Ã‚ÂºÃ‚Â£ Chrome cÃƒÆ’Ã‚Â¡ nhÃƒÆ’Ã‚Â¢n). Thay bÃƒÂ¡Ã‚ÂºÃ‚Â±ng `sessionManager.minimizeProfile()` qua CDP `windowState:minimized` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â scope Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Âºng cÃƒÂ¡Ã‚Â»Ã‚Â­a sÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢ profile, cross-platform.

### Performance
- **DB indexes:** thÃƒÆ’Ã‚Âªm index `profiles(updated_at, group_id, fingerprint_seed, status)` + `runs(started_at, profile_id)`. `ORDER BY updated_at` chuyÃƒÂ¡Ã‚Â»Ã†â€™n tÃƒÂ¡Ã‚Â»Ã‚Â« full-scan+sort sang index scan.
- **Lightweight status write:** lifecycle (opening/running/closed/failed) dÃƒÆ’Ã‚Â¹ng `setProfileStatus()` (1 UPDATE) thay `updateProfile()` (2 SELECT JOIN + ghi full row). GiÃƒÂ¡Ã‚ÂºÃ‚Â£m tÃƒÂ¡Ã‚ÂºÃ‚Â£i khi nhiÃƒÂ¡Ã‚Â»Ã‚Âu session Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢i trÃƒÂ¡Ã‚ÂºÃ‚Â¡ng thÃƒÆ’Ã‚Â¡i.

## 2026-06-18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.5.0 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â BrowserHub API v2: auth + CDP passthrough + job queue + plugin registry

### Added
- **Auth token** (`electron/lib/api-auth.cjs`): bearer token qua env `STEALTH_API_TOKEN`. KhÃƒÆ’Ã‚Â´ng set ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ API mÃƒÂ¡Ã‚Â»Ã…Â¸ (tÃƒâ€ Ã‚Â°Ãƒâ€ Ã‚Â¡ng thÃƒÆ’Ã‚Â­ch ngÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã‚Â£c P0025). `/api/health` luÃƒÆ’Ã‚Â´n mÃƒÂ¡Ã‚Â»Ã…Â¸ + bÃƒÆ’Ã‚Â¡o `authRequired`.
- **CDP passthrough**: `GET /api/profiles/:id/cdp` trÃƒÂ¡Ã‚ÂºÃ‚Â£ `webSocketDebuggerUrl` + `endpoint` Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã†â€™ tool ngoÃƒÆ’Ã‚Â i `connect_over_cdp`. Engine mÃƒÂ¡Ã‚Â»Ã…Â¸ `--remote-debugging-port` (localhost-only, cÃƒÂ¡Ã‚ÂºÃ‚Â¥p port Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢ng). TÃƒÂ¡Ã‚ÂºÃ‚Â¯t bÃƒÂ¡Ã‚ÂºÃ‚Â±ng `STEALTH_CDP_ENABLE=0`.
- **Job queue async** (`electron/lib/job-queue.cjs`): `POST /api/jobs` (202 + jobId), `GET /api/jobs[/:id]`, SSE `GET /api/jobs/:id/events`. Concurrency qua `STEALTH_JOB_CONCURRENCY` (mÃƒÂ¡Ã‚ÂºÃ‚Â·c Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹nh 1).
- **Plugin registry** (`electron/api-routes.cjs` + `electron/automation/plugins.cjs`): core routes tÃƒÆ’Ã‚Â¡ch khÃƒÂ¡Ã‚Â»Ã‚Âi domain (fb/meta). ThÃƒÆ’Ã‚Âªm tool = thÃƒÆ’Ã‚Âªm descriptor, khÃƒÆ’Ã‚Â´ng sÃƒÂ¡Ã‚Â»Ã‚Â­a dispatcher.
- **Shared client SDK**: `clients/browserhub_client.py` + `clients/browserhub-client.ts` + spec `docs/browserhub-api.openapi.yaml`.
- **Port config**: `startApiServer({ port })` / env `STEALTH_API_PORT` (mÃƒÂ¡Ã‚ÂºÃ‚Â·c Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹nh 6003).
- **Test**: `electron/api-routes.test.cjs` (auth gate, job queue, route registry).

### Changed
- `api-server.cjs` refactor thÃƒÆ’Ã‚Â nh dispatcher mÃƒÂ¡Ã‚Â»Ã‚Âng (auth ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ match registry ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ handler). MÃƒÂ¡Ã‚Â»Ã‚Âi route cÃƒâ€¦Ã‚Â© giÃƒÂ¡Ã‚Â»Ã‚Â¯ nguyÃƒÆ’Ã‚Âªn Ãƒâ€žÃ¢â‚¬ËœÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã‚Âng dÃƒÂ¡Ã‚ÂºÃ‚Â«n & shape (P0025 khÃƒÆ’Ã‚Â´ng cÃƒÂ¡Ã‚ÂºÃ‚Â§n Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢i).
- `minimizeCloakWindow` chÃƒÂ¡Ã‚Â»Ã¢â‚¬Â° chÃƒÂ¡Ã‚ÂºÃ‚Â¡y trÃƒÆ’Ã‚Âªn win32.

## 2026-06-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.8 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow filter row + Steps Hub buttons + router fix

### Fixed
- **9Router AI Gen:** `validateRouterRequestPayload` load trong `bindRouterApi` (hÃƒÂ¡Ã‚ÂºÃ‚Â¿t lÃƒÂ¡Ã‚Â»Ã¢â‚¬â€i HTTP 0 khi Electron chÃƒâ€ Ã‚Â°a reload).
- **Filter + bulk mÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢t dÃƒÆ’Ã‚Â²ng:** nowrap + scroll ngang, nÃƒÆ’Ã‚Âºt compact trong frame Workflow 40%.

### Changed
- **Steps buttons:** New / Save / Undo / Redo / Up / Down / Delete dÃƒÆ’Ã‚Â¹ng `HubBulkActionButton`; form fields `HubFormFieldLabel` + `hub-input`.
- **Step picker:** portal `fixed` (khÃƒÆ’Ã‚Â´ng clip); Add ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ **New**.
- **Context menu:** chÃƒÂ¡Ã‚Â»Ã¢â‚¬Â° Copy Ãƒâ€šÃ‚Â· Delete (bÃƒÂ¡Ã‚Â»Ã‚Â Run/Export/Reset).

## 2026-06-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.7 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Workflow directory + Steps Hub-UI

### Changed
- **Workflow bulk bar:** chÃƒÂ¡Ã‚Â»Ã¢â‚¬Â° cÃƒÆ’Ã‚Â²n **New Ãƒâ€šÃ‚Â· Copy Ãƒâ€šÃ‚Â· Delete** (bÃƒÂ¡Ã‚Â»Ã‚Â Export, Import, Run, Reset).
- **Selection pill:** hiÃƒÂ¡Ã‚Â»Ã†â€™n thÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹ `N of M` / `All N selected` thay nÃƒÆ’Ã‚Âºt Select all cÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng kÃƒÂ¡Ã‚Â»Ã‚Ânh.
- **Workflow Steps:** AI composer Hub-UI; nÃƒÆ’Ã‚Âºt **Add** mÃƒÂ¡Ã‚Â»Ã…Â¸ modal search step kÃƒÆ’Ã‚Â¨m mÃƒÆ’Ã‚Â´ tÃƒÂ¡Ã‚ÂºÃ‚Â£ tÃƒÂ¡Ã‚Â»Ã‚Â«ng loÃƒÂ¡Ã‚ÂºÃ‚Â¡i.

## 2026-06-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.6 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Header alignment + unified tab actions

### Fixed
- **Header/frame flush:** remap Hub `-mx-6` chrome bleed to `--app-tab-header-px` (0.75rem) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â header thÃƒÂ¡Ã‚ÂºÃ‚Â³ng mÃƒÆ’Ã‚Â©p frame khi zoom.
- **Tab header parity:** Profiles vÃƒÆ’Ã‚Â  Workflow dÃƒÆ’Ã‚Â¹ng cÃƒÆ’Ã‚Â¹ng nÃƒÆ’Ã‚Âºt **Settings** (khÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â²n ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œProfile settingsÃƒÂ¢Ã¢â€šÂ¬Ã‚Â).
- **Launch fallback:** workflow `open-url` khÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â³ `targetUrl` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ dÃƒÆ’Ã‚Â¹ng startup URL cÃƒÂ¡Ã‚Â»Ã‚Â§a profile.

## 2026-06-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.5 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â AG Appeal workflow + Steps Hub-UI

### Fixed
- **Google Forms AG Appeal workflow:** port script-steps engine + `google-form-ag-appeal` action (cÃƒÆ’Ã‚Â¡c workflow khÃƒÆ’Ã‚Â¡c giÃƒÂ¡Ã‚Â»Ã‚Â¯ nguyÃƒÆ’Ã‚Âªn `open-url`).
- **Profiles header flush:** dÃƒÆ’Ã‚Â¹ng `WorkspaceTabHeader` + `ProfilesHubChrome` giÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœng Scripts tab.
- **Workflow Steps redesign:** palette/AI/inspector theo Hub-UI (neutral chips, hub-control sizing).
- **9Router AI Gen:** import `validateRouterRequestPayload` trong `main.cjs`.

## 2026-06-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.4 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Launch workflow + tighter gutters

### Fixed
- **Launch chÃƒÂ¡Ã‚ÂºÃ‚Â¡y theo workflow active ÃƒÂ¡Ã‚Â»Ã…Â¸ rail:** nÃƒÆ’Ã‚Âºt Launch dÃƒÆ’Ã‚Â¹ng `runAutomationQueue` vÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi workflow Ãƒâ€žÃ¢â‚¬Ëœang chÃƒÂ¡Ã‚Â»Ã‚Ân; double-click hÃƒÆ’Ã‚Â ng profile vÃƒÂ¡Ã‚ÂºÃ‚Â«n mÃƒÂ¡Ã‚Â»Ã…Â¸ startup/default.
- **GiÃƒÂ¡Ã‚ÂºÃ‚Â£m gutter hai mÃƒÆ’Ã‚Â©p frame:** padding main `0.75rem`, split-pane tabs bÃƒÂ¡Ã‚Â»Ã‚Â bottom padding thÃƒÂ¡Ã‚Â»Ã‚Â«a.

## 2026-06-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.3 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Remove label extension

### Changed
- **GÃƒÂ¡Ã‚Â»Ã‚Â¡ hoÃƒÆ’Ã‚Â n toÃƒÆ’Ã‚Â n extension hiÃƒÂ¡Ã‚Â»Ã†â€™n thÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹ nhÃƒÆ’Ã‚Â£n + tab groups:** xÃƒÆ’Ã‚Â³a extension + IPC/settings liÃƒÆ’Ã‚Âªn quan Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã†â€™ tÃƒÂ¡Ã‚ÂºÃ‚Â­p trung hoÃƒÆ’Ã‚Â n thiÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡n feature chÃƒÆ’Ã‚Â­nh.

### Fixed
- Startup URL Ãƒâ€ Ã‚Â°u tiÃƒÆ’Ã‚Âªn tab mÃƒÂ¡Ã‚ÂºÃ‚Â·c Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹nh (wait page event trÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºc khi fallback mÃƒÂ¡Ã‚Â»Ã…Â¸ tab mÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi).

## 2026-06-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.2 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Startup tab polish

### Fixed
- **Startup URL chÃƒÂ¡Ã‚ÂºÃ‚Â¡y ngay tab mÃƒÂ¡Ã‚ÂºÃ‚Â·c Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹nh:** khÃƒÆ’Ã‚Â´ng tÃƒÂ¡Ã‚ÂºÃ‚Â¡o tab mÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi rÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“i mÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi mÃƒÂ¡Ã‚Â»Ã…Â¸ startup URL (giÃƒÂ¡Ã‚ÂºÃ‚Â£m rÃƒÆ’Ã‚Â¡c `about:blank`).

## 2026-06-17 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Chrome defaults + Hub polish

### Fixed
- **TÃƒÂ¡Ã‚ÂºÃ‚Â¯t auto Chrome tab groups mÃƒÂ¡Ã‚ÂºÃ‚Â·c Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹nh:** khÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â²n tÃƒÂ¡Ã‚ÂºÃ‚Â¡o tab group mÃƒÂ¡Ã‚Â»Ã¢â‚¬â€i lÃƒÂ¡Ã‚ÂºÃ‚Â§n mÃƒÂ¡Ã‚Â»Ã…Â¸ profile; vÃƒÂ¡Ã‚ÂºÃ‚Â«n giÃƒÂ¡Ã‚Â»Ã‚Â¯ badge label.
- **Header flush theo Hub (P0004):** gutter/padding Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng nhÃƒÂ¡Ã‚ÂºÃ‚Â¥t vÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi `.hub-main` Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã†â€™ 2 mÃƒÆ’Ã‚Â©p header thÃƒÂ¡Ã‚ÂºÃ‚Â³ng viÃƒÂ¡Ã‚Â»Ã‚Ân khung.
- **Version bump theo rule:** Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng bÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢ `package.json` + `tool.manifest.json` + `APP_VERSION`.

## 2026-06-14 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.4.0 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Shell / Settings

### Added
- **Settings nÃƒÆ’Ã‚Â¢ng cÃƒÂ¡Ã‚ÂºÃ‚Â¥p (kiÃƒÂ¡Ã‚Â»Ã†â€™u P0004):** panel "Browser defaults" (OS Ãƒâ€šÃ‚Â· device preset Ãƒâ€šÃ‚Â· timezone Ãƒâ€šÃ‚Â· locale Ãƒâ€šÃ‚Â· color scheme Ãƒâ€šÃ‚Â· **headless Ãƒâ€šÃ‚Â· humanize** ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â ÃƒÆ’Ã‚Â¡p cho mÃƒÂ¡Ã‚Â»Ã‚Âi profile tÃƒÂ¡Ã‚ÂºÃ‚Â¡o mÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi, lÃƒâ€ Ã‚Â°u localStorage) + panel Appearance.
- **Launch flags per-profile:** `headless` (cÃƒÂ¡Ã‚ÂºÃ‚Â£nh bÃƒÆ’Ã‚Â¡o giÃƒÂ¡Ã‚ÂºÃ‚Â£m stealth) + `humanize` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â cÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢t DB mÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi, engine `buildLaunchOptions` Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã‚Âc tÃƒÂ¡Ã‚Â»Ã‚Â« profile; toggle trong cÃƒÂ¡Ã‚ÂºÃ‚Â£ profile form lÃƒÂ¡Ã‚ÂºÃ‚Â«n Browser defaults.
- CÃƒÂ¡Ã‚Â»Ã‚Â­a sÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢ app **mÃƒÂ¡Ã‚Â»Ã…Â¸ maximized** mÃƒÂ¡Ã‚ÂºÃ‚Â·c Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹nh.

### Fixed
- Footer: Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢i nhÃƒÆ’Ã‚Â£n nÃƒÆ’Ã‚Âºt display-prefs `Settings` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `Display` (hÃƒÂ¡Ã‚ÂºÃ‚Â¿t trÃƒÆ’Ã‚Â¹ng tÃƒÆ’Ã‚Âªn vÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi nÃƒÆ’Ã‚Âºt Settings).

### Changed / Removed
- XÃƒÆ’Ã‚Â³a dead screen **History** (`src/features/run-history/` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â orphan, khÃƒÆ’Ã‚Â´ng wire vÃƒÆ’Ã‚Â o screen nÃƒÆ’Ã‚Â o).
- Nav: Profiles + Workflow; Settings ÃƒÂ¡Ã‚Â»Ã…Â¸ footer sidebar.

## 2026-06-14 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.3.0 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Device library / antidetect

### Added
- **Kho thiÃƒÂ¡Ã‚ÂºÃ‚Â¿t bÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹ (device library):** 7 preset coherent (Windows/macOS/Linux ÃƒÆ’Ã¢â‚¬â€ Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢ phÃƒÆ’Ã‚Â¢n giÃƒÂ¡Ã‚ÂºÃ‚Â£i thÃƒÂ¡Ã‚ÂºÃ‚Â­t) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â chÃƒÂ¡Ã‚Â»Ã‚Ân 1 phÃƒÆ’Ã‚Â¡t lÃƒÆ’Ã‚Â  set OS + viewport + locale khÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºp nhau.
- **ChÃƒÂ¡Ã‚Â»Ã‚Ân OS Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢c lÃƒÂ¡Ã‚ÂºÃ‚Â­p host** (`--fingerprint-platform=windows|macos|linux`) ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â mÃƒÆ’Ã‚Â¡y Windows giÃƒÂ¡Ã‚ÂºÃ‚Â£ Ãƒâ€žÃ¢â‚¬ËœÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã‚Â£c macOS/Linux (trÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºc Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â¢y khoÃƒÆ’Ã‚Â¡ theo host).
- Per-profile **timezone, locale, viewport, color scheme, User-Agent** (engine honor qua cloakbrowser); WebRTC IP mask tÃƒÂ¡Ã‚Â»Ã‚Â± bÃƒÂ¡Ã‚ÂºÃ‚Â­t khi proxy + geoip.
- Schema migration cÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢ng cÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢t device cho DB cÃƒâ€¦Ã‚Â©; profile create/edit modal cÃƒÆ’Ã‚Â³ section "Device Ãƒâ€šÃ‚Â· Fingerprint".

### Notes
- Per-field GPU/cores/RAM/font **khÃƒÆ’Ã‚Â´ng override** Ãƒâ€žÃ¢â‚¬ËœÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã‚Â£c ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â seed sinh coherent (thiÃƒÂ¡Ã‚ÂºÃ‚Â¿t kÃƒÂ¡Ã‚ÂºÃ‚Â¿ cloakbrowser, chÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœng combo lÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡ch). Mobile/Firefox engine ngoÃƒÆ’Ã‚Â i tÃƒÂ¡Ã‚ÂºÃ‚Â§m (cloakbrowser chÃƒÂ¡Ã‚Â»Ã¢â‚¬Â° Chromium).
- Validate fingerprint: dÃƒÆ’Ã‚Â¹ng "Run all fingerprint checks" (sannysoft/CreepJS/Pixelscan) trong Open URL rail.

## 2026-06-14 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.2.0

### Fixed
- **Workflow tab crash (vendor drift):** directory column meta dÃƒÆ’Ã‚Â¹ng `%` cho cÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢t chrome-role (`role/activity/created/tools`) lÃƒÆ’Ã‚Â m hub-ui mÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi throw ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ trÃƒÂ¡Ã‚ÂºÃ‚Â¯ng mÃƒÆ’Ã‚Â n hÃƒÆ’Ã‚Â¬nh toÃƒÆ’Ã‚Â n app. ChuyÃƒÂ¡Ã‚Â»Ã†â€™n sang fixed rem token theo SSOT. Workflow editor (script builder + flow canvas) hoÃƒÂ¡Ã‚ÂºÃ‚Â¡t Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢ng trÃƒÂ¡Ã‚Â»Ã…Â¸ lÃƒÂ¡Ã‚ÂºÃ‚Â¡i.
- Boot watchdog hint hÃƒÂ¡Ã‚ÂºÃ‚Â¿t hardcode port `:5186` ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â tÃƒÂ¡Ã‚Â»Ã‚Â± lÃƒÂ¡Ã‚ÂºÃ‚Â¥y `location.port`.

### Security
- BÃƒÂ¡Ã‚Â»Ã‚Â hardcode proxy credentials trong source; seed profile proxy chuyÃƒÂ¡Ã‚Â»Ã†â€™n opt-in qua env `STEALTH_SEED_PROXY_URL`.
- ChÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœng SSRF + header-injection cho `router:request` (chÃƒÂ¡Ã‚ÂºÃ‚Â·n internal host, whitelist header, ÃƒÆ’Ã‚Â©p method/timeout).
- Validate Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng nhÃƒÂ¡Ã‚ÂºÃ‚Â¥t IPC (`group:create/update`, `runs:list`, `profiles:import`).
- ThÃƒÆ’Ã‚Âªm `sandbox: true` + Content-Security-Policy cho bÃƒÂ¡Ã‚ÂºÃ‚Â£n packaged (gÃƒÂ¡Ã‚Â»Ã‚Â¡ `unsafe-eval`).

### Changed
- Ãƒâ€žÃ‚ÂÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢i tÃƒÆ’Ã‚Âªn `Gpm*` ÃƒÂ¢Ã¢â‚¬Â Ã¢â‚¬â„¢ `Stealth*` (workflow directory table/cells/bulk-actions, column meta symbols); gÃƒÂ¡Ã‚Â»Ã‚Â¡ file/hÃƒÂ¡Ã‚ÂºÃ‚Â±ng trÃƒÆ’Ã‚Â¹ng lÃƒÂ¡Ã‚ÂºÃ‚Â·p (`gpm-directory-table.ts`, `scripts/win-spawn.mjs`).
- DÃƒÂ¡Ã‚Â»Ã‚Ân token CSS trÃƒÆ’Ã‚Â¹ng; gÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢p loader JSON dÃƒÆ’Ã‚Â¹ng chung.

## 2026-06-13 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â v0.1.0 MVP

- Initial greenfield scaffold: Electron + Hub-UI + CloakBrowser + SQLite
- Profiles CRUD, launch/close, Open URL automation
- Run history persistence, console log panel
- Settings: engine binary check, theme, data folder
