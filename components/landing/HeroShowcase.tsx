"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Accessibility, ArrowDown, CalendarCheck, Car, Languages, MapPin, MessageCircle, Mic, Route, Search, ShoppingBag, Stamp, Star, SunMedium, Ticket } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EASE_OUT } from "@/lib/motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { getTown } from "@/data/aldhafra";
import { SampleTag } from "@/components/market/Tags";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { resolvePhotoUrl, useStore } from "@/lib/store/client";
import { QuietPanel } from "./QuietPanel";
import { LANDING } from "./strings";

/** How long each marketplace listing stays on the small top card. */
const HOST_MS = 2500;

/** How long each feature stays on the hero card. */
const SHOWCASE_MS = 5000;
/** Icons for each showcase slide: who acts, what happens, what you get. */
const SHOWCASE_ICONS: Record<string, { top: LucideIcon; mid: LucideIcon; foot: LucideIcon }> = {
  voice: { top: Mic, mid: Languages, foot: MessageCircle },
  plan: { top: Car, mid: Route, foot: MapPin },
  market: { top: Search, mid: ShoppingBag, foot: CalendarCheck },
  comfort: { top: SunMedium, mid: Languages, foot: Accessibility },
  passport: { top: MapPin, mid: Stamp, foot: Ticket },
};

/**
 * Hero visual: a short looping scene clip with two green-outlined cards.
 *   bottom-end — feature showcase: labelled examples of what the site does,
 *                cycling every 5 seconds (mocks, clearly labelled; not real sellers)
 *   top-end    — live marketplace listings with a photo, every one in turn, 2.5 seconds each
 * The offsets (pe-[26%], pt-24, pb-52) keep most of the scene uncovered. On phones the
 * cards only touch its corners: the top card overlaps ~40px, the showcase ~32px.
 */
