/**
 * Store engine — PURE functions shared by the server file store
 * (lib/store/server.ts) and the offline local store (lib/store/client.tsx):
 * hand-written input validation, mutations on a StoreState, filtering and
 * the derived ImpactSnapshot. No I/O, no Node APIs, no React.
 *
 * Mutating functions change the state object passed in; callers clone or
 * persist as they need. Every rule (caps, stock, capacity, discount codes,
 * totals) lives here once so "live" and "local" behave the same.
 */

import { visibleListings } from "@/lib/store/visibility";
import { impact as BASELINE, PRICE_UNITS, project, towns } from "@/data/aldhafra";
import type { PriceUnit, StopId, TownId } from "@/data/aldhafra";
import { experienceTotal, productTotal, RETURN_ALERTS, townPoint } from "@/lib/store/seed";
import {
  BOOKING_STATUSES,
  DELIVERY_ZONES,
  LISTING_CATEGORIES,
  ORDER_STATUSES,
  PHOTO_KINDS,
} from "@/lib/store/types";
import type {
  ActivityItem,
  Bilingual,
  Booking,
  BookingInput,
  BookingStatus,
  DeliveryZone,
  DiscountCode,
  ExperienceSession,
  ImpactSnapshot,
  Listing,
  ListingCategory,
  ListingFilter,
  ListingInput,
  ListingKind,
  ListingPatch,
  ListingSource,
  Order,
  OrderInput,
  OrderStatus,
  PassInfo,
  Pod,
  Seller,
  SellerInput,
  SellerRecord,
  Split,
  StoreErrorCode,
  StoreSnapshot,
  StoreState,
} from "@/lib/store/types";

/* ------------------------------------------------------------- limits */

export const LIMITS = {
  listings: 2000,
  sellers: 1000,
  orders: 5000,
  bookings: 5000,
  listingsPerSeller: 60,
  photosPerListing: 6,
  /** Max decoded bytes per photo (data URL). Client should downscale to ~1600px JPEG first. */
  photoBytes: 900_000,
  titleChars: 90,
  descriptionChars: 1500,
  nameChars: 80,
  noteChars: 500,
  priceMax: 100_000,
  qtyMax: 200,
  groupMax: 60,
  sessionsMax: 60,
  codesMax: 10,
} as const;

/* -------------------------------------------------------------- errors */

const STATUS: Record<StoreErrorCode, number> = {
  bad_request: 400,
  not_found: 404,
  unauthorized: 401,
  forbidden: 403,
  rate_limited: 429,
  too_large: 413,
  limit_reached: 409,
  out_of_stock: 409,
  full: 409,
  invalid_code: 422,
  unavailable: 503,
};

export class StoreError extends Error {
  status: number;
  constructor(
    public code: StoreErrorCode,
    public field?: string,
  ) {
    super(field ? `${code}:${field}` : code);
    this.name = "StoreError";
    this.status = STATUS[code];
  }
}

const bad = (field: string) => new StoreError("bad_request", field);

/* ------------------------------------------------------------- helpers */

const TOWN_IDS = towns.map((t) => t.id) as TownId[];
const STOP_IDS: StopId[] = ["mezairaa", "tal-moreb"];

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function oneOf<T extends string>(v: unknown, list: readonly T[], field: string): T {
  if (typeof v !== "string" || !(list as readonly string[]).includes(v)) throw bad(field);
  return v as T;
}

function str(v: unknown, field: string, max: number, required = true): string | undefined {
  if (v === undefined || v === null || v === "") {
    if (required) throw bad(field);
    return undefined;
  }
  if (typeof v !== "string") throw bad(field);
  // Strip control characters (keep newlines/tabs), collapse runs of spaces.
  const s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").replace(/[ \t]+/g, " ").trim();
  if (!s && required) throw bad(field);
  if (s.length > max) throw bad(field);
  return s || undefined;
}

/** Bilingual pair: at least one side; a missing side copies the other. */
function bilingual(v: unknown, field: string, max: number): Bilingual {
  if (typeof v === "string") {
    const s = str(v, field, max)!;
    return { en: s, ar: s };
  }
  if (!isRecord(v)) throw bad(field);
  const en = str(v.en, `${field}.en`, max, false);
  const ar = str(v.ar, `${field}.ar`, max, false);
  if (!en && !ar) throw bad(field);
  return { en: en ?? ar!, ar: ar ?? en! };
}

