"use strict";
/**
 * Cookie Guard snapshot/restore, Backup Directory stats, Cookie-to-P0020 reconcile,
 * and MV3 Extensions (`E0001-cookie-bridge`, `E0002-browser-operator`, Chrome Web Store) routes.
 */
const fs = require("node:fs");
const path = require("node:path");

const { extractProfileCode } = require("../lib/profile-code.cjs");
const {
  getP0003SsoStatusSummary,
  isAllowedExtensionSsoOrigin,
  isCustomer8xxxProfileCode,
  isPlausibleJwtToken,
  resolveOrMintP0003AutoLoginBundle,
  syncP0003RendererAuth,
} = require("../lib/p0003-extension-sso-broker.cjs");

function resolveSsoSessionFilePath(userDataRoot) {
  const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
  return path.join(String(root || "."), "extensions-sso-session.json");
}

function readStoredExtensionSsoSession(userDataRoot) {
  try {
    const fp = resolveSsoSessionFilePath(userDataRoot);
    if (!fs.existsSync(fp)) return null;
    const parsed = JSON.parse(fs.readFileSync(fp, "utf8"));
    if (!parsed || typeof parsed !== "object") return null;
    const hasData = isPlausibleJwtToken(parsed?.data?.access_token);
    const hasIdentity = isPlausibleJwtToken(parsed?.identity?.access_token);
    if (!hasData && !hasIdentity) return null;
    return {
      source: String(parsed.source || "extension"),
      updatedAt: String(parsed.updatedAt || ""),
      identity: hasIdentity ? parsed.identity : null,
      data: hasData ? parsed.data : null,
    };
  } catch {
    return null;
  }
}

function sanitizeSharedExtensionPlane(plane) {
  if (!plane || typeof plane !== "object" || !isPlausibleJwtToken(plane.access_token)) return null;
  // Never store live Electron renderer or browser-tab refresh_token in shared extension SSO JSON.
  // Only tokens explicitly minted for extensions (`user_provider === "p0003-sso"`) keep refresh_token.
  if (plane.user_provider === "p0003-sso") return plane;
  return {
    ...plane,
    refresh_token: "",
    relayOnly: true,
  };
}

