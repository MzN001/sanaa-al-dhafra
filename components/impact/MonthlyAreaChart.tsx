"use client";

import { motion } from "motion/react";
import { useId, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { isQuietMonth, sum } from "./model";
import type { Part } from "./model";
import { IMPACT_STRINGS } from "./strings";
import { useElementSize, useReveal } from "./useReveal";

export type MonthlyAreaChartProps = {
  data: Array<{ month: string } & Part>;
  title: string;
};

const PAD_X = 10;
const PAD_TOP = 14;

/** Clean axis maximum + gridlines below it (handles 0). */
function niceScale(max: number) {
  if (!(max > 0)) return { top: 100, ticks: [50] };
  const mag = 10 ** Math.floor(Math.log10(max));
  const half = mag / 2;
  const top = Math.ceil((max * 1.08) / half) * half;
  const ticks: number[] = [];
  for (let v = mag; v < top; v += mag) ticks.push(v);
  return {
    top,
    ticks: ticks.length > 5 ? ticks.filter((_, i) => i % 2 === 1) : ticks,
  };
}

const linePath = (pts: ReadonlyArray<readonly [number, number]>) =>
  pts
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

/**
 * Monthly AED as a stacked area: the SAMPLE part (hatched, neutral) at the
 * bottom, the LIVE part (solid burnt orange) on top. Straight segments, so the
 * stack never overshoots. Pixel-measured SVG (2px lines stay 2px); labels,
 * crosshair and tooltip are HTML with logical insets; the x geometry is
 * mirrored by hand in RTL so time reads in the page direction.
 */
export function MonthlyAreaChart({ data, title }: MonthlyAreaChartProps) {
  const { fmtAED, fmtMonth, isRTL } = useT();
  const s = useStrings(IMPACT_STRINGS);
  const { ref: revealRef, show, reduced } = useReveal<HTMLDivElement>();
  const {
    ref: plotRef,
    width: W,
    height: H,
  } = useElementSize<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const hatchId = `impact-hatch-${uid}`;
  const gradId = `impact-live-${uid}`;
  const hintId = `impact-hint-${uid}`;

  const n = data.length;
  const totals = data.map(sum);
  const maxV = Math.max(0, ...totals);
  const minV = Math.min(...totals);
  const maxI = totals.indexOf(maxV);
  const minI = totals.indexOf(minV);
  const { top, ticks } = niceScale(maxV);
  const hasSample = data.some((d) => d.sample > 0);
  const hasLive = data.some((d) => d.live > 0);

  const step = W > 0 && n > 1 ? (W - PAD_X * 2) / (n - 1) : 0;
  const lx = (i: number) => PAD_X + i * step;
  const y = (v: number) => PAD_TOP + (1 - v / top) * (H - PAD_TOP);
  const px = (i: number) => (isRTL ? W - lx(i) : lx(i));

  const ready = W > 0 && H > 0 && n > 1;
  const samplePts = data.map((d, i) => [px(i), y(d.sample)] as const);
  const totalPts = data.map((d, i) => [px(i), y(sum(d))] as const);
  const sampleArea = ready
    ? `${linePath(samplePts)} L${px(n - 1)},${H} L${px(0)},${H} Z`
    : "";
  const liveBand = ready
    ? `${linePath(totalPts)} ${linePath([...samplePts].reverse()).replace(/^M/, "L")} Z`
    : "";
  const topLine = ready ? linePath(totalPts) : "";

  const summary =
    maxV > 0
      ? interpolate(s.chartSummary, {
          title,
          max: fmtMonth(data[maxI].month, "long"),
          maxAED: fmtAED(maxV),
          min: fmtMonth(data[minI].month, "long"),
          minAED: fmtAED(minV),
        })
      : interpolate(s.chartSummaryEmpty, { title });

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!W || n < 2) return;
    const r = e.currentTarget.getBoundingClientRect();
    let frac = (e.clientX - r.left - PAD_X) / (r.width - PAD_X * 2);
    if (isRTL) frac = 1 - frac;
    setActive(Math.max(0, Math.min(n - 1, Math.round(frac * (n - 1)))));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const cur = active ?? n - 1;
    const fwd = isRTL ? "ArrowLeft" : "ArrowRight";
    const back = isRTL ? "ArrowRight" : "ArrowLeft";
    let next: number | null = null;
    if (e.key === fwd) next = Math.min(n - 1, cur + 1);
    else if (e.key === back) next = Math.max(0, cur - 1);
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Escape") setActive(null);
    if (next !== null) {
      e.preventDefault();
      setActive(next);
    }
  };

  // Quiet-season band: the contiguous Jun–Sep run inside the window.
  const quiet = data
    .map((d, i) => (isQuietMonth(d.month) ? i : -1))
    .filter((i) => i >= 0);
  const band = quiet.length
    ? {
        start: Math.max(0, lx(quiet[0]) - step / 2),
        width: (quiet[quiet.length - 1] - quiet[0] + 1) * step,
      }
    : null;

  const fade = reduced
    ? { duration: 0 }
    : { duration: 0.9, delay: 0.3, ease: EASE_OUT };
  const draw = reduced ? { duration: 0 } : { duration: 1.4, ease: EASE_OUT };
  const ticksX =
    n <= 1
      ? [0]
      : [
          0,
          Math.round((n - 1) / 3),
          Math.round(((n - 1) * 2) / 3),
          n - 1,
        ].filter((v, i, a) => a.indexOf(v) === i);
  const tipAlign =
    active === null
      ? "center"
      : active <= 1
        ? "start"
        : active >= n - 2
          ? "end"
          : "center";
  const lineColor = hasSample ? "var(--ink)" : "var(--terracotta)";

  return (
    <div ref={revealRef}>
      <div
        ref={plotRef}
        role="img"
        tabIndex={0}
        aria-label={summary}
        aria-describedby={hintId}
        onPointerDown={onPointerMove}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((a) => a ?? n - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
        className="relative h-[12rem] touch-pan-y select-none rounded-sm sm:h-[15rem]"
      >
        {band && W > 0 && (
          <div
            aria-hidden
            className="absolute top-0 bottom-0 rounded-lg bg-sand-deep/70"
            style={{ insetInlineStart: band.start, width: band.width }}
          >
            <span className="absolute inset-x-0 top-1.5 px-1 text-center text-xs leading-tight text-ink-muted">
              {s.quietSeason}
            </span>
          </div>
        )}

        {H > 0 &&
          ticks.map((v) => (
            <div
              key={v}
              aria-hidden
              className="absolute inset-x-0"
              style={{ top: y(v) }}
            >
              <div className="h-px bg-line" />
              <span className="absolute start-0 -top-[1.375rem] rounded bg-card/80 px-1 text-xs text-ink-muted tabular">
                {fmtAED(v, { compact: true })}
              </span>
            </div>
          ))}

        {ready && (
          <svg
            aria-hidden
            width={W}
            height={H}
            viewBox={`0 0 ${W} ${H}`}
            className="absolute inset-0 overflow-visible"
          >
            <defs>
              <pattern
                id={hatchId}
                patternUnits="userSpaceOnUse"
                width="6"
                height="6"
                patternTransform="rotate(45)"
              >
                <rect
                  width="6"
                  height="6"
                  style={{ fill: "var(--ink-subtle)", fillOpacity: 0.1 }}
                />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="6"
                  strokeWidth="1.5"
                  style={{ stroke: "var(--ink-subtle)", strokeOpacity: 0.55 }}
                />
              </pattern>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  style={{ stopColor: "var(--terracotta)", stopOpacity: 0.85 }}
                />
                <stop
                  offset="100%"
                  style={{
                    stopColor: "var(--terracotta)",
                    stopOpacity: hasSample ? 0.85 : 0.12,
                  }}
                />
              </linearGradient>
            </defs>
            {hasSample && (
              <motion.path
                d={sampleArea}
                fill={`url(#${hatchId})`}
                initial={{ opacity: reduced ? 1 : 0 }}
                animate={{ opacity: show ? 1 : 0 }}
                transition={fade}
              />
            )}
            {hasLive && (
              <motion.path
                d={liveBand}
                fill={`url(#${gradId})`}
                initial={{ opacity: reduced ? 1 : 0 }}
                animate={{ opacity: show ? 1 : 0, d: liveBand }}
                transition={{
                  opacity: fade,
                  d: reduced
                    ? { duration: 0 }
                    : { duration: 0.6, ease: EASE_OUT },
                }}
              />
            )}
            <motion.path
              d={topLine}
              fill="none"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ stroke: lineColor }}
              initial={{ pathLength: reduced ? 1 : 0 }}
              animate={{ pathLength: show ? 1 : 0 }}
              transition={draw}
            />
          </svg>
        )}

        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-px bg-line-strong"
        />

        {ready && active !== null && (
          <div aria-hidden>
            <div
              className="absolute top-0 bottom-0 w-px bg-ink-subtle/50"
              style={{ insetInlineStart: lx(active) }}
            />
            <span
              className="absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-[3px] ring-card rtl:translate-x-1/2"
              style={{ insetInlineStart: lx(active), top: y(totals[active]) }}
            />
            <div
              className={cn(
                "absolute z-10 -translate-y-full rounded-xl bg-ink px-3.5 py-2 text-sand shadow-float whitespace-nowrap",
                tipAlign === "center" && "-translate-x-1/2 rtl:translate-x-1/2",
                tipAlign === "end" && "-translate-x-full rtl:translate-x-full",
              )}
              style={{
                insetInlineStart:
                  lx(active) +
                  (tipAlign === "start"
                    ? -PAD_X
                    : tipAlign === "end"
                      ? PAD_X
                      : 0),
                top: Math.max(y(totals[active]) - 14, 64),
              }}
            >
              <span className="block text-sm leading-tight opacity-80">
                {fmtMonth(data[active].month, "long")}
              </span>
              <span className="block text-base font-semibold leading-tight tabular">
                {fmtAED(totals[active])}
              </span>
              {hasSample && (
                <span className="mt-1 block text-[0.8125rem] leading-tight opacity-80 tabular">
                  {s.sample} {fmtAED(data[active].sample, { compact: true })} ·{" "}
                  {s.live} {fmtAED(data[active].live)}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      <div aria-hidden className="relative mt-3 h-6 text-sm text-ink-muted">
        {W > 0 &&
          ticksX.map((i) => (
            <span
              key={i}
              className={cn(
                "absolute top-0 whitespace-nowrap",
                i === 0
                  ? ""
                  : i === n - 1
                    ? "-translate-x-full rtl:translate-x-full"
                    : "-translate-x-1/2 rtl:translate-x-1/2",
              )}
              style={{
                insetInlineStart: i === 0 ? 0 : i === n - 1 ? W : lx(i),
              }}
            >
              {fmtMonth(data[i].month)}{" "}
              {i === 0 || i === n - 1 ? data[i].month.slice(0, 4) : ""}
            </span>
          ))}
      </div>

      <p id={hintId} className="sr-only">
        {s.chartHint}
      </p>
      <p className="sr-only" aria-live="polite">
        {active !== null
          ? `${fmtMonth(data[active].month, "long")}: ${fmtAED(totals[active])}`
          : ""}
      </p>

      {/* sr-only on a wrapper: tables ignore the 1px width and can cause horizontal scroll. */}
      <div className="sr-only">
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">{s.month}</th>
              <th scope="col">{s.sample}</th>
              <th scope="col">{s.live}</th>
              <th scope="col">{s.total}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.month}>
                <th scope="row">
                  {fmtMonth(d.month, "long")} {d.month.slice(0, 4)}
                </th>
                <td>{fmtAED(d.sample)}</td>
                <td>{fmtAED(d.live)}</td>
                <td>{fmtAED(sum(d))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
