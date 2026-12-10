/**
 * Bilingual storefront for Host Studio.
 *
 * Two layers:
 *  - `generateStorefront()` — the deterministic template (category + town +
 *    the owner's story + access features). Instant, works offline, and is the
 *    FALLBACK whenever the AI is not configured or a request fails.
 *  - `withAiCopy()` — overlays the AI-written name / tagline / description
 *    from /api/ai/storefront (see useAiStorefront.ts). Price, category, town
 *    and access labels always come from the template, never from the model.
 */

import type { CategoryId, PriceUnit, TownId } from "@/data/aldhafra";
import { getCategory, getTown } from "@/data/aldhafra";
import type { StorefrontCopy } from "@/lib/ai/contract";
import type { Bilingual } from "@/lib/i18n";
import { dictionaries, formatAED } from "@/lib/i18n";
import type { Locale, PodNeeds } from "@/lib/prefs";

export type StorefrontInput = {
  category: CategoryId;
  town: TownId;
  name: string;
  /** null = price on request. */
  priceAED: number | null;
  pod: PodNeeds;
  /** The owner's story (dictated or typed) and the language it was told in; null when empty. */
  story: { text: string; lang: Locale } | null;
};

export type StorefrontSide = {
  lang: Locale;
  name: string;
  /** "Food & Kitchens in Liwa" */
  tagline: string;
  categoryName: string;
  townName: string;
  description: string;
  price: string;
  podLabels: string[];
};

export type Storefront = {
  en: StorefrontSide;
  ar: StorefrontSide;
  /** Stable seed for the QR pattern. */
  seed: string;
};

/** Default price unit per category. */
export const PRICE_UNIT: Record<CategoryId, PriceUnit> = {
  food: "person",
  farms: "person",
  crafts: "workshop",
  garages: "vehicle",
  guides: "group",
};

const INTRO: Record<CategoryId, Bilingual> = {
  food: {
    en: "A home kitchen in {town}, serving food the way it is cooked at home.",
    ar: "مطبخ بيتي في {town} يقدّم الأكل كما يُطبخ في البيت.",
  },
  farms: {
    en: "A family farm in {town}. Come and see where your dates and honey come from.",
    ar: "مزرعة عائلية في {town}؛ تعال وشاهد من أين يأتي تمرك وعسلك.",
  },
  crafts: {
    en: "A local craft shop in {town}, with pieces made by hand.",
    ar: "متجر حِرف محلي في {town}، قطعه مصنوعة يدويًا.",
  },
  garages: {
    en: "A 4x4 garage in {town} that gets you ready for the sand and helps when you are stuck.",
    ar: "كراج دفع رباعي في {town} يجهّزك للرمال ويساعدك إذا علقت.",
  },
  guides: {
    en: "A local guide in {town} who knows every track and every story.",
    ar: "مرشد محلي في {town} يعرف كل درب وكل حكاية.",
  },
};

const TEXT = {
  tagline: { en: "{category} in {town}", ar: "{category} في {town}" },
  access: { en: "Good to know: {list}.", ar: "معلومة مفيدة: {list}." },
  closing: { en: "Message us on WhatsApp to plan your visit.", ar: "راسلنا عبر واتساب لترتيب زيارتك." },
  priceOnRequest: { en: "Price on request", ar: "السعر عند الطلب" },
} as const;

const fill = (s: string, vars: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);

function joinList(items: string[], lang: Locale): string {
  if (items.length <= 1) return items.join("");
  if (lang === "ar") return `${items.slice(0, -1).join("، ")} و${items[items.length - 1]}`;
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

const POD_ORDER: Array<keyof PodNeeds> = ["wheelchair", "pavedPath", "kidFriendly"];

function side(lang: Locale, input: StorefrontInput): StorefrontSide {
  const d = dictionaries[lang];
  const cat = getCategory(input.category);
  const town = getTown(input.town);
  const townName = town.name[lang];
  const categoryName = cat.name[lang];
  const podLabels = POD_ORDER.filter((k) => input.pod[k]).map((k) => d.pod[`${k}Long`]);

  const parts = [fill(INTRO[input.category][lang], { town: townName })];
  // Offline we can't translate: the story only appears on its own language's side.
  if (input.story && input.story.lang === lang) parts.push(input.story.text.trim());
  if (podLabels.length) {
    const list = joinList(
      podLabels.map((l) => (lang === "en" ? l.toLowerCase() : l)),
      lang,
    );
    parts.push(fill(TEXT.access[lang], { list }));
  }
  parts.push(TEXT.closing[lang]);

  const price =
    input.priceAED !== null && input.priceAED > 0
      ? `${d.common.from} ${formatAED(lang, input.priceAED)} ${d.common.per[PRICE_UNIT[input.category]]}`
      : TEXT.priceOnRequest[lang];

  return {
    lang,
    name: input.name.trim(),
    tagline: fill(TEXT.tagline[lang], { category: categoryName, town: townName }),
    categoryName,
    townName,
    description: parts.join(" "),
    price,
    podLabels,
  };
}

/** Build the bilingual storefront from the template (offline fallback). */
export function generateStorefront(input: StorefrontInput): Storefront {
  return {
    en: side("en", input),
    ar: side("ar", input),
    seed: [input.name.trim().toLowerCase(), input.category, input.town, input.priceAED ?? ""].join("|"),
  };
}

/** Overlay AI-written copy onto the template storefront. */
export function withAiCopy(base: Storefront, copy: StorefrontCopy): Storefront {
  const over = (s: StorefrontSide): StorefrontSide => ({
    ...s,
    name: copy.name[s.lang],
    tagline: copy.tagline[s.lang],
    description: copy.description[s.lang],
  });
  return { ...base, en: over(base.en), ar: over(base.ar) };
}
