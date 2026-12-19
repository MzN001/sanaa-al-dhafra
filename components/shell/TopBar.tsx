"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Menu, Sparkles } from "lucide-react";
import { SiteQr } from "@/components/shell/SiteQr";
import { useEffect, useRef, useState } from "react";
import { BRAND, SanaaMark } from "@/components/SanaaLogo";
import { usePassport } from "@/components/passport/usePassport";
import { IconButton } from "@/components/shell/IconButton";
import { MenuSheet } from "@/components/shell/MenuSheet";
import { isActive, NAV_CTA, NAV_ITEMS, navTarget } from "@/components/shell/nav";
import { useShell } from "@/components/shell/ShellContext";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { AnimatedIcon } from "@/components/ui/AnimatedIcon";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { SPRING } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";

/**
 * Top navbar — `sticky top-0`, height var(--bar-h) (64px phones / 72px ≥1024px),
 * directly under the (non-sticky) Comfort Bar.
 *   start — brand lockup (mark + SANAA AL DHAFRA / صناعة الظفرة) → "/"
 *   links — ≥1280px: How It Works · Explore Routes · Marketplace · Events · Voice
 *           Listing · Pro Seller Hub, sliding burnt-orange underline on the active one
 *           (items marked menuOnly, e.g. /plan, appear only in the menu sheet)
 *   end   — AR/EN · Plan Your Trip → /plan/ (primary) · Become a Seller (outline, ≥1480px)
 *           · Ask Sanaa (icon; icon + name ≥1600px) · dark mode · menu (<1280px)
 * Cream bar; a hairline + slight translucency appear once it is stuck.
 */
