"use client";

import { Sparkles } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { useStrings } from "@/lib/i18n";
import { AudienceBand } from "./AudienceBand";
import { HeroPlanner } from "./HeroPlanner";
import { HeroShowcase } from "./HeroShowcase";
import { HowItWorks } from "./HowItWorks";
import { ShowcaseRow } from "./ShowcaseRow";
import { LANDING } from "./strings";

/**
 * "/" — editorial landing. Full-bleed: this screen supplies its own container.
 * Anchors used by the navbar: #plan (hero planner) and #how (4-step strip).
 *
 *   Hero (copy + AI planner | illustrated showcase)
 *   How it works (4 steps)
 *   Featured listings | Voice-to-Listing preview
 *   Audience band
 */
export function LandingScreen() {
  const s = useStrings(LANDING);
  return (
    <div className="flex flex-col overflow-x-clip">
      <section aria-labelledby="hero-title" className="border-b border-line">
        <div className="mx-auto grid w-full max-w-[var(--content-max)] gap-10 px-5 pt-7 pb-12 sm:px-8 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)] lg:gap-10 lg:px-10 lg:pt-7 lg:pb-14">
          <Stagger className="flex min-w-0 flex-col items-start gap-3.5" stagger={0.07}>
            <StaggerItem>
              <p className="inline-flex min-h-8 flex-wrap items-center gap-x-1.5 rounded-full border border-line-strong bg-card px-3 py-1 text-[0.75rem] font-medium text-ink">
                <Sparkles aria-hidden className="size-3.5 text-accent" />
                {s.badge}
                <span aria-hidden className="text-accent">•</span>
                <span className="text-ink-muted">{s.badgePlace}</span>
              </p>
            </StaggerItem>
            <StaggerItem>
              <h1 id="hero-title" className="display text-[clamp(2.25rem,4.4vw,3.05rem)] text-balance">
                {s.h1Lead}
                <span className="text-accent">{s.h1Em}</span>
                {s.h1Tail}
              </h1>
            </StaggerItem>
            <StaggerItem>
              <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[1.0625rem] text-ink">
                <span lang="ar" dir="rtl" className="font-medium">
                  {s.subAr}
                </span>
                <span aria-hidden className="text-line-strong">
                  |
                </span>
                <span lang="en" dir="ltr">
                  {s.subEn}
                </span>
              </p>
            </StaggerItem>
            <StaggerItem>
              <p className="max-w-[60ch] text-[0.9375rem] leading-relaxed text-ink-muted">{s.lede}</p>
            </StaggerItem>
            <StaggerItem id="plan" className="mt-1.5 w-full scroll-mt-[calc(var(--bar-h)+1rem)]">
              <HeroPlanner />
            </StaggerItem>
          </Stagger>
          <Stagger delay={0.25} className="min-w-0 lg:pt-6">
            <StaggerItem>
              <HeroShowcase />
            </StaggerItem>
          </Stagger>
        </div>
      </section>
      <HowItWorks />
      <ShowcaseRow />
      <AudienceBand />
    </div>
  );
}
