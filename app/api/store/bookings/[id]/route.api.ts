import { preflight } from "@/lib/ai/http";
import { applyBookingStatus, BOOKING_STATUSES, StoreError, validateStatus } from "@/lib/store/engine";
import { body, guardWrite, handle, ok } from "@/lib/store/http";
import type { IdParams } from "@/lib/store/http";
import { authSeller, mutate } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** PATCH (seller headers) { status } → { booking, version } */
export function PATCH(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    guardWrite(req, "booking-status", 60);
    const { id } = await params;
    const status = validateStatus(await body(req), BOOKING_STATUSES);
    const res = await mutate((draft, now) => {
      const seller = authSeller(draft, req);
      const b = draft.bookings.find((x) => x.id === id);
      if (!b) throw new StoreError("not_found", "booking");
      if (b.sellerId !== seller.id) throw new StoreError("forbidden");
      return { booking: applyBookingStatus(draft, id, status, now), version: draft.version };
    });
    return ok(req, res);
  });
}
