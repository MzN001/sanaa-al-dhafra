"use client";

import { CalendarDays, Check, MessageCircle, PackageOpen, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useMemo, useState } from "react";
import { VehicleBadge } from "@/components/market/Tags";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { isDemoContact, whatsappUrl } from "@/lib/links";
import { EASE_OUT } from "@/lib/motion";
import { updateBookingStatus } from "@/lib/store/client";
import type { Mover } from "./optimistic";
import { todayDubai } from "@/lib/store/engine";
import type { Booking, BookingStatus, Listing } from "@/lib/store/types";
import { Fact, FeedSkeleton, NoPhoneNote } from "./OrdersTab";
import { ConfirmSheet, EmptyState, relTime, StatusPill, TabHeading, useToast } from "./shared";
import { SELLER_STRINGS } from "./strings";

const ACTIVE: BookingStatus[] = ["new", "accepted"];
const DONE: BookingStatus[] = ["completed", "cancelled"];

const dayIso = (d: string) => `${d}T12:00:00Z`;

function BookingCard({ booking: b, listing, fresh, onMove }: { booking: Booking; listing?: Listing; fresh: boolean; onMove: Mover<BookingStatus> }) {
  const S = useStrings(SELLER_STRINGS);
  const s = S.regs;
  const { l, locale, fmtAED, fmtNumber, fmtDate } = useT();
  const toast = useToast();
  const reduced = useReducedMotion();
  const [busy, setBusy] = useState<BookingStatus | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const title = listing ? l(listing.title) : S.orders.listingGone;
  const session = listing?.sessions?.find((x) => x.id === b.sessionId);
  const date = fmtDate(dayIso(b.date), { weekday: "short", day: "numeric", month: "short" });

  const move = async (status: BookingStatus) => {
    const from = b.status;
    setBusy(status);
    onMove(b.id, from, status);
    try {
      await updateBookingStatus(b.id, status);
      toast(s.updated);
    } catch {
      onMove(b.id, from, from);
      toast(S.listings.actionFailed, "error");
    } finally {
      setBusy(null);
      setConfirmCancel(false);
    }
  };

  const msg = interpolate(S.waBooking[locale][b.status], {
    name: b.buyerName ? ` ${b.buyerName}` : "",
    title,
    date,
    count: b.groupSize,
    pass: b.passCode,
  });
  const canMessage = !!b.buyerPhone && !isDemoContact(b);

  return (
    <motion.li
      layout={!reduced}
      initial={fresh && !reduced ? { opacity: 0, y: -8 } : false}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE_OUT } }}
      className={cn(
        "rounded-card border bg-card p-4 sm:p-5",
        fresh ? "border-accent shadow-[inset_3px_0_0_var(--terracotta)] rtl:shadow-[inset_-3px_0_0_var(--terracotta)]" : "border-line",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={b.status} label={s.groups[b.status]} />
            {fresh && <span className="eyebrow !text-[0.6875rem] text-accent-ink">{S.orders.justIn}</span>}
          </div>
          <h4 className="mt-2 font-display text-lg font-medium leading-snug">{title}</h4>
          <p className="text-sm text-ink-subtle">
            <time dateTime={b.createdAt}>{interpolate(S.orders.placed, { time: relTime(locale, b.createdAt) })}</time>
          </p>
        </div>
        <p className="tabular font-display text-xl font-medium">{fmtAED(b.totalAED)}</p>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        <Fact label={s.date}>
          {date}
          {session?.time ? ` · ${session.time}` : ""}
        </Fact>
        <Fact label={s.group}>{fmtNumber(b.groupSize)}</Fact>
        <Fact label={s.vehicle}>
          <VehicleBadge sedanOk={b.vehicle === "sedan"} />
        </Fact>
        <Fact label={s.pass}>
          <span dir="ltr" className="tabular font-mono font-medium tracking-wider">
            {b.passCode}
          </span>
        </Fact>
        <Fact label={S.orders.buyer}>{b.buyerName ?? <span className="text-ink-subtle">{S.orders.anonymous}</span>}</Fact>
        {b.discountCode && <Fact label={S.editor.code}>{b.discountCode}</Fact>}
      </dl>
      <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {b.status === "new" && (
            <Button icon={Check} onClick={() => move("accepted")} loading={busy === "accepted"}>
              {s.accept}
            </Button>
          )}
          {b.status === "accepted" && (
            <Button icon={Check} onClick={() => move("completed")} loading={busy === "completed"}>
              {s.complete}
            </Button>
          )}
          {ACTIVE.includes(b.status) && (
            <Button variant="ghost" icon={X} onClick={() => setConfirmCancel(true)}>
              {s.cancel}
            </Button>
          )}
        </div>
        {canMessage ? (
          <Button variant="secondary" icon={MessageCircle} href={whatsappUrl(b.buyerPhone!, msg)} external>
            {S.orders.whatsapp}
          </Button>
        ) : (
          <NoPhoneNote text={b.buyerPhone ? S.orders.demoPhone : S.orders.noPhone} />
        )}
      </div>
      <ConfirmSheet
        open={confirmCancel}
        title={s.cancelTitle}
        body={s.cancelBody}
        confirmLabel={s.cancelConfirm}
        cancelLabel={s.keep}
        onConfirm={() => move("cancelled")}
        onClose={() => setConfirmCancel(false)}
        busy={busy === "cancelled"}
      />
    </motion.li>
  );
}

