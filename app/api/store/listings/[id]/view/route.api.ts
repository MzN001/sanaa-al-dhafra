import { preflight } from "@/lib/ai/http";
import { applyView } from "@/lib/store/engine";
import { guardWrite, handle, ok } from "@/lib/store/http";
import type { IdParams } from "@/lib/store/http";
import { mutate } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** POST → { views }. Counts a listing view (no version bump, no sync round). */
export function POST(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    guardWrite(req, "view", 120);
    const { id } = await params;
    const views = await mutate((draft) => {
      applyView(draft, id);
      return draft.listings.find((l) => l.id === id)!.views;
    });
    return ok(req, { views });
  });
}
