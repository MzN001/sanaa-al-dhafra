/**
 * Everything the Sanaa WhatsApp bot says, in Arabic and English.
 * Edit the wording here; the flow (lib/whatsapp/flow.ts) only picks texts.
 *
 * WhatsApp formatting: *bold*  _italic_  > quote. Button titles max 20
 * characters, list rows max 24, headers/footers max 60 (longer is cut).
 */

import type { DeliveryZone, ListingCategory, ListingKind, PriceRange, TownId } from "@/lib/store/types";
import type { Lang } from "@/lib/whatsapp/session";

type Pair = { ar: string; en: string };

/** Steps the seller sees as "Step n of 8". */
export const TOTAL_STEPS = 8;

export const BRAND: Pair = { ar: "صناعة الظفرة 🌴", en: "Sanaa Al Dhafra 🌴" };

export const footer = (lang: Lang, step: number) =>
  lang === "ar" ? `الخطوة ${step} من ${TOTAL_STEPS} · اكتب «القائمة» للبدء من جديد` : `Step ${step} of ${TOTAL_STEPS} · Type "menu" to restart`;

/* ------------------------------------------------------------ welcome */

export const WELCOME = {
  header: "صناعة الظفرة · Sanaa Al Dhafra",
  body: [
    "*أهلاً وسهلاً بك في صناعة الظفرة* 🌴",
    "سوق الظفرة المحلي. اعرض منتجك أو خدمتك في دقائق، ويراها الزوار بالعربية والإنجليزية.",
    "",
    "*Welcome to Sanaa Al Dhafra* 🌴",
    "Al Dhafra's local marketplace. List what you make or offer in a few minutes, and visitors see it in Arabic and English.",
    "",
    "اختر لغتك · Choose your language",
  ].join("\n"),
  footer: "مجاني · Free",
  buttons: [
    { id: "lang:ar", title: "العربية" },
    { id: "lang:en", title: "English" },
  ],
};

/* --------------------------------------------------------------- kind */

export const KIND: Record<Lang, { body: string; product: string; experience: string }> = {
  ar: {
    body: [
      "*ماذا تودّ أن تعرض؟*",
      "",
      "🛍️ *منتج*: عسل، تمور، أكل بيتي، حِرف، عطور…",
      "🏕️ *خدمة*: زيارة مزرعة، رحلة صحراوية، ضيافة…",
    ].join("\n"),
    product: "🛍️ منتج",
    experience: "🏕️ خدمة",
  },
  en: {
    body: [
      "*What would you like to list?*",
      "",
      "🛍️ *A product*: honey, dates, home food, crafts, perfume…",
      "🏕️ *A service*: farm visits, desert trips, hosting guests…",
    ].join("\n"),
    product: "🛍️ A product",
    experience: "🏕️ A service",
  },
};

/* ----------------------------------------------------------- category */

/** The two quick choices per kind; the third button is always "Other". */
export const QUICK_CATEGORIES: Record<ListingKind, Array<{ id: ListingCategory; title: Pair }>> = {
  product: [
    { id: "honey-dates", title: { ar: "🍯 عسل وتمور", en: "🍯 Honey & Dates" } },
    { id: "home-food", title: { ar: "🍲 أكل بيتي", en: "🍲 Home Food" } },
  ],
  experience: [
    { id: "farm-visits", title: { ar: "🐪 زيارة مزرعة", en: "🐪 Farm Visit" } },
    { id: "guided-tours", title: { ar: "🏜️ رحلة صحراوية", en: "🏜️ Desert Trip" } },
  ],
};

export const CATEGORY: Record<Lang, { product: string; experience: string; other: string; otherAsk: string }> = {
  ar: {
    product: "*ما الذي تبيعه؟*\nاختر الأقرب لمنتجك، أو اضغط _أخرى_ لتكتبه بنفسك.",
    experience: "*ما الخدمة التي تقدّمها؟*\nاختر الأقرب لخدمتك، أو اضغط _أخرى_ لتكتبها بنفسك.",
    other: "✍️ أخرى",
    otherAsk: "*حسناً، اكتب ما تودّ تقديمه* ✍️\nفي كلمات قليلة، مثل:\n_حليب نوق_ · _وسائد سدو_ · _رحلة صيد_",
  },
  en: {
    product: "*What do you sell?*\nPick the closest one, or tap _Other_ to write your own.",
    experience: "*What service do you offer?*\nPick the closest one, or tap _Other_ to write your own.",
    other: "✍️ Other",
    otherAsk: "*Alright, type what you'd like to offer* ✍️\nIn a few words, for example:\n_Camel milk_ · _Sadu cushions_ · _Fishing trip_",
  },
};

/* --------------------------------------------------------------- town */

/** The quick town choices; the list ends with "Other". */
export const QUICK_TOWNS: TownId[] = ["liwa", "madinat-zayed", "ghayathi"];

