/**
 * Seed state for the store — EVERY record here is invented and flagged
 * `sample: true`. Built deterministically (no Date.now / Math.random), so the
 * server file store and the offline local store start identical.
 *
 *  - The 28 legacy hosts (data/aldhafra.ts) become 28 listings (ids kept),
 *    mostly experiences; "The Pearl Diver's Shop" becomes a product.
 *  - 11 extra sample PRODUCTS from the same sample sellers (+2 new sellers).
 *  - A modest set of sample orders and bookings so analytics aren't empty.
 *  - Their WhatsApp numbers are the fictional +971 50 000 0xxx placeholders;
 *    the UI never opens a real chat for `sample` listings (lib/links DEMO_CONTACTS).
 */

import { communityListings, communitySellers } from "@/lib/store/community-data";
import { directoryListings } from "@/lib/store/directory-data";
import { hosts, offSeasonAlert, project, towns, unproject } from "@/data/aldhafra";
import type { Host, TownId } from "@/data/aldhafra";
import type {
  Booking,
  DeliveryZone,
  Listing,
  ListingCategory,
  ListingKind,
  Order,
  ReturnAlert,
  SellerRecord,
  StoreState,
} from "@/lib/store/types";
import type { Bilingual, PriceUnit } from "@/lib/store/types";

/**
 * Cover photo per seeded listing: illustrative, free-licence images in
 * /public/photos (authors and licences in /photos/CREDITS.txt). They show the
 * kind of product or place, not the invented sample seller itself.
 */
export const SEED_PHOTOS: Record<string, string> = {
  "liwa-date-kitchen": "/photos/dates.jpg",
  "liwa-sidr-honey": "/photos/honey-2.jpg",
  "liwa-sadu-weavers": "/photos/sadu.jpg",
  "liwa-camel-farm": "/photos/camel.jpg",
  "liwa-oasis-walk": "/photos/oasis.jpg",
  "moreb-dune-garage": "/photos/dunes.jpg",
  "moreb-star-guide": "/photos/stars.jpg",
  "mz-harees-house": "/photos/stew.jpg",
  "mz-khoos-studio": "/photos/khoos.jpg",
  "mz-auto-prep": "/photos/workshop.jpg",
  "mz-date-farm": "/photos/date-farm.jpg",
  "mz-festival-guide": "/photos/road.jpg",
  "marfa-fish-grill": "/photos/fish.jpg",
  "marfa-fishermen-breakfast": "/photos/breakfast.jpg",
  "marfa-dhow-models": "/photos/nets-2.jpg",
  "marfa-mangrove-kayak": "/photos/kayak.jpg",
  "marfa-tyre-recovery": "/photos/tyre.jpg",
  "ghayathi-majlis-coffee": "/photos/coffee.jpg",
  "ghayathi-talli-circle": "/photos/talli.jpg",
  "ghayathi-desert-garage": "/photos/workshop-2.jpg",
  "ghayathi-ghaf-farm": "/photos/date-farm-2.jpg",
  "sila-sea-breeze-kitchen": "/photos/machboos.jpg",
  "sila-flamingo-guide": "/photos/flamingo.jpg",
  "sila-net-makers": "/photos/nets.jpg",
  "sila-camel-dairy": "/photos/camel-2.jpg",
  "delma-pearl-kitchen": "/photos/fish.jpg",
  "delma-heritage-walk": "/photos/coast.jpg",
  "delma-diver-shop": "/photos/pearl.jpg",
  "p-sidr-honey-jar": "/photos/honey.jpg",
  "p-khalas-dates-box": "/photos/dates.jpg",
  "p-luqaimat-box": "/photos/luqaimat.jpg",
  "p-bakhoor-ghayathi": "/photos/bakhoor.jpg",
  "p-oud-musk-oil": "/photos/oud.jpg",
  "p-sadu-cushion": "/photos/sadu.jpg",
  "p-talli-bracelet": "/photos/talli.jpg",
  "p-khoos-basket": "/photos/khoos.jpg",
  "p-dhow-model": "/photos/nets-2.jpg",
  "p-harees-pot": "/photos/stew.jpg",
  "p-machboos-spice": "/photos/spice.jpg"
};

export const SEED_EPOCH = "2026-12-01T08:00:00.000Z";

