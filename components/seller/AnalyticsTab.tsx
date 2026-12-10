"use client";

import { BarChart3 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { EmptyState, TabHeading } from "./shared";
import type { DayPoint, SellerStats } from "./stats";
import { SELLER_STRINGS } from "./strings";
import { Thumb } from "./ListingsTab";

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, w };
}

export function Tile({ label, value, sub, className }: { label: string; value: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col rounded-card border border-line bg-card p-5", className)}>
      <p className="text-[0.9375rem] text-ink-muted">{label}</p>
      <p className="tabular mt-2 font-display text-[2rem] leading-none font-medium sm:text-[2.25rem]">{value}</p>
      {sub && <p className="mt-2 text-sm text-ink-subtle">{sub}</p>}
    </div>
  );
}

const H = 190;
const PAD_TOP = 14;

/**
 * 30-day stacked bars (completed = solid ink, in progress = orange hatching).
 * Drawn in real pixels (measured) so strokes and hatching stay crisp; mirrored
 * in RTL so time runs in reading direction. Hover/focus a day for its figures;
 * screen readers get the summary and a table.
 */
function EarningsChart({ days }: { days: DayPoint[] }) {
  const S = useStrings(SELLER_STRINGS).analytics;
  const { fmtAED, fmtDate, isRTL } = useT();
  const reduced = useReducedMotion();
  const { ref, w } = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const totals = days.map((d) => d.done + d.open);
  const max = Math.max(...totals, 1);
  const total = totals.reduce((a, b) => a + b, 0);
  const best = totals.indexOf(Math.max(...totals));
  const n = days.length;
  const slot = w / n;
  const bw = Math.max(3, Math.min(18, slot * 0.62));
  const y = (v: number) => (v / max) * (H - PAD_TOP);
  const xOf = (i: number) => {
    const lx = i * slot + (slot - bw) / 2;
    return isRTL ? w - lx - bw : lx;
  };
  const label = (d: string, long = false) => fmtDate(`${d}T12:00:00Z`, long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" });
  const shown = active ?? best;
  const sd = days[shown];

  if (total === 0) {
    return <p className="rounded-xl border border-dashed border-line-strong px-4 py-10 text-center text-ink-muted">{S.chartEmpty}</p>;
  }

  return (
    <figure className="m-0">
      <figcaption className="sr-only">
        {interpolate(S.chartSummary, { total: fmtAED(total), day: label(days[best].date, true), aed: fmtAED(totals[best]) })}
      </figcaption>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2" aria-hidden>
        <p className="text-[0.9375rem]">
          <span className="font-medium">{label(sd.date, true)}</span>
          <span className="tabular text-ink-muted">
            {" · "}
            {fmtAED(sd.done + sd.open)}
          </span>
        </p>
        <div className="flex flex-wrap gap-4 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-2">
            <span className="size-3 rounded-sm bg-ink" />
            {S.chartLegendDone} <span className="tabular">{fmtAED(sd.done)}</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="size-3 rounded-sm border border-accent bg-[repeating-linear-gradient(45deg,var(--terracotta)_0_2px,transparent_2px_4px)]" />
            {S.chartLegendOpen} <span className="tabular">{fmtAED(sd.open)}</span>
          </span>
        </div>
      </div>
      <div ref={ref} className="relative w-full" style={{ height: H }} onPointerLeave={() => setActive(null)} aria-hidden>
        {w > 0 && (
          <svg width={w} height={H} className="block overflow-visible">
            <defs>
              <pattern id={`hatch-${uid}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill="var(--terracotta-soft)" />
                <line x1="0" y1="0" x2="0" y2="5" stroke="var(--terracotta)" strokeWidth="2.2" />
              </pattern>
            </defs>
            {[0.5, 1].map((f) => (
              <line key={f} x1={0} x2={w} y1={H - y(max * f)} y2={H - y(max * f)} stroke="var(--line)" strokeDasharray={f === 1 ? undefined : "3 4"} />
            ))}
            <line x1={0} x2={w} y1={H - 0.5} y2={H - 0.5} stroke="var(--line-strong)" />
            {days.map((d, i) => {
              const hDone = y(d.done);
              const hOpen = y(d.open);
              const x = xOf(i);
              const on = shown === i;
              return (
                <g key={d.date} onPointerEnter={() => setActive(i)} onClick={() => setActive(i)}>
                  <rect x={isRTL ? w - (i + 1) * slot : i * slot} y={0} width={slot} height={H} fill="transparent" />
                  {d.open > 0 && (
                    <motion.rect
                      x={x}
                      width={bw}
                      rx={1.5}
                      fill={`url(#hatch-${uid})`}
                      stroke="var(--terracotta)"
                      strokeWidth={1}
                      initial={reduced ? false : { y: H, height: 0 }}
                      animate={{ y: H - hDone - hOpen, height: Math.max(hOpen, 1) }}
                      transition={{ duration: 0.6, ease: EASE_OUT, delay: reduced ? 0 : i * 0.012 }}
                    />
                  )}
                  {d.done > 0 && (
                    <motion.rect
                      x={x}
                      width={bw}
                      rx={1.5}
                      fill="var(--ink)"
                      fillOpacity={on || active === null ? 1 : 0.55}
                      initial={reduced ? false : { y: H, height: 0 }}
                      animate={{ y: H - hDone, height: Math.max(hDone, 1) }}
                      transition={{ duration: 0.6, ease: EASE_OUT, delay: reduced ? 0 : i * 0.012 }}
                    />
                  )}
                  {on && <line x1={x + bw / 2} x2={x + bw / 2} y1={0} y2={H - hDone - hOpen - 4} stroke="var(--line-strong)" strokeDasharray="2 3" />}
                </g>
              );
            })}
          </svg>
        )}
        <span className="tabular absolute start-0 -top-1 text-[0.75rem] text-ink-subtle">{fmtAED(max)}</span>
      </div>
      <div className="mt-2 flex justify-between text-[0.75rem] text-ink-subtle" aria-hidden>
        <span>{label(days[0].date)}</span>
        <span>{label(days[Math.floor(n / 2)].date)}</span>
        <span>{label(days[n - 1].date)}</span>
      </div>
      <table className="sr-only">
        <caption>{S.chart}</caption>
        <thead>
          <tr>
            <th scope="col">{S.colDate}</th>
            <th scope="col">{S.chartLegendDone}</th>
            <th scope="col">{S.chartLegendOpen}</th>
          </tr>
        </thead>
        <tbody>
          {days
            .filter((d) => d.done + d.open > 0)
            .map((d) => (
              <tr key={d.date}>
                <th scope="row">{label(d.date, true)}</th>
                <td>{fmtAED(d.done)}</td>
                <td>{fmtAED(d.open)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </figure>
  );
}

export function AnalyticsTab({ stats }: { stats: SellerStats }) {
  const S = useStrings(SELLER_STRINGS).analytics;
  const { l, fmtAED, fmtNumber, fmtPercent } = useT();
  const pct = (r: number | null) => (r === null ? "—" : fmtPercent(r, r < 0.1 ? 1 : 0));
  const top = stats.rows.filter((r) => r.aed > 0).slice(0, 3);
  const topMax = Math.max(...top.map((r) => r.aed), 1);

  if (!stats.rows.length) {
    return (
      <div>
        <TabHeading title={S.title} lede={S.lede} />
        <EmptyState icon={BarChart3} title={S.title} body={S.empty} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <TabHeading title={S.title} lede={S.lede} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile label={S.earned} value={fmtAED(stats.earned)} sub={stats.pending ? interpolate(S.pendingSub, { aed: fmtAED(stats.pending) }) : S.earnedSub} />
        <Tile label={S.views} value={fmtNumber(stats.views)} />
        <Tile label={`${S.orders} · ${S.regs}`} value={`${fmtNumber(stats.orders)} · ${fmtNumber(stats.regs)}`} />
        <Tile label={S.conversion} value={pct(stats.conversion)} sub={S.conversionSub} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section aria-labelledby="chart-h" className="min-w-0 rounded-card border border-line bg-card p-5 sm:p-6">
          <h3 id="chart-h" className="mb-4 text-lg font-medium">
            {S.chart}
          </h3>
          <EarningsChart days={stats.days} />
        </section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Tile label={S.repeat} value={fmtNumber(stats.repeatBuyers)} sub={S.repeatSub} />
          <Tile label={S.offSeason} value={fmtNumber(stats.offSeasonUses)} sub={S.offSeasonSub} />
        </div>
      </div>

      <section aria-labelledby="top-h" className="rounded-card border border-line bg-card p-5 sm:p-6">
        <h3 id="top-h" className="text-lg font-medium">
          {S.top}
        </h3>
        {top.length === 0 ? (
          <p className="mt-3 text-ink-subtle">{S.topEmpty}</p>
        ) : (
          <ol className="mt-4 flex flex-col gap-4">
            {top.map((r, i) => (
              <li key={r.listing.id} className="flex items-center gap-4">
                <span className="tabular w-5 shrink-0 font-display text-lg text-ink-subtle">{i + 1}</span>
                <Thumb listing={r.listing} className="size-12" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate font-medium">{l(r.listing.title)}</p>
                    <p className="tabular shrink-0">{fmtAED(r.aed)}</p>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-cream-deep" aria-hidden>
                    <div className={cn("h-full rounded-full", i === 0 ? "bg-accent" : "bg-ink")} style={{ width: `${(r.aed / topMax) * 100}%` }} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="table-h">
        <h3 id="table-h" className="mb-3 text-lg font-medium">
          {S.table}
        </h3>
        <div className="overflow-x-auto rounded-card border border-line bg-card">
          <table className="w-full min-w-[34rem] border-collapse">
            <thead>
              <tr className="border-b border-line text-[0.8125rem] text-ink-muted">
                <th scope="col" className="px-5 py-3 text-start font-medium">
                  {S.colListing}
                </th>
                <th scope="col" className="px-3 py-3 text-end font-medium">
                  {S.colViews}
                </th>
                <th scope="col" className="px-3 py-3 text-end font-medium">
                  {S.colSales}
                </th>
                <th scope="col" className="px-3 py-3 text-end font-medium">
                  {S.colConv}
                </th>
                <th scope="col" className="px-5 py-3 text-end font-medium">
                  {S.colAed}
                </th>
              </tr>
            </thead>
            <tbody>
              {stats.rows.map((r) => (
                <tr key={r.listing.id} className="border-b border-line last:border-b-0">
                  <th scope="row" className="max-w-[20rem] truncate px-5 py-3.5 text-start font-medium">
                    {l(r.listing.title)}
                  </th>
                  <td className="tabular px-3 py-3.5 text-end">{fmtNumber(r.views)}</td>
                  <td className="tabular px-3 py-3.5 text-end">{fmtNumber(r.sales)}</td>
                  <td className="tabular px-3 py-3.5 text-end">{pct(r.conversion)}</td>
                  <td className="tabular px-5 py-3.5 text-end">{fmtAED(r.aed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
