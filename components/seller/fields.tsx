"use client";

import { ChevronDown } from "lucide-react";
import { useId } from "react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Form primitives for the hub: label above, hint/error below, 48px controls,
 * aria-invalid + aria-describedby wired. Logical properties only.
 */

const control =
  "w-full rounded-xl border bg-card px-3.5 text-[1rem] text-ink placeholder:text-ink-subtle transition-colors " +
  "focus:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--ring-offset)] " +
  "disabled:opacity-50";

type FieldShell = { label: ReactNode; hint?: ReactNode; error?: string | null; className?: string; aside?: ReactNode };

function Shell({ id, label, hint, error, className, aside, children }: FieldShell & { id: string; children: ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[0.9375rem] font-medium text-ink">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error && error.trim() ? (
        <p id={`${id}-err`} className="text-sm font-medium text-accent-ink">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-sm text-ink-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (id: string, hint: unknown, error: string | null | undefined) => (error && error.trim() ? `${id}-err` : error ? undefined : hint ? `${id}-hint` : undefined);

export function TextField({ label, hint, error, className, aside, id: idProp, ...rest }: FieldShell & Omit<InputHTMLAttributes<HTMLInputElement>, "className">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className} aside={aside}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(control, "min-h-12 py-2", error ? "border-accent" : "border-line-strong")}
        {...rest}
      />
    </Shell>
  );
}

export function TextArea({ label, hint, error, className, aside, id: idProp, ...rest }: FieldShell & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className">) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className} aside={aside}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={cn(control, "min-h-32 resize-y py-3 leading-relaxed", error ? "border-accent" : "border-line-strong")}
        {...rest}
      />
    </Shell>
  );
}

export function SelectField({
  label,
  hint,
  error,
  className,
  aside,
  id: idProp,
  children,
  ...rest
}: FieldShell & Omit<SelectHTMLAttributes<HTMLSelectElement>, "className"> & { children: ReactNode }) {
  const auto = useId();
  const id = idProp ?? auto;
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className} aside={aside}>
      <div className="relative">
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, hint, error)}
          className={cn(control, "min-h-12 appearance-none py-2 pe-10", error ? "border-accent" : "border-line-strong")}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
      </div>
    </Shell>
  );
}

/** Segmented single choice (radio group) with optional descriptions. */
export function Segmented<T extends string>({
  legend,
  value,
  onChange,
  options,
  columns = 2,
  className,
}: {
  legend: ReactNode;
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: ReactNode; desc?: ReactNode; icon?: ReactNode }>;
  columns?: 2 | 3 | 4;
  className?: string;
}) {
  const name = useId();
  return (
    <fieldset className={cn("min-w-0", className)}>
      <legend className="mb-1.5 text-[0.9375rem] font-medium text-ink">{legend}</legend>
      <div className={cn("grid gap-2", columns === 2 && "sm:grid-cols-2", columns === 3 && "sm:grid-cols-3", columns === 4 && "grid-cols-2 lg:grid-cols-4")}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <label
              key={o.value}
              className={cn(
                "relative flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ring)]",
                on ? "border-ink bg-card shadow-[inset_0_0_0_1px_var(--ink)]" : "border-line-strong hover:border-ink/60",
              )}
            >
              <input type="radio" name={name} value={o.value} checked={on} onChange={() => onChange(o.value)} className="sr-only" />
              <span
                aria-hidden
                className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2", on ? "border-accent" : "border-line-strong")}
              >
                {on && <span className="size-2.5 rounded-full bg-accent" />}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="flex items-center gap-2 font-medium leading-snug">
                  {o.icon}
                  {o.label}
                </span>
                {o.desc && <span className="text-sm leading-snug text-ink-muted">{o.desc}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Checkbox row (multi-select). */
export function CheckRow({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; desc?: ReactNode }) {
  return (
    <label
      className={cn(
        "relative flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ring)]",
        checked ? "border-ink bg-card" : "border-line-strong hover:border-ink/60",
      )}
    >
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span aria-hidden className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2", checked ? "border-ink bg-ink text-cream" : "border-line-strong")}>
        {checked && (
          <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M2.5 6.5l2.2 2.2L9.5 3.8" />
          </svg>
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="font-medium leading-snug">{label}</span>
        {desc && <span className="text-sm leading-snug text-ink-muted">{desc}</span>}
      </span>
    </label>
  );
}
