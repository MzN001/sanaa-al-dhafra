/**
 * Static regional data for Sanaa Al Dhafra (towns, routes, map shapes, the
 * legacy 28 sample hosts that seed lib/store/seed.ts, passport + impact baselines).
 *
 * MAP: every x/y in this file lives in ONE shared SVG coordinate space,
 * MAP_VIEWBOX = "0 0 1000 620" (north up, east right). Coordinates were
 * projected from real lat/lng with `project()` below, so geography is
 * plausible: Al Sila' far west on the coast, Delma offshore north-west,
 * Ghayathi inland west, Al Marfa on the coast centre, Madinat Zayed inland
 * centre, Liwa (Mezairaa, Tal Mor'eb) in the south.
 *
 * Map geometry is NOT mirrored in RTL — a map keeps north-up/east-right.
 *
 * WhatsApp numbers are fictional placeholders (+971 50 000 0xxx).
 */

import { ChefHat, Compass, Sprout, Store, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Bilingual } from "@/lib/i18n";
import type { PodNeeds } from "@/lib/prefs";

/* ================================================================== map */

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 620;
export const MAP_VIEWBOX = `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`;

/** Geographic bounds that the viewBox covers. */
export const MAP_BOUNDS = { west: 51.4, east: 54.6, north: 25.0, south: 22.6 } as const;

export type Point = { x: number; y: number };
export type Geo = { lat: number; lng: number };

/** lat/lng → map x/y (equirectangular, good enough at this scale). */
export function project(geo: Geo): Point {
  const x = ((geo.lng - MAP_BOUNDS.west) / (MAP_BOUNDS.east - MAP_BOUNDS.west)) * MAP_WIDTH;
  const y = ((MAP_BOUNDS.north - geo.lat) / (MAP_BOUNDS.north - MAP_BOUNDS.south)) * MAP_HEIGHT;
  return { x: Math.round(x), y: Math.round(y) };
}

/** map x/y → lat/lng (used for Google Maps links). */
export function unproject(p: Point): Geo {
  const lng = MAP_BOUNDS.west + (p.x / MAP_WIDTH) * (MAP_BOUNDS.east - MAP_BOUNDS.west);
  const lat = MAP_BOUNDS.north - (p.y / MAP_HEIGHT) * (MAP_BOUNDS.north - MAP_BOUNDS.south);
  return { lat: Math.round(lat * 10000) / 10000, lng: Math.round(lng * 10000) / 10000 };
}

/** Smooth SVG path (Catmull-Rom → cubic Bézier) through points. */
export function smoothPath(points: ReadonlyArray<readonly [number, number]>, tension = 0.5): string {
  if (points.length < 2) return "";
  const p = points;
  let d = `M${p[0][0]},${p[0][1]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const t = tension / 3;
    const c1x = p1[0] + (p2[0] - p0[0]) * t;
    const c1y = p1[1] + (p2[1] - p0[1]) * t;
    const c2x = p2[0] - (p3[0] - p1[0]) * t;
    const c2y = p2[1] - (p3[1] - p1[1]) * t;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0]},${p2[1]}`;
  }
  return d;
}

/**
 * Static shapes for the stylised regional map. `land` is the mainland
 * polygon (sea is everything above the coast). Draw sea first (full rect),
 * then land, then Delma, then dunes, routes, pins.
 */
export const MAP_SHAPES = {
  land:
    "M0,212 C30,220 60,228 92,236 C104,228 120,228 134,240 C160,256 200,262 252,264 C300,265 340,258 380,246 " +
    "C398,238 410,232 424,232 C460,234 500,248 548,250 C590,251 630,236 670,222 C720,212 770,204 820,186 " +
    "C870,168 910,150 950,136 C970,130 986,124 1000,120 L1000,620 L0,620 Z",
  /** Coastline only (stroke it for a crisp shore). */
  coastline:
    "M0,212 C30,220 60,228 92,236 C104,228 120,228 134,240 C160,256 200,262 252,264 C300,265 340,258 380,246 " +
    "C398,238 410,232 424,232 C460,234 500,248 548,250 C590,251 630,236 670,222 C720,212 770,204 820,186 " +
    "C870,168 910,150 950,136 C970,130 986,124 1000,120",
  delma: "M258,128 C258,112 276,104 292,107 C308,110 314,122 310,134 C306,147 290,152 276,149 C264,146 258,140 258,128 Z",
  /** A few small offshore islands for texture. */
  islets: [
    "M368,168 C368,160 380,156 388,160 C394,164 392,172 384,174 C376,176 368,174 368,168 Z",
    "M520,182 C520,177 528,175 533,178 C537,181 535,186 529,187 C524,188 520,186 520,182 Z",
  ],
  /** Liwa crescent: the arc of oases along the southern dune belt. */
  liwaCrescent: "M600,470 C660,500 720,500 770,486 C810,474 850,470 900,486",
  /** Decorative dune ridge strokes (light, behind everything). */
  dunes: [
    "M120,420 C170,400 220,404 270,424",
    "M300,470 C350,450 400,452 450,474",
    "M520,540 C570,520 620,524 670,546",
    "M820,410 C860,396 900,398 940,414",
    "M180,540 C230,522 280,526 330,546",
    "M560,380 C600,366 640,368 680,384",
    "M860,560 C900,546 940,548 980,562",
  ],
} as const;

/* ================================================================ towns */

export type TownId = "liwa" | "madinat-zayed" | "al-marfa" | "ghayathi" | "al-sila" | "delma";
export type StopId = "mezairaa" | "tal-moreb";
export type TownKind = "oasis" | "inland" | "coast" | "island";

