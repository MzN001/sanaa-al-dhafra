import type { Bilingual } from "@/lib/i18n";

/**
 * Festivals and public events in Al Dhafra, shown on /events.
 *
 * Rule for this file: every fact was read on the page named in `source`
 * (or on `link`). If a page does not state something (exact dates, ticket
 * price, organiser), the field is left out rather than guessed.
 * `edition` is only filled when a source gives exact dates.
 */
export type EventKind = "heritage" | "marine" | "culture" | "family" | "sport";

export const EVENT_KINDS: Array<{ id: EventKind; label: Bilingual }> = [
  { id: "heritage", label: { en: "Heritage", ar: "تراث" } },
  { id: "marine", label: { en: "Sea", ar: "بحر" } },
  { id: "culture", label: { en: "Culture", ar: "ثقافة" } },
  { id: "family", label: { en: "Family", ar: "عائلة" } },
  { id: "sport", label: { en: "Sport", ar: "رياضة" } },
];

export type RegionEvent = {
  id: string;
  kind: EventKind;
  name: Bilingual;
  /** Town and venue as one readable line. */
  place: Bilingual;
  about: Bilingual;
  /** Short chips: what happens there. */
  highlights: Bilingual[];
  /** Usual time of year. */
  season: Bilingual;
  /** An edition with exact dates stated by a source (YYYY-MM-DD). */
  edition?: { label: Bilingual; start: string; end: string };
  organiser?: Bilingual;
  entry?: Bilingual;
  /** Official page for visitors (checked: it loads and is about this event). */
  link?: { url: string; label?: Bilingual };
  source: { url: string; name: string };
};

/** The day the entries below were last checked against their sources. */
export const EVENTS_CHECKED_ON = "2026-12-19";

