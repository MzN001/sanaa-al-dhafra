/**
 * AI Road Trip — shared contract + PURE planning helpers (no React, no I/O).
 * Imported by the route handler (app/api/ai/trip/route.api.ts) AND the
 * client (offline fallback, map drawing), so both compute distances, drive
 * times and 4x4 warnings the same way.
 *
 *   planFallbackTrip(listings, req)       deterministic plan (no AI)
 *   buildTripPlan(listings, req, picks)   picks (ids + reasons) → full plan
 *   candidateListings(listings, req)      what a plan may use (vehicle + POD)
 *   isTripPlan(v)                         shape check for a response
 */

import { getStop, junctions, routes, towns } from "@/data/aldhafra";
import type { RouteLeg, RouteNodeId, TownId, Vehicle } from "@/data/aldhafra";
import { getListingCategory } from "@/lib/store/categories";
import type { Bilingual, Listing, ListingCategory, ListingKind, Pod } from "@/lib/store/types";

/* ============================================================ contract */

export const TRIP_INTERESTS = ["heritage", "coastal", "camps-farms", "food", "crafts", "stargazing"] as const;
export type TripInterest = (typeof TRIP_INTERESTS)[number];

export const TRIP_TIMES = ["6h", "1d", "weekend"] as const;
export type TripTime = (typeof TRIP_TIMES)[number];

export type TripRequest = {
  vehicle: Vehicle;
  time: TripTime;
  interests: TripInterest[];
  /** POD & Family needs when the Comfort Bar filter is on, else null. */
  pod: Pod | null;
};

export type TripHop = {
  from: RouteNodeId;
  to: RouteNodeId;
  /** Route legs driven, in order (reverse = drawn end → start). Empty when both stops share a place. */
  legs: Array<{ id: string; reverse: boolean }>;
  km: number;
  minutes: number;
  needs4x4: boolean;
  ferry: boolean;
};

export type TripStop = {
  listingId: string;
  reason: Bilingual;
  node: RouteNodeId;
  hop: TripHop;
  /** Snapshot so the card renders even if the client store lags. */
  listing: { title: Bilingual; kind: ListingKind; category: ListingCategory; town: TownId; sample: boolean; sedanOk: boolean; priceAED: number; priceUnit: Listing["priceUnit"] };
};

export type TripPlan = {
  source: "ai" | "fallback";
  title: Bilingual;
  summary: Bilingual;
  start: RouteNodeId;
  vehicle: Vehicle;
  time: TripTime;
  stops: TripStop[];
  totalKm: number;
  totalMinutes: number;
  warnings: Bilingual[];
};

/** Where every trip starts: the Liwa festival grounds (the QR poster). */
export const TRIP_START: RouteNodeId = "liwa";

export const TIME_BUDGET: Record<TripTime, { driveMinutes: number; minStops: number; maxStops: number }> = {
  "6h": { driveMinutes: 150, minStops: 3, maxStops: 3 },
  "1d": { driveMinutes: 300, minStops: 3, maxStops: 4 },
  weekend: { driveMinutes: 620, minStops: 4, maxStops: 5 },
};

export const INTEREST_LABEL: Record<TripInterest, Bilingual> = {
  heritage: { en: "Desert Heritage", ar: "تراث الصحراء" },
  coastal: { en: "Coastal", ar: "الساحل" },
  "camps-farms": { en: "Camps & Farms", ar: "المخيمات والمزارع" },
  food: { en: "Food", ar: "الأكل" },
  crafts: { en: "Crafts", ar: "الحِرف" },
  stargazing: { en: "Stargazing", ar: "مراقبة النجوم" },
};

/* ============================================================== graph */

const SPEED_KMH = { road: 85, track: 25, ferry: 28 } as const;

export function nodeName(id: RouteNodeId): Bilingual {
  const t = towns.find((x) => x.id === id);
  if (t) return t.name;
  const s = getStop(id as never);
  if (s) return s.name;
  return junctions.find((j) => j.id === id)?.name ?? { en: id, ar: id };
}

export function nodePoint(id: RouteNodeId): [number, number] {
  const t = towns.find((x) => x.id === id);
  if (t) return [t.x, t.y];
  const j = junctions.find((x) => x.id === id);
  return j ? [j.x, j.y] : [500, 400];
}

/** The map node a listing sits at (Tal Mor'eb has its own node behind the 4x4 track). */
export function listingNode(l: Pick<Listing, "town" | "stop">): RouteNodeId {
  return l.stop === "tal-moreb" ? "tal-moreb" : l.town;
}