export type Stop = { id: StopId; name: Bilingual; x: number; y: number; geo: Geo };

export type Town = {
  id: TownId;
  name: Bilingual;
  blurb: Bilingual;
  kind: TownKind;
  x: number;
  y: number;
  geo: Geo;
  /** Named stops inside the town area (Liwa only). */
  stops?: Stop[];
};

const g = (lat: number, lng: number): Geo => ({ lat, lng });

export const towns: Town[] = [
  {
    id: "al-sila",
    name: { en: "Al Sila'", ar: "السلع" },
    blurb: {
      en: "The far-western fishing town where the coast meets the border — sea breeze, flamingos and quiet beaches.",
      ar: "بلدة الصيد في أقصى الغرب حيث يلتقي الساحل بالحدود؛ نسيم البحر وطيور الفلامنغو والشواطئ الهادئة.",
    },
    kind: "coast",
    ...project(g(24.03, 51.76)),
    geo: g(24.03, 51.76),
  },
  {
    id: "delma",
    name: { en: "Delma Island", ar: "جزيرة دلما" },
    blurb: {
      en: "An offshore island with pearl-diving history, old coral houses and a slow, friendly pace. Car ferry from Jebel Al Dhanna.",
      ar: "جزيرة بحرية ذات تاريخ عريق في الغوص على اللؤلؤ، وبيوت مرجانية قديمة وإيقاع هادئ ودود. عبّارة سيارات من جبل الظنة.",
    },
    kind: "island",
    ...project(g(24.5, 52.31)),
    geo: g(24.5, 52.31),
  },
  {
    id: "ghayathi",
    name: { en: "Ghayathi", ar: "غياثي" },
    blurb: {
      en: "An inland town of farms and ghaf trees, known for its majlis hospitality and Talli embroidery.",
      ar: "بلدة داخلية تحيط بها المزارع وأشجار الغاف، معروفة بكرم مجالسها وتطريز التلي.",
    },
    kind: "inland",
    ...project(g(23.84, 52.81)),
    geo: g(23.84, 52.81),
  },
  {
    id: "al-marfa",
    name: { en: "Al Marfa", ar: "المرفأ" },
    blurb: {
      en: "A coastal town with a working harbour, fresh-fish grills and mangrove channels to paddle.",
      ar: "بلدة ساحلية فيها ميناء نشط ومشاوي سمك طازج وقنوات قرم للتجديف.",
    },
    kind: "coast",
    ...project(g(24.09, 53.53)),
    geo: g(24.09, 53.53),
  },
  {
    id: "madinat-zayed",
    name: { en: "Madinat Zayed", ar: "مدينة زايد" },
    blurb: {
      en: "The region's inland heart and home of the Al Dhafra Festival — camels, date palms and heritage crafts.",
      ar: "قلب المنطقة الداخلي وموطن مهرجان الظفرة؛ إبل ونخيل وحِرف تراثية.",
    },
    kind: "inland",
    ...project(g(23.68, 53.7)),
    geo: g(23.68, 53.7),
  },
  {
    id: "liwa",
    name: { en: "Liwa", ar: "ليوا" },
    blurb: {
      en: "A crescent of oases at the edge of the Empty Quarter, with some of the tallest dunes on earth at Tal Mor'eb.",
      ar: "هلال من الواحات على حافة الربع الخالي، وفيه من أعلى الكثبان في العالم عند تل مرعب.",
    },
    kind: "oasis",
    ...project(g(23.14, 53.79)),
    geo: g(23.14, 53.79),
    stops: [
      { id: "mezairaa", name: { en: "Mezairaa", ar: "المزيرعة" }, ...project(g(23.14, 53.79)), geo: g(23.14, 53.79) },
      { id: "tal-moreb", name: { en: "Tal Mor'eb", ar: "تل مرعب" }, ...project(g(22.99, 54.06)), geo: g(22.99, 54.06) },
    ],
  },
];

/* =============================================================== routes */

export type Vehicle = "sedan" | "4x4";
export type RouteMode = "road" | "track" | "ferry";
export type JunctionId = "ruwais" | "jebel-dhanna" | "tal-moreb";
export type RouteNodeId = TownId | JunctionId;

export type RouteNode = { id: RouteNodeId; name: Bilingual; x: number; y: number };

export const junctions: RouteNode[] = [
  { id: "ruwais", name: { en: "Ruwais junction", ar: "تقاطع الرويس" }, x: 416, y: 240 },
  { id: "jebel-dhanna", name: { en: "Jebel Al Dhanna jetty", ar: "رصيف جبل الظنة" }, x: 392, y: 236 },
  { id: "tal-moreb", name: { en: "Tal Mor'eb", ar: "تل مرعب" }, ...project(g(22.99, 54.06)) },
];

export type RouteLeg = {
  id: string;
  from: RouteNodeId;
  to: RouteNodeId;
  name: Bilingual;
  /** Minimum vehicle class: "4x4" legs are greyed out when the sedan toggle is on. */
  vehicle: Vehicle;
  /** "ferry" legs should be drawn dashed. */
  mode: RouteMode;
  km: number;
  /** Waypoints in map space, start → end. */
  points: ReadonlyArray<readonly [number, number]>;
  /** Pre-built smooth SVG path through `points`. */
  d: string;
};

function leg(l: Omit<RouteLeg, "d">): RouteLeg {
  return { ...l, d: smoothPath(l.points) };
}

const T = (id: TownId) => {
  const t = towns.find((x) => x.id === id)!;
  return [t.x, t.y] as const;
};
const J = (id: JunctionId) => {
  const j = junctions.find((x) => x.id === id)!;
  return [j.x, j.y] as const;
};

