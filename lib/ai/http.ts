import "server-only";

import Anthropic from "@anthropic-ai/sdk";

/* ------------------------------------------------------------------ CORS */

/**
 * Origins allowed to call the API cross-origin: the Capacitor shells
 * (iOS: capacitor://localhost, Android with androidScheme "https":
 * https://localhost). Add more with CORS_ALLOWED_ORIGINS (comma-separated).
 * Same-origin web requests need no CORS headers at all.
 */
const BASE_ORIGINS = ["capacitor://localhost", "https://localhost"];

function allowedOrigins(): string[] {
  const extra = (process.env.CORS_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...BASE_ORIGINS, ...extra];
}

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins().includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Seller-Id, X-Seller-Key",
    "Access-Control-Max-Age": "600",
    Vary: "Origin",
  };
}

export function preflight(req: Request): Response {
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}

/* ---------------------------------------------------------------- errors */

export type AiErrorCode =
  | "not_configured"
  | "bad_request"
  | "rate_limited"
  | "upstream_auth"
  | "upstream_busy"
  | "upstream_error"
  | "bad_output";

export function jsonError(req: Request, status: number, code: AiErrorCode, extra?: Record<string, string>): Response {
  return Response.json({ error: code }, { status, headers: { ...corsHeaders(req), "Cache-Control": "no-store", ...extra } });
}

/** Map SDK/API errors to a clean response. Logs status/type only, never request content or secrets. */
export function mapUpstreamError(req: Request, err: unknown, where: string): Response {
  if (err instanceof Anthropic.APIError) {
    const status = err.status ?? 0;
    console.warn(`[ai:${where}] upstream ${status} ${err.name}`);
    if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      return jsonError(req, 502, "upstream_auth");
    }
    if (err instanceof Anthropic.RateLimitError || status === 529 || status === 503) {
      return jsonError(req, 503, "upstream_busy", { "Retry-After": "20" });
    }
    return jsonError(req, 502, "upstream_error");
  }
  console.warn(`[ai:${where}] upstream failure ${err instanceof Error ? err.name : "unknown"}`);
  return jsonError(req, 502, "upstream_error");
}

/* ------------------------------------------------------------ rate limit */

/**
 * Basic abuse guard: fixed-window counter per client IP.
 * NOTE: in-memory and PER INSTANCE only. On a multi-instance / serverless
 * deployment each instance counts separately and counts reset on cold start;
 * use a shared store (Redis, KV, the platform's WAF) for a real limit.
 */
const WINDOW_MS = 60_000;
const LIMIT = 20;
const buckets = new Map<string, { start: number; count: number }>();

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip")?.trim() || "local";
}

/** Returns seconds to wait when over the limit (default 20 requests/min per IP and scope), else 0. */
export function rateLimit(req: Request, scope: string, limit = LIMIT): number {
  const now = Date.now();
  const key = `${scope}:${clientIp(req)}`;
  const b = buckets.get(key);
  if (!b || now - b.start >= WINDOW_MS) {
    buckets.set(key, { start: now, count: 1 });
    if (buckets.size > 5000) {
      for (const [k, v] of buckets) if (now - v.start >= WINDOW_MS) buckets.delete(k);
    }
    return 0;
  }
  b.count++;
  return b.count > limit ? Math.ceil((b.start + WINDOW_MS - now) / 1000) : 0;
}

/* ---------------------------------------------------------- body reading */

/** Read a JSON body with a byte cap. Returns undefined on any problem. */
export async function readJson(req: Request, maxBytes: number): Promise<unknown> {
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > maxBytes) return undefined;
  try {
    const text = await req.text();
    if (text.length > maxBytes) return undefined;
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