/* ---------------------------------------------------- return alerts */

export const RETURN_ALERTS: ReturnAlert[] = [
  {
    id: offSeasonAlert.id,
    theme: "new-moon",
    title: offSeasonAlert.title,
    body: offSeasonAlert.body,
    town: offSeasonAlert.town,
    stop: offSeasonAlert.stop,
    window: offSeasonAlert.window,
    discountPct: 40,
    code: "NEWMOON40",
    categories: ["guided-tours", "garages-4x4"],
  },
  {
    id: "mangrove-tides-apr-2027",
    theme: "mangrove-tides",
    title: { en: "Spring Mangrove Tides — 40% Off Your Return", ar: "مدّ القرم في الربيع — خصم 40٪ على عودتك" },
    body: {
      en: "The highest spring tides flood the Al Marfa mangrove channels: the calmest paddling of the year, with herons nesting. Come back and pay less while local guides keep earning.",
      ar: "أعلى مدّ في الربيع يملأ قنوات القرم في المرفأ: أهدأ تجديف في السنة مع تعشيش البلشونات. عُد وادفع أقل ويستمر دخل المرشدين المحليين.",
    },
    town: "al-marfa",
    window: { start: "2027-04-14", end: "2027-04-20" },
    discountPct: 40,
    code: "MANGROVE40",
    categories: ["guided-tours", "majlis-dining"],
  },
  {
    id: "oasis-harvest-jul-2027",
    theme: "oasis-harvest",
    title: { en: "Liwa Oasis Date Harvest — 40% Off Your Return", ar: "موسم جني التمور في واحة ليوا — خصم 40٪ على عودتك" },
    body: {
      en: "Khalas and Lulu ripen in July. Join the early-morning harvest on a family farm, then take a box home — in the quiet season, at 40% off.",
      ar: "ينضج الخلاص واللولو في يوليو. شارك في الجني صباحًا في مزرعة عائلية وخذ معك صندوقًا، في الموسم الهادئ وبخصم 40٪.",
    },
    town: "liwa",
    stop: "mezairaa",
    window: { start: "2027-07-01", end: "2027-07-31" },
    discountPct: 40,
    code: "HARVEST40",
    categories: ["farm-visits", "honey-dates", "home-food"],
  },
];

/* --------------------------------------------- legacy host → listing */

