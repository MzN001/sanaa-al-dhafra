"use client";

import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { EVENT_PHOTOS, EVENTS } from "@/data/events";
import type { RegionEvent } from "@/data/events";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";

type Phase = "now" | "upcoming" | "ended" | null;
const ORDER: Record<string, number> = { now: 0, upcoming: 1, none: 2, ended: 3 };

function phaseOf(e: RegionEvent, today: string): Phase {
  if (!e.edition) return null;
  if (today < e.edition.start) return "upcoming";
  if (today > e.edition.end) return "ended";
  return "now";
}

/**
 * Phones and tablets only (hidden from 1024px): a second snap row under the
 * Explore listings, same card size, one slim card per festival. Each card
 * opens the Events page. Order: on now, coming up, undated, ended.
 */
export function EventsRow({ className }: { className?: string }) {
  const { l, locale, fmtDate, fmtNumber } = useT();
  const ar = locale === "ar";
  const today = new Date().toISOString().slice(0, 10);
  const items = useMemo(
    () =>
      EVENTS.map((e) => ({ e, phase: phaseOf(e, today) })).sort((a, b) => {
        const byPhase = ORDER[a.phase ?? "none"] - ORDER[b.phase ?? "none"];
        if (byPhase) return byPhase;
        const x = a.e.edition?.start ?? "";
        const y = b.e.edition?.start ?? "";
        return a.phase === "ended" ? y.localeCompare(x) : x.localeCompare(y);
      }),
    [today],
  );
  const day = (d: string) => fmtDate(`${d}T12:00:00Z`, { day: "numeric", month: "short", year: "numeric" });
  const phaseLabel = (p: Phase) => (p === "now" ? (ar ? "الآن" : "On now") : p === "upcoming" ? (ar ? "قريباً" : "Coming up") : p === "ended" ? (ar ? "انتهت" : "Ended") : null);

  return (
    <section aria-labelledby="explore-events-title" className={cn("flex min-w-0 flex-col gap-3 lg:hidden", className)}>
      <header className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 id="explore-events-title" className="text-base font-semibold">
            {ar ? "الفعاليات" : "Events"}
          </h2>
          <p className="text-[0.8125rem] text-ink-muted">
            <span className="font-medium text-ink">{ar ? `${fmtNumber(items.length)} فعالية` : `${items.length} events`}</span>
          </p>
        </div>
        <Link href="/events/" className="link inline-flex min-h-11 items-center gap-1.5 text-[0.875rem] font-medium">
          {ar ? "كل الفعاليات" : "All events"}
          <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      </header>
      <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pt-1 pb-4 sm:-mx-8 sm:scroll-px-8 sm:px-8">
        {items.map(({ e, phase }) => (
          <li key={e.id} className="flex w-[min(21rem,84vw)] shrink-0 snap-start">
            <Link href="/events/" className="flex w-full items-stretch gap-4 rounded-card border border-line bg-card p-3 shadow-card">
              <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-cream-deep sm:size-28">
                {EVENT_PHOTOS[e.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/photos/events/${e.id}.jpg`} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                ) : (
                  <span aria-hidden className="grid size-full place-items-center text-ink-subtle">
                    <CalendarDays className="size-7" />
                  </span>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                {phaseLabel(phase) && (
                  <span
                    className={cn(
                      "inline-flex h-6 w-fit items-center gap-1.5 rounded-full px-2.5 text-[0.6875rem] font-semibold tracking-[0.04em] uppercase",
                      phase === "now" ? "bg-[var(--brand)] text-[var(--on-brand)]" : phase === "upcoming" ? "bg-accent text-on-accent" : "border border-line text-ink-muted",
                    )}
                  >
                    {phase === "now" && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
                    {phaseLabel(phase)}
                  </span>
                )}
                <h3 className="line-clamp-2 text-[1rem] leading-snug font-medium text-ink">{l(e.name)}</h3>
                <p className="flex items-start gap-1.5 text-[0.8125rem] leading-snug text-ink-muted">
                  <CalendarDays aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                  <span className="line-clamp-1">{e.edition ? `${day(e.edition.start)} – ${day(e.edition.end)}` : l(e.season)}</span>
                </p>
                <p className="flex items-start gap-1.5 text-[0.8125rem] leading-snug text-ink-muted">
                  <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                  <span className="line-clamp-1">{l(e.place)}</span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
