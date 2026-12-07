"use strict";
/**
 * Profile catalog CRUD, launch/close lifecycle, agent-pool (`9000–9999`) provisioning,
 * active session listings, activity logs, events, and run history routes.
 */
const {
  launchProfile: launchProfileOp,
  resetProfileToLocalIpIfUnpinned,
} = require("../services/profile-ops.cjs");
const { extractProfileCode } = require("../lib/profile-code.cjs");
const { isAgentSmokeLaunch } = require("../lib/agent-smoke-mode.cjs");
const {
  refreshWorkerSessionsSnapshot,
  getCachedWorkerSessions,
  hasFreshWorkerSessionsSnapshot,
  mergeLocalAndWorkerSessions,
} = require("../lib/worker-sessions-bridge.cjs");
const {
  parseAgentSmokeFlag,
  parseAgentCallerId,
  runWithAgentSmokeRequest,
  getAgentCallerId,
} = require("../lib/agent-smoke-context.cjs");
const { listLiveHeadedProfileDirsNative } = require("../lib/profile-browser-orphan.cjs");
const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");

const LIVE_HEADED_SCAN_CACHE_TTL_MS = 2_500;
const RECONCILE_THROTTLE_MS = 1_500;
const PROFILES_BUFFER_CACHE_TTL_MS = 5_000;
let _liveHeadedScanCache = { atMs: 0, root: "", rows: [] };
let _lastReconcileAtMs = 0;
const _serializedProfilesListCache = new Map();

function writeRawJsonBufferCompat(send, res, statusCode, buf) {
  if (typeof send?.rawJsonBuffer === "function") {
    return send.rawJsonBuffer(res, statusCode, buf);
  }
  if (res.writableEnded || res.destroyed) return;
  const bodyBuf = Buffer.isBuffer(buf) ? buf : Buffer.from(String(buf || ""), "utf8");
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Content-Length": bodyBuf.length,
  });
  res.end(bodyBuf);
}