const HOST_MAP: Record<string, { kind: ListingKind; category: ListingCategory; unit?: PriceUnit; rating: number; views: number; capacity?: number }> = {
  "liwa-date-kitchen": { kind: "experience", category: "majlis-dining", rating: 4.9, views: 412, capacity: 16 },
  "liwa-sidr-honey": { kind: "experience", category: "farm-visits", rating: 4.8, views: 288, capacity: 12 },
  "liwa-sadu-weavers": { kind: "experience", category: "crafts-sadu", rating: 4.9, views: 351, capacity: 8 },
  "liwa-camel-farm": { kind: "experience", category: "farm-visits", rating: 4.7, views: 506, capacity: 20 },
  "liwa-oasis-walk": { kind: "experience", category: "guided-tours", rating: 4.8, views: 298, capacity: 15 },
  "moreb-dune-garage": { kind: "experience", category: "garages-4x4", rating: 4.6, views: 233, capacity: 6 },
  "moreb-star-guide": { kind: "experience", category: "guided-tours", rating: 4.9, views: 377, capacity: 10 },
  "mz-harees-house": { kind: "experience", category: "majlis-dining", rating: 4.7, views: 265, capacity: 24 },
  "mz-khoos-studio": { kind: "experience", category: "crafts-sadu", rating: 4.8, views: 190, capacity: 10 },
  "mz-auto-prep": { kind: "experience", category: "garages-4x4", rating: 4.5, views: 141, capacity: 8 },
  "mz-date-farm": { kind: "experience", category: "farm-visits", rating: 4.6, views: 222, capacity: 18 },
  "mz-festival-guide": { kind: "experience", category: "guided-tours", rating: 4.8, views: 318, capacity: 12 },
  "marfa-fish-grill": { kind: "experience", category: "majlis-dining", rating: 4.6, views: 302, capacity: 30 },
  "marfa-fishermen-breakfast": { kind: "experience", category: "majlis-dining", rating: 4.8, views: 176, capacity: 10 },
  "marfa-dhow-models": { kind: "experience", category: "crafts-sadu", rating: 4.9, views: 158, capacity: 6 },
  "marfa-mangrove-kayak": { kind: "experience", category: "guided-tours", rating: 4.9, views: 344, capacity: 8 },
  "marfa-tyre-recovery": { kind: "experience", category: "garages-4x4", rating: 4.4, views: 98, capacity: 4 },
  "ghayathi-majlis-coffee": { kind: "experience", category: "majlis-dining", rating: 4.9, views: 201, capacity: 14 },
  "ghayathi-talli-circle": { kind: "experience", category: "crafts-sadu", rating: 4.8, views: 147, capacity: 8 },
  "ghayathi-desert-garage": { kind: "experience", category: "garages-4x4", rating: 4.5, views: 87, capacity: 6 },
  "ghayathi-ghaf-farm": { kind: "experience", category: "farm-visits", rating: 4.7, views: 164, capacity: 12 },
  "sila-sea-breeze-kitchen": { kind: "experience", category: "majlis-dining", rating: 4.7, views: 133, capacity: 16 },
  "sila-flamingo-guide": { kind: "experience", category: "guided-tours", rating: 4.8, views: 121, capacity: 10 },
  "sila-net-makers": { kind: "experience", category: "crafts-sadu", rating: 4.6, views: 76, capacity: 8 },
  "sila-camel-dairy": { kind: "experience", category: "farm-visits", rating: 4.5, views: 92, capacity: 15 },
  "delma-pearl-kitchen": { kind: "experience", category: "majlis-dining", rating: 4.8, views: 139, capacity: 12 },
  "delma-heritage-walk": { kind: "experience", category: "guided-tours", rating: 4.9, views: 128, capacity: 12 },
  "delma-diver-shop": { kind: "product", category: "crafts-sadu", unit: "item", rating: 4.7, views: 184 },
};

const PRO_CATEGORIES: ListingCategory[] = ["garages-4x4", "guided-tours"];

function isoDay(day: string, hour = 8): string {
  return `${day}T${String(hour).padStart(2, "0")}:00:00.000Z`;
}

function sellerFromHost(h: Host, i: number): SellerRecord {
  const meta = HOST_MAP[h.id];
  return {
    id: `s-${h.id}`,
    name: h.name,
    town: h.town,
    whatsapp: h.whatsapp,
    kind: PRO_CATEGORIES.includes(meta.category) ? "pro" : "voice",
    sample: true,
    createdAt: isoDay(`${h.since}-${String((i % 9) + 1).padStart(2, "0")}-15`),
  };
}

function listingFromHost(h: Host, i: number): Listing {
  const meta = HOST_MAP[h.id];
  const created = isoDay(`${h.since}-${String((i % 9) + 1).padStart(2, "0")}-15`);
  const base: Listing = {
    id: h.id,
    kind: meta.kind,
    title: h.name,
    description: h.description,
    category: meta.category,
    sellerId: `s-${h.id}`,
    sellerName: h.name,
    town: h.town,
    stop: h.stop,
    geo: h.geo,
    x: h.x,
    y: h.y,
    priceAED: h.priceAED,
    priceUnit: meta.unit ?? h.priceUnit,
    photos: SEED_PHOTOS[h.id] ? [SEED_PHOTOS[h.id]] : [],
    pod: h.pod,
    sedanOk: h.sedanOk,
    whatsapp: h.whatsapp,
    rating: meta.rating,
    source: "seed",
    sample: true,
    status: "live",
    createdAt: created,
    updatedAt: created,
    views: meta.views,
  };
  if (meta.kind === "product") {
    base.stockQty = 14;
    base.deliveryZones = ["festival-pickup", "al-dhafra-delivery", "uae-wide"];
  } else {
    base.capacity = meta.capacity;
  }
  return base;
}

/* ------------------------------------------------- extra sample products */

type ProductSeed = {
  id: string;
  sellerId: string;
  title: Bilingual;
  description: Bilingual;
  category: ListingCategory;
  priceAED: number;
  priceUnit: PriceUnit;
  stockQty: number;
  zones: DeliveryZone[];
  rating: number;
  views: number;
  day: string;
};

