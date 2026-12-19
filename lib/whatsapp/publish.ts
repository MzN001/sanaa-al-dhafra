import "server-only";

import { randomBytes } from "node:crypto";
import { getTown } from "@/data/aldhafra";
import { illustrativePhotosFor } from "@/lib/listingImage";
import { getListingCategory } from "@/lib/store/categories";
import { applyCreateListing, applyCreateSeller, applyDeleteListing, validateListingInput } from "@/lib/store/engine";
import { dropPhotos, hashKey, mutate } from "@/lib/store/server";
import type { Bilingual, ListingCategory, ListingKind, TownId } from "@/lib/store/types";
import { defaultDescription, defaultTitle, QUICK_CATEGORIES } from "@/lib/whatsapp/copy";
import type { Session } from "@/lib/whatsapp/session";

/** Public address of the site, for the link the bot sends back. */
export const SITE_URL = (process.env.SANAA_SITE_URL?.trim() || "https://sanaa-al-dhafra.vercel.app").replace(/\/+$/, "");

export const listingLink = (id: string) => `${SITE_URL}/marketplace/?l=${encodeURIComponent(id)}`;

const strip = (s: string) => s.replace(/^[^\p{L}\p{N}]+/u, "").trim();

/** What the seller offers, as a short label in both languages. */
export function whatLabel(s: Session): Bilingual {
  if (s.customCategory) return { en: s.customCategory, ar: s.customCategory };
  const quick = s.kind ? QUICK_CATEGORIES[s.kind].find((c) => c.id === s.category) : undefined;
  if (quick) return { en: strip(quick.title.en), ar: strip(quick.title.ar) };
  return getListingCategory(s.category ?? "home-food").name;
}

/** Where the seller is, in both languages (their own words for "Other"). */
export function placeLabel(s: Session): Bilingual {
  if (s.customPlace) return { en: s.customPlace, ar: s.customPlace };
  return getTown(s.town ?? "madinat-zayed").name;
}

/** Listing title shown on the site. */
export function listingTitle(s: Session): Bilingual {
  if (s.customCategory) return { en: s.customCategory, ar: s.customCategory };
  return defaultTitle(whatLabel(s), placeLabel(s), s.kind ?? "product");
}

/* ----------------------------------------- "Other" → closest category */

const KEYWORDS: Array<[ListingCategory, string[]]> = [
  ["honey-dates", ["honey", "date", "عسل", "تمر", "رطب"]],
  ["bakhoor-perfume", ["bakhoor", "oud", "perfume", "musk", "incense", "بخور", "عود", "عطر", "مسك", "دخون"]],
  ["home-food", ["food", "cook", "meal", "luqaimat", "harees", "milk", "cake", "bread", "sweet", "spice", "coffee beans", "أكل", "اكل", "طبخ", "لقيمات", "هريس", "حليب", "خبز", "حلويات", "حلا", "بهارات", "كيك"]],
  ["crafts-sadu", ["sadu", "craft", "weav", "talli", "basket", "khoos", "embroider", "sew", "pottery", "سدو", "حرف", "حِرف", "تلي", "خوص", "نسيج", "تطريز", "خياطة", "فخار"]],
  ["majlis-dining", ["majlis", "dinner", "lunch", "breakfast", "hospitality", "مجلس", "عشاء", "غداء", "فطور", "ضيافة", "قهوة"]],
  ["farm-visits", ["farm", "camel", "goat", "falcon", "palm", "مزرع", "إبل", "ابل", "نوق", "ماعز", "صقر", "نخل"]],
  ["stays", ["stay", "camp", "tent", "hotel", "glamp", "مخيم", "خيمة", "خيام", "إقامة", "اقامة", "فندق", "استراحة"]],
  ["garages-4x4", ["garage", "4x4", "tyre", "tire", "recovery", "car", "mechanic", "كراج", "إنقاذ", "انقاذ", "سيارة", "سيارات", "تواير", "ميكانيك"]],
  ["guided-tours", ["tour", "trip", "safari", "kayak", "fishing", "desert", "guide", "drive", "رحلة", "رحلات", "جولة", "صيد", "سفاري", "صحراء", "مرشد", "كاياك"]],
];

export function guessCategory(text: string, kind: ListingKind): ListingCategory {
  const t = text.toLowerCase();
  // Products look at goods first; services at experiences first.
  const order = kind === "product" ? KEYWORDS : [...KEYWORDS].reverse();
  for (const [cat, words] of order) if (words.some((w) => t.includes(w))) return cat;
  return kind === "product" ? "crafts-sadu" : "guided-tours";
}

