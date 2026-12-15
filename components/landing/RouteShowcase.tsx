"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { TownId } from "@/data/aldhafra";
import { getTown } from "@/data/aldhafra";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { useStore } from "@/lib/store/client";
import type { Listing } from "@/lib/store/types";
import { RouteMap } from "./RouteMap";
import { LANDING } from "./strings";
import { buildTripPlan } from "./trip";

/** Preferred showcase stops (Liwa → Madinat Zayed → Al Marfa); falls back to the best-rated live experience in that town. */
const SHOWCASE: Array<{ id: string; town: TownId }> = [
  { id: "liwa-camel-farm", town: "liwa" },
  { id: "mz-date-farm", town: "madinat-zayed" },
  { id: "marfa-mangrove-kayak", town: "al-marfa" },
];

function pickFor(listings: Listing[], want: { id: string; town: TownId }, used: Set<string>): Listing | undefined {
  const live = listings.filter((l) => l.status === "live" && !used.has(l.id) && l.sedanOk);
  return (
    live.find((l) => l.id === want.id) ??
    live.filter((l) => l.town === want.town && l.kind === "experience").sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0]
  );
}

/**
 * Example route card (map + numbered stops), built from live listings.
 * Used beside the trip planner on /plan/. Renders nothing when the store has
 * no suitable stops, so it never shows an empty map.
 */
export function RouteShowcase({ className }: { className?: string }) {
  const s = useStrings(LANDING);
  const { l } = useT();
  const { listings, ready } = useStore();

  const plan = useMemo(() => {
    const used = new Set<string>();
    const picks = SHOWCASE.map((w) => {
      const x = pickFor(listings, w, used);
      if (x) used.add(x.id);
      return x;
    }).filter((x): x is Listing => !!x);
    return buildTripPlan(
      listings,
      { vehicle: "sedan", time: "1d", interests: [], pod: null },
      picks.map((x) => ({ listingId: x.id, reason: x.title })),
      { source: "ai" },
    );
  }, [listings]);

  if (ready && plan.stops.length === 0) return null;

  return (
    <div className={cn("rounded-panel border-[1.5px] border-accent/45 bg-card p-4 shadow-card sm:p-5", className)}>
      <p className="eyebrow text-accent-ink">{s.showcaseRoute}</p>
      <p className="mt-1 font-display text-[1.125rem] leading-snug font-medium">{s.showcaseRouteTitle}</p>
      <div className="hairline relative mt-3 aspect-[16/9] overflow-hidden rounded-lg">
        {plan.stops.length ? <RouteMap start={plan.start} stops={plan.stops} ratio={16 / 9} delay={0.2} className="absolute inset-0" title={s.mapLabel} /> : null}
      </div>
      <ol className="mt-3 flex flex-col gap-2">
        {!ready
          ? [0, 1, 2].map((i) => <Skeleton key={i} className="h-5" />)
          : plan.stops.map((st, i) => (
              <li key={st.listingId} className="flex min-w-0 items-start gap-2 text-[0.875rem] leading-tight">
                <span aria-hidden className="tabular mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-ink text-[0.6875rem] font-medium text-cream">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[0.75rem] text-ink-subtle">
                    {s.step} {i + 1}: {l(getTown(st.listing.town).name)}
                  </span>
                  <Link href={`/marketplace/?l=${encodeURIComponent(st.listingId)}`} className="link-quiet inline-flex min-h-8 max-w-full items-center truncate font-medium text-ink">
                    <span className="truncate">{l(st.listing.title)}</span>
                  </Link>
                </span>
              </li>
            ))}
      </ol>
      <p className="mt-3 text-[0.8125rem] leading-snug text-ink-muted">{s.planAsideNote}</p>
    </div>
  );
}
