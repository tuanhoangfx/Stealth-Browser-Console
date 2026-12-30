"use strict";

/**
 * P0003 → P0020 vault tenant scope.
 * - Dev (unpackaged / scripts): always czpgo@outlook.com (DEV_AUTO_LOGIN_EMAIL).
 * - Packaged: Hub login email → Data Box auth.users id → filter twofa_accounts.user_id.
 */

const fs = require("node:fs");
const path = require("node:path");
const { resolveStealthUserDataRoot } = require("./user-data-root.cjs");

const DEFAULT_DEV_VAULT_EMAIL = "czpgo@outlook.com";
const BLOCKED_PLACEHOLDER_VAULT_EMAILS = new Set(["denied@example.com"]);

function isBlockedPlaceholderVaultEmail(email) {
  const clean = String(email || "")
    .trim()
    .toLowerCase();
  if (!clean) return false;
  return BLOCKED_PLACEHOLDER_VAULT_EMAILS.has(clean) || /^denied@example\./i.test(clean);
}

/** @type {string | null} Hub login email from renderer (packaged). */
let _hubLoginEmail = null;
/** @type {Map<string, { userId: string, at: number }>} Keyed by `${base}|${email}` */
const _userIdCache = new Map();
/** @type {Map<string, Promise<Map<string, string>>>} In-flight paginated directory scans per `${base}|${keyHash}` */
const _directoryScanInFlight = new Map();
const USER_ID_CACHE_MS = 30 * 60 * 1000;
const DISK_CACHE_MAX_AGE_MS = 10 * 60 * 1000;

function resolveDiskUserCachePath() {
  if (process.env.NODE_TEST_CONTEXT) return "";
  try {
    const dir = resolveStealthUserDataRoot({ packaged: isElectronPackaged() });
    return dir ? path.join(dir, "vault-user-scope-cache.json") : "";
  } catch {
    return "";
  }
}

function readDiskUserCache(base) {
  const filePath = resolveDiskUserCachePath();
  if (!filePath || !fs.existsSync(filePath)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const bucket = raw && typeof raw === "object" ? raw[base] : null;
    if (!bucket || typeof bucket !== "object" || !bucket.savedAt) return null;
    if (Date.now() - Number(bucket.savedAt) >= DISK_CACHE_MAX_AGE_MS) return null;
    return bucket.users && typeof bucket.users === "object" ? bucket.users : null;
  } catch {
    return null;
  }
}

function writeDiskUserCache(base, usersByEmail) {
  const filePath = resolveDiskUserCachePath();
  if (!filePath || !usersByEmail || usersByEmail.size === 0) return;
  try {
    let existing = {};
    if (fs.existsSync(filePath)) {
      try {
        existing = JSON.parse(fs.readFileSync(filePath, "utf8")) || {};
      } catch {
        existing = {};
      }
    }
    const obj = {};
    for (const [em, uid] of usersByEmail.entries()) {
      obj[em] = uid;
    }
    existing[base] = { savedAt: Date.now(), users: obj };
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(existing), "utf8");
  } catch {
    /* non-fatal disk cache write failure */
  }
}

function envSharedCandidates() {
  const roots = new Set();
  if (process.env.DEV_WORKSPACE_ROOT) roots.add(path.resolve(process.env.DEV_WORKSPACE_ROOT));
  roots.add(path.resolve(__dirname, "../../../../"));
  roots.add("E:\\Dev");
  try {
    roots.add(resolveStealthUserDataRoot({ packaged: false }));
  } catch {
    /* optional */
  }
  const files = [];
  for (const root of roots) {
    files.push(path.join(root, ".env.shared"));
  }
  return files;
}

