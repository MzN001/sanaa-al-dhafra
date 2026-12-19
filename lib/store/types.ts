/**
 * Sanaa Al Dhafra — shared domain model (types only; safe everywhere).
 *
 * Three personas share ONE data layer:
 *   visitors  — browse listings, request delivery/pickup (Order) or book a spot (Booking)
 *   sellers   — create/edit listings (Voice Listing or Pro Seller Hub), manage orders/bookings
 *   community — /impact reads a derived ImpactSnapshot
 *
 * Every seeded/invented record has `sample: true`. Records created by real
 * users have `sample: false`.
 */

import type { Geo, PriceUnit, StopId, TownId } from "@/data/aldhafra";
import type { Bilingual } from "@/lib/i18n";

export type { Bilingual, Geo, PriceUnit, StopId, TownId };

/* ------------------------------------------------------------- listings */

export type ListingKind = "product" | "experience";

/** Short typed enum. Meta (names, icons, tones) in lib/store/categories.ts. */
export type ListingCategory =
  | "honey-dates"
  | "bakhoor-perfume"
  | "crafts-sadu"
  | "home-food"
  | "farm-visits"
  | "majlis-dining"
  | "guided-tours"
  | "stays"
  | "garages-4x4";

export const LISTING_CATEGORIES: readonly ListingCategory[] = [
  "honey-dates",
  "bakhoor-perfume",
  "crafts-sadu",
  "home-food",
  "farm-visits",
  "majlis-dining",
  "guided-tours",
  "stays",
  "garages-4x4",
] as const;

export type DeliveryZone = "festival-pickup" | "al-dhafra-delivery" | "uae-wide";
export const DELIVERY_ZONES: readonly DeliveryZone[] = ["festival-pickup", "al-dhafra-delivery", "uae-wide"] as const;

export type ListingSource = "seed" | "voice" | "hub";
export type ListingStatus = "live" | "paused" | "draft";

export type Pod = { wheelchair: boolean; pavedPath: boolean; kidFriendly: boolean };

/**
 * Where a seller listing's cover photo (photos[0]) came from.
 *   own          — the seller's own photo (never labelled)
 *   illustrative — a free-licence stock photo picked for the category (labelled "Illustrative photo")
 * Absent = own / unknown (all listings created before this field existed).
 */
export type PhotoKind = "own" | "illustrative";
export const PHOTO_KINDS: readonly PhotoKind[] = ["own", "illustrative"] as const;

export type DiscountCode = {
  /** Uppercase A–Z/0–9, 3–16 chars. */
  code: string;
  /** 1–90 (% off). */
  pct: number;
  /** Only valid inside an off-season window (see RETURN_ALERTS). */
  offSeasonOnly: boolean;
};

export type ExperienceSession = {
  id: string;
  /** YYYY-MM-DD (Asia/Dubai). */
  date: string;
  /** HH:MM, optional. */
  time?: string;
  /** Seats for this session (defaults to the listing capacity). */
  capacity?: number;
};

export type Listing = {
  id: string;
  kind: ListingKind;
  title: Bilingual;
  description: Bilingual;
  category: ListingCategory;
  sellerId: string;
  sellerName: Bilingual;
  town: TownId;
  stop?: StopId;
  geo: Geo;
  /** Shared map space (data/aldhafra MAP_VIEWBOX 1000×620). */
  x: number;
  y: number;
  priceAED: number;
  priceUnit: PriceUnit;
  /**
   * Set when the seller gave a price RANGE instead of one price (WhatsApp
   * listings). priceAED then holds the low end; max absent = open-ended
   * ("AED 500+"). Shown with formatPriceRange() and no "per unit".
   */
  priceRange?: PriceRange;
  /** A place the seller typed that is not one of the six towns (pin sits at `town`). Shown instead of the town name. */
  place?: Bilingual;
  /** How the listing was made, when not on the website. */
  via?: "whatsapp";
  /**
   * Photo sources; the first is the cover. Either "/..." public paths,
   * "/api/store/photos/<id>/" (server-hosted; resolve with resolvePhotoUrl()),
   * or data: URLs (local/offline mode). May be empty → <CategoryArt>.
   */
  photos: string[];
  /** Origin of the cover photo. Only set when photos is non-empty. Directory entries use `directory` instead. */
  photoKind?: PhotoKind;
  pod: Pod;
  /** Reachable by a normal sedan (false = 4x4 only). */
  sedanOk: boolean;
  /** Digits only, incl. country code, e.g. "971501234567". */
  whatsapp: string;
  /* products */
  stockQty?: number;
  deliveryZones?: DeliveryZone[];
  /* experiences */
  capacity?: number;
  sessions?: ExperienceSession[];
  discountCodes?: DiscountCode[];
  /** 0–5, one decimal. */
  rating?: number;
  /**
   * Set on PUBLIC DIRECTORY entries: a real business listed from public
   * sources. It has not signed up, so there is no price, rating, ordering or
   * booking — only its own published contact and a link to the source.
   */
  directory?: DirectoryInfo;
  source: ListingSource;
  /** TRUE for every seeded/invented record. */
  sample: boolean;
  status: ListingStatus;
  /** ISO timestamps. */
  createdAt: string;
  updatedAt: string;
  views: number;
};

