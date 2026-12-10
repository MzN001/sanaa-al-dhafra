"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CalendarCheck, PackagePlus, ShoppingBag, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { SampleTag } from "@/components/market/Tags";
import { getTown } from "@/data/aldhafra";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import type { FeedEntry } from "./model";
import { IMPACT_STRINGS } from "./strings";

const ICONS = { listing: PackagePlus, order: ShoppingBag, booking: CalendarCheck, registration: UserPlus } as const;

/** "now" that advances every 30 s, so relative times stay true. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function useRelativeTime() {
  const { locale } = useT();
  const now = useNow();
  const rtf = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-AE-u-nu-latn" : "en", { numeric: "auto", style: "short" });
  return (iso: string) => {
    const sec = Math.round((new Date(iso).getTime() - now) / 1000);
    const abs = Math.abs(sec);
    if (abs < 45) return rtf.format(0, "second");
    if (abs < 3600) return rtf.format(Math.round(sec / 60), "minute");
    if (abs < 86400) return rtf.format(Math.round(sec / 3600), "hour");
    if (abs < 86400 * 30) return rtf.format(Math.round(sec / 86400), "day");
    return rtf.format(Math.round(sec / (86400 * 30)), "month");
  };
}

/**
 * Anonymised live feed: listing titles and seller business names only —
 * never buyer names or phone numbers (FeedEntry carries none). New entries
 * slide in at the top; sample entries carry the dashed "Sample" tag.
 */
export function ActivityFeed({ items, compact = false }: { items: FeedEntry[]; compact?: boolean }) {
  const { l, fmtAED, fmtDate } = useT();
  const s = useStrings(IMPACT_STRINGS);
  const reduced = useReducedMotion();
  const rel = useRelativeTime();

  const typeLabel = { listing: s.feedListing, order: s.feedOrder, booking: s.feedBooking, registration: s.feedRegistration };

  if (items.length === 0) {
    return <p className="rounded-xl border border-dashed border-line-strong px-5 py-8 text-center text-ink-muted">{s.feedEmpty}</p>;
  }

  return (
    <ol className="flex flex-col">
      <AnimatePresence initial={false}>
        {items.map((f) => {
          const Icon = ICONS[f.type];
          return (
            <motion.li
              key={f.id}
              layout={!reduced}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
              className="flex gap-3.5 border-b border-line py-3.5 last:border-b-0"
            >
              <span
                aria-hidden
                className={cn(
                  "mt-0.5 grid size-9 shrink-0 place-items-center rounded-full",
                  f.sample ? "border border-dashed border-ink-subtle text-ink-muted" : "bg-accent text-on-accent",
                )}
              >
                <Icon className="size-[1.125rem]" strokeWidth={2} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
                  <span className="font-medium text-ink">{typeLabel[f.type]}</span>
                  <span>{interpolate(s.feedIn, { town: l(getTown(f.town).name) })}</span>
                  {f.sample && <SampleTag />}
                </p>
                <p className={cn("mt-0.5 leading-snug", compact ? "truncate" : "line-clamp-2")}>{l(f.label)}</p>
              </div>
              <div className="shrink-0 text-end">
                {typeof f.amountAED === "number" && <p className="font-semibold tabular">{fmtAED(f.amountAED)}</p>}
                <p className="text-sm text-ink-subtle">
                  <time dateTime={f.at} title={fmtDate(f.at, { dateStyle: "medium", timeStyle: "short" })}>
                    {rel(f.at)}
                  </time>
                </p>
              </div>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ol>
  );
}