function int(v: unknown, field: string, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isFinite(v) || !Number.isInteger(v) || v < min || v > max) throw bad(field);
  return v;
}

function bool(v: unknown, field: string): boolean {
  if (typeof v !== "boolean") throw bad(field);
  return v;
}

/** Digits only, 8–15 long (country code included). */
export function normalizeWhatsapp(v: unknown, field = "whatsapp"): string {
  if (typeof v !== "string") throw bad(field);
  let d = v.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  // Local UAE mobile "05x xxx xxxx" → 9715x…
  if (d.length === 10 && d.startsWith("05")) d = `971${d.slice(1)}`;
  if (d.length < 8 || d.length > 15) throw bad(field);
  return d;
}

const isoDate = (v: unknown, field: string): string => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(`${v}T00:00:00Z`))) throw bad(field);
  return v;
};

/** Photo src: "/path" (same-origin public or store photo URL) or a data:image URL within the size cap. */
export function validatePhoto(v: unknown, field: string): string {
  if (typeof v !== "string" || !v) throw bad(field);
  if (v.startsWith("/")) {
    if (v.startsWith("//") || v.includes("..") || v.length > 300 || /[\s"'<>\\]/.test(v)) throw bad(field);
    return v;
  }
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(v);
  if (!m) throw bad(field);
  const bytes = Math.floor((m[2].length * 3) / 4);
  if (bytes > LIMITS.photoBytes) throw new StoreError("too_large", field);
  return v;
}

function pod(v: unknown, prev?: Pod): Pod {
  const base: Pod = prev ?? { wheelchair: false, pavedPath: false, kidFriendly: false };
  if (v === undefined) return base;
  if (!isRecord(v)) throw bad("pod");
  const out = { ...base };
  for (const k of ["wheelchair", "pavedPath", "kidFriendly"] as const) if (v[k] !== undefined) out[k] = bool(v[k], `pod.${k}`);
  return out;
}

function codes(v: unknown): DiscountCode[] {
  if (!Array.isArray(v) || v.length > LIMITS.codesMax) throw bad("discountCodes");
  return v.map((c, i) => {
    if (!isRecord(c)) throw bad(`discountCodes.${i}`);
    const code = typeof c.code === "string" ? c.code.trim().toUpperCase() : "";
    if (!/^[A-Z0-9]{3,16}$/.test(code)) throw bad(`discountCodes.${i}.code`);
    return { code, pct: int(c.pct, `discountCodes.${i}.pct`, 1, 90), offSeasonOnly: c.offSeasonOnly === true };
  });
}

function sessions(v: unknown): ExperienceSession[] {
  if (!Array.isArray(v) || v.length > LIMITS.sessionsMax) throw bad("sessions");
  return v.map((s, i) => {
    if (!isRecord(s)) throw bad(`sessions.${i}`);
    const id = typeof s.id === "string" && /^[\w-]{1,40}$/.test(s.id) ? s.id : `sess-${i + 1}`;
    const time = s.time === undefined ? undefined : typeof s.time === "string" && /^\d{2}:\d{2}$/.test(s.time) ? s.time : (() => { throw bad(`sessions.${i}.time`); })();
    return {
      id,
      date: isoDate(s.date, `sessions.${i}.date`),
      ...(time ? { time } : {}),
      ...(s.capacity !== undefined ? { capacity: int(s.capacity, `sessions.${i}.capacity`, 1, 500) } : {}),
    };
  });
}

function zones(v: unknown): DeliveryZone[] {
  if (!Array.isArray(v) || v.length === 0) throw bad("deliveryZones");
  return Array.from(new Set(v.map((z) => oneOf(z, DELIVERY_ZONES, "deliveryZones"))));
}

/* ------------------------------------------------------------ ids/time */

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomChars(n: number, alphabet = "abcdefghijklmnopqrstuvwxyz0123456789"): string {
  const bytes = new Uint8Array(n);
  globalThis.crypto.getRandomValues(bytes);
  let s = "";
  for (const b of bytes) s += alphabet[b % alphabet.length];
  return s;
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${randomChars(6)}`;
}

export function newPassCode(): string {
  return `SAN-${randomChars(5, ALPHABET)}`;
}

/** 64-hex-char secret for a device-bound seller (client side). */
export function newSellerKey(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function todayDubai(d = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/* ---------------------------------------------------------- validation */

export function validateSellerInput(body: unknown): SellerInput {
  if (!isRecord(body)) throw bad("body");
  const key = typeof body.key === "string" ? body.key : "";
  if (!/^[a-f0-9]{32,128}$/i.test(key)) throw bad("key");
  return {
    name: bilingual(body.name, "name", LIMITS.nameChars),
    town: oneOf(body.town, TOWN_IDS, "town"),
    whatsapp: normalizeWhatsapp(body.whatsapp),
    kind: oneOf(body.kind ?? "voice", ["voice", "pro"] as const, "kind"),
    key,
  };
}

export function validateListingInput(body: unknown): ListingInput {
  if (!isRecord(body)) throw bad("body");
  const kind = oneOf(body.kind, ["product", "experience"] as const, "kind");
  const out: ListingInput = {
    kind,
    title: bilingual(body.title, "title", LIMITS.titleChars),
    description: bilingual(body.description, "description", LIMITS.descriptionChars),
    category: oneOf(body.category, LISTING_CATEGORIES, "category"),
    town: oneOf(body.town, TOWN_IDS, "town"),
    priceAED: int(body.priceAED, "priceAED", 0, LIMITS.priceMax),
    priceUnit: oneOf(body.priceUnit, PRICE_UNITS, "priceUnit") as PriceUnit,
    source: oneOf(body.source, ["voice", "hub"] as const, "source"),
  };
  Object.assign(out, validateListingPatch(body, true));
  return out;
}

/** Validates the optional / patchable fields. `create` = called from validateListingInput. */
export function validateListingPatch(body: unknown, create = false): ListingPatch {
  if (!isRecord(body)) throw bad("body");
  const p: ListingPatch = {};
  if (!create) {
    if (body.title !== undefined) p.title = bilingual(body.title, "title", LIMITS.titleChars);
    if (body.description !== undefined) p.description = bilingual(body.description, "description", LIMITS.descriptionChars);
    if (body.category !== undefined) p.category = oneOf(body.category, LISTING_CATEGORIES, "category");
    if (body.town !== undefined) p.town = oneOf(body.town, TOWN_IDS, "town");
    if (body.priceAED !== undefined) p.priceAED = int(body.priceAED, "priceAED", 0, LIMITS.priceMax);
    if (body.priceUnit !== undefined) p.priceUnit = oneOf(body.priceUnit, PRICE_UNITS, "priceUnit") as PriceUnit;
  }
  if (body.stop !== undefined && body.stop !== null) p.stop = oneOf(body.stop, STOP_IDS, "stop");
  if (body.geo !== undefined && body.geo !== null) {
    if (!isRecord(body.geo) || typeof body.geo.lat !== "number" || typeof body.geo.lng !== "number") throw bad("geo");
    const { lat, lng } = body.geo;
    // Loose UAE-west bounds.
    if (lat < 21.5 || lat > 26 || lng < 50.5 || lng > 56.5) throw bad("geo");
    p.geo = { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 };
  }
  if (body.photos !== undefined) {
    if (!Array.isArray(body.photos) || body.photos.length > LIMITS.photosPerListing) throw bad("photos");
    p.photos = body.photos.map((ph, i) => validatePhoto(ph, `photos.${i}`));
  }
  if (body.photoKind !== undefined && body.photoKind !== null) p.photoKind = oneOf(body.photoKind, PHOTO_KINDS, "photoKind");
  if (body.pod !== undefined) p.pod = pod(body.pod);
  if (body.sedanOk !== undefined) p.sedanOk = bool(body.sedanOk, "sedanOk");
  if (body.whatsapp !== undefined && body.whatsapp !== "") p.whatsapp = normalizeWhatsapp(body.whatsapp);
  if (body.stockQty !== undefined && body.stockQty !== null) p.stockQty = int(body.stockQty, "stockQty", 0, 100_000);
  if (body.deliveryZones !== undefined) p.deliveryZones = zones(body.deliveryZones);
  if (body.capacity !== undefined && body.capacity !== null) p.capacity = int(body.capacity, "capacity", 1, 500);
  if (body.sessions !== undefined) p.sessions = sessions(body.sessions);
  if (body.discountCodes !== undefined) p.discountCodes = codes(body.discountCodes);
  if (body.status !== undefined) p.status = oneOf(body.status, ["live", "paused", "draft"] as const, "status");
  return p;
}

export function validateOrderInput(body: unknown): OrderInput {
  if (!isRecord(body)) throw bad("body");
  return {
    listingId: str(body.listingId, "listingId", 80)!,
    qty: int(body.qty, "qty", 1, LIMITS.qtyMax),
    method: oneOf(body.method, DELIVERY_ZONES, "method"),
    buyerName: str(body.buyerName, "buyerName", LIMITS.nameChars, false),
    buyerPhone: body.buyerPhone ? normalizeWhatsapp(body.buyerPhone, "buyerPhone") : undefined,
    area: str(body.area, "area", 120, false),
    note: str(body.note, "note", LIMITS.noteChars, false),
    discountCode: str(body.discountCode, "discountCode", 16, false)?.toUpperCase(),
  };
}

export function validateBookingInput(body: unknown): BookingInput {
  if (!isRecord(body)) throw bad("body");
  return {
    listingId: str(body.listingId, "listingId", 80)!,
    date: isoDate(body.date, "date"),
    sessionId: str(body.sessionId, "sessionId", 40, false),
    groupSize: int(body.groupSize, "groupSize", 1, LIMITS.groupMax),
    vehicle: oneOf(body.vehicle, ["sedan", "4x4"] as const, "vehicle"),
    buyerName: str(body.buyerName, "buyerName", LIMITS.nameChars, false),
    buyerPhone: body.buyerPhone ? normalizeWhatsapp(body.buyerPhone, "buyerPhone") : undefined,
    discountCode: str(body.discountCode, "discountCode", 16, false)?.toUpperCase(),
  };
}

export function validateStatus<T extends string>(body: unknown, list: readonly T[]): T {
  if (!isRecord(body)) throw bad("body");
  return oneOf(body.status, list, "status");
}

/* ------------------------------------------------------------ selectors */

export function publicSeller(s: SellerRecord): Seller {
  return { id: s.id, name: s.name, town: s.town, whatsapp: s.whatsapp, kind: s.kind, sample: s.sample, createdAt: s.createdAt };
}

export function snapshotOf(state: StoreState): StoreSnapshot {
  return { version: state.version, updatedAt: state.updatedAt, listings: visibleListings(state.listings), sellers: state.sellers.map(publicSeller) };
}

export function getListingOrThrow(state: StoreState, id: string): Listing {
  const l = state.listings.find((x) => x.id === id);
  if (!l) throw new StoreError("not_found", "listing");
  return l;
}

export function getSellerOrThrow(state: StoreState, id: string): SellerRecord {
  const s = state.sellers.find((x) => x.id === id);
  if (!s) throw new StoreError("not_found", "seller");
  return s;
}

/** Diacritics/alef-insensitive lowercase. */
export function normText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[ً-ٰٟ̀-ͯ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/['’`]/g, "")
    .trim();
}