/** A price range in AED. min 0 = "up to max"; no max = "min and above". */
export type PriceRange = { min: number; max?: number };

/** A real business's published contact details (see Listing.directory). */
export type DirectoryInfo = {
  /** Digits only, incl. country code, exactly as published by the business. */
  phone: string;
  /** The business's WhatsApp number (digits), ONLY when a page of its own shows it as WhatsApp. */
  whatsapp?: string;
  /** Where the WhatsApp number was seen. */
  whatsappSource?: string;
  /** Shown instead of the town name (e.g. Ruwais, outside the six towns). */
  place?: Bilingual;
  /** Official website or social page, if any. */
  website?: string;
  /** The page where the phone number was seen. */
  sourceUrl: string;
  /** The page that states the accessibility facts in Listing.pod. Set only when pod has a true flag. */
  accessSource?: string;
  /** What that page says, in short (shown beside the accessibility badges). */
  accessNote?: Bilingual;
};

/* -------------------------------------------------------------- sellers */

export type SellerKind = "voice" | "pro";

/** Public seller profile (what every client may see). */
export type Seller = {
  id: string;
  name: Bilingual;
  town: TownId;
  whatsapp: string;
  kind: SellerKind;
  sample: boolean;
  createdAt: string;
  /** Set for sellers who signed up through the WhatsApp bot (identified by their WhatsApp number). */
  via?: "whatsapp";
};

/** Server-side record: + sha256(sellerKey). NEVER sent to clients. */
export type SellerRecord = Seller & { keyHash?: string };

/* --------------------------------------------------- orders & bookings */

export type OrderStatus = "new" | "accepted" | "ready" | "completed" | "cancelled";
export const ORDER_STATUSES: readonly OrderStatus[] = ["new", "accepted", "ready", "completed", "cancelled"] as const;

export type Order = {
  id: string;
  listingId: string;
  sellerId: string;
  qty: number;
  method: DeliveryZone;
  buyerName?: string;
  buyerPhone?: string;
  area?: string;
  note?: string;
  discountCode?: string;
  totalAED: number;
  status: OrderStatus;
  sample: boolean;
  createdAt: string;
  updatedAt: string;
};

export type BookingStatus = "new" | "accepted" | "completed" | "cancelled";
export const BOOKING_STATUSES: readonly BookingStatus[] = ["new", "accepted", "completed", "cancelled"] as const;

export type Vehicle = "sedan" | "4x4";

export type Booking = {
  id: string;
  listingId: string;
  sellerId: string;
  /** YYYY-MM-DD. */
  date: string;
  sessionId?: string;
  groupSize: number;
  vehicle: Vehicle;
  buyerName?: string;
  buyerPhone?: string;
  discountCode?: string;
  totalAED: number;
  /** Short human code for the digital pass, e.g. "SAN-7K3QX". */
  passCode: string;
  status: BookingStatus;
  sample: boolean;
  createdAt: string;
  updatedAt: string;
};

/** What a scanned pass reveals (GET /api/store/passes/<code>/). No buyer phone. */
export type PassInfo = {
  passCode: string;
  bookingId: string;
  listingId: string;
  listingTitle: Bilingual;
  sellerName: Bilingual;
  town: TownId;
  date: string;
  groupSize: number;
  status: BookingStatus;
};

/* ------------------------------------------------------- return alerts */

export type ReturnAlertTheme = "new-moon" | "mangrove-tides" | "oasis-harvest";

/** Off-season offers; each carries a 40% return code. Static (lib/store/seed.ts RETURN_ALERTS). */
export type ReturnAlert = {
  id: string;
  theme: ReturnAlertTheme;
  title: Bilingual;
  body: Bilingual;
  town: TownId;
  stop?: StopId;
  /** Inclusive ISO dates. */
  window: { start: string; end: string };
  discountPct: number;
  code: string;
  /** Listing categories the code applies to (all experiences when omitted). */
  categories?: ListingCategory[];
};

/* --------------------------------------------------------------- state */

export type StoreState = {
  /** Increments on every mutation. */
  version: number;
  updatedAt: string;
  listings: Listing[];
  sellers: SellerRecord[];
  orders: Order[];
  bookings: Booking[];
};

