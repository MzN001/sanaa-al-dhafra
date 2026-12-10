/**
 * Listing editor form model: state shape, conversions to/from the store
 * (ListingInput / ListingPatch), client validation mirroring
 * lib/store/engine, and StoreError → form-field mapping.
 */

import { getStop, getTown } from "@/data/aldhafra";
import type { Geo, PriceUnit, StopId, TownId } from "@/data/aldhafra";
import { LIMITS, StoreError } from "@/lib/store/engine";
import type { DeliveryZone, DiscountCode, ExperienceSession, Listing, ListingCategory, ListingInput, ListingKind, ListingPatch, ListingStatus, Pod } from "@/lib/store/types";
import type { SellerType } from "./Onboarding";
import type { SellerStrings } from "./strings";

export type SessionRow = { id: string; date: string; time: string; capacity: string };
export type CodeRow = { key: string; code: string; pct: string; offSeasonOnly: boolean };
export type PinMode = { kind: "town" } | { kind: "stop" } | { kind: "custom"; geo: Geo };

export type ListingForm = {
  kind: ListingKind;
  category: ListingCategory;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  photos: string[];
  price: string;
  unit: PriceUnit;
  town: TownId;
  stop: StopId | "";
  pin: PinMode;
  stock: string;
  zones: DeliveryZone[];
  capacity: string;
  sessions: SessionRow[];
  sedanOk: boolean;
  pod: Pod;
  codes: CodeRow[];
  status: ListingStatus;
};

export type FormErrors = Partial<Record<"title" | "description" | "price" | "stock" | "capacity" | "zones" | "sessions" | "photos" | "codes" | "form", string>> & {
  /** Per-code-row messages keyed by row key. */
  codeRows?: Record<string, { code?: string; pct?: string }>;
};

let keySeq = 0;
export const rowKey = () => `r${Date.now().toString(36)}${(keySeq++).toString(36)}`;

const TYPE_DEFAULTS: Record<SellerType, { kind: ListingKind; category: ListingCategory }> = {
  shop: { kind: "product", category: "crafts-sadu" },
  cafe: { kind: "product", category: "home-food" },
  farm: { kind: "product", category: "honey-dates" },
  guide: { kind: "experience", category: "guided-tours" },
};

export function emptyForm(town: TownId, type: SellerType): ListingForm {
  const d = TYPE_DEFAULTS[type];
  return {
    kind: d.kind,
    category: d.category,
    titleEn: "",
    titleAr: "",
    descEn: "",
    descAr: "",
    photos: [],
    price: "",
    unit: d.kind === "product" ? "item" : "person",
    town,
    stop: "",
    pin: { kind: "town" },
    stock: "10",
    zones: ["festival-pickup"],
    capacity: "10",
    sessions: [],
    sedanOk: true,
    pod: { wheelchair: false, pavedPath: false, kidFriendly: false },
    codes: [],
    status: "live",
  };
}

export function formFromListing(l: Listing): ListingForm {
  const t = getTown(l.town);
  const pin: PinMode = l.stop ? { kind: "stop" } : l.geo.lat === t.geo.lat && l.geo.lng === t.geo.lng ? { kind: "town" } : { kind: "custom", geo: l.geo };
  return {
    kind: l.kind,
    category: l.category,
    titleEn: l.title.en,
    titleAr: l.title.ar,
    descEn: l.description.en,
    descAr: l.description.ar,
    photos: [...l.photos],
    price: String(l.priceAED),
    unit: l.priceUnit,
    town: l.town,
    stop: l.stop ?? "",
    pin,
    stock: String(l.stockQty ?? 0),
    zones: l.deliveryZones?.length ? [...l.deliveryZones] : ["festival-pickup"],
    capacity: String(l.capacity ?? 10),
    sessions: (l.sessions ?? []).map((s) => ({ id: s.id, date: s.date, time: s.time ?? "", capacity: s.capacity ? String(s.capacity) : "" })),
    sedanOk: l.sedanOk,
    pod: { ...l.pod },
    codes: (l.discountCodes ?? []).map((c) => ({ key: rowKey(), code: c.code, pct: String(c.pct), offSeasonOnly: c.offSeasonOnly })),
    status: l.status,
  };
}

const isInt = (s: string, min: number, max: number) => /^\d+$/.test(s.trim()) && Number(s) >= min && Number(s) <= max;
export const CODE_RE = /^[A-Z0-9]{3,16}$/;

