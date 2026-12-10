"use client";

import { ArrowRight, CalendarCheck, CirclePause, PackageX, PencilLine, Plus, QrCode, ShoppingBag, Store } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useMemo } from "react";
import { SaduBand } from "@/components/brand/SaduBand";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { Button } from "@/components/ui/Button";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import type { Booking, Listing, Order, Seller } from "@/lib/store/types";
import { Tile } from "./AnalyticsTab";
import { shopPath } from "./shared";
import type { SellerStats } from "./stats";
import { SELLER_STRINGS } from "./strings";
import type { HubTab } from "./tabs";

type Item = { id: string; icon: LucideIcon; text: string; tab: HubTab; strong?: boolean; listing?: Listing };

export function OverviewTab({
  seller,
  stats,
  listings,
  orders,
  bookings,
  go,
  onNew,
  onEdit,
}: {
  seller: Seller;
  stats: SellerStats;
  listings: Listing[];
  orders: Order[];
  bookings: Booking[];
  go: (t: HubTab) => void;
  onNew: () => void;
  onEdit: (l: Listing) => void;
}) {
  const S = useStrings(SELLER_STRINGS);
  const s = S.overview;
  const { l, fmtAED, fmtNumber, fmtDate } = useT();
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Dubai" }).format(new Date()));
  const greeting = hour < 12 ? s.greetingMorning : hour < 17 ? s.greetingDay : s.greetingEvening;

  const items = useMemo<Item[]>(() => {
    const byId = new Map(listings.map((x) => [x.id, x]));
    const out: Item[] = [];
    for (const o of orders.filter((x) => x.status === "new").slice(0, 4)) {
      const t = byId.get(o.listingId);
      out.push({ id: o.id, icon: ShoppingBag, tab: "orders", strong: true, text: interpolate(s.newOrder, { title: t ? l(t.title) : S.orders.listingGone, qty: o.qty }) });
    }
    for (const b of bookings.filter((x) => x.status === "new").slice(0, 4)) {
      const t = byId.get(b.listingId);
      out.push({
        id: b.id,
        icon: CalendarCheck,
        tab: "registrations",
        strong: true,
        text: interpolate(s.newRegistration, { title: t ? l(t.title) : S.orders.listingGone, count: b.groupSize, date: fmtDate(`${b.date}T12:00:00Z`, { day: "numeric", month: "short" }) }),
      });
    }
    for (const x of listings) {
      if (x.kind === "product" && x.status === "live" && typeof x.stockQty === "number" && x.stockQty <= 2)
        out.push({ id: `${x.id}-stock`, icon: PackageX, tab: "listings", listing: x, text: x.stockQty === 0 ? interpolate(s.soldOut, { title: l(x.title) }) : interpolate(s.lowStock, { title: l(x.title), count: x.stockQty }) });
      if (x.status === "paused") out.push({ id: `${x.id}-paused`, icon: CirclePause, tab: "listings", listing: x, text: interpolate(s.paused, { title: l(x.title) }) });
      if (x.status === "draft") out.push({ id: `${x.id}-draft`, icon: PencilLine, tab: "listings", listing: x, text: interpolate(s.draft, { title: l(x.title) }) });
    }
    return out.slice(0, 8);
  }, [listings, orders, bookings, s, S.orders.listingGone, l, fmtDate]);

  return (
    <div className="flex flex-col gap-9">
      <div>
        <h2 className="text-2xl font-medium sm:text-[1.875rem]">{interpolate(greeting, { name: l(seller.name) })}</h2>
        <p className="mt-1.5 text-ink-muted">{s.lede}</p>
      </div>

      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <Tile label={s.statLive} value={fmtNumber(stats.liveCount)} sub={interpolate(s.statLiveSub, { count: fmtNumber(listings.length) })} className="h-full" />
        </StaggerItem>
        <StaggerItem>
          <Tile label={s.statOrders} value={fmtNumber(stats.newOrders)} sub={s.statOrdersSub} className="h-full" />
        </StaggerItem>
        <StaggerItem>
          <Tile label={s.statBookings} value={fmtNumber(stats.upcomingBookings)} sub={s.statBookingsSub} className="h-full" />
        </StaggerItem>
        <StaggerItem>
          <Tile label={s.statEarned} value={fmtAED(stats.earned)} sub={stats.pending ? interpolate(s.statEarnedSub, { pending: fmtAED(stats.pending) }) : undefined} className="h-full" />
        </StaggerItem>
      </Stagger>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <section aria-labelledby="attention-h" className="rounded-card border border-line bg-card p-5 sm:p-6">
          <h3 id="attention-h" className="text-lg font-medium">
            {s.attention}
          </h3>
          {items.length === 0 ? (
            <p className="mt-3 text-ink-muted">{s.attentionEmpty}</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {items.map((it) => {
                const Icon = it.icon;
                return (
                  <li key={it.id}>
                    <button
                      type="button"
                      onClick={() => (it.listing ? onEdit(it.listing) : go(it.tab))}
                      className="group flex min-h-14 w-full items-center gap-3 py-2.5 text-start"
                    >
                      <span aria-hidden className={it.strong ? "grid size-9 shrink-0 place-items-center rounded-full bg-accent text-on-accent" : "grid size-9 shrink-0 place-items-center rounded-full bg-cream-deep text-ink"}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1 leading-snug">{it.text}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-ink-muted group-hover:text-accent-ink">
                        {s.open}
                        <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="quick-h" className="rounded-card border border-line bg-card p-5 sm:p-6">
          <h3 id="quick-h" className="text-lg font-medium">
            {s.quick}
          </h3>
          <SaduBand variant="zigzag" tone="accent" height={8} className="mt-3 mb-5 w-16" />
          <div className="flex flex-col gap-2.5">
            <Button icon={Plus} onClick={onNew} fullWidth>
              {s.newListing}
            </Button>
            <Button variant="secondary" icon={QrCode} onClick={() => go("qr")} fullWidth>
              {s.downloadQr}
            </Button>
            <Button variant="ghost" icon={Store} href={shopPath(seller.id)} fullWidth>
              {s.viewShop}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
