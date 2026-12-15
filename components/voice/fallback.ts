/**
 * Deterministic, non-AI listing builder (pure; used by the route when the AI
 * is offline/fails, and by the browser when the endpoint is unreachable).
 *
 *  1. The three stage-demo transcripts are recognised by keywords and get a
 *     hand-written bilingual draft (so demos stay great offline).
 *  2. Anything else gets a keyword template: category, town, price, unit,
 *     phone and name where simple rules can find them; everything else is
 *     reported as missing and asked for on big-choice screens.
 */

import type { PriceUnit, TownId } from "@/data/aldhafra";
import type { Bilingual } from "@/lib/i18n";
import { getListingCategory } from "@/lib/store/categories";
import type { ListingCategory } from "@/lib/store/types";
import { normalizePhoneDigits, parseDraft, toLatinDigits } from "./contract";
import type { VoiceDraft, VoiceRequest } from "./contract";

const has = (s: string, words: string[]) => words.some((w) => s.includes(w));

/* ----------------------------------------------------------- demo drafts */

const DEMO_HONEY = {
  kind: "product",
  kindReason: { en: "Jars of honey are goods a buyer takes home.", ar: "غرشات العسل منتج يأخذه المشتري معه." },
  category: "honey-dates",
  title: { en: "Liwa Sidr Honey, half-kilo jar", ar: "عسل سدر من ليوا، غرشة نصف كيلو" },
  description: {
    en: "Sidr honey from our own bees on the family farm near Mezairaa in Liwa. Each jar holds half a kilo, and about twenty jars are ready this season. Pick up at the festival or get delivery within Al Dhafra.",
    ar: "عسل سدر من نحلنا في مزرعة العائلة قرب المزيرعة في ليوا. كل غرشة نصف كيلو، وعندنا قرابة عشرين غرشة هذا الموسم. استلمها في المهرجان أو نوصلها لك داخل الظفرة.",
  },
  sellerName: { en: "Umm Salem Al Mansouri", ar: "أم سالم المنصوري" },
  town: "liwa",
  stop: "mezairaa",
  priceAED: 150,
  priceUnit: "jar",
  stockQty: 20,
  capacity: null,
  deliveryZones: ["festival-pickup", "al-dhafra-delivery"],
  sedanOk: true,
  pod: { wheelchair: false, pavedPath: false, kidFriendly: false },
  whatsapp: null,
  missing: ["whatsapp"],
  confidence: 0.9,
};

const DEMO_KAYAK = {
  kind: "experience",
  kindReason: { en: "A guided kayak trip is something you book and do.", ar: "جولة الكاياك مع مرشد تجربة تُحجز وتُعاش." },
  category: "guided-tours",
  title: { en: "Sunrise mangrove kayak tour, Al Marfa", ar: "جولة كاياك في القرم عند الشروق، المرفأ" },
  description: {
    en: "Paddle through the Al Marfa mangroves at sunrise with a local guide, about two hours. Life jackets and water are provided. Children over eight are welcome, up to six people per trip.",
    ar: "جولة بالكاياك بين أشجار القرم في المرفأ عند الشروق مع مرشد من أهل المنطقة، مدتها نحو ساعتين. سترات النجاة والماء متوفرة. الأطفال فوق ثماني سنوات مرحب بهم، وحتى ستة أشخاص في كل جولة.",
  },
  sellerName: { en: "Khalid Al Hammadi", ar: "خالد الحمادي" },
  town: "al-marfa",
  stop: null,
  priceAED: 120,
  priceUnit: "person",
  stockQty: null,
  capacity: 6,
  deliveryZones: [],
  sedanOk: true,
  pod: { wheelchair: false, pavedPath: false, kidFriendly: true },
  whatsapp: null,
  missing: ["whatsapp"],
  confidence: 0.9,
};