export const TOWN: Record<Lang, { body: string; button: string; other: string; otherDesc: string; otherAsk: string }> = {
  ar: {
    body: "*أين موقعك؟* 📍\nاختر مدينتك، أو اختر _منطقة أخرى_ لتكتبها.",
    button: "اختر المدينة",
    other: "منطقة أخرى",
    otherDesc: "اكتب اسم مدينتك أو منطقتك",
    otherAsk: "*اكتب اسم مدينتك أو منطقتك* 📍\nمثل: _الرويس_ · _بدع زايد_ · _المرفأ_",
  },
  en: {
    body: "*Where are you based?* 📍\nChoose your town, or pick _Other area_ to type it.",
    button: "Choose town",
    other: "Other area",
    otherDesc: "Type your town or area",
    otherAsk: "*Type your town or area* 📍\nFor example: _Ruwais_ · _Bida Zayed_ · _Al Marfa_",
  },
};

/* -------------------------------------------------------------- price */

export const PRICE_RANGES: Record<ListingKind, PriceRange[]> = {
  product: [{ min: 0, max: 25 }, { min: 25, max: 50 }, { min: 50, max: 100 }, { min: 100, max: 200 }, { min: 200, max: 500 }, { min: 500 }],
  experience: [{ min: 0, max: 100 }, { min: 100, max: 200 }, { min: 200, max: 500 }, { min: 500, max: 1000 }, { min: 1000 }],
};

export const PRICE: Record<Lang, { body: string; button: string }> = {
  ar: { body: "*ما نطاق السعر؟* 💰\nسيظهر للزوار في إعلانك كنطاق، والسعر النهائي تتفق عليه معهم عبر واتساب.", button: "اختر النطاق" },
  en: { body: "*What's your price range?* 💰\nVisitors see it on your listing as a range; you agree the final price with them on WhatsApp.", button: "Choose range" },
};

/* ----------------------------------------------------------- delivery */

export const DELIVERY: Record<Lang, { product: string; experience: string }> = {
  ar: {
    product: [
      "*كيف يحصل المشتري على طلبه؟* 🚚",
      "",
      "🤝 *استلام فقط*: يستلم منك مباشرة",
      "🚚 *داخل الظفرة*: توصّل داخل منطقة الظفرة",
      "📦 *كل الإمارات*: توصّل لأي مكان في الدولة",
    ].join("\n"),
    experience: [
      "*كيف يصل إليك الزوار؟* 🚗",
      "",
      "🚗 *أي سيارة*: الطريق مناسب للسيارات العادية",
      "🚙 *دفع رباعي فقط*: يحتاج سيارة دفع رباعي",
    ].join("\n"),
  },
  en: {
    product: [
      "*How do buyers get it?* 🚚",
      "",
      "🤝 *Pickup only*: buyers collect from you",
      "🚚 *Al Dhafra*: you deliver within Al Dhafra",
      "📦 *All UAE*: you deliver anywhere in the UAE",
    ].join("\n"),
    experience: [
      "*How do visitors reach you?* 🚗",
      "",
      "🚗 *Any car*: the road is fine for a normal car",
      "🚙 *4x4 only*: visitors need a 4x4",
    ].join("\n"),
  },
};

export const DELIVERY_BUTTONS: Record<Lang, { pickup: string; dhafra: string; uae: string; anyCar: string; fourByFour: string }> = {
  ar: { pickup: "🤝 استلام فقط", dhafra: "🚚 داخل الظفرة", uae: "📦 كل الإمارات", anyCar: "🚗 أي سيارة", fourByFour: "🚙 دفع رباعي فقط" },
  en: { pickup: "🤝 Pickup only", dhafra: "🚚 Al Dhafra", uae: "📦 All UAE", anyCar: "🚗 Any car", fourByFour: "🚙 4x4 only" },
};

export const ZONES_FOR: Record<"pickup" | "dhafra" | "uae", DeliveryZone[]> = {
  pickup: ["festival-pickup"],
  dhafra: ["festival-pickup", "al-dhafra-delivery"],
  uae: ["festival-pickup", "al-dhafra-delivery", "uae-wide"],
};

/* --------------------------------------------------------------- name */

export const NAME: Record<Lang, { body: string; use: (n: string) => string; other: string; ask: string }> = {
  ar: {
    body: "*ما الاسم الذي يراه المشترون؟* 👤\nيظهر في إعلانك بجانب رقم واتساب الخاص بك.",
    use: (n) => `✅ ${n}`,
    other: "✍️ اسم آخر",
    ask: "*اكتب الاسم الذي يراه المشترون* ✍️\nاسمك أو اسم مشروعك، مثل: _مطبخ أم سالم_",
  },
  en: {
    body: "*What name should buyers see?* 👤\nIt appears on your listing next to your WhatsApp number.",
    use: (n) => `✅ ${n}`,
    other: "✍️ Another name",
    ask: "*Type the name buyers should see* ✍️\nYour name or your business name, e.g. _Umm Salem Kitchen_",
  },
};

