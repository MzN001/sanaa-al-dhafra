"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDown, Check, Lock, PartyPopper, Search } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT, SPRING } from "@/lib/motion";
import { STRINGS } from "./strings";
import type { ResolvedStamp } from "./usePassport";

const RANK = { stamped: 0, unlocked: 1, locked: 2 } as const;

type Props = {
  stamps: ResolvedStamp[];
  stampedCount: number;
  onGoToStamp: (townId: ResolvedStamp["town"]["id"]) => void;
};

export function ProgressBand({ stamps, stampedCount, onGoToStamp }: Props) {
  const { t, l, fmtNumber } = useT();
  const s = useStrings(STRINGS);
  const reduced = useReducedMotion();
  const total = stamps.length;

  // Slots fill in order: stamped (oldest first), then ready, then locked.
  const ordered = useMemo(
    () =>
      [...stamps].sort((a, b) => {
        const r = RANK[a.status] - RANK[b.status];
        if (r !== 0) return r;
        if (a.status === "stamped" && a.date && b.date) return a.date.localeCompare(b.date);
        return 0;
      }),
    [stamps],
  );

  const next = stamps.find((x) => x.status === "unlocked");
  const locked = stamps.filter((x) => x.status === "locked");
  const lockedNames = locked.map((x) => l(x.town.name)).join(s.and);
  const fill = stampedCount <= 1 ? 0 : ((stampedCount - 1) / (total - 1)) * 100;
  const progressText = t("passport.progress", { count: stampedCount, total });

  const hintText = next
    ? `${t("passport.nextStamp")}: ${l(next.town.name)}. ${l(next.seed.hint)}`
    : locked.length
      ? `${s.allReadyTitle}. ${interpolate(s.allReadyBody, { towns: lockedNames })}`
      : `${s.allDoneTitle}. ${t("passport.allDone")}`;

  return (
    <Card as="section" padding="lg" aria-labelledby="passport-progress-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-ink-muted">{s.progressEyebrow}</p>
          <h2 id="passport-progress-title" className="mt-1 text-2xl font-semibold sm:text-[1.75rem]">
            <span className="sr-only">{progressText}</span>
            <span aria-hidden className="inline-flex flex-wrap items-baseline gap-x-2">
              <span className="relative inline-grid min-w-[1ch] overflow-hidden text-[2.25rem] leading-none text-terracotta sm:text-[2.75rem]">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={stampedCount}
                    className="tabular"
                    initial={{ y: "60%", opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: "-60%", opacity: 0 }}
                    transition={{ duration: 0.4, ease: EASE_OUT }}
                  >
                    {fmtNumber(stampedCount)}
                  </motion.span>
                </AnimatePresence>
              </span>
              <span>{interpolate(s.progressRest, { total: fmtNumber(total) })}</span>
            </span>
          </h2>
        </div>
        <SpeakButton text={`${progressText}. ${hintText}`} size="icon" />
      </div>

      {/* ---- six-node track ---- */}
      <div className="relative mt-8">
        <div aria-hidden className="absolute inset-x-[calc(100%/12)] top-[1.125rem] h-1 sm:top-5 -translate-y-1/2 rounded-full bg-sand-deep">
          <motion.div
            className="absolute inset-y-0 start-0 rounded-full bg-terracotta"
            initial={false}
            animate={{ width: `${fill}%` }}
            transition={reduced ? { duration: 0 } : { duration: 0.8, delay: 0.25, ease: EASE_OUT }}
          />
        </div>
        <ol aria-label={s.trackLabel} className="relative grid grid-cols-6">
          {ordered.map((item) => {
            const name = l(item.town.name);
            const label =
              item.status === "stamped"
                ? interpolate(s.nodeStamped, { town: name })
                : item.status === "unlocked"
                  ? interpolate(s.nodeReady, { town: name })
                  : interpolate(s.nodeLocked, { town: name });
            return (
              <motion.li key={item.town.id} layout transition={SPRING} className="flex min-w-0 flex-col items-center gap-2">
                <span className="sr-only">{label}</span>
                <motion.span
                  key={item.status}
                  aria-hidden
                  initial={item.status === "stamped" ? { scale: 0.6 } : false}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18, delay: 0.35 }}
                  className={cn(
                    "grid size-9 place-items-center rounded-full sm:size-10",
                    item.status === "stamped" && "bg-terracotta text-on-terracotta",
                    item.status === "unlocked" && "border-2 border-terracotta bg-card text-terracotta",
                    item.status === "locked" && "border border-line-strong bg-card text-ink-muted",
                  )}
                >
                  {item.status === "stamped" && <Check className="size-5" strokeWidth={2.6} />}
                  {item.status === "unlocked" && <span className="size-2.5 rounded-full bg-terracotta" />}
                  {item.status === "locked" && <Lock className="size-4" strokeWidth={2} />}
                </motion.span>
                <span aria-hidden className="hidden w-full truncate px-1 text-center text-xs text-ink-muted md:block">
                  {name}
                </span>
              </motion.li>
            );
          })}
        </ol>
      </div>

      {/* ---- next step ---- */}
      <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={next ? `next-${next.town.id}` : locked.length ? "all-ready" : "all-done"}
            className="min-w-0"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
          >
            {next ? (
              <>
                <p className="text-sm font-medium text-terracotta-ink">{t("passport.nextStamp")}</p>
                <p className="mt-0.5 text-lg font-semibold">{l(next.town.name)}</p>
                <p className="text-ink-muted">{l(next.seed.hint)}</p>
              </>
            ) : locked.length ? (
              <>
                <p className="text-lg font-semibold">{s.allReadyTitle}</p>
                <p className="text-ink-muted">{interpolate(s.allReadyBody, { towns: lockedNames })}</p>
              </>
            ) : (
              <p className="flex items-start gap-3">
                <PartyPopper aria-hidden className="mt-0.5 size-6 shrink-0 text-terracotta" />
                <span>
                  <span className="block text-lg font-semibold">{s.allDoneTitle}</span>
                  <span className="text-ink-muted">{t("passport.allDone")}</span>
                </span>
              </p>
            )}
          </motion.div>
        </AnimatePresence>

        {next ? (
          <Button variant="secondary" icon={ArrowDown} onClick={() => onGoToStamp(next.town.id)} className="shrink-0">
            {s.goToStamp}
          </Button>
        ) : locked.length ? (
          <Button variant="secondary" icon={Search} href="/directory" className="shrink-0">
            {s.findHost}
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