const DEMO_TYRES = {
  kind: "experience",
  kindReason: { en: "Tyre deflation and recovery is a service you book, not goods.", ar: "تنفيس الإطارات وسحب السيارات خدمة تُحجز وليست منتجًا." },
  category: "garages-4x4",
  title: { en: "4x4 tyre deflation & sand recovery, Ghayathi", ar: "تنفيس إطارات وسحب سيارات الدفع الرباعي، غياثي" },
  description: {
    en: "Before you head into the desert, Mohammed lets down your 4x4 tyres at his garage in Ghayathi. If your car gets stuck in the sand, he can pull it out too. Tyre deflation is 50 dirhams per vehicle.",
    ar: "قبل دخولك الصحراء، يخفف محمد هواء إطارات سيارتك ذات الدفع الرباعي في كراجه بغياثي. وإذا علقت سيارتك في الرمل يسحبها لك أيضًا. تنفيس الإطارات بخمسين درهمًا للسيارة.",
  },
  sellerName: { en: "Mohammed Arif", ar: "محمد عارف" },
  town: "ghayathi",
  stop: null,
  priceAED: 50,
  priceUnit: "vehicle",
  stockQty: null,
  capacity: null,
  deliveryZones: [],
  sedanOk: false,
  pod: { wheelchair: false, pavedPath: false, kidFriendly: false },
  whatsapp: null,
  missing: ["whatsapp"],
  confidence: 0.85,
};

function demoDraft(t: string): VoiceDraft | null {
  if (has(t, ["سدر"]) && has(t, ["ليوا", "المزيرعة"]) && has(t, ["غرشة"])) return parseDraft(DEMO_HONEY);
  if (has(t, ["kayak"]) && has(t, ["marfa"]) && has(t, ["mangrove"])) return parseDraft(DEMO_KAYAK);
  if (has(t, ["غیاثی", "غياثي"]) && has(t, ["ٹائر"])) return parseDraft(DEMO_TYRES);
  return null;
}

/* -------------------------------------------------------- generic rules */

const TOWN_WORDS: Array<[TownId, string[]]> = [
  ["liwa", ["liwa", "liwah", "ليوا", "لیوا", "लिवा", "mezairaa", "mezaira", "mizairaa", "المزيرعة", "مزيرعة", "tal moreb", "tal mor", "moreeb", "مرعب", "مورب"]],
  ["madinat-zayed", ["madinat zayed", "zayed city", "bida zayed", "مدينة زايد", "مدينه زايد", "بدع زايد", "مدینہ زاید", "زاید سٹی", "मदीनत ज़ायद"]],
  ["al-marfa", ["marfa", "mirfa", "المرفأ", "المرفا", "مرفا", "مرفأ", "مرفاء", "मरफ़ा", "मरफा"]],
  ["ghayathi", ["ghayathi", "ghiyathi", "غياثي", "غیاثی", "غیاثي", "ग़याथी", "गयाथी"]],
  ["al-sila", ["sila", "silaa", "السلع", "سلع", "سِلع", "सिला"]],
  ["delma", ["delma", "dalma", "دلما", "دلمه", "डेल्मा"]],
];

const CATEGORY_WORDS: Array<[ListingCategory, string[]]> = [
  ["garages-4x4", ["tyre", "tire", "recovery", "garage", "4x4", "stuck", "إطار", "تاير", "كراج", "قراج", "ٹائر", "گیراج", "टायर", "गैराज"]],
  ["honey-dates", ["honey", "dates", "عسل", "تمر", "رطب", "شہد", "کھجور", "शहद", "खजूर"]],
  ["bakhoor-perfume", ["bakhoor", "bukhoor", "oud", "perfume", "بخور", "عود", "عطر", "دهن", "خوشبو", "इत्र"]],
  ["crafts-sadu", ["sadu", "weav", "basket", "craft", "talli", "سدو", "خوص", "تلي", "سفيف", "حرف", "ٹوکری", "कढ़ाई"]],
  ["majlis-dining", ["majlis", "dinner", "lunch", "coffee", "مجلس", "عشا", "غدا", "قهوة", "مجلس میں"]],
  ["home-food", ["luqaimat", "harees", "cook", "food", "spice", "لقيمات", "هريس", "طبخ", "أكل", "بهارات", "کھانا", "खाना"]],
  ["farm-visits", ["farm visit", "camel", "goat", "visit", "زيارة", "ناقة", "يمل", "بوش", "حلال", "اونٹ", "ऊंट"]],
  ["guided-tours", ["tour", "guide", "kayak", "trip", "dune", "جولة", "رحلة", "مرشد", "سیر", "टूर"]],
];

