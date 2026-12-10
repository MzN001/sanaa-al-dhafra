/**
 * Request/response shapes shared by the AI route handlers and the client.
 * Types and constants only — safe to import anywhere (no secrets, no SDK).
 */

export type AiLocale = "en" | "ar";

export type AskMessage = { role: "user" | "assistant"; content: string };
export type AskRequest = { messages: AskMessage[]; locale: AiLocale };

export const ASK_MAX_MESSAGES = 20;
export const ASK_MAX_CHARS = 2000;

export type StorefrontRequest = {
  category: "food" | "farms" | "crafts" | "garages" | "guides";
  town: "liwa" | "madinat-zayed" | "al-marfa" | "ghayathi" | "al-sila" | "delma";
  /** Business name exactly as the owner typed it. */
  name: string;
  priceAED: number | null;
  pod: { wheelchair: boolean; pavedPath: boolean; kidFriendly: boolean };
  /** The owner's story (dictated or typed). Empty string when none. */
  story: string;
  /** Language the story was told in. */
  storyLang: AiLocale;
};

export type BilingualText = { en: string; ar: string };
export type StorefrontCopy = { name: BilingualText; tagline: BilingualText; description: BilingualText };

export const STORY_MAX_CHARS = 1500;
export const NAME_MAX_CHARS = 60;

/** Validate a storefront copy object (used on the server for model output, and on the client for the response). */
export function isStorefrontCopy(v: unknown): v is StorefrontCopy {
  const pair = (p: unknown, max: number) =>
    typeof p === "object" &&
    p !== null &&
    typeof (p as BilingualText).en === "string" &&
    typeof (p as BilingualText).ar === "string" &&
    (p as BilingualText).en.trim().length > 0 &&
    (p as BilingualText).ar.trim().length > 0 &&
    (p as BilingualText).en.length <= max &&
    (p as BilingualText).ar.length <= max;
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return pair(o.name, 120) && pair(o.tagline, 160) && pair(o.description, 900);
}