export const routes: RouteLeg[] = [
  leg({
    id: "e11-sila-ruwais",
    from: "al-sila",
    to: "ruwais",
    name: { en: "E11 coast road", ar: "طريق الساحل E11" },
    vehicle: "sedan",
    mode: "road",
    km: 96,
    points: [T("al-sila"), [170, 266], [250, 272], [330, 262], J("ruwais")],
  }),
  leg({
    id: "e11-ruwais-marfa",
    from: "ruwais",
    to: "al-marfa",
    name: { en: "E11 coast road", ar: "طريق الساحل E11" },
    vehicle: "sedan",
    mode: "road",
    km: 98,
    points: [J("ruwais"), [480, 252], [570, 256], T("al-marfa")],
  }),
  leg({
    id: "ruwais-dhanna",
    from: "ruwais",
    to: "jebel-dhanna",
    name: { en: "Jebel Al Dhanna spur", ar: "وصلة جبل الظنة" },
    vehicle: "sedan",
    mode: "road",
    km: 9,
    points: [J("ruwais"), J("jebel-dhanna")],
  }),
  leg({
    id: "delma-ferry",
    from: "jebel-dhanna",
    to: "delma",
    name: { en: "Delma car ferry", ar: "عبّارة دلما للسيارات" },
    vehicle: "sedan",
    mode: "ferry",
    km: 42,
    points: [J("jebel-dhanna"), [350, 190], [306, 150], T("delma")],
  }),
  leg({
    id: "ghayathi-ruwais",
    from: "ghayathi",
    to: "ruwais",
    name: { en: "Ghayathi road", ar: "طريق غياثي" },
    vehicle: "sedan",
    mode: "road",
    km: 32,
    points: [T("ghayathi"), [432, 270], J("ruwais")],
  }),
  leg({
    id: "ghayathi-mz",
    from: "ghayathi",
    to: "madinat-zayed",
    name: { en: "Ghayathi – Madinat Zayed road", ar: "طريق غياثي – مدينة زايد" },
    vehicle: "sedan",
    mode: "road",
    km: 96,
    points: [T("ghayathi"), [540, 318], [640, 332], T("madinat-zayed")],
  }),
  leg({
    id: "e45-marfa-mz",
    from: "al-marfa",
    to: "madinat-zayed",
    name: { en: "E45 Al Marfa – Madinat Zayed", ar: "E45 المرفأ – مدينة زايد" },
    vehicle: "sedan",
    mode: "road",
    km: 56,
    points: [T("al-marfa"), [690, 288], T("madinat-zayed")],
  }),
  leg({
    id: "e45-mz-liwa",
    from: "madinat-zayed",
    to: "liwa",
    name: { en: "E45 to Liwa", ar: "E45 إلى ليوا" },
    vehicle: "sedan",
    mode: "road",
    km: 72,
    points: [T("madinat-zayed"), [736, 410], T("liwa")],
  }),
  leg({
    id: "moreb-track",
    from: "liwa",
    to: "tal-moreb",
    name: { en: "Tal Mor'eb dune track", ar: "مسار كثبان تل مرعب" },
    vehicle: "4x4",
    mode: "track",
    km: 22,
    points: [T("liwa"), [790, 506], J("tal-moreb")],
  }),
  leg({
    id: "ghayathi-liwa-sands",
    from: "ghayathi",
    to: "liwa",
    name: { en: "Liwa sand crossing", ar: "معبر رمال ليوا" },
    vehicle: "4x4",
    mode: "track",
    km: 118,
    points: [T("ghayathi"), [520, 400], [640, 466], T("liwa")],
  }),
];

export function isLegPassable(l: RouteLeg, vehicle: Vehicle): boolean {
  return vehicle === "4x4" || l.vehicle === "sedan";
}

/* =========================================================== categories */

export type CategoryId = "food" | "farms" | "crafts" | "garages" | "guides";

export type Category = {
  id: CategoryId;
  name: Bilingual;
  /** One-line explanation for tiles. */
  blurb: Bilingual;
  icon: LucideIcon;
  /** Raw colour (normal mode). Prefer `colorVar` so high contrast applies. */
  color: string;
  /** CSS var, e.g. `var(--cat-food)`; Tailwind: bg-cat-food / text-cat-food. */
  colorVar: string;
  /** Tailwind class helpers (static strings so Tailwind picks them up). */
  classes: { bg: string; text: string; border: string; soft: string };
};

