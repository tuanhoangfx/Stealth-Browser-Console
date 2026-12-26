"use strict";
/**
 * Quick `Open Service Tab` resolver & User Headed tab launcher for P0003 Profile Detail Modal.
 *
 * Keeps `profiles.startup_url` 100% pinned to `https://www.google.com/` while allowing the operator
 * to open any bound P0020 service (`Gmail`, `Outlook`, `Facebook`, `Instagram`, `Threads`, `TikTok`,
 * `Claude`, `ChatGPT`, `Grok`, `Cursor`, etc.) in 1 click inside a User Headed window/tab.
 */
const http = require("node:http");
const path = require("node:path");
const { extractProfileCode } = require("./profile-code.cjs");
const { normalizeStartupUrl } = require("./startup-url.cjs");

const SERVICE_QUICK_OPEN_CATALOG = [
  { key: "gmail", label: "Gmail", aliases: ["gmail", "google mail", "googlemail", "google"], targetUrl: "https://mail.google.com/", priority: 10 },
  { key: "outlook", label: "Outlook", aliases: ["outlook", "hotmail", "live", "mail", "microsoft"], targetUrl: "https://outlook.live.com/mail/", priority: 20 },
  { key: "infi_mail", label: "Infi Mail", aliases: ["infi mail", "infix mail", "infix1"], targetUrl: "https://mail.infi28.com/", priority: 25 },
  { key: "google_one", label: "Google One", aliases: ["google one", "g1"], targetUrl: "https://one.google.com/", priority: 30 },
  { key: "google_flow", label: "Google Flow", aliases: ["google flow", "flow", "veo"], targetUrl: "https://labs.google/fx/tools/flow", priority: 32 },
  { key: "youtube", label: "YouTube", aliases: ["youtube", "youtube premium"], targetUrl: "https://www.youtube.com/", priority: 35 },
  { key: "facebook", label: "Facebook", aliases: ["facebook", "fb", "meta"], targetUrl: "https://www.facebook.com/", priority: 40 },
  { key: "instagram", label: "Instagram", aliases: ["instagram", "ig"], targetUrl: "https://www.instagram.com/", priority: 45 },
  { key: "threads", label: "Threads", aliases: ["threads"], targetUrl: "https://www.threads.com/", priority: 48 },
  { key: "tiktok", label: "TikTok", aliases: ["tiktok"], targetUrl: "https://www.tiktok.com/", priority: 50 },
  { key: "claude", label: "Claude", aliases: ["claude", "anthropic"], targetUrl: "https://claude.ai/", priority: 60 },
  { key: "chatgpt", label: "ChatGPT", aliases: ["chatgpt", "openai"], targetUrl: "https://chatgpt.com/", priority: 65 },
  { key: "grok", label: "Grok", aliases: ["grok", "x.ai"], targetUrl: "https://grok.com/", priority: 70 },
  { key: "x", label: "X", aliases: ["x", "twitter"], targetUrl: "https://x.com/", priority: 72 },
  { key: "cursor", label: "Cursor", aliases: ["cursor"], targetUrl: "https://www.cursor.com/settings", priority: 75 },
  { key: "capcut", label: "CapCut", aliases: ["capcut"], targetUrl: "https://www.capcut.com/my-edit", priority: 80 },
  { key: "canva", label: "Canva", aliases: ["canva"], targetUrl: "https://www.canva.com/", priority: 82 },
  { key: "elevenlabs", label: "ElevenLabs", aliases: ["elevenlabs"], targetUrl: "https://elevenlabs.io/app", priority: 85 },
  { key: "perplexity", label: "Perplexity", aliases: ["perplexity"], targetUrl: "https://www.perplexity.ai/", priority: 88 },
  { key: "muse", label: "Muse", aliases: ["muse", "muse ai"], targetUrl: "https://www.muse.ai/", priority: 90 },
  { key: "adobe", label: "Adobe", aliases: ["adobe", "adobe creative cloud"], targetUrl: "https://account.adobe.com/", priority: 92 },
  { key: "microsoft_365", label: "M365", aliases: ["microsoft 365", "m365", "office 365"], targetUrl: "https://account.microsoft.com/services", priority: 94 },
  { key: "discord", label: "Discord", aliases: ["discord"], targetUrl: "https://discord.com/app", priority: 96 },
  { key: "telegram", label: "Telegram", aliases: ["telegram"], targetUrl: "https://web.telegram.org/", priority: 98 },
  { key: "zalo", label: "Zalo", aliases: ["zalo"], targetUrl: "https://chat.zalo.me/", priority: 100 },
  { key: "netflix", label: "Netflix", aliases: ["netflix"], targetUrl: "https://www.netflix.com/", priority: 105 },
  { key: "midjourney", label: "Midjourney", aliases: ["midjourney"], targetUrl: "https://www.midjourney.com/", priority: 108 },
  { key: "suno", label: "Suno", aliases: ["suno"], targetUrl: "https://suno.com/", priority: 110 },
  { key: "runway", label: "Runway", aliases: ["runway"], targetUrl: "https://app.runwayml.com/", priority: 112 },
  { key: "heygen", label: "HeyGen", aliases: ["heygen"], targetUrl: "https://app.heygen.com/", priority: 114 },
  { key: "notion", label: "Notion", aliases: ["notion"], targetUrl: "https://www.notion.so/", priority: 116 },
  { key: "obsidian", label: "Obsidian", aliases: ["obsidian"], targetUrl: "https://obsidian.md/account", priority: 118 },
  { key: "manus", label: "Manus", aliases: ["manus"], targetUrl: "https://manus.im/", priority: 120 },
  { key: "windsurf", label: "Windsurf", aliases: ["windsurf", "codeium"], targetUrl: "https://windsurf.com/profile", priority: 122 },
];