export function validateForm(f: ListingForm, s: SellerStrings["editor"]): FormErrors {
  const e: FormErrors = {};
  const E = s.errors;
  if ((!f.titleEn.trim() && !f.titleAr.trim()) || f.titleEn.length > LIMITS.titleChars || f.titleAr.length > LIMITS.titleChars) e.title = E.title;
  if ((!f.descEn.trim() && !f.descAr.trim()) || f.descEn.length > LIMITS.descriptionChars || f.descAr.length > LIMITS.descriptionChars) e.description = E.description;
  if (!isInt(f.price, 0, LIMITS.priceMax)) e.price = E.price;
  if (f.kind === "product") {
    if (!isInt(f.stock, 0, 100_000)) e.stock = E.stock;
    if (!f.zones.length) e.zones = E.zones;
  } else {
    if (!isInt(f.capacity, 1, 500)) e.capacity = E.capacity;
    const badSession = f.sessions.some((r) => !/^\d{4}-\d{2}-\d{2}$/.test(r.date) || (r.capacity.trim() !== "" && !isInt(r.capacity, 1, 500)));
    if (badSession || f.sessions.length > LIMITS.sessionsMax) e.sessions = E.sessions;
  }
  const rows: NonNullable<FormErrors["codeRows"]> = {};
  const seen = new Set<string>();
  for (const c of f.codes) {
    const code = c.code.trim().toUpperCase();
    const r: { code?: string; pct?: string } = {};
    if (!CODE_RE.test(code)) r.code = s.codeInvalid;
    else if (seen.has(code)) r.code = s.codeDup;
    seen.add(code);
    if (!isInt(c.pct, 1, 90)) r.pct = s.pctInvalid;
    if (r.code || r.pct) rows[c.key] = r;
  }
  if (Object.keys(rows).length) {
    e.codeRows = rows;
    e.codes = E.codes;
  }
  if (f.codes.length > LIMITS.codesMax) e.codes = E.codes;
  return e;
}

export const hasErrors = (e: FormErrors) => Object.keys(e).some((k) => k !== "codeRows" && e[k as keyof FormErrors]);

function geoFor(f: ListingForm): Geo | undefined {
  if (f.pin.kind === "custom") return f.pin.geo;
  if (f.stop) return getStop(f.stop)?.geo;
  return undefined;
}

function codesOut(f: ListingForm): DiscountCode[] {
  return f.codes.map((c) => ({ code: c.code.trim().toUpperCase(), pct: Number(c.pct), offSeasonOnly: c.offSeasonOnly }));
}

function sessionsOut(f: ListingForm): ExperienceSession[] {
  return f.sessions.map((r, i) => ({
    id: r.id || `sess-${i + 1}`,
    date: r.date,
    ...(r.time ? { time: r.time } : {}),
    ...(r.capacity.trim() ? { capacity: Number(r.capacity) } : {}),
  }));
}

/** Fields shared by create and patch. */
function common(f: ListingForm) {
  const geo = geoFor(f);
  return {
    title: { en: f.titleEn.trim(), ar: f.titleAr.trim() },
    description: { en: f.descEn.trim(), ar: f.descAr.trim() },
    category: f.category,
    town: f.town,
    ...(f.stop ? { stop: f.stop } : {}),
    ...(geo ? { geo } : {}),
    priceAED: Number(f.price),
    priceUnit: f.unit,
    photos: f.photos,
    pod: f.pod,
    sedanOk: f.sedanOk,
    discountCodes: codesOut(f),
    status: f.status,
    ...(f.kind === "product"
      ? { stockQty: Number(f.stock), deliveryZones: f.zones }
      : { capacity: Number(f.capacity), sessions: sessionsOut(f) }),
  };
}

export function toInput(f: ListingForm): ListingInput {
  return { kind: f.kind, source: "hub", ...common(f) };
}

export function toPatch(f: ListingForm): ListingPatch {
  return common(f);
}

/** Map a thrown StoreError (code + field) to form errors. */
export function errorsFromStore(err: unknown, s: SellerStrings["editor"]): FormErrors {
  const E = s.errors;
  if (!(err instanceof StoreError)) return { form: E.generic };
  const f = err.field ?? "";
  if (err.code === "limit_reached") return { form: E.limit };
  if (err.code === "unauthorized" || err.code === "forbidden") return { form: E.unauthorized };
  if (err.code === "rate_limited") return { form: E.rateLimited };
  if (f === "storage") return { form: E.storage, photos: E.storage };
  if (f.startsWith("photos") || err.code === "too_large") return { photos: err.code === "too_large" ? E.photoTooLarge : E.photos };
  if (f.startsWith("title")) return { title: E.title };
  if (f.startsWith("description")) return { description: E.description };
  if (f.startsWith("price")) return { price: E.price };
  if (f === "stockQty") return { stock: E.stock };
  if (f === "capacity") return { capacity: E.capacity };
  if (f === "deliveryZones") return { zones: E.zones };
  if (f.startsWith("sessions")) return { sessions: E.sessions };
  if (f.startsWith("discountCodes")) return { codes: E.codes };
  return { form: E.generic };
}
