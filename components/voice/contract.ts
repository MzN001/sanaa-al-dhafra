/**
 * POST /api/voice-to-listing/ — request/response contract (pure; safe on the
 * server and in the browser). No SDK, no secrets.
 */

import type { PriceUnit, StopId, TownId } from "@/data/aldhafra";
import type { Bilingual } from "@/lib/i18n";
import type { DeliveryZone, ListingCategory, ListingKind, Pod } from "@/lib/store/types";
import { LISTING_CATEGORIES } from "@/lib/store/types";

export const SPOKEN_LANGS = ["ar-AE", "en-US", "ur-PK", "hi-IN"] as const;
export type SpokenLang = (typeof SPOKEN_LANGS)[number];
export const isRtlLang = (l: SpokenLang) => l === "ar-AE" || l === "ur-PK";
export const htmlLang = (l: SpokenLang) => l.slice(0, 2);

/**
 * Placeholder contact used when the seller skips the WhatsApp number. It is
 * not a dialable UAE number (971 + nine zeros), so a wa.me link can never
 * reach a stranger. lib/links isDemoContact() should treat it as a demo
 * contact (requested shared change) so buyers get the demo sheet.
 */
export const VOICE_DEMO_WHATSAPP = "971000000000";

export const TOWN_IDS: readonly TownId[] = ["liwa", "madinat-zayed", "al-marfa", "ghayathi", "al-sila", "delma"] as const;
export const STOP_IDS: readonly StopId[] = ["mezairaa", "tal-moreb"] as const;
export const UNITS: readonly PriceUnit[] = ["person", "group", "vehicle", "workshop", "kg", "item", "box", "jar", "bottle"] as const;
export const PRODUCT_UNITS: readonly PriceUnit[] = ["item", "jar", "bottle", "box", "kg"] as const;
export const EXPERIENCE_UNITS: readonly PriceUnit[] = ["person", "group", "vehicle", "workshop"] as const;

export const TRANSCRIPT_MAX = 2000;
/** Typed descriptions shorter than this (after tidying) are not sent. */
export const TYPED_MIN = 8;

/** Language of a TYPED description: any Arabic-script letter → Arabic, otherwise English. */
export function detectTypedLang(text: string): SpokenLang {
  return /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/.test(text) ? "ar-AE" : "en-US";
}

export type MissingField = "town" | "price" | "whatsapp" | "sellerName";

export type VoiceRequest = {
  transcript: string;
  spokenLang: SpokenLang;
  uiLocale: "en" | "ar";
  hasPhoto: boolean;
};

export type VoiceDraft = {
  kind: ListingKind;
  kindReason: Bilingual;
  category: ListingCategory;
  title: Bilingual;
  description: Bilingual;
  sellerName: Bilingual | null;
  town: TownId | null;
  stop: StopId | null;
  priceAED: number | null;
  priceUnit: PriceUnit | null;
  stockQty: number | null;
  capacity: number | null;
  deliveryZones: DeliveryZone[];
  sedanOk: boolean;
  pod: Pod;
  /** Digits only (country code included) or null. */
  whatsapp: string | null;
  missing: MissingField[];
  /** 0–1. */
  confidence: number;
};

export type VoiceResponse = { draft: VoiceDraft; source: "ai" | "fallback" };

/* ------------------------------------------------------------ validation */

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const clean = (s: string) => s.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim();

function pair(v: unknown, max: number): Bilingual | null {
  if (!isObj(v) || typeof v.en !== "string" || typeof v.ar !== "string") return null;
  const en = clean(v.en).slice(0, max);
  const ar = clean(v.ar).slice(0, max);
  if (!en && !ar) return null;
  return { en: en || ar, ar: ar || en };
}

const oneOf = <T extends string>(v: unknown, list: readonly T[]): T | null =>
  typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : null;

const intIn = (v: unknown, min: number, max: number): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? Math.round(v) : null;