export function filterListings(list: Listing[], f: ListingFilter = {}): Listing[] {
  const status = f.status ?? "live";
  const q = f.query ? normText(f.query) : "";
  const out = list.filter((l) => {
    if (status !== "any" && l.status !== status) return false;
    if (f.kind && f.kind !== "all" && l.kind !== f.kind) return false;
    if (f.category && f.category !== "all" && l.category !== f.category) return false;
    if (f.town && f.town !== "all" && l.town !== f.town) return false;
    if (f.sellerId && l.sellerId !== f.sellerId) return false;
    if (f.includeSample === false && l.sample) return false;
    if (f.vehicle === "sedan" && !l.sedanOk) return false;
    if (f.pod && (Object.keys(f.pod) as Array<keyof Pod>).some((k) => f.pod![k] && !l.pod[k])) return false;
    if (q) {
      const town = towns.find((t) => t.id === l.town);
      const hay = normText(
        [l.title.en, l.title.ar, l.description.en, l.description.ar, l.sellerName.en, l.sellerName.ar, town?.name.en ?? "", town?.name.ar ?? "", l.category].join(" "),
      );
      if (!q.split(/\s+/).every((part) => hay.includes(part))) return false;
    }
    return true;
  });
  switch (f.sort) {
    case "price-asc":
      return out.sort((a, b) => a.priceAED - b.priceAED);
    case "price-desc":
      return out.sort((a, b) => b.priceAED - a.priceAED);
    case "popular":
      return out.sort((a, b) => b.views - a.views);
    case "rating":
      return out.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    case "newest":
      return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    default:
      return out;
  }
}

