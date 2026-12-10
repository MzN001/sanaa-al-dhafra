import { preflight } from "@/lib/ai/http";
import { handle, ok } from "@/lib/store/http";
import { currentVersion } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** GET → { version, updatedAt }. Cheap poll target for sync. */
export function GET(req: Request) {
  return handle(req, async () => ok(req, await currentVersion()));
}
