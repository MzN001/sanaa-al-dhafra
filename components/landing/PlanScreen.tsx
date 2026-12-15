"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { useStrings } from "@/lib/i18n";
import { HeroPlanner } from "./HeroPlanner";
import { RouteShowcase } from "./RouteShowcase";
import { LANDING } from "./strings";

/**
 * "/plan" — the visitor trip planner (moved off the landing hero).
 *   Header (title + subtitle)
 *   Planner (plan a route / browse the marketplace) | example route card
 *   Quiet line for locals: list by voice
 */
export function PlanScreen() {
  const s = useStrings(LANDING);
  return (
    <>
      <PageHeader title={s.planTitle} subtitle={s.planSubtitle} />
      <Stagger className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10" stagger={0.08}>
        <StaggerItem id="plan" className="min-w-0 scroll-mt-[calc(var(--bar-h)+1rem)]">
          <HeroPlanner />
        </StaggerItem>
        <StaggerItem className="min-w-0">
          <RouteShowcase />
        </StaggerItem>
      </Stagger>
      <p className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-5 text-[0.9375rem] text-ink-muted">
        <span>{s.planSellerLead}</span>
        <Link href="/voice-sell/" className="link inline-flex min-h-11 items-center gap-1.5 font-medium text-ink">
          {s.planSellerLink}
          <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
        </Link>
      </p>
    </>
  );
}
