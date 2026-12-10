import { preflight } from "@/lib/ai/http";
import { computeImpact } from "@/lib/store/engine";
import { handle, ok } from "@/lib/store/http";
import { readState } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** GET → ImpactSnapshot (derived on every request; never stored). */
export function GET(req: Request) {
  return handle(req, async () => ok(req, computeImpact(await readState())));
}