const ALL_ZONES: DeliveryZone[] = ["festival-pickup", "al-dhafra-delivery", "uae-wide"];
const LOCAL_ZONES: DeliveryZone[] = ["festival-pickup", "al-dhafra-delivery"];

const PRODUCT_SEEDS: ProductSeed[] = [
  {
    id: "p-sidr-honey-jar",
    sellerId: "s-liwa-sidr-honey",
    title: { en: "Liwa Sidr Honey, 500 g jar", ar: "عسل سدر ليوا، برطمان 500 غ" },
    description: {
      en: "Single-season Sidr honey from the Al Hamra hives, unheated and unfiltered beyond a cloth sieve. Thick, floral, a little smoky.",
      ar: "عسل سدر من موسم واحد من خلايا الحمراء، غير مسخّن ولا مصفّى إلا بقطعة قماش. كثيف وزهري مع لمسة دخان.",
    },
    category: "honey-dates",
    priceAED: 120,
    priceUnit: "jar",
    stockQty: 24,
    zones: ALL_ZONES,
    rating: 4.9,
    views: 466,
    day: "2026-11-02",
  },
  {
    id: "p-khalas-dates-box",
    sellerId: "s-mz-date-farm",
    title: { en: "Khalas & Lulu dates, 1 kg box", ar: "تمر خلاص ولولو، صندوق 1 كغ" },
    description: {
      en: "This season's Khalas and Lulu, hand-sorted on the farm and packed in a palm-frond lined box.",
      ar: "خلاص ولولو من هذا الموسم، مفروزة يدويًا في المزرعة ومعبأة في صندوق مبطن بالخوص.",
    },
    category: "honey-dates",
    priceAED: 45,
    priceUnit: "box",
    stockQty: 60,
    zones: ALL_ZONES,
    rating: 4.7,
    views: 391,
    day: "2026-10-20",
  },
  {
    id: "p-luqaimat-box",
    sellerId: "s-liwa-date-kitchen",
    title: { en: "Luqaimat & date bread box", ar: "صندوق لقيمات وخبز تمر" },
    description: {
      en: "Twenty warm luqaimat with date syrup and a round of date bread, made to order for pickup at the festival.",
      ar: "عشرون حبة لقيمات دافئة مع دبس التمر ورغيف خبز تمر، تُحضَّر حسب الطلب للاستلام في المهرجان.",
    },
    category: "home-food",
    priceAED: 35,
    priceUnit: "box",
    stockQty: 30,
    zones: LOCAL_ZONES,
    rating: 4.9,
    views: 522,
    day: "2026-11-18",
  },
  {
    id: "p-bakhoor-ghayathi",
    sellerId: "s-umm-hamdan-bakhoor",
    title: { en: "Umm Hamdan's home bakhoor, 100 g", ar: "بخور أم حمدان المنزلي، 100 غ" },
    description: {
      en: "Agarwood chips soaked in rose, saffron and musk, then dried for six weeks. Blended in small batches in Ghayathi.",
      ar: "رقائق عود منقوعة في الورد والزعفران والمسك ثم مجففة ستة أسابيع. تُخلط بكميات صغيرة في غياثي.",
    },
    category: "bakhoor-perfume",
    priceAED: 80,
    priceUnit: "box",
    stockQty: 18,
    zones: ALL_ZONES,
    rating: 4.8,
    views: 309,
    day: "2026-11-06",
  },
  {
    id: "p-oud-musk-oil",
    sellerId: "s-bin-saif-oud",
    title: { en: "Oud & white musk oil, 12 ml", ar: "دهن عود ومسك أبيض، 12 مل" },
    description: {
      en: "A soft everyday oud blended with white musk, in a hand-filled glass bottle with a stick applicator.",
      ar: "دهن عود ناعم للاستخدام اليومي ممزوج بالمسك الأبيض، في قارورة زجاجية تُعبأ يدويًا مع عود للتطبيق.",
    },
    category: "bakhoor-perfume",
    priceAED: 150,
    priceUnit: "bottle",
    stockQty: 9,
    zones: ALL_ZONES,
    rating: 4.6,
    views: 214,
    day: "2026-10-29",
  },
  {
    id: "p-sadu-cushion",
    sellerId: "s-liwa-sadu-weavers",
    title: { en: "Sadu cushion cover, 45 cm", ar: "غطاء وسادة سدو، 45 سم" },
    description: {
      en: "Hand-woven on a ground loom in red, black and natural wool, with the classic zig-zag 'eyes' band.",
      ar: "منسوج يدويًا على النول الأرضي بالصوف الأحمر والأسود والطبيعي، مع شريط «العيون» المتعرج التقليدي.",
    },
    category: "crafts-sadu",
    priceAED: 220,
    priceUnit: "item",
    stockQty: 5,
    zones: ALL_ZONES,
    rating: 5,
    views: 287,
    day: "2026-11-12",
  },
  {
    id: "p-talli-bracelet",
    sellerId: "s-ghayathi-talli-circle",
    title: { en: "Talli embroidered bracelet", ar: "سوار مطرز بالتلي" },
    description: {
      en: "A narrow band of silver-thread Talli on cotton, finished with a hand-tied clasp. Each one takes an afternoon.",
      ar: "شريط رفيع من تلي خيوط الفضة على القطن، بمشبك معقود يدويًا. يستغرق كل سوار عصرًا كاملًا.",
    },
    category: "crafts-sadu",
    priceAED: 65,
    priceUnit: "item",
    stockQty: 12,
    zones: ALL_ZONES,
    rating: 4.8,
    views: 198,
    day: "2026-11-21",
  },
  {
    id: "p-khoos-basket",
    sellerId: "s-mz-khoos-studio",
    title: { en: "Khoos palm-frond basket", ar: "سلة خوص من سعف النخيل" },
    description: {
      en: "A lidded basket plaited from dyed and natural palm fronds — for dates, bread or bakhoor.",
      ar: "سلة بغطاء مضفورة من سعف النخيل المصبوغ والطبيعي، للتمر أو الخبز أو البخور.",
    },
    category: "crafts-sadu",
    priceAED: 90,
    priceUnit: "item",
    stockQty: 7,
    zones: ALL_ZONES,
    rating: 4.7,
    views: 156,
    day: "2026-10-25",
  },
  {
    id: "p-dhow-model",
    sellerId: "s-marfa-dhow-models",
    title: { en: "Small dhow model, 30 cm", ar: "نموذج محمل صغير، 30 سم" },
    description: {
      en: "A boum-style dhow built plank by plank by a retired shipwright, with a cotton sail and teak finish.",
      ar: "محمل على طراز البوم يبنيه لوحًا لوحًا صانع سفن متقاعد، بشراع قطني وتشطيب من خشب الساج.",
    },
    category: "crafts-sadu",
    priceAED: 350,
    priceUnit: "item",
    stockQty: 3,
    zones: ALL_ZONES,
    rating: 4.9,
    views: 241,
    day: "2026-11-09",
  },
  {
    id: "p-harees-pot",
    sellerId: "s-mz-harees-house",
    title: { en: "Family pot of harees (serves 4)", ar: "قدر هريس عائلي (يكفي 4)" },
    description: {
      en: "Wheat and lamb slow-cooked overnight and beaten smooth, with ghee on the side. Collect hot at the festival grounds.",
      ar: "قمح ولحم مطبوخان على مهل طوال الليل ومضروبان حتى النعومة، مع السمن جانبًا. يُستلم ساخنًا من ميدان المهرجان.",
    },
    category: "home-food",
    priceAED: 90,
    priceUnit: "item",
    stockQty: 10,
    zones: ["festival-pickup"],
    rating: 4.8,
    views: 233,
    day: "2026-11-27",
  },
  {
    id: "p-machboos-spice",
    sellerId: "s-sila-sea-breeze-kitchen",
    title: { en: "Fish machboos spice mix, jar", ar: "بهارات مكبوس السمك، برطمان" },
    description: {
      en: "Loomi, cardamom, cumin and the family's own bzar, roasted and ground in Al Sila'. Enough for six pots.",
      ar: "لومي وهيل وكمون وبزار العائلة الخاص، محمّصة ومطحونة في السلع. تكفي ستة قدور.",
    },
    category: "home-food",
    priceAED: 30,
    priceUnit: "jar",
    stockQty: 40,
    zones: ALL_ZONES,
    rating: 4.6,
    views: 118,
    day: "2026-11-15",
  },
];