/** Normalise a spoken phone to digits (UAE mobile 05x → 9715x). Null when it does not look like a phone. */
export function normalizePhoneDigits(raw: string): string | null {
  let d = toLatinDigits(raw).replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 10 && d.startsWith("05")) d = `971${d.slice(1)}`;
  if (d.length === 9 && d.startsWith("5")) d = `971${d}`;
  if (d.length < 8 || d.length > 15) return null;
  return d;
}

/** Arabic-Indic / Persian / Devanagari digits → 0–9. */
export function toLatinDigits(s: string): string {
  return s
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x06f0))
    .replace(/[०-९]/g, (c) => String(c.charCodeAt(0) - 0x0966));
}

/**
 * Strictly validate + normalise a draft (model output on the server, response
 * body on the client). Returns null if anything essential is wrong.
 */
export function parseDraft(v: unknown): VoiceDraft | null {
  if (!isObj(v)) return null;
  const kind = oneOf(v.kind, ["product", "experience"] as const);
  const category = oneOf(v.category, LISTING_CATEGORIES);
  const title = pair(v.title, 90);
  const description = pair(v.description, 900);
  const kindReason = pair(v.kindReason, 200) ?? { en: "", ar: "" };
  if (!kind || !category || !title || !description) return null;

  const priceAED = intIn(v.priceAED, 0, 100_000);
  let priceUnit = oneOf(v.priceUnit, UNITS);
  if (priceAED !== null && !priceUnit) priceUnit = kind === "product" ? "item" : "person";

  const zones = Array.isArray(v.deliveryZones)
    ? v.deliveryZones.filter((z): z is DeliveryZone => z === "festival-pickup" || z === "al-dhafra-delivery" || z === "uae-wide")
    : [];
  const podIn = isObj(v.pod) ? v.pod : {};
  const whatsapp = typeof v.whatsapp === "string" && v.whatsapp.trim() ? normalizePhoneDigits(v.whatsapp) : null;
  const town = oneOf(v.town, TOWN_IDS);
  const stop = town === "liwa" ? oneOf(v.stop, STOP_IDS) : null;
  const sellerName = v.sellerName === null ? null : pair(v.sellerName, 80);

  const missing = new Set<MissingField>();
  if (Array.isArray(v.missing)) for (const m of v.missing) if (m === "town" || m === "price" || m === "whatsapp" || m === "sellerName") missing.add(m);
  // The fields themselves are the source of truth.
  if (!town) missing.add("town");
  else missing.delete("town");
  if (priceAED === null) missing.add("price");
  else missing.delete("price");
  if (!whatsapp) missing.add("whatsapp");
  else missing.delete("whatsapp");
  if (!sellerName) missing.add("sellerName");
  else missing.delete("sellerName");

  const conf = typeof v.confidence === "number" && Number.isFinite(v.confidence) ? Math.max(0, Math.min(1, v.confidence)) : 0.5;

  return {
    kind,
    kindReason,
    category,
    title,
    description,
    sellerName,
    town,
    stop,
    priceAED,
    priceUnit,
    stockQty: kind === "product" ? intIn(v.stockQty, 0, 10_000) : null,
    capacity: kind === "experience" ? intIn(v.capacity, 1, 60) : null,
    deliveryZones: kind === "product" ? (zones.length ? Array.from(new Set(zones)) : ["festival-pickup", "al-dhafra-delivery"]) : [],
    sedanOk: v.sedanOk !== false,
    pod: { wheelchair: podIn.wheelchair === true, pavedPath: podIn.pavedPath === true, kidFriendly: podIn.kidFriendly === true },
    whatsapp,
    missing: Array.from(missing),
    confidence: Math.round(conf * 100) / 100,
  };
}

export function parseVoiceRequest(body: unknown): VoiceRequest | null {
  if (!isObj(body)) return null;
  const { transcript, spokenLang, uiLocale, hasPhoto } = body;
  if (typeof transcript !== "string") return null;
  const t = transcript.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  if (t.length < 3 || t.length > TRANSCRIPT_MAX) return null;
  const lang = oneOf(spokenLang, SPOKEN_LANGS);
  if (!lang) return null;
  if (uiLocale !== "en" && uiLocale !== "ar") return null;
  return { transcript: t, spokenLang: lang, uiLocale, hasPhoto: hasPhoto === true };
}
