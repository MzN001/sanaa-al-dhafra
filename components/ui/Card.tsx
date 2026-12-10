import type { HTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";

export type CardProps = Omit<HTMLAttributes<HTMLElement>, "className"> & {
  as?: "div" | "article" | "section" | "li" | "aside";
  /** p-4 / p-6 (default) / p-8 / none. */
  padding?: "none" | "sm" | "md" | "lg";
  /** Hover lift for clickable cards. */
  interactive?: boolean;
  /** Terracotta ring (e.g. the card linked to a selected map pin). */
  selected?: boolean;
  /** Dusk surface (dark card, e.g. the off-season alert). */
  tone?: "default" | "sand" | "dusk";
  className?: string;
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
};

const pads = { none: "", sm: "p-4", md: "p-6", lg: "p-6 sm:p-8" } as const;
const tones = {
  default: "bg-card text-ink border border-line shadow-card",
  sand: "bg-sand-deep/60 text-ink border border-line",
  dusk: "on-dark bg-dusk text-glass-fg border border-white/10 shadow-float",
} as const;

/** Base surface: white, 1px #E7E0D5 hairline, 16px radius, soft warm shadow. */
export function Card({ as = "div", padding = "md", interactive, selected, tone = "default", className, children, ref, ...rest }: CardProps) {
  const Tag = as as "div";
  return (
    <Tag
      ref={ref as Ref<HTMLDivElement>}
      className={cn(
        "relative rounded-card",
        tones[tone],
        pads[padding],
        interactive && "transition-[transform,box-shadow,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-lift",
        selected && "border-terracotta ring-2 ring-terracotta",
        className,
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