export function HeroShowcase() {
  const s = useStrings(LANDING);
  const { l, fmtAED } = useT();
  const { listings, ready } = useStore();
  const reduced = useReducedMotion();

  // Play the scene clip only while it is on screen (and never under reduced motion).
  const scene = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = scene.current;
    if (!v || reduced) return;
    v.defaultPlaybackRate = v.playbackRate = 1.5;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void v.play().catch(() => {});
      else v.pause();
    }, { threshold: 0.15 });
    io.observe(v);
    return () => io.disconnect();
  }, [reduced]);

  const slides = s.showcase;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const slide = slides[index % slides.length];
  const Icons = SHOWCASE_ICONS[slide.id] ?? SHOWCASE_ICONS.voice;
  // Moves on every 5 seconds. Stops while the pointer or keyboard focus is on the card,
  // and for visitors who asked for reduced motion (the dots still work).
  useEffect(() => {
    if (paused || reduced) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), SHOWCASE_MS);
    return () => window.clearTimeout(t);
  }, [index, paused, reduced, slides.length]);

  // Live listings with a photo, newest first as the store gives them: real sellers
  // and the real directory businesses, products and experiences alike.
  const hosts = useMemo(() => listings.filter((x) => x.status === "live" && !!x.photos[0]), [listings]);
  const [hostIndex, setHostIndex] = useState(0);
  const [hostPaused, setHostPaused] = useState(false);
  const host = hosts.length ? hosts[hostIndex % hosts.length] : undefined;
  useEffect(() => {
    if (hostPaused || reduced || hosts.length < 2) return;
    const t = window.setTimeout(() => setHostIndex((i) => (i + 1) % hosts.length), HOST_MS);
    return () => window.clearTimeout(t);
  }, [hostIndex, hostPaused, reduced, hosts.length]);

  /** One short entrance per card: fade + small rise. No loops. */
  const enter = (delay: number) =>
    reduced ? {} : { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.5, delay, ease: EASE_OUT } };

  return (
    <div className="relative pt-32 sm:pe-[26%] sm:pt-24 sm:pb-52">
      {/* Scene */}
      <div className="relative aspect-square overflow-hidden rounded-panel border-[1.5px] border-accent/45 bg-cream-deep shadow-float">
        {/* A short silent loop (720×720, under 0.5 MB). The poster shows first and stays for
            visitors who asked for reduced motion; the clip pauses whenever it is off screen. */}
        <video
          ref={scene}
          poster="/photos/hero-camp-poster.webp?v=3"
          aria-label={s.sceneLabel}
          width={720}
          height={720}
          muted
          loop
          playsInline
          preload="metadata"
          disablePictureInPicture
          className="absolute inset-0 size-full object-cover"
        >
          <source src="/video/hero-camp.mp4?v=3" type="video/mp4" />
        </video>
      </div>

      {/* Feature showcase: labelled examples of what the site does, one every 5 seconds */}
      <motion.figure
        {...enter(0.15)}
        role="group"
        aria-roledescription="carousel"
        aria-label={s.showcaseLabel}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="relative z-10 mx-3 -mt-8 rounded-2xl border-[1.5px] border-accent/45 bg-card p-3.5 shadow-float sm:absolute sm:end-0 sm:bottom-0 sm:mx-0 sm:mt-0 sm:w-[min(62%,16.5rem)]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={slide.id}
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: reduced ? 0 : 0.28, ease: EASE_OUT }}
            className="flex min-h-[12.25rem] flex-col"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-muted">
                <Icons.top aria-hidden className="size-3.5 text-accent" />
                {slide.top}
              </span>
              <span className="inline-flex h-5 items-center rounded-full border border-line-strong px-2 text-[0.625rem] font-semibold tracking-wide text-ink-muted uppercase">
                {s.exampleTag}
              </span>
            </div>
            <blockquote dir={slide.inputRtl ? "rtl" : "ltr"} lang={slide.inputRtl ? "ar" : "en"} className="mt-1.5 rounded-xl bg-cream-deep px-3 py-2 text-[0.875rem] leading-snug text-ink">
              {slide.input}
            </blockquote>

            <p className="mt-2 flex items-center gap-1.5 text-[0.75rem] font-medium text-ink-muted">
              <ArrowDown aria-hidden className="size-3.5 text-accent" />
              {slide.mid}
              <Icons.mid aria-hidden className="ms-auto size-3.5 text-ink-subtle" />
            </p>
            <div className="mt-1.5 flex flex-col gap-1 rounded-xl border border-line px-3 py-2">
              <p dir={slide.outARtl ? "rtl" : "ltr"} className="text-[0.875rem] leading-snug font-medium text-ink">
                {slide.outA}
              </p>
              <p className="text-[0.8125rem] leading-snug text-ink-muted">{slide.outB}</p>
            </div>
            <figcaption className="mt-auto flex items-center gap-1.5 pt-2 text-[0.75rem] font-medium text-accent-ink">
              <Icons.foot aria-hidden className="size-3.5 shrink-0" />
              {slide.foot}
            </figcaption>
          </motion.div>
        </AnimatePresence>

        {/* Dots: which feature is showing; tap to jump */}
        <div className="mt-2.5 flex items-center justify-center gap-1">
          {slides.map((x, i) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${s.showcaseGoTo} ${i + 1}: ${x.mid}`}
              aria-current={i === index ? "true" : undefined}
              className="grid size-6 place-items-center rounded-full"
            >
              <span className={cn("block h-1.5 rounded-full transition-all duration-300", i === index ? "w-5 bg-accent" : "w-1.5 bg-line-strong")} />
            </button>
          ))}
        </div>
      </motion.figure>

      {/* Host card */}
      {host && (
        <motion.div
          {...enter(0.25)}
          role="group"
          aria-label={s.fromMarket}
          onMouseEnter={() => setHostPaused(true)}
          onMouseLeave={() => setHostPaused(false)}
          onFocus={() => setHostPaused(true)}
          onBlur={() => setHostPaused(false)}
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
                  <p className="text-[0.6875rem] text-ink-muted">{host.kind === "experience" ? s.localHost : s.localSeller}</p>
                  {host.sample && <SampleTag className="!h-5 !px-1.5 !text-[0.5625rem]" />}
                </div>
                <Link href={`/marketplace/?l=${encodeURIComponent(host.id)}`} className="link-quiet mt-0.5 line-clamp-2 min-h-[2.25rem] text-[0.8125rem] leading-snug font-medium text-ink">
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
