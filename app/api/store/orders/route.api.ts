import { preflight } from "@/lib/ai/http";
import { applyCreateOrder, validateOrderInput } from "@/lib/store/engine";
import { body, guardWrite, handle, ok } from "@/lib/store/http";
import { authSeller, mutate, readState } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** GET (seller headers) → { orders: Order[] } for the authenticated seller, newest first. */
export function GET(req: Request) {
  return handle(req, async () => {
    const s = await readState();
    const seller = authSeller(s, req);
    return ok(req, { orders: s.orders.filter((o) => o.sellerId === seller.id) });
  });
}

/** POST OrderInput (visitor; no auth) → 201 { order, version }. Decrements stock. */
export function POST(req: Request) {
  return handle(req, async () => {
    guardWrite(req, "order", 20);
    const input = validateOrderInput(await body(req));
    const res = await mutate((draft, now) => ({ order: applyCreateOrder(draft, input, now), version: draft.version }));
    return ok(req, res, 201);
  });
}
