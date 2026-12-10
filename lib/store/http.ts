import "server-only";

import { corsHeaders, rateLimit, readJson } from "@/lib/ai/http";
import { StoreError } from "@/lib/store/engine";

/**
 * Shared plumbing for app/api/store/** route handlers: JSON responses with
 * CORS + no-store, StoreError → { error, field } with the right status,
 * write rate limiting, capped JSON bodies.
 */

export function ok(req: Request, body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { ...corsHeaders(req), "Cache-Control": "no-store" } });
}

export function fail(req: Request, err: unknown): Response {
  if (err instanceof StoreError) {
    return Response.json(
      { error: err.code, ...(err.field ? { field: err.field } : {}) },
      { status: err.status, headers: { ...corsHeaders(req), "Cache-Control": "no-store" } },
    );
  }
  console.warn("[store] unexpected error", err instanceof Error ? `${err.name}: ${err.message}` : "unknown");
  return Response.json({ error: "unavailable" }, { status: 503, headers: { ...corsHeaders(req), "Cache-Control": "no-store" } });
}

/** Wrap a handler: catches StoreError (and anything else) into JSON errors. */
export async function handle(req: Request, fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (e) {
    return fail(req, e);
  }
}

/** Writes: 40/min per IP and scope. Throws rate_limited. */
export function guardWrite(req: Request, scope: string, limit = 40) {
  const wait = rateLimit(req, `store:${scope}`, limit);
  if (wait) throw new StoreError("rate_limited");
}

/** JSON body with a byte cap (listings with photos may be ~6 MB). */
export async function body(req: Request, maxBytes = 64_000): Promise<unknown> {
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > maxBytes) throw new StoreError("too_large");
  const v = await readJson(req, maxBytes);
  if (v === undefined) throw new StoreError("bad_request", "body");
  return v;
}

export type IdParams = { params: Promise<{ id: string }> };