const EXTRA_SELLERS: Array<{ id: string; name: Bilingual; town: TownId; whatsapp: string; day: string }> = [
  { id: "s-umm-hamdan-bakhoor", name: { en: "Umm Hamdan Bakhoor", ar: "بخور أم حمدان" }, town: "ghayathi", whatsapp: "971500000201", day: "2025-03-10" },
  { id: "s-bin-saif-oud", name: { en: "Bin Saif Oud House", ar: "بيت بن سيف للعود" }, town: "madinat-zayed", whatsapp: "971500000202", day: "2024-11-02" },
];

/* ------------------------------------------------- sample orders/bookings */

const ORDER_SEEDS: Array<[string, number, DeliveryZone, string, Order["status"]]> = [
  ["p-sidr-honey-jar", 2, "uae-wide", "2026-11-04", "completed"],
  ["p-khalas-dates-box", 3, "festival-pickup", "2026-11-08", "completed"],
  ["p-luqaimat-box", 2, "festival-pickup", "2026-11-19", "completed"],
  ["p-bakhoor-ghayathi", 1, "al-dhafra-delivery", "2026-11-22", "completed"],
  ["p-sadu-cushion", 1, "uae-wide", "2026-11-25", "ready"],
  ["p-dhow-model", 1, "uae-wide", "2026-11-28", "accepted"],
  ["p-harees-pot", 1, "festival-pickup", "2026-11-29", "completed"],
  ["p-talli-bracelet", 2, "festival-pickup", "2026-12-02", "accepted"],
  ["delma-diver-shop", 1, "al-dhafra-delivery", "2026-12-03", "new"],
  ["p-oud-musk-oil", 1, "uae-wide", "2026-12-04", "new"],
];

