"use client";

import { motion } from "motion/react";
import type { RatePoint } from "@/data/aldhafra";
import { smoothPath } from "@/data/aldhafra";
import { CountUp } from "@/components/ui/CountUp";
import { useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { useId } from "react";
import { useReveal } from "./useReveal";

const R = 52;
const SW = 10;

/**
 * Large ring sweeping to `rate` (0–1), with the counted-up percentage in the
 * centre. `sample` draws the arc with the diagonal hatch used for every
 * sample-derived mark on /impact.
 */
export function ReturnRing({ rate, sample = false }: { rate: number; sample?: boolean }) {
  const { fmtPercent, isRTL } = useT();
  const { ref, show, reduced } = useReveal<HTMLDivElement>();
  const pid = `ring-hatch-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <div ref={ref} className="relative size-[11rem] shrink-0 sm:size-[12rem]">
      <svg
        aria-hidden
        viewBox="0 0 120 120"
        className="size-full"
        // Start at 12 o'clock; sweep clockwise in LTR, counter-clockwise in RTL.
        style={{ transform: isRTL ? "scaleX(-1) rotate(-90deg)" : "rotate(-90deg)" }}
      >
        <defs>
          <pattern id={pid} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
            <rect width="5" height="5" style={{ fill: "var(--ink-subtle)", fillOpacity: 0.18 }} />
            <line x1="0" y1="0" x2="0" y2="5" strokeWidth="2" style={{ stroke: "var(--ink-subtle)" }} />
          </pattern>
        </defs>
        <circle cx="60" cy="60" r={R} fill="none" strokeWidth={SW} style={{ stroke: "var(--sand-deep)" }} />
        <motion.circle
          cx="60"
          cy="60"
          r={R}
          fill="none"
          strokeWidth={SW}
          strokeLinecap="round"
          stroke={sample ? `url(#${pid})` : undefined}
          style={sample ? undefined : { stroke: "var(--terracotta)" }}
          initial={{ pathLength: reduced ? rate : 0 }}
          animate={{ pathLength: show ? rate : 0 }}
          transition={reduced ? { duration: 0 } : { duration: 1.4, ease: EASE_OUT }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <CountUp value={rate} format={(n) => fmtPercent(n)} className="text-[2.5rem] font-semibold leading-none" />
      </div>
    </div>
  );
}

/** Small sparkline of the monthly return rate (decorative; the caption carries it). */
export function ReturnSparkline({ series, sample = false }: { series: RatePoint[]; sample?: boolean }) {
  const { isRTL } = useT();
  const { ref, show, reduced } = useReveal<HTMLDivElement>();
  const W = 192;
  const H = 56;
  const P = 6;
  const rates = series.map((p) => p.rate);
  const lo = Math.min(...rates);
  const hi = Math.max(...rates);
  const n = series.length;
  const x = (i: number) => {
    const v = P + (i * (W - P * 2)) / (n - 1);
    return isRTL ? W - v : v;
  };
  const y = (r: number) => P + (1 - (r - lo) / (hi - lo || 1)) * (H - P * 2);
  const d = smoothPath(series.map((p, i) => [x(i), y(p.rate)] as const));

  return (
    <div ref={ref} aria-hidden className="h-[3.5rem] w-[12rem]">
      <svg viewBox={`0 0 ${W} ${H}`} className="size-full overflow-visible">
        <motion.path
          d={d}
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ stroke: "var(--ink-subtle)" }}
          initial={{ pathLength: reduced ? 1 : 0 }}
          animate={{ pathLength: show ? 1 : 0 }}
          transition={reduced ? { duration: 0 } : { duration: 1.2, delay: 0.3, ease: EASE_OUT }}
        />
        <motion.circle
          cx={x(n - 1)}
          cy={y(rates[n - 1])}
          r={4.5}
          strokeWidth={2}
          style={{ fill: sample ? "var(--ink-subtle)" : "var(--terracotta)", stroke: "var(--card)" }}
          initial={{ opacity: reduced ? 1 : 0 }}
          animate={{ opacity: show ? 1 : 0 }}
          transition={reduced ? { duration: 0 } : { duration: 0.3, delay: 1.3 }}
        />
      </svg>
    </div>
  );
}
