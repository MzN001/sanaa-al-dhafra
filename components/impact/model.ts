import type { CSSProperties } from "react";
import type { ActivityItem, Bilingual, ImpactSnapshot, Listing, ListingKind, ListingSource, Seller, Split, TownId } from "@/lib/store/types";

/**
 * View model for /impact. Every figure is derived from the store's
 * ImpactSnapshot Splits, in one of two modes:
 *   "all"  — total (sample + live), sample parts drawn hatched
 *   "live" — the `live` parts only (sample parts are zero)
 */
export type DataMode = "all" | "live";

export type Part = { sample: number; live: number };
export const sum = (p: Part) => p.sample + p.live;

export function part(s: Split, mode: DataMode): Part {
  return mode === "live" ? { sample: 0, live: s.live } : { sample: s.sample, live: s.live };
}

export type FeedEntry = {
  id: string;
  type: ActivityItem["type"] | "registration";
  at: string;
  town: TownId;
  /** Listing title or seller business name (never a buyer). */
  label: Bilingual;
  kind?: ListingKind;
  amountAED?: number;
  sample: boolean;
};

export type ImpactView = {
  mode: DataMode;
  routed: Part;
  baselineAED: number;
  activeSellers: Part;
  listings: Part;
  products: Part;
  experiences: Part;
  orders: Part;
  bookings: Part;
  registrations: Part;
  monthly: Array<{ month: string } & Part>;
  towns: Array<{ town: TownId; listings: number; sellers: number } & Part>;
  beyondTopTwoShare: number;
  sources: Record<ListingSource, number>;
  returnRate: { rate: number; prev: number; series: Array<{ month: string; rate: number }> } | null;
  codesRedeemed: Part;
  feed: FeedEntry[];
  /** True when there is no live activity at all (live mode empty state). */
  liveEmpty: boolean;
};

export function buildView(snap: ImpactSnapshot, sellers: Seller[], listings: Listing[], mode: DataMode): ImpactView {
  const p = (s: Split) => part(s, mode);

  // Registrations come from the public seller list (sample flag per record).
  const regs: Split = { total: sellers.length, sample: 0, live: 0 };
  for (const s of sellers) {
    if (s.sample) regs.sample++;
    else regs.live++;
  }

  // perTown.listings is not split: in live mode count real (non-sample) live listings per town.
  const liveByTown = new Map<TownId, number>();
  for (const l of listings) if (!l.sample && l.status === "live") liveByTown.set(l.town, (liveByTown.get(l.town) ?? 0) + 1);
  const towns = snap.perTown
    .map((t) => ({ town: t.town, listings: mode === "live" ? (liveByTown.get(t.town) ?? 0) : t.listings, sellers: t.sellers, ...p(t.aed) }))
    .sort((a, b) => sum(b) - sum(a));
  const townTotal = towns.reduce((a, t) => a + sum(t), 0);
  const beyond = townTotal > 0 ? towns.slice(2).reduce((a, t) => a + sum(t), 0) / townTotal : 0;

  // Sources: the seed catalogue is all sample; voice/hub listings are created by real users.
  const sources: Record<ListingSource, number> = { ...snap.listings.bySource };
  if (mode === "live") sources.seed = 0;

  const feed: FeedEntry[] = snap.feed.map((f) => ({ id: f.id, type: f.type, at: f.at, town: f.town, label: f.title, kind: f.kind, amountAED: f.amountAED, sample: f.sample }));
  for (const s of sellers) {
    if (s.sample) continue;
    feed.push({ id: `${s.id}:joined`, type: "registration", at: s.createdAt, town: s.town, label: s.name, sample: false });
  }
  const shownFeed = feed
    .filter((f) => mode === "all" || !f.sample)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 12);

  const liveEmpty =
    snap.aedRouted.live === 0 && snap.listings.total.live === 0 && snap.orders.count.live === 0 && snap.bookings.count.live === 0 && regs.live === 0;

  return {
    mode,
    routed: p(snap.aedRouted),
    baselineAED: snap.baselineAED,
    activeSellers: p(snap.activeSellers),
    listings: p(snap.listings.total),
    products: p(snap.listings.byKind.product),
    experiences: p(snap.listings.byKind.experience),
    orders: p(snap.orders.count),
    bookings: p(snap.bookings.count),
    registrations: p(regs),
    monthly: snap.monthly.slice(-12).map((m) => ({ month: m.month, ...p(m.aed) })),
    towns,
    beyondTopTwoShare: mode === "all" ? snap.beyondTopTwoShare : beyond,
    sources,
    returnRate: mode === "all" ? { rate: snap.offSeason.returnRate, prev: snap.offSeason.returnRatePrev, series: snap.offSeason.series } : null,
    codesRedeemed: p(snap.offSeason.codesRedeemed),
    feed: shownFeed,
    liveEmpty,
  };
}

/** Diagonal hatch for sample-derived marks (HTML elements). Ink-subtle lines on a faint wash. */
export const HATCH: CSSProperties = {
  backgroundColor: "color-mix(in oklab, var(--ink-subtle) 14%, transparent)",
  backgroundImage: "repeating-linear-gradient(135deg, color-mix(in oklab, var(--ink-subtle) 70%, transparent) 0 1.5px, transparent 1.5px 6px)",
};

/** Quiet season: June–September. */
export const isQuietMonth = (yyyyMm: string) => {
  const m = Number(yyyyMm.slice(5, 7));
  return m >= 6 && m <= 9;
};
