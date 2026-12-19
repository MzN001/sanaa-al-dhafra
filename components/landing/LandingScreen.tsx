"use client";

import Link from "next/link";
import { ArrowRight, Mic } from "lucide-react";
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
 *   Hero (two-line headline, one sentence, "List by voice" + "Browse Marketplace" | photo showcase)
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
        <div className="mx-auto grid w-full max-w-[var(--content-max)] items-center gap-10 px-5 pt-10 pb-12 sm:px-8 lg:min-h-[calc(100svh-var(--bar-h)-7rem)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12 lg:px-10 lg:py-14">
          <Stagger className="flex min-w-0 flex-col items-start gap-5" stagger={0.07}>
            <StaggerItem>
              <h1 id="hero-title" data-welcome-avoid className="display text-[clamp(2.1rem,3.6vw,3rem)] leading-[1.1]">
                <span className="block">{s.heroLine1}</span>
                <span className="block text-accent">{s.heroLine2}</span>
              </h1>
            </StaggerItem>
            <StaggerItem>
              <p className="max-w-[46ch] text-[1.125rem] leading-relaxed text-ink-muted">{s.heroLede}</p>
            </StaggerItem>
            <StaggerItem className="mt-3 w-full">
              <div data-welcome-avoid className="flex w-full flex-col gap-x-7 gap-y-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Button href="/voice-sell/" variant="primary" size="lg" icon={Mic} className="!min-h-14 !rounded-full !px-7 !text-[1.0625rem]">
                  {s.ctaVoice}
                </Button>
                <Link href="/marketplace/" className="link inline-flex min-h-12 items-center justify-center gap-1.5 text-[1.0625rem] font-medium text-accent-ink">
                  {s.heroBrowse}
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </Link>
              </div>
            </StaggerItem>
          </Stagger>
          <Stagger delay={0.25} className="min-w-0">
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
