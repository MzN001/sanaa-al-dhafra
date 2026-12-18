"use client";

/**
 * /marketplace — every product and experience across Liwa and the six
 * Al Dhafra towns, from the shared live store.
 *
 * URL (read on load, kept in sync with replaceState):
 *   ?q=  ?kind=product|experience  ?town=<TownId>  ?cat=<category>  ?sort=  ?seller=<sellerId> (one shop)
 *   ?l=<listingId> (opens its detail)
 */

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Accessibility, ArrowUpRight, ClipboardList, History, RotateCcw, SearchX, Store, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { towns } from "@/data/aldhafra";
import type { TownId } from "@/data/aldhafra";
import { ListingActionsProvider, useListingActions } from "@/components/checkout/ListingActions";
import { ListingCard } from "@/components/market/ListingCard";
import { CategoryMenu, KindSwitch, SearchBox, SORTS, SortSelect, TownSelect } from "@/components/marketplace/Toolbar";
import type { KindValue, SortValue } from "@/components/marketplace/Toolbar";
import { MARKET_STRINGS } from "@/components/marketplace/strings";
import { SyncDot } from "@/components/marketplace/SyncDot";
import { useNewArrivals } from "@/components/marketplace/useNewArrivals";
import { PageHeader } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/Button";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { useListings, useMyActivity, useSellerProfile, useStore } from "@/lib/store/client";
import { LISTING_CATEGORIES } from "@/lib/store/types";
import type { ListingCategory } from "@/lib/store/types";

const PAGE = 12;
const TOWN_IDS = new Set<string>(towns.map((t) => t.id));

export function MarketplaceScreen() {
  return (
    <Suspense fallback={<MarketplaceSkeleton />}>
      <ListingActionsProvider onDetailChange={setUrlListing}>
        <Marketplace />
      </ListingActionsProvider>
    </Suspense>
  );
}

function MarketplaceSkeleton() {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <SkeletonCard key={i} media />
      ))}
    </div>
  );
}

/** Keep ?l= in the address bar while a detail sheet is open. */
function setUrlListing(id: string | null) {
  const u = new URL(window.location.href);
  if (id) u.searchParams.set("l", id);
  else u.searchParams.delete("l");
  window.history.replaceState(window.history.state, "", `${u.pathname}${u.search}${u.hash}`);
}

function plural(forms: { one: string; other: string }, n: number, fmt: (n: number) => string) {
  return interpolate(n === 1 ? forms.one : forms.other, { count: fmt(n) });
}

