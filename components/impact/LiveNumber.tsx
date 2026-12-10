"use client";

import { animate, motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useIntroPhase } from "@/lib/intro";
import { EASE_OUT } from "@/lib/motion";

/**
 * Count-up that keeps ticking: the first time it scrolls into view it counts
 * from 0; every later change animates from the CURRENT value to the new one
 * (CountUp in components/ui restarts from 0, which reads wrong for live data).
 * A brief accent underline flashes when the value rises. Screen readers get
 * the final value only; reduced motion jumps straight to it.
 */
export function LiveNumber({
  value,
  format,
  className,
  duration = 1.2,
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const intro = useIntroPhase();
  const reduced = useReducedMotion() === true;
  const [n, setN] = useState(0);
  const shown = useRef(0);
  const started = useRef(false);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    if (!inView || intro === "playing") return;
    const from = shown.current;
    const rising = started.current && value > from;
    started.current = true;
    if (reduced) {
      shown.current = value;
      const id = requestAnimationFrame(() => {
        setN(value);
        if (rising) setBump((b) => b + 1);
      });
      return () => cancelAnimationFrame(id);
    }
    const id = rising ? requestAnimationFrame(() => setBump((b) => b + 1)) : 0;
    const c = animate(from, value, {
      duration: from === 0 ? duration : 0.8,
      ease: EASE_OUT,
      onUpdate: (v) => {
        shown.current = v;
        setN(v);
      },
    });
    return () => {
      cancelAnimationFrame(id);
      c.stop();
    };
  }, [inView, intro, reduced, value, duration]);

  return (
    <span ref={ref} className={cn("relative tabular", className)}>
      <span aria-hidden>{format(n)}</span>
      <span className="sr-only">{format(value)}</span>
      {bump > 0 && (
        <motion.span
          key={bump}
          aria-hidden
          initial={{ opacity: 1, scaleX: reduced ? 1 : 0.2 }}
          animate={{ opacity: 0, scaleX: 1 }}
          transition={{ opacity: { duration: 2.4, ease: "easeIn" }, scaleX: { duration: 0.5, ease: EASE_OUT } }}
          className="pointer-events-none absolute inset-x-0 -bottom-1 h-[3px] origin-left rounded-full bg-accent rtl:origin-right"
        />
      )}
    </span>
  );
}