export const EVENTS: RegionEvent[] = [
  {
    id: "liwa-international-festival",
    kind: "family",
    name: { en: "Liwa International Festival 2027", ar: "مهرجان ليوا الدولي 2027" },
    place: { en: "Liwa desert, around Tal Moreeb dune", ar: "صحراء ليوا، حول تل مرعب" },
    about: { en: "A winter festival in the Liwa desert that mixes motorsport on the Tal Moreeb dune with a family village, concerts, heritage areas and evening shows.", ar: "مهرجان شتوي في صحراء ليوا يجمع رياضات السيارات على تل مرعب مع قرية للعائلات وحفلات وأركان تراثية وعروض مسائية." },
    highlights: [{ en: "Tal Moreeb car championship", ar: "بطولة تل مرعب للسيارات" }, { en: "Liwa Village", ar: "قرية ليوا" }, { en: "Concerts", ar: "حفلات" }, { en: "Falconry and heritage", ar: "الصقارة والتراث" }],
    season: { en: "December to early January", ar: "من ديسمبر إلى أوائل يناير" },
    edition: { label: { en: "2027 edition", ar: "دورة 2027" }, start: "2026-12-11", end: "2027-01-02" },
    organiser: { en: "Department of Culture and Tourism – Abu Dhabi, with Liwa Sports Club and partners", ar: "دائرة الثقافة والسياحة – أبوظبي مع نادي ليوا الرياضي وشركاء" },
    entry: { en: "General admission to the festival grounds is free. Some sports competitions, VIP areas and special events may charge separately.", ar: "الدخول العام إلى أرض المهرجان مجاني. قد تُفرض رسوم منفصلة على بعض المسابقات الرياضية ومناطق كبار الزوار والفعاليات الخاصة." },
    link: { url: "https://liwainternationalfestival.ae/en", label: { en: "Official site", ar: "الموقع الرسمي" } },
    source: { url: "https://visitabudhabi.ae/en/events/liwa-international-festival", name: "Visit Abu Dhabi" },
  },
  {
    id: "al-dhafra-festival",
    kind: "heritage",
    name: { en: "Al Dhafra Festival", ar: "مهرجان الظفرة" },
    place: { en: "Madinat Zayed (earlier rounds are held in Sweihan and Razeen, outside the region)", ar: "مدينة زايد (تقام الجولات الأولى في سويحان ورزين خارج المنطقة)" },
    about: { en: "The region's big camel festival, now in its 20th edition: camel beauty contests held in stages, alongside heritage competitions and a traditional market.", ar: "أكبر مهرجانات الإبل في المنطقة، في دورته العشرين: مزاينة الإبل على مراحل، مع مسابقات تراثية وسوق شعبي." },
    highlights: [{ en: "Camel mazayna", ar: "مزاينة الإبل" }, { en: "Falconry", ar: "الصقارة" }, { en: "Saluki and horse races", ar: "سباقات السلوقي والخيل" }, { en: "Traditional market", ar: "السوق الشعبي" }],
    season: { en: "Late October to mid-January, in stages", ar: "من أواخر أكتوبر إلى منتصف يناير، على مراحل" },
    edition: { label: { en: "20th edition, all stages", ar: "الدورة العشرون، كل المراحل" }, start: "2026-10-27", end: "2027-01-13" },
    organiser: { en: "Abu Dhabi Heritage Authority", ar: "هيئة أبوظبي للتراث" },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-patronage-of-uae-president-20th-al-dhafra-festival-to-begin-october-27/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-patronage-of-uae-president-20th-al-dhafra-festival-to-begin-october-27/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "al-sila-marine-festival",
    kind: "marine",
    name: { en: "Al Sila Marine Festival", ar: "مهرجان السلع البحري" },
    place: { en: "Al Sila waterfront", ar: "الواجهة البحرية في السلع" },
    about: { en: "Sea and beach competitions on the Al Sila waterfront, with a traditional souq and folk performances on shore.", ar: "مسابقات بحرية وشاطئية على واجهة السلع البحرية، مع سوق شعبي وعروض فنون شعبية." },
    highlights: [{ en: "Traditional rowing race", ar: "سباق التجديف التراثي" }, { en: "Fishing championship", ar: "بطولة صيد السمك" }, { en: "Traditional souq", ar: "السوق الشعبي" }],
    season: { en: "Early December in 2026", ar: "أوائل ديسمبر في 2026" },
    edition: { label: { en: "6th edition", ar: "الدورة السادسة" }, start: "2026-12-02", end: "2026-12-07" },
    organiser: { en: "Abu Dhabi Heritage Authority, Abu Dhabi Sports Council and Abu Dhabi Marine Sports Club", ar: "هيئة أبوظبي للتراث ومجلس أبوظبي الرياضي ونادي أبوظبي للرياضات البحرية" },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-6th-al-sila-marine-festival-to-take-place-in-al-dhafra-region/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-6th-al-sila-marine-festival-to-take-place-in-al-dhafra-region/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "motn-al-dhafra",
    kind: "family",
    name: { en: "Mother of the Nation Festival – Al Dhafra", ar: "مهرجان أم الإمارات – الظفرة" },
    place: { en: "Al Mugheirah Bay", ar: "خليج المغيرة" },
    about: { en: "The Al Dhafra edition of Abu Dhabi's family festival, held for five days around National Day with rides, live music, food and shopping.", ar: "نسخة الظفرة من مهرجان أبوظبي العائلي، تقام خمسة أيام في فترة عيد الاتحاد مع ألعاب وموسيقى حية ومأكولات وتسوق." },
    highlights: [{ en: "Rides", ar: "ألعاب" }, { en: "Live music", ar: "موسيقى حية" }, { en: "Food", ar: "مأكولات" }],
    season: { en: "Late November to early December", ar: "من أواخر نوفمبر إلى أوائل ديسمبر" },
    edition: { label: { en: "10th festival, Al Dhafra dates", ar: "الدورة العاشرة، مواعيد الظفرة" }, start: "2026-11-28", end: "2026-12-02" },
    organiser: { en: "Department of Culture and Tourism – Abu Dhabi", ar: "دائرة الثقافة والسياحة – أبوظبي" },
    entry: { en: "Ticketed. Check the official site for prices.", ar: "بتذاكر. راجع الموقع الرسمي لمعرفة الأسعار." },
    link: { url: "https://motn.ae", label: { en: "Official site", ar: "الموقع الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/tourism/organised-by-department-of-culture-and-tourism-abu-dhabi-10th-motn-festival-to-take-place-across-emirate/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "dalma-historic-race",
    kind: "marine",
    name: { en: "Dalma Historic Race Festival", ar: "مهرجان سباق دلما التاريخي" },
    place: { en: "Dalma Island; the main race finishes at Al Mugheirah beach", ar: "جزيرة دلما؛ ينتهي السباق الرئيسي عند شاطئ المغيرة" },
    about: { en: "A festival built around a long race for 60-foot sailing dhows from Dalma Island, with a heritage village, a traditional market and a children's village on shore.", ar: "مهرجان يدور حول سباق طويل للمحامل الشراعية فئة 60 قدمًا من جزيرة دلما، مع قرية تراثية وسوق شعبي وقرية للأطفال." },
    highlights: [{ en: "60ft dhow sailing race", ar: "سباق المحامل الشراعية 60 قدمًا" }, { en: "Rowing race", ar: "سباق التجديف" }, { en: "Heritage village", ar: "القرية التراثية" }],
    season: { en: "Late October to mid-November in 2026", ar: "من أواخر أكتوبر إلى منتصف نوفمبر في 2026" },
    edition: { label: { en: "9th edition", ar: "الدورة التاسعة" }, start: "2026-10-30", end: "2026-11-15" },
    organiser: { en: "Abu Dhabi Heritage Authority, Abu Dhabi Sports Council and Abu Dhabi Marine Sports Club", ar: "هيئة أبوظبي للتراث ومجلس أبوظبي الرياضي ونادي أبوظبي للرياضات البحرية" },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-9th-historic-dalma-race-festival-to-take-place-in-abu-dhabi/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-9th-historic-dalma-race-festival-to-take-place-in-abu-dhabi/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "al-dhafra-dates-festival",
    kind: "heritage",
    name: { en: "Al Dhafra Dates Festival", ar: "مهرجان الظفرة للتمور" },
    place: { en: "Madinat Zayed", ar: "مدينة زايد" },
    about: { en: "An autumn festival for dried dates: date and packaging contests, a honey competition and a dates auction.", ar: "مهرجان خريفي للتمور: مسابقات للتمور والتعبئة، ومسابقة للعسل، ومزاد للتمور." },
    highlights: [{ en: "Dates contests", ar: "مسابقات التمور" }, { en: "Honey competition", ar: "مسابقة العسل" }, { en: "Dates auction", ar: "مزاد التمور" }],
    season: { en: "October", ar: "أكتوبر" },
    edition: { label: { en: "5th edition", ar: "الدورة الخامسة" }, start: "2026-10-16", end: "2026-10-25" },
    organiser: { en: "Abu Dhabi Heritage Authority", ar: "هيئة أبوظبي للتراث" },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-5th-al-dhafra-dates-festival-to-take-place-in-al-dhafra-region/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-5th-al-dhafra-dates-festival-to-take-place-in-al-dhafra-region/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "liwa-dates-festival",
    kind: "heritage",
    name: { en: "Liwa Dates Festival", ar: "مهرجان ليوا للرطب" },
    place: { en: "Liwa", ar: "ليوا" },
    about: { en: "The summer festival for fresh, semi-ripe dates (rutab), with 23 competitions for growers.", ar: "المهرجان الصيفي للرطب، ويضم 23 مسابقة للمزارعين." },
    highlights: [{ en: "Rutab competitions", ar: "مسابقات الرطب" }, { en: "23 competitions", ar: "23 مسابقة" }],
    season: { en: "July", ar: "يوليو" },
    edition: { label: { en: "22nd edition", ar: "الدورة الثانية والعشرون" }, start: "2026-07-14", end: "2026-07-23" },
    organiser: { en: "Abu Dhabi Heritage Authority", ar: "هيئة أبوظبي للتراث" },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-mansour-bin-zayed-22nd-liwa-dates-festival-to-take-place-in-al-dhafra-region/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-mansour-bin-zayed-22nd-liwa-dates-festival-to-take-place-in-al-dhafra-region/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "al-dhafra-book-festival",
    kind: "culture",
    name: { en: "Al Dhafra Book Festival", ar: "مهرجان الظفرة للكتاب" },
    place: { en: "Public Park, Madinat Zayed", ar: "الحديقة العامة، مدينة زايد" },
    about: { en: "A book fair in the park with publishers, poetry evenings and programmes for children and families.", ar: "معرض كتاب في الحديقة يضم دور نشر وأمسيات شعرية وبرامج للأطفال والعائلات." },
    highlights: [{ en: "Publishers", ar: "دور نشر" }, { en: "Poetry evenings", ar: "أمسيات شعرية" }, { en: "Children's programme", ar: "برنامج للأطفال" }],
    season: { en: "January in 2026", ar: "يناير في 2026" },
    edition: { label: { en: "6th edition", ar: "الدورة السادسة" }, start: "2026-01-19", end: "2026-01-25" },
    organiser: { en: "Abu Dhabi Arabic Language Centre", ar: "مركز أبوظبي للغة العربية" },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-6th-al-dhafra-book-festival-to-take-place/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-6th-al-dhafra-book-festival-to-take-place/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "al-dhafra-kingfish",
    kind: "marine",
    name: { en: "Al Dhafra Grand Kingfish Championships", ar: "بطولات الظفرة الكبرى لصيد الكنعد" },
    place: { en: "Al Dhafra Region", ar: "منطقة الظفرة" },
    about: { en: "A rod-and-reel kingfish fishing championship with separate competitions for men and women.", ar: "بطولة لصيد الكنعد بالصنارة، بمسابقات منفصلة للرجال والنساء." },
    highlights: [{ en: "Kingfish fishing", ar: "صيد الكنعد" }, { en: "Men's and women's competitions", ar: "مسابقات للرجال والنساء" }],
    season: { en: "January to March in 2026", ar: "من يناير إلى مارس في 2026" },
    organiser: { en: "Abu Dhabi Heritage Authority", ar: "هيئة أبوظبي للتراث" },
    entry: { en: "For anglers: registration is required.", ar: "للصيادين: التسجيل مطلوب." },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-patronage-of-hamdan-bin-zayed-al-dhafra-grand-kingfish-championships-to-take-place-in-abu-dhabi/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-patronage-of-hamdan-bin-zayed-al-dhafra-grand-kingfish-championships-to-take-place-in-abu-dhabi/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "al-yasat-festival",
    kind: "marine",
    name: { en: "Al Yasat Festival", ar: "مهرجان الياسات" },
    place: { en: "Al Sila waterfront", ar: "الواجهة البحرية في السلع" },
    about: { en: "Dhow sailing races and sea sports off Al Sila, with a traditional market on shore. The last edition we could confirm was in December 2025.", ar: "سباقات محامل شراعية ورياضات بحرية قبالة السلع، مع سوق شعبي على الشاطئ. آخر دورة تمكنّا من تأكيدها كانت في ديسمبر 2025." },
    highlights: [{ en: "Dhow sailing races", ar: "سباقات المحامل الشراعية" }, { en: "Traditional market", ar: "السوق الشعبي" }],
    season: { en: "December in 2025", ar: "ديسمبر في 2025" },
    edition: { label: { en: "3rd edition", ar: "الدورة الثالثة" }, start: "2025-12-12", end: "2025-12-21" },
    organiser: { en: "Abu Dhabi Heritage Authority, Abu Dhabi Sports Council and Abu Dhabi Marine Sports Club", ar: "هيئة أبوظبي للتراث ومجلس أبوظبي الرياضي ونادي أبوظبي للرياضات البحرية" },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/3rd-al-yasat-festival-to-take-place-in-al-dhafra-region/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/3rd-al-yasat-festival-to-take-place-in-al-dhafra-region/", name: "Abu Dhabi Media Office" },
  },
  {
    id: "al-dhafra-maritime-festival",
    kind: "marine",
    name: { en: "Al Dhafra Maritime Festival", ar: "مهرجان الظفرة البحري" },
    place: { en: "Al Mugheirah coast, near Al Mirfa", ar: "ساحل المغيرة، قرب المرفأ" },
    about: { en: "Sea races and beach sports on the Al Mugheirah coast with a traditional market. The last edition we could confirm was in February 2025.", ar: "سباقات بحرية ورياضات شاطئية على ساحل المغيرة مع سوق شعبي. آخر دورة تمكنّا من تأكيدها كانت في فبراير 2025." },
    highlights: [{ en: "Sea races", ar: "سباقات بحرية" }, { en: "Beach sports", ar: "رياضات شاطئية" }, { en: "Traditional market", ar: "السوق الشعبي" }],
    season: { en: "February in 2025", ar: "فبراير في 2025" },
    edition: { label: { en: "16th edition", ar: "الدورة السادسة عشرة" }, start: "2025-02-14", end: "2025-02-23" },
    organiser: { en: "Abu Dhabi Heritage Authority and Abu Dhabi Marine Sports Club", ar: "هيئة أبوظبي للتراث ونادي أبوظبي للرياضات البحرية" },
    link: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-16th-al-dhafra-maritime-festival-to-take-place/", label: { en: "Official announcement", ar: "الإعلان الرسمي" } },
    source: { url: "https://www.mediaoffice.abudhabi/en/arts-culture/under-the-patronage-of-hamdan-bin-zayed-16th-al-dhafra-maritime-festival-to-take-place/", name: "Abu Dhabi Media Office" },
  },
];