function writeStoredExtensionSsoSession(userDataRoot, payload = {}) {
  const identity = sanitizeSharedExtensionPlane(payload?.identity);
  const data = sanitizeSharedExtensionPlane(payload?.data);
  if (!data && !identity) {
    return { ok: false, error: "Invalid SSO token bundle" };
  }
  const fp = resolveSsoSessionFilePath(userDataRoot);
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  const record = {
    source: String(payload.source || "extension").slice(0, 24),
    updatedAt: new Date().toISOString(),
    identity,
    data,
  };
  const tmp = `${fp}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(record), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tmp, fp);
  return { ok: true, saved: true, updatedAt: record.updatedAt, source: record.source };
}

function clearStoredExtensionSsoSession(userDataRoot) {
  try {
    const fp = resolveSsoSessionFilePath(userDataRoot);
    if (fs.existsSync(fp)) fs.unlinkSync(fp);
  } catch {
    /* ignore */
  }
  return { ok: true, cleared: true };
}

function normalizeRequestedProfileIds(profileService, body) {
  const rawIds = Array.isArray(body?.profileIds)
    ? body.profileIds
    : Array.isArray(body?.ids)
      ? body.ids
      : [];
  return rawIds.map((rawId) => {
    const s = String(rawId || "").trim();
    if (!s) return s;
    if (/^\d{1,5}$/.test(s) && typeof profileService?.resolveProfileForLaunch === "function") {
      const p = profileService.resolveProfileForLaunch({ id: s, name: s });
      if (p?.id) return String(p.id);
    }
    return s;
  });
}

function buildCookieGuardRoutes(deps) {
  const {
    sessionManager,
    profileService,
    userDataRoot,
    send,
    runtimeHelpers,
  } = deps;
  const { screenshotsRoot } = runtimeHelpers;

  return [
    {
      id: "profiles.backupDirectoryStatus",
      method: "POST",
      pattern: /^\/api\/profiles\/backup-directory-status$/,
      async handler(ctx) {
        try {
          const { listBackupMeta } = require("../lib/profile-backup-meta.cjs");
          const { listProfileStorageStatsAsync } = require("../lib/profile-storage.cjs");
          const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
          const profileIds = normalizeRequestedProfileIds(profileService, ctx.body);
          const meta = listBackupMeta(root, profileIds);
          const stats = await listProfileStorageStatsAsync(root, profileIds, { includeBytes: true });
          return send.json(ctx.res, 200, {
            ok: true,
            meta,
            stats,
          });
        } catch (err) {
          return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    },
    {
      id: "profiles.backupDirectorySnapshotBulk",
      method: "POST",
      pattern: /^\/api\/profiles\/backup-directory-snapshot-bulk$/,
      async handler(ctx) {
        try {
          const { snapshotProfileCookiesIfHealthy } = require("../lib/profile-cookie-guard.cjs");
          const { listBackupMeta } = require("../lib/profile-backup-meta.cjs");
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot || screenshotsRoot();
          const profilesDirRoot = resolveProfilesRoot(root);
          const profileIds = normalizeRequestedProfileIds(profileService, ctx.body);
          const force = ctx.body?.force !== false;
          let snapshottedCount = 0;
          let skippedCount = 0;
          const results = [];
          for (const rawId of profileIds) {
            const profile = profileService.resolveProfileForLaunch({ id: rawId, name: rawId });
            const effectiveId = profile ? String(profile.id) : String(rawId);
            const profileCode = profile ? extractProfileCode(profile.name, profile.id) : "";
            const pDir = path.join(profilesDirRoot, effectiveId);
            const snap = snapshotProfileCookiesIfHealthy(pDir, { profileCode, force });
            if (snap.snapshotted) snapshottedCount += 1;
            else skippedCount += 1;
            results.push({ id: effectiveId, profileCode, snapshotted: snap.snapshotted, reason: snap.reason });
            await new Promise((resolve) => setImmediate(resolve));
          }
          const meta = listBackupMeta(root, profileIds);
          return send.json(ctx.res, 200, {
            ok: true,
            snapshottedCount,
            skippedCount,
            results,
            meta,
          });
        } catch (err) {
          return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    },
    {
      id: "profiles.cookieGuardStatus",
      method: "GET",
      pattern: /^\/api\/profiles\/([^/]+)\/cookie-guard$/,
      handler(ctx) {
        try {
          const { getProfileCookieGuardStatus } = require("../lib/profile-cookie-guard.cjs");
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const rawIdOrName = decodeURIComponent(ctx.params[1] || "");
          const profile = profileService.resolveProfileForLaunch({ id: rawIdOrName, name: rawIdOrName });
          if (!profile) return send.json(ctx.res, 404, { ok: false, error: "Profile not found." });
          const userDataDir = path.join(resolveProfilesRoot(screenshotsRoot()), String(profile.id));
          const profileCode = extractProfileCode(profile.name, profile.id);
          return send.json(ctx.res, 200, {
            ok: true,
            status: getProfileCookieGuardStatus(userDataDir, { profileCode }),
          });
        } catch (err) {
          return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    },
    {
      id: "profiles.serviceTabs",
      method: "GET",
      pattern: /^\/api\/profiles\/([^/]+)\/service-tabs$/,
      async handler(ctx) {
        try {
          const { getProfileCookieGuardStatus } = require("../lib/profile-cookie-guard.cjs");
          const { listProfileBoundServiceTabs } = require("../lib/profile-service-tabs.cjs");
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const rawIdOrName = decodeURIComponent(ctx.params[1] || "");
          const profile = profileService.resolveProfileForLaunch({ id: rawIdOrName, name: rawIdOrName });
          if (!profile) return send.json(ctx.res, 404, { ok: false, error: "Profile not found.", services: [] });
          const userDataDir = path.join(resolveProfilesRoot(screenshotsRoot()), String(profile.id));
          const profileCode = extractProfileCode(profile.name, profile.id);
          let cookieAuthFlags = null;
          try {
            cookieAuthFlags = getProfileCookieGuardStatus(userDataDir, { profileCode })?.current || null;
          } catch {
            cookieAuthFlags = null;
          }
          const result = await listProfileBoundServiceTabs({
            browserCode: profileCode,
            profileNote: profile.note || "",
            cookieAuthFlags,
            bypassCache: ctx.url?.searchParams?.get("refresh") === "1",
          });
          return send.json(ctx.res, 200, result);
        } catch (err) {
          return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err), services: [] });
        }
      },
    },
    {
      id: "profiles.openServiceTab",
      method: "POST",
      pattern: /^\/api\/profiles\/([^/]+)\/open-service-tab$/,
      async handler(ctx) {
        try {
          const uiHeader = String(ctx.req?.headers?.["x-stealth-console-ui"] || "").trim();
          const smokeHeader = String(ctx.req?.headers?.["x-stealth-agent-smoke"] || "").trim();
          if (smokeHeader || uiHeader !== "1") {
            return send.json(ctx.res, 403, {
              ok: false,
              error: "open-service-tab is restricted to manual Console UI interactions.",
            });
          }
          const { openProfileServiceTab } = require("../lib/profile-service-tabs.cjs");
          const rawIdOrName = decodeURIComponent(ctx.params[1] || "");
          const result = await openProfileServiceTab(
            { sessionManager, profileService, userDataRoot: screenshotsRoot },
            {
              id: rawIdOrName,
              name: String(ctx.body?.name || rawIdOrName),
              targetUrl: String(ctx.body?.targetUrl || ""),
              serviceLabel: String(ctx.body?.serviceLabel || ""),
            },
          );
          return send.json(ctx.res, 200, result);
        } catch (err) {
          return send.json(ctx.res, 400, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    },
    {
      id: "profiles.cookieGuardSnapshot",
      method: "POST",
      pattern: /^\/api\/profiles\/([^/]+)\/cookie-guard\/snapshot$/,
      handler(ctx) {
        try {
          const { snapshotProfileCookiesIfHealthy, getProfileCookieGuardStatus } = require("../lib/profile-cookie-guard.cjs");
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const rawIdOrName = decodeURIComponent(ctx.params[1] || "");
          const profile = profileService.resolveProfileForLaunch({ id: rawIdOrName, name: rawIdOrName });
          if (!profile) return send.json(ctx.res, 404, { ok: false, error: "Profile not found." });
          const userDataDir = path.join(resolveProfilesRoot(screenshotsRoot()), String(profile.id));
          const profileCode = extractProfileCode(profile.name, profile.id);
          const snap = snapshotProfileCookiesIfHealthy(userDataDir, {
            profileCode,
            force: ctx.body?.force !== false,
          });
          return send.json(ctx.res, 200, {
            ok: true,
            snapshotted: snap.snapshotted,
            reason: snap.reason,
            status: getProfileCookieGuardStatus(userDataDir, { profileCode }),
          });
        } catch (err) {
          return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    },
    {
      id: "profiles.cookieGuardRestore",
      method: "POST",
      pattern: /^\/api\/profiles\/([^/]+)\/cookie-guard\/restore$/,
      async handler(ctx) {
        try {
          const { restoreProfileCookiesManual } = require("../lib/profile-cookie-guard.cjs");
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const rawIdOrName = decodeURIComponent(ctx.params[1] || "");
          const profile = profileService.resolveProfileForLaunch({ id: rawIdOrName, name: rawIdOrName });
          if (!profile) return send.json(ctx.res, 404, { ok: false, error: "Profile not found." });
          const profilesRoot = resolveProfilesRoot(screenshotsRoot());
          const userDataDir = path.join(profilesRoot, String(profile.id));
          const profileCode = extractProfileCode(profile.name, profile.id);
          const isRunning = sessionManager.isRunning(profile.id);
          const context = isRunning
            ? (await sessionManager.ensureConnectedContext?.(profile.id)) || sessionManager.getContext(profile.id)
            : null;
          const slot = ctx.body?.slot === "previous" ? "previous" : "latest";
          let sourceUserDataDir = "";
          const rawSource = String(ctx.body?.sourceProfileId || ctx.body?.sourceProfileName || "").trim();
          if (rawSource) {
            const srcProfile = profileService.resolveProfileForLaunch({ id: rawSource, name: rawSource });
            if (srcProfile) {
              sourceUserDataDir = path.join(profilesRoot, String(srcProfile.id));
            }
          }
          const result = await restoreProfileCookiesManual(userDataDir, {
            profileCode,
            slot,
            sourceUserDataDir,
            isRunning,
            context,
          });
          return send.json(ctx.res, 200, result);
        } catch (err) {
          return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    },
    {
      id: "profiles.cookieGuardReconcileP0020",
      method: "POST",
      pattern: /^\/api\/profiles\/([^/]+)\/cookie-guard\/reconcile-p0020$/,
      async handler(ctx) {
        try {
          const { getProfileCookieGuardStatus } = require("../lib/profile-cookie-guard.cjs");
          const {
            syncLiveContextCookiesToVaultIfChanged,
            syncProfilePlatformsToP0020IfChanged,
          } = require("../lib/stealth-multiplatform-sync.cjs");
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const rawIdOrName = decodeURIComponent(ctx.params[1] || "");
          const profile = profileService.resolveProfileForLaunch({ id: rawIdOrName, name: rawIdOrName });
          if (!profile) return send.json(ctx.res, 404, { ok: false, error: "Profile not found." });
          const userDataDir = path.join(resolveProfilesRoot(screenshotsRoot()), String(profile.id));
          const profileCode = extractProfileCode(profile.name, profile.id);
          const isRunning = sessionManager.isRunning(profile.id);
          const { readSidecarPid } = require("../lib/profile-user-data-repair.cjs");
          const { readDevToolsActivePort } = require("../lib/profile-browser-orphan.cjs");
          const debugPort = isRunning
            ? Number(
                sessionManager.getDebugPort?.(profile.id) ||
                  readSidecarPid(userDataDir)?.debugPort ||
                  readDevToolsActivePort(userDataDir) ||
                  0,
              )
            : 0;
          const context = isRunning ? sessionManager.getContext(profile.id) : null;
          let cookiePairs = null;
          if (context && typeof context.cookies === "function") {
            await syncLiveContextCookiesToVaultIfChanged(context, { profileCode }).catch(() => undefined);
            const liveCookies = await context.cookies().catch(() => []);
            cookiePairs = liveCookies.map((c) => ({
              domain: String(c.domain || ""),
              name: String(c.name || ""),
              value: String(c.value || ""),
              path: String(c.path || "/"),
              ...(Number.isFinite(c.expires) ? { expires: c.expires } : {}),
              secure: Boolean(c.secure),
              httpOnly: Boolean(c.httpOnly),
            }));
          }
          const syncRes = await syncProfilePlatformsToP0020IfChanged({
            userDataDir,
            profileCode,
            profileId: String(profile.id),
            cookiePairs,
            source: "p0003_manual_reconcile",
            liveCdp: Boolean(isRunning && debugPort > 0),
            debugPort: isRunning ? debugPort : 0,
          });
          return send.json(ctx.res, 200, {
            ...syncRes,
            status: getProfileCookieGuardStatus(userDataDir, { profileCode }),
          });
        } catch (err) {
          return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    },
    {
      id: "profiles.cookieGuardReconcileP0020Bulk",
      method: "POST",
      pattern: /^\/api\/profiles\/cookie-guard\/reconcile-p0020-bulk$/,
      async handler(ctx) {
        try {
          const {
            syncProfilePlatformsToP0020IfChanged,
            reconcileAllProfilesDiskCookiesToP0020,
          } = require("../lib/stealth-multiplatform-sync.cjs");
          const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
          const baseDir = resolveProfilesRoot(screenshotsRoot());
          const rawIds = Array.isArray(ctx.body?.ids)
            ? ctx.body.ids.map((id) => String(id || "").trim()).filter(Boolean)
            : [];
          const sinceHours = Number(ctx.body?.sinceHours ?? ctx.query?.sinceHours) || 0;
          if (rawIds.length === 0) {
            const fullRes = await reconcileAllProfilesDiskCookiesToP0020({
              profileService,
              baseDir,
              sinceHours,
              dryRun: false,
            });
            return send.json(ctx.res, 200, {
              ok: Boolean(fullRes.ok),
              mode: sinceHours > 0 ? `recent_${sinceHours}h` : "all",
              sinceHours,
              profileCount: fullRes.candidateProfiles ?? fullRes.totalChecked ?? 0,
              checkedRows: fullRes.totalChecked || 0,
              patchedCount: fullRes.appliedPatches || 0,
              promotedToLoggedIn: fullRes.promotedToLoggedIn || 0,
              byServicePromoted: fullRes.byServicePromoted || {},
            });
          }
          let checkedRows = 0;
          let patchedCount = 0;
          const loggedInSet = new Set();
          for (const rawId of rawIds) {
            const profile = profileService.resolveProfileForLaunch({ id: rawId, name: rawId });
            if (!profile) continue;
            const userDataDir = path.join(baseDir, String(profile.id));
            const profileCode = extractProfileCode(profile.name, profile.id);
            const res = await syncProfilePlatformsToP0020IfChanged({
              userDataDir,
              profileCode,
              profileId: String(profile.id),
              source: "p0003_bulk_reconcile",
            });
            checkedRows += Number(res.checkedRows) || 0;
            patchedCount += Number(res.patchedCount) || 0;
            for (const s of res.loggedInServices || []) loggedInSet.add(s);
          }
          return send.json(ctx.res, 200, {
            ok: true,
            mode: "selected",
            profileCount: rawIds.length,
            checkedRows,
            patchedCount,
            loggedInServices: Array.from(loggedInSet),
          });
        } catch (err) {
          return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      },
    },
    {
      id: "profiles.buyerDiskStatusGet",
      method: "GET",
      pattern: /^\/api\/profiles\/buyer-status$/,
      handler(ctx) {
        return handleBuyerDiskStatusRequest(ctx, { profileService, sessionManager, runtimeHelpers, send });
      },
    },
    {
      id: "profiles.buyerDiskStatusPost",
      method: "POST",
      pattern: /^\/api\/profiles\/buyer-status$/,
      handler(ctx) {
        return handleBuyerDiskStatusRequest(ctx, { profileService, sessionManager, runtimeHelpers, send });
      },
    },
  ];
}

function handleBuyerDiskStatusRequest(ctx, { profileService, sessionManager, runtimeHelpers, send }) {
  try {
    const startedAt = Date.now();
    const { inspectProfileSqliteCookiesSummary } = require("../lib/profile-cookie-guard.cjs");
    const { resolveProfilesRoot } = require("../lib/profiles-location.cjs");
    const baseDir = resolveProfilesRoot(runtimeHelpers.screenshotsRoot());
    const queryCodesRaw =
      typeof ctx.query?.get === "function" ? ctx.query.get("codes") : ctx.query?.codes;
    const rawCodes = Array.isArray(ctx.body?.codes)
      ? ctx.body.codes
      : typeof queryCodesRaw === "string"
        ? queryCodesRaw.split(/[,\s]+/)
        : [];
    const requestedSet = new Set(
      rawCodes
        .map((c) => String(c || "").trim().padStart(4, "0"))
        .filter((c) => {
          if (!/^\d{4}$/.test(c)) return false;
          const n = Number(c);
          return (n >= 36 && n <= 7999) || (n >= 8001 && n <= 8999);
        }),
    );

    const allProfiles = typeof profileService?.listProfiles === "function" ? profileService.listProfiles() : [];
    const results = [];
    for (const p of Array.isArray(allProfiles) ? allProfiles : []) {
      const code = extractProfileCode(p?.name, p?.id);
      if (!/^\d{4}$/.test(code)) continue;
      const n = Number(code);
      const isBuyerSlot = n >= 8001 && n <= 8999;
      const isHouseSlot = n >= 36 && n <= 7999;
      if (requestedSet.size > 0) {
        if (!requestedSet.has(code) || (!isBuyerSlot && !isHouseSlot)) continue;
      } else if (!isBuyerSlot) {
        continue;
      }
      const userDataDir = path.join(baseDir, String(p.id));
      const disk = inspectProfileSqliteCookiesSummary(userDataDir);
      const isRunning = Boolean(sessionManager?.isRunning?.(p.id));
      results.push({
        id: String(p.id),
        code,
        name: String(p.name || code),
        running: isRunning,
        cookiesExists: Boolean(disk.exists),
        readable: Boolean(disk.readable),
        byteSize: Number(disk.byteSize || 0),
        totalRows: Number(disk.totalRows || 0),
        auth: {
          google: {
            hasGoogleAuth: Boolean(disk.hasGoogleAuth),
            hasSid: Boolean(disk.hasGoogleSid),
            hasHsid: Boolean(disk.hasGoogleHsid),
            hasSapisid: Boolean(disk.hasGoogleSapisid),
          },
          claude: { hasSessionKey: Boolean(disk.hasClaudeSession) },
          cursor: { hasWorkosToken: Boolean(disk.hasCursorSession) },
          chatgpt: { hasNextAuthToken: Boolean(disk.hasChatGptSession) },
          grok: { hasSsoToken: Boolean(disk.hasGrokSession) },
          outlook: { hasOutlookAuth: Boolean(disk.hasOutlookAuth) },
          facebook: { hasCUser: Boolean(disk.hasFacebookAuth) },
          tiktok: { hasSessionId: Boolean(disk.hasTikTokAuth) },
        },
      });
    }
    results.sort((a, b) => Number(a.code) - Number(b.code));
    return send.json(ctx.res, 200, {
      ok: true,
      elapsedMs: Date.now() - startedAt,
      count: results.length,
      profiles: results,
    });
  } catch (err) {
    return send.json(ctx.res, 500, { ok: false, error: err instanceof Error ? err.message : String(err) });
  }
}

function normalizeWhoamiUrl(raw = "") {
  const s = String(raw || "").trim();
  if (!s) return "";
  try {
    const u = new URL(s);
    if (!/^https?:$/i.test(u.protocol)) return "";
    return `${u.origin}${u.pathname}`.replace(/\/+$/, "").toLowerCase();
  } catch {
    return "";
  }
}

function fetchLocalCdpTargetsFast(debugPort, timeoutMs = 350) {
  return new Promise((resolve) => {
    const port = Number(debugPort) || 0;
    if (port <= 0) return resolve([]);
    try {
      const http = require("node:http");
      const req = http.request(
        {
          hostname: "127.0.0.1",
          port,
          path: "/json/list",
          method: "GET",
          timeout: timeoutMs,
        },
        (res) => {
          let raw = "";
          res.on("data", (c) => {
            raw += c;
          });
          res.on("end", () => {
            if (res.statusCode !== 200) return resolve([]);
            try {
              const list = JSON.parse(raw);
              resolve(Array.isArray(list) ? list : []);
            } catch {
              resolve([]);
            }
          });
        },
      );
      req.on("timeout", () => {
        req.destroy();
        resolve([]);
      });
      req.on("error", () => resolve([]));
      req.end();
    } catch {
      resolve([]);
    }
  });
}

async function resolveExtensionCallerProfile(ctx, { sessionManager, profileService }) {
  const body = ctx.body && typeof ctx.body === "object" ? ctx.body : {};
  const callerTabs = Array.isArray(body.tabs) ? body.tabs : [];
  const probeNonce = String(body.probeNonce || "").trim();
  const extensionId = String(body.extensionId || "").trim().toLowerCase();

  // 1. Check leading profile code in caller tab titles (`0065 — ...` or `0065 · ...`)
  for (const t of callerTabs) {
    const title = String(t?.title || "").trim();
    const m = title.match(/^#?(\d{4,5})\s*(?:—|·|\|)/);
    if (m?.[1]) {
      const rawCode = m[1].length <= 4 ? m[1].padStart(4, "0") : m[1];
      const prof =
        typeof profileService?.resolveProfileForLaunch === "function"
          ? profileService.resolveProfileForLaunch({ id: rawCode, name: rawCode })
          : null;
      return {
        ok: true,
        profileCode: prof ? extractProfileCode(prof.name, prof.id) : rawCode,
        profileId: prof ? String(prof.id) : "",
        profileName: prof ? String(prof.name || rawCode) : rawCode,
        source: "tab_title_prefix",
      };
    }
  }

  // 2. Enumerate running sessions (local headed + headless worker) and match read-only `/json/list`
  let workerRows = [];
  try {
    const { refreshWorkerSessionsSnapshot } = require("../lib/worker-sessions-bridge.cjs");
    workerRows = (await refreshWorkerSessionsSnapshot().catch(() => [])) || [];
  } catch {
    workerRows = [];
  }
  const localRows = (typeof sessionManager?.listRunning === "function" ? sessionManager.listRunning() : []) || [];
  const sessions = [...localRows, ...(Array.isArray(workerRows) ? workerRows : [])].filter(
    (s) => s && (s.id || s.profileId),
  );

  const callerUrlCounts = new Map();
  const callerTitleByUrl = new Map();
  const callerNonGenericTitles = new Set();
  for (const t of callerTabs) {
    const cleanTitle = String(t?.title || "")
      .replace(/[\u200B-\u200D]/g, "")
      .trim()
      .toLowerCase();
    const isGenericTitle = !cleanTitle || /^(?:new tab|about:blank|untitled)$/i.test(cleanTitle);
    if (!isGenericTitle) callerNonGenericTitles.add(cleanTitle);
    const norm = normalizeWhoamiUrl(t?.url);
    if (!norm) continue;
    callerUrlCounts.set(norm, (callerUrlCounts.get(norm) || 0) + 1);
    if (!isGenericTitle && !callerTitleByUrl.has(norm)) {
      callerTitleByUrl.set(norm, cleanTitle);
    }
  }

  const headedSessions = sessions.filter((s) => s.headless !== true && s.shadowLane !== true);
  const headlessSessions = sessions.filter((s) => s.headless === true || s.shadowLane === true);
  if (headedSessions.length === 1 && !probeNonce && callerUrlCounts.size === 0) {
    const only = headedSessions[0];
    const code = extractProfileCode(only.name, only.id || only.profileId);
    return {
      ok: true,
      profileCode: code,
      profileId: String(only.id || only.profileId || ""),
      profileName: String(only.name || code),
      headless: false,
      source: "single_headed_session",
    };
  }

  const probeBatch = (batch) =>
    Promise.all(
      batch.map(async (s) => {
        const targets = await fetchLocalCdpTargetsFast(s.debugPort, 420);
        return { session: s, targets };
      }),
    );

  const scoreBatch = (probed) => {
    let best = null;
    let bestScore = -1;
    let tied = false;

    for (const { session, targets } of probed) {
      if (!targets.length) continue;
      if (probeNonce && targets.some((t) => String(t?.title || "").includes(probeNonce))) {
        const code = extractProfileCode(session.name, session.id || session.profileId);
        return {
          nonceMatch: {
            ok: true,
            profileCode: code,
            profileId: String(session.id || session.profileId || ""),
            profileName: String(session.name || code),
            headless: Boolean(session.headless),
            source: "cdp_json_nonce",
          },
        };
      }

      let score = 0;
      if (
        extensionId &&
        targets.some((t) => String(t?.url || "").toLowerCase().startsWith(`chrome-extension://${extensionId}/`))
      ) {
        score += 5;
      }
      const targetPages = targets.filter((t) => t?.type === "page" && /^https?:/i.test(String(t?.url || "")));
      const targetUrlCounts = new Map();
      const targetTitlesByUrl = new Map();
      const targetTitles = new Set();
      for (const tp of targetPages) {
        const cleanT = String(tp?.title || "")
          .replace(/[\u200B-\u200D]/g, "")
          .trim()
          .toLowerCase();
        if (cleanT) targetTitles.add(cleanT);
        const norm = normalizeWhoamiUrl(tp.url);
        if (!norm) continue;
        targetUrlCounts.set(norm, (targetUrlCounts.get(norm) || 0) + 1);
        if (cleanT) {
          if (!targetTitlesByUrl.has(norm)) targetTitlesByUrl.set(norm, new Set());
          targetTitlesByUrl.get(norm).add(cleanT);
        }
      }

      if (callerUrlCounts.size > 0) {
        let matchedUrls = 0;
        let matchedTitles = 0;
        for (const [u, cnt] of callerUrlCounts.entries()) {
          const tCnt = targetUrlCounts.get(u) || 0;
          if (tCnt > 0) {
            matchedUrls += Math.min(cnt, tCnt);
            const wantT = callerTitleByUrl.get(u);
            if (wantT && targetTitlesByUrl.get(u)?.has(wantT)) {
              matchedTitles += 1;
            }
          }
        }
        if (matchedUrls === 0) continue;
        score += matchedUrls * 20 + matchedTitles * 8;
        if (targetPages.length === callerTabs.filter((t) => /^https?:/i.test(String(t?.url || ""))).length) {
          score += 12;
        }
        if (session.headless !== true) score += 3;
      } else if (callerNonGenericTitles.size > 0) {
        let titleHits = 0;
        for (const ct of callerNonGenericTitles) {
          if (targetTitles.has(ct)) titleHits += 1;
        }
        if (titleHits > 0) score += titleHits * 20;
      }

      if (score > bestScore) {
        bestScore = score;
        best = session;
        tied = false;
      } else if (score === bestScore && score > 0) {
        tied = true;
      }
    }

    return { best, bestScore, tied, nonceMatch: null };
  };

  // Probe headed user profiles first so 20+ background headless sessions never cause timeout or noise
  const headedProbed = headedSessions.length > 0 ? await probeBatch(headedSessions) : [];
  const headedScored = scoreBatch(headedProbed);
  if (headedScored.nonceMatch) return headedScored.nonceMatch;
  if (!probeNonce && headedScored.best && headedScored.bestScore >= 20 && !headedScored.tied) {
    const code = extractProfileCode(headedScored.best.name, headedScored.best.id || headedScored.best.profileId);
    return {
      ok: true,
      profileCode: code,
      profileId: String(headedScored.best.id || headedScored.best.profileId || ""),
      profileName: String(headedScored.best.name || code),
      headless: false,
      source: "cdp_json_tabs",
    };
  }

  const headlessProbed = headlessSessions.length > 0 ? await probeBatch(headlessSessions) : [];
  const allScored = scoreBatch([...headedProbed, ...headlessProbed]);
  if (allScored.nonceMatch) return allScored.nonceMatch;
  const { best, bestScore, tied } = allScored;

  if (best && bestScore >= 20 && !tied) {
    const code = extractProfileCode(best.name, best.id || best.profileId);
    return {
      ok: true,
      profileCode: code,
      profileId: String(best.id || best.profileId || ""),
      profileName: String(best.name || code),
      headless: Boolean(best.headless),
      source: "cdp_json_tabs",
    };
  }

  return {
    ok: false,
    ambiguous: tied,
    runningHeadedCount: headedSessions.length,
    error: tied ? "ambiguous_identical_tabs" : "caller_profile_not_matched",
  };
}

