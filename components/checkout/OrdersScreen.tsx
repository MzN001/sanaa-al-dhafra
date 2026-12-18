"use client";

import { AnimatePresence, motion } from "motion/react";
import { CalendarDays, Car, ChevronDown, Copy, Check, MapPin, Package, ShoppingBag, StickyNote, Ticket, Truck, Users } from "lucide-react";
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { getTown } from "@/data/aldhafra";
import { StatusPill, useLiveBookingStatuses } from "@/components/checkout/MyActivity";
import { PassTicket } from "@/components/checkout/PassTicket";
import { Segmented } from "@/components/checkout/fields";
import { CHECKOUT_STRINGS, fill } from "@/components/checkout/strings";
import { PageHeader } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { resolvePhotoUrl, useMyActivity, useStore } from "@/lib/store/client";
import type { Booking, BookingStatus, Listing, Order, OrderStatus } from "@/lib/store/types";

const STR = {
  en: {
    title: "My orders & passes",
    subtitle: "Every request and booking you made from this device, newest first.",
    saved: "Saved on this device only. Statuses update when the seller answers.",
    all: "All",
    orders: "Orders",
    passes: "Passes",
    filterLabel: "Show",
    total: "Total",
    waiting: "Waiting for the seller",
    confirmed: "Confirmed",
    done: "Completed",
    colNo: "Order no.",
    colItem: "Item",
    colType: "Type",
    colDetails: "Details",
    colPlaced: "Placed",
    colStatus: "Status",
    colActions: "Actions",
    product: "Product order",
    experience: "Experience pass",
    by: "by",
    qty: "Quantity",
    people1: "1 person",
    people: "{count} people",
    sedan: "Sedan",
    fourByFour: "4x4",
    visitOn: "Visit on",
    note: "Note",
    view: "View listing",
    showPass: "Show pass",
    hidePass: "Hide pass",
    copy: "Copy number",
    copied: "Copied",
    removed: "This listing is no longer available",
    emptyTitle: "Nothing here yet",
    emptyBody: "When you request a product or book an experience, it appears here with its number and status.",
    emptyFiltered: "Nothing in this group yet.",
    browse: "Browse the marketplace",
    tableLabel: "Your orders and passes",
  },
  ar: {
    title: "طلباتي وتذاكري",
    subtitle: "كل طلب وحجز قمت به من هذا الجهاز، الأحدث أولًا.",
    saved: "محفوظة على هذا الجهاز فقط. تتحدّث الحالة عندما يردّ البائع.",
    all: "الكل",
    orders: "الطلبات",
    passes: "التذاكر",
    filterLabel: "اعرض",
    total: "الإجمالي",
    waiting: "بانتظار البائع",
    confirmed: "مؤكَّدة",
    done: "مكتملة",
    colNo: "رقم الطلب",
    colItem: "العنصر",
    colType: "النوع",
    colDetails: "التفاصيل",
    colPlaced: "تاريخ الطلب",
    colStatus: "الحالة",
    colActions: "إجراءات",
    product: "طلب منتج",
    experience: "تذكرة تجربة",
    by: "من",
    qty: "الكمية",
    people1: "شخص واحد",
    people: "{count} أشخاص",
    sedan: "سيارة عادية",
    fourByFour: "دفع رباعي",
    visitOn: "موعد الزيارة",
    note: "ملاحظة",
    view: "عرض الإعلان",
    showPass: "اعرض التذكرة",
    hidePass: "أخفِ التذكرة",
    copy: "انسخ الرقم",
    copied: "تم النسخ",
    removed: "هذا الإعلان لم يعد متاحًا",
    emptyTitle: "لا شيء هنا بعد",
    emptyBody: "عندما تطلب منتجًا أو تحجز تجربة، يظهر هنا مع رقمه وحالته.",
    emptyFiltered: "لا شيء في هذه المجموعة بعد.",
    browse: "تصفّح السوق",
    tableLabel: "طلباتك وتذاكرك",
  },
};
type S = (typeof STR)["en"];

