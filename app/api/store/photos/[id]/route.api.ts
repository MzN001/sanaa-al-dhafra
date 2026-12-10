import { corsHeaders, preflight } from "@/lib/ai/http";
import type { IdParams } from "@/lib/store/http";
import { readPhoto } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** GET → the stored image bytes (immutable; ids are never reused). */
export async function GET(req: Request, { params }: IdParams) {
  const { id } = await params;
  const p = await readPhoto(id);
  if (!p) return new Response("Not found", { status: 404, headers: corsHeaders(req) });
  return new Response(new Uint8Array(p.data), {
    headers: {
      ...corsHeaders(req),
      "Content-Type": p.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
