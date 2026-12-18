/**
 * PUBLIC DIRECTORY — real businesses in Al Dhafra, listed from public sources.
 *
 * Every entry was checked by opening `sourceUrl` and reading the phone number
 * there (December 2026). Nothing else is claimed: no prices, ratings, stock or
 * booking — these businesses have NOT registered on the platform. `what` is a
 * factual one-liner from the source. Photos are illustrative free-licence
 * images, not photos of the business (see /photos/CREDITS.txt).
 * To remove a business, delete its row.
 *
 * Accessibility (`access`) is set only where a page states it, and was re-checked by fetching
 * each page on 18 December 2026. "Experience Abu Dhabi lists" means the feature is in that
 * listing's facilities data on visitabudhabi.ae.
 */
import { project } from "@/data/aldhafra";
import type { TownId } from "@/data/aldhafra";
import type { Bilingual, Listing, ListingCategory } from "@/lib/store/types";

type Row = {
  id: string;
  name: string;
  nameAr?: string;
  category: ListingCategory;
  town: TownId;
  /** Shown instead of the town name when the business is outside the six towns (Ruwais, Jebel Dhanna). */
  place?: Bilingual;
  lat: number;
  lng: number;
  what: Bilingual;
  phone: string;
  /** WhatsApp number, only if the business's own page shows it as WhatsApp. */
  wa?: string;
  waSource?: string;
  website?: string;
  sourceUrl: string;
  photo: string;
  /**
   * Accessibility, ONLY as stated on `source` (opened and read, December 2026).
   * A flag is true only when that page says so in words; everything else stays false.
   */
  access?: { wheelchair?: boolean; pavedPath?: boolean; kidFriendly?: boolean; source: string; note: Bilingual };
};

const RUWAIS: Bilingual = { en: "Al Dhannah (Ruwais)", ar: "الظنة (الرويس)" };
const JEBEL: Bilingual = { en: "Jebel Dhanna", ar: "جبل الظنة" };
const BADA: Bilingual = { en: "Bada Zayed (Madinat Zayed)", ar: "بدع زايد (مدينة زايد)" };
const VAD = "https://visitabudhabi.ae/en";
const WALK = "https://www.propertyfinder.ae/blog/?p=164106";
const SOUQ = "https://aldhannah.ae/en/see-and-do/shopping";