const BOOKING_SEEDS: Array<[string, string, number, Booking["vehicle"], string, Booking["status"], string?]> = [
  // listingId, date, groupSize, vehicle, createdDay, status, discountCode
  ["liwa-camel-farm", "2026-11-14", 4, "sedan", "2026-11-05", "completed"],
  ["liwa-date-kitchen", "2026-11-15", 5, "sedan", "2026-11-06", "completed"],
  ["moreb-star-guide", "2026-11-20", 3, "4x4", "2026-11-10", "completed"],
  ["marfa-mangrove-kayak", "2026-11-22", 2, "sedan", "2026-11-12", "completed"],
  ["mz-festival-guide", "2026-12-12", 6, "sedan", "2026-11-18", "accepted"],
  ["liwa-sadu-weavers", "2026-12-13", 2, "sedan", "2026-11-21", "accepted"],
  ["delma-heritage-walk", "2026-11-29", 4, "sedan", "2026-11-23", "completed"],
  ["ghayathi-majlis-coffee", "2026-11-30", 3, "sedan", "2026-11-24", "completed"],
  ["moreb-dune-garage", "2026-12-05", 1, "4x4", "2026-11-26", "completed"],
  ["sila-flamingo-guide", "2026-12-14", 4, "sedan", "2026-11-30", "new"],
  ["mz-harees-house", "2026-12-15", 8, "sedan", "2026-12-02", "new"],
  ["moreb-star-guide", "2027-06-04", 2, "4x4", "2026-12-03", "accepted", "NEWMOON40"],
];

/** Per-person units multiply by group size; everything else is a flat price. */
export const PER_HEAD_UNITS: readonly PriceUnit[] = ["person", "workshop"];

export function experienceTotal(priceAED: number, unit: PriceUnit, groupSize: number, pct = 0): number {
  const base = PER_HEAD_UNITS.includes(unit) ? priceAED * groupSize : priceAED;
  return Math.round(base * (1 - pct / 100));
}

export function productTotal(priceAED: number, qty: number, pct = 0): number {
  return Math.round(priceAED * qty * (1 - pct / 100));
}

/* ------------------------------------------------------------- builder */

