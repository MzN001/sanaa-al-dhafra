import { buildAnonExport, serialize } from "@/components/impact/export/anonymize";
import type { ExportFormat } from "@/components/impact/export/anonymize";
import { corsHeaders, jsonError, preflight, rateLimit } from "@/lib/ai/http";
import { handle } from "@/lib/store/http";
import { RETURN_ALERTS } from "@/lib/store/seed";
import { readState } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * GET /api/store/export/?format=json|csv → anonymized proof file (download).
 * Strips names, phones, keys and free text; pseudonymous ids use a salt that
 * is random PER EXPORT (see components/impact/export/anonymize.ts).
 * 10 requests/min per IP.
 */
export function GET(req: Request) {
  return handle(req, async () => {
    const raw = new URL(req.url).searchParams.get("format") ?? "json";
    if (raw !== "json" && raw !== "csv") return jsonError(req, 400, "bad_request");
    const format: ExportFormat = raw;
    const wait = rateLimit(req, "store:export", 10);
    if (wait) return jsonError(req, 429, "rate_limited", { "Retry-After": String(wait) });

    const data = await buildAnonExport(await readState(), { producedBy: "server", returnCodes: RETURN_ALERTS.map((a) => a.code) });
    const out = serialize(data, format);
    return new Response(out.body, {
      status: 200,
      headers: {
        ...corsHeaders(req),
        "Content-Type": out.mime,
        "Content-Disposition": `attachment; filename="${out.filename}"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });
}
