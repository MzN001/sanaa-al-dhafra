/**
 * Sanaa Al Dhafra brand components.
 *
 *   <SanaaMark size={40} />                         mark only, currentColor
 *   <SanaaMark size={40} title="Sanaa Al Dhafra" /> with an accessible name
 *   <SanaaLogo />                                   horizontal: mark + SANAA AL DHAFRA | صناعة الظفرة
 *   <SanaaLogo variant="stacked" size={96} />       mark above the wordmark (+ Arabic)
 *
 * The mark is traced from the supplied artwork (see components/brand/sanaaMark.ts).
 * Colour follows `currentColor`: wrap it in text-ink (default look), text-cream
 * on ink, or text-accent for the rare accent use. Never recolour parts of it.
 *
 * Server-safe (no hooks): usable from server and client components.
 */

import { SANAA_MARK_D, SANAA_MARK_H, SANAA_MARK_VIEWBOX, SANAA_MARK_W } from "@/components/brand/sanaaMark";
import { cn } from "@/lib/cn";

export { emblemSvgGroup, emblemSvgString } from "@/components/brand/sanaaMark";

export const BRAND = {
  en: "Sanaa Al Dhafra",
  ar: "صناعة الظفرة",
  wordmark: "SANAA AL DHAFRA",
  short: "Sanaa",
} as const;

export type SanaaMarkProps = {
  /** Rendered HEIGHT in px (width follows the 370:394 ratio). */
  size?: number;
  /** Accessible name. Omit when visible text already names the brand (decorative). */
  title?: string;
  className?: string;
};

export function SanaaMark({ size = 40, title, className }: SanaaMarkProps) {
  const w = Math.round(((size * SANAA_MARK_W) / SANAA_MARK_H) * 100) / 100;
  return (
    <svg
      viewBox={SANAA_MARK_VIEWBOX}
      width={w}
      height={size}
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {title && <title>{title}</title>}
      <path fill="currentColor" fillRule="evenodd" d={SANAA_MARK_D} />
    </svg>
  );
}

export type SanaaLogoProps = {
  /**
   * horizontal — mark at the start, wordmark beside it (navbar, footer)
   * stacked    — mark centred above the wordmark (intro, cards, print)
   */
  variant?: "horizontal" | "stacked";
  /** Show the Arabic name "صناعة الظفرة" (horizontal: after a hairline divider; stacked: under the wordmark). Default true. */
  showArabic?: boolean;
  /** Hide the Latin wordmark (e.g. narrow phones in Arabic). */
  showLatin?: boolean;
  /** Mark height in px. Text scales from it. Default 36 (horizontal) / 96 (stacked). */
  size?: number;
  /** Accessible name for the whole lockup (defaults to "Sanaa Al Dhafra"). Pass "" when a parent link already has a label. */
  label?: string;
  className?: string;
};

/**
 * Mark + wordmark lockup. Latin wordmark: Jost (font-display), uppercase,
 * wide tracking — matching the Futura-like original. Arabic: Readex Pro.
 */
export function SanaaLogo({ variant = "horizontal", showArabic = true, showLatin = true, size, label, className }: SanaaLogoProps) {
  const name = label ?? BRAND.en;
  if (variant === "stacked") {
    const h = size ?? 96;
    return (
      <span role={name ? "img" : undefined} aria-label={name || undefined} className={cn("inline-flex flex-col items-center text-center", className)}>
        <SanaaMark size={h} />
        {showLatin && (
          <span
            aria-hidden
            lang="en"
            className="font-display font-medium leading-none whitespace-nowrap uppercase"
            style={{ fontSize: Math.max(12, h * 0.2), letterSpacing: "0.16em", marginTop: h * 0.2, marginInlineEnd: "-0.16em" }}
          >
            {BRAND.wordmark}
          </span>
        )}
        {showArabic && (
          <span aria-hidden lang="ar" dir="rtl" className="font-sans font-medium leading-none" style={{ fontSize: Math.max(12, h * 0.17), marginTop: h * 0.12 }}>
            {BRAND.ar}
          </span>
        )}
      </span>
    );
  }

  const h = size ?? 36;
  const text = Math.max(12, Math.round(h * 0.42));
  return (
    <span role={name ? "img" : undefined} aria-label={name || undefined} className={cn("inline-flex items-center", className)} style={{ gap: h * 0.3 }}>
      <SanaaMark size={h} />
      {(showLatin || showArabic) && (
        <span aria-hidden className="flex items-center leading-none whitespace-nowrap" style={{ gap: h * 0.3 }}>
          {showLatin && (
            <span lang="en" dir="ltr" className="font-display font-medium uppercase" style={{ fontSize: text, letterSpacing: "0.14em" }}>
              {BRAND.wordmark}
            </span>
          )}
          {showLatin && showArabic && <span className="block w-px self-stretch bg-current opacity-30" style={{ minHeight: text * 1.2 }} />}
          {showArabic && (
            <span lang="ar" dir="rtl" className="font-sans font-medium" style={{ fontSize: text * 1.05 }}>
              {BRAND.ar}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
