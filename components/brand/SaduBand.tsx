import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

export type SaduBandProps = {
  /**
   * band      — two rules with a zig-zag between (the logo's band). Default.
   * zigzag    — a single zig-zag line (quiet divider)
   * triangles — alternating solid triangles (heavier; footers, card edges)
   */
  variant?: "band" | "zigzag" | "triangles";
  /** Band height in px (sets the scale of the motif). Default 12. */
  height?: number;
  /** ink (default) · accent (burnt orange) · muted (line-strong) · cream (on ink surfaces). */
  tone?: "ink" | "accent" | "muted" | "cream";
  /** Fade the ends out (good for centred dividers). */
  fade?: boolean;
  className?: string;
  style?: CSSProperties;
};

const tones = {
  ink: "text-ink",
  accent: "text-accent",
  muted: "text-line-strong",
  cream: "text-cream",
} as const;

const variants = { band: "sadu-band", zigzag: "sadu-zigzag", triangles: "sadu-triangles" } as const;

/**
 * Decorative Al Sadu band derived from the logo's zig-zag. Purely visual
 * (aria-hidden). Use sparingly: section dividers, a card's top edge, the
 * footer. Full width by default; constrain with className (e.g. "w-24").
 *
 *   <SaduBand />                                   ink band, 12px
 *   <SaduBand variant="zigzag" tone="accent" height={8} className="w-20" />
 */
export function SaduBand({ variant = "band", height = 12, tone = "ink", fade = false, className, style }: SaduBandProps) {
  const fadeMask = fade ? "linear-gradient(90deg, transparent, #000 18%, #000 82%, transparent)" : undefined;
  return (
    <div aria-hidden className={cn("relative w-full shrink-0", className)} style={{ height, ...style, WebkitMaskImage: fadeMask, maskImage: fadeMask }}>
      <div className={cn("sadu absolute inset-0", variants[variant], tones[tone])} />
    </div>
  );
}