const _aliasLookup = new Map();
for (const entry of SERVICE_QUICK_OPEN_CATALOG) {
  _aliasLookup.set(entry.key, entry);
  _aliasLookup.set(entry.label.toLowerCase(), entry);
  for (const al of entry.aliases) {
    _aliasLookup.set(al.toLowerCase(), entry);
  }
}

const _serviceTabsCache = new Map();
const SERVICE_TABS_CACHE_TTL_MS = 25_000;

function buildAssistedGoogleLoginUrl(email = "", fallbackContinue = "https://one.google.com/storage?hl=en") {
  const clean = String(email || "").trim().toLowerCase();
  if (!clean || !clean.includes("@")) return fallbackContinue;
  const params = new URLSearchParams({
    Email: clean,
    e0002_email: clean,
    continue: fallbackContinue,
    hl: "en",
  });
  return `https://accounts.google.com/ServiceLogin?${params.toString()}`;
}

function resolveServiceQuickSpec(rawService) {
  const clean = String(rawService || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  if (!clean) return null;
  if (_aliasLookup.has(clean)) return _aliasLookup.get(clean);
  for (const entry of SERVICE_QUICK_OPEN_CATALOG) {
    if (entry.aliases.some((al) => al.length >= 4 && clean.includes(al))) {
      return entry;
    }
  }
  return null;
}

function parseServicesFromProfileNote(note = "") {
  const out = [];
  const str = String(note || "");
  if (!str) return out;
  for (const m of str.matchAll(/\[([A-Za-z0-9 +._-]+)\]\s*([^\s·|\n]+)?/g)) {
    const tag = String(m[1] || "").trim();
    const acct = String(m[2] || "").trim();
    if (/^(?:pin-proxy|static-ip|vpn|geo|country)/i.test(tag)) continue;
    if (/^IG\+Threads/i.test(tag)) {
      out.push({ service: "Instagram", account: acct.replace(/^@/, "") });
      out.push({ service: "Threads", account: acct.replace(/^@/, "") });
      continue;
    }
    if (/^FB\b/i.test(tag)) {
      out.push({ service: "Facebook", account: acct });
      continue;
    }
    const spec = resolveServiceQuickSpec(tag);
    if (spec) {
      out.push({ service: spec.label, account: acct });
    }
  }
  return out;
}

function isRowLoggedIn(row) {
  const snapStatus = String(row?.stealth_snapshot?.status || "").trim().toLowerCase();
  if (snapStatus === "logged_in" || snapStatus === "active" || snapStatus === "live") return true;
  if (row?.stealth_snapshot?.logged_in === true) return true;
  return false;
}

async function listProfileBoundServiceTabs({
  browserCode = "",
  profileNote = "",
  cookieAuthFlags = null,
  queryVaultFn = null,
  bypassCache = false,
} = {}) {
  const rawCode = String(browserCode || "").trim().replace(/^#/, "");
  const code = /^\d{1,4}$/.test(rawCode) ? rawCode.padStart(4, "0") : rawCode;

  let vaultRows = [];
  if (code) {
    const now = Date.now();
    const cached = !bypassCache ? _serviceTabsCache.get(code) : null;
    if (cached && now - cached.atMs < SERVICE_TABS_CACHE_TTL_MS && !queryVaultFn) {
      vaultRows = cached.rows;
    } else {
      try {
        const fetcher =
          typeof queryVaultFn === "function"
            ? queryVaultFn
            : require("./twofa-vault-bridge.cjs").listAllVaultAccountsForBrowser;
        vaultRows = await Promise.race([
          Promise.resolve(fetcher(code)),
          new Promise((resolve) => setTimeout(() => resolve([]), 3800)),
        ]);
        if (!Array.isArray(vaultRows)) vaultRows = [];
        if (!queryVaultFn) {
          _serviceTabsCache.set(code, { atMs: now, rows: vaultRows });
        }
      } catch {
        vaultRows = [];
      }
    }
  }

  const byKey = new Map();
  const upsert = (spec, { account = "", status = "", loggedIn = false, source = "vault" } = {}) => {
    if (!spec) return;
    const prev = byKey.get(spec.key);
    const cleanAcc = String(account || "").trim();
    const isGoogleEntry = spec.key === "gmail" || spec.key === "google_one" || spec.key === "google_flow" || spec.key === "youtube";
    const resolvedTargetUrl =
      isGoogleEntry && !loggedIn && cleanAcc.includes("@")
        ? buildAssistedGoogleLoginUrl(cleanAcc, spec.targetUrl)
        : spec.targetUrl;
    if (!prev) {
      byKey.set(spec.key, {
        key: spec.key,
        label: spec.label,
        targetUrl: resolvedTargetUrl,
        priority: spec.priority,
        account: cleanAcc,
        accounts: cleanAcc ? [cleanAcc] : [],
        status: String(status || "").trim() || (loggedIn ? "active" : ""),
        loggedIn: Boolean(loggedIn),
        source,
      });
      return;
    }
    if (cleanAcc && !prev.accounts.includes(cleanAcc)) {
      prev.accounts.push(cleanAcc);
      if (!prev.account) prev.account = cleanAcc;
    }
    if (loggedIn) {
      prev.loggedIn = true;
      prev.targetUrl = spec.targetUrl;
    } else if (isGoogleEntry && (cleanAcc || prev.account).includes("@") && !prev.loggedIn) {
      prev.targetUrl = buildAssistedGoogleLoginUrl(cleanAcc || prev.account, spec.targetUrl);
    }
    if (source === "vault") prev.source = "vault";
  };

  for (const row of vaultRows) {
    const spec = resolveServiceQuickSpec(row?.service);
    if (!spec) continue;
    upsert(spec, {
      account: row?.account,
      status: row?.status,
      loggedIn: isRowLoggedIn(row),
      source: "vault",
    });
  }

  for (const parsed of parseServicesFromProfileNote(profileNote)) {
    const spec = resolveServiceQuickSpec(parsed.service);
    upsert(spec, { account: parsed.account, source: "note" });
  }

  if (cookieAuthFlags && typeof cookieAuthFlags === "object") {
    if (cookieAuthFlags.hasGoogleAuth) upsert(resolveServiceQuickSpec("Gmail"), { loggedIn: true, source: "cookies" });
    if (cookieAuthFlags.hasOutlookAuth) upsert(resolveServiceQuickSpec("Outlook"), { loggedIn: true, source: "cookies" });
    if (cookieAuthFlags.hasFacebookAuth) upsert(resolveServiceQuickSpec("Facebook"), { loggedIn: true, source: "cookies" });
    if (cookieAuthFlags.hasTikTokAuth) upsert(resolveServiceQuickSpec("TikTok"), { loggedIn: true, source: "cookies" });
  }

  const services = [...byKey.values()]
    .sort((a, b) => a.priority - b.priority)
    .map(({ priority: _p, ...rest }) => rest);

  return { ok: true, services };
}

function openCdpTabViaHttp(debugPort, targetUrl) {
  return new Promise((resolve) => {
    const encoded = encodeURIComponent(targetUrl);
    const tryMethod = (method, onFail) => {
      const req = http.request(
        {
          hostname: "127.0.0.1",
          port: Number(debugPort),
          path: `/json/new?${encoded}`,
          method,
          timeout: 3500,
        },
        (res) => {
          res.resume();
          res.on("end", () => {
            if (res.statusCode >= 200 && res.statusCode < 300) resolve(true);
            else if (onFail) onFail();
            else resolve(false);
          });
        },
      );
      req.on("error", () => (onFail ? onFail() : resolve(false)));
      req.on("timeout", () => {
        req.destroy();
        if (onFail) onFail();
        else resolve(false);
      });
      req.end();
    };
    tryMethod("PUT", () => tryMethod("GET", null));
  });
}

/**
 * Opens `targetUrl` inside a User Headed browser window/tab for `profile` WITHOUT modifying `startupUrl`.
 */
async function openProfileServiceTab(
  deps,
  { id = "", name = "", targetUrl = "", serviceLabel = "" } = {},
) {
  const { sessionManager, profileService, userDataRoot } = deps;
  const normalizedUrl = normalizeStartupUrl(targetUrl);
  if (!normalizedUrl || normalizedUrl === "about:blank") {
    throw new Error("Invalid service tab URL.");
  }
  const profile =
    profileService.resolveProfileForLaunch({ id, name }) ||
    (id ? profileService.getProfile(id) : null);
  if (!profile) {
    throw new Error("Profile not found.");
  }

  const isRunning = Boolean(sessionManager.isRunning?.(profile.id));
  const runningEntry = isRunning
    ? (sessionManager.listRunning?.() || []).find((r) => String(r?.id || "") === String(profile.id))
    : null;
  const isHeadedRunning = Boolean(
    isRunning &&
      (sessionManager.isUserInteractiveSession?.(profile.id) === true ||
        (runningEntry && runningEntry.headless !== true && runningEntry.shadowLane !== true)),
  );

  let mode = "new_tab";
  if (!isHeadedRunning) {
    if (isRunning) {
      await sessionManager.close?.(profile.id, { agentOnly: true }).catch(() => undefined);
    }
    const { launchProfile } = require("../services/profile-ops.cjs");
    await launchProfile(
      {
        sessionManager,
        profileService,
        userDataRoot,
        verifyRuntime: deps.verifyRuntime,
        formatRuntimeError: deps.formatRuntimeError,
      },
      {
        id: profile.id,
        name: profile.name,
        headless: false,
        skipStartupUrl: true,
      },
    );
    mode = "launched_window";
  }

  let opened = false;
  const context =
    (await sessionManager.ensureConnectedContext?.(profile.id).catch(() => null)) ||
    sessionManager.getContext?.(profile.id) ||
    null;

  if (context && typeof context.newPage === "function") {
    const pages = typeof context.pages === "function" ? context.pages().filter((p) => !p.isClosed()) : [];
    const reusableBlank =
      mode === "launched_window" || pages.length === 1
        ? pages.find((p) => {
            const u = String(p.url?.() || "").trim();
            return !u || u === "about:blank" || u.startsWith("chrome://newtab");
          })
        : null;
    const page = reusableBlank || (await context.newPage());
    await page.bringToFront?.().catch(() => undefined);
    await page.goto(normalizedUrl, { waitUntil: "commit", timeout: 30_000 }).catch(() => undefined);
    opened = true;
  }

  if (!opened) {
    let debugPort = Number(sessionManager.getDebugPort?.(profile.id) || runningEntry?.debugPort || 0);
    if (!debugPort && userDataRoot) {
      try {
        const root = typeof userDataRoot === "function" ? userDataRoot() : userDataRoot;
        const { resolveProfilesRoot } = require("./profiles-location.cjs");
        const { readDevToolsActivePort } = require("./profile-browser-orphan.cjs");
        const pDir = path.join(resolveProfilesRoot(root), String(profile.id));
        debugPort = Number(readDevToolsActivePort(pDir) || 0);
      } catch {
        /* ignore */
      }
    }
    if (debugPort > 0) {
      opened = await openCdpTabViaHttp(debugPort, normalizedUrl);
    }
  }

  await sessionManager.focusProfile?.(profile.id).catch(() => undefined);

  const label = String(serviceLabel || "").trim() || normalizedUrl;
  try {
    profileService.appendProfileEvent?.(profile.id, {
      eventType: "open-service-tab",
      level: "info",
      message: `Service tab opened: ${label} → ${normalizedUrl}`,
    });
  } catch {
    /* ignore event write failure */
  }

  return {
    ok: true,
    profileId: profile.id,
    profileCode: extractProfileCode(profile.name, profile.id),
    targetUrl: normalizedUrl,
    mode,
    opened,
  };
}

module.exports = {
  SERVICE_QUICK_OPEN_CATALOG,
  resolveServiceQuickSpec,
  parseServicesFromProfileNote,
  listProfileBoundServiceTabs,
  openProfileServiceTab,
};
