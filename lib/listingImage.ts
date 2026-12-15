/**
 * Illustrative pictures for seller listings that have no photo of their own.
 *
 * Free-licence photos already in public/photos/ (credits in
 * public/photos/CREDITS.txt), mapped to every ListingCategory. A listing that
 * uses one is published with `photoKind: "illustrative"`, and every card and
 * detail sheet shows an "Illustrative photo" label.
 */

import type { Bilingual } from "@/lib/i18n";
import type { ListingCategory } from "@/lib/store/types";

/* ---------------------------------------------------- illustrative photos */

/** Category → realistic photos that exist in public/photos/ (first = most typical). */
export const ILLUSTRATIVE_PHOTOS: Record<ListingCategory, readonly string[]> = {
  "honey-dates": ["/photos/honey-2.jpg", "/photos/dates.jpg", "/photos/honey.jpg"],
  "bakhoor-perfume": ["/photos/bakhoor.jpg", "/photos/oud.jpg", "/photos/perfume.jpg"],
  "crafts-sadu": ["/photos/sadu.jpg", "/photos/talli.jpg", "/photos/khoos.jpg", "/photos/nets-2.jpg", "/photos/nets.jpg"],
  "home-food": ["/photos/luqaimat.jpg", "/photos/stew.jpg", "/photos/machboos.jpg", "/photos/spice.jpg", "/photos/breakfast.jpg"],
  "farm-visits": ["/photos/date-farm.jpg", "/photos/camel.jpg", "/photos/date-farm-2.jpg", "/photos/camel-2.jpg", "/photos/oasis.jpg"],
  "majlis-dining": ["/photos/coffee.jpg", "/photos/machboos.jpg", "/photos/breakfast.jpg", "/photos/fish.jpg", "/photos/stew.jpg"],
  "guided-tours": ["/photos/dunes.jpg", "/photos/kayak.jpg", "/photos/stars.jpg", "/photos/oasis.jpg", "/photos/flamingo.jpg", "/photos/coast.jpg", "/photos/camel-2.jpg"],
  stays: ["/photos/desert-camp.jpg", "/photos/camp.jpg", "/photos/tents.jpg", "/photos/stars.jpg"],
  "garages-4x4": ["/photos/workshop.jpg", "/photos/tyre.jpg", "/photos/workshop-2.jpg", "/photos/tow.jpg", "/photos/dunes.jpg"],
};

/** Words in the listing text that point at a more specific photo (EN + AR, lowercase). */
const KEYWORD_PHOTOS: Array<[string[], string[]]> = [
  [["honey", "عسل"], ["/photos/honey-2.jpg", "/photos/honey.jpg"]],
  [["date", "تمر", "رطب", "خلاص"], ["/photos/dates.jpg", "/photos/date-farm.jpg"]],
  [["bakhoor", "bukhoor", "incense", "بخور"], ["/photos/bakhoor.jpg"]],
  [["oud", "musk", "عود", "مسك", "دهن"], ["/photos/oud.jpg"]],
  [["perfume", "عطر"], ["/photos/perfume.jpg", "/photos/oud.jpg"]],
  [["sadu", "weave", "weaving", "weaver", "سدو", "نسيج"], ["/photos/sadu.jpg"]],
  [["talli", "embroidery", "التلي"], ["/photos/talli.jpg"]],
  [["khoos", "basket", "palm leaf", "خوص", "سفيف", "سلة"], ["/photos/khoos.jpg"]],
  [["dhow", "net", "محمل", "شباك"], ["/photos/nets-2.jpg", "/photos/nets.jpg"]],
  [["luqaimat", "لقيمات"], ["/photos/luqaimat.jpg"]],
  [["harees", "هريس"], ["/photos/stew.jpg"]],
  [["machboos", "majboos", "kabsa", "مجبوس", "مكبوس", "كبسة"], ["/photos/machboos.jpg"]],
  [["spice", "بهارات", "بزار"], ["/photos/spice.jpg"]],
  [["breakfast", "فطور", "ريوق"], ["/photos/breakfast.jpg"]],
  [["fish", "seafood", "سمك", "الصيد"], ["/photos/fish.jpg"]],
  [["coffee", "gahwa", "قهوة", "دلة"], ["/photos/coffee.jpg"]],
  [["camel", "ناقة", "نوق", "بعير", "إبل", "ابل", "يمل"], ["/photos/camel.jpg", "/photos/camel-2.jpg"]],
  [["kayak", "mangrove", "كاياك", "قرم"], ["/photos/kayak.jpg"]],
  [["flamingo", "bird", "فلامنجو", "طيور"], ["/photos/flamingo.jpg"]],
  [["star", "night sky", "نجوم", "فلك"], ["/photos/stars.jpg"]],
  [["dune", "desert", "sand", "طعس", "كثبان", "صحراء", "رمل"], ["/photos/dunes.jpg"]],
  [["oasis", "واحة"], ["/photos/oasis.jpg"]],
  [["sea", "beach", "island", "بحر", "شاطئ", "جزيرة"], ["/photos/coast.jpg"]],
  [["camp", "مخيم"], ["/photos/desert-camp.jpg", "/photos/camp.jpg"]],
  [["tent", "خيمة", "خيام"], ["/photos/tents.jpg"]],
  [["tyre", "tire", "إطار", "اطار", "تاير"], ["/photos/tyre.jpg"]],
  [["recovery", "tow", "stuck", "سحب", "ونش"], ["/photos/tow.jpg"]],
  [["garage", "repair", "workshop", "كراج", "قراج", "تصليح"], ["/photos/workshop.jpg", "/photos/workshop-2.jpg"]],
];

/** Small stable string hash (FNV-1a) so the same listing text always gets the same photo. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Latin keywords match whole words (plural s/es allowed); Arabic ones match anywhere (attached prefixes). */
function mentions(text: string, word: string): boolean {
  return /^[a-z0-9 ]+$/.test(word) ? new RegExp(`\\b${word}(?:s|es)?\\b`).test(text) : text.includes(word);
}

export type IllustrativeSource = { category: ListingCategory; title: Bilingual; description: Bilingual };

/**
 * Every suitable illustrative photo for a listing, best first. The first
 * entry is chosen deterministically from the listing text (keyword matches
 * win, then the category pool); "Another one" can simply step through the
 * rest of the list. Never empty.
 */
export function illustrativePhotosFor(src: IllustrativeSource): string[] {
  const text = ` ${src.title.en} ${src.title.ar} ${src.description.en} ${src.description.ar} `.toLowerCase();
  const pool = ILLUSTRATIVE_PHOTOS[src.category];
  const hinted = new Set<string>();
  for (const [words, files] of KEYWORD_PHOTOS) if (words.some((w) => mentions(text, w))) files.forEach((f) => hinted.add(f));
  // Best: keyword matches that also fit the category; then other keyword matches; then the category pool.
  const best = pool.filter((p) => hinted.has(p));
  const top = best.length ? best : hinted.size ? Array.from(hinted) : [...pool];
  const ordered = Array.from(new Set([...top, ...hinted, ...pool]));
  // Stable pick among the top matches (variety across similar listings, same photo for the same listing).
  const start = hash(`${src.category}|${src.title.en}|${src.title.ar}`) % top.length;
  return [...top.slice(start), ...top.slice(0, start), ...ordered.slice(top.length)];
}
