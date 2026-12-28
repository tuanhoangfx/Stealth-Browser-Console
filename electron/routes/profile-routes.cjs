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
  DEFAULT_WORKER_PORT,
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
const {
  listLiveHeadedProfileDirsNative,
  listExternalHeadlessBrowserRootsNative,
  terminateProcessTreeNative,
} = require("../lib/profile-browser-orphan.cjs");
const {
  toPersonalMirrorCode100xx,
} = require("../lib/agent-personal-mirror-100xx.cjs");
const fs = require("node:fs");
const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
const {
  resolveWorkspaceFilePath,
  importWorkspaceModule,
} = require("../lib/workspace-module-resolve.cjs");

async function invokeWorkspaceModuleRoute(ctx, send, relParts, exportName, buildArgs) {
  try {
    const mod = await importWorkspaceModule(relParts);
    if (!mod || typeof mod[exportName] !== "function") {
      return send.json(ctx.res, 500, {
        ok: false,
        error: `${relParts[relParts.length - 1]} (${exportName}) not found in workspace`,
      });
    }
    const arg = typeof buildArgs === "function" ? buildArgs(ctx) : ctx.body || {};
    const out = await mod[exportName](arg);
    return send.json(ctx.res, 200, out);
  } catch (err) {
    return send.json(ctx.res, 500, {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

function normalizeProfileCodeToken(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length >= 5) return digits.slice(0, 5);
  return digits.padStart(4, "0");
}

const LIVE_HEADED_SCAN_CACHE_TTL_MS = 4_000;
const LIVE_HEADED_SCAN_STALE_MS = 15_000;
const RECONCILE_THROTTLE_MS = 1_500;
const PROFILES_BUFFER_CACHE_TTL_MS = 5_000;
let _liveHeadedScanCache = { atMs: 0, root: "", rows: [] };
let _liveHeadedBgRefreshQueued = false;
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
      const cacheAge = now - _liveHeadedScanCache.atMs;
      if (_liveHeadedScanCache.root === profilesRoot && cacheAge < LIVE_HEADED_SCAN_CACHE_TTL_MS) {
        liveHeaded = _liveHeadedScanCache.rows;
      } else if (
        !process.env.NODE_TEST_CONTEXT &&
        _liveHeadedScanCache.root === profilesRoot &&
        cacheAge < LIVE_HEADED_SCAN_STALE_MS
      ) {
        liveHeaded = _liveHeadedScanCache.rows;
        if (!_liveHeadedBgRefreshQueued) {
          _liveHeadedBgRefreshQueued = true;
          setImmediate(() => {
            _liveHeadedBgRefreshQueued = false;
            try {
              const refreshed = listLiveHeadedProfileDirsNative(profilesRoot, { excludeTaskbarPwa: true });
              _liveHeadedScanCache = {
                atMs: Date.now(),
                root: profilesRoot,
                rows: Array.isArray(refreshed) ? refreshed : [],
              };
            } catch {
              /* ignore background headed scan error */
            }
          });
        }
      } else {
        liveHeaded = listLiveHeadedProfileDirsNative(profilesRoot, { excludeTaskbarPwa: true });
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
      pattern: /^\/api\/(?:catalog|profiles)\/stats$/,
      async handler(ctx) {
        const force = ctx.query?.get?.("force") === "1" || ctx.query?.get?.("reconcile") === "1";
        try {
          sessionManager.reconcileActiveStatuses({ force });
        } catch {
          /* ignore */
        }
        await refreshWorkerSessionsSnapshot({ force });
        const { collectWaitingAgentHeadlessState } = require("../lib/waiting-agent-profiles.cjs");
        const waiting = collectWaitingAgentHeadlessState({
          sessionManager,
          profileService,
          jobQueue,
          force: true,
        });
        return send.json(ctx.res, 200, {
          ok: true,
          stats: profileService.getCatalogStats({ force: true, waitingState: waiting }),
          waiting,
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
      id: "profiles.waiting-batch",
      method: "POST",
      pattern: /^\/api\/profiles\/waiting-batch$/,
      handler(ctx) {
        const { upsertAgentWaitingBatch } = require("../lib/waiting-agent-profiles.cjs");
        const result = upsertAgentWaitingBatch(ctx.body || {});
        return send.json(ctx.res, result.ok ? 200 : 400, result);
      },
    },
    {
      id: "profiles.transfer-service-cookies",
      method: "POST",
      pattern: /^\/api\/(?:stealth\/)?profiles\/transfer-service-cookies$/,
      async handler(ctx) {
        try {
          const { transferServiceCookiesBetweenProfiles } = require("../lib/profile-cookie-transfer.cjs");
          const workerSessions = await refreshWorkerSessionsSnapshot().catch(() => []);
          const localRunningRows =
            (typeof sessionManager.listRunning === "function" ? sessionManager.listRunning() : []) || [];
          const runningRows = mergeTaskbarHeadedRows(
            mergeLocalAndWorkerSessions(localRunningRows, workerSessions),
          );
          const runningById = new Map();
          for (const r of runningRows) {
            const rid = String(r?.id || r?.profileId || "").trim();
            if (!rid) continue;
            const prev = runningById.get(rid);
            if (!prev || (r.headless !== true && r.shadowLane !== true)) {
              runningById.set(rid, r);
            }
          }
          const out = transferServiceCookiesBetweenProfiles({
            fromBrowser: ctx.body?.fromBrowser || ctx.body?.fromProfile || "",
            toBrowser: ctx.body?.toBrowser || ctx.body?.toProfile || "",
            service: ctx.body?.service || "Gmail",
            expectedAccount: ctx.body?.expectedAccount || ctx.body?.email || "",
            profileService,
            userDataRoot,
            runningById,
          });
          return send.json(ctx.res, 200, out);
        } catch (err) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      },
    },
    {
      id: "profiles.run-account-automation",
      method: "POST",
      pattern: /^\/api\/(?:stealth\/)?profiles\/run-account-automation$/,
      handler: (ctx) =>
        invokeWorkspaceModuleRoute(
          ctx,
          send,
          ["P0002-Social-Hub", "server", "stealth-cdp", "00-core", "04-firebase-idp-and-automation-task.mjs"],
          "runSingleAccountAutomationTask",
        ),
    },
    {
      id: "profiles.biometric-vault.get",
      method: "GET",
      pattern: /^\/api\/(?:stealth\/)?biometric-vault$/,
      handler: (ctx) =>
        invokeWorkspaceModuleRoute(
          ctx,
          send,
          ["P0002-Social-Hub", "server", "stealth-cdp", "04-ai-creative", "05-282-harvest-and-biometric-id-card.mjs"],
          "syncAndLoadProfileBiometricVault",
          (reqCtx) => ({
            forceRefresh: (reqCtx.query || new URLSearchParams()).get("refresh") === "1",
          }),
        ),
    },
    {
      id: "profiles.biometric-vault.sync",
      method: "POST",
      pattern: /^\/api\/(?:stealth\/)?biometric-vault\/sync$/,
      handler: (ctx) =>
        invokeWorkspaceModuleRoute(
          ctx,
          send,
          ["P0002-Social-Hub", "server", "stealth-cdp", "04-ai-creative", "05-282-harvest-and-biometric-id-card.mjs"],
          "syncAndLoadProfileBiometricVault",
          () => ({ forceRefresh: true }),
        ),
    },
    {
      id: "profiles.reset-fb-password-via-mail",
      method: "POST",
      pattern: /^\/api\/(?:stealth\/)?reset-fb-password-via-mail$/,
      handler: (ctx) =>
        invokeWorkspaceModuleRoute(
          ctx,
          send,
          ["P0002-Social-Hub", "server", "stealth-cdp", "05-google-family", "01-discord-and-fb-password-reset.mjs"],
          "resetFacebookPasswordViaSameBrowserMail",
          (reqCtx) => {
            const body = reqCtx.body || {};
            return {
              codes: Array.isArray(body.codes) ? body.codes : [],
              maxAccounts: body.maxAccounts || 8,
              concurrency: Math.min(3, Number(body.concurrency) || 2),
              runLive: Boolean(body.runLive),
            };
          },
        ),
    },
    {
      id: "profiles.checkpoint-screenshot",
      method: "GET",
      pattern: /^\/api\/checkpoints\/([^/]+)$/,
      async handler(ctx) {
        try {
          const rawFile = decodeURIComponent(ctx.params?.[1] || "").trim();
          if (!/^checkpoint-[a-zA-Z0-9._-]+\.png$/i.test(rawFile)) {
            return send.json(ctx.res, 400, { ok: false, error: "Invalid checkpoint screenshot filename." });
          }
          const filePath = resolveWorkspaceFilePath(["P0002-Social-Hub", "data", "checkpoints", rawFile]);
          if (!filePath) {
            return send.json(ctx.res, 404, { ok: false, error: "Checkpoint screenshot not found." });
          }
          const buf = fs.readFileSync(filePath);
          if (ctx.res && typeof ctx.res.writeHead === "function") {
            ctx.res.writeHead(200, {
              "Content-Type": "image/png",
              "Access-Control-Allow-Origin": "*",
              "Cache-Control": "public, max-age=3600",
              "Content-Length": buf.length,
            });
            ctx.res.end(buf);
            return;
          }
          return send.json(ctx.res, 200, { ok: true, filePath, size: buf.length });
        } catch (err) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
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
            const padded = queryCodeOrName.length >= 5 ? queryCodeOrName.slice(0, 5) : queryCodeOrName.padStart(4, "0");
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
            if (q.has("status")) {
              try {
                const { collectWaitingAgentHeadlessState } = require("../lib/waiting-agent-profiles.cjs");
                collectWaitingAgentHeadlessState({
                  sessionManager,
                  profileService,
                  jobQueue,
                  force: true,
                });
              } catch {
                /* ignore */
              }
            }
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
        const rawEphemeralSeed = Number(ctx.body?.ephemeralFingerprintSeed ?? ctx.query?.get?.("ephemeralFingerprintSeed"));
        const ephemeralFingerprintSeed = Number.isFinite(rawEphemeralSeed) && rawEphemeralSeed > 0 ? Math.trunc(rawEphemeralSeed) : 0;
        const rawEphemeralPlatform = String(ctx.body?.ephemeralPlatform || ctx.query?.get?.("ephemeralPlatform") || "").trim().toLowerCase();
        const ephemeralPlatform = ["windows", "macos", "linux"].includes(rawEphemeralPlatform) ? rawEphemeralPlatform : "";
        const ephemeralUserAgent = String(ctx.body?.ephemeralUserAgent || ctx.query?.get?.("ephemeralUserAgent") || "").replace(/[\r\n\0]+/g, "").trim();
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
                  ...(ephemeralFingerprintSeed > 0 ? { ephemeralFingerprintSeed } : {}),
                  ...(ephemeralPlatform ? { ephemeralPlatform } : {}),
                  ...(ephemeralUserAgent ? { ephemeralUserAgent } : {}),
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
            const launchedId = String(result?.profile?.id || profileId);
            const profile = profileService.getProfile(launchedId) || profileService.getProfile(profileId);
            const effectiveHeadless = reqHeadless ?? (Boolean(profile?.headless) || isAgentSmokeLaunch());
            if (!effectiveHeadless && ctx.body?.keepVisible !== true) {
              await sessionManager.minimizeProfile(launchedId).catch(() => undefined);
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
        let legacyHeadlessFallbackId = "";
        try {
          let prof =
            profileService.getProfile(rawTarget) ||
            profileService.resolveProfileForLaunch?.({ id: rawTarget, name: rawTarget });
          const agentCloseOnly = Boolean(ctx.body?.agentOnly || isAgentSmokeLaunch());
          if (agentCloseOnly && prof) {
            const mirrorCode = toPersonalMirrorCode100xx(prof?.name || rawTarget);
            if (mirrorCode) {
              const mirrorProf =
                (typeof profileService.findProfileByName === "function"
                  ? profileService.findProfileByName(mirrorCode)
                  : null) ||
                profileService.resolveProfileForLaunch?.({ id: mirrorCode, name: mirrorCode });
              if (mirrorProf?.id && String(mirrorProf.id) !== String(prof.id)) {
                legacyHeadlessFallbackId = String(prof.id);
                prof = mirrorProf;
              }
            }
          }
          if (prof?.id) resolvedId = String(prof.id);
          if (
            globalThis.__stealthActiveOpenUrlProfiles?.has(rawTarget) ||
            globalThis.__stealthActiveOpenUrlProfiles?.has(resolvedId)
          ) {
            return send.json(ctx.res, 200, { ok: true, skipped: "active_open_url_workflow", id: resolvedId });
          }
          const pCode =
            extractProfileCode(prof?.name || "", resolvedId) ||
            normalizeProfileCodeToken(prof?.name || rawTarget);
          if (!ctx.body?.forcePriority && isCodePriorityLocked(/^\d{4,5}$/.test(pCode) ? pCode : "", callerPid, resolvedId)) {
            return send.json(ctx.res, 200, { ok: true, skipped: "priority_agent_lock", code: pCode });
          }
        } catch {
          /* ignore lock read error */
        }
        const wasRunningLocal = Boolean(sessionManager.isRunning?.(resolvedId));
        let result = await sessionManager.close(resolvedId, {
          force: Boolean(ctx.body?.forcePriority || ctx.body?.force),
          forcePriority: Boolean(ctx.body?.forcePriority),
          callerPid,
          agentOnly: Boolean(ctx.body?.agentOnly || isAgentSmokeLaunch()),
        });
        if (
          !wasRunningLocal &&
          process.env.STEALTH_AGENT_WORKER !== "1" &&
          !process.env.NODE_TEST_CONTEXT &&
          !sessionManager.isRunning?.(resolvedId)
        ) {
          try {
            const resp = await fetch(
              `http://127.0.0.1:${DEFAULT_WORKER_PORT}/api/profiles/${encodeURIComponent(resolvedId)}/close`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-Stealth-Agent-Smoke": "1" },
                body: JSON.stringify({
                  force: Boolean(ctx.body?.forcePriority || ctx.body?.force),
                  forcePriority: Boolean(ctx.body?.forcePriority),
                  callerPid,
                  agentOnly: true,
                }),
                signal: AbortSignal.timeout(5000),
              },
            ).catch(() => null);
            if (resp?.ok) {
              const remoteRes = await resp.json().catch(() => null);
              if (remoteRes) result = remoteRes;
              await refreshWorkerSessionsSnapshot({ force: true }).catch(() => null);
            }
          } catch {
            /* ignore remote close error */
          }
        }
        if (result?.status === "closed" && result?.skipped !== "user_interactive_session") {
          resetProfileToLocalIpIfUnpinned(profileService, resolvedId);
        }
        if (legacyHeadlessFallbackId && !sessionManager.isUserInteractiveSession?.(legacyHeadlessFallbackId)) {
          if (sessionManager.isRunning?.(legacyHeadlessFallbackId)) {
            await sessionManager
              .close(legacyHeadlessFallbackId, {
                force: Boolean(ctx.body?.forcePriority || ctx.body?.force),
                forcePriority: Boolean(ctx.body?.forcePriority),
                callerPid,
                agentOnly: true,
              })
              .catch(() => undefined);
          } else if (
            process.env.STEALTH_AGENT_WORKER !== "1" &&
            !process.env.NODE_TEST_CONTEXT &&
            getCachedWorkerSessions({ triggerRefresh: false }).some(
              (w) => String(w?.id || w?.profileId || "") === legacyHeadlessFallbackId && w?.headless === true,
            )
          ) {
            await fetch(
              `http://127.0.0.1:${DEFAULT_WORKER_PORT}/api/profiles/${encodeURIComponent(legacyHeadlessFallbackId)}/close`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json", "X-Stealth-Agent-Smoke": "1" },
                body: JSON.stringify({
                  force: Boolean(ctx.body?.forcePriority || ctx.body?.force),
                  forcePriority: Boolean(ctx.body?.forcePriority),
                  callerPid,
                  agentOnly: true,
                }),
                signal: AbortSignal.timeout(4000),
              },
            ).catch(() => null);
          }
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
        const forcePriority = Boolean(ctx.body?.forcePriority || ctx.body?.force);
        const rawCodes = Array.isArray(ctx.body?.codes)
          ? ctx.body.codes
          : typeof ctx.body?.codes === "string"
            ? ctx.body.codes.trim().split(/[\s,;]+/)
            : [];
        const requestedExtPids = new Set();
        const requestedCodes = new Set();
        for (const entry of rawCodes) {
          const raw = String(entry || "").trim();
          if (!raw) continue;
          const extMatch = raw.match(/^ext-pid-(\d+)$/i);
          if (extMatch) {
            const pNum = Number(extMatch[1]);
            if (Number.isInteger(pNum) && pNum > 0) requestedExtPids.add(pNum);
            continue;
          }
          const norm = normalizeProfileCodeToken(raw);
          if (/^\d{4,5}$/.test(norm) && !/^8\d{3}$/.test(norm)) {
            requestedCodes.add(norm);
            if (headlessOnly) {
              const mirrorCode = toPersonalMirrorCode100xx(norm);
              if (mirrorCode) requestedCodes.add(mirrorCode);
            }
          }
        }
        const rawIds = Array.isArray(ctx.body?.ids) ? ctx.body.ids : [];
        const requestedIds = new Set();
        for (const id of rawIds) {
          const clean = String(id || "").trim();
          if (!clean) continue;
          const extMatch = clean.match(/^ext-pid-(\d+)$/i);
          if (extMatch) {
            const pNum = Number(extMatch[1]);
            if (Number.isInteger(pNum) && pNum > 0) requestedExtPids.add(pNum);
            continue;
          }
          requestedIds.add(clean);
        }
        for (const p of Array.isArray(ctx.body?.pids) ? ctx.body.pids : []) {
          const pNum = Number(p);
          if (Number.isInteger(pNum) && pNum > 0) requestedExtPids.add(pNum);
        }
        const hasExplicitTargets = requestedCodes.size > 0 || requestedIds.size > 0 || requestedExtPids.size > 0;

        const priorityLockedCodes = forcePriority ? new Set() : readActivePriorityLockedCodes();
        const allRunning = sessionManager.listRunning();
        let skippedProtectedOr8xxx = false;
        const sessions = allRunning.filter((row) => {
          if (headlessOnly && !row.headless) return false;
          const rowId = String(row.id || row.profileId || "").trim();
          const code =
            extractProfileCode(row.name || "", rowId) ||
            normalizeProfileCodeToken(row.name || "");
          if (/^8\d{3}$/.test(code) || (!forcePriority && priorityLockedCodes.has(code))) {
            skippedProtectedOr8xxx = true;
            return false;
          }
          if (hasExplicitTargets) {
            return requestedIds.has(rowId) || (/^\d{4,5}$/.test(code) && requestedCodes.has(code));
          }
          return true;
        });

        const closedIds = new Set();
        if (hasExplicitTargets || skippedProtectedOr8xxx || priorityLockedCodes.size > 0 || forcePriority) {
          for (const row of sessions) {
            const closeRes = await sessionManager
              .close(row.id, {
                force: forcePriority,
                forcePriority,
                agentOnly: headlessOnly,
              })
              .catch(() => null);
            if (closeRes?.status === "closed" || closeRes?.ok) {
              closedIds.add(String(row.id));
              if (closeRes?.skipped !== "user_interactive_session") {
                resetProfileToLocalIpIfUnpinned(profileService, row.id);
              }
            }
          }
        } else {
          await sessionManager.closeAll({ headlessOnly });
          for (const row of sessions) {
            closedIds.add(String(row.id));
          }
        }

        if (process.env.STEALTH_AGENT_WORKER !== "1" && !process.env.NODE_TEST_CONTEXT) {
          try {
            const resp = await fetch(`http://127.0.0.1:${DEFAULT_WORKER_PORT}/api/sessions/close-all`, {
              method: "POST",
              headers: { "Content-Type": "application/json", "X-Stealth-Agent-Smoke": "1" },
              body: JSON.stringify({
                headlessOnly,
                forcePriority,
                ...(requestedCodes.size > 0 ? { codes: [...requestedCodes] } : {}),
                ...(requestedIds.size > 0 ? { ids: [...requestedIds] } : {}),
              }),
              signal: AbortSignal.timeout(8000),
            }).catch(() => null);
            if (resp?.ok) {
              const remoteData = await resp.json().catch(() => null);
              const remoteIds = Array.isArray(remoteData?.ids) ? remoteData.ids : [];
              for (const rid of remoteIds) {
                const cleanRid = String(rid || "").trim();
                if (!cleanRid) continue;
                closedIds.add(cleanRid);
                if (!sessionManager.isUserInteractiveSession?.(cleanRid)) {
                  try {
                    profileService.setProfileStatus?.(cleanRid, "closed", {
                      reason: "profile_close",
                      headless: true,
                    });
                  } catch {
                    /* ignore */
                  }
                  resetProfileToLocalIpIfUnpinned(profileService, cleanRid);
                }
              }
              await refreshWorkerSessionsSnapshot({ force: true }).catch(() => null);
            }
          } catch {
            /* ignore remote close-all error */
          }
        }

        const shouldStopExternalFleet =
          process.env.STEALTH_AGENT_WORKER !== "1" &&
          (requestedExtPids.size > 0 || (!hasExplicitTargets && headlessOnly));
        const allowNativeExternal =
          !process.env.NODE_TEST_CONTEXT &&
          process.env.STEALTH_DISABLE_WORKER_SESSIONS_BRIDGE !== "1" &&
          process.env.STEALTH_DISABLE_EXTERNAL_HEADLESS_SCAN !== "1";
        const scanExternalHeadless =
          typeof deps?.listExternalHeadlessRoots === "function"
            ? deps.listExternalHeadlessRoots
            : allowNativeExternal
              ? listExternalHeadlessBrowserRootsNative
              : null;
        const killExternalTree =
          typeof deps?.terminateProcessTree === "function"
            ? deps.terminateProcessTree
            : allowNativeExternal
              ? terminateProcessTreeNative
              : null;
        if (shouldStopExternalFleet && typeof scanExternalHeadless === "function" && typeof killExternalTree === "function") {
          try {
            const workerRows =
              !process.env.NODE_TEST_CONTEXT ? getCachedWorkerSessions({ triggerRefresh: false }) : [];
            const combinedTracked = [...allRunning, ...(Array.isArray(workerRows) ? workerRows : [])];
            const trackedPids = combinedTracked.map((r) => Number(r?.pid || 0)).filter((n) => n > 0);
            const trackedPorts = combinedTracked
              .map((r) => Number(r?.debugPort || r?.port || 0))
              .filter((n) => n > 0);
            const trackedDirs = combinedTracked.map((r) => String(r?.userDataDir || "").trim()).filter(Boolean);
            const extRoots = scanExternalHeadless({
              trackedPids,
              trackedPorts,
              trackedDirs,
              forceFresh: true,
            });
            for (const ext of Array.isArray(extRoots) ? extRoots : []) {
              const extPid = Number(ext?.pid || 0);
              if (!Number.isInteger(extPid) || extPid <= 0) continue;
              if (requestedExtPids.size > 0 && !requestedExtPids.has(extPid)) continue;
              const killedCount = Number(
                killExternalTree([extPid], {
                  allowKillHeadedUser: false,
                  allowTaskbarPwa: false,
                  source: "sessions.closeAll:external",
                }) || 0,
              );
              if (killedCount > 0) {
                closedIds.add(`ext-pid-${extPid}`);
              }
            }
          } catch {
            /* ignore external headless close error */
          }
        }

        reconcileActiveStatusesThrottled(true);
        return send.json(ctx.res, 200, {
          ok: true,
          count: closedIds.size,
          ids: [...closedIds],
          ...(requestedCodes.size > 0 ? { codes: [...requestedCodes] } : {}),
        });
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
          waitingHeadlessQueue: sessionManager.listWaitingHeadlessLaunches?.() || [],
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
