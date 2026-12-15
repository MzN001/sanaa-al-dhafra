"use client";

import { motion, useReducedMotion } from "motion/react";
import { Star } from "lucide-react";
import { EASE_OUT } from "@/lib/motion";
import Link from "next/link";
import { useMemo } from "react";
import type { TownId } from "@/data/aldhafra";
import { getTown } from "@/data/aldhafra";
import { SampleTag } from "@/components/market/Tags";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { resolvePhotoUrl, useStore } from "@/lib/store/client";
import type { Listing } from "@/lib/store/types";
import { QuietPanel } from "./QuietPanel";
import { RouteMap } from "./RouteMap";
import { LANDING } from "./strings";
import { buildTripPlan } from "./trip";

/** Preferred showcase stops (Liwa → Madinat Zayed → Al Marfa); falls back to the best-rated live experience in that town. */
const SHOWCASE: Array<{ id: string; town: TownId }> = [
  { id: "liwa-camel-farm", town: "liwa" },
  { id: "mz-date-farm", town: "madinat-zayed" },
  { id: "marfa-mangrove-kayak", town: "al-marfa" },
];
const HOST_PREF = "marfa-mangrove-kayak";

function pickFor(listings: Listing[], want: { id: string; town: TownId }, used: Set<string>): Listing | undefined {
  const live = listings.filter((l) => l.status === "live" && !used.has(l.id) && l.sedanOk);
  return (
    live.find((l) => l.id === want.id) ??
    live.filter((l) => l.town === want.town && l.kind === "experience").sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0]
  );
}

export function HeroShowcase() {
  const s = useStrings(LANDING);
  const { l, fmtAED } = useT();
  const { listings, ready } = useStore();
  const reduced = useReducedMotion();

  const { plan, host } = useMemo(() => {
    const used = new Set<string>();
    const picks = SHOWCASE.map((w) => {
      const x = pickFor(listings, w, used);
      if (x) used.add(x.id);
      return x;
    }).filter((x): x is Listing => !!x);
    const p = buildTripPlan(
      listings,
      { vehicle: "sedan", time: "1d", interests: [], pod: null },
      picks.map((x) => ({ listingId: x.id, reason: x.title })),
      { source: "ai" },
    );
    const h =
      listings.find((x) => x.id === HOST_PREF && x.status === "live") ??
      listings.filter((x) => x.status === "live" && x.kind === "experience" && (typeof x.rating === "number" || !!x.directory)).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0];
    return { plan: p, host: h };
  }, [listings]);

  /** One short entrance per card: fade + small rise. No loops. */
  const enter = (delay: number) =>
    reduced ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease: EASE_OUT } };

  return (
    <div className="relative pt-12 sm:pe-[26%] sm:pt-24 sm:pb-52">
      {/* Scene */}
      <div className="relative aspect-[5/4] overflow-hidden rounded-panel border-[1.5px] border-accent/45 bg-cream-deep shadow-float sm:aspect-square">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/hero-drive.webp" alt={s.sceneLabel} width={1600} height={1600} fetchPriority="high" decoding="async" className="absolute inset-0 size-full object-cover object-[30%_60%]" />
      </div>

      {/* Route card */}
      <motion.div
        {...enter(0.15)}
        className="relative z-10 mx-3 -mt-14 rounded-2xl border-[1.5px] border-accent/45 bg-card p-3.5 shadow-float sm:absolute sm:end-0 sm:bottom-0 sm:mx-0 sm:mt-0 sm:w-[min(58%,15.5rem)]"
      >
        <p className="font-display text-[1rem] leading-snug font-medium">
          {s.showcaseRoute}:
          <br />
          {s.showcaseRouteTitle}
        </p>
        <div className="hairline relative mt-2.5 aspect-[16/9] overflow-hidden rounded-lg">
          {plan.stops.length ? <RouteMap start={plan.start} stops={plan.stops} ratio={16 / 9} delay={0.2} className="absolute inset-0" title={s.mapLabel} /> : null}
        </div>
        <ol className="mt-2.5 flex flex-col gap-1.5">
          {!ready
            ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-5" />)
            : plan.stops.map((st, i) => (
                <li key={st.listingId} className="flex min-w-0 items-start gap-2 text-[0.8125rem] leading-tight">
                  <span aria-hidden className="tabular mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ink text-[0.6875rem] font-medium text-cream">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.6875rem] text-ink-subtle">
                      {s.step} {i + 1}: {l(getTown(st.listing.town).name)}
                    </span>
                    <Link href={`/marketplace/?l=${encodeURIComponent(st.listingId)}`} className="link-quiet block truncate font-medium text-ink">
                      {l(st.listing.title)}
                    </Link>
                  </span>
                </li>
              ))}
        </ol>
      </motion.div>

      {/* Host card */}
      {host && (
        <motion.div
          {...enter(0.25)}
          className={cn(
            "absolute end-3 top-0 z-10 w-40 overflow-hidden rounded-2xl border-[1.5px] border-accent/45 bg-card shadow-float sm:-end-4 sm:w-40",
          )}
        >
          <div className="relative aspect-[2/1] bg-cream-deep">
            {host.photos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resolvePhotoUrl(host.photos[0])} alt="" className="size-full object-cover" />
            ) : (
              <QuietPanel />
            )}
          </div>
          <div className="p-2.5">
            {!ready ? (
              <Skeleton className="h-9" />
            ) : (
              <>
                <div className="flex items-center justify-between gap-1">
                  <p className="text-[0.6875rem] text-ink-muted">{s.localHost}</p>
                  {host.sample && <SampleTag className="!h-5 !px-1.5 !text-[0.5625rem]" />}
                </div>
                <Link href={`/marketplace/?l=${encodeURIComponent(host.id)}`} className="link-quiet mt-0.5 line-clamp-2 text-[0.8125rem] leading-snug font-medium text-ink">
                  {l(host.title)}
                </Link>
                <p className="tabular mt-0.5 flex items-center gap-1 text-[0.75rem] text-ink-muted">
                  {typeof host.rating === "number" && (
                    <>
                      <span className="font-medium text-ink">{host.rating.toFixed(1)}</span>
                      <Star aria-hidden className="size-3 fill-accent text-accent" />
                      <span aria-hidden>·</span>
                    </>
                  )}
                  <span className="font-medium text-ink">{host.directory ? l(getTown(host.town).name) : fmtAED(host.priceAED)}</span>
                </p>
              </>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}

