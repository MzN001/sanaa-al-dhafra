/**
 * POST /api/ai/copy-assist/ — request/response contract (types + pure
 * validation only; safe on server and client). Owned by the Pro Seller Hub.
 */

import { LISTING_CATEGORIES } from "@/lib/store/types";
import type { DeliveryZone, ListingCategory, ListingKind, TownId } from "@/lib/store/types";

export type CopyTone = "warm" | "simple" | "festive";
export type CopyMode = "write" | "improve" | "translate";
export type CopyLocale = "en" | "ar";
export type Pair = { en: string; ar: string };

export type CopyAssistRequest = {
  kind: ListingKind;
  category: ListingCategory;
  town: TownId;
  tone: CopyTone;
  mode: CopyMode;
  /** Language the seller wrote their notes / text in. */
  sourceLocale: CopyLocale;
  /** Free notes in the seller's own words (may be empty when improving/translating). */
  notes: string;
  /** What is currently in the form (either side may be empty). */
  title: Pair;
  description: Pair;
  /** Facts the copy may mention (from the form, never invented). */
  facts: {
    priceAED: number | null;
    priceUnit: string;
    sedanOk: boolean;
    pod: { wheelchair: boolean; pavedPath: boolean; kidFriendly: boolean };
    deliveryZones: DeliveryZone[];
    capacity: number | null;
  };
};

export type CopyAssistResponse = {
  title: Pair;
  description: Pair;
  /** One short, optional suggestion of a fact the seller could add (empty strings when none). */
  tip: Pair;
};

export const COPY_LIMITS = { notes: 1500, title: 90, description: 1500 } as const;

const TOWNS: readonly TownId[] = ["liwa", "madinat-zayed", "al-marfa", "ghayathi", "al-sila", "delma"];
const ZONES: readonly DeliveryZone[] = ["festival-pickup", "al-dhafra-delivery", "uae-wide"];

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function pair(v: unknown, max: number): Pair | null {
  if (!isObj(v)) return null;
  const en = typeof v.en === "string" ? v.en : "";
  const ar = typeof v.ar === "string" ? v.ar : "";
  if (en.length > max || ar.length > max) return null;
  return { en: en.trim(), ar: ar.trim() };
}

/** Hand validation of the request body. Returns null when anything is off. */
export function parseCopyRequest(body: unknown): CopyAssistRequest | null {
  if (!isObj(body)) return null;
  const { kind, category, town, tone, mode, sourceLocale, notes, title, description, facts } = body;
  if (kind !== "product" && kind !== "experience") return null;
  if (typeof category !== "string" || !(LISTING_CATEGORIES as readonly string[]).includes(category)) return null;
  if (typeof town !== "string" || !(TOWNS as readonly string[]).includes(town)) return null;
  if (tone !== "warm" && tone !== "simple" && tone !== "festive") return null;
  if (mode !== "write" && mode !== "improve" && mode !== "translate") return null;
  if (sourceLocale !== "en" && sourceLocale !== "ar") return null;
  if (typeof notes !== "string" || notes.length > COPY_LIMITS.notes) return null;
  const t = pair(title, COPY_LIMITS.title);
  const d = pair(description, COPY_LIMITS.description);
  if (!t || !d) return null;
  if (!isObj(facts) || !isObj(facts.pod)) return null;
  const price = facts.priceAED;
  if (price !== null && (typeof price !== "number" || !Number.isInteger(price) || price < 0 || price > 100_000)) return null;
  if (typeof facts.priceUnit !== "string" || facts.priceUnit.length > 20) return null;
  const cap = facts.capacity;
  if (cap !== null && (typeof cap !== "number" || !Number.isInteger(cap) || cap < 1 || cap > 500)) return null;
  if (!Array.isArray(facts.deliveryZones) || facts.deliveryZones.some((z) => !(ZONES as readonly unknown[]).includes(z))) return null;
  const pod = facts.pod;
  if (typeof facts.sedanOk !== "boolean" || typeof pod.wheelchair !== "boolean" || typeof pod.pavedPath !== "boolean" || typeof pod.kidFriendly !== "boolean") return null;
  // Something to work from.
  if (!notes.trim() && !t.en && !t.ar && !d.en && !d.ar) return null;
  return {
    kind,
    category: category as ListingCategory,
    town: town as TownId,
    tone,
    mode,
    sourceLocale,
    notes: notes.trim(),
    title: t,
    description: d,
    facts: {
      priceAED: price as number | null,
      priceUnit: facts.priceUnit,
      sedanOk: facts.sedanOk,
      pod: { wheelchair: pod.wheelchair, pavedPath: pod.pavedPath, kidFriendly: pod.kidFriendly },
      deliveryZones: facts.deliveryZones as DeliveryZone[],
      capacity: cap as number | null,
    },
  };
}

/** Validates a model output / server response. */
export function isCopyResponse(v: unknown): v is CopyAssistResponse {
  if (!isObj(v)) return false;
  const full = (p: unknown, max: number) => {
    const x = pair(p, max);
    return !!x && x.en.length > 0 && x.ar.length > 0;
  };
  return full(v.title, COPY_LIMITS.title) && full(v.description, COPY_LIMITS.description) && pair(v.tip, 240) !== null;
}