/* ------------------------------------------------------------ mutations */

export function bump(state: StoreState, now: string) {
  state.version += 1;
  state.updatedAt = now;
}

export function applyCreateSeller(state: StoreState, input: SellerInput, keyHash: string, now: string, id = newId("s")): SellerRecord {
  if (state.sellers.length >= LIMITS.sellers) throw new StoreError("limit_reached", "sellers");
  const rec: SellerRecord = {
    id,
    name: input.name,
    town: input.town,
    whatsapp: input.whatsapp,
    kind: input.kind,
    sample: false,
    createdAt: now,
    keyHash,
  };
  state.sellers.push(rec);
  bump(state, now);
  return rec;
}

export function applyUpdateSeller(state: StoreState, seller: SellerRecord, body: unknown, now: string): SellerRecord {
  if (!isRecord(body)) throw bad("body");
  if (body.name !== undefined) seller.name = bilingual(body.name, "name", LIMITS.nameChars);
  if (body.town !== undefined) seller.town = oneOf(body.town, TOWN_IDS, "town");
  if (body.whatsapp !== undefined) seller.whatsapp = normalizeWhatsapp(body.whatsapp);
  if (body.kind !== undefined) seller.kind = oneOf(body.kind, ["voice", "pro"] as const, "kind");
  // Keep denormalised names on the seller's listings in step.
  for (const l of state.listings) if (l.sellerId === seller.id) l.sellerName = seller.name;
  bump(state, now);
  return seller;
}

