import { preflight } from "@/lib/ai/http";
import { applyUpdateSeller, getSellerOrThrow, publicSeller, StoreError } from "@/lib/store/engine";
import { body, guardWrite, handle, ok } from "@/lib/store/http";
import type { IdParams } from "@/lib/store/http";
import { authSeller, mutate, readState } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** GET → { seller } (public profile). */
export function GET(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    const { id } = await params;
    return ok(req, { seller: publicSeller(getSellerOrThrow(await readState(), id)) });
  });
}

/** PATCH (seller headers) { name?, town?, whatsapp?, kind? } → { seller, version } */
export function PATCH(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    guardWrite(req, "seller", 20);
    const { id } = await params;
    const b = await body(req);
    const res = await mutate((draft, now) => {
      const s = authSeller(draft, req);
      if (s.id !== id) throw new StoreError("forbidden");
      return { seller: publicSeller(applyUpdateSeller(draft, s, b, now)), version: draft.version };
    });
    return ok(req, res);
  });
}
