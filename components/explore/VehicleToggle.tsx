"use client";

import { motion } from "motion/react";
import { Car, Mountain } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useId, useRef } from "react";
import type { KeyboardEvent } from "react";
import type { Vehicle } from "@/data/aldhafra";
import { EXPLORE_STRINGS } from "@/components/explore/strings";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { SPRING } from "@/lib/motion";

const OPTIONS: Array<{ id: Vehicle; icon: LucideIcon }> = [
  { id: "sedan", icon: Car },
  { id: "4x4", icon: Mountain },
];

/**
 * Compact segmented "Sedan / 4x4" switch for the Explore toolbar: a
 * radiogroup with a sliding ink pill (layoutId), 36px visual inside a 44px
 * hit area. Arrow keys move the choice (mirrored in RTL). The longer hint is
 * an aria-description (and announced on change).
 */
export function VehicleToggle({ value, onChange }: { value: Vehicle; onChange: (v: Vehicle) => void }) {
  const { t, isRTL } = useT();
  const s = useStrings(EXPLORE_STRINGS);
  const hintId = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const fwd = isRTL ? "ArrowLeft" : "ArrowRight";
    const back = isRTL ? "ArrowRight" : "ArrowLeft";
    let next = -1;
    if (e.key === fwd || e.key === "ArrowDown") next = (i + 1) % OPTIONS.length;
    else if (e.key === back || e.key === "ArrowUp") next = (i - 1 + OPTIONS.length) % OPTIONS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = OPTIONS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(OPTIONS[next].id);
    refs.current[next]?.focus();
  };

  return (
    <>
      <div
        role="radiogroup"
        aria-label={s.yourVehicle}
        aria-describedby={hintId}
        className="inline-grid shrink-0 grid-cols-2 rounded-full bg-sand-deep p-1"
      >
        {OPTIONS.map((o, i) => {
          const checked = value === o.id;
          const Icon = o.icon;
          return (
            <button
              key={o.id}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(o.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                "hit relative flex min-h-9 min-w-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-[0.875rem] leading-tight font-medium whitespace-nowrap transition-colors duration-200 sm:px-4",
                checked ? "text-sand" : "text-ink-muted hover:text-ink",
              )}
            >
              {checked && (
                <motion.span
                  layoutId="explore-vehicle-pill"
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-ink"
                  transition={SPRING}
                />
              )}
              <Icon aria-hidden className="relative size-4 shrink-0" strokeWidth={2} />
              <span className="relative">{o.id === "sedan" ? s.sedanShort : s.fourShort}</span>
            </button>
          );
        })}
      </div>
      <p id={hintId} aria-live="polite" className="sr-only">
        {value === "sedan" ? t("explore.sedanHint") : t("explore.fourByFourHint")}
      </p>
    </>
  );
}
