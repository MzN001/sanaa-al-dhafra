"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";
import { useIntroPhase } from "@/lib/intro";
import { cn } from "@/lib/cn";

export type CountUpProps = {
  value: number;
  /** Start value (default 0). */
  from?: number;
  /** Seconds (default 1.4). */
  duration?: number;
  delay?: number;
  /** Formatter, e.g. useT().fmtAED or (n) => fmtPercent(n). Receives the (unrounded) current value. */
  format?: (n: number) => string;
  /** Decimal places when no `format` is given. */
  decimals?: number;
  className?: string;
};

/**
 * Number that counts up the first time it scrolls into view (after the
 * intro). Screen readers get the final value only; reduced motion shows it
 * immediately. Uses tabular figures.
 */
export function CountUp({ value, from = 0, duration = 1.4, delay = 0, format, decimals = 0, className }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduced = useReducedMotion();
  const intro = useIntroPhase();
  const [n, setN] = useState(from);

  const fmt = (x: number) => (format ? format(x) : x.toFixed(decimals));

  useEffect(() => {
    if (!inView || intro === "playing") return;
    if (reduced) {
      const id = requestAnimationFrame(() => setN(value));
      return () => cancelAnimationFrame(id);
    }
    const controls = animate(from, value, {
      duration,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setN(v),
    });
    return () => controls.stop();
  }, [inView, intro, reduced, from, value, duration, delay]);

  return (
    <span ref={ref} className={cn("tabular", className)}>
      <span aria-hidden>{fmt(n)}</span>
      <span className="sr-only">{fmt(value)}</span>
    </span>
  );
}
