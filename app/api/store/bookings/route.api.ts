import { preflight } from "@/lib/ai/http";
import { applyCreateBooking, validateBookingInput } from "@/lib/store/engine";
import { body, guardWrite, handle, ok } from "@/lib/store/http";
import { authSeller, mutate, readState } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** GET (seller headers) → { bookings: Booking[] } for the authenticated seller, newest first. */
export function GET(req: Request) {
  return handle(req, async () => {
    const s = await readState();
    const seller = authSeller(s, req);
    return ok(req, { bookings: s.bookings.filter((b) => b.sellerId === seller.id) });
  });
}

/** POST BookingInput (visitor; no auth) → 201 { booking, version }. Checks capacity + discount code; returns passCode. */
export function POST(req: Request) {
  return handle(req, async () => {
    guardWrite(req, "booking", 20);
    const input = validateBookingInput(await body(req));
    const res = await mutate((draft, now) => ({ booking: applyCreateBooking(draft, input, now), version: draft.version }));
    return ok(req, res, 201);
  });
}
