"use client";

import { AnimatePresence, motion } from "motion/react";
import { Accessibility, ALargeSmall, ArrowRight, Map as MapIcon, SunMedium, Volume2, CalendarDays } from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { POD_ICONS, POD_KEYS } from "@/components/hosts/PodBadges";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { cancelSpeech } from "@/lib/speech";
import { useListings } from "@/lib/store/client";

/**
 * Universal Accessibility Comfort Bar — persistent, at the very top of every
 * page, ABOVE the navbar. Four always-visible switches (WCAG AAA 56px
 * targets): Large Text · Sunlight High-Contrast · Voice Read-Aloud
 * (ar-AE / en-US) · POD & Family Filter.
 *
 * Layout facts (for offsets):
 *  - Height: var(--comfort-h) = 3.5rem (56px) + 1px hairline, at every width.
 *    (Large Text scales rem → 70px.)
 *  - NOT sticky: it scrolls away with the page; the navbar below it is
 *    `sticky top-0`. So sticky elements in screens only offset by --bar-h.
 *  - When the POD filter is on, a needs row (chips + "filter on · N places")
 *    appears directly below it (also scrolls away), ~56–64px tall.
 *  - ≥768px: one row, icon + label (short <1024px, full ≥1024px) + switch track.
 *    <768px: four equal columns, icon above a short label, state dot.
 */
export function ComfortBar() {
  const p = usePrefs();
  const { t, tn, locale } = useT();
  const matches = useListings({ pod: p.podNeeds }).length;

  const items: Array<{ key: string; icon: LucideIcon; label: string; short: string; checked: boolean; onChange: (v: boolean) => void }> = [
    { key: "largeText", icon: ALargeSmall, label: t("comfort.largeText"), short: t("comfort.largeTextShort"), checked: p.largeText, onChange: p.setLargeText },
    { key: "highContrast", icon: SunMedium, label: t("comfort.highContrast"), short: t("comfort.highContrastShort"), checked: p.highContrast, onChange: p.setHighContrast },
    {
      key: "readAloud",
      icon: Volume2,
      label: t("comfort.readAloud"),
      short: t("comfort.readAloudShort"),
      checked: p.readAloud,
      onChange: (v) => {
        if (!v) cancelSpeech();
        p.setReadAloud(v);
      },
    },
    { key: "pod", icon: Accessibility, label: t("comfort.pod"), short: t("comfort.podShort"), checked: p.podFilter, onChange: p.setPodFilter },
  ];

  return (
    <div className="comfort-bar relative z-30 border-b border-line bg-sand">
      <div role="region" aria-label={t("comfort.bar")} className="mx-auto w-full max-w-[var(--content-max)] px-1 sm:px-6 lg:px-10">
        <ul className="grid h-[var(--comfort-h)] grid-cols-4 md:flex md:items-center md:justify-end md:gap-1">
          <li className="me-auto hidden items-center gap-2 lg:flex">
            <span className="eyebrow text-ink-subtle">{t("comfort.label")}</span>
          </li>
          {items.map(({ key, ...rest }) => (
            <li key={key} className="h-full min-w-0">
              <ComfortSwitch {...rest} />
            </li>
          ))}
        </ul>
      </div>

      <AnimatePresence initial={false}>
        {p.podFilter && (
          <motion.div
            key="pod-needs"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="overflow-hidden border-t border-line"
          >
            <div className="mx-auto flex w-full max-w-[var(--content-max)] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6 lg:px-10">
              <span className="text-sm font-medium text-ink-muted">{t("comfort.podNeeds")}</span>
              <div className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] gap-2 overflow-x-auto px-4 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0">
                {POD_KEYS.map((k) => (
                  <Chip key={k} icon={POD_ICONS[k]} selected={p.podNeeds[k]} onClick={() => p.setPodNeeds({ [k]: !p.podNeeds[k] })}>
                    {t(`pod.${k}`)}
                  </Chip>
                ))}
              </div>
              {/* Where the filter applies: the same choice narrows the marketplace and the map */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <Link href="/marketplace/" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  {locale === "ar" ? "اعرض هذه الأماكن" : "See these places"}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
                <Link href="/explore/" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <MapIcon aria-hidden className="size-4" />
                  {locale === "ar" ? "على الخريطة" : "On the map"}
                </Link>
                <Link href="/events/" className="link inline-flex min-h-11 items-center gap-1.5 text-sm font-medium">
                  <CalendarDays aria-hidden className="size-4" />
                  {locale === "ar" ? "الفعاليات" : "Events"}
                </Link>
              </div>
              <p aria-live="polite" className="ms-auto inline-flex min-h-11 items-center gap-2 text-sm font-medium text-ink">
                <span aria-hidden className="size-2 rounded-full bg-accent" />
                {t("common.filterOn")} · {tn("places", matches)}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** One switch: role="switch", 56px tall. Inline (≥md) or stacked column (<md). */
function ComfortSwitch({ icon: Icon, label, short, checked, onChange }: { icon: LucideIcon; label: string; short: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "group/cs relative flex h-full min-h-14 w-full items-center justify-center font-medium transition-colors duration-200",
        "flex-col gap-0.5 px-1 text-[0.75rem] leading-tight",
        "md:w-auto md:flex-row md:gap-2.5 md:rounded-full md:ps-3.5 md:pe-2.5 md:text-[0.875rem]",
        checked ? "text-ink" : "text-ink hover:text-ink",
      )}
    >
      {/* hover wash (desktop pill) */}
      <span aria-hidden className={cn("absolute inset-y-1.5 inset-x-0.5 rounded-xl transition-colors md:inset-x-0 md:rounded-full", checked ? "bg-accent-soft" : "group-hover/cs:bg-cream-deep")} />
      <span className="relative">
        <Icon aria-hidden className={cn("size-5 shrink-0", checked && "text-accent-ink")} strokeWidth={2} />
        <span aria-hidden className={cn("absolute -end-1.5 -top-1 size-2.5 rounded-full border-2 border-sand bg-accent transition-[opacity,transform] duration-200 md:hidden", checked ? "scale-100 opacity-100" : "scale-50 opacity-0")} />
      </span>
      <span aria-hidden className="relative max-w-full truncate lg:hidden">
        {short}
      </span>
      <span aria-hidden className="relative hidden whitespace-nowrap lg:inline">
        {label}
      </span>
      <span aria-hidden data-on={checked} className="ios-switch !hidden md:!inline-flex" />
    </button>
  );
}