/** Public sync payload: GET /api/store/snapshot/. */
export type StoreSnapshot = {
  version: number;
  updatedAt: string;
  listings: Listing[];
  sellers: Seller[];
};

/* --------------------------------------------------------------- impact */

/** A figure split into its sample (seeded) and live (real users) parts. total = sample + live. */
export type Split = { total: number; sample: number; live: number };

export type ActivityItem = {
  id: string;
  type: "listing" | "order" | "booking";
  at: string;
  town: TownId;
  listingId: string;
  title: Bilingual;
  kind: ListingKind;
  amountAED?: number;
  sample: boolean;
};

export type ImpactSnapshot = {
  generatedAt: string;
  version: number;
  /** AED routed to sellers: historic baseline (sample) + non-cancelled orders + bookings. */
  aedRouted: Split;
  /** The seeded historic 2026 baseline (sample, from data/aldhafra impact). */
  baselineAED: number;
  monthly: Array<{ month: string; aed: Split }>;
  perTown: Array<{ town: TownId; aed: Split; listings: number; sellers: number }>;
  /** Share (0–1) of AED that reached sellers outside the two highest-earning towns. */
  beyondTopTwoShare: number;
  listings: {
    total: Split;
    byKind: Record<ListingKind, Split>;
    bySource: Record<ListingSource, number>;
    byCategory: Record<ListingCategory, number>;
  };
  activeSellers: Split;
  orders: { count: Split; aed: Split };
  bookings: { count: Split; aed: Split; visitors: Split };
  offSeason: {
    /** Sample metrics (seeded). */
    returnRate: number;
    returnRatePrev: number;
    series: Array<{ month: string; rate: number }>;
    /** Orders+bookings that used a return code. */
    codesRedeemed: Split;
  };
  /** Latest 20 events, newest first. */
  feed: ActivityItem[];
};

/* ------------------------------------------------------ inputs (API) */

/** POST /api/store/listings/ body (seller identity from headers). */
export type ListingInput = {
  kind: ListingKind;
  title: Bilingual;
  description: Bilingual;
  category: ListingCategory;
  town: TownId;
  stop?: StopId;
  geo?: Geo;
  priceAED: number;
  priceUnit: PriceUnit;
  photos?: string[];
  /** Origin of photos[0]; ignored when there are no photos. */
  photoKind?: PhotoKind;
  pod?: Partial<Pod>;
  sedanOk?: boolean;
  /** Defaults to the seller's number. */
  whatsapp?: string;
  stockQty?: number;
  deliveryZones?: DeliveryZone[];
  capacity?: number;
  sessions?: ExperienceSession[];
  discountCodes?: DiscountCode[];
  source: "voice" | "hub";
  status?: ListingStatus;
};

/** PATCH /api/store/listings/<id>/ body: any subset (kind/source/seller cannot change). */
export type ListingPatch = Partial<Omit<ListingInput, "kind" | "source">>;

export type SellerInput = {
  name: Bilingual;
  town: TownId;
  whatsapp: string;
  kind: SellerKind;
  /** Client-generated secret (≥32 hex chars). Only its hash is stored. */
  key: string;
};

export type OrderInput = {
  listingId: string;
  qty: number;
  method: DeliveryZone;
  buyerName?: string;
  buyerPhone?: string;
  area?: string;
  note?: string;
  discountCode?: string;
};

export type BookingInput = {
  listingId: string;
  date: string;
  sessionId?: string;
  groupSize: number;
  vehicle: Vehicle;
  buyerName?: string;
  buyerPhone?: string;
  discountCode?: string;
};

export type ListingFilter = {
  kind?: ListingKind | "all";
  category?: ListingCategory | "all";
  town?: TownId | "all";
  sellerId?: string;
  /** Default "live". "any" = every status. */
  status?: ListingStatus | "any";
  /** EN + AR title/description/seller/town/category, diacritics-insensitive. */
  query?: string;
  /** "sedan" keeps sedan-reachable only. */
  vehicle?: Vehicle | null;
  /** Pass prefs.podFilter ? prefs.podNeeds : null. */
  pod?: Pod | null;
  /** Default true. */
  includeSample?: boolean;
  sort?: "newest" | "price-asc" | "price-desc" | "popular" | "rating";
};

export type SyncState = "connecting" | "live" | "local";

/** Error codes returned as { error } by /api/store/** (and thrown as StoreError on the client). */
export type StoreErrorCode =
  | "bad_request"
  | "not_found"
  | "unauthorized"
  | "forbidden"
  | "rate_limited"
  | "too_large"
  | "limit_reached"
  | "out_of_stock"
  | "full"
  | "invalid_code"
  | "unavailable";
