"use client";

import { Accessibility, ALargeSmall, ArrowRight, CalendarDays, Map as MapIcon, SunMedium, Volume2, X } from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { POD_ICONS, POD_KEYS } from "@/components/hosts/PodBadges";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { cancelSpeech } from "@/lib/speech";
import { useListings } from "@/lib/store/client";

/**
 * Accessibility bar — a tab fixed to the LEFT edge of every page (both
 * languages). The visitor opens and closes it; it starts closed and takes no
 * space in the page. No animation: it appears and disappears at once.
 *
 *  - Tab: left edge, vertically centred, z-50. Below 1024px a slim 18px handle with
 *    the icon, so it stays inside the page margin and off the content; icon +
 *    upright label from 1024px. A dot shows when any option is on.
 *  - Panel: four switches (Large Text · Sunlight High-Contrast · Voice
 *    Read-Aloud · POD & Family Filter); with the filter on, the needs chips,
 *    the links to where it applies and the count of matching places.
 *  - Closes with its X button, the tab, or Escape.
 */
export function ComfortBar() {
  const p = usePrefs();
  const { t, tn, locale } = useT();
  const matches = useListings({ pod: p.podNeeds }).length;
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ar = locale === "ar";
  const title = ar ? "شريط إمكانية الوصول" : "Accessibility bar";
  const tabLabel = ar ? "إمكانية الوصول" : "Accessibility";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const items: Array<{ key: string; icon: LucideIcon; label: string; checked: boolean; onChange: (v: boolean) => void }> = [
    { key: "largeText", icon: ALargeSmall, label: t("comfort.largeText"), checked: p.largeText, onChange: p.setLargeText },
    { key: "highContrast", icon: SunMedium, label: t("comfort.highContrast"), checked: p.highContrast, onChange: p.setHighContrast },
    {
      key: "readAloud",
      icon: Volume2,
      label: t("comfort.readAloud"),
      checked: p.readAloud,
      onChange: (v) => {
        if (!v) cancelSpeech();
        p.setReadAloud(v);
      },
    },
    { key: "pod", icon: Accessibility, label: t("comfort.pod"), checked: p.podFilter, onChange: p.setPodFilter },
  ];
  const anyOn = items.some((i) => i.checked);

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-controls={panelId}
          aria-label={`${ar ? "افتح" : "Open"} ${title}`}
          className="fixed top-1/2 left-0 z-50 flex min-h-14 w-[1.125rem] -translate-y-1/2 flex-col items-center justify-center gap-2 rounded-e-xl border-[1.5px] border-s-0 border-accent/45 bg-card py-3 lg:w-auto lg:min-w-11 lg:rounded-e-2xl lg:px-2 text-ink shadow-float hover:bg-cream-deep"
        >
          <span className="relative">
            <Accessibility aria-hidden className="size-3.5 text-accent-ink lg:size-5" strokeWidth={2} />
            {anyOn && <span aria-hidden className="absolute -end-1.5 -top-1 size-2.5 rounded-full border-2 border-card bg-accent" />}
          </span>
          <span aria-hidden className="hidden text-[0.8125rem] font-medium [writing-mode:vertical-rl] lg:block">
            {tabLabel}
          </span>
        </button>
      )}

      {open && (
        <div
          id={panelId}
          role="region"
          aria-label={title}
          className="fixed top-1/2 left-0 z-50 flex max-h-[calc(100dvh-var(--tabs-h)-1.5rem)] w-[min(20rem,calc(100vw-1.5rem))] -translate-y-1/2 flex-col overflow-y-auto rounded-e-2xl border-[1.5px] border-s-0 border-accent/45 bg-card shadow-float"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line py-1.5 ps-4 pe-1.5">
            <p className="flex items-center gap-2 text-[0.9375rem] font-semibold text-ink">
              <Accessibility aria-hidden className="size-5 text-accent-ink" strokeWidth={2} />
              {title}
            </p>
            <button type="button" autoFocus onClick={() => setOpen(false)} aria-label={`${ar ? "أغلق" : "Close"} ${title}`} className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-cream-deep hover:text-ink">
              <X aria-hidden className="size-5" />
            </button>
          </div>

          <ul className="flex flex-col p-1.5">
            {items.map(({ key, ...rest }) => (
              <li key={key}>
                <ComfortSwitch {...rest} />
              </li>
            ))}
          </ul>

          {p.podFilter && (
            <div className="flex flex-col gap-2 border-t border-line px-4 py-3">
              <span className="text-sm font-medium text-ink-muted">{t("comfort.podNeeds")}</span>
              <div className="flex flex-wrap gap-2">
                {POD_KEYS.map((k) => (
                  <Chip key={k} icon={POD_ICONS[k]} selected={p.podNeeds[k]} onClick={() => p.setPodNeeds({ [k]: !p.podNeeds[k] })}>
                    {t(`pod.${k}`)}
                  </Chip>
                ))}
              </div>
              <p aria-live="polite" className="inline-flex min-h-8 items-center gap-2 text-sm font-medium text-ink">
                <span aria-hidden className="size-2 rounded-full bg-accent" />
                {t("common.filterOn")} · {tn("places", matches)}
              </p>
              {/* Where the filter applies: the same choice narrows the marketplace, the map and events */}
              <div className="flex flex-wrap items-center gap-x-4">
                <Link href="/marketplace/" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  {ar ? "اعرض هذه الأماكن" : "See these places"}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
                <Link href="/explore/" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <MapIcon aria-hidden className="size-4" />
                  {ar ? "على الخريطة" : "On the map"}
                </Link>
                <Link href="/events/" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <CalendarDays aria-hidden className="size-4" />
                  {ar ? "الفعاليات" : "Events"}
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}

/** One switch row: role="switch", 56px tall, icon + full label + switch track. */
function ComfortSwitch({ icon: Icon, label, checked, onChange }: { icon: LucideIcon; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn("flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-start text-[0.9375rem] font-medium text-ink", checked ? "bg-accent-soft" : "hover:bg-cream-deep")}
    >
      <Icon aria-hidden className={cn("size-5 shrink-0", checked && "text-accent-ink")} strokeWidth={2} />
      <span className="min-w-0 flex-1 leading-snug">{label}</span>
      <span aria-hidden data-on={checked} className="ios-switch shrink-0" />
    </button>
  );
}
