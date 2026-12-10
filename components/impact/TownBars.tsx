"use client";

import { LayoutGroup, motion } from "motion/react";
import { getTown } from "@/data/aldhafra";
import type { TownId } from "@/data/aldhafra";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT, SPRING_SOFT } from "@/lib/motion";
import { HATCH, sum } from "./model";
import type { Part } from "./model";
import { IMPACT_STRINGS } from "./strings";
import { useReveal } from "./useReveal";

export type TownBarsProps = {
  rows: ReadonlyArray<{ town: TownId; listings: number } & Part>;
  label: string;
};

/**
 * One row per town: name + value + share on one line, a stacked bar below
 * (sample part hatched, live part solid orange) growing from the inline-start
 * edge. Every value is printed as text; the bars are decorative. Rows
 * re-order with a layout animation when the ranking changes.
 */
export function TownBars({ rows, label }: TownBarsProps) {
  const { l, fmtAED, fmtPercent, fmtNumber } = useT();
  const s = useStrings(IMPACT_STRINGS);
  const { ref, show, reduced } = useReveal<HTMLUListElement>();
  const max = Math.max(1, ...rows.map(sum));
  const total = rows.reduce((a, r) => a + sum(r), 0);
  const grow = (i: number) => (reduced ? { duration: 0 } : { duration: 0.9, delay: 0.1 + i * 0.07, ease: EASE_OUT });

  return (
    <LayoutGroup>
      <ul ref={ref} aria-label={label} className="flex flex-col gap-5">
        {rows.map((r, i) => {
          const sw = (r.sample / max) * 100;
          const lw = (r.live / max) * 100;
          const v = sum(r);
          return (
            <motion.li key={r.town} layout={!reduced} transition={SPRING_SOFT}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                <span className="font-medium">
                  {l(getTown(r.town).name)}
                  <span className="ms-2 text-sm font-normal text-ink-subtle">{interpolate(s.townListings, { n: fmtNumber(r.listings) })}</span>
                </span>
                <span className="whitespace-nowrap text-ink-muted tabular">
                  <span className="font-semibold text-ink">{fmtAED(v, { compact: v >= 10_000 })}</span>
                  <span aria-hidden className="mx-2">
                    ·
                  </span>
                  {fmtPercent(total > 0 ? v / total : 0)}
                </span>
              </div>
              <div aria-hidden className="mt-2 flex h-3 gap-[2px] overflow-hidden rounded-full bg-sand-deep">
                {r.sample > 0 && (
                  <motion.div
                    className="h-full shrink-0 rounded-s-full"
                    style={HATCH}
                    initial={{ width: reduced ? `${sw}%` : "0%" }}
                    animate={{ width: show ? `${sw}%` : "0%" }}
                    transition={grow(i)}
                  />
                )}
                {r.live > 0 && (
                  <motion.div
                    className="h-full shrink-0 rounded-e-full bg-accent"
                    style={{ minWidth: 4 }}
                    initial={{ width: reduced ? `${lw}%` : "0%" }}
                    animate={{ width: show ? `${lw}%` : "0%" }}
                    transition={grow(i)}
                  />
                )}
              </div>
            </motion.li>
          );
        })}
      </ul>
    </LayoutGroup>
  );
}