function Marketplace() {
  const { fmtNumber, l: pick } = useT();
  const s = useStrings(MARKET_STRINGS);
  const prefs = usePrefs();
  const params = useSearchParams();
  const { ready, syncState, listings: all } = useStore();
  const { openDetail, act } = useListingActions();
  const mine = useMyActivity();
  const reduced = useReducedMotion();

  const [q, setQ] = useState(() => params.get("q")?.slice(0, 80) ?? "");
  const [kind, setKind] = useState<KindValue>(() => {
    const k = params.get("kind");
    return k === "product" || k === "experience" ? k : "all";
  });
  const [town, setTown] = useState<TownId | "all">(() => {
    const t = params.get("town");
    return t && TOWN_IDS.has(t) ? (t as TownId) : "all";
  });
  const [category, setCategory] = useState<ListingCategory | "all">(() => {
    const c = params.get("cat");
    return c && (LISTING_CATEGORIES as readonly string[]).includes(c) ? (c as ListingCategory) : "all";
  });
  const [sort, setSort] = useState<SortValue>(() => {
    const v = params.get("sort");
    return v && (SORTS as string[]).includes(v) ? (v as SortValue) : "newest";
  });
  const [seller, setSeller] = useState<string | null>(() => params.get("seller")?.slice(0, 80) || null);
  const sellerProfile = useSellerProfile(seller);
  const [shown, setShown] = useState(PAGE);

  const pod = prefs.podFilter ? prefs.podNeeds : null;
  const base = { query: q.trim(), kind, town, pod, ...(seller ? { sellerId: seller } : {}) };
  const results = useListings({ ...base, category, sort });
  const forCounts = useListings(base);
  const counts = useMemo(() => {
    const c = Object.fromEntries(LISTING_CATEGORIES.map((id) => [id, 0])) as Record<ListingCategory, number>;
    for (const l of forCounts) c[l.category] += 1;
    return c;
  }, [forCounts]);

  const liveAll = useMemo(() => all.filter((l) => l.status === "live"), [all]);
  const { fresh, lastBatch } = useNewArrivals(liveAll, ready);

  // Filters → URL (replaceState: no navigation, no scroll).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const u = new URL(window.location.href);
      const set = (k: string, v: string | null) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k));
      set("q", q.trim() || null);
      set("kind", kind === "all" ? null : kind);
      set("town", town === "all" ? null : town);
      set("cat", category === "all" ? null : category);
      set("sort", sort === "newest" ? null : sort);
      set("seller", seller);
      const next = `${u.pathname}${u.search}${u.hash}`;
      if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(window.history.state, "", next);
    }, 250);
    return () => window.clearTimeout(t);
  }, [q, kind, town, category, sort, seller]);

  // ?l=<id> opens that listing once real data is in.
  const openedFromUrl = useRef(false);
  useEffect(() => {
    if (!ready || openedFromUrl.current) return;
    openedFromUrl.current = true;
    const id = params.get("l");
    if (id && all.some((l) => l.id === id)) openDetail(id);
  }, [ready, params, all, openDetail]);

  // New filters → back to the first page.
  const filterKey = JSON.stringify([q.trim(), kind, town, category, sort, pod, seller]);
  const [lastKey, setLastKey] = useState(filterKey);
  if (lastKey !== filterKey) {
    setLastKey(filterKey);
    setShown(PAGE);
  }

  const clearAll = useCallback(() => {
    setQ("");
    setKind("all");
    setTown("all");
    setCategory("all");
    setSeller(null);
  }, []);

  const visible = results.slice(0, shown);
  const filtered = q.trim() !== "" || kind !== "all" || town !== "all" || category !== "all" || !!seller;
  const sellerName = seller ? (sellerProfile ? pick(sellerProfile.name) : (all.find((x) => x.sellerId === seller)?.sellerName ?? null)) : null;
  const activityCount = mine.orders.length + mine.bookings.length;

  return (
    <>
      <PageHeader
        title={s.title}
        subtitle={s.subtitle}
        actions={
          <Button variant="secondary" icon={History} href="/orders/" target="_blank" rel="noopener">
            {s.myActivity}
            {activityCount > 0 && <span className="tabular ms-0.5 grid min-w-6 place-items-center rounded-full bg-accent px-1.5 text-[0.75rem] text-on-accent">{fmtNumber(activityCount)}</span>}
          </Button>
        }
      />

      {/* ---- toolbar ---- */}
      <div className="flex flex-col gap-3" role="search">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <SearchBox value={q} onChange={setQ} />
          <div className="flex items-center gap-2">
            <KindSwitch value={kind} onChange={setKind} className="min-w-0 flex-1 md:w-auto md:flex-none" />
            {/* Orders live on their own page: opens in a new tab */}
            <a
              href="/orders/"
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line-strong bg-card px-4 text-[0.9375rem] font-medium text-ink transition-colors hover:border-accent hover:text-accent-ink"
            >
              <ClipboardList aria-hidden className="size-4" />
              {s.ordersTab}
              {activityCount > 0 && <span className="tabular grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-[0.6875rem] text-on-accent">{fmtNumber(activityCount)}</span>}
              <ArrowUpRight aria-hidden className="size-3.5 text-ink-subtle rtl:-scale-x-100" />
            </a>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <TownSelect value={town} onChange={setTown} />
          <CategoryMenu value={category} counts={counts} onChange={setCategory} />
          <SortSelect value={sort} onChange={setSort} />
          {seller && (
            <button
              type="button"
              onClick={() => setSeller(null)}
              aria-label={`${s.clearSeller}: ${typeof sellerName === "string" ? sellerName : sellerName ? pick(sellerName) : seller}`}
              className="hit inline-flex min-h-10 max-w-[16rem] items-center gap-2 rounded-full bg-ink ps-4 pe-3 text-[0.875rem] font-medium text-cream"
            >
              <Store aria-hidden className="size-4 shrink-0" />
              <span className="truncate">{typeof sellerName === "string" ? sellerName : sellerName ? pick(sellerName) : s.oneShop}</span>
              <X aria-hidden className="size-4 shrink-0" />
            </button>
          )}
          {filtered && (
            <Button variant="ghost" icon={RotateCcw} onClick={clearAll} className="min-h-10 text-[0.875rem]">
              {s.clearAll}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-[0.875rem]">
        <p aria-live="polite" className="font-medium">
          {ready ? plural(s.results, results.length, fmtNumber) : "…"}
        </p>
        {pod && (
          <span className="inline-flex items-center gap-2 text-ink-muted">
            <Accessibility aria-hidden className="size-4 text-ink" />
            {s.accessOn}
            <button type="button" onClick={() => prefs.setPodFilter(false)} className="link-quiet hit min-h-9 font-medium text-ink underline underline-offset-4 hover:text-accent-ink">
              {s.accessOff}
            </button>
          </span>
        )}
        <SyncDot state={syncState} />
      </div>

      <p className="sr-only" aria-live="polite">
        {lastBatch.n > 0 ? plural(s.arrived, lastBatch.n, fmtNumber) : ""}
      </p>

      {/* ---- grid ---- */}
      {!ready ? (
        <MarketplaceSkeleton />
      ) : results.length === 0 ? (
        <Empty query={q.trim()} pod={!!pod} onClear={clearAll} onPodOff={() => prefs.setPodFilter(false)} />
      ) : (
        <>
          <motion.ul layout={!reduced} className="grid gap-5 [overflow-anchor:auto] sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence initial={false} mode="popLayout">
              {visible.map((l) => {
                const isNew = fresh.has(l.id);
                return (
                  <motion.li
                    key={l.id}
                    layout={reduced ? false : "position"}
                    initial={{ opacity: 0, scale: reduced ? 1 : 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: reduced ? 1 : 0.97, transition: { duration: 0.15 } }}
                    transition={{ duration: 0.35, ease: EASE_OUT }}
                    className="relative flex min-w-0"
                  >
                    <ListingCard listing={l} onAction={act} onSelect={(x) => openDetail(x.id)} className={cn("w-full transition-shadow duration-700", isNew && "ring-2 ring-accent")} />
                    <AnimatePresence>
                      {isNew && (
                        <motion.span
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.35, ease: EASE_OUT }}
                          className="eyebrow pointer-events-none absolute -top-3 start-1/2 z-20 inline-flex h-6 -translate-x-1/2 items-center rounded-full bg-accent px-3 !text-[0.6875rem] text-on-accent shadow-card rtl:translate-x-1/2"
                        >
                          {s.newBadge}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </motion.ul>

          <div className="mt-10 flex flex-col items-center gap-3">
            <p className="text-[0.875rem] text-ink-muted">{interpolate(s.showing, { shown: fmtNumber(visible.length), total: fmtNumber(results.length) })}</p>
            {visible.length < results.length && (
              <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>
                {s.showMore}
              </Button>
            )}
          </div>
        </>
      )}
    </>
  );
}

function Empty({ query, pod, onClear, onPodOff }: { query: string; pod: boolean; onClear: () => void; onPodOff: () => void }) {
  const s = useStrings(MARKET_STRINGS);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      className="flex flex-col items-center gap-4 rounded-card border border-dashed border-line-strong px-6 py-16 text-center"
    >
      <span aria-hidden className="grid size-14 place-items-center rounded-full bg-sand-deep text-ink-muted">
        <SearchX className="size-6" />
      </span>
      <h2 className="text-xl font-semibold">{s.emptyTitle}</h2>
      <p className="max-w-[46ch] text-ink-muted">{query ? interpolate(s.emptyQuery, { q: query }) : s.emptyFilters}</p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button variant="primary" icon={RotateCcw} onClick={onClear}>
          {s.clearAll}
        </Button>
        {pod && (
          <Button variant="secondary" icon={Accessibility} onClick={onPodOff}>
            {s.accessOff}
          </Button>
        )}
      </div>
    </motion.div>
  );
}