/* ---------------------------------------------- typed town → town id */

const TOWN_WORDS: Array<[TownId, string[]]> = [
  ["liwa", ["liwa", "ليوا", "mezair", "مزيرع", "moreeb", "moreb", "مرعب", "hameem", "حميم"]],
  ["madinat-zayed", ["madinat zayed", "zayed city", "bida zayed", "bid zayed", "مدينة زايد", "بدع زايد", "بدع"]],
  ["ghayathi", ["ghayathi", "ghiyathi", "غياثي"]],
  ["al-marfa", ["marfa", "mirfa", "المرفأ", "المرفا", "مرفا"]],
  ["al-sila", ["sila", "silaa", "السلع"]],
  ["delma", ["delma", "dalma", "دلما"]],
];

/** A town id when the typed place is one of the six towns, else null. */
export function matchTown(text: string): TownId | null {
  const t = text.toLowerCase();
  for (const [id, words] of TOWN_WORDS) if (words.some((w) => t.includes(w))) return id;
  return null;
}

/* ------------------------------------------------------------- publish */

/** Creates (or reuses) the WhatsApp seller and publishes the listing. Returns its id. */
export async function publishListing(phone: string, s: Session): Promise<{ id: string; title: Bilingual }> {
  const kind: ListingKind = s.kind ?? "product";
  const category: ListingCategory = s.category ?? (s.customCategory ? guessCategory(s.customCategory, kind) : "home-food");
  const town: TownId = s.town ?? "madinat-zayed";
  const name = (s.name || s.profileName || "Sanaa seller").slice(0, 80);
  const what = whatLabel(s);
  const place = placeLabel(s);
  const title = listingTitle(s);
  const fit = (b: Bilingual, max: number): Bilingual => ({ en: b.en.slice(0, max), ar: b.ar.slice(0, max) });
  const description = s.extra ? { en: s.extra, ar: s.extra } : defaultDescription(name, what, place);
  const ownPhotos = s.photos.slice(0, 3);
  const photos = ownPhotos.length ? ownPhotos : illustrativePhotosFor({ category, title, description }).slice(0, 1);

  const input = validateListingInput({
    kind,
    title: fit(title, 90),
    description: fit(description, 1500),
    category,
    town,
    priceAED: s.range?.min ?? 0,
    priceUnit: kind === "product" ? "item" : "person",
    source: "voice",
    photos,
    ...(photos.length ? { photoKind: ownPhotos.length ? "own" : "illustrative" } : {}),
    sedanOk: kind === "experience" ? s.sedanOk !== false : true,
    ...(kind === "product" ? { deliveryZones: s.zones?.length ? s.zones : ["festival-pickup"] } : {}),
    whatsapp: phone,
  });

  return mutate((draft, now) => {
    let seller = draft.sellers.find((x) => x.via === "whatsapp" && x.whatsapp === phone);
    if (!seller) {
      // The seller is identified by their WhatsApp number; the website key is random and never used.
      seller = applyCreateSeller(draft, { name: { en: name, ar: name }, town, whatsapp: phone, kind: "voice", key: "" }, hashKey(randomBytes(32).toString("hex")), now);
      seller.via = "whatsapp";
    } else {
      seller.name = { en: name, ar: name };
      seller.town = town;
    }
    const listing = applyCreateListing(draft, seller, input, now);
    if (s.range) listing.priceRange = s.range.max === undefined ? { min: s.range.min } : { min: s.range.min, max: s.range.max };
    if (s.customPlace) listing.place = { en: s.customPlace.slice(0, 80), ar: s.customPlace.slice(0, 80) };
    listing.via = "whatsapp";
    return { id: listing.id, title: listing.title };
  });
}

/** Deletes every listing (and photo) this WhatsApp number published, and the seller record. Returns how many listings. */
export async function deleteSellerData(phone: string): Promise<number> {
  const { count, photos } = await mutate((draft, now) => {
    const ids = new Set(draft.sellers.filter((x) => x.via === "whatsapp" && x.whatsapp === phone).map((x) => x.id));
    const mine = draft.listings.filter((l) => ids.has(l.sellerId));
    const photos = mine.flatMap((l) => l.photos);
    for (const l of mine) applyDeleteListing(draft, l.id, now);
    if (ids.size) draft.sellers = draft.sellers.filter((x) => !ids.has(x.id));
    return { count: mine.length, photos };
  });
  await dropPhotos(photos);
  return count;
}
