"use client";

import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, Languages, MessageCircle, Mic, Star } from "lucide-react";
import { EASE_OUT } from "@/lib/motion";
import Link from "next/link";
import { useMemo } from "react";
import { getTown } from "@/data/aldhafra";
import { SampleTag } from "@/components/market/Tags";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { resolvePhotoUrl, useStore } from "@/lib/store/client";
import { QuietPanel } from "./QuietPanel";
import { LANDING } from "./strings";

const HOST_PREF = "marfa-mangrove-kayak";

/**
 * Hero visual: the photo with two green-outlined cards.
 *   bottom-end — "Example" listing preview: a spoken sentence becomes a
 *                bilingual listing (a mock, clearly labelled; not a real seller)
 *   top-end    — a real local host from the store
 * The offsets (pe-[26%], pt-24, pb-52) keep most of the photo uncovered.
 */
export function HeroShowcase() {
  const s = useStrings(LANDING);
  const { l, fmtAED } = useT();
  const { listings, ready } = useStore();
  const reduced = useReducedMotion();

  const host = useMemo(
    () =>
      listings.find((x) => x.id === HOST_PREF && x.status === "live") ??
      listings.filter((x) => x.status === "live" && x.kind === "experience" && (typeof x.rating === "number" || !!x.directory)).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))[0],
    [listings],
  );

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

      {/* Example listing preview (mock) */}
      <motion.figure
        {...enter(0.15)}
        aria-label={s.exampleLabel}
        className="relative z-10 mx-3 -mt-14 rounded-2xl border-[1.5px] border-accent/45 bg-card p-3.5 shadow-float sm:absolute sm:end-0 sm:bottom-0 sm:mx-0 sm:mt-0 sm:w-[min(62%,16.5rem)]"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-muted">
            <Mic aria-hidden className="size-3.5 text-accent" />
            {s.exampleYouSay}
          </span>
          <span className="inline-flex h-5 items-center rounded-full border border-line-strong px-2 text-[0.625rem] font-semibold tracking-wide text-ink-muted uppercase">
            {s.exampleTag}
          </span>
        </div>
        <blockquote lang="ar" dir="rtl" className="mt-1.5 rounded-xl bg-cream-deep px-3 py-2 text-[0.875rem] leading-snug text-ink">
          {s.exampleSpoken}
        </blockquote>

        <p className="mt-2 flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-muted">
          <ArrowDown aria-hidden className="size-3.5 text-accent" />
          {s.exampleWrites}
          <Languages aria-hidden className="ms-auto size-3.5 text-ink-subtle" />
        </p>
        <div className="mt-1.5 flex flex-col gap-1 rounded-xl border border-line px-3 py-2">
          <p lang="ar" dir="rtl" className="text-[0.875rem] leading-snug font-medium text-ink">
            {s.exampleTitleAr}
          </p>
          <p lang="en" dir="ltr" className="text-[0.8125rem] leading-snug text-ink-muted">
            {s.exampleTitleEn}
          </p>
        </div>
        <figcaption className="mt-2 flex items-center gap-1.5 text-[0.75rem] font-medium text-accent-ink">
          <MessageCircle aria-hidden className="size-3.5" />
          {s.exampleWhatsApp}
        </figcaption>
      </motion.figure>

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
