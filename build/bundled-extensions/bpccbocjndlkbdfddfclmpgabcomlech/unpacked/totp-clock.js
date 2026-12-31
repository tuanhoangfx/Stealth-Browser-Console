/**
 * E0002 TOTP Clock & RFC 6238 Generator SSOT — shared with E0001 & `packages/totp-clock`.
 * Calibrates against Lenovo `/api/quota-time` so 2FA TOTP generation & JWT expiry checks
 * remain accurate even when workstation clock is skewed.
 */

export const STORAGE_TOTP_CLOCK_OFFSET = "p0020_totp_clock_offset_ms_v1";

const MIN_UNIX_MS = 1_000_000_000_000;
const SYNC_GAP_MS = 15_000;
const LOCAL_FETCH_TIMEOUT_MS = 900;
const REMOTE_FETCH_TIMEOUT_MS = 2_200;
const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const MAX_TOTP_KEY_CACHE = 32;

const LOCAL_CLOCK_URL = "http://127.0.0.1:5198/api/quota-time";
const REMOTE_CLOCK_URLS = [
  "https://databox.infi28.com/api/quota-time",
  "https://sb-api.infi28.com/api/quota-time",
  "https://databox.czpgo.workers.dev/__infi_proxy/sb-api.infi28.com/api/quota-time",
  "https://infi28.com/api/quota-time",
  "https://hub.czpgo.workers.dev/__infi_proxy/sb-api.infi28.com/api/quota-time",
];

const totpCryptoKeyCache = new Map();

function readLocalOffsetSync() {
  try {
    if (typeof localStorage === "undefined") return 0;
    const raw = localStorage.getItem(STORAGE_TOTP_CLOCK_OFFSET);
    if (!raw) return 0;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.trunc(n) : 0;
  } catch {
    return 0;
  }
}

let totpClockOffsetMs = readLocalOffsetSync();
let syncing = null;
let lastSyncAt = 0;

function persistOffset(offsetMs) {
  const truncated = Math.trunc(offsetMs);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(STORAGE_TOTP_CLOCK_OFFSET, String(truncated));
    }
  } catch {
    /* ignore */
  }
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local?.set) {
      void chrome.storage.local.set({ [STORAGE_TOTP_CLOCK_OFFSET]: truncated });
    }
  } catch {
    /* ignore */
  }
}

try {
  if (typeof chrome !== "undefined" && chrome.storage?.local?.get) {
    chrome.storage.local.get(STORAGE_TOTP_CLOCK_OFFSET, (stored) => {
      const val = Number(stored?.[STORAGE_TOTP_CLOCK_OFFSET]);
      if (Number.isFinite(val) && totpClockOffsetMs === 0) {
        totpClockOffsetMs = Math.trunc(val);
      }
    });
  }
} catch {
  /* ignore */
}

export function totpNowMs() {
  return Date.now() + totpClockOffsetMs;
}

export function applyServerUnixMs(unixMs, receivedAt = Date.now()) {
  const n = typeof unixMs === "number" ? unixMs : typeof unixMs === "string" ? Number(unixMs) : NaN;
  if (!Number.isFinite(n) || n < MIN_UNIX_MS) return totpClockOffsetMs;
  totpClockOffsetMs = Math.trunc(n) - receivedAt;
  persistOffset(totpClockOffsetMs);
  return totpClockOffsetMs;
}

function parseServerUnixMs(body, dateHeader) {
  if (body && typeof body === "object") {
    const rawMs = body.unix_ms ?? body.serverTimeMs;
    const ms = typeof rawMs === "number" ? rawMs : typeof rawMs === "string" ? Number(rawMs) : NaN;
    if (Number.isFinite(ms) && ms >= MIN_UNIX_MS) return Math.trunc(ms);
    const rawSec = body.unix_sec ?? body.server_unix;
    const sec = typeof rawSec === "number" ? rawSec : typeof rawSec === "string" ? Number(rawSec) : NaN;
    if (Number.isFinite(sec) && sec >= MIN_UNIX_MS / 1000) return Math.trunc(sec * 1000);
  }
  if (dateHeader) {
    const parsed = Date.parse(dateHeader);
    if (Number.isFinite(parsed) && parsed >= MIN_UNIX_MS) return parsed;
  }
  return null;
}

export function hasSyncedTotpClock() {
  return lastSyncAt > 0;
}

