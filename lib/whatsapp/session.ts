import "server-only";

import { redis, redisConfigured } from "@/lib/store/redis";
import type { DeliveryZone, ListingCategory, ListingKind, PriceRange, TownId } from "@/lib/store/types";

/**
 * One seller's in-progress WhatsApp listing, keyed by their number.
 * Kept in Upstash Redis for 24 hours (memory only when Redis is not set up,
 * e.g. local development).
 */

export type Lang = "ar" | "en";

export type Step =
  | "lang"
  | "kind"
  | "category"
  | "categoryOther"
  | "town"
  | "townOther"
  | "price"
  | "delivery"
  | "name"
  | "nameType"
  | "extra"
  | "photo"
  | "preview"
  | "deleteConfirm"
  | "done";

export type Session = {
  step: Step;
  lang: Lang;
  /** WhatsApp profile name, offered at the name step. */
  profileName?: string;
  kind?: ListingKind;
  category?: ListingCategory;
  /** What the seller typed after "Other" (becomes the listing title). */
  customCategory?: string;
  town?: TownId;
  /** A place the seller typed after "Other". */
  customPlace?: string;
  range?: PriceRange;
  zones?: DeliveryZone[];
  sedanOk?: boolean;
  name?: string;
  extra?: string;
  /** Stored photo URLs ("/api/store/photos/<id>/"). */
  photos: string[];
  /** Set once published, so a repeat "Publish" tap doesn't create a duplicate. */
  listingId?: string;
  updatedAt: number;
};

const TTL_SECONDS = 24 * 60 * 60;
const key = (phone: string) => `sanaa:wa:session:${phone}`;

const g = globalThis as typeof globalThis & { __sanaaWa?: { sessions: Map<string, Session>; seen: Map<string, number> } };
const mem = (g.__sanaaWa ??= { sessions: new Map(), seen: new Map() });

export function newSession(profileName?: string): Session {
  return { step: "lang", lang: "ar", profileName, photos: [], updatedAt: Date.now() };
}

export async function loadSession(phone: string): Promise<Session | null> {
  if (!redisConfigured()) {
    const s = mem.sessions.get(phone);
    return s && Date.now() - s.updatedAt < TTL_SECONDS * 1000 ? s : null;
  }
  const raw = await redis<string | null>(["GET", key(phone)]);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Session;
  } catch {
    return null;
  }
}

export async function saveSession(phone: string, s: Session): Promise<void> {
  s.updatedAt = Date.now();
  if (!redisConfigured()) {
    mem.sessions.set(phone, s);
    return;
  }
  await redis(["SET", key(phone), JSON.stringify(s), "EX", TTL_SECONDS]);
}

/**
 * Meta can deliver the same message more than once. Returns true the first
 * time a message id is seen, false for repeats.
 */
export async function firstDelivery(messageId: string): Promise<boolean> {
  if (!redisConfigured()) {
    if (mem.seen.has(messageId)) return false;
    mem.seen.set(messageId, Date.now());
    if (mem.seen.size > 5000) mem.seen.clear();
    return true;
  }
  const ok = await redis<string | null>(["SET", `sanaa:wa:seen:${messageId}`, "1", "NX", "EX", TTL_SECONDS]);
  return ok === "OK";
}
