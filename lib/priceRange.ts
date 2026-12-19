import type { PriceRange } from "@/lib/store/types";

/**
 * Price-range text, safe on the server and in the browser (no React imports).
 * "AED 50 – 100", "Up to AED 25", "AED 500+"; Arabic: "50 – 100 د.إ",
 * "حتى 25 د.إ", "500 د.إ فأكثر". Latin digits in both (UAE usage).
 */
export function formatPriceRange(locale: "en" | "ar", r: PriceRange): string {
  const n = (v: number) => new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 }).format(v);
  if (locale === "ar") {
    if (r.max === undefined) return `${n(r.min)} د.إ فأكثر`;
    if (r.min <= 0) return `حتى ${n(r.max)} د.إ`;
    return `${n(r.min)} – ${n(r.max)} د.إ`;
  }
  if (r.max === undefined) return `AED ${n(r.min)}+`;
  if (r.min <= 0) return `Up to AED ${n(r.max)}`;
  return `AED ${n(r.min)} – ${n(r.max)}`;
}