const ROWS: Row[] = [
  // ---- stays
  { id: "d-liwa-nights", name: "Liwa Nights Bedouin Glamping Retreat", category: "stays", town: "liwa", lat: 22.9977, lng: 53.7505, phone: "971506607227", sourceUrl: "https://hotels.cloudbeds.com/reservation/VnFapR", photo: "/photos/camp.jpg",
    what: { en: "Adults-only glamping retreat on the edge of the Empty Quarter in Liwa, with desert activities such as camel rides, dune hiking and stargazing.", ar: "مخيم فاخر للبالغين على أطراف الربع الخالي في ليوا، مع أنشطة صحراوية مثل ركوب الجمال والمشي على الكثبان ومراقبة النجوم." } },
  { id: "d-qasr-al-sarab", name: "Qasr Al Sarab Desert Resort by Anantara", nameAr: "منتجع قصر السراب الصحراوي بإدارة أنانتارا", category: "stays", town: "liwa", lat: 22.9, lng: 54.34, phone: "97128862088", website: "https://www.anantara.com/en/qasr-al-sarab-abu-dhabi", sourceUrl: "https://visitabudhabi.ae/plan-your-trip/where-to-stay/qasr-al-sarab-desert-resort-by-anantara", photo: "/photos/dunes.jpg",
    access: { wheelchair: true, kidFriendly: true, source: `${VAD}/plan-your-trip/where-to-stay/qasr-al-sarab-desert-resort-by-anantara`, note: { en: "Experience Abu Dhabi lists this resort with wheelchair access, disabled parking and a kids' club.", ar: "تُدرج «تجربة أبوظبي» هذا المنتجع ضمن المنشآت المهيأة للكراسي المتحركة مع مواقف لأصحاب الهمم ونادٍ للأطفال." } },
    what: { en: "Luxury desert resort in the Liwa Desert, about 90 minutes from Abu Dhabi, with desert-view rooms, suites and villas.", ar: "منتجع صحراوي فاخر في صحراء ليوا على بعد نحو 90 دقيقة من أبوظبي، بغرف وأجنحة وفلل مطلة على الصحراء." } },
  { id: "d-western-mz", name: "Western Hotel Madinat Zayed", category: "stays", town: "madinat-zayed", lat: 23.655, lng: 53.705, phone: "97128017777", website: "https://thewesternhotels.com/", sourceUrl: `${VAD}/plan-your-trip/where-to-stay/western-hotel-madinat-zayed`, photo: "/photos/road.jpg",
    access: { wheelchair: true, kidFriendly: true, source: `${VAD}/plan-your-trip/where-to-stay/western-hotel-madinat-zayed`, note: { en: "Experience Abu Dhabi lists this hotel with wheelchair access, disabled parking and a kids' club.", ar: "تُدرج «تجربة أبوظبي» هذا الفندق ضمن المنشآت المهيأة للكراسي المتحركة مع مواقف لأصحاب الهمم ونادٍ للأطفال." } },
    what: { en: "Boutique desert resort in the Al Dhafra region with rooms, suites and restaurants near the dunes.", ar: "منتجع صحراوي في منطقة الظفرة يضم غرفًا وأجنحة ومطاعم قرب الكثبان." } },
  { id: "d-western-ghayathi", name: "Western Hotel Ghayathi", category: "stays", town: "ghayathi", lat: 23.835, lng: 52.805, phone: "97128093000", website: "https://thewesternhotels.com/", sourceUrl: `${VAD}/plan-your-trip/where-to-stay/western-hotel-ghayathi`, photo: "/photos/oasis.jpg",
    access: { wheelchair: true, kidFriendly: true, source: `${VAD}/plan-your-trip/where-to-stay/western-hotel-ghayathi`, note: { en: "Experience Abu Dhabi lists this hotel with wheelchair access, disabled parking and a kids' club.", ar: "تُدرج «تجربة أبوظبي» هذا الفندق ضمن المنشآت المهيأة للكراسي المتحركة مع مواقف لأصحاب الهمم ونادٍ للأطفال." } },
    what: { en: "Hotel in Ghayathi offering rooms, dining, leisure facilities and access to desert excursions.", ar: "فندق في غياثي يقدّم غرفًا ومطاعم ومرافق ترفيهية ورحلات صحراوية." } },
  { id: "d-mirfa-hotel", name: "Mirfa Hotel", nameAr: "فندق المرفأ", category: "stays", town: "al-marfa", lat: 24.098, lng: 53.49, phone: "97128953009", sourceUrl: `${VAD}/plan-your-trip/where-to-stay/mirfa-hotel`, photo: "/photos/coast.jpg",
    access: { kidFriendly: true, source: `${VAD}/plan-your-trip/where-to-stay/mirfa-hotel`, note: { en: "Experience Abu Dhabi lists this hotel with a children's pool, disabled access and disabled parking. Wheelchair access is not listed, so ask the hotel.", ar: "تُدرج «تجربة أبوظبي» هذا الفندق مع مسبح للأطفال ومدخل ومواقف لأصحاب الهمم. لم يُذكر تجهيزه للكراسي المتحركة، فاسأل الفندق." } },
    what: { en: "Resort in the fishing town of Mirfa on the Arabian Gulf, offering dining, entertainment and watersports.", ar: "منتجع في بلدة المرفأ الساحلية على الخليج العربي، يقدّم المطاعم والترفيه والرياضات المائية." } },
  { id: "d-beach-bay-mirfa", name: "Beach Bay Hotel Mirfa (Edge by Rotana)", category: "stays", town: "al-marfa", lat: 24.105, lng: 53.47, phone: "97125059700", website: "https://www.rotana.com/edge/unitedarabemirates/mirfa/beachbayhotel", sourceUrl: "https://www.rotana.com/edge/unitedarabemirates/mirfa/beachbayhotel", photo: "/photos/nets.jpg",
    access: { wheelchair: true, pavedPath: true, kidFriendly: true, source: "https://www.rotana.com/edge/unitedarabemirates/mirfa/beachbayhotel", note: { en: "The hotel's own page lists step-free entrances, wheelchair-accessible doors, roll-in showers, accessible parking and a kids' play area.", ar: "تذكر صفحة الفندق مداخل بلا درجات وأبوابًا مناسبة للكراسي المتحركة وحمّامات بدُش أرضي ومواقف مهيأة ومنطقة لعب للأطفال." } },
    what: { en: "Hotel apartments on the Al Mirfa coast with studios and sea-view apartments, a private beach, pool and gym.", ar: "شقق فندقية على ساحل المرفأ تضم استوديوهات وشققًا مطلة على البحر وشاطئًا خاصًا ومسبحًا وناديًا رياضيًا." } },
  { id: "d-dhafra-beach", name: "Al Dhafra Beach Hotel", nameAr: "فندق شاطئ الظفرة", category: "stays", town: "ghayathi", place: JEBEL, lat: 24.17, lng: 52.62, phone: "97128012000", website: "https://www.danathotels.com/ruwais/dhafrabeachhotel", sourceUrl: `${VAD}/plan-your-trip/where-to-stay/al-dhafra-beach-hotel`, photo: "/photos/nets-2.jpg",
    access: { kidFriendly: true, source: `${VAD}/plan-your-trip/where-to-stay/al-dhafra-beach-hotel`, note: { en: "Experience Abu Dhabi lists this hotel with a kids' club, disabled access and disabled parking. Wheelchair access is not listed, so ask the hotel.", ar: "تُدرج «تجربة أبوظبي» هذا الفندق مع نادٍ للأطفال ومدخل ومواقف لأصحاب الهمم. لم يُذكر تجهيزه للكراسي المتحركة، فاسأل الفندق." } },
    what: { en: "Gulf-front hotel at Jebel Dhanna, about 220 km from Abu Dhabi city and a short drive from Ruwais.", ar: "فندق على الخليج في جبل الظنة، على بعد نحو 220 كم من مدينة أبوظبي وقريب من الرويس." } },
  { id: "d-danat-jebel-dhanna", name: "Danat Jebel Dhanna Resort", nameAr: "منتجع دانات جبل الظنة", category: "stays", town: "ghayathi", place: JEBEL, lat: 24.185, lng: 52.6, phone: "97128012222", website: "https://www.danathotels.com/ruwais/danatjebeldhannaresort", sourceUrl: `${VAD}/plan-your-trip/where-to-stay/danat-jebel-dhanna-resort`, photo: "/photos/coast.jpg",
    access: { wheelchair: true, kidFriendly: true, source: `${VAD}/plan-your-trip/where-to-stay/danat-jebel-dhanna-resort`, note: { en: "Experience Abu Dhabi lists this resort with wheelchair access, disabled parking and a kids' club. The resort's own site describes an accessible route from the entrance to accessible guest rooms.", ar: "تُدرج «تجربة أبوظبي» هذا المنتجع ضمن المنشآت المهيأة للكراسي المتحركة مع مواقف لأصحاب الهمم ونادٍ للأطفال. ويذكر موقع المنتجع مسارًا مهيأً من المدخل إلى الغرف المهيأة." } },
    what: { en: "Beachfront resort at Jebel Dhanna on Abu Dhabi's western coast, overlooking 800 m of private beach.", ar: "منتجع شاطئي في جبل الظنة على الساحل الغربي لأبوظبي يطل على شاطئ خاص بطول 800 متر." } },
  // ---- recovery
  { id: "d-bada-zayed-recovery", name: "Bada Zayed Recovery Service", category: "garages-4x4", town: "madinat-zayed", place: BADA, lat: 23.69, lng: 53.72, phone: "971509970057", website: "https://carrecoverybadazayed.odoo.com", sourceUrl: "https://carrecoverybadazayed.odoo.com/contactus", photo: "/photos/tow.jpg",
    what: { en: "24/7 vehicle recovery, towing and roadside assistance based in Bada Zayed, including desert and off-road recovery in areas such as Liwa.", ar: "خدمة سحب وإنقاذ مركبات ومساعدة على الطريق على مدار الساعة من بدع زايد، تشمل الإنقاذ في الصحراء والطرق الوعرة مثل ليوا." } },
  // ---- food
  { id: "d-green-liwa-oasis", name: "Green Liwa Oasis Restaurant", category: "majlis-dining", town: "liwa", lat: 23.133, lng: 53.795, phone: "97128822000", sourceUrl: `${VAD}/where-to-go/dining-and-restaurants/green-liwa-oasis-restaurant`, photo: "/photos/machboos.jpg",
    what: { en: "Restaurant at Liwa Hotel serving Arabic dishes made with local ingredients such as dates, camel meat and Mirfa Sea fish, alongside international cuisine.", ar: "مطعم في فندق ليوا يقدّم أطباقًا عربية من مكونات محلية مثل التمور ولحم الجمال وأسماك المرفأ، إضافة إلى المطبخ العالمي." } },
  { id: "d-manarah-al-marfa", name: "Manarah Al Marfa (Mirfa Hotel)", category: "majlis-dining", town: "al-marfa", lat: 24.097, lng: 53.492, phone: "97128833030", sourceUrl: `${VAD}/where-to-go/dining-and-restaurants/manarah-al-marfa`, photo: "/photos/fish.jpg",
    access: { kidFriendly: true, source: `${VAD}/where-to-go/dining-and-restaurants/manarah-al-marfa`, note: { en: "Experience Abu Dhabi tags this restaurant as suitable for families.", ar: "تصنّف «تجربة أبوظبي» هذا المطعم مناسبًا للعائلات." } },
    what: { en: "Seafood-focused restaurant at Mirfa Hotel that also serves appetizers, sandwiches and burgers, overlooking the Arabian Gulf.", ar: "مطعم في فندق المرفأ يركّز على المأكولات البحرية ويقدّم أيضًا المقبلات والسندويشات والبرغر، مطلّ على الخليج العربي." } },
  { id: "d-maskoop", name: "Maskoop Restaurant", category: "majlis-dining", town: "madinat-zayed", lat: 23.672, lng: 53.69, phone: "971505635575", sourceUrl: WALK, photo: "/photos/stew.jpg",
    what: { en: "Middle Eastern restaurant at Al Dhafra Walk, Madinat Zayed.", ar: "مطعم شرق أوسطي في الظفرة ووك، مدينة زايد." } },
  { id: "d-roz-b-laban", name: "Roz B Laban", category: "home-food", town: "madinat-zayed", lat: 23.673, lng: 53.693, phone: "971588485173", sourceUrl: WALK, photo: "/photos/luqaimat.jpg",
    what: { en: "Dessert and ice-cream shop at Al Dhafra Walk, Madinat Zayed.", ar: "محل حلويات وآيس كريم في الظفرة ووك، مدينة زايد." } },
  { id: "d-oishi-bakery", name: "Oishi Bakery & Cafe", category: "home-food", town: "madinat-zayed", lat: 23.674, lng: 53.688, phone: "971509497902", sourceUrl: WALK, photo: "/photos/cafe.jpg",
    what: { en: "Cafe and bakery at Al Dhafra Walk, Madinat Zayed.", ar: "مقهى ومخبز في الظفرة ووك، مدينة زايد." } },
  { id: "d-trees-cafe", name: "Trees Cafe", category: "home-food", town: "madinat-zayed", lat: 23.671, lng: 53.695, phone: "971565553134", sourceUrl: WALK, photo: "/photos/breakfast.jpg",
    what: { en: "Cafe at Al Dhafra Walk, Madinat Zayed.", ar: "مقهى في الظفرة ووك، مدينة زايد." } },
  { id: "d-saudi-kitchen-dhannah", name: "Saudi Kitchen (Al Dhannah Traditional Souq)", category: "majlis-dining", town: "ghayathi", place: RUWAIS, lat: 24.11, lng: 52.73, phone: "97128777002", sourceUrl: SOUQ, photo: "/photos/machboos.jpg",
    what: { en: "Restaurant serving Arabic dishes in the Al Dhannah Traditional Souq.", ar: "مطعم يقدّم الأطباق العربية في سوق الظنة التراثي." } },
  { id: "d-baska-sweets", name: "Baska Wheat For Sweets", category: "home-food", town: "ghayathi", place: RUWAIS, lat: 24.112, lng: 52.727, phone: "97128766066", sourceUrl: SOUQ, photo: "/photos/luqaimat.jpg",
    what: { en: "Sweets shop and cafe in the Al Dhannah Traditional Souq.", ar: "محل حلويات ومقهى في سوق الظنة التراثي." } },
  { id: "d-bake-al-arab-dhannah", name: "Bake Al Arab (Al Dhannah)", category: "home-food", town: "ghayathi", place: RUWAIS, lat: 24.108, lng: 52.733, phone: "971544483812", wa: "971508001105", waSource: "https://bakealarab.com/en/branches", sourceUrl: SOUQ, photo: "/photos/cafe.jpg",
    what: { en: "Bakery and cafe in the Al Dhannah Traditional Souq offering cakes and Arabic sweets, with delivery.", ar: "مخبز ومقهى في سوق الظنة التراثي يقدّم الكيك والحلويات العربية مع خدمة التوصيل." } },
  { id: "d-jaban-w-easal", name: "Jaban W Easal Pastry", category: "home-food", town: "ghayathi", place: RUWAIS, lat: 24.114, lng: 52.735, phone: "97128766077", sourceUrl: SOUQ, photo: "/photos/breakfast.jpg",
    what: { en: "Pastry shop offering cakes and drinks in Al Dhannah.", ar: "محل معجنات يقدّم الكيك والمشروبات في الظنة." } },
  { id: "d-1989-cafe", name: "1989 Café Shop", category: "home-food", town: "ghayathi", place: RUWAIS, lat: 24.109, lng: 52.724, phone: "97128767777", sourceUrl: SOUQ, photo: "/photos/cafe.jpg",
    what: { en: "Cafe serving coffee and desserts in the Al Dhannah Traditional Souq.", ar: "مقهى يقدّم القهوة والحلويات في سوق الظنة التراثي." } },
  { id: "d-al-sayyad", name: "Al Sayyad Restaurant & Grills", category: "majlis-dining", town: "ghayathi", place: RUWAIS, lat: 24.113, lng: 52.722, phone: "97125462226", sourceUrl: SOUQ, photo: "/photos/fish.jpg",
    what: { en: "Restaurant serving grilled meat and fish in the Al Dhannah Traditional Souq.", ar: "مطعم يقدّم اللحوم والأسماك المشوية في سوق الظنة التراثي." } },
  // ---- shops
  { id: "d-al-qandeel", name: "Al Qandeel Roastery", category: "honey-dates", town: "ghayathi", place: RUWAIS, lat: 24.107, lng: 52.729, phone: "971567939098", sourceUrl: SOUQ, photo: "/photos/spice.jpg",
    what: { en: "Shop in the Al Dhannah Traditional Souq selling coffee, honey and spices.", ar: "محل في سوق الظنة التراثي يبيع القهوة والعسل والبهارات." } },
  { id: "d-khaltate", name: "Khaltate Perfume", category: "bakhoor-perfume", town: "madinat-zayed", lat: 23.675, lng: 53.691, phone: "971556066662", sourceUrl: WALK, photo: "/photos/perfume.jpg",
    what: { en: "Perfume store at Al Dhafra Walk, Madinat Zayed.", ar: "متجر عطور في الظفرة ووك، مدينة زايد." } },
  { id: "d-ruwais-oud", name: "Ruwais Oud and Perfumes", category: "bakhoor-perfume", town: "ghayathi", place: RUWAIS, lat: 24.111, lng: 52.736, phone: "971503975671", sourceUrl: SOUQ, photo: "/photos/oud.jpg",
    what: { en: "Oud and perfume shop selling regional aromas in the Al Dhannah Traditional Souq.", ar: "محل عود وعطور يبيع الروائح المحلية في سوق الظنة التراثي." } },
  { id: "d-ajmal-dhannah", name: "Ajmal Perfumes (Al Dhannah Mall)", category: "bakhoor-perfume", town: "ghayathi", place: RUWAIS, lat: 24.115, lng: 52.731, phone: "971528696791", sourceUrl: SOUQ, photo: "/photos/bakhoor.jpg",
    what: { en: "Perfume shop in Al Dhannah Mall selling regional fragrances and bukhoor.", ar: "محل عطور في الظنة مول يبيع العطور المحلية والبخور." } },
];