const legMinutes = (l: RouteLeg) => Math.round((l.km / SPEED_KMH[l.mode]) * 60);

/** Fastest path between two nodes for a vehicle (Dijkstra on drive minutes). Null when unreachable. */
export function shortestHop(from: RouteNodeId, to: RouteNodeId, vehicle: Vehicle): TripHop | null {
  if (from === to) return { from, to, legs: [], km: 8, minutes: 15, needs4x4: false, ferry: false };
  const usable = routes.filter((r) => vehicle === "4x4" || r.vehicle === "sedan");
  const dist = new Map<RouteNodeId, number>([[from, 0]]);
  const prev = new Map<RouteNodeId, { node: RouteNodeId; leg: RouteLeg; reverse: boolean }>();
  const open = new Set<RouteNodeId>([from]);
  const done = new Set<RouteNodeId>();
  while (open.size) {
    let cur: RouteNodeId | null = null;
    for (const n of open) if (cur === null || dist.get(n)! < dist.get(cur)!) cur = n;
    open.delete(cur!);
    if (cur === to) break;
    done.add(cur!);
    for (const leg of usable) {
      const reverse = leg.to === cur;
      if (leg.from !== cur && !reverse) continue;
      const next = reverse ? leg.from : leg.to;
      if (done.has(next)) continue;
      const d = dist.get(cur!)! + legMinutes(leg);
      if (d < (dist.get(next) ?? Infinity)) {
        dist.set(next, d);
        prev.set(next, { node: cur!, leg, reverse });
        open.add(next);
      }
    }
  }
  if (!dist.has(to)) return null;
  const legs: RouteLeg[] = [];
  const dirs: boolean[] = [];
  for (let n: RouteNodeId = to; n !== from; ) {
    const p = prev.get(n)!;
    legs.unshift(p.leg);
    dirs.unshift(p.reverse);
    n = p.node;
  }
  return {
    from,
    to,
    legs: legs.map((l, i) => ({ id: l.id, reverse: dirs[i] })),
    km: legs.reduce((s, l) => s + l.km, 0),
    minutes: dist.get(to)!,
    needs4x4: legs.some((l) => l.vehicle === "4x4"),
    ferry: legs.some((l) => l.mode === "ferry"),
  };
}

/* ========================================================= candidates */

const TEXT = (l: Listing) => `${l.title.en} ${l.description.en} ${l.title.ar} ${l.description.ar}`.toLowerCase();

export function matchesInterest(l: Listing, i: TripInterest): boolean {
  switch (i) {
    case "heritage":
      return ["guided-tours", "crafts-sadu", "majlis-dining", "stays"].includes(l.category) && l.kind === "experience";
    case "coastal":
      return l.town === "al-marfa" || l.town === "al-sila" || l.town === "delma";
    case "camps-farms":
      return l.category === "farm-visits" || l.category === "honey-dates" || l.category === "stays" || /\bcamp/.test(TEXT(l));
    case "food":
      return l.category === "majlis-dining" || l.category === "home-food" || l.category === "honey-dates";
    case "crafts":
      return l.category === "crafts-sadu" || l.category === "bakhoor-perfume";
    case "stargazing":
      return l.stop === "tal-moreb" || /\bstar|sky|night|astro|نجوم|سماء/.test(TEXT(l));
  }
}

const isTest = (l: Listing) => /^\s*test\b/i.test(l.title.en);

/** Live listings a plan may use: reachable by this vehicle, POD-compatible, no 4x4 garages (support, not a stop). */
export function candidateListings(listings: Listing[], req: TripRequest): Listing[] {
  return listings.filter((l) => {
    if (l.status !== "live" || isTest(l)) return false;
    if (l.category === "garages-4x4") return false;
    if (req.vehicle === "sedan" && !l.sedanOk) return false;
    if (req.pod && (Object.keys(req.pod) as Array<keyof Pod>).some((k) => req.pod![k] && !l.pod[k])) return false;
    return shortestHop(TRIP_START, listingNode(l), req.vehicle) !== null;
  });
}

export function scoreListing(l: Listing, req: TripRequest): number {
  const matches = req.interests.length ? req.interests.filter((i) => matchesInterest(l, i)).length : 1;
  return matches * 3 + (l.rating ?? 4.4) + Math.min(l.views, 500) / 500 + (l.sample ? 0 : 0.4);
}

/* ============================================================ planning */

const byId = (listings: Listing[]) => new Map(listings.map((l) => [l.id, l]));

