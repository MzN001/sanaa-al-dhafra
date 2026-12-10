"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, Package, Ticket } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { getTown } from "@/data/aldhafra";
import { PassTicket } from "@/components/checkout/PassTicket";
import { CHECKOUT_STRINGS, fill } from "@/components/checkout/strings";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { fetchPass, useMyActivity, useStore } from "@/lib/store/client";
import type { Booking, BookingStatus, Listing, Order, OrderStatus } from "@/lib/store/types";

/**
 * Live booking statuses for this visitor's passes: re-read with fetchPass()
 * whenever the store version changes (SSE/poll), so "Accepted" shows up as
 * soon as the seller confirms. Orders have no visitor endpoint (yet).
 */
export function useLiveBookingStatuses(bookings: Booking[], enabled: boolean): Record<string, BookingStatus> {
  const { version, ready } = useStore();
  const [map, setMap] = useState<Record<string, BookingStatus>>({});
  const codes = bookings.map((b) => b.passCode).join(",");
  useEffect(() => {
    if (!enabled || !ready || !codes) return;
    let cancelled = false;
    const list = codes.split(",").slice(0, 30);
    Promise.all(list.map((c) => fetchPass(c).then((p) => [c, p.status] as const).catch(() => null))).then((rows) => {
      if (cancelled) return;
      const next: Record<string, BookingStatus> = {};
      for (const r of rows) if (r) next[r[0]] = r[1];
      setMap(next);
    });
    return () => {
      cancelled = true;
    };
  }, [codes, version, enabled, ready]);
  return map;
}

export function StatusPill({ status }: { status: OrderStatus | BookingStatus }) {
  const s = useStrings(CHECKOUT_STRINGS);
  const strong = status === "accepted" || status === "ready";
  return (
    <motion.span
      key={status}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      className={cn(
        "eyebrow inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 !text-[0.6875rem] whitespace-nowrap",
        strong ? "bg-accent text-on-accent" : status === "cancelled" ? "border border-dashed border-ink-subtle text-ink-muted" : status === "completed" ? "bg-ink text-cream" : "border border-ink/60 text-ink",
      )}
    >
      {s.status[status]}
    </motion.span>
  );
}

export function MyActivitySheet({ open, onClose, onBrowse }: { open: boolean; onClose: () => void; onBrowse?: () => void }) {
  const s = useStrings(CHECKOUT_STRINGS);
  const { listings } = useStore();
  const { orders, bookings } = useMyActivity();
  const statuses = useLiveBookingStatuses(bookings, open);
  const byId = useMemo(() => new Map(listings.map((l) => [l.id, l])), [listings]);
  const empty = !orders.length && !bookings.length;

  return (
    <Sheet open={open} onClose={onClose} size="md" title={s.activityTitle} description={s.activityIntro}>
      {empty ? (
        <div className="flex flex-col items-start gap-4 py-2">
          <p className="text-ink-muted">{s.noActivity}</p>
          {onBrowse && (
            <Button variant="primary" onClick={onBrowse}>
              {s.browse}
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {bookings.length > 0 && (
            <section aria-labelledby="act-passes">
              <h3 id="act-passes" className="flex items-center gap-2 text-lg font-semibold">
                <Ticket aria-hidden className="size-5 text-ink-muted" />
                {s.passes}
              </h3>
              <p className="mt-1 text-[0.8125rem] text-ink-muted">{s.statusNote}</p>
              <ul className="mt-2 flex flex-col">
                {bookings.map((b, i) => (
                  <BookingRow key={b.id} booking={b} listing={byId.get(b.listingId)} status={statuses[b.passCode] ?? b.status} first={i === 0} />
                ))}
              </ul>
            </section>
          )}
          {orders.length > 0 && (
            <section aria-labelledby="act-orders">
              <h3 id="act-orders" className="flex items-center gap-2 text-lg font-semibold">
                <Package aria-hidden className="size-5 text-ink-muted" />
                {s.orders}
              </h3>
              <p className="mt-1 text-[0.8125rem] text-ink-muted">{s.orderStatusNote}</p>
              <ul className="mt-2 flex flex-col">
                {orders.map((o, i) => (
                  <OrderRow key={o.id} order={o} listing={byId.get(o.listingId)} first={i === 0} />
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </Sheet>
  );
}

export function BookingRow({ booking: b, listing, status, first }: { booking: Booking; listing: Listing | undefined; status: BookingStatus; first?: boolean }) {
  const { l, fmtAED, fmtDate, fmtNumber } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  const [show, setShow] = useState(false);
  return (
    <li className={cn("py-4", !first && "border-t border-line")}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug">{listing ? l(listing.title) : b.listingId}</p>
          <p className="mt-1 text-[0.8125rem] text-ink-muted">
            {fmtDate(`${b.date}T12:00:00Z`, { weekday: "short", day: "numeric", month: "short" })} · {b.groupSize === 1 ? s.person : fill(s.people, { count: fmtNumber(b.groupSize) })}
            {listing ? ` · ${l(getTown(listing.town).name)}` : ""} · <span className="tabular">{fmtAED(b.totalAED)}</span>
          </p>
          <p className="tabular mt-1 font-display text-[0.9375rem] font-medium tracking-[0.08em]" dir="ltr">
            {b.passCode}
          </p>
        </div>
        <StatusPill status={status} />
      </div>
      <button
        type="button"
        aria-expanded={show}
        onClick={() => setShow((v) => !v)}
        className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium text-ink underline-offset-4 hover:text-accent-ink hover:underline"
      >
        {s.showPass}
        <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-200", show && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {show && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }} className="overflow-hidden">
            <PassTicket booking={b} listing={listing} className="pt-3 pb-2" />
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

function OrderRow({ order: o, listing, first }: { order: Order; listing: Listing | undefined; first?: boolean }) {
  const { l, fmtAED, fmtDate, fmtNumber } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  return (
    <li className={cn("flex items-start gap-3 py-4", !first && "border-t border-line")}>
      <div className="min-w-0 flex-1">
        <p className="font-medium leading-snug">
          {listing ? l(listing.title) : o.listingId} <span className="text-ink-muted">{fill(s.qtyOf, { qty: fmtNumber(o.qty) })}</span>
        </p>
        <p className="mt-1 text-[0.8125rem] text-ink-muted">
          {s.zoneTitle[o.method]}
          {o.area ? ` · ${o.area}` : ""} · <span className="tabular">{fmtAED(o.totalAED)}</span> · {fmtDate(o.createdAt, { day: "numeric", month: "short" })}
        </p>
        <p className="tabular mt-1 text-[0.8125rem] tracking-[0.04em] text-ink-subtle [overflow-wrap:anywhere]" dir="ltr">
          {o.id.toUpperCase()}
        </p>
      </div>
      <StatusPill status={o.status} />
    </li>
  );
}