/** Seats taken per upcoming (listing, date, session) vs capacity. */
function Headcount({ bookings, listings }: { bookings: Booking[]; listings: Listing[] }) {
  const S = useStrings(SELLER_STRINGS).regs;
  const { l, fmtDate, fmtNumber } = useT();
  const rows = useMemo(() => {
    const today = todayDubai();
    const byId = new Map(listings.map((x) => [x.id, x]));
    const m = new Map<string, { listing?: Listing; date: string; time?: string; taken: number; cap?: number }>();
    for (const b of bookings) {
      if (!ACTIVE.includes(b.status) || b.date < today) continue;
      const listing = byId.get(b.listingId);
      const sess = listing?.sessions?.find((x) => x.id === b.sessionId);
      const key = `${b.listingId}|${b.date}|${b.sessionId ?? ""}`;
      const row = m.get(key) ?? { listing, date: b.date, time: sess?.time, taken: 0, cap: sess?.capacity ?? listing?.capacity };
      row.taken += b.groupSize;
      m.set(key, row);
    }
    return [...m.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 12);
  }, [bookings, listings]);

  return (
    <section aria-labelledby="headcount-h" className="rounded-card border border-line bg-card p-5">
      <h3 id="headcount-h" className="text-lg font-medium">
        {S.headcount}
      </h3>
      <p className="mt-1 text-sm text-ink-muted">{S.headcountHint}</p>
      {rows.length === 0 ? (
        <p className="mt-4 text-ink-subtle">{S.headcountEmpty}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
          {rows.map((r, i) => {
            const pct = r.cap ? Math.min(1, r.taken / r.cap) : 0;
            const full = !!r.cap && r.taken >= r.cap;
            return (
              <li key={i}>
                <div className="flex items-baseline justify-between gap-3 text-[0.9375rem]">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{fmtDate(dayIso(r.date), { day: "numeric", month: "short" })}</span>
                    {r.time && <span className="text-ink-muted"> · {r.time}</span>}
                    <span className="text-ink-muted"> · {r.listing ? l(r.listing.title) : ""}</span>
                  </span>
                  <span className={cn("tabular shrink-0", full ? "font-medium text-accent-ink" : "text-ink-muted")}>
                    {r.cap ? interpolate(S.seatsOf, { taken: fmtNumber(r.taken), cap: fmtNumber(r.cap) }) : interpolate(S.noCap, { taken: fmtNumber(r.taken) })}
                    {full && ` · ${S.full}`}
                  </span>
                </div>
                {r.cap ? (
                  <div
                    className="mt-1.5 h-2 overflow-hidden rounded-full bg-cream-deep"
                    role="meter"
                    aria-valuemin={0}
                    aria-valuemax={r.cap}
                    aria-valuenow={Math.min(r.taken, r.cap)}
                    aria-label={interpolate(S.seatsOf, { taken: r.taken, cap: r.cap })}
                  >
                    <div className={cn("h-full rounded-full", full ? "bg-accent" : "bg-ink")} style={{ width: `${pct * 100}%` }} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function RegistrationsTab({ bookings, loading, listings, fresh, onMove }: { bookings: Booking[]; loading: boolean; listings: Listing[]; fresh: Set<string>; onMove: Mover<BookingStatus> }) {
  const all = useStrings(SELLER_STRINGS);
  const S = all.regs;
  const { fmtNumber } = useT();
  const [showDone, setShowDone] = useState(false);
  const byId = new Map(listings.map((x) => [x.id, x]));
  const done = bookings.filter((b) => DONE.includes(b.status));
  const groups = (showDone ? [...ACTIVE, ...DONE] : ACTIVE)
    .map((st) => ({ st, items: bookings.filter((b) => b.status === st).sort((a, b) => a.date.localeCompare(b.date)) }))
    .filter((g) => g.items.length);

  return (
    <div>
      <TabHeading title={S.title} />
      {loading ? (
        <FeedSkeleton />
      ) : bookings.length === 0 ? (
        <EmptyState icon={CalendarDays} title={S.emptyTitle} body={S.emptyBody} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <div className="flex flex-col gap-9">
            {groups.map((g) => (
              <section key={g.st} aria-labelledby={`bg-${g.st}`}>
                <h3 id={`bg-${g.st}`} className="mb-3 flex items-baseline gap-2 text-lg font-medium">
                  {S.groups[g.st]}
                  <span className="tabular text-base font-normal text-ink-subtle">{fmtNumber(g.items.length)}</span>
                </h3>
                <ul className="flex flex-col gap-4">
                  <AnimatePresence initial={false}>
                    {g.items.map((b) => (
                      <BookingCard key={b.id} booking={b} listing={byId.get(b.listingId)} fresh={fresh.has(b.id)} onMove={onMove} />
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
            {groups.length === 0 && !showDone && <p className="text-ink-muted">{all.overview.attentionEmpty}</p>}
            {done.length > 0 && (
              <Button variant="secondary" icon={PackageOpen} className="self-start" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
                {showDone ? all.orders.hideDone : interpolate(all.orders.showDone, { count: fmtNumber(done.length) })}
              </Button>
            )}
          </div>
          <div className="lg:sticky lg:top-[calc(var(--bar-h)+1rem)]">
            <Headcount bookings={bookings} listings={listings} />
          </div>
        </div>
      )}
    </div>
  );
}