export const categories: Category[] = [
  {
    id: "food",
    name: { en: "Food & Kitchens", ar: "مطابخ وأكلات" },
    blurb: { en: "Home kitchens, majlis coffee and fresh-fish grills", ar: "مطابخ بيتية وقهوة المجالس ومشاوي السمك الطازج" },
    icon: ChefHat,
    color: "#C26D3A",
    colorVar: "var(--cat-food)",
    classes: { bg: "bg-cat-food", text: "text-cat-food", border: "border-cat-food", soft: "bg-cat-food/10" },
  },
  {
    id: "farms",
    name: { en: "Farms & Honey", ar: "مزارع وعسل" },
    blurb: { en: "Date farms, Sidr honey and camel visits", ar: "مزارع نخيل وعسل سدر وزيارات للإبل" },
    icon: Sprout,
    color: "#B07A12",
    colorVar: "var(--cat-farms)",
    classes: { bg: "bg-cat-farms", text: "text-cat-farms", border: "border-cat-farms", soft: "bg-cat-farms/10" },
  },
  {
    id: "crafts",
    name: { en: "Shops & Crafts", ar: "متاجر وحِرف" },
    blurb: { en: "Sadu weaving, Talli embroidery, palm-frond crafts", ar: "نسيج السدو وتطريز التلي وصناعة الخوص" },
    icon: Store,
    color: "#8B4A6B",
    colorVar: "var(--cat-crafts)",
    classes: { bg: "bg-cat-crafts", text: "text-cat-crafts", border: "border-cat-crafts", soft: "bg-cat-crafts/10" },
  },
  {
    id: "garages",
    name: { en: "4x4 Garages", ar: "كراجات الدفع الرباعي" },
    blurb: { en: "Tyre deflation, recovery and desert prep", ar: "تنفيس الإطارات والإنقاذ وتجهيز الصحراء" },
    icon: Wrench,
    color: "#4B5563",
    colorVar: "var(--cat-garages)",
    classes: { bg: "bg-cat-garages", text: "text-cat-garages", border: "border-cat-garages", soft: "bg-cat-garages/10" },
  },
  {
    id: "guides",
    name: { en: "Guides", ar: "مرشدون" },
    blurb: { en: "Local people who show you their place", ar: "أهل المكان يعرّفونك على أرضهم" },
    icon: Compass,
    color: "#0F766E",
    colorVar: "var(--cat-guides)",
    classes: { bg: "bg-cat-guides", text: "text-cat-guides", border: "border-cat-guides", soft: "bg-cat-guides/10" },
  },
];

/* ================================================================ hosts */

/** person/group/vehicle/workshop: experiences · kg/item/box/jar/bottle: products. Label: t(`common.per.${unit}`). */
export type PriceUnit = "person" | "group" | "vehicle" | "workshop" | "kg" | "item" | "box" | "jar" | "bottle";
export const PRICE_UNITS: readonly PriceUnit[] = ["person", "group", "vehicle", "workshop", "kg", "item", "box", "jar", "bottle"] as const;

export type Pod = PodNeeds;

export type Host = {
  id: string;
  name: Bilingual;
  description: Bilingual;
  category: CategoryId;
  town: TownId;
  stop?: StopId;
  priceAED: number;
  priceUnit: PriceUnit;
  pod: Pod;
  /** Reachable by a normal sedan (false = 4x4 needed). */
  sedanOk: boolean;
  /** Fictional, digits only incl. country code, e.g. "971500000101". */
  whatsapp: string;
  x: number;
  y: number;
  geo: Geo;
  /** Year the host joined. */
  since: number;
  /** Hosts in Arabic / English. */
  languages: Array<"ar" | "en">;
  /** false = a REAL user-created listing (opens real WhatsApp). Seeded hosts: omitted = sample. */
  sample?: boolean;
};

type HostSeed = Omit<Host, "geo" | "whatsapp" | "languages"> & { languages?: Host["languages"] };

const pod = (wheelchair: boolean, pavedPath: boolean, kidFriendly: boolean): Pod => ({ wheelchair, pavedPath, kidFriendly });