async function fetchServerUnixMsFromUrl(url, timeoutMs) {
  const startedAt = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(url, { cache: "no-store", signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
  if (!res?.ok) throw new Error(`HTTP ${res?.status || 0}`);
  const endedAt = Date.now();
  const body = await res.json().catch(() => null);
  const serverUnixMs = parseServerUnixMs(body, res.headers?.get?.("date") ?? null);
  if (serverUnixMs === null) throw new Error("missing_clock_payload");
  return { serverUnixMs, midpointMs: Math.floor((startedAt + endedAt) / 2) };
}

async function pullTotpClock() {
  // Fast local P0020 endpoint first (<900ms), then race top remote mirrors in parallel
  try {
    const localHit = await fetchServerUnixMsFromUrl(LOCAL_CLOCK_URL, LOCAL_FETCH_TIMEOUT_MS);
    applyServerUnixMs(localHit.serverUnixMs, localHit.midpointMs);
    lastSyncAt = Date.now();
    return;
  } catch {
    /* local :5198 offline — race primary remote mirrors */
  }
  try {
    const raced = await Promise.any(
      REMOTE_CLOCK_URLS.slice(0, 3).map((url) => fetchServerUnixMsFromUrl(url, REMOTE_FETCH_TIMEOUT_MS)),
    );
    applyServerUnixMs(raced.serverUnixMs, raced.midpointMs);
    lastSyncAt = Date.now();
    return;
  } catch {
    /* fallback mirrors */
  }
  try {
    const fallback = await Promise.any(
      REMOTE_CLOCK_URLS.slice(3).map((url) => fetchServerUnixMsFromUrl(url, REMOTE_FETCH_TIMEOUT_MS)),
    );
    applyServerUnixMs(fallback.serverUnixMs, fallback.midpointMs);
    lastSyncAt = Date.now();
  } catch {
    /* offline */
  }
}

export function syncTotpClock(force = false) {
  if (syncing) return syncing;
  if (!force && lastSyncAt > 0 && Date.now() - lastSyncAt < SYNC_GAP_MS) {
    return Promise.resolve();
  }
  syncing = pullTotpClock()
    .catch(() => {})
    .finally(() => {
      syncing = null;
    });
  return syncing;
}

export function normalizeTotpSecret(rawSecret = "") {
  let raw = String(rawSecret ?? "").trim();
  if (!raw) return "";
  const uriMatch = raw.match(/[?&]secret=([A-Za-z2-7=\s-]+)/i);
  if (uriMatch?.[1]) raw = uriMatch[1];
  const clean = raw.replace(/[\s=-]+/g, "").toUpperCase();
  if (clean.length < 8 || !/^[A-Z2-7]+$/.test(clean)) return "";
  return clean;
}

function decodeBase32ToBytes(cleanSecret) {
  let clean = cleanSecret;
  if (clean.length === 31) clean = `${clean}A`;
  let bits = "";
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx >= 0) bits += idx.toString(2).padStart(5, "0");
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8));
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  }
  return bytes;
}

async function getOrImportTotpCryptoKey(cleanSecret) {
  const cached = totpCryptoKeyCache.get(cleanSecret);
  if (cached) {
    // Refresh LRU position
    totpCryptoKeyCache.delete(cleanSecret);
    totpCryptoKeyCache.set(cleanSecret, cached);
    return cached;
  }
  const keyBytes = decodeBase32ToBytes(cleanSecret);
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  totpCryptoKeyCache.set(cleanSecret, cryptoKey);
  if (totpCryptoKeyCache.size > MAX_TOTP_KEY_CACHE) {
    const oldest = totpCryptoKeyCache.keys().next().value;
    if (oldest) totpCryptoKeyCache.delete(oldest);
  }
  return cryptoKey;
}

export async function generateTotpCode(secret, atMs = totpNowMs()) {
  const clean = normalizeTotpSecret(secret);
  if (!clean || !globalThis.crypto?.subtle) return null;
  try {
    const counter = Math.floor(atMs / 1000 / 30);
    const counterBuf = new ArrayBuffer(8);
    const view = new DataView(counterBuf);
    view.setUint32(0, Math.floor(counter / 0x100000000), false);
    view.setUint32(4, counter >>> 0, false);
    const cryptoKey = await getOrImportTotpCryptoKey(clean);
    const sig = new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", cryptoKey, counterBuf));
    const offset = sig[sig.length - 1] & 0x0f;
    const bin =
      ((sig[offset] & 0x7f) << 24) |
      ((sig[offset + 1] & 0xff) << 16) |
      ((sig[offset + 2] & 0xff) << 8) |
      (sig[offset + 3] & 0xff);
    return String(bin % 1_000_000).padStart(6, "0");
  } catch {
    return null;
  }
}

export function totpSecondsRemaining(period = 30, atMs = totpNowMs()) {
  const now = Math.floor(atMs / 1000);
  const left = period - (now % period);
  return left === 0 ? period : left;
}
