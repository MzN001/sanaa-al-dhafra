import { preflight } from "@/lib/ai/http";
import { applyOrderStatus, ORDER_STATUSES, StoreError, validateStatus } from "@/lib/store/engine";
import { body, guardWrite, handle, ok } from "@/lib/store/http";
import type { IdParams } from "@/lib/store/http";
import { authSeller, mutate } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** PATCH (seller headers) { status } → { order, version } */
export function PATCH(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    guardWrite(req, "order-status", 60);
    const { id } = await params;
    const status = validateStatus(await body(req), ORDER_STATUSES);
    const res = await mutate((draft, now) => {
      const seller = authSeller(draft, req);
      const o = draft.orders.find((x) => x.id === id);
      if (!o) throw new StoreError("not_found", "order");
      if (o.sellerId !== seller.id) throw new StoreError("forbidden");
      return { order: applyOrderStatus(draft, id, status, now), version: draft.version };
    });
    return ok(req, res);
  });
}
