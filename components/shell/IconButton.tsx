"use client";

import type { ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/cn";

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "aria-label"> & {
  /** Accessible name. */
  label: string;
  /** Visible hover/focus hint (defaults to none). */
  tooltip?: string;
  /** Pressed/open look. */
  active?: boolean;
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
};

/**
 * Top-bar line-icon button: 44px hit area, 40px round visual, quiet until
 * hovered. Children are the icon (use <AnimatedIcon> for the stroke draw).
 */
export function IconButton({ label, tooltip, active, className, children, ref, ...rest }: IconButtonProps) {
  const btn = (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      className={cn("group/ib relative grid size-11 shrink-0 place-items-center rounded-full text-ink", className)}
      {...rest}
    >
      <span
        aria-hidden
        className={cn(
          "absolute inset-0.5 rounded-full transition-[background-color,transform] duration-200 group-hover/ib:bg-sand-deep group-active/ib:scale-95",
          active && "bg-sand-deep",
        )}
      />
      <span className="relative grid place-items-center">{children}</span>
    </button>
  );
  return tooltip ? (
    <Tooltip label={tooltip} side="bottom">
      {btn}
    </Tooltip>
  ) : (
    btn
  );
}