type Filter = "all" | "orders" | "passes";
type Row =
  | { kind: "order"; id: string; number: string; at: string; status: OrderStatus; order: Order; listing: Listing | undefined }
  | { kind: "pass"; id: string; number: string; at: string; status: BookingStatus; booking: Booking; listing: Listing | undefined };

/** Order numbers as people read them: the pass code for a booking, a short code for an order. */
const orderNumber = (o: Order) => `ORD-${o.id.replace(/^o-/, "").slice(-6).toUpperCase()}`;

/**
 * /orders — everything this visitor requested or booked, as one table.
 * Opened in its own tab from the marketplace. Amounts are left out on purpose:
 * nothing is paid through the site, so the table tracks the request, not money.
 */
export function OrdersScreen() {
  const s = useStrings(STR);
  const { listings, ready } = useStore();
  const { orders, bookings } = useMyActivity();
  const live = useLiveBookingStatuses(bookings, true);
  const [filter, setFilter] = useState<Filter>("all");
  const [openPass, setOpenPass] = useState<string | null>(null);

  const rows = useMemo<Row[]>(() => {
    const byId = new Map(listings.map((l) => [l.id, l]));
    const all: Row[] = [
      ...orders.map((o): Row => ({ kind: "order", id: o.id, number: orderNumber(o), at: o.createdAt, status: o.status, order: o, listing: byId.get(o.listingId) })),
      ...bookings.map((b): Row => ({ kind: "pass", id: b.id, number: b.passCode, at: b.createdAt, status: live[b.passCode] ?? b.status, booking: b, listing: byId.get(b.listingId) })),
    ];
    return all.sort((a, b) => b.at.localeCompare(a.at));
  }, [orders, bookings, listings, live]);

  const shown = rows.filter((r) => filter === "all" || (filter === "orders" ? r.kind === "order" : r.kind === "pass"));
  const count = (f: (r: Row) => boolean) => rows.filter(f).length;
  const stats = [
    { label: s.total, value: rows.length },
    { label: s.waiting, value: count((r) => r.status === "new") },
    { label: s.confirmed, value: count((r) => r.status === "accepted" || r.status === "ready") },
    { label: s.done, value: count((r) => r.status === "completed") },
  ];

  return (
    <>
      <PageHeader title={s.title} subtitle={s.subtitle} />

      {/* Summary */}
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((st) => (
          <div key={st.label} className="rounded-card border border-line bg-card px-4 py-3.5 shadow-card">
            <dt className="text-[0.8125rem] font-medium text-ink-muted">{st.label}</dt>
            <dd className="tabular mt-1 font-display text-[1.75rem] leading-none font-semibold text-ink">
              <Num n={st.value} />
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          label={s.filterLabel}
          layoutId="orders-filter"
          options={[
            { id: "all", label: `${s.all} · ${rows.length}` },
            { id: "orders", label: `${s.orders} · ${orders.length}` },
            { id: "passes", label: `${s.passes} · ${bookings.length}` },
          ]}
        />
        <p className="text-[0.8125rem] text-ink-muted">{s.saved}</p>
      </div>

      {!ready ? (
        <div className="mt-4 h-40 animate-pulse rounded-card bg-cream-deep" />
      ) : shown.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-card border border-dashed border-line-strong bg-card px-6 py-14 text-center">
          <ShoppingBag aria-hidden className="size-9 text-ink-subtle" strokeWidth={1.5} />
          <p className="text-[1.25rem] font-semibold">{rows.length === 0 ? s.emptyTitle : s.emptyFiltered}</p>
          {rows.length === 0 && <p className="max-w-md text-ink-muted">{s.emptyBody}</p>}
          <Button href="/marketplace/" variant="primary" className="mt-2">
            {s.browse}
          </Button>
        </div>
      ) : (
        <>
          {/* Table (tablet and up) */}
          <div className="mt-4 hidden overflow-hidden rounded-card border border-line bg-card shadow-card md:block">
            <table className="w-full border-collapse text-start text-[0.9375rem]">
              <caption className="sr-only">{s.tableLabel}</caption>
              <thead>
                <tr className="bg-cream-deep/70 text-[0.75rem] font-semibold tracking-[0.06em] text-ink-muted uppercase">
                  {[s.colNo, s.colItem, s.colType, s.colDetails, s.colPlaced, s.colStatus].map((h) => (
                    <th key={h} scope="col" className="border-b border-line px-4 py-3 text-start whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                  <th scope="col" className="border-b border-line px-4 py-3 text-end">
                    <span className="sr-only">{s.colActions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r, i) => {
                  const open = openPass === r.id;
                  return (
                    <Fragment key={r.id}>
                      <tr className={cn("align-top transition-colors hover:bg-cream-deep/40", i > 0 && "border-t border-line")}>
                        <td className="px-4 py-4">
                          <OrderNo number={r.number} s={s} />
                        </td>
                        <td className="max-w-[18rem] px-4 py-4">
                          <Item row={r} s={s} />
                        </td>
                        <td className="px-4 py-4">
                          <TypeChip kind={r.kind} s={s} />
                        </td>
                        <td className="max-w-[17rem] px-4 py-4">
                          <Details row={r} s={s} />
                        </td>
                        <td className="tabular px-4 py-4 whitespace-nowrap text-ink-muted">
                          <Placed at={r.at} />
                        </td>
                        <td className="px-4 py-4">
                          <StatusPill status={r.status} />
                        </td>
                        <td className="px-4 py-4 text-end whitespace-nowrap">
                          <Actions row={r} open={open} onToggle={() => setOpenPass(open ? null : r.id)} s={s} />
                        </td>
                      </tr>
                      {r.kind === "pass" && (
                        <tr>
                          <td colSpan={7} className="p-0">
                            <PassReveal open={open} booking={r.booking} listing={r.listing} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Cards (phones): the same fields, stacked */}
          <ul className="mt-4 flex flex-col gap-3 md:hidden">
            {shown.map((r) => {
              const open = openPass === r.id;
              return (
                <li key={r.id} className="rounded-card border border-line bg-card p-4 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <OrderNo number={r.number} s={s} />
                    <StatusPill status={r.status} />
                  </div>
                  <div className="mt-3">
                    <Item row={r} s={s} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <TypeChip kind={r.kind} s={s} />
                    <span className="tabular text-[0.8125rem] text-ink-muted">
                      <Placed at={r.at} />
                    </span>
                  </div>
                  <div className="mt-3 border-t border-line pt-3">
                    <Details row={r} s={s} />
                  </div>
                  <div className="mt-3">
                    <Actions row={r} open={open} onToggle={() => setOpenPass(open ? null : r.id)} s={s} />
                  </div>
                  {r.kind === "pass" && <PassReveal open={open} booking={r.booking} listing={r.listing} />}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ cells */

function Num({ n }: { n: number }) {
  const { fmtNumber } = useT();
  return <>{fmtNumber(n)}</>;
}

function Placed({ at }: { at: string }) {
  const { fmtDate } = useT();
  return <>{fmtDate(at, { day: "numeric", month: "short", year: "numeric" })}</>;
}

function OrderNo({ number, s }: { number: string; s: S }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(number).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1600);
      },
      () => {},
    );
  };
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span dir="ltr" className="tabular rounded-md bg-cream-deep px-2 py-1 whitespace-nowrap font-display text-[0.875rem] font-semibold tracking-[0.06em] text-ink">
        {number}
      </span>
      <button type="button" onClick={copy} aria-label={`${s.copy}: ${number}`} title={copied ? s.copied : s.copy} className="grid size-8 place-items-center rounded-full text-ink-subtle transition-colors hover:bg-cream-deep hover:text-ink">
        {copied ? <Check aria-hidden className="size-4 text-accent-ink" /> : <Copy aria-hidden className="size-4" />}
      </button>
      <span aria-live="polite" className="sr-only">
        {copied ? s.copied : ""}
      </span>
    </span>
  );
}

function Item({ row, s }: { row: Row; s: S }) {
  const { l } = useT();
  const li = row.listing;
  const photo = li?.photos[0];
  return (
    <div className="flex items-start gap-3">
      <div className="size-12 shrink-0 overflow-hidden rounded-xl border border-line bg-cream-deep">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {photo ? <img src={resolvePhotoUrl(photo)} alt="" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-ink-subtle">{row.kind === "order" ? <Package aria-hidden className="size-5" /> : <Ticket aria-hidden className="size-5" />}</div>}
      </div>
      <div className="min-w-0">
        <p className="leading-snug font-medium text-ink">{li ? l(li.title) : s.removed}</p>
        {li && (
          <p className="mt-0.5 text-[0.8125rem] text-ink-muted">
            {s.by} {l(li.sellerName)} · {l(getTown(li.town).name)}
          </p>
        )}
      </div>
    </div>
  );
}

function TypeChip({ kind, s }: { kind: Row["kind"]; s: S }) {
  const Icon = kind === "order" ? Package : Ticket;
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line-strong px-2.5 text-[0.8125rem] font-medium whitespace-nowrap text-ink">
      <Icon aria-hidden className="size-3.5 text-accent-ink" />
      {kind === "order" ? s.product : s.experience}
    </span>
  );
}

function Line({ icon: Icon, children }: { icon: typeof Package; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-[0.875rem] leading-snug text-ink">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-subtle" />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </li>
  );
}

function Details({ row, s }: { row: Row; s: S }) {
  const { fmtNumber, fmtDate } = useT();
  const c = useStrings(CHECKOUT_STRINGS);
  if (row.kind === "order") {
    const o = row.order;
    return (
      <ul className="flex flex-col gap-1.5">
        <Line icon={Package}>
          {s.qty}: <span className="tabular font-medium">{fmtNumber(o.qty)}</span>
        </Line>
        <Line icon={Truck}>{c.zoneTitle[o.method]}</Line>
        {o.area && <Line icon={MapPin}>{o.area}</Line>}
        {o.note && (
          <Line icon={StickyNote}>
            {s.note}: {o.note}
          </Line>
        )}
      </ul>
    );
  }
  const b = row.booking;
  return (
    <ul className="flex flex-col gap-1.5">
      <Line icon={CalendarDays}>
        {s.visitOn} <span className="font-medium">{fmtDate(`${b.date}T12:00:00Z`, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>
      </Line>
      <Line icon={Users}>{b.groupSize === 1 ? s.people1 : fill(s.people, { count: fmtNumber(b.groupSize) })}</Line>
      <Line icon={Car}>{b.vehicle === "4x4" ? s.fourByFour : s.sedan}</Line>
    </ul>
  );
}

function Actions({ row, open, onToggle, s }: { row: Row; open: boolean; onToggle: () => void; s: S }) {
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
      {row.kind === "pass" && (
        <button type="button" onClick={onToggle} aria-expanded={open} className="inline-flex min-h-10 items-center gap-1 text-[0.875rem] font-medium text-ink underline-offset-4 hover:text-accent-ink hover:underline">
          {open ? s.hidePass : s.showPass}
          <ChevronDown aria-hidden className={cn("size-4 transition-transform duration-200", open && "rotate-180")} />
        </button>
      )}
      {row.listing && (
        <Link href={`/marketplace/?l=${encodeURIComponent(row.listing.id)}`} className="link inline-flex min-h-10 items-center text-[0.875rem] font-medium">
          {s.view}
        </Link>
      )}
    </span>
  );
}

function PassReveal({ open, booking, listing }: { open: boolean; booking: Booking; listing: Listing | undefined }) {
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }} className="overflow-hidden">
          <div className="border-t border-line bg-cream-deep/40 px-4 py-4">
            <PassTicket booking={booking} listing={listing} className="mx-auto max-w-md" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
