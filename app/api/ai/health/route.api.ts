import { isAiConfigured } from "@/lib/ai/client";
import { corsHeaders, preflight } from "@/lib/ai/http";

// API routes use the ".api.ts" page extension so the static (Capacitor) export,
// which drops that extension, never sees them. See next.config.ts.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** { configured } only — true when the server has a non-empty ANTHROPIC_API_KEY. */
export function GET(req: Request) {
  return Response.json({ configured: isAiConfigured() }, { headers: { ...corsHeaders(req), "Cache-Control": "no-store" } });
}

export function OPTIONS(req: Request) {
  return preflight(req);
}
