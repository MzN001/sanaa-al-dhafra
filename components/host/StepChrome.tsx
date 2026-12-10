"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { DURATION, EASE_OUT, SPRING } from "@/lib/motion";
import { HOST_STRINGS } from "./strings";

/* ------------------------------------------------------------ progress */

export function StepProgress({ step, complete }: { step: number; complete: boolean }) {
  const { fmtNumber } = useT();
  const s = useStrings(HOST_STRINGS);
  const pct = complete ? 100 : step * 50;

  return (
    <nav aria-label={s.progressLabel}>
      <div className="relative">
        {/* Connecting track: from the centre of step 1 to the centre of step 3. */}
        <div aria-hidden className="absolute start-[16.667%] end-[16.667%] top-[1.625rem] h-1 rounded-full bg-line">
          <motion.div
            className="h-full rounded-full bg-terracotta"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: DURATION.slow + 0.1, ease: EASE_OUT }}
          />
        </div>
        <ol className="relative grid grid-cols-3">
          {s.stepShort.map((label, i) => {
            const done = complete || i < step;
            const current = !complete && i === step;
            return (
              <li key={label} aria-current={current ? "step" : undefined} className="flex flex-col items-center gap-3 text-center">
                <motion.span
                  aria-hidden
                  initial={false}
                  animate={{ scale: current ? 1.08 : 1 }}
                  transition={SPRING}
                  className={cn(
                    "relative grid size-11 place-items-center rounded-full border-2 text-base font-semibold transition-colors duration-300",
                    done && "border-emerald bg-emerald text-on-emerald",
                    current && "border-terracotta bg-terracotta text-on-terracotta shadow-lift",
                    !done && !current && "border-line-strong bg-card text-ink-muted",
                  )}
                >
                  {done ? (
                    <motion.span initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SPRING}>
                      <Check className="size-6" strokeWidth={2.6} />
                    </motion.span>
                  ) : (
                    <span className="tabular">{fmtNumber(i + 1)}</span>
                  )}
                </motion.span>
                <span className={cn("px-1 text-sm leading-snug sm:text-base", current ? "font-semibold text-ink" : "font-medium text-ink-muted")}>
                  <span className="sr-only">{fmtNumber(i + 1)}. </span>
                  {label}
                  {done && <span className="sr-only"> ({s.done})</span>}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------- heading */

export type StepHeadingProps = {
  eyebrow: string;
  title: string;
  lead: string;
  /** Focus the heading on mount (after a step change). */
  autoFocus: boolean;
};

/** Step title (h2, focus target) + plain-words instructions + read-aloud. */
export function StepHeading({ eyebrow, title, lead, autoFocus }: StepHeadingProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!autoFocus || !el) return;
    el.focus({ preventScroll: true });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  }, [autoFocus]);

  return (
    <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
      <div className="min-w-0 max-w-[46rem]">
        <p className="text-[0.9375rem] font-medium text-terracotta-ink">{eyebrow}</p>
        <h2 ref={ref} tabIndex={-1} className="mt-2 scroll-mt-28 text-[1.75rem] font-semibold outline-none sm:text-[2rem]">
          {title}
        </h2>
        <p className="mt-3 max-w-[60ch] text-lg text-ink-muted">{lead}</p>
      </div>
      <SpeakButton text={`${title}. ${lead}`} className="self-start" />
    </div>
  );
}

/* ------------------------------------------------------- sub-section h3 */

export function SectionTitle({
  icon: Icon,
  children,
  note,
  id,
  className,
}: {
  icon?: LucideIcon;
  children: ReactNode;
  note?: string;
  id?: string;
  className?: string;
}) {
  return (
    <div className={cn("mb-5 flex flex-wrap items-center gap-x-3 gap-y-1", className)}>
      {Icon && (
        <span aria-hidden className="grid size-10 place-items-center rounded-full bg-terracotta-soft text-terracotta">
          <Icon className="size-5" strokeWidth={2.1} />
        </span>
      )}
      <h3 id={id} className="text-xl font-semibold">
        {children}
      </h3>
      {note && <span className="rounded-full bg-sand-deep px-3 py-0.5 text-sm font-medium text-ink-muted">{note}</span>}
    </div>
  );
}
