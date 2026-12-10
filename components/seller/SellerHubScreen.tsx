"use client";

import { BarChart3, CalendarCheck, LayoutDashboard, List, Mic, QrCode, ShoppingBag } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { PageHeader } from "@/components/shell/PageHeader";
import { Skeleton, SkeletonCard } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { useMyListings, useSeller, useSellerBookings, useSellerOrders, useStore } from "@/lib/store/client";
import type { Booking, BookingStatus, Listing, Order, OrderStatus, Seller } from "@/lib/store/types";
import { AnalyticsTab } from "./AnalyticsTab";
import { ListingEditor } from "./ListingEditor";
import type { EditorTarget } from "./ListingEditor";
import { ListingsTab } from "./ListingsTab";
import { Onboarding } from "./Onboarding";
import { useOptimisticStatus } from "./optimistic";
import { OrdersTab } from "./OrdersTab";
import { OverviewTab } from "./OverviewTab";
import { ProfileMenu } from "./ProfileMenu";
import { QrTab } from "./QrTab";
import { RegistrationsTab } from "./RegistrationsTab";
import { ToastHost } from "./shared";
import { computeSellerStats } from "./stats";
import { SELLER_STRINGS } from "./strings";
import { HUB_TABS, isHubTab } from "./tabs";
import type { HubTab } from "./tabs";

const TAB_ICONS: Record<HubTab, LucideIcon> = {
  overview: LayoutDashboard,
  listings: List,
  orders: ShoppingBag,
  registrations: CalendarCheck,
  analytics: BarChart3,
  qr: QrCode,
};

/**
 * /seller-hub — Pro Seller Hub. One route, in-page tabs (?tab=… via
 * useSearchParams inside <Suspense>, so the static export still works).
 * Identity is the device-bound seller from the store (not real auth).
 */
export function SellerHubScreen() {
  const { t } = useT();
  const { seller } = useSeller();
  const { ready } = useStore();
  return (
    <ToastHost>
      <PageHeader title={t("pages.sellerHubTitle")} subtitle={t("pages.sellerHubSubtitle")} actions={ready && seller ? <ProfileMenu key={seller.id} seller={seller} /> : undefined} />
      <Suspense fallback={<HubSkeleton />}>
        <HubGate />
      </Suspense>
    </ToastHost>
  );
}

function HubSkeleton() {
  const S = useStrings(SELLER_STRINGS);
  return (
    <div role="status" aria-label={S.common.loading}>
      <div className="mb-8 flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-28 shrink-0" rounded="rounded-full" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32" rounded="rounded-card" />
        ))}
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}

function HubGate() {
  const { ready } = useStore();
  const { seller } = useSeller();
  if (!ready) return <HubSkeleton />;
  if (!seller) return <Onboarding />;
  return <Hub key={seller.id} seller={seller} />;
}