const UNIT_WORDS: Array<[PriceUnit, string[]]> = [
  ["vehicle", ["per car", "per vehicle", "للسيارة", "السيارة", "فی گاڑی", "گاڑی", "गाड़ी"]],
  ["person", ["per person", "each person", "a head", "للشخص", "للنفر", "النفر", "فی کس", "فی بندہ", "प्रति व्यक्ति"]],
  ["group", ["per group", "per family", "للمجموعة", "للعائلة", "للقروب"]],
  ["workshop", ["workshop", "ورشة"]],
  ["jar", ["jar", "غرشة", "قوطي", "برطمان", "مرطبان", "جار"]],
  ["bottle", ["bottle", "بطل", "زجاجة", "بوتل"]],
  ["box", ["box", "كرتون", "صندوق", "علبة", "ڈبہ"]],
  ["kg", ["kilo", " kg", "كيلو", "کلو", "किलो"]],
];

function findTown(t: string): { town: TownId | null; stop: "mezairaa" | "tal-moreb" | null } {
  for (const [id, words] of TOWN_WORDS) {
    if (has(t, words)) {
      const stop = id === "liwa" ? (has(t, ["mezair", "mizair", "مزيرعة"]) ? "mezairaa" : has(t, ["moreb", "moreeb", "مرعب", "مورب"]) ? "tal-moreb" : null) : null;
      return { town: id, stop };
    }
  }
  return { town: null, stop: null };
}

function findPhone(t: string): string | null {
  const latin = toLatinDigits(t);
  const runs = latin.match(/(?:\+?\d[\d\s-]{7,18}\d)/g) ?? [];
  for (const r of runs) {
    const d = r.replace(/\D/g, "");
    if (d.length >= 9 && (d.startsWith("05") || d.startsWith("971") || d.startsWith("00971") || (d.length === 9 && d.startsWith("5")))) {
      const n = normalizePhoneDigits(d);
      if (n) return n;
    }
  }
  return null;
}

function findPrice(t: string, phone: string | null): number | null {
  const latin = toLatinDigits(t).replace(/(\d),(\d{3})/g, "$1$2");
  const cur = /(\d{1,6})\s*(?:aed|dhs?|dirhams?|درهم|دراهم|درہم|दिरहम)|(?:aed|dhs)\s*(\d{1,6})/i.exec(latin);
  if (cur) return Number(cur[1] ?? cur[2]);
  const nums = (latin.match(/\d+/g) ?? []).map(Number).filter((n) => n > 0 && n <= 100_000);
  const notPhone = nums.filter((n) => !phone || !phone.includes(String(n)) || String(n).length < 5);
  return notPhone.length ? notPhone[0] : null;
}