export function buildSeedState(): StoreState {
  const sellers: SellerRecord[] = hosts.map(sellerFromHost);
  for (const s of EXTRA_SELLERS) {
    sellers.push({ id: s.id, name: s.name, town: s.town, whatsapp: s.whatsapp, kind: "voice", sample: true, createdAt: isoDay(s.day) });
  }
  const listings: Listing[] = hosts.map(listingFromHost);

  for (const p of PRODUCT_SEEDS) {
    const seller = sellers.find((s) => s.id === p.sellerId)!;
    const host = listings.find((l) => l.sellerId === p.sellerId);
    const town = towns.find((t) => t.id === seller.town)!;
    // Products sit at the seller's place (or the town centre for the new sellers).
    const x = host ? host.x : town.x + 6;
    const y = host ? host.y : town.y + 8;
    const created = isoDay(p.day, 9);
    listings.push({
      id: p.id,
      kind: "product",
      title: p.title,
      description: p.description,
      category: p.category,
      sellerId: p.sellerId,
      sellerName: seller.name,
      town: seller.town,
      stop: host?.stop,
      geo: host ? host.geo : unproject({ x, y }),
      x,
      y,
      priceAED: p.priceAED,
      priceUnit: p.priceUnit,
      photos: SEED_PHOTOS[p.id] ? [SEED_PHOTOS[p.id]] : [],
      pod: host ? host.pod : { wheelchair: true, pavedPath: true, kidFriendly: true },
      sedanOk: host ? host.sedanOk : true,
      whatsapp: seller.whatsapp,
      stockQty: p.stockQty,
      deliveryZones: p.zones,
      rating: p.rating,
      source: "seed",
      sample: true,
      status: "live",
      createdAt: created,
      updatedAt: created,
      views: p.views,
    });
  }

  // Off-season codes on the seeded experiences they apply to.
  for (const l of listings) {
    if (l.kind !== "experience") continue;
    const codes = RETURN_ALERTS.filter((a) => a.town === l.town && (!a.categories || a.categories.includes(l.category)));
    if (codes.length) l.discountCodes = codes.map((a) => ({ code: a.code, pct: a.discountPct, offSeasonOnly: true }));
  }

  const orders: Order[] = ORDER_SEEDS.map(([listingId, qty, method, day, status], i) => {
    const l = listings.find((x) => x.id === listingId)!;
    const at = isoDay(day, 10 + (i % 6));
    return {
      id: `o-seed-${String(i + 1).padStart(2, "0")}`,
      listingId,
      sellerId: l.sellerId,
      qty,
      method,
      buyerName: "Sample buyer",
      totalAED: productTotal(l.priceAED, qty),
      status,
      sample: true,
      createdAt: at,
      updatedAt: at,
    };
  });

  const bookings: Booking[] = BOOKING_SEEDS.map(([listingId, date, groupSize, vehicle, day, status, code], i) => {
    const l = listings.find((x) => x.id === listingId)!;
    const pct = code ? (RETURN_ALERTS.find((a) => a.code === code)?.discountPct ?? 0) : 0;
    const at = isoDay(day, 11 + (i % 5));
    return {
      id: `b-seed-${String(i + 1).padStart(2, "0")}`,
      listingId,
      sellerId: l.sellerId,
      date,
      groupSize,
      vehicle,
      buyerName: "Sample visitor",
      discountCode: code,
      totalAED: experienceTotal(l.priceAED, l.priceUnit, groupSize, pct),
      passCode: `SAN-S${String(i + 1).padStart(4, "0")}`,
      status,
      sample: true,
      createdAt: at,
      updatedAt: at,
    };
  });

  // Real businesses from public sources go first (see lib/store/directory-data.ts).
  return { version: 1, updatedAt: SEED_EPOCH, listings: [...communityListings(), ...directoryListings(), ...listings], sellers: [...communitySellers(), ...sellers], orders, bookings };
}

/** Map x/y for a point in a town (with a small deterministic offset so pins don't stack). */
export function townPoint(town: TownId, salt: string): { x: number; y: number } {
  const t = towns.find((x) => x.id === town)!;
  let h = 0;
  for (let i = 0; i < salt.length; i++) h = (h * 31 + salt.charCodeAt(i)) | 0;
  const dx = ((h & 0xff) / 255 - 0.5) * 36;
  const dy = (((h >> 8) & 0xff) / 255 - 0.5) * 28;
  return { x: Math.round(t.x + dx), y: Math.round(t.y + dy) };
}

export { project };
