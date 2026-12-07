import { installHubDesktopFetchFallback } from "@tool-workspace/hub-ui";

const NULL_BODY_STATUSES = new Set([204, 205, 304]);

function serializeHeaders(headers?: HeadersInit): Record<string, string> {
  const out: Record<string, string> = {};
  if (!headers) return out;
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    headers.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }
  if (Array.isArray(headers)) {
    for (const [key, value] of headers) {
      if (key) out[key] = String(value);
    }
    return out;
  }
  for (const [key, value] of Object.entries(headers)) {
    if (key && value !== undefined) out[key] = String(value);
  }
  return out;
}

/**
 * Route failed renderer Hub auth fetches through Electron main process (`hubAuth:fetch`)
 * so dead system proxies, broken IPv6, and ISP DNS drops still reach Hub via Node IPv4 + DoH.
 */
export function installStealthDesktopAuthFetchFallback(): void {
  if (typeof window === "undefined") return;
  installHubDesktopFetchFallback(async (url, init) => {
    const bridge = window.stealthApi?.hubAuthFetch;
    if (typeof bridge !== "function") {
      throw new TypeError("Failed to fetch");
    }
    const method = String(init?.method || "GET").toUpperCase();
    const body =
      init?.body === undefined || init?.body === null
        ? undefined
        : typeof init.body === "string"
          ? init.body
          : String(init.body);
    const result = await bridge({
      url,
      method,
      headers: serializeHeaders(init?.headers),
      body,
    });
    if (!result?.ok || !result.status) {
      throw new TypeError(result?.error || "Failed to fetch");
    }
    const responseBody = NULL_BODY_STATUSES.has(result.status) ? null : result.body;
    return new Response(responseBody, {
      status: result.status,
      headers: result.headers,
    });
  });
}
