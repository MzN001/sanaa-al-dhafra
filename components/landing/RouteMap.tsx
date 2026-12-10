"use client";

import { motion, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import type { CSSProperties } from "react";
import { MAP_SHAPES, routes, smoothPath, towns } from "@/data/aldhafra";
import type { RouteNodeId } from "@/data/aldhafra";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { nodeName, nodePoint } from "./trip";
import type { TripHop } from "./trip";

/** Token-derived paints (follow light / dark / high contrast). */
const PAINT = {
  sea: "color-mix(in oklab, var(--cat-guides) 13%, var(--card))",
  land: "color-mix(in oklab, var(--sand-deep) 75%, var(--card))",
  coast: "var(--line-strong)",
  road: "color-mix(in oklab, var(--ink) 18%, transparent)",
  route: "var(--terracotta)",
  pin: "var(--ink)",
  pinText: "var(--sand)",
} as const;

const NS: CSSProperties = { vectorEffect: "non-scaling-stroke" } as CSSProperties;

export type RouteMapStop = { node: RouteNodeId; hop: TripHop };

function hopPoints(hop: TripHop): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (const ref of hop.legs) {
    const leg = routes.find((r) => r.id === ref.id);
    if (!leg) continue;
    const p = (ref.reverse ? [...leg.points].reverse() : [...leg.points]) as Array<[number, number]>;
    if (pts.length && pts[pts.length - 1][0] === p[0][0] && pts[pts.length - 1][1] === p[0][1]) p.shift();
    pts.push(...p);
  }
  return pts;
}

/** View box around the route, padded and widened to ~4:3 so short trips aren't over-zoomed. */
function fitBox(points: Array<[number, number]>, pad: number, ratio: number) {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  let x0 = Math.min(...xs) - pad;
  let x1 = Math.max(...xs) + pad;
  let y0 = Math.min(...ys) - pad;
  const y1 = Math.max(...ys) + pad;
  const minW = 320;
  if (x1 - x0 < minW) {
    const c = (x0 + x1) / 2;
    x0 = c - minW / 2;
    x1 = c + minW / 2;
  }
  let w = x1 - x0;
  let h = y1 - y0;
  if (w / h < ratio) {
    const c = (x0 + x1) / 2;
    w = h * ratio;
    x0 = c - w / 2;
  } else {
    const c = (y0 + y1) / 2;
    h = w / ratio;
    y0 = c - h / 2;
  }
  return { x: x0, y: y0, w, h };
}

export type RouteMapProps = {
  start: RouteNodeId;
  stops: RouteMapStop[];
  /** Re-run the draw-in animation when this changes. */
  drawKey?: string;
  /** Aspect ratio (w/h) of the box it fills. */
  ratio?: number;
  /** Show town labels next to pins. */
  labels?: boolean;
  /** Seconds before the draw starts. */
  delay?: number;
  className?: string;
  title?: string;
};

/**
 * Stylised Al Dhafra map (shared geometry from data/aldhafra) with the trip
 * drawn in burnt orange and numbered stops. North-up; never mirrored in RTL.
 */
