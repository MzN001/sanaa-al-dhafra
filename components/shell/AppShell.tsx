"use client";

import { MotionConfig } from "motion/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BottomTabs } from "@/components/shell/BottomTabs";
import { AskMurshidPanel } from "@/components/shell/AskMurshidPanel";
import { ComfortBar } from "@/components/shell/ComfortBar";
import { Footer } from "@/components/shell/Footer";
import { IntroReveal } from "@/components/shell/IntroReveal";
import { PageTransition } from "@/components/shell/PageTransition";
import { ShellProvider } from "@/components/shell/ShellContext";
import { TopBar } from "@/components/shell/TopBar";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";

/**
 * App frame, top to bottom:
 *  1. <ComfortBar>  — persistent accessibility strip, 56px (var(--comfort-h)) + 1px
 *                     hairline. NOT sticky: scrolls away. (+ POD needs row when on.)
 *  2. <TopBar>      — `sticky top-0 z-40`, var(--bar-h) = 64px (<1024px) / 72px.
 *                     Your own sticky elements: `top-[calc(var(--bar-h)+1rem)]`.
 *  3. <main id="main"> — centred, max-width var(--content-max) = 1240px and ALREADY
 *                     padded: inline px-5/sm:px-8/lg:px-10; top pt-4/sm:pt-6;
 *                     bottom pb-16/lg:pb-20. Screens must not add outer padding.
 *                     "/" is full-bleed (no padding, no max-width).
 *  4. <Footer>      — every page.
 * Overlays: AskMurshidPanel (Ask Sanaa), IntroReveal (z-100), MenuSheet (z-60).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useT();
  const pathname = usePathname();
  const bare = pathname === "/" || pathname === "";
  return (
    <MotionConfig reducedMotion="user">
      <ShellProvider>
        {/* Decorative drifting pattern behind every page (styles: .lattice in globals.css) */}
        <div aria-hidden className="lattice" />
        <a
          href="#main"
          className="fixed start-3 top-3 z-[80] -translate-y-24 rounded-full bg-ink px-5 py-3 font-medium text-cream transition-transform focus-visible:translate-y-0"
        >
          {t("common.skipToContent")}
        </a>
        <AskMurshidPanel />
        <div className="flex min-h-dvh flex-col pb-[var(--tabs-h)]">
          <ComfortBar />
          <TopBar />
          <main
            id="main"
            tabIndex={-1}
            className={cn(
              "flex-1 outline-none",
              bare
                ? "flex w-full flex-col"
                : "mx-auto w-full max-w-[var(--content-max)] px-5 pt-4 pb-16 sm:px-8 sm:pt-6 lg:px-10 lg:pb-20",
            )}
          >
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
        </div>
        <BottomTabs />
        <IntroReveal />
      </ShellProvider>
    </MotionConfig>
  );
}