function buildExtensionRoutes(deps) {
  const { sessionManager, profileService, userDataRoot, send } = deps;
  if (sessionManager) {
    globalThis.__p0003SessionManager = sessionManager;
  }

  return [
    {
      id: "extensions.whoami",
      method: "POST",
      pattern: /^\/api\/extensions\/whoami$/,
      async handler(ctx) {
        try {
          const result = await resolveExtensionCallerProfile(ctx, { sessionManager, profileService });
          return send.json(ctx.res, 200, result);
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.ssoSessionGet",
      method: "GET",
      pattern: /^\/api\/extensions\/sso-session$/,
      handler(ctx) {
        if (!isAllowedExtensionSsoOrigin(ctx.req)) {
          return send.json(ctx.res, 403, { ok: false, error: "Forbidden origin for extension SSO broker" });
        }
        const record = readStoredExtensionSsoSession(userDataRoot);
        if (!record) {
          return send.json(ctx.res, 200, { ok: true, hasSession: false });
        }
        return send.json(ctx.res, 200, { ok: true, hasSession: true, ...record });
      },
    },
    {
      id: "extensions.ssoSessionSet",
      method: "POST",
      pattern: /^\/api\/extensions\/sso-session$/,
      handler(ctx) {
        if (!isAllowedExtensionSsoOrigin(ctx.req)) {
          return send.json(ctx.res, 403, { ok: false, error: "Forbidden origin for extension SSO broker" });
        }
        try {
          const res = writeStoredExtensionSsoSession(userDataRoot, ctx.body || {});
          return send.json(ctx.res, res.ok ? 200 : 400, res);
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.ssoSessionClear",
      method: "DELETE",
      pattern: /^\/api\/extensions\/sso-session$/,
      handler(ctx) {
        if (!isAllowedExtensionSsoOrigin(ctx.req)) {
          return send.json(ctx.res, 403, { ok: false, error: "Forbidden origin for extension SSO broker" });
        }
        return send.json(ctx.res, 200, clearStoredExtensionSsoSession(userDataRoot));
      },
    },
    {
      id: "extensions.p0003SsoStatus",
      method: "GET",
      pattern: /^\/api\/extensions\/p0003-sso-status$/,
      handler(ctx) {
        if (!isAllowedExtensionSsoOrigin(ctx.req)) {
          return send.json(ctx.res, 403, { ok: false, error: "Forbidden origin for extension SSO broker" });
        }
        return send.json(
          ctx.res,
          200,
          getP0003SsoStatusSummary({
            userDataRoot,
            readSharedSso: readStoredExtensionSsoSession,
          }),
        );
      },
    },
    {
      id: "extensions.p0003SsoSync",
      method: "POST",
      pattern: /^\/api\/extensions\/p0003-sso-sync$/,
      handler(ctx) {
        if (!isAllowedExtensionSsoOrigin(ctx.req)) {
          return send.json(ctx.res, 403, { ok: false, error: "Forbidden origin for extension SSO broker" });
        }
        try {
          const out = syncP0003RendererAuth({
            userDataRoot,
            body: ctx.body || {},
            writeSharedSso: writeStoredExtensionSsoSession,
            readSharedSso: readStoredExtensionSsoSession,
            clearSharedSso: clearStoredExtensionSsoSession,
          });
          if (out?.ok) {
            try {
              const { emitStealthLiveSyncEvent } = require("../lib/multiplatform-sync/service-cookie-matchers.cjs");
              emitStealthLiveSyncEvent({
                topic: "p0003-auth",
                signedIn: Boolean(out.signedIn),
                accountEmail: out.accountEmail || "",
                updatedAt: new Date().toISOString(),
              });
            } catch {
              /* ignore optional SSE emit error */
            }
          }
          return send.json(ctx.res, out.ok ? 200 : 400, out);
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.p0003AutoLogin",
      method: "POST",
      pattern: /^\/api\/extensions\/p0003-auto-login$/,
      async handler(ctx) {
        if (!isAllowedExtensionSsoOrigin(ctx.req)) {
          return send.json(ctx.res, 403, { ok: false, error: "Forbidden origin for extension SSO broker" });
        }
        try {
          let callerCode = String(ctx.body?.profileCode || "").trim();
          if (!callerCode && Array.isArray(ctx.body?.tabs)) {
            const who = await resolveExtensionCallerProfile(ctx, { sessionManager, profileService }).catch(() => null);
            if (who?.ok && who.profileCode) callerCode = String(who.profileCode);
          }
          if (isCustomer8xxxProfileCode(callerCode)) {
            return send.json(ctx.res, 403, {
              ok: false,
              blocked: true,
              error: "Auto-login is disabled on customer 8xxx profiles.",
            });
          }
          if (!callerCode) {
            const running = typeof sessionManager?.listRunning === "function" ? sessionManager.listRunning() : [];
            const hasRunning8xxx = Array.isArray(running)
              ? running.some((s) => isCustomer8xxxProfileCode(s?.name || s?.code || s?.id))
              : false;
            if (hasRunning8xxx) {
              return send.json(ctx.res, 403, {
                ok: false,
                blocked: true,
                error: "Auto-login requires verified non-8xxx profile identity while a customer 8xxx profile is open.",
              });
            }
          }
          const result = await resolveOrMintP0003AutoLoginBundle({
            userDataRoot,
            readSharedSso: readStoredExtensionSsoSession,
            writeSharedSso: writeStoredExtensionSsoSession,
            explicitEmail: String(ctx.body?.accountEmail || "").trim(),
          });
          return send.json(ctx.res, result.ok ? 200 : 400, result);
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.status",
      method: "GET",
      pattern: /^\/api\/extensions$/,
      handler(ctx) {
        const { getExtensionsStatus } = require("../lib/extensions-status.cjs");
        return send.json(ctx.res, 200, { ok: true, status: getExtensionsStatus(userDataRoot) });
      },
    },
    {
      id: "extensions.cookieBridgeStatus",
      method: "GET",
      pattern: /^\/api\/extensions\/cookie-bridge-status$/,
      handler(ctx) {
        const { getCookieBridgeStatus } = require("../lib/cookie-bridge-status.cjs");
        return send.json(ctx.res, 200, { ok: true, status: getCookieBridgeStatus(userDataRoot) });
      },
    },
    {
      id: "extensions.cookieBridgeSource",
      method: "POST",
      pattern: /^\/api\/extensions\/cookie-bridge-source$/,
      async handler(ctx) {
        const { switchCookieBridgeSourceMode } = require("../lib/cookie-bridge-store.cjs");
        const { getCookieBridgeStatus } = require("../lib/cookie-bridge-status.cjs");
        const mode =
          String(ctx.body?.mode ?? ctx.body?.sourceMode ?? "").trim().toLowerCase() === "workspace"
            ? "workspace"
            : "store";
        try {
          await switchCookieBridgeSourceMode(userDataRoot, mode);
          return send.json(ctx.res, 200, { ok: true, status: getCookieBridgeStatus(userDataRoot) });
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.operatorStatus",
      method: "GET",
      pattern: /^\/api\/extensions\/operator-status$/,
      handler(ctx) {
        const { getOperatorExtensionStatus } = require("../lib/native-extension-load.cjs");
        return send.json(ctx.res, 200, { ok: true, status: getOperatorExtensionStatus(userDataRoot) });
      },
    },
    {
      id: "extensions.operatorReload",
      method: "POST",
      pattern: /^\/api\/extensions\/operator-reload$/,
      async handler(ctx) {
        try {
          const { getBinaryInfoCached } = require("../engine/cloak-browser-engine.cjs");
          const { maintainOperatorExtension, getOperatorExtensionStatus } = require("../lib/native-extension-load.cjs");
          const binary = await getBinaryInfoCached();
          const maintained = maintainOperatorExtension(userDataRoot, binary.cacheDir, { force: true });
          return send.json(ctx.res, 200, { ok: true, status: getOperatorExtensionStatus(userDataRoot), maintained });
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.reloadOpenProfiles",
      method: "POST",
      pattern: /^\/api\/extensions\/reload-open$/,
      async handler(ctx) {
        try {
          const { triggerOpenProfilesExtensionReload } = require("../lib/extensions-status.cjs");
          const body = typeof ctx.readJson === "function" ? await ctx.readJson().catch(() => ({})) : ctx.body || {};
          const rawTarget = String(body?.target || ctx.query?.get?.("target") || "all").trim().toLowerCase();
          const result = triggerOpenProfilesExtensionReload(userDataRoot, { target: rawTarget });
          try {
            const { healRunningProfilesDeadServiceWorkers } = require("../lib/extension-sw-healer.cjs");
            const expectedVersions = {
              e0001:
                result?.status?.cookieBridge?.stageVersion ||
                result?.status?.cookieBridge?.manifestVersion ||
                result?.status?.cookieBridge?.workspaceVersion ||
                "",
              e0002:
                result?.status?.operatorExtension?.stageVersion ||
                result?.status?.operatorExtension?.manifestVersion ||
                "",
            };
            void healRunningProfilesDeadServiceWorkers({
              userDataRoot,
              sessionManager,
              expectedVersions,
            }).catch(() => {});
          } catch {
            /* best-effort non-blocking CDP heal */
          }
          return send.json(ctx.res, 200, result);
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.healSw",
      method: "POST",
      pattern: /^\/api\/extensions\/heal-sw$/,
      async handler(ctx) {
        try {
          const { getExtensionsStatus } = require("../lib/extensions-status.cjs");
          const { healRunningProfilesDeadServiceWorkers } = require("../lib/extension-sw-healer.cjs");
          const st = getExtensionsStatus(userDataRoot, { forceRefresh: true });
          const expectedVersions = {
            e0001:
              st?.cookieBridge?.stageVersion ||
              st?.cookieBridge?.manifestVersion ||
              st?.cookieBridge?.workspaceVersion ||
              "",
            e0002: st?.operatorExtension?.stageVersion || st?.operatorExtension?.manifestVersion || "",
          };
          const body = ctx.body && typeof ctx.body === "object" ? ctx.body : {};
          const targetProfileCodes = Array.isArray(body.profileCodes)
            ? body.profileCodes
            : body.profileCode
              ? [body.profileCode]
              : [];
          const out = await healRunningProfilesDeadServiceWorkers({
            userDataRoot,
            sessionManager,
            expectedVersions,
            targetProfileCodes,
            force: Boolean(body.force),
          });
          return send.json(ctx.res, out.ok ? 200 : 500, out);
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.repairClosedSw",
      method: "POST",
      pattern: /^\/api\/extensions\/repair-closed-sw$/,
      handler(ctx) {
        try {
          const { getExtensionsStatus } = require("../lib/extensions-status.cjs");
          const { repairClosedProfilesSwPrefs } = require("../lib/extension-sw-healer.cjs");
          const st = getExtensionsStatus(userDataRoot, { forceRefresh: false });
          const expectedVersions = {
            e0001:
              st?.cookieBridge?.stageVersion ||
              st?.cookieBridge?.manifestVersion ||
              st?.cookieBridge?.workspaceVersion ||
              "",
            e0002: st?.operatorExtension?.stageVersion || st?.operatorExtension?.manifestVersion || "",
          };
          const offset = Number(ctx.body?.offset) > 0 ? Math.floor(Number(ctx.body.offset)) : 0;
          const limit = Number(ctx.body?.limit) > 0 ? Math.min(2000, Number(ctx.body.limit)) : 500;
          const out = repairClosedProfilesSwPrefs({
            userDataRoot,
            profileService,
            expectedVersions,
            offset,
            limit,
          });
          return send.json(ctx.res, 200, out);
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.install",
      method: "POST",
      pattern: /^\/api\/extensions\/install$/,
      async handler(ctx) {
        const { installStoreExtension } = require("../lib/extensions-status.cjs");
        const storeIdOrUrl = String(
          ctx.body.store_id ?? ctx.body.storeId ?? ctx.body.url ?? ctx.body.storeIdOrUrl ?? "",
        ).trim();
        if (!storeIdOrUrl) {
          return send.json(ctx.res, 400, { ok: false, error: "store_id or Chrome Web Store URL is required" });
        }
        const profileIds = Array.isArray(ctx.body.profile_ids ?? ctx.body.profileIds)
          ? (ctx.body.profile_ids ?? ctx.body.profileIds).map((id) => String(id).trim()).filter(Boolean)
          : undefined;
        const force = Boolean(ctx.body.force);
        try {
          const result = await installStoreExtension(userDataRoot, storeIdOrUrl, { profileIds, force });
          const { getBinaryInfoCached } = require("../engine/cloak-browser-engine.cjs");
          const { ensureCloakbrowserExtensionStages } = require("../lib/cloakbrowser-extension-stage.cjs");
          const binary = await getBinaryInfoCached();
          ensureCloakbrowserExtensionStages([result.unpackedPath], binary.cacheDir);
          return send.json(ctx.res, 200, { ok: true, result });
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.installUnpacked",
      method: "POST",
      pattern: /^\/api\/extensions\/install-unpacked$/,
      async handler(ctx) {
        const { installUnpackedExtension } = require("../lib/extensions-status.cjs");
        const sourceDir = String(ctx.body.path ?? ctx.body.source_dir ?? ctx.body.sourceDir ?? "").trim();
        if (!sourceDir) {
          return send.json(ctx.res, 400, { ok: false, error: "path to unpacked extension folder is required" });
        }
        const profileIds = Array.isArray(ctx.body.profile_ids ?? ctx.body.profileIds)
          ? (ctx.body.profile_ids ?? ctx.body.profileIds).map((id) => String(id).trim()).filter(Boolean)
          : undefined;
        try {
          const result = await installUnpackedExtension(userDataRoot, sourceDir, { profileIds });
          const { getBinaryInfoCached } = require("../engine/cloak-browser-engine.cjs");
          const { ensureCloakbrowserExtensionStages } = require("../lib/cloakbrowser-extension-stage.cjs");
          const binary = await getBinaryInfoCached();
          ensureCloakbrowserExtensionStages([result.unpackedPath], binary.cacheDir);
          return send.json(ctx.res, 200, { ok: true, result });
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
    {
      id: "extensions.removeCached",
      method: "POST",
      pattern: /^\/api\/extensions\/remove$/,
      handler(ctx) {
        const { removeCachedExtensions } = require("../lib/extensions-status.cjs");
        const items = Array.isArray(ctx.body.items) ? ctx.body.items : ctx.body.item ? [ctx.body.item] : [];
        try {
          const result = removeCachedExtensions(userDataRoot, items);
          return send.json(ctx.res, 200, { ok: true, result });
        } catch (error) {
          return send.json(ctx.res, 500, {
            ok: false,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      },
    },
  ];
}

function buildExtensionAndCookieRoutes(deps) {
  return [...buildCookieGuardRoutes(deps), ...buildExtensionRoutes(deps)];
}

module.exports = {
  buildCookieGuardRoutes,
  buildExtensionRoutes,
  buildExtensionAndCookieRoutes,
};
