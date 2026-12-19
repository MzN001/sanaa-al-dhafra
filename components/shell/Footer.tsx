"use client";

import Link from "next/link";
import { SaduBand } from "@/components/brand/SaduBand";
import { SanaaLogo } from "@/components/SanaaLogo";
import { NAV_CTA, navTarget } from "@/components/shell/nav";
import type { TKey } from "@/lib/i18n";
import { useT } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useStore } from "@/lib/store/client";

type Col = { title: TKey; links: Array<{ href: string; label: TKey }> };

const COLS: Col[] = [
  {
    title: "footer.visit",
    links: [
      { href: NAV_CTA.planTrip.href, label: "nav.planTrip" },
      { href: navTarget("/explore"), label: "nav.exploreRoutes" },
      { href: navTarget("/marketplace"), label: "nav.marketplace" },
      { href: navTarget("/events"), label: "nav.events" },
      { href: navTarget("/passport"), label: "nav.passport" },
    ],
  },
  {
    title: "footer.sell",
    links: [
      { href: navTarget("/voice-sell"), label: "nav.voiceListing" },
      { href: navTarget("/seller-hub"), label: "nav.sellerHub" },
      { href: NAV_CTA.becomeSeller.href, label: "nav.becomeSeller" },
    ],
  },
  {
    title: "footer.about",
    links: [
      { href: "/#how", label: "nav.howItWorks" },
      { href: navTarget("/impact"), label: "nav.impact" },
      { href: "/privacy/", label: "footer.privacy" },
    ],
  },
];

/**
 * Site footer on every page: logo, mission line, link columns, language
 * toggle, sync status, Sadu band, © line. Surface: cream-deep with hairlines
 * (reads as part of the page in light and dark).
 */
export function Footer() {
  const { t, locale } = useT();
  const { toggleLocale } = usePrefs();
  const { syncState } = useStore();
  const sync = syncState === "live" ? t("market.syncLive") : syncState === "local" ? t("market.syncLocal") : t("market.syncConnecting");

  return (
    <footer className="mt-auto border-t border-line bg-cream-deep text-ink">
      <SaduBand variant="band" height={14} tone="ink" className="opacity-80" />
      <div className="mx-auto grid w-full max-w-[var(--content-max)] gap-10 px-5 pt-12 pb-10 sm:px-8 md:grid-cols-[1.3fr_2fr] lg:px-10">
        <div className="flex min-w-0 flex-col items-start gap-5">
          <Link href="/" aria-label={t("common.appName")} className="rounded-lg">
            <SanaaLogo size={30} label="" className="sm:hidden" />
            <SanaaLogo size={40} label="" className="max-sm:hidden" />
          </Link>
          <p className="max-w-sm text-[0.9375rem] text-ink-muted">{t("footer.mission")}</p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={`${t("common.switchLanguage")}: ${t("common.otherLanguage")}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/75 px-4 text-[0.875rem] font-medium transition-colors hover:border-accent hover:text-accent-ink"
            >
              <span lang={locale === "ar" ? "en" : "ar"}>{t("common.otherLanguage")}</span>
            </button>
            <span className="inline-flex items-center gap-2 px-2 text-[0.8125rem] text-ink-muted" aria-live="polite">
              <span aria-hidden className={syncState === "live" ? "size-2 rounded-full bg-accent" : "size-2 rounded-full border border-ink-subtle"} />
              {sync}
            </span>
          </div>
        </div>
        <nav aria-label={t("nav.more")} className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLS.map((c) => (
            <div key={c.title}>
              <p className="eyebrow mb-3 text-ink-subtle">{t(c.title)}</p>
              <ul className="flex flex-col">
                {c.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href} className="link-quiet inline-flex min-h-11 items-center text-[0.9375rem]">
                      {t(l.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex w-full max-w-[var(--content-max)] flex-col gap-1 px-5 py-5 text-[0.8125rem] text-ink-muted sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <p dir="ltr" className="rtl:text-end">
            {t("footer.rights")}
          </p>
          <p>{t("footer.sampleNote")}</p>
          <p>
            <a href="/photos/CREDITS.txt" className="link">
              {locale === "ar" ? "مصادر الصور (صور توضيحية بترخيص حر)" : "Photo credits (illustrative, free-licence images)"}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
