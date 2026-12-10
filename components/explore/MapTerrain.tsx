"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties, Ref } from "react";
import type { RouteLeg, Vehicle } from "@/data/aldhafra";
import { MAP_SHAPES, isLegPassable, routes } from "@/data/aldhafra";
import { useIntroPhase } from "@/lib/intro";
import { EASE_OUT } from "@/lib/motion";

/** Token-derived map paints (no raw hex: high contrast swaps the vars). */
export const MAP_PAINT = {
  sea: "color-mix(in oklab, var(--cat-guides) 15%, var(--card))",
  seaLine: "color-mix(in oklab, var(--cat-guides) 28%, var(--card))",
  land: "color-mix(in oklab, var(--sand-deep) 72%, var(--card))",
  dune: "color-mix(in oklab, var(--cat-farms) 32%, transparent)",
  dot: "color-mix(in oklab, var(--cat-farms) 22%, transparent)",
  coast: "var(--line-strong)",
  road: "var(--ink-muted)",
  casing: "var(--card)",
  track: "var(--terracotta)",
  trackOff: "var(--line-strong)",
  ferry: "var(--cat-guides)",
  oasis: "var(--emerald)",
} as const;

const OASES: Array<[number, number]> = [
  [616, 478],
  [654, 492],
  [694, 497],
  [736, 492],
  [776, 482],
  [816, 474],
  [856, 474],
  [894, 484],
];

const WAVES = [
  "M470,92 C500,84 530,84 560,92",
  "M640,120 C670,112 700,112 730,120",
  "M120,150 C150,142 180,142 210,150",
  "M760,70 C790,62 820,62 850,70",
];

const NS: CSSProperties = { vectorEffect: "non-scaling-stroke" } as CSSProperties;

export type LegStyle = { stroke: string; width: number; dash?: string; opacity: number; casing: boolean };

export function legStyle(leg: RouteLeg, vehicle: Vehicle): LegStyle {
  if (leg.mode === "ferry") return { stroke: MAP_PAINT.ferry, width: 2.5, dash: "7 6", opacity: 0.9, casing: false };
  if (leg.vehicle === "4x4") {
    return isLegPassable(leg, vehicle)
      ? { stroke: MAP_PAINT.track, width: 3, dash: "1 6", opacity: 1, casing: false }
      : { stroke: MAP_PAINT.trackOff, width: 2.5, dash: "1 6", opacity: 0.75, casing: false };
  }
  return { stroke: MAP_PAINT.road, width: 2.5, opacity: 0.8, casing: true };
}

export type MapTerrainProps = {
  vehicle: Vehicle;
  /** Initial viewBox (the live value is written imperatively by RegionMap). */
  initialViewBox: string;
  svgRef: Ref<SVGSVGElement>;
};

/**
 * Decorative SVG layer: sea, land with dune texture, Liwa crescent, Delma,
 * coastline and route legs that draw in after the intro. Strokes use
 * non-scaling-stroke so they stay crisp at every zoom. NOT mirrored in RTL.
 */
export function MapTerrain({ vehicle, initialViewBox, svgRef }: MapTerrainProps) {
  const reduced = useReducedMotion();
  const ready = useIntroPhase() === "done";

  return (
    <svg
      ref={svgRef}
      viewBox={initialViewBox}
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
      className="absolute inset-0 size-full"
    >
      <defs>
        <pattern id="explore-dune-dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.1" style={{ fill: MAP_PAINT.dot }} />
          <circle cx="12" cy="12" r="0.8" style={{ fill: MAP_PAINT.dot }} />
        </pattern>
        {routes.map((leg, i) => (
          <mask key={leg.id} id={`explore-mask-${leg.id}`} maskUnits="userSpaceOnUse" x="-500" y="-500" width="2000" height="1800">
            <motion.path
              d={leg.d}
              fill="none"
              stroke="white"
              strokeWidth={44}
              strokeLinecap="butt"
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ pathLength: ready || reduced ? 1 : 0 }}
              transition={{ duration: reduced ? 0 : 1.1, delay: reduced ? 0 : 0.25 + i * 0.11, ease: EASE_OUT }}
            />
          </mask>
        ))}
      </defs>

      {/* Sea */}
      <rect x="-500" y="-500" width="2000" height="1800" style={{ fill: MAP_PAINT.sea }} />
      {WAVES.map((d) => (
        <path key={d} d={d} fill="none" strokeWidth={1.5} strokeLinecap="round" style={{ ...NS, stroke: MAP_PAINT.seaLine }} />
      ))}

      {/* Land (+ a southern extension so tall/zoomed views never show sea below the desert) */}
      <path d={MAP_SHAPES.land} style={{ fill: MAP_PAINT.land }} />
      <rect x="0" y="600" width="1000" height="700" style={{ fill: MAP_PAINT.land }} />
      <path d={MAP_SHAPES.land} fill="url(#explore-dune-dots)" />
      <rect x="0" y="600" width="1000" height="700" fill="url(#explore-dune-dots)" />

      {/* Dune ridges */}
      {MAP_SHAPES.dunes.map((d) => (
        <path key={d} d={d} fill="none" strokeWidth={1.5} strokeLinecap="round" style={{ ...NS, stroke: MAP_PAINT.dune }} />
      ))}

      {/* Liwa crescent: soft band + oasis dots */}
      <path d={MAP_SHAPES.liwaCrescent} fill="none" strokeWidth={22} strokeLinecap="round" style={{ stroke: MAP_PAINT.oasis, opacity: 0.1 }} />
      {OASES.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={3.2} style={{ fill: MAP_PAINT.oasis, opacity: 0.4 }} />
      ))}

      {/* Coast, Delma, islets */}
      <path d={MAP_SHAPES.coastline} fill="none" strokeWidth={1.5} style={{ ...NS, stroke: MAP_PAINT.coast }} />
      {[MAP_SHAPES.delma, ...MAP_SHAPES.islets].map((d) => (
        <path key={d} d={d} strokeWidth={1.5} style={{ ...NS, fill: MAP_PAINT.land, stroke: MAP_PAINT.coast }} />
      ))}

      {/* Routes: casing, then line; revealed by the draw-in mask */}
      {routes.map((leg) => {
        const s = legStyle(leg, vehicle);
        const transition = "stroke 400ms ease, opacity 400ms ease";
        return (
          <g key={leg.id} mask={`url(#explore-mask-${leg.id})`}>
            {s.casing && (
              <path d={leg.d} fill="none" strokeWidth={s.width + 3.5} strokeLinecap="round" strokeLinejoin="round" style={{ ...NS, stroke: MAP_PAINT.casing }} />
            )}
            <path
              d={leg.d}
              fill="none"
              strokeWidth={s.width}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={s.dash}
              style={{ ...NS, stroke: s.stroke, opacity: s.opacity, transition }}
            />
          </g>
        );
      })}
    </svg>
  );
}
