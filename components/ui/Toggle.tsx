"use client";

import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { SPRING } from "@/lib/motion";

export type ToggleProps = {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Visible label (also the accessible name). */
  label: ReactNode;
  /** Optional helper line under the label (layout="row" only). */
  description?: ReactNode;
  icon?: LucideIcon;
  /**
   * row     — full-width: icon + label/description at start, switch track at end (forms, settings).
   * inline  — compact pill: icon + label + small track (desktop Comfort Bar).
   * stacked — icon above a short label, state dot (mobile Comfort Bar columns).
   */
  layout?: "row" | "inline" | "stacked";
  /** Extra content after the label (e.g. a count badge). */
  addon?: ReactNode;
  disabled?: boolean;
  className?: string;
  id?: string;
};

function Track({ checked, small }: { checked: boolean; small?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-200",
        small ? "h-6 w-10" : "h-7 w-12",
        checked ? "border-terracotta bg-terracotta" : "border-line-strong bg-sand-deep",
      )}
    >
      <motion.span
        layout
        transition={SPRING}
        className={cn(
          "absolute rounded-full border border-line-strong bg-knob shadow-sm",
          small ? "size-[1.125rem]" : "size-[1.375rem]",
          checked ? "end-[3px]" : "start-[3px]",
        )}
      />
    </span>
  );
}

/** Accessible switch: <button role="switch" aria-checked>. Always ≥44px tall. */
export function Toggle({ checked, onChange, label, description, icon: Icon, layout = "row", addon, disabled, className, id }: ToggleProps) {
  const common = {
    id,
    type: "button" as const,
    role: "switch" as const,
    "aria-checked": checked,
    disabled,
    onClick: () => onChange(!checked),
  };

  if (layout === "stacked") {
    return (
      <button
        {...common}
        className={cn(
          "relative flex min-h-14 w-full flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2 text-[0.8125rem] font-medium leading-tight",
          "transition-colors duration-200",
          checked ? "bg-terracotta-soft text-ink" : "text-ink-muted hover:bg-sand-deep",
          className,
        )}
      >
        <span className="relative">
          {Icon && <Icon aria-hidden className={cn("size-6", checked && "text-terracotta")} strokeWidth={2} />}
          <span
            aria-hidden
            className={cn(
              // "On" dot only: an empty ring on every off toggle read as stray circles over the icons.
              "absolute -end-2 -top-1.5 size-3 rounded-full border-2 border-sand bg-terracotta transition-[opacity,transform] duration-200",
              checked ? "scale-100 opacity-100" : "scale-50 opacity-0",
            )}
          />
        </span>
        <span className={cn("text-center", checked && "font-semibold")}>{label}</span>
        {addon}
      </button>
    );
  }

  if (layout === "inline") {
    return (
      <button
        {...common}
        className={cn(
          "inline-flex min-h-11 items-center gap-3 rounded-full ps-4 pe-3 text-[0.9375rem] font-medium whitespace-nowrap",
          "transition-colors duration-200",
          checked ? "bg-terracotta-soft text-ink" : "text-ink-muted hover:bg-sand-deep hover:text-ink",
          className,
        )}
      >
        {Icon && <Icon aria-hidden className={cn("size-5 shrink-0", checked && "text-terracotta")} strokeWidth={2} />}
        <span>{label}</span>
        {addon}
        <Track checked={checked} small />
      </button>
    );
  }

  return (
    <button
      {...common}
      className={cn(
        "flex min-h-12 w-full items-center gap-3.5 rounded-2xl px-3 py-2.5 text-start transition-colors duration-200 hover:bg-sand-deep",
        className,
      )}
    >
      {Icon && (
        <span
          aria-hidden
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full transition-colors",
            checked ? "bg-terracotta-soft text-terracotta" : "bg-sand-deep text-ink-muted",
          )}
        >
          <Icon className="size-[1.125rem]" strokeWidth={2} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="leading-snug font-medium text-ink">{label}</span>
        {description && <span className="text-[0.8125rem] leading-snug text-ink-muted">{description}</span>}
      </span>
      {addon}
      <Track checked={checked} />
    </button>
  );
}
