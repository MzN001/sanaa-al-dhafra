import type { ListingCategory } from "@/lib/store/types";
import { cn } from "@/lib/cn";

export type CategoryArtProps = {
  category: ListingCategory;
  /** Varies the composition slightly so neighbouring cards don't look identical (e.g. the listing id). */
  seed?: string;
  className?: string;
  /** Accessible description; omit when the card already names the listing (decorative). */
  title?: string;
};

/**
 * Fallback cover for listings without a photo (there are no stock photos in
 * this project). Deliberately NOT pictorial: a quiet woven panel of Al Sadu
 * bands in the three brand colours, with a different band order per category
 * so the grid has rhythm without looking illustrated. Colours come from CSS
 * vars, so it follows light / dark / high-contrast. Fills its box (slice);
 * give the wrapper an aspect ratio.
 */
export function CategoryArt({ category, seed = "", className, title }: CategoryArtProps) {
  const dark = INK_GROUND.has(category);
  const bg = dark ? "var(--ink)" : "var(--sand-deep)";
  const fg = dark ? "var(--sand)" : "var(--ink)";
  const ac = "var(--terracotta)";
  const recipe = RECIPES[category];
  const shift = (hash(seed) % 4) * 6;

  // Lay the bands out as one centred block.
  const GAP = 12;
  const total = recipe.reduce((s, b) => s + HEIGHT[b], 0) + GAP * (recipe.length - 1);
  let y = (300 - total) / 2;

  return (
    <svg
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      className={cn("block size-full", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect width="400" height="300" fill={bg} />
      {recipe.map((kind, i) => {
        const top = y;
        y += HEIGHT[kind] + GAP;
        return (
          <g key={i} transform={`translate(${-shift} ${top})`}>
            {BANDS[kind]({ fg, ac })}
          </g>
        );
      })}
    </svg>
  );
}

const INK_GROUND = new Set<ListingCategory>(["bakhoor-perfume", "guided-tours", "garages-4x4"]);

function hash(s: string) {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

type Band = "rule" | "zigzag" | "teeth" | "diamonds" | "accent" | "stripes" | "steps";
type P = { fg: string; ac: string };

const W = 448; // wider than the viewBox so the per-card shift never shows an edge
const HEIGHT: Record<Band, number> = { rule: 2, zigzag: 26, teeth: 18, diamonds: 30, accent: 14, stripes: 14, steps: 22 };

const BANDS: Record<Band, (p: P) => React.ReactNode> = {
  rule: ({ fg }) => <rect width={W} height="2" fill={fg} opacity="0.55" />,
  accent: ({ ac }) => <rect width={W} height="14" fill={ac} />,
  stripes: ({ fg }) => (
    <g fill={fg} opacity="0.8">
      <rect width={W} height="2" />
      <rect y="6" width={W} height="2" />
      <rect y="12" width={W} height="2" />
    </g>
  ),
  zigzag: ({ fg }) => (
    <g fill="none" stroke={fg} strokeWidth="1.6">
      <path d={`M0 0H${W}M0 26H${W}`} opacity="0.55" />
      <polyline points={Array.from({ length: 30 }, (_, i) => `${i * 16},${i % 2 ? 6 : 20}`).join(" ")} />
    </g>
  ),
  teeth: ({ fg }) => (
    <g fill={fg}>
      {Array.from({ length: 28 }, (_, i) => (
        <path key={i} d={`M${i * 16} 18l8-14l8 14z`} opacity="0.9" />
      ))}
    </g>
  ),
  diamonds: ({ fg, ac }) => (
    <g>
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d={`M${i * 32 + 16} 2l13 13l-13 13l-13-13z`} fill="none" stroke={fg} strokeWidth="1.6" />
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d={`M${i * 32 + 16} 10l5 5l-5 5l-5-5z`} fill={i % 3 === 1 ? ac : fg} />
      ))}
    </g>
  ),
  steps: ({ fg }) => (
    <path
      d={Array.from({ length: 19 }, (_, i) => `M${i * 24} 20h8v-8h8v-8h8`).join("")}
      fill="none"
      stroke={fg}
      strokeWidth="1.6"
      opacity="0.9"
    />
  ),
};

/** Band order per category: same vocabulary, different weave. */
const RECIPES: Record<ListingCategory, Band[]> = {
  "honey-dates": ["rule", "diamonds", "accent", "zigzag", "rule"],
  "bakhoor-perfume": ["stripes", "zigzag", "accent", "zigzag", "stripes"],
  "crafts-sadu": ["zigzag", "accent", "teeth", "rule", "zigzag"],
  "home-food": ["rule", "teeth", "accent", "stripes", "steps"],
  "farm-visits": ["steps", "rule", "accent", "diamonds", "rule"],
  "majlis-dining": ["stripes", "diamonds", "accent", "diamonds", "stripes"],
  "guided-tours": ["rule", "steps", "accent", "teeth", "rule"],
  "garages-4x4": ["teeth", "stripes", "accent", "stripes", "zigzag"],
  stays: ["rule", "diamonds", "accent", "steps", "rule"],
};