function fallbackReason(l: Listing, req: TripRequest): Bilingual {
  const cat = getListingCategory(l.category);
  const hit = req.interests.find((i) => matchesInterest(l, i));
  if (!hit) return cat.blurb;
  const lab = INTEREST_LABEL[hit];
  return { en: `${lab.en}: ${cat.blurb.en}.`, ar: `${lab.ar}: ${cat.blurb.ar}.` };
}

/** Deterministic plan: greedy by interest score minus drive time, inside the time budget. */
export function planFallbackTrip(listings: Listing[], req: TripRequest): TripPlan {
  const budget = TIME_BUDGET[req.time];
  const pool = candidateListings(listings, req)
    .map((l) => ({ l, s: scoreListing(l, req) }))
    .sort((a, b) => b.s - a.s || a.l.id.localeCompare(b.l.id))
    .slice(0, 40);
  const chosen: Listing[] = [];
  const sellers = new Set<string>();
  let at: RouteNodeId = TRIP_START;
  let used = 0;

  const pickNext = (ignoreBudget: boolean) => {
    let best: { l: Listing; v: number; m: number } | null = null;
    const products = chosen.filter((c) => c.kind === "product").length;
    const lastSlot = chosen.length === budget.maxStops - 1;
    for (const { l, s } of pool) {
      if (chosen.includes(l) || sellers.has(l.sellerId)) continue;
      if (l.kind === "product" && products >= 1) continue;
      const node = listingNode(l);
      const hop = shortestHop(at, node, req.vehicle);
      if (!hop) continue;
      if (!ignoreBudget && used + hop.minutes > budget.driveMinutes) continue;
      let v = s - (hop.minutes / 60) * 1.1;
      // Spread the day over places (a road trip, not one town), and end with something to take home.
      v -= 2.2 * chosen.filter((c) => listingNode(c) === node).length;
      if (l.kind === "product") v += lastSlot ? 1.5 : -1.5;
      if (!best || v > best.v) best = { l, v, m: hop.minutes };
    }
    if (best) {
      chosen.push(best.l);
      sellers.add(best.l.sellerId);
      used += best.m;
      at = listingNode(best.l);
    }
    return best !== null;
  };

  while (chosen.length < budget.maxStops && pickNext(false));
  while (chosen.length < Math.min(3, budget.minStops) && pickNext(true));

  return buildTripPlan(
    listings,
    req,
    chosen.map((l) => ({ listingId: l.id, reason: fallbackReason(l, req) })),
    { source: "fallback" },
  );
}

/**
 * Turn ordered picks into a full plan. Unknown / unreachable ids are dropped
 * (callers validate the count). Drive figures are always computed here, never
 * taken from a model.
 */