function placeListing(l: Pick<Listing, "id" | "town" | "geo" | "x" | "y">, town: TownId, geo?: { lat: number; lng: number }) {
  if (geo) {
    const p = project(geo);
    return { geo, x: Math.min(1000, Math.max(0, p.x)), y: Math.min(760, Math.max(0, p.y)) };
  }
  const p = townPoint(town, l.id);
  const t = towns.find((x) => x.id === town)!;
  return { geo: t.geo, x: p.x, y: p.y };
}

export function applyCreateListing(state: StoreState, seller: SellerRecord, input: ListingInput, now: string, id = newId("l")): Listing {
  if (state.listings.length >= LIMITS.listings) throw new StoreError("limit_reached", "listings");
  if (state.listings.filter((l) => l.sellerId === seller.id).length >= LIMITS.listingsPerSeller) throw new StoreError("limit_reached", "listingsPerSeller");
  const kind: ListingKind = input.kind;
  const where = placeListing({ id, town: input.town, geo: { lat: 0, lng: 0 }, x: 0, y: 0 }, input.town, input.geo);
  const l: Listing = {
    id,
    kind,
    title: input.title,
    description: input.description,
    category: input.category,
    sellerId: seller.id,
    sellerName: seller.name,
    town: input.town,
    ...(input.stop ? { stop: input.stop } : {}),
    ...where,
    priceAED: input.priceAED,
    priceUnit: input.priceUnit,
    photos: input.photos ?? [],
    // The cover's origin travels with the listing so an illustrative photo is always labelled.
    ...(input.photoKind && input.photos?.length ? { photoKind: input.photoKind } : {}),
    pod: pod(input.pod),
    sedanOk: input.sedanOk ?? true,
    whatsapp: input.whatsapp ?? seller.whatsapp,
    ...(kind === "product"
      ? { stockQty: input.stockQty ?? 10, deliveryZones: input.deliveryZones ?? ["festival-pickup"] }
      : { capacity: input.capacity ?? 10, ...(input.sessions ? { sessions: input.sessions } : {}) }),
    ...(input.discountCodes?.length ? { discountCodes: input.discountCodes } : {}),
    source: input.source,
    sample: false,
    status: input.status ?? "live",
    createdAt: now,
    updatedAt: now,
    views: 0,
  };
  state.listings.unshift(l);
  bump(state, now);
  return l;
}

