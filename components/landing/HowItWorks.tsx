"use client";

import { Camera, Languages, MessageCircle, Mic } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useStrings } from "@/lib/i18n";
import { LANDING } from "./strings";

/** Seller journey: speak or type → bilingual listing → photo → WhatsApp. */
const ICONS = [Mic, Languages, Camera, MessageCircle] as const;
const STEP = 0.28; // seconds between cards

/**
 * 4-step strip (#how). When the section scrolls into view the cards pop up
 * one by one (spring), each icon bounces in, and a green line draws between
 * them. Replays each time the section re-enters. Static under reduced motion.
 */
export function HowItWorks() {
  const s = useStrings(LANDING);
  const reduced = useReducedMotion();
  const view = { once: false, amount: 0.35 } as const;

  return (
    <section id="how" aria-labelledby="how-title" className="mx-auto w-full max-w-[var(--content-max)] px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
      <motion.div
        className="flex max-w-3xl flex-col gap-2"
        initial={reduced ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={view}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="eyebrow text-accent-ink">{s.howEyebrow}</p>
        <h2 id="how-title" className="text-[clamp(1.75rem,3.2vw,2.5rem)] font-medium">
          {s.howTitle}
        </h2>
      </motion.div>

      <motion.ol
        className="relative mt-10 grid gap-4 sm:grid-cols-2 md:grid-cols-4 md:gap-5"
        initial={reduced ? false : "hidden"}
        whileInView="show"
        viewport={view}
        transition={{ staggerChildren: STEP, delayChildren: 0.15 }}
      >
        {/* connecting line, drawn left to right behind the cards */}
        <motion.span
          aria-hidden
          className="absolute inset-x-8 top-[2.75rem] hidden h-[2px] origin-left rounded-full bg-accent/50 md:block rtl:origin-right"
          variants={{ hidden: { scaleX: 0 }, show: { scaleX: 1, transition: { duration: STEP * 4, ease: "easeInOut" } } }}
        />
        {s.steps.map((step, i) => {
          const Icon = ICONS[i];
          return (
            <motion.li
              key={step.title}
              variants={{
                hidden: { opacity: 0, y: 48, scale: 0.82 },
                show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 17, mass: 0.9 } },
              }}
              whileHover={reduced ? undefined : { y: -6 }}
              className="relative flex flex-col gap-3 rounded-card border-[1.5px] border-accent/35 bg-card p-5 shadow-card transition-shadow hover:shadow-lift"
            >
              <div className="flex items-center justify-between">
                <motion.span
                  variants={{
                    hidden: { scale: 0, rotate: -40 },
                    show: { scale: 1, rotate: 0, transition: { type: "spring", stiffness: 320, damping: 12, delay: 0.12 } },
                  }}
                  className="grid size-12 place-items-center rounded-full bg-[var(--brand)] text-[var(--on-brand)]"
                >
                  <Icon aria-hidden className="size-5" strokeWidth={1.8} />
                </motion.span>
                <span aria-hidden className="tabular font-display text-[0.8125rem] font-medium text-ink-subtle">
                  0{i + 1}
                </span>
              </div>
              <h3 className="text-[1.125rem] font-medium">{step.title}</h3>
              <p className="text-[0.9375rem] leading-snug text-ink-muted">{step.body}</p>
            </motion.li>
          );
        })}
      </motion.ol>
    </section>
  );
}
