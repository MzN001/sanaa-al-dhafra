"use client";

import Link from "next/link";
import { ArrowRight, Keyboard, Mic, Sparkles } from "lucide-react";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { Button } from "@/components/ui/Button";
import { useStrings } from "@/lib/i18n";
import { AudienceBand } from "./AudienceBand";
import { HeroShowcase } from "./HeroShowcase";
import { HowItWorks } from "./HowItWorks";
import { ShowcaseRow } from "./ShowcaseRow";
import { LANDING } from "./strings";
import { WelcomePrompt } from "./WelcomePrompt";

/**
 * "/" — editorial landing, first for Al Dhafra people who want to list what
 * they sell or host. Full-bleed: this screen supplies its own container.
 * Anchor used by the navbar: #how (4-step strip). The trip planner lives on /plan/.
 *
 *   Hero (seller copy + "List by voice" / "Type it instead", quiet visitor line | photo showcase)
 *   How it works (4 seller steps)
 *   Featured listings | Voice-to-Listing preview
 *   Audience band
 *   + Sanaa's welcome prompt (once per session)
 */
export function LandingScreen() {
  const s = useStrings(LANDING);
  return (
    <div className="flex flex-col overflow-x-clip">
      <section aria-labelledby="hero-title" className="border-b border-line">
        <div className="mx-auto grid w-full max-w-[var(--content-max)] gap-10 px-5 pt-7 pb-12 sm:px-8 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)] lg:gap-10 lg:px-10 lg:pt-7 lg:pb-14">
          <Stagger className="flex min-w-0 flex-col items-start gap-4 lg:pt-10" stagger={0.07}>
            <StaggerItem>
              <p className="inline-flex min-h-8 flex-wrap items-center gap-x-1.5 rounded-full border border-line-strong bg-card px-3 py-1 text-[0.75rem] font-medium text-ink">
                <Sparkles aria-hidden className="size-3.5 text-accent" />
                {s.badge}
                <span aria-hidden className="text-accent">•</span>
                <span className="text-ink-muted">{s.badgePlace}</span>
              </p>
            </StaggerItem>
            <StaggerItem>
              <h1 id="hero-title" data-welcome-avoid className="display text-[clamp(2.25rem,4.8vw,3.4rem)] text-balance">
                {s.h1Lead}
                <span className="text-accent">{s.h1Em}</span>
                {s.h1Tail}
              </h1>
            </StaggerItem>
            <StaggerItem>
              <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 text-[1.0625rem] text-ink">
                <span lang="ar" dir="rtl" className="font-medium">
                  {s.tagline.ar}
                </span>
                <span aria-hidden className="text-line-strong">
                  |
                </span>
                <span lang="en" dir="ltr">
                  {s.tagline.en}
                </span>
              </p>
            </StaggerItem>
            <StaggerItem>
              <p className="max-w-[60ch] text-[1rem] leading-relaxed text-ink-muted">{s.lede}</p>
            </StaggerItem>
            <StaggerItem className="mt-2 w-full">
              <div data-welcome-avoid className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button href="/voice-sell/" variant="primary" size="lg" icon={Mic} className="!min-h-14 !px-7 !text-[1.0625rem] sm:min-w-[14rem]">
                  {s.ctaVoice}
                </Button>
                <Button href="/voice-sell/?mode=type" variant="secondary" size="lg" icon={Keyboard} className="!min-h-14 !px-7 !text-[1.0625rem] sm:min-w-[14rem]">
                  {s.ctaType}
                </Button>
              </div>
              <p className="mt-3 text-[0.8125rem] text-ink-subtle">{s.ctaNote}</p>
            </StaggerItem>
            <StaggerItem className="mt-6 w-full border-t border-line pt-4">
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.9375rem] text-ink-muted">
                <span>{s.visitorsLead}</span>
                <Link href="/plan/" className="link inline-flex min-h-11 items-center gap-1.5 font-medium text-ink">
                  {s.visitorsPlan}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
                <span aria-hidden className="text-line-strong">
                  ·
                </span>
                <Link href="/marketplace/" className="link inline-flex min-h-11 items-center gap-1.5 font-medium text-ink">
                  {s.visitorsBrowse}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              </p>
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
      <WelcomePrompt />
    </div>
  );
}