/** Ids that appear after the first load of a feed (for the "just in" highlight). */
function useFresh(ids: string[], loading: boolean): Set<string> {
  const known = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const key = ids.join(",");
  useEffect(() => {
    if (loading) return;
    if (!known.current) {
      known.current = new Set(ids);
      return;
    }
    const added = ids.filter((id) => !known.current!.has(id));
    if (!added.length) return;
    added.forEach((id) => known.current!.add(id));
    Promise.resolve().then(() => setFresh((f) => new Set([...f, ...added])));
    const timer = window.setTimeout(() => setFresh((f) => new Set([...f].filter((x) => !added.includes(x)))), 120_000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, loading]);
  return fresh;
}

function Hub({ seller }: { seller: Seller }) {
  const S = useStrings(SELLER_STRINGS);
  const { fmtNumber } = useT();
  const reduced = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { syncState } = useStore();
  const listings = useMyListings();
  const ordersFeed = useSellerOrders();
  const bookingsFeed = useSellerBookings();
  const ordersLoading = ordersFeed.loading;
  const bookingsLoading = bookingsFeed.loading;
  const [orders, moveOrder] = useOptimisticStatus<OrderStatus, Order>(ordersFeed.orders);
  const [bookings, moveBooking] = useOptimisticStatus<BookingStatus, Booking>(bookingsFeed.bookings);
  const [editor, setEditor] = useState<EditorTarget>(null);
  const tabRefs = useRef<Partial<Record<HubTab, HTMLButtonElement | null>>>({});
  const barRef = useRef<HTMLDivElement>(null);

  const raw = params.get("tab");
  const tab: HubTab = isHubTab(raw) ? raw : "overview";

  const go = useCallback(
    (next: HubTab, focus = false) => {
      const q = new URLSearchParams(params.toString());
      if (next === "overview") q.delete("tab");
      else q.set("tab", next);
      const qs = q.toString();
      router.replace(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false });
      if (focus) tabRefs.current[next]?.focus();
      // If the tab bar has scrolled away, bring the new panel's top back into view.
      const bar = barRef.current;
      if (bar && bar.getBoundingClientRect().top < 0) bar.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
    },
    [params, pathname, router, reduced],
  );

  // Keep the active tab visible inside the horizontally scrolling tab strip (mobile).
  useEffect(() => {
    const el = tabRefs.current[tab];
    const list = el?.parentElement;
    if (!el || !list) return;
    const er = el.getBoundingClientRect();
    const lr = list.getBoundingClientRect();
    if (er.left < lr.left) list.scrollBy({ left: er.left - lr.left - 16 });
    else if (er.right > lr.right) list.scrollBy({ left: er.right - lr.right + 16 });
  }, [tab]);

  const freshOrders = useFresh(
    orders.map((o) => o.id),
    ordersLoading,
  );
  const freshBookings = useFresh(
    bookings.map((b) => b.id),
    bookingsLoading,
  );
  const stats = useMemo(() => computeSellerStats(listings, orders, bookings), [listings, orders, bookings]);
  const newOrders = orders.filter((o) => o.status === "new").length;
  const newRegs = bookings.filter((b) => b.status === "new").length;
  const badge: Partial<Record<HubTab, number>> = { orders: newOrders, registrations: newRegs };

  const openNew = () => setEditor({ mode: "new" });
  const openEdit = (l: Listing) => setEditor({ mode: "edit", listing: l });

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = HUB_TABS.indexOf(tab);
    const dir = document.documentElement.dir === "rtl" ? -1 : 1;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (i + dir + HUB_TABS.length) % HUB_TABS.length;
    if (e.key === "ArrowLeft") next = (i - dir + HUB_TABS.length) % HUB_TABS.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = HUB_TABS.length - 1;
    if (next === null) return;
    e.preventDefault();
    go(HUB_TABS[next], true);
  };

  const syncText = syncState === "live" ? S.sync.live : syncState === "local" ? S.sync.local : S.sync.connecting;

  return (
    <div>
      {/* Tab bar */}
      <div ref={barRef} className="mb-8 scroll-mt-[calc(var(--bar-h)+1rem)] border-b border-line">
        <div role="tablist" aria-label={S.tabs.label} onKeyDown={onTabKey} className="no-scrollbar -mb-px flex gap-1 overflow-x-auto">
          {HUB_TABS.map((id) => {
            const Icon = TAB_ICONS[id];
            const on = id === tab;
            const count = badge[id] ?? 0;
            return (
              <button
                key={id}
                ref={(el) => {
                  tabRefs.current[id] = el;
                }}
                id={`hub-tab-${id}`}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls="hub-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => go(id)}
                className={cn(
                  "relative flex min-h-12 shrink-0 items-center gap-2 px-3.5 pb-1 text-[0.9375rem] font-medium whitespace-nowrap transition-colors sm:px-4",
                  on ? "text-ink" : "text-ink-muted hover:text-ink",
                )}
              >
                <Icon aria-hidden className={cn("size-[1.125rem]", on && "text-accent")} />
                {S.tabs[id]}
                {count > 0 && (
                  <span className="tabular grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-semibold text-on-accent">
                    {fmtNumber(count)}
                    <span className="sr-only"> ({interpolate(S.tabs.newCount, { count })})</span>
                  </span>
                )}
                {on && (
                  <motion.span
                    layoutId={reduced ? undefined : "hub-tab-underline"}
                    aria-hidden
                    className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-ink"
                    transition={{ duration: 0.3, ease: EASE_OUT }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={tab}
          id="hub-panel"
          role="tabpanel"
          aria-labelledby={`hub-tab-${tab}`}
          tabIndex={-1}
          initial={{ opacity: 0, y: reduced ? 0 : 8 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.28, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          className="min-w-0 outline-none"
        >
          {tab === "overview" && (
            <OverviewTab
              seller={seller}
              stats={stats}
              listings={listings}
              orders={orders}
              bookings={bookings}
              go={(t) => go(t)}
              onNew={() => {
                go("listings");
                openNew();
              }}
              onEdit={(l) => {
                go("listings");
                openEdit(l);
              }}
            />
          )}
          {tab === "listings" && <ListingsTab listings={listings} onNew={openNew} onEdit={openEdit} />}
          {tab === "orders" && <OrdersTab orders={orders} loading={ordersLoading} listings={listings} fresh={freshOrders} onMove={moveOrder} />}
          {tab === "registrations" && <RegistrationsTab bookings={bookings} loading={bookingsLoading} listings={listings} fresh={freshBookings} onMove={moveBooking} />}
          {tab === "analytics" && <AnalyticsTab stats={stats} />}
          {tab === "qr" && <QrTab seller={seller} listings={listings} />}
        </motion.div>
      </AnimatePresence>

      {/* Quiet footer: sync state + a door for non-technical sellers */}
      <div className="mt-14 flex flex-col gap-3 border-t border-line pt-5 text-sm text-ink-muted sm:flex-row sm:items-center sm:justify-between">
        <p className="inline-flex items-center gap-2" role="status">
          <span aria-hidden className={cn("size-2 rounded-full", syncState === "live" ? "bg-ink" : syncState === "local" ? "border border-ink-muted" : "bg-line-strong")} />
          {syncText}
        </p>
        <Link href="/voice-sell/" className="link-quiet inline-flex min-h-11 items-center gap-2 font-medium text-ink">
          <Mic aria-hidden className="size-4" />
          {S.voiceLink}
        </Link>
      </div>

      <ListingEditor target={editor} sellerTown={seller.town} onClose={() => setEditor(null)} />
    </div>
  );
}
