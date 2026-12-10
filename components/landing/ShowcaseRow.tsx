"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { ListingCard } from "@/components/market/ListingCard";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { SkeletonCard } from "@/components/ui/Skeleton";
import { useStrings } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useListings, useStore } from "@/lib/store/client";
import type { Listing } from "@/lib/store/types";
import { LANDING } from "./strings";
import { VoicePreview } from "./VoicePreview";

/** Best product, best experience, then the next best in a third town: a mix across kinds and places. */
function pickFeatured(list: Listing[]): Listing[] {
  const pool = list.filter((l) => !/^\s*test\b/i.test(l.title.en)).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.views - a.views);
  const out: Listing[] = [];
  const take = (pred: (l: Listing) => boolean) => {
    const x = pool.find((l) => !out.includes(l) && !out.some((o) => o.town === l.town) && pred(l));
    if (x) out.push(x);
  };
  take((l) => l.kind === "experience");
  take((l) => l.kind === "product");
  take(() => true);
  for (const l of pool) if (out.length < 3 && !out.includes(l)) out.push(l);
  return out.slice(0, 3);
}

export function ShowcaseRow() {
  const s = useStrings(LANDING);
  const router = useRouter();
  const { ready } = useStore();
  const { podFilter, podNeeds } = usePrefs();
  const live = useListings({ pod: podFilter ? podNeeds : null });
  const featured = useMemo(() => pickFeatured(live), [live]);

  return (
    <section aria-labelledby="featured-title" className="mx-auto grid w-full max-w-[var(--content-max)] gap-6 px-5 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-8 lg:px-10 lg:pb-20">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-accent-ink">{s.featuredEyebrow}</p>
            <h2 id="featured-title" className="mt-1.5 text-[clamp(1.5rem,2.6vw,2rem)] font-medium">
              {s.featuredTitle}
            </h2>
          </div>
          <Link href="/marketplace/" className="link inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-medium">
            {s.seeAll}
            <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
          </Link>
        </div>
        {!ready ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <SkeletonCard key={i} media />
            ))}
          </div>
        ) : (
          <Stagger inView className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
            {featured.map((l) => (
              <StaggerItem key={l.id} className="w-[72%] shrink-0 snap-start sm:w-auto">
                <ListingCard listing={l} variant="compact" headingLevel="h3" onSelect={(x) => router.push(`/marketplace/?l=${encodeURIComponent(x.id)}`)} className="h-full" />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </div>
      <div className="min-w-0">
        <VoicePreview />
      </div>
    </section>
  );
}
