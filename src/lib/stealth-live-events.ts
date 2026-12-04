/**
 * Shared EventSource client for P0003 real-time SSE (`/api/stealth/live-events`).
 * Replaces aggressive fixed-interval frontend polling across Runtime, Settings, and Mobile Farm views.
 */

export type StealthLiveEventPayload = {
  type?: string;
  topic?: string;
  event?: string;
  profileId?: string;
  action?: string;
  timestamp?: string;
  [key: string]: unknown;
};

type Listener = (payload: StealthLiveEventPayload) => void;

const listenersByTopic = new Map<string, Set<Listener>>();
let sharedEs: EventSource | null = null;
let reconnectTimer = 0;
let sseConnected = false;

function shouldSkipSseInSmoke(): boolean {
  if (typeof window === "undefined") return true;
  if (typeof navigator !== "undefined" && navigator.webdriver) return true;
  if (window.location?.search?.includes("smoke")) return true;
  return false;
}

function resolveEventsUrl(): string {
  return "http://127.0.0.1:6003/api/stealth/live-events";
}

function dispatchEventPayload(payload: StealthLiveEventPayload): void {
  const topic = String(payload.topic || payload.type || "*").trim() || "*";
  for (const key of [topic, "*"]) {
    const bucket = listenersByTopic.get(key);
    if (!bucket) continue;
    for (const fn of bucket) {
      try {
        fn(payload);
      } catch {
        /* ignore listener errors */
      }
    }
  }
}

function totalListeners(): number {
  let n = 0;
  for (const bucket of listenersByTopic.values()) n += bucket.size;
  return n;
}

function ensureConnected(): void {
  if (typeof window === "undefined" || typeof EventSource === "undefined") return;
  if (shouldSkipSseInSmoke() || totalListeners() === 0 || sharedEs) return;
  try {
    const es = new EventSource(resolveEventsUrl());
    sharedEs = es;
    es.onopen = () => {
      sseConnected = true;
    };
    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(String(evt.data || "{}")) as StealthLiveEventPayload;
        if (parsed && typeof parsed === "object") {
          dispatchEventPayload(parsed);
        }
      } catch {
        /* ignore malformed SSE frame */
      }
    };
    es.onerror = () => {
      sseConnected = false;
      if (sharedEs === es) {
        try {
          es.close();
        } catch {
          /* ignore */
        }
        sharedEs = null;
      }
      if (!reconnectTimer && totalListeners() > 0) {
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = 0;
          ensureConnected();
        }, 4_000);
      }
    };
  } catch {
    /* fallback to safety poll */
  }
}

export function isStealthLiveEventsConnected(): boolean {
  return sseConnected;
}

export function subscribeStealthLiveEvents(topic: string, listener: Listener): () => void {
  let bucket = listenersByTopic.get(topic);
  if (!bucket) {
    bucket = new Set<Listener>();
    listenersByTopic.set(topic, bucket);
  }
  bucket.add(listener);
  ensureConnected();
  return () => {
    const current = listenersByTopic.get(topic);
    if (current) {
      current.delete(listener);
      if (current.size === 0) listenersByTopic.delete(topic);
    }
    if (totalListeners() === 0) {
      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = 0;
      }
      if (sharedEs) {
        try {
          sharedEs.close();
        } catch {
          /* ignore */
        }
        sharedEs = null;
        sseConnected = false;
      }
    }
  };
}