function readEnvValue(name) {
  const fromEnv = String(process.env[name] || "").trim();
  if (fromEnv) return fromEnv;
  const pattern = new RegExp(`^${name}=(.+)$`, "m");
  for (const envPath of envSharedCandidates()) {
    if (!envPath || !fs.existsSync(envPath)) continue;
    try {
      const content = fs.readFileSync(envPath, "utf8");
      const match = content.match(pattern);
      if (match?.[1]?.trim()) return match[1].trim().replace(/^["']|["']$/g, "");
    } catch {
      /* try next */
    }
  }
  return "";
}

function isElectronPackaged() {
  try {
    const { app } = require("electron");
    return Boolean(app?.isPackaged);
  } catch {
    return process.env.STEALTH_PACKAGED === "1";
  }
}

/** Dev vault scope — always czpgo unless explicitly disabled. */
function isVaultDevScope() {
  if (process.env.STEALTH_VAULT_DEV_SCOPE === "0") return false;
  if (process.env.STEALTH_VAULT_DEV_SCOPE === "1") return true;
  return !isElectronPackaged();
}

function resolveDevVaultEmail() {
  return (
    readEnvValue("STEALTH_VAULT_DEV_EMAIL") ||
    readEnvValue("DEV_AUTO_LOGIN_EMAIL") ||
    DEFAULT_DEV_VAULT_EMAIL
  )
    .trim()
    .toLowerCase();
}

/**
 * Set Hub login email from renderer (packaged builds).
 * @param {string | null | undefined} email
 */
function setVaultHubLoginEmail(email) {
  const next = String(email || "")
    .trim()
    .toLowerCase();
  _hubLoginEmail = next && !isBlockedPlaceholderVaultEmail(next) ? next : null;
  globalThis._p0003VaultHubLoginEmail = _hubLoginEmail;
}

function getVaultHubLoginEmail() {
  const live = String(_hubLoginEmail || globalThis._p0003VaultHubLoginEmail || "")
    .trim()
    .toLowerCase();
  return live && !isBlockedPlaceholderVaultEmail(live) ? live : null;
}

/**
 * Email used for Data Box vault tenant (dev override or Hub login).
 * @returns {string}
 */
function resolveVaultScopeEmail() {
  const forced = String(process.env.STEALTH_VAULT_SCOPE_EMAIL || "")
    .trim()
    .toLowerCase();
  if (forced && !isBlockedPlaceholderVaultEmail(forced)) return forced;
  if (isVaultDevScope()) return resolveDevVaultEmail();
  const activeHubEmail = getVaultHubLoginEmail();
  if (activeHubEmail) return activeHubEmail;
  const fallbackDev = resolveDevVaultEmail();
  if (fallbackDev) return fallbackDev;
  throw new Error(
    "Vault user scope missing — sign in to P0003 Hub (or set STEALTH_VAULT_SCOPE_EMAIL). Dev uses czpgo@outlook.com automatically.",
  );
}

/**
 * Resolve Data Box auth.users id for vault email via Admin API.
 * @param {{ url: string, key: string }} config
 * @param {string} email
 */
async function lookupVaultUserIdByEmail(config, email) {
  const normalized = String(email || "")
    .trim()
    .toLowerCase();
  if (!normalized) throw new Error("Vault scope email is empty");
  if (isBlockedPlaceholderVaultEmail(normalized)) {
    throw new Error(`Blocked placeholder vault email: ${normalized}`);
  }

  const base = String(config.url || "").replace(/\/$/, "");
  const key = config.key;
  if (!base || !key) throw new Error("Vault config missing url/key for user lookup");

  const memKey = `${base}|${normalized}`;
  const cached = _userIdCache.get(memKey);
  if (cached && Date.now() - cached.at < USER_ID_CACHE_MS) return cached.userId;

  const diskUsers = readDiskUserCache(base);
  if (diskUsers && typeof diskUsers[normalized] === "string" && diskUsers[normalized]) {
    const now = Date.now();
    for (const [em, uid] of Object.entries(diskUsers)) {
      if (em && uid) _userIdCache.set(`${base}|${em}`, { userId: String(uid), at: now });
    }
    return String(diskUsers[normalized]);
  }

  const scanKey = `${base}|${String(key).slice(-12)}`;
  let scanPromise = _directoryScanInFlight.get(scanKey);
  if (!scanPromise) {
    scanPromise = (async () => {
      const foundUsers = new Map();
      let page = 1;
      const perPage = 200;
      const now = Date.now();
      for (;;) {
        const endpoint = `${base}/auth/v1/admin/users?page=${page}&per_page=${perPage}`;
        const res = await fetch(endpoint, {
          headers: {
            Authorization: `Bearer ${key}`,
            apikey: key,
          },
        });
        if (!res.ok) {
          const body = await res.text().catch(() => "");
          throw new Error(`Vault auth admin lookup failed HTTP ${res.status}: ${body.slice(0, 200)}`);
        }
        const json = await res.json();
        const users = Array.isArray(json?.users) ? json.users : [];
        for (const u of users) {
          const em = String(u?.email || "").trim().toLowerCase();
          const uid = String(u?.id || "").trim();
          if (!em || !uid) continue;
          foundUsers.set(em, uid);
          _userIdCache.set(`${base}|${em}`, { userId: uid, at: now });
        }
        if (users.length < perPage) break;
        page += 1;
        if (page > 50) break;
      }
      writeDiskUserCache(base, foundUsers);
      return foundUsers;
    })().finally(() => {
      if (_directoryScanInFlight.get(scanKey) === scanPromise) {
        _directoryScanInFlight.delete(scanKey);
      }
    });
    _directoryScanInFlight.set(scanKey, scanPromise);
  }

  const directoryMap = await scanPromise;
  const userId = directoryMap.get(normalized);
  if (userId) return userId;

  throw new Error(`No Data Box auth user for vault email ${normalized}`);
}

function clearVaultUserIdCache() {
  _userIdCache.clear();
  _directoryScanInFlight.clear();
  const filePath = resolveDiskUserCachePath();
  if (filePath && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      /* ignore */
    }
  }
}

module.exports = {
  DEFAULT_DEV_VAULT_EMAIL,
  isBlockedPlaceholderVaultEmail,
  isVaultDevScope,
  resolveDevVaultEmail,
  setVaultHubLoginEmail,
  getVaultHubLoginEmail,
  resolveVaultScopeEmail,
  lookupVaultUserIdByEmail,
  clearVaultUserIdCache,
  readEnvValue,
};
