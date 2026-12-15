"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Menu, Mic, Route, Store } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";

/** Fired to open the navigation drawer (TopBar owns its state). */
export const MENU_EVENT = "sanaa:menu";

type Tab = { href: string; icon: LucideIcon; en: string; ar: string; match: (p: string) => boolean };

const at = (base: string) => (p: string) => p === base || p.startsWith(`${base}/`);
const TABS: Tab[] = [
  { href: "/", icon: Home, en: "Home", ar: "الرئيسية", match: (p) => p === "/" },
  { href: "/marketplace/", icon: Store, en: "Market", ar: "السوق", match: at("/marketplace") },
  { href: "/explore/", icon: Route, en: "Explore", ar: "استكشف", match: at("/explore") },
];

/**
 * Phone-only (<768px) app-style tab bar, fixed to the bottom edge:
 * Home · Market · [Sell] · Explore · Menu. "Sell" is the raised centre action;
 * "Menu" opens the side drawer. Hidden inside the listing flow (/voice-sell),
 * which has its own bottom buttons. Height is exposed as --tabs-h (globals.css).
 */
export function BottomTabs() {
  const { locale } = useT();
  const raw = usePathname() ?? "/";
  const path = raw.replace(/\/+$/, "") || "/";
  if (path.startsWith("/voice-sell")) return null;
  const L = (t: { en: string; ar: string }) => (locale === "ar" ? t.ar : t.en);

  const item = (t: Tab) => {
    const active = t.match(path);
    return (
      <li key={t.href} className="flex-1">
        <Link
          href={t.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "flex h-full min-h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium transition-colors",
            active ? "text-accent-ink" : "text-ink-muted",
          )}
        >
          <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-accent-soft")}>
            <t.icon aria-hidden className="size-[1.375rem]" strokeWidth={active ? 2.2 : 1.8} />
          </span>
          {L(t)}
        </Link>
      </li>
    );
  };

  return (
    <nav
      aria-label={locale === "ar" ? "التنقل السفلي" : "Bottom navigation"}
      className="bottom-tabs fixed inset-x-0 bottom-0 z-[45] border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgb(17_24_39/0.08)] backdrop-blur-md md:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-lg items-stretch px-1">
        {TABS.slice(0, 2).map(item)}
        <li className="flex w-[4.75rem] shrink-0 justify-center">
          <Link
            href="/voice-sell/"
            className="-mt-5 flex flex-col items-center gap-0.5 text-[0.6875rem] font-semibold text-accent-ink"
          >
            <span className="grid size-14 place-items-center rounded-full border-4 border-card bg-[var(--brand)] text-[var(--on-brand)] shadow-float transition-transform active:scale-95">
              <Mic aria-hidden className="size-6" strokeWidth={2} />
            </span>
            {locale === "ar" ? "بِع" : "Sell"}
          </Link>
        </li>
        {TABS.slice(2).map(item)}
        <li className="flex-1">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event(MENU_EVENT))}
            aria-haspopup="dialog"
            className="flex h-full min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium text-ink-muted"
          >
            <span className="grid h-7 w-12 place-items-center">
              <Menu aria-hidden className="size-[1.375rem]" strokeWidth={1.8} />
            </span>
            {locale === "ar" ? "القائمة" : "Menu"}
          </button>
        </li>
      </ul>
    </nav>
  );
}
