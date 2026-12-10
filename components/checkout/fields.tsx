"use client";

import { motion } from "motion/react";
import { ChevronDown, Minus, Plus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useId, useRef } from "react";
import type { InputHTMLAttributes, KeyboardEvent, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { SPRING } from "@/lib/motion";

/** Small form primitives shared by the order / booking flows and the marketplace toolbar. */

export const inputCls =
  "min-h-12 w-full rounded-xl border border-line-strong bg-card px-4 text-base text-ink placeholder:text-ink-subtle transition-colors hover:border-ink/60 focus-visible:border-ink";

export function Field({ label, hint, htmlFor, children, className }: { label: ReactNode; hint?: ReactNode; htmlFor?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <label htmlFor={htmlFor} className="text-[0.9375rem] font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && <p className="text-[0.8125rem] text-ink-muted">{hint}</p>}
    </div>
  );
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputCls, className)} {...rest} />;
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputCls, "min-h-20 resize-y py-3", className)} {...rest} />;
}

export function SelectInput({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cn("relative", className)}>
      <select className={cn(inputCls, "appearance-none pe-10")} {...rest}>
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
    </div>
  );
}

/** − n + stepper with a live value. */
export function Stepper({ value, min = 1, max, onChange, label, decLabel, incLabel }: { value: number; min?: number; max: number; onChange: (n: number) => void; label: string; decLabel: string; incLabel: string }) {
  const { fmtNumber } = useT();
  const btn =
    "grid size-11 place-items-center rounded-full border border-line-strong text-ink transition-colors hover:border-accent hover:text-accent-ink disabled:opacity-35 disabled:hover:border-line-strong disabled:hover:text-ink";
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-3">
      <button type="button" className={btn} aria-label={decLabel} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Minus aria-hidden className="size-4" strokeWidth={2.2} />
      </button>
      <output aria-live="polite" className="tabular min-w-10 text-center font-display text-xl font-medium">
        {fmtNumber(value)}
      </output>
      <button type="button" className={btn} aria-label={incLabel} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        <Plus aria-hidden className="size-4" strokeWidth={2.2} />
      </button>
    </div>
  );
}

/** Segmented radiogroup with a sliding ink pill. Arrow keys move the choice (mirrored in RTL). */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  layoutId,
  size = "md",
  className,
}: {
  value: T;
  options: Array<{ id: T; label: string; icon?: LucideIcon }>;
  onChange: (v: T) => void;
  label: string;
  layoutId: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const { isRTL } = useT();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const fwd = isRTL ? "ArrowLeft" : "ArrowRight";
    const back = isRTL ? "ArrowRight" : "ArrowLeft";
    let next = -1;
    if (e.key === fwd || e.key === "ArrowDown") next = (i + 1) % options.length;
    else if (e.key === back || e.key === "ArrowUp") next = (i - 1 + options.length) % options.length;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].id);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex shrink-0 rounded-full bg-sand-deep p-1", className)}>
      {options.map((o, i) => {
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
              "hit relative flex min-w-0 flex-auto items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-colors duration-200",
              size === "sm" ? "min-h-9 px-3.5 text-[0.875rem]" : "min-h-10 px-4 text-[0.9375rem]",
              checked ? "text-cream" : "text-ink-muted hover:text-ink",
            )}
          >
            {checked && <motion.span layoutId={layoutId} aria-hidden className="absolute inset-0 rounded-full bg-ink" transition={SPRING} />}
            {Icon && <Icon aria-hidden className="relative size-4 shrink-0" strokeWidth={2} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Radio card (role=radio inside a radiogroup you render). */
export function OptionCard({ checked, onSelect, title, hint, icon: Icon, aside, disabled }: { checked: boolean; onSelect: () => void; title: ReactNode; hint?: ReactNode; icon?: LucideIcon; aside?: ReactNode; disabled?: boolean }) {
  const id = useId();
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      aria-describedby={hint ? id : undefined}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex min-h-14 w-full items-start gap-3 rounded-2xl border px-4 py-3 text-start transition-[border-color,background-color] duration-200 disabled:opacity-45",
        checked ? "border-ink bg-sand-deep/60 ring-1 ring-ink" : "border-line-strong hover:border-ink/60",
      )}
    >
      <span aria-hidden className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2", checked ? "border-accent" : "border-line-strong")}>
        <span className={cn("size-2.5 rounded-full bg-accent transition-transform duration-200", checked ? "scale-100" : "scale-0")} />
      </span>
      {Icon && <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-muted" strokeWidth={1.8} />}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium leading-snug text-ink">{title}</span>
        {hint && (
          <span id={id} className="text-[0.8125rem] leading-snug text-ink-muted">
            {hint}
          </span>
        )}
      </span>
      {aside}
    </button>
  );
}

/** Label / value row for summaries and detail facts. */
export function Fact({ icon: Icon, label, children }: { icon?: LucideIcon; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      {Icon && <Icon aria-hidden className="mt-0.5 size-[1.125rem] shrink-0 text-ink-muted" strokeWidth={1.8} />}
      <div className="min-w-0">
        <dt className="text-[0.8125rem] text-ink-muted">{label}</dt>
        <dd className="font-medium text-ink [overflow-wrap:anywhere]">{children}</dd>
      </div>
    </div>
  );
}
