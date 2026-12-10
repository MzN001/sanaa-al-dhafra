/**
 * Anonymized proof export — ONE pure serializer shared by
 *   - the server route  GET /api/store/export/?format=json|csv  (full store)
 *   - the client fallback (local / offline mode, the device's own store)
 *
 * No runtime imports (type-only), no "server-only", no "use client": it runs
 * in Node and in the browser (Web Crypto `crypto.subtle`, available in both),
 * and can be imported directly by a plain node script for checks.
 *
 * WHAT IS REMOVED
 *   - names: buyerName, seller names, listing titles & descriptions (free text
 *     written by real sellers may contain personal names), business names
 *   - contact: buyerPhone, whatsapp (listing + seller), seller keys / keyHash
 *   - free text: order notes, delivery areas, discount code strings
 *   - location detail: geo, map x/y, stop; only the TOWN is kept
 *   - photos, pass codes, session ids, exact timestamps (dates are day precision)
 * WHAT IS KEPT
 *   - pseudonymous ids: HMAC-SHA-256(salt, original id), first 16 hex chars.
 *     SALT IS PER EXPORT: a fresh random 256-bit salt is generated for every
 *     file and never written out, so ids link records WITHIN one file
 *     (listing → seller, order → listing) but cannot be matched across two
 *     exports or back to the live app.
 *   - enums and numbers: kind, category, town, price, source, status, method,
 *     vehicle, qty, group size, totals, views, and `sample: true|false`.
 */

import type { Booking, Listing, Order, SellerRecord, StoreState, TownId } from "@/lib/store/types";

export const EXPORT_APP_NAME = "Sanaa Al Dhafra (صناعة الظفرة)";
export const EXPORT_SCHEMA = "sanaa-anonymized-proof/1";

export type ExportFormat = "json" | "csv";

export type AnonSeller = { record_type: "seller"; id: string; town: TownId; type: string; registered_on: string; sample: boolean };
export type AnonListing = {
  record_type: "listing";
  id: string;
  seller_id: string;
  kind: string;
  category: string;
  town: TownId;
  price_aed: number;
  price_unit: string;
  source: string;
  status: string;
  created_on: string;
  views: number;
  sample: boolean;
};
export type AnonOrder = {
  record_type: "order";
  id: string;
  listing_id: string;
  seller_id: string;
  method: string;
  qty: number;
  total_aed: number;
  status: string;
  created_on: string;
  town: TownId | "";
  used_return_code: boolean;
  sample: boolean;
};
export type AnonBooking = {
  record_type: "booking";
  id: string;
  listing_id: string;
  seller_id: string;
  vehicle: string;
  group_size: number;
  total_aed: number;
  status: string;
  created_on: string;
  visit_on: string;
  town: TownId | "";
  used_return_code: boolean;
  sample: boolean;
};

type Count = { total: number; sample: number; live: number };

export type AnonExport = {
  header: {
    schema: string;
    app: string;
    generated_at: string;
    store_version: number;
    produced_by: "server" | "device";
    counts: { sellers: Count; listings: Count; orders: Count; bookings: Count };
    anonymisation: string[];
    sample_data_notice: string;
  };
  sellers: AnonSeller[];
  listings: AnonListing[];
  orders: AnonOrder[];
  bookings: AnonBooking[];
};

export const ANONYMISATION_RULES: readonly string[] = [
  "Personal names removed: buyer names, seller and business names, listing titles and descriptions are not exported (free text may contain names).",
  "Contact details removed: phone and WhatsApp numbers, seller keys and key hashes are not exported.",
  "Free text removed: order notes, delivery areas and discount code strings are not exported (only whether a public off-season return code was used).",
  "Location reduced to the town: no coordinates, map positions or stops.",
  "Ids are pseudonymous: HMAC-SHA-256 of the original id with a random salt generated for THIS export only and never stored; ids link records inside this file but cannot be matched across exports or to the app.",
  "Dates have day precision (YYYY-MM-DD, UTC); no times.",
  "Photos, digital pass codes and session ids are not exported.",
];

export const SAMPLE_NOTICE =
  "Records with sample=true are ILLUSTRATIVE DEMO DATA invented for this prototype (seeded listings, sellers, orders and bookings). They are NOT real transactions and must not be reported as results. Only sample=false records were created by real users of this deployment.";

/* ---------------------------------------------------------------- hashing */

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Returns a keyed pseudonymiser (fresh random salt per call unless one is given, for tests). */
export async function makePseudonymiser(saltBytes?: Uint8Array) {
  const c = globalThis.crypto;
  const salt = saltBytes ?? c.getRandomValues(new Uint8Array(32));
  const key = await c.subtle.importKey("raw", salt as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const cache = new Map<string, string>();
  const enc = new TextEncoder();
  return async (prefix: string, id: string): Promise<string> => {
    const k = `${prefix}:${id}`;
    const hit = cache.get(k);
    if (hit) return hit;
    const h = `${prefix}_${toHex(await c.subtle.sign("HMAC", key, enc.encode(k))).slice(0, 16)}`;
    cache.set(k, h);
    return h;
  };
}

const day = (iso: string | undefined): string => (typeof iso === "string" && /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10) : "");

function count<T extends { sample: boolean }>(list: T[]): Count {
  const sample = list.filter((x) => x.sample).length;
  return { total: list.length, sample, live: list.length - sample };
}

/* ------------------------------------------------------------- serializer */

export type BuildOptions = {
  producedBy: "server" | "device";
  /** Public off-season return codes (RETURN_ALERTS codes) — only a yes/no is exported. */
  returnCodes: readonly string[];
  now?: string;
  /** Tests only: fixed salt. */
  salt?: Uint8Array;
};