const hostSeeds: HostSeed[] = [
  /* ---------------------------------------------------------- Liwa (7) */
  {
    id: "liwa-date-kitchen",
    name: { en: "Umm Saeed's Date Kitchen", ar: "مطبخ أم سعيد للتمور" },
    description: {
      en: "Warm luqaimat, date bread and cardamom coffee served in a shaded courtyard next to the family palms.",
      ar: "لقيمات دافئة وخبز التمر وقهوة بالهيل تُقدَّم في فناء مظلل بجوار نخيل العائلة.",
    },
    category: "food", town: "liwa", stop: "mezairaa", priceAED: 45, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 738, y: 470, since: 2023,
  },
  {
    id: "liwa-sidr-honey",
    name: { en: "Al Hamra Sidr Honey Farm", ar: "مزرعة الحمراء لعسل السدر" },
    description: {
      en: "Taste three seasons of Sidr and Samar honey and watch the beekeeper open a hive from behind glass.",
      ar: "تذوّق عسل السدر والسمر من ثلاثة مواسم، وشاهد النحّال يفتح الخلية من خلف الزجاج.",
    },
    category: "farms", town: "liwa", stop: "mezairaa", priceAED: 60, priceUnit: "person",
    pod: pod(false, true, true), sedanOk: true, x: 762, y: 494, since: 2022,
  },
  {
    id: "liwa-sadu-weavers",
    name: { en: "Liwa Sadu Weavers", ar: "نسّاجات السدو في ليوا" },
    description: {
      en: "A two-hour Sadu weaving workshop with the women of the oasis. You leave with a small woven band.",
      ar: "ورشة نسيج سدو لمدة ساعتين مع نساء الواحة، وتعود بشريط منسوج صغير من صنع يدك.",
    },
    category: "crafts", town: "liwa", stop: "mezairaa", priceAED: 80, priceUnit: "workshop",
    pod: pod(true, true, true), sedanOk: true, x: 726, y: 488, since: 2021,
  },
  {
    id: "liwa-camel-farm",
    name: { en: "Mezairaa Camel Farm Visit", ar: "زيارة عزبة إبل المزيرعة" },
    description: {
      en: "Meet the herd, help with the afternoon feed and try fresh camel milk. Paved walkway to the pens.",
      ar: "تعرّف على القطيع وساعد في علف العصر وجرّب حليب الإبل الطازج. ممر مرصوف حتى الحظائر.",
    },
    category: "farms", town: "liwa", stop: "mezairaa", priceAED: 40, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 772, y: 466, since: 2024,
  },
  {
    id: "liwa-oasis-walk",
    name: { en: "Liwa Oasis Heritage Walk", ar: "جولة تراث واحة ليوا" },
    description: {
      en: "An easy morning walk past the old fort, the falaj channels and the palm gardens with a local storyteller.",
      ar: "جولة صباحية سهلة مرورًا بالحصن القديم وقنوات الأفلاج وبساتين النخيل مع راوٍ من أهل المكان.",
    },
    category: "guides", town: "liwa", stop: "mezairaa", priceAED: 70, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 750, y: 454, since: 2022,
  },
  {
    id: "moreb-dune-garage",
    name: { en: "Tal Mor'eb Dune Garage", ar: "كراج تل مرعب للكثبان" },
    description: {
      en: "Tyre deflation, sand-flag rental and recovery standby before you drive the great dune.",
      ar: "تنفيس الإطارات وتأجير أعلام الرمل وخدمة إنقاذ جاهزة قبل أن تقود على الكثيب الكبير.",
    },
    category: "garages", town: "liwa", stop: "tal-moreb", priceAED: 150, priceUnit: "vehicle",
    pod: pod(false, false, false), sedanOk: false, x: 820, y: 508, since: 2020,
  },
  {
    id: "moreb-star-guide",
    name: { en: "Salem's Bedouin Star Walk", ar: "جولة النجوم البدوية مع سالم" },
    description: {
      en: "Read the desert sky the old way — navigation stars, seasons and stories — on the dunes past Tal Mor'eb.",
      ar: "اقرأ سماء الصحراء على الطريقة القديمة: نجوم الاهتداء والمواسم والحكايات، على الكثبان بعد تل مرعب.",
    },
    category: "guides", town: "liwa", stop: "tal-moreb", priceAED: 95, priceUnit: "person",
    pod: pod(false, false, true), sedanOk: false, x: 844, y: 530, since: 2023,
  },

  /* ------------------------------------------------- Madinat Zayed (5) */
  {
    id: "mz-harees-house",
    name: { en: "Bida Zayed Harees House", ar: "بيت الهريس في بدع زايد" },
    description: {
      en: "Slow-cooked harees and thareed from a family kitchen that has fed festival crowds for twenty years.",
      ar: "هريس وثريد مطبوخان على مهل من مطبخ عائلي يطعم جماهير المهرجان منذ عشرين عامًا.",
    },
    category: "food", town: "madinat-zayed", priceAED: 35, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 706, y: 332, since: 2021,
  },
  {
    id: "mz-khoos-studio",
    name: { en: "Khoos Palm-Frond Studio", ar: "مرسم الخوص لسعف النخيل" },
    description: {
      en: "Learn to plait palm fronds into a small basket or food cover. Tables at wheelchair height.",
      ar: "تعلّم ضفر سعف النخيل لصنع سلة صغيرة أو مكبّة. الطاولات بارتفاع مناسب للكراسي المتحركة.",
    },
    category: "crafts", town: "madinat-zayed", priceAED: 60, priceUnit: "workshop",
    pod: pod(true, true, true), sedanOk: true, x: 734, y: 352, since: 2022,
  },
  {
    id: "mz-auto-prep",
    name: { en: "Al Dhafra 4x4 Prep", ar: "الظفرة لتجهيز الدفع الرباعي" },
    description: {
      en: "Quick checks, tyre pressure and recovery kits before heading south to the sands.",
      ar: "فحص سريع وضبط ضغط الإطارات وعُدد الإنقاذ قبل التوجه جنوبًا إلى الرمال.",
    },
    category: "garages", town: "madinat-zayed", priceAED: 120, priceUnit: "vehicle",
    pod: pod(false, true, false), sedanOk: true, x: 700, y: 354, since: 2019,
  },
  {
    id: "mz-date-farm",
    name: { en: "Madinat Zayed Date Palm Farm", ar: "مزرعة نخيل مدينة زايد" },
    description: {
      en: "Walk the rows of Khalas and Lulu palms and taste dates straight from the harvest baskets.",
      ar: "تمشَّ بين صفوف نخيل الخلاص واللولو وتذوّق التمر مباشرة من سلال الجني.",
    },
    category: "farms", town: "madinat-zayed", priceAED: 50, priceUnit: "person",
    pod: pod(false, true, true), sedanOk: true, x: 742, y: 326, since: 2023,
  },
  {
    id: "mz-festival-guide",
    name: { en: "Mariam's Festival Grounds Tour", ar: "جولة مريم في ميدان المهرجان" },
    description: {
      en: "Camel beauty pageants, saluki races and the heritage market, explained by someone who grew up here.",
      ar: "مزاينة الإبل وسباقات السلوقي والسوق التراثي، يشرحها لك من نشأ في هذا المكان.",
    },
    category: "guides", town: "madinat-zayed", priceAED: 90, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 720, y: 316, since: 2024,
  },

  /* ------------------------------------------------------ Al Marfa (5) */
  {
    id: "marfa-fish-grill",
    name: { en: "Corniche Fish Grill", ar: "مشاوي الكورنيش البحرية" },
    description: {
      en: "Today's catch grilled over charcoal with rice and daqoos, a few steps from the harbour wall.",
      ar: "صيد اليوم مشويًّا على الفحم مع الأرز والدقوس، على بعد خطوات من سور الميناء.",
    },
    category: "food", town: "al-marfa", priceAED: 55, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 654, y: 228, since: 2020,
  },
  {
    id: "marfa-fishermen-breakfast",
    name: { en: "Fishermen's Breakfast", ar: "فطور الصيادين" },
    description: {
      en: "Balaleet, eggs and sweet tea with the boat crews at sunrise, before the nets go out.",
      ar: "بلاليط وبيض وشاي حلو مع طواقم القوارب عند الشروق، قبل خروج الشباك.",
    },
    category: "food", town: "al-marfa", priceAED: 30, priceUnit: "person",
    pod: pod(false, true, true), sedanOk: true, x: 684, y: 230, since: 2024,
  },
  {
    id: "marfa-dhow-models",
    name: { en: "Dhow Model Workshop", ar: "ورشة نماذج المحامل" },
    description: {
      en: "A retired shipwright builds dhow models by hand. Watch, ask, and try a joint yourself.",
      ar: "صانع سفن متقاعد يبني نماذج المحامل يدويًّا. شاهِد واسأل وجرّب وصلة بنفسك.",
    },
    category: "crafts", town: "al-marfa", priceAED: 90, priceUnit: "workshop",
    pod: pod(true, true, true), sedanOk: true, x: 676, y: 248, since: 2021,
  },
  {
    id: "marfa-mangrove-kayak",
    name: { en: "Khalid's Mangrove Kayak", ar: "كاياك القرم مع خالد" },
    description: {
      en: "A calm paddle through the mangrove channels at high tide — herons, crabs and total quiet.",
      ar: "تجديف هادئ بين قنوات القرم وقت المدّ؛ بلشونات وسرطانات وسكون تام.",
    },
    category: "guides", town: "al-marfa", priceAED: 150, priceUnit: "person",
    pod: pod(false, false, true), sedanOk: true, x: 640, y: 220, since: 2022,
  },
  {
    id: "marfa-tyre-recovery",
    name: { en: "Marfa Tyre & Recovery", ar: "المرفأ للإطارات والإنقاذ" },
    description: {
      en: "Puncture repair, pressure checks and a recovery truck on call along the E11.",
      ar: "إصلاح الثقوب وفحص الضغط وشاحنة إنقاذ عند الطلب على طريق E11.",
    },
    category: "garages", town: "al-marfa", priceAED: 90, priceUnit: "vehicle",
    pod: pod(false, true, false), sedanOk: true, x: 650, y: 252, since: 2018,
  },

  /* ------------------------------------------------------ Ghayathi (4) */
  {
    id: "ghayathi-majlis-coffee",
    name: { en: "Ghayathi Majlis Coffee", ar: "مجلس القهوة في غياثي" },
    description: {
      en: "Arabic coffee, dates and conversation in a family majlis. Drop in, sit down, stay a while.",
      ar: "قهوة عربية وتمر وسواليف في مجلس عائلي. تفضّل واجلس وخذ راحتك.",
    },
    category: "food", town: "ghayathi", priceAED: 25, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 430, y: 292, since: 2023,
  },
  {
    id: "ghayathi-talli-circle",
    name: { en: "Talli Embroidery Circle", ar: "حلقة التلي للتطريز" },
    description: {
      en: "Sit with the Talli makers and learn the first braid of this silver-thread embroidery.",
      ar: "اجلس مع صانعات التلي وتعلّم الضفيرة الأولى من هذا التطريز بخيوط الفضة.",
    },
    category: "crafts", town: "ghayathi", priceAED: 70, priceUnit: "workshop",
    pod: pod(true, true, true), sedanOk: true, x: 452, y: 310, since: 2022,
  },
  {
    id: "ghayathi-desert-garage",
    name: { en: "Ghayathi Desert Garage", ar: "كراج غياثي الصحراوي" },
    description: {
      en: "The last full workshop before the sand crossing to Liwa — tyres, fluids and a route briefing.",
      ar: "آخر ورشة متكاملة قبل معبر الرمال إلى ليوا؛ إطارات وسوائل وشرح للمسار.",
    },
    category: "garages", town: "ghayathi", priceAED: 110, priceUnit: "vehicle",
    pod: pod(false, false, false), sedanOk: true, x: 456, y: 286, since: 2019,
  },
  {
    id: "ghayathi-ghaf-farm",
    name: { en: "Ghaf & Goat Farm", ar: "مزرعة الغاف والماعز" },
    description: {
      en: "A small family farm under old ghaf trees. Kids can bottle-feed the young goats.",
      ar: "مزرعة عائلية صغيرة تحت أشجار غاف معمّرة. يستطيع الأطفال إرضاع صغار الماعز.",
    },
    category: "farms", town: "ghayathi", priceAED: 35, priceUnit: "person",
    pod: pod(false, false, true), sedanOk: false, x: 424, y: 316, since: 2024,
  },

  /* ------------------------------------------------------- Al Sila' (4) */
  {
    id: "sila-sea-breeze-kitchen",
    name: { en: "Sea-Breeze Kitchen", ar: "مطبخ نسيم البحر" },
    description: {
      en: "Fish machboos and saloona cooked by a fisherman's family, served on the terrace facing the sea.",
      ar: "مكبوس السمك والصالونة من طبخ عائلة صياد، تُقدَّم على شرفة تطل على البحر.",
    },
    category: "food", town: "al-sila", priceAED: 45, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 120, y: 262, since: 2022,
  },
  {
    id: "sila-flamingo-guide",
    name: { en: "Hamad's Coast & Flamingo Walk", ar: "جولة الساحل والفلامنغو مع حمد" },
    description: {
      en: "A boardwalk and beach walk to the lagoon where flamingos winter. Binoculars provided.",
      ar: "مشي على الممشى الخشبي والشاطئ حتى البحيرة التي تشتو فيها طيور الفلامنغو. المناظير متوفرة.",
    },
    category: "guides", town: "al-sila", priceAED: 120, priceUnit: "group",
    pod: pod(false, true, true), sedanOk: true, x: 96, y: 244, since: 2023,
  },
  {
    id: "sila-net-makers",
    name: { en: "Gargoor Trap Makers", ar: "صنّاع القراقير" },
    description: {
      en: "See how the traditional dome-shaped fish traps are woven, and buy a small one to take home.",
      ar: "شاهد كيف تُحاك القراقير التقليدية على شكل قبة، واشترِ واحدًا صغيرًا للذكرى.",
    },
    category: "crafts", town: "al-sila", priceAED: 50, priceUnit: "workshop",
    pod: pod(false, true, true), sedanOk: true, x: 134, y: 248, since: 2021,
  },
  {
    id: "sila-camel-dairy",
    name: { en: "Sila' Camel Milk Dairy", ar: "ألبان إبل السلع" },
    description: {
      en: "Fresh camel milk, laban and a short tour of the milking shed on a paved path.",
      ar: "حليب إبل طازج ولبن وجولة قصيرة في حظيرة الحلب على ممر مرصوف.",
    },
    category: "farms", town: "al-sila", priceAED: 30, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 104, y: 268, since: 2024,
  },

  /* --------------------------------------------------------- Delma (3) */
  {
    id: "delma-pearl-kitchen",
    name: { en: "Pearl-Era Kitchen", ar: "مطبخ زمن اللؤلؤ" },
    description: {
      en: "Recipes from the diving season — dried-fish rice and date sweets — in a restored coral-stone house.",
      ar: "وصفات من موسم الغوص، كالأرز بالسمك المجفف وحلويات التمر، في بيت مرجاني مرمَّم.",
    },
    category: "food", town: "delma", priceAED: 60, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 276, y: 122, since: 2023,
  },
  {
    id: "delma-heritage-walk",
    name: { en: "Aisha's Heritage Houses Walk", ar: "جولة البيوت التراثية مع عائشة" },
    description: {
      en: "The merchant houses, the old mosque and the pearl traders' stories, all on flat island lanes.",
      ar: "بيوت التجار والمسجد القديم وحكايات طواويش اللؤلؤ، على أزقة مستوية في الجزيرة.",
    },
    category: "guides", town: "delma", priceAED: 80, priceUnit: "person",
    pod: pod(true, true, true), sedanOk: true, x: 294, y: 134, since: 2022,
  },
  {
    id: "delma-diver-shop",
    name: { en: "The Pearl Diver's Shop", ar: "دكان الغوّاص" },
    description: {
      en: "A grandson of a pearl diver sells natural-pearl pieces and explains how to read a pearl's lustre.",
      ar: "حفيد غوّاص يبيع قطعًا من اللؤلؤ الطبيعي ويشرح كيف تُقرأ لمعة اللؤلؤة.",
    },
    category: "crafts", town: "delma", priceAED: 120, priceUnit: "person",
    pod: pod(false, true, true), sedanOk: true, x: 268, y: 138, since: 2020,
  },
];

