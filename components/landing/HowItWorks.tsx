"use client";

import { HeartHandshake, QrCode, Route, ShoppingBasket } from "lucide-react";
import { SaduBand } from "@/components/brand/SaduBand";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { useStrings } from "@/lib/i18n";
import { LANDING } from "./strings";

const ICONS = [QrCode, Route, ShoppingBasket, HeartHandshake] as const;

/** 4-step editorial strip (#how). Cards sit on a thin Sadu line that shows through the gaps. */
export function HowItWorks() {
  const s = useStrings(LANDING);
  return (
    <section id="how" aria-labelledby="how-title" className="mx-auto w-full max-w-[var(--content-max)] px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
      <div className="flex max-w-3xl flex-col gap-2">
        <p className="eyebrow text-accent-ink">{s.howEyebrow}</p>
        <h2 id="how-title" className="text-[clamp(1.75rem,3.2vw,2.5rem)] font-medium">
          {s.howTitle}
        </h2>
      </div>
      <div className="relative mt-10">
        <SaduBand variant="zigzag" tone="muted" height={10} className="absolute! inset-x-10 top-[2.6rem] hidden w-auto! md:block" />
        <Stagger as="ol" inView stagger={0.1} className="relative grid gap-4 sm:grid-cols-2 md:grid-cols-4 md:gap-5">
          {s.steps.map((step, i) => {
            const Icon = ICONS[i];
            return (
              <StaggerItem as="li" key={step.title} className="flex flex-col gap-3 rounded-card border border-line bg-card p-5">
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-full border border-ink/80 bg-card text-ink">
                    <Icon aria-hidden className="size-5" strokeWidth={1.6} />
                  </span>
                  <span aria-hidden className="tabular font-display text-[0.8125rem] font-medium text-ink-subtle">
                    0{i + 1}
                  </span>
                </div>
                <h3 className="text-[1.125rem] font-medium">{step.title}</h3>
                <p className="text-[0.9375rem] leading-snug text-ink-muted">{step.body}</p>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