const LISTED_AT = "2026-12-14T08:00:00.000Z";

/** Directory rows as Listings (sample: false; never orderable — see Listing.directory). */
export function directoryListings(): Listing[] {
  return ROWS.map((r, i) => {
    const geo = { lat: r.lat, lng: r.lng };
    const name: Bilingual = { en: r.name, ar: r.nameAr ?? r.name };
    const at = new Date(Date.parse(LISTED_AT) + (ROWS.length - i) * 60_000).toISOString();
    return {
      id: r.id,
      kind: "experience",
      title: name,
      description: r.what,
      category: r.category,
      sellerId: `dir-${r.id}`,
      sellerName: name,
      town: r.town,
      geo,
      ...project(geo),
      priceAED: 0,
      priceUnit: "person",
      photos: [r.photo],
      pod: { wheelchair: r.access?.wheelchair === true, pavedPath: r.access?.pavedPath === true, kidFriendly: r.access?.kidFriendly === true },
      sedanOk: true,
      whatsapp: r.phone,
      directory: {
        phone: r.phone,
        whatsapp: r.wa,
        whatsappSource: r.waSource,
        website: r.website,
        sourceUrl: r.sourceUrl,
        accessSource: r.access?.source,
        accessNote: r.access?.note,
        place: r.place,
      },
      source: "seed",
      sample: false,
      status: "live",
      createdAt: at,
      updatedAt: at,
      views: 0,
    } satisfies Listing;
  });
}
