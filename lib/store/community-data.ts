/**
 * COMMUNITY SELLERS — real people outside the team who tried the listing flow
 * during user testing (December 2026) and agreed to have their listing and
 * mobile number shown. The live demo has no permanent database, so their
 * listings are kept here to stay on the site.
 *
 * Only what each seller told us is stated: what they sell, the price, the town
 * and their number. Photos are illustrative free-licence images, used at the
 * sellers' request and labelled "Illustrative photo" (see /photos/CREDITS.txt).
 * To remove a seller, delete their entry.
 */
import { towns } from "@/data/aldhafra";
import type { PriceUnit, TownId } from "@/data/aldhafra";
import type { Bilingual, Listing, ListingCategory, ListingKind, SellerRecord } from "@/lib/store/types";

const LISTED_AT = "2026-12-15T12:00:00.000Z";

type CommunitySeller = { id: string; name: Bilingual; town: TownId; whatsapp: string };
type CommunityItem = {
  id: string;
  sellerId: string;
  kind: ListingKind;
  category: ListingCategory;
  title: Bilingual;
  description: Bilingual;
  priceAED: number;
  priceUnit: PriceUnit;
  photo: string;
};

const SELLERS: CommunitySeller[] = [
  { id: "c-abdullah", name: { en: "Abdullah", ar: "عبدالله" }, town: "madinat-zayed", whatsapp: "971504628666" },
  { id: "c-abdul-rehman", name: { en: "Abdul Rehman", ar: "عبد الرحمن" }, town: "liwa", whatsapp: "971569163783" },
];

const ITEMS: CommunityItem[] = [
  {
    id: "c-abdullah-honey",
    sellerId: "c-abdullah",
    kind: "product",
    category: "honey-dates",
    title: { en: "Honey, small box", ar: "عسل – علبة صغيرة" },
    description: {
      en: "Honey sold in small boxes at 20 AED each. Message Abdullah to order.",
      ar: "عسل يُباع في علب صغيرة، سعر العلبة 20 درهماً. راسل عبدالله للطلب.",
    },
    priceAED: 20,
    priceUnit: "box",
    photo: "/photos/honey.jpg",
  },
  {
    id: "c-abdullah-dates",
    sellerId: "c-abdullah",
    kind: "product",
    category: "honey-dates",
    title: { en: "Dates, small box", ar: "تمر – علبة صغيرة" },
    description: {
      en: "Dates sold in small boxes at 15 AED each. Message Abdullah to order.",
      ar: "تمر يُباع في علب صغيرة، سعر العلبة 15 درهماً. راسل عبدالله للطلب.",
    },
    priceAED: 15,
    priceUnit: "box",
    photo: "/photos/dates.jpg",
  },
  {
    id: "c-abdul-rehman-tours",
    sellerId: "c-abdul-rehman",
    kind: "experience",
    category: "guided-tours",
    title: { en: "Tourism services in Liwa", ar: "خدمات سياحية في ليوا" },
    description: {
      en: "Tourism services for visitors, starting from 79 AED. Message Abdul Rehman to ask what is available and to arrange your visit.",
      ar: "خدمات سياحية للزوار، تبدأ من 79 درهماً. راسل عبد الرحمن لمعرفة المتاح وترتيب زيارتك.",
    },
    priceAED: 79,
    priceUnit: "person",
    photo: "/photos/dunes.jpg",
  },
];

export function communitySellers(): SellerRecord[] {
  return SELLERS.map((s) => ({ ...s, kind: "voice", sample: false, createdAt: LISTED_AT }));
}

export function communityListings(): Listing[] {
  return ITEMS.map((it, i) => {
    const seller = SELLERS.find((s) => s.id === it.sellerId)!;
    const town = towns.find((t) => t.id === seller.town)!;
    // Newest first in the marketplace, a little apart on the map.
    const at = new Date(Date.parse(LISTED_AT) + (ITEMS.length - i) * 60_000).toISOString();
    return {
      id: it.id,
      kind: it.kind,
      title: it.title,
      description: it.description,
      category: it.category,
      sellerId: seller.id,
      sellerName: seller.name,
      town: seller.town,
      geo: town.geo,
      x: town.x + 10 + i * 6,
      y: town.y - 8,
      priceAED: it.priceAED,
      priceUnit: it.priceUnit,
      photos: [it.photo],
      photoKind: "illustrative",
      pod: { wheelchair: false, pavedPath: false, kidFriendly: false },
      sedanOk: true,
      whatsapp: seller.whatsapp,
      source: "voice",
      sample: false,
      status: "live",
      createdAt: at,
      updatedAt: at,
      views: 0,
    } satisfies Listing;
  });
}

const COMMUNITY_SELLER_IDS = new Set(SELLERS.map((s) => s.id));

/** True for listings made by the real people who tested the listing flow. */
export function isCommunityListing(l: Pick<Listing, "sellerId">): boolean {
  return COMMUNITY_SELLER_IDS.has(l.sellerId);
}