export function buildTripPlan(
  listings: Listing[],
  req: TripRequest,
  picks: Array<{ listingId: string; reason: Bilingual }>,
  meta: { source: TripPlan["source"]; title?: Bilingual; summary?: Bilingual },
): TripPlan {
  const map = byId(listings);
  const stops: TripStop[] = [];
  let at: RouteNodeId = TRIP_START;
  for (const p of picks) {
    const l = map.get(p.listingId);
    if (!l || stops.some((s) => s.listingId === l.id)) continue;
    const node = listingNode(l);
    const hop = shortestHop(at, node, req.vehicle);
    if (!hop) continue;
    stops.push({
      listingId: l.id,
      reason: p.reason,
      node,
      hop,
      listing: { title: l.title, kind: l.kind, category: l.category, town: l.town, sample: l.sample, sedanOk: l.sedanOk, priceAED: l.priceAED, priceUnit: l.priceUnit },
    });
    at = node;
  }

  const totalKm = stops.reduce((s, x) => s + x.hop.km, 0);
  const totalMinutes = stops.reduce((s, x) => s + x.hop.minutes, 0);
  const from = nodeName(TRIP_START);
  const lastNode = stops.length ? stops[stops.length - 1].node : TRIP_START;
  const lastTown = towns.find((t) => t.id === lastNode)?.name ?? nodeName(lastNode);
  const title: Bilingual = stops.every((x) => x.node === TRIP_START)
    ? { en: `Around ${from.en}`, ar: `جولة في ${from.ar}` }
    : lastNode === TRIP_START
      ? { en: `${from.en} round trip`, ar: `جولة دائرية من ${from.ar}` }
      : { en: `${from.en} to ${lastTown.en}`, ar: `من ${from.ar} إلى ${lastTown.ar}` };

  const warnings: Bilingual[] = [];
  for (const s of stops) {
    if (s.hop.needs4x4) {
      const leg = s.hop.legs.map((x) => routes.find((r) => r.id === x.id)!).find((r) => r.vehicle === "4x4")!;
      warnings.push({
        en: `${leg.name.en} (on the way to ${s.listing.title.en}) is a sand track: 4x4 only. Lower tyre pressure and drive in convoy.`,
        ar: `${leg.name.ar} (في الطريق إلى ${s.listing.title.ar}) مسار رملي: للدفع الرباعي فقط. خفّف ضغط الإطارات وسِر مع مركبة أخرى.`,
      });
    }
    if (s.hop.ferry) {
      warnings.push({
        en: "Delma is reached by the car ferry from the Jebel Al Dhanna jetty. Check the sailing times before you set off.",
        ar: "الوصول إلى دلما بعبّارة السيارات من رصيف جبل الظنة. تأكّد من مواعيد الإبحار قبل الانطلاق.",
      });
    }
  }
  if (req.vehicle === "sedan" && req.interests.includes("stargazing")) {
    warnings.push({
      en: "The darkest skies are at Tal Mor'eb, reached only by a 4x4 dune track. Switch to 4x4 to include it.",
      ar: "أصفى سماء ليلية في تل مرعب، ولا يُوصل إليه إلا بمسار كثبان للدفع الرباعي. اختر الدفع الرباعي لإضافته.",
    });
  }
  if (req.vehicle === "sedan") {
    warnings.push({ en: "Paved roads only: every stop is sedan safe.", ar: "طرق معبّدة فقط: كل المحطات مناسبة للسيارة العادية." });
  }

  const hours = Math.max(1, Math.round(totalMinutes / 30) / 2);
  return {
    source: meta.source,
    title: meta.title ?? title,
    summary: meta.summary ?? {
      en: `${stops.length} stops from the Liwa festival, about ${hours} h of driving.`,
      ar: `${stops.length} محطات انطلاقًا من مهرجان ليوا، نحو ${hours} ساعة قيادة.`,
    },
    start: TRIP_START,
    vehicle: req.vehicle,
    time: req.time,
    stops,
    totalKm,
    totalMinutes,
    warnings: dedupe(warnings),
  };
}

function dedupe(list: Bilingual[]): Bilingual[] {
  const seen = new Set<string>();
  return list.filter((w) => (seen.has(w.en) ? false : (seen.add(w.en), true)));
}

/* ========================================================= validation */

const isPair = (v: unknown): v is Bilingual =>
  typeof v === "object" && v !== null && typeof (v as Bilingual).en === "string" && typeof (v as Bilingual).ar === "string";

export function isTripRequest(v: unknown): v is TripRequest {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  if (o.vehicle !== "sedan" && o.vehicle !== "4x4") return false;
  if (!(TRIP_TIMES as readonly unknown[]).includes(o.time)) return false;
  if (!Array.isArray(o.interests) || o.interests.length > TRIP_INTERESTS.length) return false;
  if (!o.interests.every((i) => (TRIP_INTERESTS as readonly unknown[]).includes(i))) return false;
  if (o.pod !== null) {
    if (typeof o.pod !== "object" || o.pod === null) return false;
    const p = o.pod as Record<string, unknown>;
    if (typeof p.wheelchair !== "boolean" || typeof p.pavedPath !== "boolean" || typeof p.kidFriendly !== "boolean") return false;
  }
  return true;
}

/** Shape check for a plan coming back from the API. */
export function isTripPlan(v: unknown): v is TripPlan {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    (o.source === "ai" || o.source === "fallback") &&
    isPair(o.title) &&
    isPair(o.summary) &&
    typeof o.totalKm === "number" &&
    typeof o.totalMinutes === "number" &&
    Array.isArray(o.warnings) &&
    o.warnings.every(isPair) &&
    Array.isArray(o.stops) &&
    o.stops.every((s) => {
      const x = s as Record<string, unknown>;
      return typeof x.listingId === "string" && isPair(x.reason) && typeof x.hop === "object" && x.hop !== null && typeof x.listing === "object" && x.listing !== null;
    })
  );
}

/** "2 h 30 min" / "ساعتان و30 دقيقة" (compact). */
export function formatDrive(minutes: number, locale: "en" | "ar"): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round((minutes % 60) / 5) * 5;
  if (locale === "ar") return h ? `${h} س${m ? ` ${m} د` : ""}` : `${m} د`;
  return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
}
