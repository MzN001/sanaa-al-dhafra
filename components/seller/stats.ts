/**
 * Seller analytics — pure, computed live from the seller's own listings,
 * orders and bookings (no server round trip, works offline).
 */

import { todayDubai } from "@/lib/store/engine";
import { RETURN_ALERTS } from "@/lib/store/seed";
import type { Booking, Listing, Order } from "@/lib/store/types";

export type DayPoint = { date: string; done: number; open: number };
export type ListingRow = { listing: Listing; views: number; sales: number; aed: number; conversion: number | null };

export type SellerStats = {
  views: number;
  orders: number;
  regs: number;
  earned: number;
  pending: number;
  conversion: number | null;
  repeatBuyers: number;
  offSeasonUses: number;
  days: DayPoint[];
  rows: ListingRow[];
  liveCount: number;
  newOrders: number;
  upcomingBookings: number;
};

const RETURN_CODES = new Set(RETURN_ALERTS.map((a) => a.code));

const dubaiDate = (iso: string) => todayDubai(new Date(iso));

export function computeSellerStats(listings: Listing[], orders: Order[], bookings: Booking[], now = new Date()): SellerStats {
  const byId = new Map(listings.map((l) => [l.id, l]));
  const today = todayDubai(now);
  const records: Array<(Order | Booking) & { type: "order" | "booking" }> = [
    ...orders.map((o) => ({ ...o, type: "order" as const })),
    ...bookings.map((b) => ({ ...b, type: "booking" as const })),
  ];
  const active = records.filter((r) => r.status !== "cancelled");

  let earned = 0;
  let pending = 0;
  for (const r of active) {
    if (r.status === "completed") earned += r.totalAED;
    else pending += r.totalAED;
  }

  // Repeat buyers: same phone, more than one non-cancelled order/booking.
  const perPhone = new Map<string, number>();
  for (const r of active) if (r.buyerPhone) perPhone.set(r.buyerPhone, (perPhone.get(r.buyerPhone) ?? 0) + 1);
  const repeatBuyers = [...perPhone.values()].filter((n) => n > 1).length;

  // Off-season code uses: the listing's off-season-only codes or a regional return code.
  const offSeasonUses = active.filter((r) => {
    if (!r.discountCode) return false;
    if (RETURN_CODES.has(r.discountCode)) return true;
    return !!byId.get(r.listingId)?.discountCodes?.some((c) => c.code === r.discountCode && c.offSeasonOnly);
  }).length;

  // Last 30 days, by Asia/Dubai calendar day.
  const days: DayPoint[] = [];
  const idx = new Map<string, DayPoint>();
  for (let i = 29; i >= 0; i--) {
    const d = todayDubai(new Date(now.getTime() - i * 86_400_000));
    const p = { date: d, done: 0, open: 0 };
    days.push(p);
    idx.set(d, p);
  }
  for (const r of active) {
    const p = idx.get(dubaiDate(r.createdAt));
    if (!p) continue;
    if (r.status === "completed") p.done += r.totalAED;
    else p.open += r.totalAED;
  }

  const views = listings.reduce((n, l) => n + l.views, 0);
  const sales = active.length;
  const rows: ListingRow[] = listings
    .map((l) => {
      const mine = active.filter((r) => r.listingId === l.id);
      return {
        listing: l,
        views: l.views,
        sales: mine.length,
        aed: mine.reduce((n, r) => n + r.totalAED, 0),
        conversion: l.views > 0 ? mine.length / l.views : null,
      };
    })
    .sort((a, b) => b.aed - a.aed || b.views - a.views);

  return {
    views,
    orders: orders.filter((o) => o.status !== "cancelled").length,
    regs: bookings.filter((b) => b.status !== "cancelled").length,
    earned,
    pending,
    conversion: views > 0 ? sales / views : null,
    repeatBuyers,
    offSeasonUses,
    days,
    rows,
    liveCount: listings.filter((l) => l.status === "live").length,
    newOrders: orders.filter((o) => o.status === "new").length,
    upcomingBookings: bookings.filter((b) => (b.status === "new" || b.status === "accepted") && b.date >= today).length,
  };
}
