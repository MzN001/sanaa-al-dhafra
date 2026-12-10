"use client";

import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { Minimize2, Mountain, Ship } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { Host, TownId, Vehicle } from "@/data/aldhafra";
import { categories, getCategory, getStop, towns } from "@/data/aldhafra";
import { Button } from "@/components/ui/Button";
import { Tooltip } from "@/components/ui/Tooltip";
import { EXPLORE_STRINGS, fill } from "@/components/explore/strings";
import type { Box, LabelInput, Offset, Rect, Side, Size } from "@/components/explore/geometry";
import { circleRect, overviewBox, placeLabels, relaxPins, sameOffsets, toPx, townBox } from "@/components/explore/geometry";
import { useElementSize, useLabelSizes } from "@/components/explore/hooks";
import { MapTerrain } from "@/components/explore/MapTerrain";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";

/* ------------------------------------------------------------ constants */

const DEFAULT_SIZE: Size = { w: 800, h: 500 };
const INITIAL_BOX = overviewBox(DEFAULT_SIZE);
const INITIAL_VIEWBOX = `${INITIAL_BOX.x} ${INITIAL_BOX.y} ${INITIAL_BOX.w} ${INITIAL_BOX.h}`;
const INITIAL_VARS = {
  "--bx": String(INITIAL_BOX.x),
  "--by": String(INITIAL_BOX.y),
  "--bw": String(INITIAL_BOX.w),
  "--bh": String(INITIAL_BOX.h),
} as CSSProperties;

/** Preferred label sides per town (the placer still avoids collisions). */
const TOWN_LABEL_PREFS: Record<TownId, Side[]> = {
  "al-sila": ["below", "br"],
  delma: ["right", "tr"],
  ghayathi: ["above", "tl"],
  "al-marfa": ["above", "tr"],
  "madinat-zayed": ["right", "br"],
  liwa: ["left", "bl"],
};

const TAL_MOREB = getStop("tal-moreb")!;
const FERRY_BADGE = { x: 352, y: 190 };
const SEA_LABEL = { x: 575, y: 150 };
const DESERT_LABEL = { x: 470, y: 552 };

/** Overlay position from map units; the box lives in CSS vars so zoom needs no re-render. */
const pos = (x: number, y: number): CSSProperties => ({
  insetInlineStart: `calc((${x} - var(--bx)) / var(--bw) * 100%)`,
  top: `calc((${y} - var(--by)) / var(--bh) * 100%)`,
});

const lerp = (a: Box, b: Box, t: number): Box => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  w: a.w + (b.w - a.w) * t,
  h: a.h + (b.h - a.h) * t,
});

const HALO =
  "[text-shadow:0_0_2px_var(--card),0_0_4px_var(--card),0_0_8px_var(--card)]";

/* ------------------------------------------------------------ component */

export type RegionMapProps = {
  /** Hosts matching category + POD filters (all towns). */
  hosts: Host[];
  vehicle: Vehicle;
  focusTown: TownId | null;
  selectedId: string | null;
  /** Changes whenever a card asks its pin to pulse. */
  pulseKey: number;
  onTownSelect: (town: TownId) => void;
  onPinSelect: (host: Host) => void;
  onZoomOut: () => void;
  /** Frame sizing (default: 4/3 on phones, 16/10 from sm). */
  className?: string;
  /** Id of a text that explains how to use the map (aria-describedby). */
  describedBy?: string;
  /** Overlays inside the frame (e.g. the legend disclosure). */
  children?: ReactNode;
};

/**
 * Stylised Al Dhafra map. SVG terrain underneath; markers, pins and labels
 * are real HTML (buttons, rem-sized, Large-Text aware) in an LTR overlay
 * positioned from CSS variables that hold the animated view box.
 * Overview: one cluster button per town. Town zoom: individual host pins,
 * de-overlapped, with leader lines to their true location.
 */