/* -------------------------------------------------------------- extra */

export const EXTRA: Record<Lang, { body: string; skip: string }> = {
  ar: {
    body: "*هل هناك ما تودّ أن يعرفه المشترون؟* 📝 _(اختياري)_\nمثل: ما يميّز منتجك، الأحجام، أوقات العمل، أو كيف يصلون إليك.\n\nاكتبه في رسالة واحدة، أو اضغط _تخطّي_.",
    skip: "⏭️ تخطّي",
  },
  en: {
    body: "*Anything else buyers should know?* 📝 _(optional)_\nFor example: what makes it special, sizes, opening times, or how to find you.\n\nWrite it in one message, or tap _Skip_.",
    skip: "⏭️ Skip",
  },
};

/* -------------------------------------------------------------- photo */

export const MAX_PHOTOS = 3;

export const PHOTO: Record<Lang, { body: string; skip: string; got: (n: number) => string; next: string; failed: string }> = {
  ar: {
    body: `*أضف صورة* 📷 _(اختياري)_\nالصورة الواضحة لمنتجك أو مكانك تزيد ثقة المشترين. أرسل حتى ${MAX_PHOTOS} صور، أو اضغط _تخطّي_.`,
    skip: "⏭️ تخطّي الصورة",
    got: (n) => `✅ وصلت الصورة ${n} من ${MAX_PHOTOS}.\nأرسل صورة أخرى، أو اضغط _متابعة_.`,
    next: "➡️ متابعة",
    failed: "⚠️ لم أتمكن من حفظ هذه الصورة. جرّب صورة أخرى (JPG أو PNG)، أو اضغط _تخطّي_.",
  },
  en: {
    body: `*Add a photo* 📷 _(optional)_\nA clear photo of your product or place helps buyers trust you. Send up to ${MAX_PHOTOS} photos, or tap _Skip_.`,
    skip: "⏭️ Skip photo",
    got: (n) => `✅ Photo ${n} of ${MAX_PHOTOS} received.\nSend another, or tap _Continue_.`,
    next: "➡️ Continue",
    failed: "⚠️ I couldn't save that photo. Try another one (JPG or PNG), or tap _Skip_.",
  },
};

/* ------------------------------------------------------------ preview */

export const PREVIEW: Record<
  Lang,
  { title: string; ask: string; publish: string; restart: string; cancel: string; photos: (n: number) => string; noPhoto: string; zones: Record<"pickup" | "dhafra" | "uae", string>; car: { any: string; fourByFour: string } }
> = {
  ar: {
    title: "*هذا إعلانك* ✨",
    ask: "هل أنشره على صناعة الظفرة؟",
    publish: "✅ انشر",
    restart: "🔄 من البداية",
    cancel: "❌ إلغاء",
    photos: (n) => `📷 ${n === 1 ? "صورة واحدة" : `${n} صور`}`,
    noPhoto: "📷 بدون صورة (نضع صورة توضيحية)",
    zones: { pickup: "🤝 استلام فقط", dhafra: "🚚 توصيل داخل الظفرة", uae: "📦 توصيل لكل الإمارات" },
    car: { any: "🚗 مناسب لأي سيارة", fourByFour: "🚙 يحتاج دفع رباعي" },
  },
  en: {
    title: "*Here's your listing* ✨",
    ask: "Shall I publish it on Sanaa?",
    publish: "✅ Publish",
    restart: "🔄 Start over",
    cancel: "❌ Cancel",
    photos: (n) => `📷 ${n === 1 ? "1 photo" : `${n} photos`}`,
    noPhoto: "📷 No photo (we'll show an illustrative one)",
    zones: { pickup: "🤝 Pickup only", dhafra: "🚚 Delivery within Al Dhafra", uae: "📦 Delivery across the UAE" },
    car: { any: "🚗 Any car can reach it", fourByFour: "🚙 4x4 needed" },
  },
};

/* ---------------------------------------------------------- published */