function findName(t: string): string | null {
  const pats = [
    /my name is ([A-Za-z' -]{2,40}?)(?:[,.]| and | from |$)/i,
    /(?:I am|I'm) ([A-Z][a-z']+(?: (?:Al |Bin |bin )?[A-Z][a-z']+){0,2})/,
    /(?:اسمي|أنا|انا) ((?:أم|ام|أبو|ابو|بو)?\s?[ء-ي]+(?: (?:ال|بن )?[ء-ي]+)?)/,
    /میرا نام ([؀-ۿ ]{2,30}?) ہے/,
    /मेरा नाम ([ऀ-ॿ ]{2,30}?) है/,
  ];
  for (const p of pats) {
    const m = p.exec(t);
    if (m?.[1]) {
      const n = m[1].trim().split(/\s+/).slice(0, 3).join(" ");
      if (n.length >= 2) return n;
    }
  }
  return null;
}

/** Offline there is no transliteration: the same spelling on both sides. */
const namePair = (n: string): Bilingual => ({ en: n, ar: n });

export function fallbackDraft(req: Pick<VoiceRequest, "transcript">): VoiceDraft {
  const raw = req.transcript;
  const demo = demoDraft(raw.toLowerCase());
  if (demo) return demo;

  const t = ` ${raw.toLowerCase()} `;
  const category = CATEGORY_WORDS.find(([, w]) => has(t, w))?.[0] ?? "home-food";
  const meta = getListingCategory(category);
  const kind = meta.primaryKind;
  const { town, stop } = findTown(t);
  const phone = findPhone(raw);
  const price = findPrice(raw, phone);
  const unitHit = UNIT_WORDS.find(([, w]) => has(t, w))?.[0] ?? null;
  const unit: PriceUnit = unitHit ?? (kind === "product" ? "item" : "person");
  const name = findName(raw);
  const offroad = has(t, ["dune", "desert", "sand", "4x4", "off-road", "offroad", "رمل", "طعس", "صحرا", "ریت", "صحرا", "रेत"]);

  const placeEn = town ? ` in ${townEn(town)}` : " in Al Dhafra";
  const placeAr = town ? ` في ${townAr(town)}` : " في الظفرة";
  const who = name ?? null;

  const draft = {
    kind,
    kindReason:
      kind === "product"
        ? { en: "It sounds like goods a buyer takes home.", ar: "يبدو أنه منتج يأخذه المشتري معه." }
        : { en: "It sounds like something people book and do.", ar: "يبدو أنها تجربة أو خدمة تُحجز." },
    category,
    title: { en: `${meta.name.en}${placeEn}`.slice(0, 90), ar: `${meta.name.ar}${placeAr}`.slice(0, 90) },
    description: {
      en: `${who ? `${who} offers` : "A local seller offers"} ${meta.name.en.toLowerCase()}${placeEn}. This listing was made quickly from the seller's own words, so ask the seller for any details on WhatsApp.`,
      ar: `${who ? `يقدّم ${who}` : "يقدّم بائع محلي"} ${meta.name.ar}${placeAr}. هذا الإعلان كُتب بسرعة من كلام البائع نفسه، فاسأل البائع عن أي تفاصيل عبر واتساب.`,
    },
    sellerName: who ? namePair(who) : null,
    town,
    stop,
    priceAED: price,
    priceUnit: price !== null ? unit : null,
    stockQty: null,
    capacity: null,
    deliveryZones: ["festival-pickup", "al-dhafra-delivery"],
    sedanOk: !(offroad && kind === "experience"),
    pod: { wheelchair: false, pavedPath: false, kidFriendly: false },
    whatsapp: phone,
    missing: [],
    confidence: 0.35,
  };
  return parseDraft(draft)!;
}

const TOWN_NAMES: Record<TownId, Bilingual> = {
  liwa: { en: "Liwa", ar: "ليوا" },
  "madinat-zayed": { en: "Madinat Zayed", ar: "مدينة زايد" },
  "al-marfa": { en: "Al Marfa", ar: "المرفأ" },
  ghayathi: { en: "Ghayathi", ar: "غياثي" },
  "al-sila": { en: "Al Sila'", ar: "السلع" },
  delma: { en: "Delma Island", ar: "جزيرة دلما" },
};
const townEn = (t: TownId) => TOWN_NAMES[t].en;
const townAr = (t: TownId) => TOWN_NAMES[t].ar;