export function RouteMap({ start, stops, drawKey = "", ratio = 4 / 3, labels = true, delay = 0.1, className, title }: RouteMapProps) {
  const { l } = useT();
  const reduced = useReducedMotion();
  const geo = useMemo(() => {
    const hops = stops.map((s) => ({ s, pts: hopPoints(s.hop) }));
    const all: Array<[number, number]> = [nodePoint(start), ...stops.map((s) => nodePoint(s.node)), ...hops.flatMap((h) => h.pts)];
    const box = fitBox(all, 64, ratio);
    // Stops that share a place are fanned out a little so each number stays readable.
    const seen = new Map<string, number>();
    const pins = stops.map((s, i) => {
      const [x, y] = nodePoint(s.node);
      const k = seen.get(s.node) ?? 0;
      seen.set(s.node, k + 1);
      return { i, node: s.node, x: x + k * box.w * 0.055, y: y - k * box.w * 0.02 };
    });
    return { hops, box, pins };
  }, [start, stops, ratio]);

  const { box } = geo;
  const r = box.w * 0.032;
  const fs = box.w * 0.036;
  const [sx, sy] = nodePoint(start);
  const per = reduced ? 0 : 0.55;
  const townIds = new Set<string>([start, ...stops.map((s) => s.node)]);

  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={title}
      className={cn("block size-full", className)}
    >
      <rect x={box.x - 10} y={box.y - 10} width={box.w + 20} height={box.h + 20} style={{ fill: PAINT.sea }} />
      <path d={MAP_SHAPES.land} style={{ fill: PAINT.land }} />
      <rect x="0" y="600" width="1000" height="400" style={{ fill: PAINT.land }} />
      {MAP_SHAPES.dunes.map((d) => (
        <path key={d} d={d} fill="none" strokeWidth={1.2} strokeLinecap="round" style={{ ...NS, stroke: PAINT.road }} />
      ))}
      <path d={MAP_SHAPES.coastline} fill="none" strokeWidth={1.2} style={{ ...NS, stroke: PAINT.coast }} />
      <path d={MAP_SHAPES.delma} strokeWidth={1.2} style={{ ...NS, fill: PAINT.land, stroke: PAINT.coast }} />
      {routes.map((leg) => (
        <path
          key={leg.id}
          d={leg.d}
          fill="none"
          strokeWidth={1.4}
          strokeDasharray={leg.vehicle === "4x4" || leg.mode === "ferry" ? "2 5" : undefined}
          strokeLinecap="round"
          style={{ ...NS, stroke: PAINT.road }}
        />
      ))}

      {/* Town dots for context */}
      {towns
        .filter((t) => !townIds.has(t.id))
        .map((t) => (
          <g key={t.id}>
            <circle cx={t.x} cy={t.y} r={r * 0.28} style={{ fill: "var(--ink-subtle)" }} />
            {labels && (
              <text x={t.x + r * 0.6} y={t.y + fs * 0.35} fontSize={fs * 0.78} style={{ fill: "var(--ink-subtle)" }} className="font-sans">
                {l(t.name)}
              </text>
            )}
          </g>
        ))}

      {/* The route, hop by hop */}
      {geo.hops.map(({ pts }, i) =>
        pts.length > 1 ? (
          <motion.path
            key={`${drawKey}-${i}`}
            d={smoothPath(pts, 0.4)}
            fill="none"
            strokeWidth={box.w * 0.011}
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ stroke: PAINT.route }}
            initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: per * 1.4, delay: delay + i * per, ease: EASE_OUT }}
          />
        ) : null,
      )}

      {/* Start */}
      <g>
        <circle cx={sx} cy={sy} r={r * 0.9} style={{ fill: PAINT.sea, stroke: PAINT.pin }} strokeWidth={2} vectorEffect="non-scaling-stroke" />
        <circle cx={sx} cy={sy} r={r * 0.36} style={{ fill: PAINT.pin }} />
      </g>

      {/* Numbered stops */}
      {geo.pins.map((p) => (
        <motion.g
          key={`${drawKey}-pin-${p.i}`}
          initial={{ opacity: reduced ? 1 : 0, scale: reduced ? 1 : 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, delay: delay + (p.i + 0.8) * per, ease: EASE_OUT }}
          style={{ transformOrigin: `${p.x}px ${p.y}px`, transformBox: "view-box" }}
        >
          <circle cx={p.x} cy={p.y} r={r} style={{ fill: PAINT.pin, stroke: "var(--card)" }} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          <text x={p.x} y={p.y + fs * 0.36} fontSize={fs} textAnchor="middle" style={{ fill: PAINT.pinText }} className="font-display font-medium">
            {p.i + 1}
          </text>
        </motion.g>
      ))}

      {labels &&
        [...new Set([start, ...stops.map((s) => s.node)])].map((n) => {
          const [x, y] = nodePoint(n);
          return (
            <text key={`lbl-${n}`} x={x} y={y - r * 1.5} fontSize={fs * 0.82} textAnchor="middle" style={{ fill: "var(--ink)", paintOrder: "stroke", stroke: PAINT.land, strokeWidth: fs * 0.25 }} className="font-sans font-medium">
              {l(nodeName(n))}
            </text>
          );
        })}
    </svg>
  );
}

/** Indefinite route-drawing animation for the loading state (Liwa → Madinat Zayed → Al Marfa). */
export function RouteDrawing({ className, label }: { className?: string; label: string }) {
  const reduced = useReducedMotion();
  const d = useMemo(() => {
    const pick = (id: string, rev = false) => {
      const leg = routes.find((r) => r.id === id)!;
      return (rev ? [...leg.points].reverse() : [...leg.points]) as Array<[number, number]>;
    };
    const pts = [...pick("e45-mz-liwa", true), ...pick("e45-marfa-mz", true).slice(1)];
    return smoothPath(pts, 0.4);
  }, []);
  return (
    <svg viewBox="540 200 340 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label} className={cn("block size-full", className)}>
      <rect x="540" y="160" width="340" height="360" style={{ fill: PAINT.sea }} />
      <path d={MAP_SHAPES.land} style={{ fill: PAINT.land }} />
      <rect x="0" y="600" width="1000" height="400" style={{ fill: PAINT.land }} />
      <path d={MAP_SHAPES.coastline} fill="none" strokeWidth={1.2} style={{ ...NS, stroke: PAINT.coast }} />
      {routes.map((leg) => (
        <path key={leg.id} d={leg.d} fill="none" strokeWidth={1.4} style={{ ...NS, stroke: PAINT.road }} />
      ))}
      <motion.path
        d={d}
        fill="none"
        strokeWidth={5}
        strokeLinecap="round"
        style={{ stroke: PAINT.route }}
        initial={{ pathLength: reduced ? 1 : 0 }}
        animate={reduced ? { pathLength: 1 } : { pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
        transition={reduced ? { duration: 0 } : { duration: 2.2, times: [0, 0.75, 1], repeat: Infinity, ease: "easeInOut" }}
      />
      {(["liwa", "madinat-zayed", "al-marfa"] as const).map((id, i) => {
        const [x, y] = nodePoint(id);
        return (
          <motion.circle
            key={id}
            cx={x}
            cy={y}
            r={9}
            style={{ fill: PAINT.pin }}
            animate={reduced ? undefined : { opacity: [0.25, 1, 0.25] }}
            transition={{ duration: 2.2, delay: i * 0.6, repeat: Infinity }}
          />
        );
      })}
    </svg>
  );
}
