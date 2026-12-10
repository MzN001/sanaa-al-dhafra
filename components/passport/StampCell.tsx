"use client";

import { motion, useReducedMotion } from "motion/react";
import { CircleCheck, Lock, Stamp } from "lucide-react";
import { useId, useState } from "react";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { DashedRing, GhostMotif, InkStamp, STAMP_STYLE, toneClass } from "./StampArt";
import { STRINGS } from "./strings";
import type { ResolvedStamp } from "./usePassport";

/** Seconds from tap to the moment the stamp "hits" the page. */
const IMPACT = 0.34;

type Props = {
  item: ResolvedStamp;
  /** True only for the cell that was just stamped (plays the reveal). */
  justStamped: boolean;
  onStamp: () => void;
  /** Title of the booked listing when the stamp came from a marketplace booking. */
  bookedTitle?: string;
};

export function StampCell({ item, justStamped, onStamp, bookedTitle }: Props) {
  const { t, l, fmtDate, locale } = useT();
  const s = useStrings(STRINGS);
  const { highContrast } = usePrefs();
  const reduced = useReducedMotion();
  const nameId = useId();
  const { town, status, seed, date } = item;
  const style = STAMP_STYLE[town.id];
  const townName = l(town.name);
  const otherName = locale === "ar" ? town.name.en : town.name.ar;

  // Freeze "play the reveal" at mount, so later prop changes never replay it.
  // (The parent keys this cell by town + status, so it remounts on stamping.)
  const [play] = useState(justStamped && status === "stamped");
  const animateReveal = play && !reduced;

  const dateText = date ? t("passport.stampedOn", { date: fmtDate(date) }) : "";
  const speech =
    status === "stamped"
      ? `${townName}. ${dateText}`
      : status === "unlocked"
        ? `${townName}. ${t("passport.unlocked")}. ${l(seed.hint)}`
        : `${townName}. ${t("passport.locked")}. ${l(seed.hint)}`;

  return (
    <article
      id={`stamp-${town.id}`}
      tabIndex={-1}
      aria-labelledby={nameId}
      className={cn(
        "relative flex h-full flex-col items-center overflow-hidden rounded-card border p-4 text-center sm:p-6",
        status === "locked" ? "border-line bg-sand-deep/50" : "border-line bg-card shadow-card",
      )}
    >
      {/* soft flash at the moment of impact */}
      {animateReveal && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-terracotta-soft"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.85, 0] }}
          transition={{ duration: 0.9, delay: IMPACT - 0.04, times: [0, 0.18, 1], ease: "easeOut" }}
        />
      )}

      <div className="relative flex w-full flex-1 flex-col items-center gap-4">
        {/* ---- stamp area ---- */}
        <div className="relative aspect-square w-full max-w-[9.5rem]">
          {status === "stamped" && (
            <>
              {animateReveal && (
                <motion.span
                  aria-hidden
                  className={cn("pointer-events-none absolute inset-0 rounded-full border-2", style.tone === "terracotta" ? "border-terracotta" : "border-emerald")}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: [0.85, 1.45], opacity: [0.55, 0] }}
                  transition={{ duration: 0.7, delay: IMPACT, ease: EASE_OUT }}
                />
              )}
              <motion.div
                className={cn("size-full", toneClass(style.tone))}
                initial={play ? { opacity: 0, scaleX: 1.8, scaleY: 1.8, rotate: style.angle - 24 } : false}
                animate={
                  play
                    ? {
                        opacity: [0, 1, 1, 1],
                        scaleX: [1.8, 1.08, 0.98, 1],
                        scaleY: [1.8, 0.86, 1.04, 1],
                        rotate: [style.angle - 24, style.angle + 5, style.angle - 1.5, style.angle],
                      }
                    : { opacity: 1, rotate: style.angle }
                }
                transition={play ? { duration: 0.62, times: [0, 0.55, 0.78, 1], ease: "easeOut" } : { duration: 0 }}
              >
                <InkStamp town={town.id} name={town.name} plain={highContrast} className="size-full" />
              </motion.div>
              <span className="sr-only">{interpolate(s.stampArtLabel, { town: townName })}</span>
            </>
          )}

          {status === "unlocked" && (
            <>
              <motion.div
                className="absolute inset-0 text-terracotta"
                animate={reduced ? undefined : { rotate: 360 }}
                transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
              >
                <DashedRing className="size-full" />
              </motion.div>
              <GhostMotif town={town.id} className={cn("absolute inset-0 size-full", toneClass(style.tone))} />
              <span className="sr-only">{interpolate(s.readyArtLabel, { town: townName })}</span>
            </>
          )}

          {status === "locked" && (
            <div className="grid size-full place-items-center rounded-full border-2 border-line-strong text-ink-muted">
              <Lock aria-hidden className="size-8" strokeWidth={1.8} />
              <span className="sr-only">{interpolate(s.lockedArtLabel, { town: townName })}</span>
            </div>
          )}
        </div>

        {/* ---- name ---- */}
        <div className="flex flex-col items-center gap-0.5">
          <h3 id={nameId} className="text-lg font-semibold leading-snug">
            {townName}
          </h3>
          <span lang={locale === "ar" ? "en" : "ar"} className="text-sm text-ink-muted">
            {otherName}
          </span>
        </div>

        {/* ---- state footer ---- */}
        <div className="mt-auto flex w-full flex-col items-center gap-3">
          {status === "stamped" && (
            <motion.p
              className="inline-flex flex-wrap items-center justify-center gap-1.5 text-sm font-medium text-ink"
              initial={play ? { opacity: 0, y: 6 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: play ? IMPACT + 0.4 : 0, ease: EASE_OUT }}
            >
              <CircleCheck aria-hidden className="size-4 shrink-0 text-emerald" strokeWidth={2.2} />
              <span>{dateText}</span>
            </motion.p>
          )}
          {status === "stamped" && item.bookingId && (
            <p className="flex flex-col items-center gap-0.5 text-[0.8125rem] text-ink-muted">
              <span className="eyebrow !text-[0.625rem] text-accent-ink">{s.fromBooking}</span>
              {bookedTitle && <span className="line-clamp-2 text-ink">{bookedTitle}</span>}
            </p>
          )}

          {status === "unlocked" && (
            <button
              type="button"
              id={`stamp-btn-${town.id}`}
              onClick={onStamp}
              aria-label={t("passport.stampAction", { town: townName })}
              className={cn(
                "inline-flex min-h-11 w-full flex-wrap items-center justify-center gap-2 rounded-full px-4 py-1.5 text-[0.9375rem] font-medium leading-tight",
                "bg-terracotta text-on-terracotta transition-[filter,transform] duration-200 hover:brightness-[0.94] active:scale-[0.97]",
              )}
            >
              <Stamp aria-hidden className="size-5 shrink-0" strokeWidth={2} />
              <span>{t("passport.tapToStamp")}</span>
            </button>
          )}

          {status === "locked" && (
            <>
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted">
                <Lock aria-hidden className="size-4 shrink-0" strokeWidth={2.2} />
                {t("passport.locked")}
              </p>
              <p className="text-sm text-ink-muted">{l(seed.hint)}</p>
            </>
          )}

          <SpeakButton text={speech} size="icon" />
        </div>
      </div>
    </article>
  );
}