export const hosts: Host[] = hostSeeds.map((h, i) => ({
  ...h,
  geo: unproject({ x: h.x, y: h.y }),
  whatsapp: `9715000${String(101 + i).padStart(5, "0")}`,
  languages: h.languages ?? ["ar", "en"],
}));

/* ============================================================ passport */

export type StampStatus = "stamped" | "unlocked" | "locked";

export type PassportStamp = {
  town: TownId;
  status: StampStatus;
  /** ISO date the stamp was collected (status "stamped"). */
  stampedOn?: string;
  /** How to unlock / what to do next. */
  hint: Bilingual;
};

export const passportStamps: PassportStamp[] = [
  { town: "liwa", status: "stamped", stampedOn: "2026-10-14", hint: { en: "Collected at Umm Saeed's Date Kitchen", ar: "جُمع في مطبخ أم سعيد للتمور" } },
  { town: "madinat-zayed", status: "stamped", stampedOn: "2026-11-02", hint: { en: "Collected at the Khoos Palm-Frond Studio", ar: "جُمع في مرسم الخوص" } },
  { town: "al-marfa", status: "unlocked", hint: { en: "You visited a host here. Tap to stamp", ar: "زرت مضيفًا هنا؛ اضغط لتختم" } },
  { town: "delma", status: "unlocked", hint: { en: "You visited a host here. Tap to stamp", ar: "زرت مضيفًا هنا؛ اضغط لتختم" } },
  { town: "ghayathi", status: "locked", hint: { en: "Visit any Ghayathi host to unlock", ar: "زر أي مضيف في غياثي لفتح الختم" } },
  { town: "al-sila", status: "locked", hint: { en: "Visit any Al Sila' host to unlock", ar: "زر أي مضيف في السلع لفتح الختم" } },
];

