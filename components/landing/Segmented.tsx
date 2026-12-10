"use client";

import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import { useId, useRef } from "react";
import type { KeyboardEvent } from "react";
import { cn } from "@/lib/cn";
import { EASE_OUT } from "@/lib/motion";

export type SegmentedOption<T extends string> = { value: T; label: string; icon?: LucideIcon };

/**
 * Radio-group pill switch (arrow keys move the selection, one tab stop).
 * The selected pill is ink with cream text; the indicator slides between options.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: SegmentedOption<T>[];
  onChange: (v: T) => void;
  className?: string;
}) {
  const id = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const fwd = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    let n = -1;
    if (e.key === fwd || e.key === "ArrowDown") n = (i + 1) % options.length;
    if (e.key === back || e.key === "ArrowUp") n = (i - 1 + options.length) % options.length;
    if (n < 0) return;
    e.preventDefault();
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex rounded-full bg-cream-deep p-1", className)}>
      {options.map((o, i) => {
        const on = o.value === value;
        const Icon = o.icon;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "relative flex min-h-11 min-w-0 flex-auto items-center justify-center gap-1.5 rounded-full px-3 text-[0.875rem] font-medium whitespace-nowrap transition-colors duration-200",
              on ? "text-cream" : "text-ink hover:text-accent-ink",
            )}
          >
            {on && <motion.span layoutId={`seg-${id}`} transition={{ duration: 0.25, ease: EASE_OUT }} className="absolute inset-0 rounded-full bg-ink" aria-hidden />}
            {Icon && <Icon aria-hidden className="relative size-4 shrink-0" strokeWidth={1.6} />}
            <span className="relative truncate">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
