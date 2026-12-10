/**
 * Pure map maths for the Explore map: view boxes (overview / town zoom),
 * pin de-overlap and greedy label placement. Everything here is in either
 * MAP units (the shared 1000×620 data space) or screen PX — never mixed
 * without an explicit conversion.
 */

import type { Host, TownId } from "@/data/aldhafra";
import { hosts as allHosts, towns } from "@/data/aldhafra";

export type Box = { x: number; y: number; w: number; h: number };
export type Size = { w: number; h: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type Offset = { dx: number; dy: number };

/** Region that must be visible in the overview (towns + label room). */
const OVERVIEW_CONTENT = { minX: 70, minY: 92, maxX: 960, maxY: 556 };
/** The drawable world: land/sea are painted generously beyond the data space. */
const WORLD = { minX: 0, maxX: 1000, minY: 0, maxY: 760 };

function fitBox(minX: number, minY: number, maxX: number, maxY: number, aspect: number, minW = 0): Box {
  let w = Math.max(maxX - minX, minW);
  let h = maxY - minY;
  if (w / h < aspect) w = h * aspect;
  else h = w / aspect;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  let x = cx - w / 2;
  let y = cy - h / 2;
  if (w <= WORLD.maxX - WORLD.minX) x = Math.min(Math.max(x, WORLD.minX), WORLD.maxX - w);
  if (h <= WORLD.maxY - WORLD.minY) y = Math.min(Math.max(y, WORLD.minY), WORLD.maxY - h);
  return { x: round(x), y: round(y), w: round(w), h: round(h) };
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Screen-space breathing room around the overview content. */
const EDGE_PAD_PX = 22;

export function overviewBox(size: Size): Box {
  const c = OVERVIEW_CONTENT;
  const aspect = size.w / size.h;
  // Keep a fixed on-screen margin so edge clusters (Al Sila') are never cut
  // off on narrow phones, where one map unit is only ~0.35px.
  const first = fitBox(c.minX, c.minY, c.maxX, c.maxY, aspect);
  // …but never wider than the painted world (1000 units), or a bare strip shows.
  const pad = Math.min((EDGE_PAD_PX * first.w) / Math.max(size.w, 1), (WORLD.maxX - WORLD.minX - (c.maxX - c.minX)) / 2);
  return fitBox(c.minX - pad, c.minY - pad, c.maxX + pad, c.maxY + pad, aspect);
}

/** Zoom box around every host of a town (all hosts, so the zoom is stable across filters). */
export function townBox(town: TownId, size: Size): Box {
  const t = towns.find((x) => x.id === town)!;
  const pts: Array<[number, number]> = [[t.x, t.y], ...allHosts.filter((h) => h.town === town).map((h) => [h.x, h.y] as [number, number])];
  for (const s of t.stops ?? []) pts.push([s.x, s.y]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const pad = 58;
  return fitBox(Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad, size.w / size.h, 290);
}

export function toPx(box: Box, size: Size, x: number, y: number) {
  return { x: ((x - box.x) / box.w) * size.w, y: ((y - box.y) / box.h) * size.h };
}

/**
 * Push pins apart (screen px) so their visible discs never overlap, keeping
 * each as close to its true location as possible. Deterministic.
 */
export function relaxPins(list: Host[], box: Box, size: Size, minDist: number, margin: number): Record<string, Offset> {
  const base = list.map((h) => toPx(box, size, h.x, h.y));
  const q = base.map((p, i) => ({ x: p.x + ((i % 3) - 1) * 0.01, y: p.y + ((i % 2) - 0.5) * 0.01 }));
  for (let iter = 0; iter < 80; iter++) {
    let moved = false;
    for (let i = 0; i < q.length; i++) {
      for (let j = i + 1; j < q.length; j++) {
        const dx = q[j].x - q[i].x;
        const dy = q[j].y - q[i].y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d < minDist) {
          const push = (minDist - d) / 2 + 0.1;
          const ux = dx / d;
          const uy = dy / d;
          q[i].x -= ux * push;
          q[i].y -= uy * push;
          q[j].x += ux * push;
          q[j].y += uy * push;
          moved = true;
        }
      }
    }
    for (const p of q) {
      p.x = Math.min(Math.max(p.x, margin), size.w - margin);
      p.y = Math.min(Math.max(p.y, margin), size.h - margin);
    }
    if (!moved) break;
  }
  const out: Record<string, Offset> = {};
  list.forEach((h, i) => {
    out[h.id] = { dx: round(q[i].x - base[i].x), dy: round(q[i].y - base[i].y) };
  });
  return out;
}

/* ------------------------------------------------------------- labels */

export type Side = "right" | "left" | "below" | "above" | "br" | "bl" | "tr" | "tl";
const ALL_SIDES: Side[] = ["right", "below", "left", "above", "br", "bl", "tr", "tl"];

export type LabelInput = {
  id: string;
  /** Anchor centre in px. */
  ax: number;
  ay: number;
  /** Radius of the marker the label belongs to (px). */
  r: number;
  w: number;
  h: number;
  prefer?: Side[];
  /** Fixed labels (region names) are not moved, only used as obstacles. */
  fixed?: boolean;
};

function candidate(side: Side, l: LabelInput, gap: number): Offset {
  const { r, w, h } = l;
  const d = r + gap;
  const k = d * 0.72;
  switch (side) {
    case "right":
      return { dx: d, dy: -h / 2 };
    case "left":
      return { dx: -d - w, dy: -h / 2 };
    case "below":
      return { dx: -w / 2, dy: d };
    case "above":
      return { dx: -w / 2, dy: -d - h };
    case "br":
      return { dx: k, dy: k - 2 };
    case "bl":
      return { dx: -k - w, dy: k - 2 };
    case "tr":
      return { dx: k, dy: -k - h + 2 };
    case "tl":
      return { dx: -k - w, dy: -k - h + 2 };
  }
}

function overlap(a: Rect, b: Rect) {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return x * y;
}

/** Greedy placement: each label takes the cheapest of 8 positions around its marker. Returns offsets of the label's top-left corner from its anchor. */
export function placeLabels(labels: LabelInput[], obstacles: Rect[], size: Size, gap = 6): Record<string, Offset> {
  const placed: Rect[] = [];
  const out: Record<string, Offset> = {};
  const inset = 4;
  for (const l of labels) {
    if (l.fixed) {
      const off = { dx: -l.w / 2, dy: -l.h / 2 };
      out[l.id] = off;
      placed.push({ x: l.ax + off.dx, y: l.ay + off.dy, w: l.w, h: l.h });
    }
  }
  for (const l of labels) {
    if (l.fixed) continue;
    const sides = [...(l.prefer ?? []), ...ALL_SIDES.filter((s) => !l.prefer?.includes(s))];
    let chosen: Offset = candidate(sides[0], l, gap);
    let bestCost = Infinity;
    for (let idx = 0; idx < sides.length; idx++) {
      const off = candidate(sides[idx], l, gap);
      const rect = { x: l.ax + off.dx, y: l.ay + off.dy, w: l.w, h: l.h };
      let cost = idx * 24;
      for (const p of placed) cost += overlap(rect, p) * 5;
      for (const o of obstacles) cost += overlap(rect, o) * 3;
      const inside = overlap(rect, { x: inset, y: inset, w: size.w - inset * 2, h: size.h - inset * 2 });
      cost += (l.w * l.h - inside) * 8;
      if (cost < bestCost) {
        bestCost = cost;
        chosen = off;
      }
    }
    out[l.id] = { dx: round(chosen.dx), dy: round(chosen.dy) };
    placed.push({ x: l.ax + chosen.dx, y: l.ay + chosen.dy, w: l.w, h: l.h });
  }
  return out;
}

export const circleRect = (x: number, y: number, r: number): Rect => ({ x: x - r, y: y - r, w: r * 2, h: r * 2 });

export function sameOffsets(a: Record<string, Offset>, b: Record<string, Offset>) {
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => b[k] && Math.abs(a[k].dx - b[k].dx) < 0.5 && Math.abs(a[k].dy - b[k].dy) < 0.5);
}