export const DONE: Record<Lang, { live: (title: string, url: string) => string; failed: string; already: (url: string) => string }> = {
  ar: {
    live: (title, url) =>
      [
        "🎉 *تم نشر إعلانك على صناعة الظفرة!*",
        "",
        `*${title}*`,
        `🔗 ${url}`,
        "",
        "يمكن للزوار الآن إيجادك في السوق والتواصل معك مباشرة عبر واتساب.",
        "",
        "شكراً لكونك جزءاً من صناعة الظفرة 🌴",
        "_اكتب «القائمة» متى شئت لعرض شيء آخر._",
      ].join("\n"),
    failed: "⚠️ عذراً، لم أتمكن من نشر الإعلان الآن. اضغط _انشر_ مرة أخرى بعد قليل.",
    already: (url) => `✅ إعلانك منشور بالفعل:\n🔗 ${url}\n\n_اكتب «القائمة» لعرض شيء آخر._`,
  },
  en: {
    live: (title, url) =>
      [
        "🎉 *Your listing is live on Sanaa!*",
        "",
        `*${title}*`,
        `🔗 ${url}`,
        "",
        "Visitors can now find you on the marketplace and contact you directly on WhatsApp.",
        "",
        "Thank you for being part of Sanaa Al Dhafra 🌴",
        '_Type "menu" anytime to list something else._',
      ].join("\n"),
    failed: "⚠️ Sorry, I couldn't publish it just now. Please tap _Publish_ again in a moment.",
    already: (url) => `✅ Your listing is already live:\n🔗 ${url}\n\n_Type "menu" to list something else._`,
  },
};

/* ------------------------------------------------------------- general */

export const GENERAL: Record<Lang, { tapOption: string; cancelled: string; textOnly: string; tooShort: string }> = {
  ar: {
    tapOption: "👇 من فضلك اختر من الخيارات أدناه.",
    cancelled: "تم الإلغاء، ولم يُنشر أي شيء. 👋\n_اكتب «القائمة» متى شئت للبدء من جديد._",
    textOnly: "عذراً، أستطيع قراءة النصوص والصور فقط حالياً. 🙏",
    tooShort: "✍️ من فضلك اكتب كلمتين على الأقل.",
  },
  en: {
    tapOption: "👇 Please choose one of the options below.",
    cancelled: 'Cancelled, nothing was published. 👋\n_Type "menu" anytime to start again._',
    textOnly: "Sorry, I can only read text and photos for now. 🙏",
    tooShort: "✍️ Please write at least a couple of letters.",
  },
};

/* ------------------------------------------------------------- delete */

export const DELETE: Record<Lang, { ask: string; yes: string; keep: string; done: (n: number) => string; kept: string }> = {
  ar: {
    ask: "*حذف بياناتك من صناعة الظفرة* 🗑️\nسيتم حذف كل إعلاناتك وصورك المنشورة من هذا الرقم. لا يمكن التراجع عن ذلك.\n\nهل أنت متأكد؟",
    yes: "🗑️ نعم، احذف",
    keep: "↩️ لا، أبقِها",
    done: (n) => `✅ تم الحذف. ${n === 0 ? "لم تكن لديك إعلانات منشورة." : n === 1 ? "حُذف إعلان واحد مع صوره." : `حُذفت ${n} إعلانات مع صورها.`}\n_اكتب «القائمة» متى شئت لعرض شيء جديد._`,
    kept: "👍 لم يُحذف شيء. إعلاناتك كما هي.",
  },
  en: {
    ask: "*Delete your data from Sanaa* 🗑️\nThis removes every listing and photo you published from this number. It can't be undone.\n\nAre you sure?",
    yes: "🗑️ Yes, delete",
    keep: "↩️ No, keep them",
    done: (n) => `✅ Deleted. ${n === 0 ? "You had no published listings." : n === 1 ? "1 listing and its photos were removed." : `${n} listings and their photos were removed.`}\n_Type "menu" anytime to list something new._`,
    kept: "👍 Nothing was deleted. Your listings are unchanged.",
  },
};

/** Typed words that restart or cancel, in either language. */
export const MENU_WORDS = ["menu", "start", "restart", "القائمة", "قائمة", "ابدأ", "ابدا", "البداية"];
export const CANCEL_WORDS = ["cancel", "stop", "إلغاء", "الغاء", "توقف"];
/** Typed words that start "delete my data" (they get a confirm button first). */
export const DELETE_WORDS = ["delete", "delete my data", "delete my listings", "حذف", "احذف", "احذف بياناتي", "احذف إعلاناتي", "احذف اعلاناتي"];

/** Title + description used when the seller doesn't write extra info. */
export function defaultTitle(category: Pair, town: Pair, kind: ListingKind): Pair {
  return kind === "product"
    ? { en: `${category.en} from ${town.en}`, ar: `${category.ar} من ${town.ar}` }
    : { en: `${category.en} in ${town.en}`, ar: `${category.ar} في ${town.ar}` };
}

export function defaultDescription(name: string, what: Pair, town: Pair): Pair {
  return {
    en: `${name} offers ${what.en.toLowerCase()} in ${town.en}. Message them on WhatsApp to ask a question or arrange your order.`,
    ar: `يقدّم ${name} ${what.ar} في ${town.ar}. راسله عبر واتساب للاستفسار أو لترتيب طلبك.`,
  };
}