export function RegionMap({ hosts, vehicle, focusTown, selectedId, pulseKey, onTownSelect, onPinSelect, onZoomOut, className, describedBy, children }: RegionMapProps) {
  const { t, l, tn, isRTL } = useT();
  const s = useStrings(EXPLORE_STRINGS);
  const { largeText } = usePrefs();
  const reduced = useReducedMotion();
  const { ref: frameRef, size } = useElementSize<HTMLDivElement>();
  const { register, measure, tick } = useLabelSizes();
  const svgRef = useRef<SVGSVGElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<Box>(INITIAL_BOX);
  const firstApply = useRef(true);

  const sz = size ?? DEFAULT_SIZE;
  const rem = 16 * (largeText ? 1.2 : 1);
  const target = useMemo(() => (focusTown ? townBox(focusTown, sz) : overviewBox(sz)), [focusTown, sz]);

  /* ---- animate the view box (SVG viewBox + CSS vars, no React renders) */
  const measured = size !== null;
  useEffect(() => {
    if (!measured) return;
    const apply = (b: Box) => {
      boxRef.current = b;
      svgRef.current?.setAttribute("viewBox", `${b.x} ${b.y} ${b.w} ${b.h}`);
      const st = layerRef.current?.style;
      if (st) {
        st.setProperty("--bx", String(b.x));
        st.setProperty("--by", String(b.y));
        st.setProperty("--bw", String(b.w));
        st.setProperty("--bh", String(b.h));
      }
    };
    if (firstApply.current || reduced) {
      firstApply.current = false;
      apply(target);
      return;
    }
    const from = boxRef.current;
    const ctl = animate(0, 1, { duration: 0.85, ease: EASE_OUT, onUpdate: (p) => apply(lerp(from, target, p)) });
    return () => ctl.stop();
  }, [measured, target, reduced]);

  /* ---- data per town */
  const byTown = useMemo(() => {
    const m = new Map<TownId, Host[]>();
    for (const t of towns) m.set(t.id, []);
    for (const h of hosts) m.get(h.town)!.push(h);
    return m;
  }, [hosts]);

  const pins = useMemo(() => (focusTown ? (byTown.get(focusTown) ?? []) : []), [byTown, focusTown]);
  const pinR = rem; // visible pin disc radius (2rem disc)
  const clusterR = 1.25 * rem;
  const pinOffsets = useMemo(() => relaxPins(pins, target, sz, pinR * 2 + 0.75 * rem, 1.75 * rem), [pins, target, sz, pinR, rem]);
  const selectedPin = pins.find((h) => h.id === selectedId) ?? null;

  /* ---- collision-free labels (measured in px, placed before paint) */
  const [placement, setPlacement] = useState<Record<string, Offset>>({});
  useLayoutEffect(() => {
    const at = (x: number, y: number) => toPx(target, sz, x, y);
    const labels: LabelInput[] = [];
    const obstacles: Rect[] = [];
    const add = (id: string, x: number, y: number, r: number, extra?: Partial<LabelInput>) => {
      const m = measure(id);
      if (m) labels.push({ id, ax: x, ay: y, r, w: m.w, h: m.h, ...extra });
    };

    const sea = at(SEA_LABEL.x, SEA_LABEL.y);
    add("region-sea", sea.x, sea.y, 0, { fixed: true });
    const desert = at(DESERT_LABEL.x, DESERT_LABEL.y);
    add("region-desert", desert.x, desert.y, 0, { fixed: true });

    const ferry = at(FERRY_BADGE.x, FERRY_BADGE.y);
    obstacles.push(circleRect(ferry.x, ferry.y, 0.9 * rem));

    // Selected pin callout first so it gets the best spot.
    if (selectedPin) {
      const p = at(selectedPin.x, selectedPin.y);
      const o = pinOffsets[selectedPin.id] ?? { dx: 0, dy: 0 };
      add("sel", p.x + o.dx, p.y + o.dy, pinR + 4, { prefer: ["above", "below", "right", "left"] });
    }
    for (const h of pins) {
      const p = at(h.x, h.y);
      const o = pinOffsets[h.id] ?? { dx: 0, dy: 0 };
      obstacles.push(circleRect(p.x + o.dx, p.y + o.dy, pinR + 2));
    }
    for (const t of towns) {
      const p = at(t.x, t.y);
      const focused = t.id === focusTown;
      const r = focused ? 0.5 * rem : clusterR;
      obstacles.push(circleRect(p.x, p.y, r));
      add(`town-${t.id}`, p.x, p.y, r + 2, { prefer: TOWN_LABEL_PREFS[t.id] });
    }
    const moreb = at(TAL_MOREB.x, TAL_MOREB.y);
    obstacles.push(circleRect(moreb.x, moreb.y, 0.75 * rem));
    add("stop-tal-moreb", moreb.x, moreb.y, 0.75 * rem, { prefer: ["below", "br", "right"] });

    const next = placeLabels(labels, obstacles, sz);
    setPlacement((prev) => (sameOffsets(prev, next) ? prev : next));
  }, [target, sz, tick, focusTown, selectedPin, pins, pinOffsets, pinR, clusterR, rem, measure, isRTL]);

  const labelStyle = (id: string): CSSProperties => {
    const p = placement[id];
    return p ? { translate: `${p.dx}px ${p.dy}px` } : { opacity: 0 };
  };
  const textDir = isRTL ? "rtl" : "ltr";

  const focusName = focusTown ? l(towns.find((t) => t.id === focusTown)!.name) : null;

  return (
    <div
      ref={frameRef}
      className={cn("relative isolate w-full overflow-hidden rounded-card border border-line bg-card shadow-card", className ?? "aspect-[4/3] sm:aspect-[16/10]")}
      // On a phone-width map, Large Text town names collide (six towns in
      // ~330px); cap them so the map stays readable. Text elsewhere still scales.
      style={{ "--map-label-max": sz.w < 480 ? "13px" : "100rem" } as CSSProperties}
    >
      <MapTerrain vehicle={vehicle} initialViewBox={INITIAL_VIEWBOX} svgRef={svgRef} />

      {/* Geographic overlay: physical (north-up, east-right), so it is pinned LTR.
          Everything inside is placed with PHYSICAL left/top on purpose: labels carry
          dir="rtl" in Arabic, and a logical start-* inset would then resolve to
          right:…, shifting every Arabic label by its own width. */}
      <div ref={layerRef} dir="ltr" role="group" aria-label={t("explore.mapLabel")} aria-describedby={describedBy} className="absolute inset-0" style={INITIAL_VARS}>
        {/* Region names (decorative) */}
        <div aria-hidden className="pointer-events-none absolute size-0" style={pos(SEA_LABEL.x, SEA_LABEL.y)}>
          <span
            ref={register("region-sea")}
            dir={textDir}
            className="absolute left-0 top-0 text-[0.75rem] font-medium tracking-[0.14em] whitespace-nowrap text-ink-muted uppercase opacity-80"
            style={labelStyle("region-sea")}
          >
            {t("explore.sea")}
          </span>
        </div>
        <div aria-hidden className="pointer-events-none absolute size-0" style={pos(DESERT_LABEL.x, DESERT_LABEL.y)}>
          <span
            ref={register("region-desert")}
            dir={textDir}
            className="absolute left-0 top-0 text-[0.75rem] font-medium tracking-[0.14em] whitespace-nowrap text-ink-muted uppercase opacity-80"
            style={labelStyle("region-desert")}
          >
            {t("explore.emptyQuarter")}
          </span>
        </div>

        {/* Ferry badge (decorative; the legend explains it) */}
        <div aria-hidden className="pointer-events-none absolute size-0" style={pos(FERRY_BADGE.x, FERRY_BADGE.y)}>
          <span className="absolute left-0 top-0 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line bg-card text-cat-guides shadow-card">
            <Ship className="size-4" strokeWidth={2} />
          </span>
        </div>

        {/* Tal Mor'eb landmark (4x4 only) */}
        <div
          className={cn("pointer-events-none absolute size-0 transition-opacity duration-500", vehicle === "sedan" && "opacity-55")}
          style={pos(TAL_MOREB.x, TAL_MOREB.y)}
        >
          <span aria-hidden className="absolute left-0 top-0 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line bg-card text-terracotta">
            <Mountain className="size-3.5" strokeWidth={2.2} />
          </span>
          <span
            ref={register("stop-tal-moreb")}
            dir={textDir}
            className={cn("absolute left-0 top-0 text-[0.8125rem] font-medium whitespace-nowrap text-ink-muted", HALO)}
            style={labelStyle("stop-tal-moreb")}
          >
            {l(TAL_MOREB.name)}
          </span>
        </div>

        {/* Towns: cluster buttons (overview) or a quiet centre dot (zoomed town) */}
        {towns.map((t) => {
          const list = byTown.get(t.id) ?? [];
          const focused = t.id === focusTown;
          const label = (
            <span
              ref={register(`town-${t.id}`)}
              dir={textDir}
              className={cn(
                "absolute left-1/2 top-1/2 font-semibold whitespace-nowrap text-ink transition-opacity duration-300",
                focused ? "text-base" : "text-[min(0.875rem,var(--map-label-max))]",
                HALO,
              )}
              style={labelStyle(`town-${t.id}`)}
            >
              {l(t.name)}
            </span>
          );
          if (focused) {
            return (
              <div key={t.id} className="pointer-events-none absolute size-0" style={pos(t.x, t.y)}>
                <span className="absolute left-0 top-0 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center">
                  <span aria-hidden className="size-3 rounded-full border-2 border-card bg-ink" />
                  {label}
                </span>
              </div>
            );
          }
          return (
            <div key={t.id} className="absolute size-0" style={pos(t.x, t.y)}>
              <TownCluster
                hosts={list}
                aria={list.length ? fill(s.townMarker, { town: l(t.name), places: tn("places", list.length) }) : fill(s.townMarkerNone, { town: l(t.name) })}
                onSelect={() => onTownSelect(t.id)}
                label={label}
              />
            </div>
          );
        })}

        {/* Host pins for the zoomed town */}
        <AnimatePresence>
          {pins.map((h, i) => {
            const o = pinOffsets[h.id] ?? { dx: 0, dy: 0 };
            const selected = h.id === selectedId;
            return (
              <motion.div
                key={h.id}
                className={cn("absolute size-0", selected ? "z-20" : "z-10")}
                style={pos(h.x, h.y)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.3, delay: reduced ? 0 : 0.45 + i * 0.04 } }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                <HostPin
                  host={h}
                  offset={o}
                  selected={selected}
                  dimmed={vehicle === "sedan" && !h.sedanOk}
                  pulseKey={pulseKey}
                  needsText={s.pinNeeds4x4}
                  name={l(h.name)}
                  category={l(getCategory(h.category).name)}
                  onSelect={() => onPinSelect(h)}
                />
                {selected && (
                  <span
                    ref={register("sel")}
                    aria-hidden
                    dir={textDir}
                    className="pointer-events-none absolute left-0 top-0 max-w-[15rem] truncate rounded-full border border-line bg-card px-3 py-1 text-sm font-semibold text-ink shadow-lift"
                    style={(() => {
                      const p = placement.sel;
                      return p ? { translate: `${p.dx + o.dx}px ${p.dy + o.dy}px` } : { opacity: 0 };
                    })()}
                  >
                    {l(h.name)}
                  </span>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Controls (follow the reading direction) */}
      <AnimatePresence>
        {focusTown && (
          <motion.div
            key="zoom-out"
            className="absolute start-3 top-3 z-20"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
          >
            <Button variant="secondary" icon={Minimize2} onClick={onZoomOut} className="bg-card shadow-card">
              {s.wholeRegion}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      {children}
      <p className="sr-only" aria-live="polite">
        {focusName ? fill(s.zoomedTo, { town: focusName }) : ""}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------ town cluster */

function TownCluster({
  hosts,
  aria,
  label,
  onSelect,
}: {
  hosts: Host[];
  aria: string;
  label: ReactNode;
  onSelect: () => void;
}) {
  const ring = useMemo(() => {
    if (!hosts.length) return "var(--line-strong)";
    let acc = 0;
    const stops: string[] = [];
    for (const c of categories) {
      const n = hosts.filter((h) => h.category === c.id).length;
      if (!n) continue;
      const from = (acc / hosts.length) * 100;
      acc += n;
      const to = (acc / hosts.length) * 100;
      stops.push(`${c.colorVar} ${from.toFixed(2)}% ${to.toFixed(2)}%`);
    }
    return `conic-gradient(${stops.join(", ")})`;
  }, [hosts]);

  return (
    <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2">
      <button
        type="button"
        onClick={onSelect}
        aria-label={aria}
        className="group/town relative grid size-11 place-items-center rounded-full"
      >
        <span
          aria-hidden
          className={cn(
            "grid size-10 place-items-center rounded-full p-[3px] shadow-card transition-transform duration-300 ease-out group-hover/town:scale-110",
            !hosts.length && "opacity-60",
          )}
          style={{ background: ring }}
        >
          <span className="tabular grid size-full place-items-center rounded-full bg-card text-sm font-semibold text-ink">{hosts.length}</span>
        </span>
        {label}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------ host pin */

function HostPin({
  host,
  offset,
  selected,
  dimmed,
  pulseKey,
  name,
  category,
  needsText,
  onSelect,
}: {
  host: Host;
  offset: Offset;
  selected: boolean;
  dimmed: boolean;
  pulseKey: number;
  name: string;
  category: string;
  needsText: string;
  onSelect: () => void;
}) {
  const cat = getCategory(host.category);
  const Icon = cat.icon;
  const len = Math.hypot(offset.dx, offset.dy);
  const angle = (Math.atan2(offset.dy, offset.dx) * 180) / Math.PI;
  const aria = [name, category, !host.sedanOk ? needsText : null].filter(Boolean).join(", ");

  return (
    <>
      {len > 6 && (
        <>
          <span
            aria-hidden
            className="absolute left-0 top-0 h-px origin-[0_50%] bg-ink-muted/60"
            style={{ width: len, transform: `rotate(${angle}deg)` }}
          />
          <span aria-hidden className="absolute left-0 top-0 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-muted" />
        </>
      )}
      <div className="absolute left-0 top-0" style={{ translate: `${offset.dx}px ${offset.dy}px` }}>
        <div className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2">
        <Tooltip label={name}>
          <button
            type="button"
            onClick={onSelect}
            aria-label={aria}
            aria-pressed={selected}
            className="group/pin relative grid size-11 place-items-center rounded-full"
          >
            {selected && (
              <motion.span
                key={pulseKey}
                aria-hidden
                className="absolute size-8 rounded-full border-2"
                style={{ borderColor: cat.colorVar }}
                initial={{ scale: 1, opacity: 0.7 }}
                animate={{ scale: 2.3, opacity: 0 }}
                transition={{ duration: 1.1, repeat: 2, ease: "easeOut" }}
              />
            )}
            <span
              aria-hidden
              className={cn(
                "relative grid size-8 place-items-center rounded-full shadow-card transition-[transform,opacity] duration-300 ease-out group-hover/pin:scale-110",
                dimmed ? "border-2 border-dashed bg-card opacity-70" : "border-2 border-card",
                selected && "scale-115 ring-[3px] ring-ink ring-offset-2 ring-offset-card",
              )}
              style={dimmed ? { borderColor: cat.colorVar, color: cat.colorVar } : { background: cat.colorVar, color: "var(--card)" }}
            >
              <Icon className="size-4" strokeWidth={2.4} />
            </span>
          </button>
        </Tooltip>
        </div>
      </div>
    </>
  );
}