/* ======================================================= off-season alert */

export type OffSeasonAlert = {
  id: string;
  title: Bilingual;
  body: Bilingual;
  discountPct: number;
  bortle: number;
  town: TownId;
  stop?: StopId;
  /** ISO dates, inclusive. */
  window: { start: string; end: string };
  cta: Bilingual;
};

export const offSeasonAlert: OffSeasonAlert = {
  id: "new-moon-jun-2027",
  title: {
    en: "New Moon Bortle-1 Milky Way Window — 40% Off Return Pass",
    ar: "نافذة درب التبانة في المحاق بسماء بورتل 1 — خصم 40٪ على تذكرة العودة",
  },
  body: {
    en: "Four moonless nights at Tal Mor'eb with the darkest sky in the country. Come back in the quiet season and your stay costs less while hosts keep earning.",
    ar: "أربع ليالٍ بلا قمر في تل مرعب تحت أظلم سماء في الدولة. عُد في الموسم الهادئ لتدفع أقل ويستمر دخل المضيفين.",
  },
  discountPct: 40,
  bortle: 1,
  town: "liwa",
  stop: "tal-moreb",
  window: { start: "2027-06-03", end: "2027-06-06" },
  cta: { en: "Claim return pass", ar: "احصل على تذكرة العودة" },
};