export function applyUpdateListing(state: StoreState, l: Listing, patch: ListingPatch, now: string): Listing {
  const { geo, town, pod, ...rest } = patch;
  const prevCover = l.photos[0];
  Object.assign(l, rest);
  // photoKind describes the cover: drop it when the cover is gone or replaced without a new kind.
  if (!l.photos.length || (patch.photos && patch.photoKind === undefined && l.photos[0] !== prevCover)) delete l.photoKind;
  if (pod) l.pod = { ...l.pod, ...pod };
  if (town || geo) {
    l.town = town ?? l.town;
    Object.assign(l, placeListing(l, l.town, geo));
  }
  l.updatedAt = now;
  bump(state, now);
  return l;
}

export function applyDeleteListing(state: StoreState, id: string, now: string) {
  const i = state.listings.findIndex((l) => l.id === id);
  if (i < 0) throw new StoreError("not_found", "listing");
  state.listings.splice(i, 1);
  bump(state, now);
}

export function applyView(state: StoreState, id: string) {
  const l = getListingOrThrow(state, id);
  l.views += 1;
  // Views are not a "change" worth a sync round: no version bump.
}

/** Discount % for a code on a listing at a given date (0 when no code); throws invalid_code. */
export function discountFor(l: Listing, code: string | undefined, date: string): number {
  if (!code) return 0;
  const c = l.discountCodes?.find((d) => d.code === code);
  if (!c) throw new StoreError("invalid_code", "discountCode");
  if (c.offSeasonOnly) {
    const inWindow = RETURN_ALERTS.some((a) => a.town === l.town && date >= a.window.start && date <= a.window.end);
    if (!inWindow) throw new StoreError("invalid_code", "discountCode");
  }
  return c.pct;
}

export function applyCreateOrder(state: StoreState, input: OrderInput, now: string, id = newId("o")): Order {
  if (state.orders.length >= LIMITS.orders) throw new StoreError("limit_reached", "orders");
  const l = getListingOrThrow(state, input.listingId);
  if (l.kind !== "product" || l.status !== "live") throw new StoreError("bad_request", "listingId");
  if (l.deliveryZones && !l.deliveryZones.includes(input.method)) throw bad("method");
  if (typeof l.stockQty === "number" && l.stockQty < input.qty) throw new StoreError("out_of_stock", "qty");
  const pct = discountFor(l, input.discountCode, todayDubai(new Date(now)));
  const order: Order = {
    id,
    listingId: l.id,
    sellerId: l.sellerId,
    qty: input.qty,
    method: input.method,
    ...(input.buyerName ? { buyerName: input.buyerName } : {}),
    ...(input.buyerPhone ? { buyerPhone: input.buyerPhone } : {}),
    ...(input.area ? { area: input.area } : {}),
    ...(input.note ? { note: input.note } : {}),
    ...(input.discountCode ? { discountCode: input.discountCode } : {}),
    totalAED: productTotal(l.priceAED, input.qty, pct),
    status: "new",
    sample: false,
    createdAt: now,
    updatedAt: now,
  };
  if (typeof l.stockQty === "number") l.stockQty -= input.qty;
  state.orders.unshift(order);
  bump(state, now);
  return order;
}

export function seatsTaken(state: StoreState, listingId: string, date: string, sessionId?: string): number {
  return state.bookings
    .filter((b) => b.listingId === listingId && b.date === date && b.status !== "cancelled" && (sessionId ? b.sessionId === sessionId : true))
    .reduce((n, b) => n + b.groupSize, 0);
}