function buildProfileRoutes(deps) {
  const {
    sessionManager,
    profileService,
    jobQueue,
    userDataRoot,
    send,
    lockGuards,
    runtimeHelpers,
  } = deps;
  const { isCodePriorityLocked, readActivePriorityLockedCodes } = lockGuards;
  const { patchProfileHandler } = runtimeHelpers;

  const reconcileActiveStatusesThrottled = (force = false) => {
    const now = Date.now();
    if (!force && now - _lastReconcileAtMs < RECONCILE_THROTTLE_MS) return;
    _lastReconcileAtMs = now;
    try {
      if (typeof sessionManager.reconcileActiveStatuses === "function") {
        sessionManager.reconcileActiveStatuses();
      } else if (typeof sessionManager.syncProfileStatuses === "function") {
        sessionManager.syncProfileStatuses();
      }
    } catch {
      /* ignore */
    }
  };

  const mergeTaskbarHeadedRows = (rows = []) => {
    if (process.env.STEALTH_AGENT_WORKER === "1") {
      return Array.isArray(rows) ? rows : [];
    }
    const out = Array.isArray(rows) ? [...rows] : [];
    const seenIds = new Set(out.map((r) => String(r?.id || r?.profileId || "")).filter(Boolean));
    try {
      const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
      const profilesRoot = resolveProfilesRoot(root);
      const now = Date.now();
      let liveHeaded;
      if (_liveHeadedScanCache.root === profilesRoot && now - _liveHeadedScanCache.atMs < LIVE_HEADED_SCAN_CACHE_TTL_MS) {
        liveHeaded = _liveHeadedScanCache.rows;
      } else {
        liveHeaded = listLiveHeadedProfileDirsNative(profilesRoot);
        _liveHeadedScanCache = {
          atMs: now,
          root: profilesRoot,
          rows: Array.isArray(liveHeaded) ? liveHeaded : [],
        };
      }
      for (const item of Array.isArray(liveHeaded) ? liveHeaded : []) {
        const rid = String(item?.profileId || "").trim();
        if (!rid || seenIds.has(rid)) continue;
        const prof = profileService.getProfile(rid);
        if (!prof) continue;
        if (prof.status !== "running") {
          try {
            profileService.setProfileStatus(rid, "running", { headless: false });
          } catch {
            /* ignore */
          }
        }
        seenIds.add(rid);
        out.push({
          id: rid,
          profileId: rid,
          name: prof.name || rid,
          userDataDir: item.userDataDir,
          debugPort: Number(item.debugPort) || 0,
          headless: false,
          shadowLane: false,
          callerId: "user:headed:taskbar",
        });
      }
    } catch {
      /* best-effort taskbar detection */
    }
    return out;
  };

  return [
    {
      id: "profiles.ensure-agent-pool",
      method: "POST",
      pattern: /^\/api\/profiles\/ensure-agent-pool$/,
      handler(ctx) {
        if (ctx.body?.rangeStart !== undefined && ctx.body?.rangeEnd !== undefined) {
          const start = Math.max(0, Math.min(99999, Number(ctx.body.rangeStart) || 1));
          const end = Math.max(start, Math.min(99999, Number(ctx.body.rangeEnd) || 99999));
          const result = profileService.createProfilesBulkByRange({
            start,
            end,
            defaults: {
              note: String(ctx.body?.note || "").trim(),
            },
          });
          return send.json(ctx.res, 200, {
            ok: true,
            ...result,
            poolRange: `${String(start).padStart(4, "0")}-${String(end).padStart(4, "0")}`,
          });
        }
        let names = [];
        if (Array.isArray(ctx.body?.names) && ctx.body.names.length) {
          names = ctx.body.names
            .map((n) => String(n || "").trim().padStart(4, "0"))
            .filter((n) => /^9\d{3}$/.test(n));
        } else if (ctx.body?.start !== undefined || ctx.body?.count !== undefined) {
          const start = Math.max(9000, Math.min(9999, Number(ctx.body?.start) || 9000));
          const count = Math.max(1, Math.min(1000, Number(ctx.body?.count) || 20));
          for (let n = start; n < Math.min(10000, start + count); n += 1) {
            names.push(String(n));
          }
        }
        if (!names.length) {
          names = Array.from({ length: 20 }, (_, i) => String(9000 + i));
        }
        const result = profileService.createProfilesBulkByNames({
          names,
          defaults: {
            note:
              String(ctx.body?.note || "").trim() ||
              "Agent pool — ephemeral sequential headless pool (9000–9999 / 9xxx); zero persistent user data",
          },
        });
        const lite = profileService.listProfilesLite();
        const present = names.filter((n) => lite.some((p) => String(p.name || "").trim() === n));
        const missing = names.filter((n) => !present.includes(n));
        return send.json(ctx.res, 200, {
          ok: missing.length === 0,
          ...result,
          present,
          missing,
          pool: names,
          poolRange: "9000-9999",
        });
      },
    },
    {
      id: "sessions.list",
      method: "GET",
      pattern: /^\/api\/(?:v1\/)?sessions$/,
      handler(ctx) {
        reconcileActiveStatusesThrottled(ctx.query?.get?.("reconcile") === "1");
        return send.json(ctx.res, 200, {
          ok: true,
          sessions: sessionManager.listRunning(),
        });
      },
    },
    {
      id: "catalog.stats",
      method: "GET",
      pattern: /^\/api\/catalog\/stats$/,
      async handler(ctx) {
        try {
          sessionManager.reconcileActiveStatuses();
        } catch {
          /* ignore */
        }
        await refreshWorkerSessionsSnapshot();
        const { collectWaitingAgentHeadlessState } = require("../lib/waiting-agent-profiles.cjs");
        return send.json(ctx.res, 200, {
          ok: true,
          stats: profileService.getCatalogStats(),
          waiting: collectWaitingAgentHeadlessState({ sessionManager, profileService, jobQueue }),
        });
      },
    },
    {
      id: "profiles.boost-waiting",
      method: "POST",
      pattern: /^\/api\/profiles\/([^/]+)\/boost-waiting$/,
      handler(ctx) {
        const profileId = decodeURIComponent(ctx.params[1] || "");
        const { boostWaitingAgentProfile } = require("../lib/waiting-agent-profiles.cjs");
        const result = boostWaitingAgentProfile(profileId);
        return send.json(ctx.res, result.ok ? 200 : 400, result);
      },
    },
    {
      id: "profiles.activity-log",
      method: "POST",
      pattern: /^\/api\/profiles\/([^/]+)\/activity-log$/,
      async handler(ctx) {
        const profileId = decodeURIComponent(ctx.params[1] || "");
        const text = String(ctx.body?.text || ctx.body?.message || "").trim();
        const { recordProfileActivityLog } = require("../lib/waiting-agent-profiles.cjs");
        const result = recordProfileActivityLog(profileId, text, ctx.body || {});
        const { p0020SyncPromise, ...payload } = result;
        if (ctx.body?.awaitSync && p0020SyncPromise) {
          payload.p0020Sync = await p0020SyncPromise;
        }
        return send.json(ctx.res, result.ok ? 200 : 400, payload);
      },
    },
    {
      id: "profiles.list",
      method: "GET",
      pattern: /^\/api\/profiles$/,
      async handler(ctx) {
        const q = ctx.query || new URLSearchParams();
        reconcileActiveStatusesThrottled(q.get("reconcile") === "1");
        const includeUserHeadedPort =
          q.get("includeUserHeadedPort") === "1" ||
          process.env.STEALTH_ALLOW_AGENT_ON_USER_HEADED === "1";
        const localOnly = q.get("localOnly") === "1";
        const forceReconcile = q.get("reconcile") === "1";
        const workerSessions = localOnly
          ? []
          : !forceReconcile && hasFreshWorkerSessionsSnapshot()
            ? getCachedWorkerSessions({ triggerRefresh: true })
            : await refreshWorkerSessionsSnapshot();
        // Build O(1) lookup map once per request instead of O(N) legacySm.listRunning() per profile!
        const localRunningRows = (typeof sessionManager.listRunning === "function" ? sessionManager.listRunning() : []) || [];
        const runningRows = mergeTaskbarHeadedRows(mergeLocalAndWorkerSessions(localRunningRows, workerSessions));
        const runningById = new Map();
        for (const r of runningRows) {
          const rid = String(r.id || r.profileId || "");
          if (!rid) continue;
          const prev = runningById.get(rid);
          if (!prev || (r.headless !== true && r.shadowLane !== true)) {
            runningById.set(rid, r);
          }
        }
        const enrich = (p) => {
          const sess = runningById.get(String(p.id));
          const isRunning = Boolean(sess);
          const isUserHeaded = Boolean(sess && sess.headless !== true && sess.shadowLane !== true);
          return {
            id: p.id,
            name: p.name,
            status: isRunning ? "running" : p.status,
            running: isRunning,
            userInteractiveHeaded: isUserHeaded || undefined,
            debugPort:
              isUserHeaded && !includeUserHeadedPort
                ? undefined
                : sess?.debugPort
                  ? Number(sess.debugPort)
                  : undefined,
            ...(p.note ? { note: p.note } : {}),
            ...(p.startupUrl ? { startupUrl: p.startupUrl } : {}),
            ...(p.timezone ? { timezone: p.timezone } : {}),
            ...(p.locale ? { locale: p.locale } : {}),
            ...(p.activityLog ? { activityLog: p.activityLog } : {}),
            ...(p.activityLogHistory ? { activityLogHistory: p.activityLogHistory } : {}),
          };
        };

        const hasFilter = q.has("search") || q.has("group") || q.has("status") || q.has("sort");
        if (q.get("running") === "1" && !hasFilter) {
          const runningProfiles = [];
          for (const [rid, sess] of runningById.entries()) {
            const prof = profileService.getProfile(rid);
            if (prof) {
              runningProfiles.push(enrich(prof));
            } else {
              const isUserHeaded = Boolean(sess && sess.headless !== true && sess.shadowLane !== true);
              runningProfiles.push({
                id: rid,
                name: sess?.name || rid,
                status: "running",
                running: true,
                userInteractiveHeaded: isUserHeaded || undefined,
                debugPort:
                  isUserHeaded && !includeUserHeadedPort
                    ? undefined
                    : sess?.debugPort
                      ? Number(sess.debugPort)
                      : undefined,
              });
            }
          }
          return send.json(ctx.res, 200, {
            ok: true,
            profiles: runningProfiles,
            total: runningProfiles.length,
          });
        }

        const queryCodeOrName = String(q.get("code") || q.get("name") || "").trim();
        if (queryCodeOrName && !hasFilter && typeof profileService.findProfilesByName === "function") {
          const tokens = [queryCodeOrName];
          if (/^\d{1,5}$/.test(queryCodeOrName)) {
            const padded = queryCodeOrName.padStart(4, "0");
            if (padded !== queryCodeOrName) tokens.push(padded);
          }
          const matchedMap = new Map();
          for (const tok of tokens) {
            for (const row of profileService.findProfilesByName(tok) || []) {
              if (row && row.id && !matchedMap.has(String(row.id))) {
                matchedMap.set(String(row.id), enrich(row));
              }
            }
          }
          const matched = [...matchedMap.values()];
          return send.json(ctx.res, 200, {
            ok: true,
            profiles: matched,
            total: matched.length,
          });
        }

        const liteRev =
          typeof profileService.getProfilesLiteRevision === "function"
            ? Number(profileService.getProfilesLiteRevision()) || 0
            : 0;
        const buildRunningSig = () =>
          [...runningById.entries()]
            .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
            .map(
              ([rid, r]) =>
                `${rid}:${r.headless === true ? 1 : 0}:${r.shadowLane === true ? 1 : 0}:${Number(r.debugPort) || 0}`,
            )
            .join(",");

        const sendCachedFullCatalog = (variantKey, buildPayload) => {
          const now = Date.now();
          if (liteRev > 0) {
            const cacheKey = `${variantKey}|${liteRev}|${includeUserHeadedPort ? 1 : 0}|${localOnly ? 1 : 0}|${buildRunningSig()}`;
            const hit = _serializedProfilesListCache.get(variantKey);
            if (hit && hit.key === cacheKey && now - hit.atMs < PROFILES_BUFFER_CACHE_TTL_MS) {
              return writeRawJsonBufferCompat(send, ctx.res, 200, hit.buf);
            }
            const payload = buildPayload();
            const buf = Buffer.from(JSON.stringify(payload), "utf8");
            if (_serializedProfilesListCache.size >= 8) {
              _serializedProfilesListCache.clear();
            }
            _serializedProfilesListCache.set(variantKey, { key: cacheKey, atMs: now, buf });
            return writeRawJsonBufferCompat(send, ctx.res, 200, buf);
          }
          return send.json(ctx.res, 200, buildPayload());
        };

        // Fast-path for agent full-catalog queries (e.g. ?limit=10000 with no search/group/status filter):
        // Use listProfilesLite() (id, name, status only) instead of listProfilesPage() (LEFT JOIN + 10k JSON.parse).
        const requestedLimit = Number(q.get("limit") || 0);
        const requestedOffset = Number(q.get("offset") || 0);
        if (requestedLimit >= 2000 && requestedOffset === 0 && !hasFilter) {
          return sendCachedFullCatalog(`limit:${requestedLimit}`, () => {
            const allLite = profileService.listProfilesLite();
            const sliced = allLite.slice(0, requestedLimit).map(enrich);
            return {
              ok: true,
              profiles: sliced,
              total: allLite.length,
              limit: requestedLimit,
              offset: 0,
            };
          });
        }

        // Paginated path: kích hoạt khi có ?limit / ?offset / ?search / ?group / ?status.
        const paged = q.has("limit") || q.has("offset") || q.has("search") || q.has("group") || q.has("status");
        if (paged) {
          const safeLimit = Math.max(1, Math.min(500, Number(q.get("limit") ?? 100) || 100));
          const safeOffset = Math.max(0, Number(q.get("offset") ?? 0) || 0);
          const dirParam = q.get("dir") ?? "desc";
          const buildPagedPayload = () => {
            const page = profileService.listProfilesPage({
              limit: safeLimit,
              offset: safeOffset,
              search: q.get("search") ?? undefined,
              groupId: q.get("group") ?? undefined,
              status: q.get("status") ?? undefined,
              sort: q.get("sort") ?? "updated_at",
              dir: dirParam,
            });
            const isAgentSmokeHeader = String(ctx.req?.headers?.["x-stealth-agent-smoke"] || "").trim() === "1";
            if (page.profiles.length <= 200 && process.env.STEALTH_AGENT_WORKER !== "1" && !isAgentSmokeHeader) {
              const nowWarm = Date.now();
              if (!globalThis.__STEALTH_LAST_BADGE_WARM_AT__ || nowWarm - globalThis.__STEALTH_LAST_BADGE_WARM_AT__ > 15_000) {
                globalThis.__STEALTH_LAST_BADGE_WARM_AT__ = nowWarm;
                setImmediate(() => {
                  try {
                    const { warmBadgeIcosForProfiles } = require("../lib/profile-taskbar-native.cjs");
                    warmBadgeIcosForProfiles(page.profiles, { limit: 12 });
                  } catch {
                    /* ignore */
                  }
                });
              }
            }
            return {
              ok: true,
              profiles: page.profiles.map(enrich),
              total: page.total,
              limit: page.limit,
              offset: page.offset,
            };
          };
          if (!hasFilter && safeOffset === 0 && !forceReconcile) {
            return sendCachedFullCatalog(`page:${safeLimit}:${dirParam}`, buildPagedPayload);
          }
          return send.json(ctx.res, 200, buildPagedPayload());
        }

        // Backward-compat: không param → trả toàn bộ (P0025 dựa vào điều này).
        // Dùng projection lite (id/name/status) + pre-serialized Buffer cache.
        return sendCachedFullCatalog("all", () => {
          const profiles = profileService.listProfilesLite().map(enrich);
          return { ok: true, profiles };
        });
      },
    },
    {
      id: "profiles.detail",
      method: "GET",
      pattern: /^\/api\/profiles\/([^/]+)$/,
      handler(ctx) {
        const profile = profileService.getProfile(ctx.params[1]);
        if (!profile) {
          return send.json(ctx.res, 404, { ok: false, error: "Profile not found" });
        }
        return send.json(ctx.res, 200, { ok: true, profile });
      },
    },
    {
      id: "profiles.launch",
      method: "POST",
      pattern: /^\/api\/profiles\/([^/]+)\/launch$/,
      async handler(ctx) {
        const profileId = ctx.params[1];
        const country = String(ctx.body?.country || ctx.query?.get?.("country") || "").trim();
        const proxy = String(ctx.body?.proxy || ctx.query?.get?.("proxy") || "").trim();
        const ephemeralProxy = String(ctx.body?.ephemeralProxy || ctx.query?.get?.("ephemeralProxy") || "").trim();
        const timezone = String(ctx.body?.timezone || ctx.query?.get?.("timezone") || "").trim();
        const locale = String(ctx.body?.locale || ctx.query?.get?.("locale") || "").trim();
        const rawHeadless = ctx.body?.headless ?? ctx.query?.get?.("headless");
        const explicitHeaded =
          (rawHeadless === false || rawHeadless === "0" || rawHeadless === "false") &&
          Boolean(ctx.body?.headed === true || ctx.body?.allow_headed_ui === true);
        // HTTP /api/profiles/:id/launch is exclusively called by automated scripts/workers/agents
        // (P0003 Desktop UI uses Electron IPC `profiles:launch`). Default HTTP API launches to headless=true
        // unless explicitHeaded (`{ headless: false, headed: true }`) is passed.
        const isReqAgentSmoke = !explicitHeaded || Boolean(parseAgentSmokeFlag(ctx.req, ctx.body) || isAgentSmokeLaunch());
        const reqHeadless = explicitHeaded ? false : true;
        const rawShadowLane = ctx.body?.shadowLane ?? ctx.query?.get?.("shadowLane");
        const reqShadowLane =
          rawShadowLane === true || rawShadowLane === "1" || rawShadowLane === "true"
            ? true
            : undefined;
        const reqSkipStartupUrl = Boolean(ctx.body?.skipStartupUrl || ctx.query?.get?.("skipStartupUrl") === "1" || isReqAgentSmoke);
        const reqTaskExempt = Boolean(
          ctx.body?.taskExempt === true ||
            ctx.body?.taskExempt === "1" ||
            ctx.body?.taskExempt === "true" ||
            ctx.query?.get?.("taskExempt") === "1",
        );
        const reqSkipGeoip = Boolean(
          ctx.body?.skipGeoip === true ||
            ctx.body?.geoip === false ||
            ctx.query?.get?.("skipGeoip") === "1",
        );
        const reqAgentReason = String(ctx.body?.agentReason || ctx.query?.get?.("agentReason") || "").trim();
        try {
          const reqCallerId = parseAgentCallerId(ctx.req, ctx.body) || getAgentCallerId() || "";
          const result = await runWithAgentSmokeRequest(
            isReqAgentSmoke,
            () =>
              launchProfileOp(
                { sessionManager, profileService, userDataRoot },
                {
                  id: profileId,
                  country,
                  proxy,
                  ephemeralProxy,
                  timezone,
                  locale,
                  headless: reqHeadless,
                  shadowLane: reqShadowLane,
                  skipStartupUrl: reqSkipStartupUrl,
                  loadExtensionsInHeadless: Boolean(ctx.body?.loadExtensionsInHeadless),
                  taskExempt: reqTaskExempt,
                  skipGeoip: reqSkipGeoip,
                  agentReason: reqAgentReason,
                },
              ),
            reqCallerId,
          );
          if (result.ok) {
            const profile = profileService.getProfile(profileId);
            const effectiveHeadless = reqHeadless ?? (Boolean(profile?.headless) || isAgentSmokeLaunch());
            if (!effectiveHeadless && ctx.body?.keepVisible !== true) {
              await sessionManager.minimizeProfile(profileId).catch(() => undefined);
              // CDP minimize can race the first badge stamp — force re-apply after.
              try {
                const { scheduleProfileTaskbarBadgeApply, formatProfileWindowLabel } = require("../lib/profile-window-title.cjs");
                const { readSidecarPid } = require("../lib/profile-user-data-repair.cjs");
                if (profile) {
                  const dir = result.userDataDir || "";
                  scheduleProfileTaskbarBadgeApply(
                    dir,
                    formatProfileWindowLabel(profile),
                    extractProfileCode(profile.name, profile.id),
                    {
                      browserPid: readSidecarPid(dir)?.pid || 0,
                      headless: effectiveHeadless,
                      force: true,
                    },
                  );
                }
              } catch {
                /* ignore */
              }
            }
          }
          return send.json(ctx.res, 200, result);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          if (message === "Profile not found.") {
            return send.json(ctx.res, 404, { ok: false, error: "Profile không tồn tại" });
          }
          return send.json(ctx.res, 500, { ok: false, error: message });
        }
      },
    },
    {
      id: "profiles.close",
      method: "POST",
      pattern: /^\/api\/(?:v1\/)?profiles\/(?:([^/]+)\/(?:close|stop)|(?:close|stop))$/,
      async handler(ctx) {
        const rawTarget = String(
          decodeURIComponent(ctx.params[1] || "") ||
            ctx.body?.profileId ||
            ctx.body?.id ||
            ctx.body?.code ||
            ctx.body?.browser ||
            "",
        ).trim();
        if (!rawTarget) {
          return send.json(ctx.res, 400, { ok: false, error: "Missing profileId" });
        }
        const callerPid = Number(ctx.body?.callerPid || 0);
        let resolvedId = rawTarget;
        try {
          const prof =
            profileService.getProfile(rawTarget) ||
            profileService.resolveProfileForLaunch?.({ id: rawTarget, name: rawTarget });
          if (prof?.id) resolvedId = String(prof.id);
          if (
            globalThis.__stealthActiveOpenUrlProfiles?.has(rawTarget) ||
            globalThis.__stealthActiveOpenUrlProfiles?.has(resolvedId)
          ) {
            return send.json(ctx.res, 200, { ok: true, skipped: "active_open_url_workflow", id: resolvedId });
          }
          const pCode =
            extractProfileCode(prof?.name || "", resolvedId) ||
            String(prof?.name || rawTarget || "").trim().padStart(4, "0");
          if (!ctx.body?.forcePriority && isCodePriorityLocked(/^\d{4}$/.test(pCode) ? pCode : "", callerPid, resolvedId)) {
            return send.json(ctx.res, 200, { ok: true, skipped: "priority_agent_lock", code: pCode });
          }
        } catch {
          /* ignore lock read error */
        }
        const result = await sessionManager.close(resolvedId, {
          force: Boolean(ctx.body?.forcePriority || ctx.body?.force),
          forcePriority: Boolean(ctx.body?.forcePriority),
          callerPid,
          agentOnly: Boolean(ctx.body?.agentOnly || isAgentSmokeLaunch()),
        });
        if (result?.status === "closed" && result?.skipped !== "user_interactive_session") {
          resetProfileToLocalIpIfUnpinned(profileService, resolvedId);
        }
        return send.json(ctx.res, 200, result);
      },
    },
    {
      id: "sessions.closeAll",
      method: "POST",
      pattern: /^\/api\/sessions\/close-all$/,
      async handler(ctx) {
        const headlessOnly = ctx.body?.headlessOnly === false && !isAgentSmokeLaunch() ? false : true;
        const priorityLockedCodes = readActivePriorityLockedCodes();
        const allRunning = sessionManager.listRunning();
        let skippedProtectedOr8xxx = false;
        const sessions = allRunning.filter((row) => {
          if (headlessOnly && !row.headless) return false;
          const code = String(row.name || "").trim().padStart(4, "0");
          if (/^8\d{3}$/.test(code) || priorityLockedCodes.has(code)) {
            skippedProtectedOr8xxx = true;
            return false;
          }
          return true;
        });
        if (skippedProtectedOr8xxx || priorityLockedCodes.size > 0) {
          for (const row of sessions) {
            await sessionManager.close(row.id).catch(() => null);
          }
        } else {
          await sessionManager.closeAll({ headlessOnly });
        }
        return send.json(ctx.res, 200, { ok: true, count: sessions.length, ids: sessions.map((row) => row.id) });
      },
    },
    {
      id: "sessions.running",
      method: "GET",
      pattern: /^\/api\/sessions\/running$/,
      async handler(ctx) {
        const localOnly = ctx.query?.get("localOnly") === "1";
        const localSessions = sessionManager.listRunning();
        const workerSessions = localOnly ? [] : await refreshWorkerSessionsSnapshot();
        return send.json(ctx.res, 200, {
          ok: true,
          sessions: mergeTaskbarHeadedRows(mergeLocalAndWorkerSessions(localSessions, workerSessions)),
          deferredAgentQueue: sessionManager.listDeferredAgentTasks?.() || [],
        });
      },
    },
    {
      id: "profiles.status",
      method: "GET",
      pattern: /^\/api\/profiles\/([^/]+)\/status$/,
      handler(ctx) {
        const profileId = ctx.params[1];
        const profile = profileService.getProfile(profileId);
        const rawProxy = String(profile?.proxy || "").trim();
        const workerSessions = getCachedWorkerSessions({ triggerRefresh: true });
        const runningInWorker = Array.isArray(workerSessions)
          ? workerSessions.some((s) => String(s?.id || s?.profileId || "") === String(profileId))
          : false;
        return send.json(ctx.res, 200, {
          ok: true,
          profileId,
          running: Boolean(sessionManager.isRunning(profileId) || runningInWorker),
          status: profile?.status ?? "unknown",
          isDirectProxy: !rawProxy || /^direct$/i.test(rawProxy),
        });
      },
    },
    {
      id: "profiles.reset-defaults",
      method: "POST",
      pattern: /^\/api\/profiles\/reset-defaults$/,
      handler(ctx) {
        const ids = Array.isArray(ctx.body?.ids) ? ctx.body.ids.map(String).filter(Boolean) : [];
        const result = profileService.bulkUpdateProfiles(ids, { resetToDefaults: true });
        return send.json(ctx.res, 200, {
          ok: true,
          count: result.count,
          profiles: result.profiles || [],
        });
      },
    },
    {
      id: "profiles.patch",
      method: "PATCH",
      pattern: /^\/api\/profiles\/([^/]+)$/,
      handler(ctx) {
        return patchProfileHandler(ctx);
      },
    },
    {
      id: "profiles.update",
      method: "POST",
      pattern: /^\/api\/profiles\/([^/]+)\/update$/,
      handler(ctx) {
        return patchProfileHandler(ctx);
      },
    },
    {
      id: "profiles.events",
      method: "GET",
      pattern: /^\/api\/profiles\/([^/]+)\/events$/,
      handler(ctx) {
        const profileId = decodeURIComponent(ctx.params[1] || "");
        const rawLim =
          typeof ctx.query?.get === "function" ? ctx.query.get("limit") : ctx.query?.limit;
        const rawOff =
          typeof ctx.query?.get === "function" ? ctx.query.get("offset") : ctx.query?.offset;
        const limit = Math.min(500, Math.max(1, Number(rawLim) || 100));
        const offset = Math.max(0, Math.floor(Number(rawOff) || 0));
        return send.json(ctx.res, 200, {
          ok: true,
          events: profileService.listProfileEvents(profileId, limit, offset),
        });
      },
    },
    {
      id: "events.recent",
      method: "GET",
      pattern: /^\/api\/events$/,
      handler(ctx) {
        const rawLim =
          typeof ctx.query?.get === "function" ? ctx.query.get("limit") : ctx.query?.limit;
        const rawOff =
          typeof ctx.query?.get === "function" ? ctx.query.get("offset") : ctx.query?.offset;
        const limit = Math.min(500, Math.max(1, Number(rawLim) || 200));
        const offset = Math.max(0, Math.floor(Number(rawOff) || 0));
        const events =
          typeof profileService.listRecentProfileEvents === "function"
            ? profileService.listRecentProfileEvents(limit, offset)
            : [];
        return send.json(ctx.res, 200, {
          ok: true,
          events,
        });
      },
    },
    {
      id: "runs.list",
      method: "GET",
      pattern: /^\/api\/(?:runs|history)$/,
      handler(ctx) {
        const rawLim =
          typeof ctx.query?.get === "function" ? ctx.query.get("limit") : ctx.query?.limit;
        const limit = Math.min(500, Math.max(1, Number(rawLim) || 100));
        const runs = typeof profileService.listRuns === "function" ? profileService.listRuns(limit) : [];
        return send.json(ctx.res, 200, {
          ok: true,
          runs,
        });
      },
    },
  ];
}

module.exports = {
  buildProfileRoutes,
};
