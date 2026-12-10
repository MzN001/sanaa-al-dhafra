"use client";

import { motion, useReducedMotion } from "motion/react";
import { SaduBand } from "@/components/brand/SaduBand";
import { cn } from "@/lib/cn";

/**
 * Hero plate: a restrained topographic print of the Liwa dune field running up
 * to the Gulf coast. Fine-line contour rings (every fourth one an index
 * contour), a hatched water plane, a hairline graticule, one flat orange disc
 * and a Sadu band along the foot. Tokens only; render it inside `.paper` so it
 * stays a light print in dark mode. Motion is a single short fade.
 */

const W = 600;
const H = 560;
const r1 = (n: number) => Math.round(n * 10) / 10;

const LINE = "color-mix(in oklab, var(--ink) 34%, transparent)";
const INDEX = "color-mix(in oklab, var(--ink) 62%, transparent)";
const FAINT = "color-mix(in oklab, var(--ink) 11%, transparent)";

/** Closed smooth path (Catmull-Rom → cubic Bézier) through the points. */
function closedPath(pts: Array<[number, number]>): string {
  const n = pts.length;
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = r1(p1[0] + (p2[0] - p0[0]) / 6);
    const c1y = r1(p1[1] + (p2[1] - p0[1]) / 6);
    const c2x = r1(p2[0] - (p3[0] - p1[0]) / 6);
    const c2y = r1(p2[1] - (p3[1] - p1[1]) / 6);
    d += ` C${c1x} ${c1y} ${c2x} ${c2y} ${p2[0]} ${p2[1]}`;
  }
  return `${d} Z`;
}

type Hill = { cx: number; cy: number; sx: number; sy: number; rot: number; rings: number; step: number; r0: number; seed: number };

/** Dune crests: long, wind-stretched (NW–SE) like the Liwa megadunes. */
const HILLS: Hill[] = [
  { cx: 170, cy: 380, sx: 1.7, sy: 0.82, rot: -0.42, rings: 11, step: 13, r0: 8, seed: 1 },
  { cx: 430, cy: 330, sx: 1.55, sy: 0.78, rot: -0.36, rings: 9, step: 12.5, r0: 7, seed: 2.3 },
  { cx: 330, cy: 500, sx: 1.9, sy: 0.7, rot: -0.3, rings: 8, step: 12, r0: 6, seed: 3.7 },
  { cx: 520, cy: 510, sx: 1.4, sy: 0.8, rot: -0.5, rings: 6, step: 12, r0: 6, seed: 5.1 },
];

function ring(h: Hill, k: number): string {
  const r = h.r0 + k * h.step;
  const pts: Array<[number, number]> = [];
  const N = 40;
  const cos = Math.cos(h.rot);
  const sin = Math.sin(h.rot);
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const wobble = 1 + 0.07 * Math.sin(3 * t + h.seed + k * 0.22) + 0.05 * Math.cos(2 * t + h.seed * 1.7) + 0.025 * Math.sin(5 * t + k * 0.5);
    const x = Math.cos(t) * r * h.sx * wobble;
    const y = Math.sin(t) * r * h.sy * wobble;
    pts.push([r1(h.cx + x * cos - y * sin), r1(h.cy + x * sin + y * cos)]);
  }
  return closedPath(pts);
}

const CONTOURS = HILLS.flatMap((h, hi) => Array.from({ length: h.rings }, (_, k) => ({ key: `${hi}-${k}`, d: ring(h, k), index: k % 4 === 3 })));

/** Coastline, west → east, and the water plane above it. */
const COAST = "M0 150 C60 138 110 162 170 150 C230 138 260 112 318 118 C372 124 400 150 452 142 C504 134 548 108 600 116";
const WATER = `${COAST} L600 0 L0 0 Z`;

export function DesertScene({ className, label }: { className?: string; label: string }) {
  const reduced = useReducedMotion();
  const fade = reduced ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.9, delay: 0.5, ease: "easeOut" as const } };

  return (
    <div className={cn("bg-card", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className="block size-full">
        <defs>
          <pattern id="plate-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M0 5.5 H6" strokeWidth="0.6" style={{ stroke: FAINT }} />
          </pattern>
          <clipPath id="plate-land">
            <path d={`${COAST} L600 ${H} L0 ${H} Z`} />
          </clipPath>
        </defs>

        {/* Water plane */}
        <path d={WATER} style={{ fill: "color-mix(in oklab, var(--ink) 5%, var(--card))" }} />
        <path d={WATER} fill="url(#plate-hatch)" />

        {/* Graticule */}
        <g strokeWidth="0.6" style={{ stroke: FAINT }}>
          {[100, 250, 400, 550].map((x) => (
            <line key={`v${x}`} x1={x} y1={0} x2={x} y2={H} vectorEffect="non-scaling-stroke" />
          ))}
          {[90, 230, 370, 510].map((y) => (
            <line key={`h${y}`} x1={0} y1={y} x2={W} y2={y} vectorEffect="non-scaling-stroke" />
          ))}
        </g>

        {/* Flat sun disc over the Gulf */}
        <circle cx="196" cy="84" r="50" style={{ fill: "var(--terracotta)" }} />

        {/* Coastline */}
        <path d={COAST} fill="none" strokeWidth="1.2" style={{ stroke: INDEX }} vectorEffect="non-scaling-stroke" />

        {/* Dune contours */}
        <motion.g {...fade} clipPath="url(#plate-land)" fill="none">
          {CONTOURS.map((c) => (
            <path key={c.key} d={c.d} strokeWidth={c.index ? 1.1 : 0.7} style={{ stroke: c.index ? INDEX : LINE }} vectorEffect="non-scaling-stroke" />
          ))}
        </motion.g>

        {/* Survey marks */}
        <g style={{ fill: "var(--ink)" }}>
          <path d="M165 376 l5 -9 l5 9 z" />
          <path d="M425 326 l5 -9 l5 9 z" />
        </g>
        <g className="tabular" style={{ fill: "color-mix(in oklab, var(--ink) 55%, transparent)", fontSize: 9, letterSpacing: "0.08em" }}>
          <text x={256} y={84} direction="ltr">24°N</text>
          <text x={106} y={224} direction="ltr">23°50′</text>
          <text x={256} y={H - 30} direction="ltr">53°40′E</text>
        </g>
      </svg>
      <SaduBand variant="band" tone="ink" height={10} className="!absolute inset-x-0 bottom-0 opacity-80" />
    </div>
  );
}