export function applyCreateBooking(state: StoreState, input: BookingInput, now: string, id = newId("b"), passCode = newPassCode()): Booking {
  if (state.bookings.length >= LIMITS.bookings) throw new StoreError("limit_reached", "bookings");
  const l = getListingOrThrow(state, input.listingId);
  if (l.kind !== "experience" || l.status !== "live") throw new StoreError("bad_request", "listingId");
  if (input.date < todayDubai(new Date(now))) throw bad("date");
  let cap = l.capacity;
  if (input.sessionId) {
    const s = l.sessions?.find((x) => x.id === input.sessionId);
    if (!s || s.date !== input.date) throw bad("sessionId");
    cap = s.capacity ?? cap;
  }
  if (typeof cap === "number" && seatsTaken(state, l.id, input.date, input.sessionId) + input.groupSize > cap) throw new StoreError("full", "groupSize");
  const pct = discountFor(l, input.discountCode, input.date);
  const booking: Booking = {
    id,
    listingId: l.id,
    sellerId: l.sellerId,
    date: input.date,
    ...(input.sessionId ? { sessionId: input.sessionId } : {}),
    groupSize: input.groupSize,
    vehicle: input.vehicle,
    ...(input.buyerName ? { buyerName: input.buyerName } : {}),
    ...(input.buyerPhone ? { buyerPhone: input.buyerPhone } : {}),
    ...(input.discountCode ? { discountCode: input.discountCode } : {}),
    totalAED: experienceTotal(l.priceAED, l.priceUnit, input.groupSize, pct),
    passCode,
    status: "new",
    sample: false,
    createdAt: now,
    updatedAt: now,
  };
  state.bookings.unshift(booking);
  bump(state, now);
  return booking;
}

export function applyOrderStatus(state: StoreState, id: string, status: OrderStatus, now: string): Order {
  const o = state.orders.find((x) => x.id === id);
  if (!o) throw new StoreError("not_found", "order");
  if (o.status === status) return o;
  const l = state.listings.find((x) => x.id === o.listingId);
  // Cancelling returns the stock; un-cancelling takes it again.
  if (l && typeof l.stockQty === "number") {
    if (status === "cancelled") l.stockQty += o.qty;
    else if (o.status === "cancelled") l.stockQty = Math.max(0, l.stockQty - o.qty);
  }
  o.status = status;
  o.updatedAt = now;
  bump(state, now);
  return o;
}

export function applyBookingStatus(state: StoreState, id: string, status: BookingStatus, now: string): Booking {
  const b = state.bookings.find((x) => x.id === id);
  if (!b) throw new StoreError("not_found", "booking");
  b.status = status;
  b.updatedAt = now;
  bump(state, now);
  return b;
}

export function passInfo(state: StoreState, code: string): PassInfo {
  const b = state.bookings.find((x) => x.passCode === code.toUpperCase());
  if (!b) throw new StoreError("not_found", "pass");
  const l = state.listings.find((x) => x.id === b.listingId);
  return {
    passCode: b.passCode,
    bookingId: b.id,
    listingId: b.listingId,
    listingTitle: l?.title ?? { en: "Listing removed", ar: "أزيلت القائمة" },
    sellerName: l?.sellerName ?? { en: "", ar: "" },
    town: l?.town ?? "liwa",
    date: b.date,
    groupSize: b.groupSize,
    status: b.status,
  };
}

/** Defensive check for loaded JSON (file or localStorage). */
export function isStoreState(v: unknown): v is StoreState {
  return (
    isRecord(v) &&
    typeof v.version === "number" &&
    Array.isArray(v.listings) &&
    Array.isArray(v.sellers) &&
    Array.isArray(v.orders) &&
    Array.isArray(v.bookings)
  );
}

export { BOOKING_STATUSES, ORDER_STATUSES };

/* --------------------------------------------------------------- impact */

const split = (): Split => ({ total: 0, sample: 0, live: 0 });
function add(s: Split, n: number, sample: boolean) {
  s.total += n;
  if (sample) s.sample += n;
  else s.live += n;
}

/**
 * Derived impact figures (never stored). Each Split says how much is sample
 * (seeded baseline + sample records) vs live (created by real users).
 */