export function TopBar() {
  const { t, locale } = useT();
  const { toggleLocale } = usePrefs();
  const { openAsk, askOpen } = useShell();
  const pathname = usePathname();
  const { stamps } = usePassport();
  const readyStamps = stamps.filter((s) => s.status === "unlocked").length;
  const [stuck, setStuck] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const bar = useRef<HTMLElement>(null);

  // The phone tab bar's "Menu" tab opens the same drawer.
  useEffect(() => {
    const open = () => setMenuOpen(true);
    window.addEventListener("sanaa:menu", open);
    return () => window.removeEventListener("sanaa:menu", open);
  }, []);

  useEffect(() => {
    const on = () => {
      const top = bar.current?.getBoundingClientRect().top ?? 1;
      setStuck(top <= 0 && window.scrollY > 0);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  return (
    <header
      ref={bar}
      className={cn(
        "sticky top-0 z-40 h-[var(--bar-h)] border-b transition-[background-color,border-color,box-shadow] duration-300",
        stuck ? "border-line bg-sand/92 backdrop-blur-md" : "border-transparent bg-sand",
      )}
    >
      <div className="mx-auto flex h-full w-full max-w-[1440px] min-[1600px]:max-w-[1560px] items-center gap-3 px-3 sm:px-6 min-[1280px]:gap-5 lg:px-8">
        {/* Brand */}
        <Link href="/" onClick={() => window.dispatchEvent(new Event("sanaa:welcome"))} aria-label={t("common.appName")} className="group/brand flex min-h-11 shrink-0 items-center gap-2.5 rounded-lg pe-1 text-ink">
          <SanaaMark size={34} className="transition-transform duration-300 group-hover/brand:scale-[1.04]" />
          <span aria-hidden className="hide-when-large-sm flex flex-col leading-none whitespace-nowrap">
            <span lang="en" dir="ltr" className="font-display text-[0.8125rem] font-medium tracking-[0.14em] uppercase sm:text-[0.875rem]">
              {BRAND.wordmark}
            </span>
            <span lang="ar" dir="rtl" className="mt-1 text-[0.75rem] font-medium text-ink-muted ltr:text-start">
              {BRAND.ar}
            </span>
          </span>
        </Link>

        {/* Links (≥1280px) */}
        <nav aria-label={t("nav.mainNav")} className="mx-auto hidden min-[1280px]:block">
          <ul className="flex items-center">
            {NAV_ITEMS.filter((item) => !item.menuOnly).map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={navTarget(item.href)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group/nav relative inline-flex min-h-11 items-center px-2.5 text-[0.875rem] font-medium whitespace-nowrap transition-colors duration-200",
                      active ? "text-ink" : "text-ink-muted hover:text-ink",
                    )}
                  >
                    {t(item.label)}
                    {!active && (
                      <span
                        aria-hidden
                        className="absolute inset-x-2.5 bottom-1.5 h-0.5 origin-[var(--o,left)] scale-x-0 bg-accent transition-transform duration-300 ease-out group-hover/nav:scale-x-100 rtl:[--o:right]"
                      />
                    )}
                    {active && (
                      <motion.span layoutId="navbar-active" transition={SPRING} aria-hidden className="absolute inset-x-2.5 bottom-1.5 h-0.5 bg-accent" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Actions */}
        <div className="ms-auto flex items-center gap-1 min-[1280px]:ms-0">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={`${t("common.switchLanguage")}: ${t("common.otherLanguage")}`}
            className="hidden min-h-11 min-w-11 items-center justify-center gap-1 rounded-full px-2 text-[0.8125rem] font-medium text-ink-muted transition-colors hover:text-ink min-[480px]:inline-flex"
          >
            <span lang="ar" className={cn(locale === "ar" ? "text-ink underline decoration-accent decoration-2 underline-offset-[6px]" : "")}>
              AR
            </span>
            <span aria-hidden className="text-line-strong">
              /
            </span>
            <span lang="en" className={cn(locale === "en" ? "text-ink underline decoration-accent decoration-2 underline-offset-[6px]" : "")}>
              EN
            </span>
          </button>
          {/* Wrappers carry the breakpoint: Button's own inline-flex would beat `hidden`. */}
          <span className="hidden min-[1280px]:inline-flex">
            <Button href={NAV_CTA.planTrip.href} variant="primary" className="!min-h-11 !px-4 !text-[0.875rem] whitespace-nowrap">
              {t(NAV_CTA.planTrip.label)}
            </Button>
          </span>
          <span className="hide-when-large hidden min-[1480px]:inline-flex">
            <Button href={NAV_CTA.becomeSeller.href} variant="secondary" className="!min-h-11 !px-4 !text-[0.875rem] whitespace-nowrap">
              {t(NAV_CTA.becomeSeller.label)}
            </Button>
          </span>
          {/* Header QR: from 480px up. Narrow phones have no room; they get it in the menu. */}
          <span className="hidden min-[480px]:inline-flex">
            <SiteQr variant="icon" />
          </span>
          {/* Ask Sanaa: icon only on narrower bars; icon + its name from 1600px, where the bar has room. */}
          <button
            type="button"
            onClick={() => openAsk()}
            aria-expanded={askOpen}
            aria-label={t("nav.ask")}
            title={t("nav.ask")}
            className={cn(
              "inline-flex h-10 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full text-[0.875rem] font-medium whitespace-nowrap text-ink transition-colors duration-200 hover:bg-sand-deep min-[1600px]:border min-[1600px]:border-line-strong min-[1600px]:px-3.5",
              askOpen && "bg-sand-deep",
            )}
          >
            <AnimatedIcon icon={Sparkles} effect="twinkle" aria-hidden className="size-5 text-accent-ink" strokeWidth={1.8} />
            <span aria-hidden className="hide-when-large hidden min-[1600px]:inline">
              {t("nav.ask")}
            </span>
          </button>
          <ThemeToggle variant="header" />
          <IconButton
            label={t("nav.openMenu")}
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
            className="min-[1280px]:hidden"
          >
            <AnimatedIcon icon={Menu} aria-hidden className="size-5" strokeWidth={1.8} />
          </IconButton>
        </div>
      </div>
      <MenuSheet open={menuOpen} onClose={() => setMenuOpen(false)} readyStamps={readyStamps} />
    </header>
  );
}
