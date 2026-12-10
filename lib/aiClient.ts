/**
 * Browser-side calls to the AI route handlers. No secrets here: the server
 * holds the key. In the static (Capacitor) export the API lives on another
 * origin, given by NEXT_PUBLIC_API_BASE_URL; with no origin the AI is simply
 * "offline" and callers use their fallbacks.
 */

import { isStorefrontCopy } from "@/lib/ai/contract";
import type { AskMessage, AiLocale, StorefrontCopy, StorefrontRequest } from "@/lib/ai/contract";

export type { AskMessage, StorefrontCopy, StorefrontRequest };

const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");

/** Absolute or relative URL for an API path, or null when no API is reachable. Trailing slash matches trailingSlash: true. */
function apiUrl(path: string): string | null {
  if (BASE) return `${BASE}/api/ai/${path}/`;
  if (STATIC_EXPORT) return null;
  return `/api/ai/${path}/`;
}

export class AiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
    this.name = "AiError";
  }
}

/* ---------------------------------------------------------------- health */

let healthPromise: Promise<boolean> | null = null;
let healthAt = 0;
const HEALTH_TTL = 60_000;

/** Is the AI configured on the server? Cached for a minute; false on any failure. */
export function getAiHealth(force = false): Promise<boolean> {
  const url = apiUrl("health");
  if (!url) return Promise.resolve(false);
  if (!force && healthPromise && Date.now() - healthAt < HEALTH_TTL) return healthPromise;
  healthAt = Date.now();
  healthPromise = fetch(url, { cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<{ configured?: unknown }>) : { configured: false }))
    .then((j) => j.configured === true)
    .catch(() => false);
  return healthPromise;
}

/** Forget the cached health answer (e.g. after a request failed). */
export function invalidateAiHealth() {
  healthPromise = null;
}

async function errorFrom(res: Response): Promise<AiError> {
  let code = "upstream_error";
  try {
    const j = (await res.json()) as { error?: unknown };
    if (typeof j.error === "string") code = j.error;
  } catch {
    /* not JSON */
  }
  return new AiError(code, res.status);
}

/* ------------------------------------------------------------------- ask */

/**
 * Stream an Ask Sanaa reply. Calls onText with the growing full text.
 * Resolves with the final text; rejects with AiError (or AbortError).
 */
export async function askStream(
  messages: AskMessage[],
  locale: AiLocale,
  onText: (full: string) => void,
  signal: AbortSignal,
): Promise<string> {
  const url = apiUrl("ask");
  if (!url) throw new AiError("not_configured", 0);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages, locale }),
    signal,
  });
  if (!res.ok || !res.body) throw await errorFrom(res);

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      full += decoder.decode(value, { stream: true });
      onText(full);
    }
  } catch (err) {
    if (signal.aborted) throw err;
    throw new AiError("stream_interrupted", 0);
  }
  full += decoder.decode();
  return full;
}

/* ------------------------------------------------------------ storefront */

export async function fetchStorefront(input: StorefrontRequest, signal: AbortSignal): Promise<StorefrontCopy> {
  const url = apiUrl("storefront");
  if (!url) throw new AiError("not_configured", 0);
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  });
  if (!res.ok) throw await errorFrom(res);
  const json: unknown = await res.json();
  if (!isStorefrontCopy(json)) throw new AiError("bad_output", res.status);
  return json;
}

export const isAbortError = (e: unknown) => e instanceof DOMException && e.name === "AbortError";