export function computeImpact(state: StoreState, now = new Date().toISOString()): ImpactSnapshot {
  const listingById = new Map(state.listings.map((l) => [l.id, l]));
  const aed = split();
  aed.total += BASELINE.totalAEDRouted;
  aed.sample += BASELINE.totalAEDRouted;

  const monthly = new Map<string, Split>();
  for (const m of BASELINE.monthly) monthly.set(m.month, { total: m.aed, sample: m.aed, live: 0 });

  const perTown = new Map<TownId, { aed: Split; listings: number; sellers: Set<string> }>();
  for (const t of towns) perTown.set(t.id, { aed: split(), listings: 0, sellers: new Set() });
  for (const t of BASELINE.perTown) add(perTown.get(t.town)!.aed, t.aed, true);

  const orders = { count: split(), aed: split() };
  const bookings = { count: split(), aed: split(), visitors: split() };
  const codesRedeemed = split();
  const returnCodes = new Set(RETURN_ALERTS.map((a) => a.code));
  const feed: ActivityItem[] = [];

  const money = (rec: Order | Booking, type: "order" | "booking") => {
    const l = listingById.get(rec.listingId);
    if (rec.status !== "cancelled") {
      add(aed, rec.totalAED, rec.sample);
      const month = rec.createdAt.slice(0, 7);
      if (!monthly.has(month)) monthly.set(month, split());
      add(monthly.get(month)!, rec.totalAED, rec.sample);
      if (l) add(perTown.get(l.town)!.aed, rec.totalAED, rec.sample);
      if (rec.discountCode && returnCodes.has(rec.discountCode)) add(codesRedeemed, 1, rec.sample);
    }
    if (l) feed.push({ id: rec.id, type, at: rec.createdAt, town: l.town, listingId: l.id, title: l.title, kind: l.kind, amountAED: rec.totalAED, sample: rec.sample });
  };

  for (const o of state.orders) {
    if (o.status !== "cancelled") {
      add(orders.count, 1, o.sample);
      add(orders.aed, o.totalAED, o.sample);
    }
    money(o, "order");
  }
  for (const b of state.bookings) {
    if (b.status !== "cancelled") {
      add(bookings.count, 1, b.sample);
      add(bookings.aed, b.totalAED, b.sample);
      add(bookings.visitors, b.groupSize, b.sample);
    }
    money(b, "booking");
  }

  const total = split();
  const byKind: Record<ListingKind, Split> = { product: split(), experience: split() };
  const bySource: Record<ListingSource, number> = { seed: 0, voice: 0, hub: 0 };
  const byCategory = Object.fromEntries(LISTING_CATEGORIES.map((c) => [c, 0])) as Record<ListingCategory, number>;
  const activeSellerIds = new Map<string, boolean>();
  for (const l of state.listings) {
    if (l.status !== "live" || l.directory) continue;
    add(total, 1, l.sample);
    add(byKind[l.kind], 1, l.sample);
    bySource[l.source] += 1;
    byCategory[l.category] += 1;
    const pt = perTown.get(l.town)!;
    pt.listings += 1;
    pt.sellers.add(l.sellerId);
    activeSellerIds.set(l.sellerId, l.sample);
    if (!l.sample) feed.push({ id: `${l.id}:listed`, type: "listing", at: l.createdAt, town: l.town, listingId: l.id, title: l.title, kind: l.kind, sample: false });
  }
  // Sample listings join the feed too (most recent few), so it's never empty.
  for (const l of [...state.listings].filter((x) => x.sample).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)) {
    feed.push({ id: `${l.id}:listed`, type: "listing", at: l.createdAt, town: l.town, listingId: l.id, title: l.title, kind: l.kind, sample: true });
  }
  const activeSellers = split();
  for (const sample of activeSellerIds.values()) add(activeSellers, 1, sample);

  const townRows = [...perTown.entries()]
    .map(([town, v]) => ({ town, aed: v.aed, listings: v.listings, sellers: v.sellers.size }))
    .sort((a, b) => b.aed.total - a.aed.total);
  const allAed = townRows.reduce((s, r) => s + r.aed.total, 0) || 1;
  const beyondTopTwoShare = townRows.slice(2).reduce((s, r) => s + r.aed.total, 0) / allAed;

  return {
    generatedAt: now,
    version: state.version,
    aedRouted: aed,
    baselineAED: BASELINE.totalAEDRouted,
    monthly: [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, aed: v })),
    perTown: townRows,
    beyondTopTwoShare,
    listings: { total, byKind, bySource, byCategory },
    activeSellers,
    orders,
    bookings,
    offSeason: {
      returnRate: BASELINE.offSeasonReturnRate,
      returnRatePrev: BASELINE.offSeasonReturnRatePrev,
      series: BASELINE.returnRateSeries,
      codesRedeemed,
    },
    feed: feed.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20),
  };
}