export async function buildAnonExport(state: StoreState, opts: BuildOptions): Promise<AnonExport> {
  const h = await makePseudonymiser(opts.salt);
  const listingById = new Map<string, Listing>(state.listings.map((l) => [l.id, l]));
  const codes = new Set(opts.returnCodes.map((c) => c.toUpperCase()));
  const used = (c: string | undefined) => !!c && codes.has(c.toUpperCase());

  const sellers: AnonSeller[] = [];
  for (const s of state.sellers as SellerRecord[]) {
    sellers.push({ record_type: "seller", id: await h("s", s.id), town: s.town, type: String(s.kind), registered_on: day(s.createdAt), sample: !!s.sample });
  }
  const listings: AnonListing[] = [];
  for (const l of state.listings) {
    listings.push({
      record_type: "listing",
      id: await h("l", l.id),
      seller_id: await h("s", l.sellerId),
      kind: l.kind,
      category: l.category,
      town: l.town,
      price_aed: Number(l.priceAED) || 0,
      price_unit: String(l.priceUnit),
      source: l.source,
      status: l.status,
      created_on: day(l.createdAt),
      views: Number(l.views) || 0,
      sample: !!l.sample,
    });
  }
  const orders: AnonOrder[] = [];
  for (const o of state.orders as Order[]) {
    orders.push({
      record_type: "order",
      id: await h("o", o.id),
      listing_id: await h("l", o.listingId),
      seller_id: await h("s", o.sellerId),
      method: o.method,
      qty: Number(o.qty) || 0,
      total_aed: Number(o.totalAED) || 0,
      status: o.status,
      created_on: day(o.createdAt),
      town: listingById.get(o.listingId)?.town ?? "",
      used_return_code: used(o.discountCode),
      sample: !!o.sample,
    });
  }
  const bookings: AnonBooking[] = [];
  for (const b of state.bookings as Booking[]) {
    bookings.push({
      record_type: "booking",
      id: await h("b", b.id),
      listing_id: await h("l", b.listingId),
      seller_id: await h("s", b.sellerId),
      vehicle: b.vehicle,
      group_size: Number(b.groupSize) || 0,
      total_aed: Number(b.totalAED) || 0,
      status: b.status,
      created_on: day(b.createdAt),
      visit_on: day(b.date),
      town: listingById.get(b.listingId)?.town ?? "",
      used_return_code: used(b.discountCode),
      sample: !!b.sample,
    });
  }

  return {
    header: {
      schema: EXPORT_SCHEMA,
      app: EXPORT_APP_NAME,
      generated_at: opts.now ?? new Date().toISOString(),
      store_version: state.version,
      produced_by: opts.producedBy,
      counts: { sellers: count(sellers), listings: count(listings), orders: count(orders), bookings: count(bookings) },
      anonymisation: [...ANONYMISATION_RULES],
      sample_data_notice: SAMPLE_NOTICE,
    },
    sellers,
    listings,
    orders,
    bookings,
  };
}

/* ------------------------------------------------------------------ text */

export function toJson(x: AnonExport): string {
  return JSON.stringify(x, null, 2);
}

/** RFC 4180 cell + spreadsheet-formula guard (leading = + - @ get a quote prefix). */
export function csvCell(v: unknown): string {
  let s = v === undefined || v === null ? "" : typeof v === "boolean" ? (v ? "true" : "false") : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const CSV_COLUMNS = [
  "record_type",
  "id",
  "sample",
  "seller_id",
  "listing_id",
  "type",
  "kind",
  "category",
  "town",
  "source",
  "status",
  "method",
  "vehicle",
  "qty",
  "group_size",
  "price_aed",
  "price_unit",
  "total_aed",
  "views",
  "used_return_code",
  "registered_on",
  "created_on",
  "visit_on",
] as const;

/**
 * One flat sheet (easiest in Excel: filter on `record_type` / `sample`).
 * The header block comes first as "# key,value" rows, then a blank line,
 * then the table. UTF-8 with BOM and CRLF so Excel opens Arabic correctly.
 */
export function toCsv(x: AnonExport): string {
  const rows: string[] = [];
  const meta = (k: string, v: unknown) => rows.push(`${csvCell(`# ${k}`)},${csvCell(v)}`);
  meta("schema", x.header.schema);
  meta("app", x.header.app);
  meta("generated_at", x.header.generated_at);
  meta("store_version", x.header.store_version);
  meta("produced_by", x.header.produced_by);
  for (const [k, c] of Object.entries(x.header.counts)) meta(`count_${k}`, `total ${c.total}; sample ${c.sample}; live ${c.live}`);
  x.header.anonymisation.forEach((r, i) => meta(`anonymisation_${i + 1}`, r));
  meta("sample_data_notice", x.header.sample_data_notice);
  rows.push("");
  rows.push(CSV_COLUMNS.join(","));
  const all: Array<Record<string, unknown>> = [...x.sellers, ...x.listings, ...x.orders, ...x.bookings];
  for (const r of all) rows.push(CSV_COLUMNS.map((c) => csvCell(r[c])).join(","));
  return `﻿${rows.join("\r\n")}\r\n`;
}

export function exportFilename(format: ExportFormat, generatedAt: string): string {
  return `sanaa-al-dhafra-anonymized-proof-${generatedAt.slice(0, 10)}.${format}`;
}

export function serialize(x: AnonExport, format: ExportFormat): { body: string; mime: string; filename: string } {
  return format === "csv"
    ? { body: toCsv(x), mime: "text/csv; charset=utf-8", filename: exportFilename("csv", x.header.generated_at) }
    : { body: toJson(x), mime: "application/json; charset=utf-8", filename: exportFilename("json", x.header.generated_at) };
}
