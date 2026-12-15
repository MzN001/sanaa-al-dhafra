/**
 * Listing category meta: names, blurbs, icons and a restrained tone.
 * Tones map to the three-colour system only (no category rainbow):
 *   accent → burnt orange, ink → ink, muted → warm neutral.
 */

import { BedDouble, Car, ChefHat, Coffee, Compass, Flame, Hexagon, Spool, Tractor } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CategoryId } from "@/data/aldhafra";
import type { Bilingual } from "@/lib/i18n";
import type { ListingCategory, ListingKind } from "@/lib/store/types";

export type ListingCategoryMeta = {
  id: ListingCategory;
  name: Bilingual;
  blurb: Bilingual;
  icon: LucideIcon;
  /** Which kind this category usually holds (both are allowed). */
  primaryKind: ListingKind;
  tone: "accent" | "ink" | "muted";
  /** Legacy 5-way category (Explore map pins, old Host model). */
  legacy: CategoryId;
};

export const LISTING_CATEGORY_META: ListingCategoryMeta[] = [
  {
    id: "honey-dates",
    name: { en: "Honey & Dates", ar: "عسل وتمور" },
    blurb: { en: "Sidr honey, Khalas and Lulu dates from family farms", ar: "عسل السدر وتمور الخلاص واللولو من مزارع العائلات" },
    icon: Hexagon,
    primaryKind: "product",
    tone: "accent",
    legacy: "farms",
  },
  {
    id: "bakhoor-perfume",
    name: { en: "Bakhoor & Perfumes", ar: "بخور وعطور" },
    blurb: { en: "Home-blended bakhoor, oud and musk oils", ar: "بخور منزلي ودهن العود والمسك" },
    icon: Flame,
    primaryKind: "product",
    tone: "ink",
    legacy: "crafts",
  },
  {
    id: "crafts-sadu",
    name: { en: "Crafts & Sadu", ar: "حِرف وسدو" },
    blurb: { en: "Sadu weaving, Talli, khoos baskets and dhow models", ar: "نسيج السدو والتلي وسلال الخوص ونماذج المحامل" },
    icon: Spool,
    primaryKind: "product",
    tone: "ink",
    legacy: "crafts",
  },
  {
    id: "home-food",
    name: { en: "Home-cooked Food", ar: "أكل بيتي" },
    blurb: { en: "Luqaimat, harees and spice mixes from home kitchens", ar: "لقيمات وهريس وبهارات من المطابخ البيتية" },
    icon: ChefHat,
    primaryKind: "product",
    tone: "accent",
    legacy: "food",
  },
  {
    id: "farm-visits",
    name: { en: "Farm Visits", ar: "زيارات المزارع" },
    blurb: { en: "Camels, goats, palms and beehives up close", ar: "الإبل والماعز والنخيل وخلايا النحل عن قرب" },
    icon: Tractor,
    primaryKind: "experience",
    tone: "muted",
    legacy: "farms",
  },
  {
    id: "majlis-dining",
    name: { en: "Majlis Dining", ar: "ضيافة المجالس" },
    blurb: { en: "Coffee, dates and family meals in a local majlis", ar: "قهوة وتمر ووجبات عائلية في مجلس محلي" },
    icon: Coffee,
    primaryKind: "experience",
    tone: "accent",
    legacy: "food",
  },
  {
    id: "guided-tours",
    name: { en: "Guided Tours", ar: "جولات مع مرشد" },
    blurb: { en: "Locals who show you their oasis, coast or sky", ar: "أهل المكان يعرّفونك على واحتهم أو ساحلهم أو سمائهم" },
    icon: Compass,
    primaryKind: "experience",
    tone: "ink",
    legacy: "guides",
  },
  {
    id: "stays",
    name: { en: "Hotels & Stays", ar: "فنادق وإقامات" },
    blurb: { en: "Hotels, resorts and desert camps across the region", ar: "فنادق ومنتجعات ومخيمات صحراوية في المنطقة" },
    icon: BedDouble,
    primaryKind: "experience",
    tone: "ink",
    legacy: "guides",
  },
  {
    id: "garages-4x4",
    name: { en: "4x4 Recovery & Garages", ar: "إنقاذ وكراجات الدفع الرباعي" },
    blurb: { en: "Tyre deflation, recovery and desert prep", ar: "تنفيس الإطارات والإنقاذ وتجهيز الصحراء" },
    icon: Car,
    primaryKind: "experience",
    tone: "muted",
    legacy: "garages",
  },
];

const BY_ID = new Map(LISTING_CATEGORY_META.map((c) => [c.id, c]));

export function getListingCategory(id: ListingCategory): ListingCategoryMeta {
  return BY_ID.get(id) ?? LISTING_CATEGORY_META[0];
}

/** Tailwind classes for a category tone (static strings so Tailwind sees them). */
export const TONE_CLASSES = {
  accent: { text: "text-accent", bg: "bg-accent", soft: "bg-accent-soft", border: "border-accent" },
  ink: { text: "text-ink", bg: "bg-ink", soft: "bg-cream-deep", border: "border-ink" },
  muted: { text: "text-ink-muted", bg: "bg-ink-muted", soft: "bg-cream-deep", border: "border-line-strong" },
} as const;
