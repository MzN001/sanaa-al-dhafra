"use client";

import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
  /** Selected state → aria-pressed. */
  selected?: boolean;
  icon?: LucideIcon;
  /** Icon tint when NOT selected, e.g. category.colorVar ("var(--cat-food)"). */
  color?: string;
  /** Optional count bubble. */
  count?: number;
  size?: "md" | "lg";
  className?: string;
  children: ReactNode;
};

/** Toggleable filter pill. 40px visual (44px with lg) inside a ≥44px hit area. Quiet sand fill; selected = ink. */
export function Chip({ selected = false, icon: Icon, color, count, size = "md", className, children, ...rest }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "hit inline-flex shrink-0 items-center gap-2 rounded-full border font-medium whitespace-nowrap",
        "transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97] disabled:opacity-45 disabled:active:scale-100",
        size === "lg" ? "min-h-11 px-5 text-base" : "min-h-10 px-4 text-[0.9375rem]",
        selected
          ? "border-ink bg-ink text-sand"
          : "border-transparent bg-sand-deep text-ink hover:bg-[color-mix(in_oklab,var(--sand-deep)_80%,var(--ink))]",
        className,
      )}
      {...rest}
    >
      {Icon && (
        <Icon
          aria-hidden
          className="size-[1.125rem] shrink-0"
          strokeWidth={2}
          style={!selected && color ? { color } : undefined}
        />
      )}
      <span>{children}</span>
      {typeof count === "number" && (
        <span
          className={cn(
            "tabular min-w-7 rounded-full px-2 py-0.5 text-center text-sm",
            selected ? "bg-sand/20 text-sand" : "bg-card text-ink-muted",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