/* =============================================================== impact */

export type MonthPoint = { month: string; aed: number };
export type RatePoint = { month: string; rate: number };

const perTownAED: Array<{ town: TownId; aed: number }> = [
  { town: "liwa", aed: 412_300 },
  { town: "madinat-zayed", aed: 248_900 },
  { town: "al-marfa", aed: 196_400 },
  { town: "ghayathi", aed: 121_700 },
  { town: "al-sila", aed: 98_200 },
  { town: "delma", aed: 87_600 },
];

const totalAED = perTownAED.reduce((s, t) => s + t.aed, 0);

// Seasonal shape: busy winter (festival season), quiet summer.
const monthWeights = [13, 11, 10, 7, 5, 4, 3.5, 3.5, 5, 8, 12, 18];
const MONTHS_2026 = ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];

function buildMonthly(): MonthPoint[] {
  const wSum = monthWeights.reduce((a, b) => a + b, 0);
  const pts = MONTHS_2026.map((month, i) => ({ month, aed: Math.round(((totalAED * monthWeights[i]) / wSum) / 100) * 100 }));
  const diff = totalAED - pts.reduce((s, p) => s + p.aed, 0);
  pts[pts.length - 1].aed += diff; // keep the series summing exactly to the total
  return pts;
}

export const impact = {
  /** Total AED paid directly to local hosts (sum of perTown and of monthly). */
  totalAEDRouted: totalAED,
  /** Per-town dispersion, sorted high → low. */
  perTown: perTownAED,
  /** Jan–Dec 2026, "YYYY-MM". */
  monthly: buildMonthly(),
  /** Share of visitors who came back in the off-season (0–1). */
  offSeasonReturnRate: 0.42,
  /** Same metric last year, for comparison. */
  offSeasonReturnRatePrev: 0.27,
  /** Monthly off-season return rate (0–1). */
  returnRateSeries: MONTHS_2026.map((month, i) => ({
    month,
    rate: [0.22, 0.24, 0.26, 0.29, 0.31, 0.33, 0.35, 0.36, 0.38, 0.39, 0.41, 0.42][i],
  })) as RatePoint[],
  activeHosts: hostSeeds.length,
  visitors: 9_840,
  /** Share of AED that reached hosts outside the two biggest towns. */
  beyondTopTwoShare: (totalAED - 412_300 - 248_900) / totalAED,
};

/* ============================================================ selectors */

export const getTown = (id: TownId): Town => towns.find((t) => t.id === id)!;
export const getCategory = (id: CategoryId): Category => categories.find((c) => c.id === id)!;
export const getHost = (id: string): Host | undefined => hosts.find((h) => h.id === id);
export const getStop = (id: StopId): Stop | undefined => towns.flatMap((t) => t.stops ?? []).find((s) => s.id === id);

/** True when the host satisfies every need set to true. */
export function matchesPod(host: Host, needs: PodNeeds | null | undefined): boolean {
  if (!needs) return true;
  return (Object.keys(needs) as Array<keyof PodNeeds>).every((k) => !needs[k] || host.pod[k]);
}

export type HostFilter = {
  category?: CategoryId | "all" | null;
  town?: TownId | "all" | null;
  /** "sedan" keeps only sedan-reachable hosts; "4x4" (or undefined) keeps all. */
  vehicle?: Vehicle | null;
  /** Pass `prefs.podFilter ? prefs.podNeeds : null`. */
  pod?: PodNeeds | null;
  /** Case-insensitive match on EN + AR name, description, town and category names. */
  query?: string;
};

function norm(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[ً-ٰٟ]/g, "") // Arabic diacritics
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/['’`]/g, "")
    .trim();
}

export function filterHosts(f: HostFilter = {}, list: Host[] = hosts): Host[] {
  const q = f.query ? norm(f.query) : "";
  return list.filter((h) => {
    if (f.category && f.category !== "all" && h.category !== f.category) return false;
    if (f.town && f.town !== "all" && h.town !== f.town) return false;
    if (f.vehicle === "sedan" && !h.sedanOk) return false;
    if (!matchesPod(h, f.pod)) return false;
    if (q) {
      const town = getTown(h.town);
      const cat = getCategory(h.category);
      const hay = norm(
        [h.name.en, h.name.ar, h.description.en, h.description.ar, town.name.en, town.name.ar, cat.name.en, cat.name.ar].join(" "),
      );
      if (!q.split(/\s+/).every((part) => hay.includes(part))) return false;
    }
    return true;
  });
}

export function countByCategory(list: Host[] = hosts): Record<CategoryId, number> {
  const out = { food: 0, farms: 0, crafts: 0, garages: 0, guides: 0 } as Record<CategoryId, number>;
  for (const h of list) out[h.category]++;
  return out;
}

export function countByTown(list: Host[] = hosts): Record<TownId, number> {
  const out = { liwa: 0, "madinat-zayed": 0, "al-marfa": 0, ghayathi: 0, "al-sila": 0, delma: 0 } as Record<TownId, number>;
  for (const h of list) out[h.town]++;
  return out;
}

export const hostsByTown = (town: TownId) => hosts.filter((h) => h.town === town);
