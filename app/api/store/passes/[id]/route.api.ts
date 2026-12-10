import { preflight } from "@/lib/ai/http";
import { passInfo } from "@/lib/store/engine";
import { handle, ok } from "@/lib/store/http";
import type { IdParams } from "@/lib/store/http";
import { readState } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** GET /api/store/passes/<passCode>/ → { pass: PassInfo } (no buyer contact details). For sellers verifying a scanned pass. */
export function GET(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    const { id } = await params;
    return ok(req, { pass: passInfo(await readState(), decodeURIComponent(id)) });
  });
}
