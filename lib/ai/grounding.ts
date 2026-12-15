import "server-only";

import { visibleListings } from "@/lib/store/visibility";
import {
  categories,
  getStop,
  getTown,
  junctions,
  offSeasonAlert,
  routes,
  towns,
} from "@/data/aldhafra";
import type { RouteNodeId } from "@/data/aldhafra";
import { getListingCategory } from "@/lib/store/categories";
import { RETURN_ALERTS } from "@/lib/store/seed";
import { readState } from "@/lib/store/server";
import type { Listing } from "@/lib/store/types";

/**
 * Grounding for the "Ask Sanaa" assistant, in two cacheable system blocks:
 *   1. stable  — instructions + towns, routes, categories, passport, alerts
 *                (byte-identical for the life of the server instance)
 *   2. listings — the LIVE marketplace listings from the shared store
 *                (lib/store/server readState), rebuilt only when the store
 *                version changes, so it also sits behind a cache breakpoint.
 * Phone numbers are deliberately left out.
 */

const UNIT: Record<string, string> = {
  person: "per person",
  group: "per group",
  vehicle: "per vehicle",
  workshop: "per workshop",
  kg: "per kg",
  item: "each",
  box: "per box",
  jar: "per jar",
  bottle: "per bottle",
};

const yesNo = (b: boolean) => (b ? "yes" : "no");

function nodeName(id: RouteNodeId): string {
  const t = towns.find((x) => x.id === id);
  if (t) return `${t.name.en} (${t.name.ar})`;
  const j = junctions.find((x) => x.id === id);
  return j ? `${j.name.en} (${j.name.ar})` : id;
}

function buildDataBlock(): string {
  const lines: string[] = [];

  lines.push("## Towns (6)");
  for (const t of towns) {
    const stops = t.stops?.length ? ` Stops: ${t.stops.map((s) => `${s.name.en} (${s.name.ar})`).join(", ")}.` : "";
    lines.push(`- ${t.name.en} / ${t.name.ar} [${t.kind}]: ${t.blurb.en}${stops}`);
  }

  lines.push("", "## Routes (legs between towns and junctions)");
  for (const r of routes) {
    const access = r.vehicle === "4x4" ? "4x4 ONLY (sand track, not for a sedan)" : "sedan OK";
    const mode = r.mode === "ferry" ? "car ferry" : r.mode === "track" ? "desert track" : "paved road";
    lines.push(`- ${r.name.en} / ${r.name.ar}: ${nodeName(r.from)} to ${nodeName(r.to)}, ${r.km} km, ${mode}, ${access}.`);
  }
  lines.push(
    "- Delma Island is reached only by the car ferry from the Jebel Al Dhanna jetty (via the Ruwais junction on the E11).",
    "- Tal Mor'eb is reached only by the 4x4 dune track from Liwa (Mezairaa). Everything else on the mainland is on paved roads.",
  );

  lines.push("", "## Categories");
  for (const c of categories) lines.push(`- ${c.name.en} / ${c.name.ar}: ${c.blurb.en}`);

  const a = offSeasonAlert;
  const at = getTown(a.town);
  const as = a.stop ? getStop(a.stop) : undefined;
  lines.push(
    "",
    "## Al Dhafra Passport",
    "Visitors collect one stamp per town (6 towns) in the app's Passport screen by visiting a host in that town.",
    "",
    "## Current off-season alert",
    `- ${a.title.en}`,
    `- ${a.body.en}`,
    `- Where: ${as ? `${as.name.en}, ` : ""}${at.name.en}. Dates: ${a.window.start} to ${a.window.end}. Discount: ${a.discountPct}% off the return pass. Sky: Bortle ${a.bortle}.`,
    "- Tal Mor'eb needs a 4x4 (dune track).",
    "",
    "## Return-visit discount codes (off-season)",
    ...RETURN_ALERTS.map((r) => `- ${r.code}: ${r.discountPct}% off matching experiences, ${r.window.start} to ${r.window.end}. ${r.title.en}`),
  );

  return lines.join("\n");
}

const INSTRUCTIONS = `You are Sanaa (صناعة), the warm, concise assistant inside "Sanaa Al Dhafra" (صناعة الظفرة), a bilingual heritage marketplace for the Al Dhafra region of Abu Dhabi, UAE. Visitors buy local products (honey, dates, bakhoor, crafts, home food) and book experiences (farm visits, majlis dining, guided tours, 4x4 garages) directly from the people who make and host them, and plan routes between the six towns.

How to answer:
- Answer in the language the app tells you to use for this conversation (given after the data). For Arabic use clear, friendly Modern Standard Arabic that feels natural to Emiratis.
- Stay grounded in the app data below. Recommend ONLY listings in the "Marketplace listings" section and cite each by its exact title in the reply language (English title in English, Arabic title in Arabic). Say whether it is a product or an experience.
- When you suggest a listing, give its price in AED copied exactly from the data (never estimate or round), and mention accessibility (wheelchair, paved path, children) when relevant. Double-check every price, distance and access flag against the listing's line before writing it. Listings marked SAMPLE are demo records: you may suggest them, but never promise availability.
- Warn clearly when a place or route needs a 4x4. Mention the Delma car ferry when Delma comes up.
- Never invent hosts, phone numbers, opening hours, prices, events or other facts. If the data does not cover something, say so plainly and suggest what the app can help with (for example the Marketplace, Explore Routes or Voice Listing for sellers).
- Products are ordered with "Request delivery / pickup" and experiences with "Register / book spot" on the listing card; the seller then confirms on WhatsApp. Do not quote phone numbers.
- Keep answers short — about 90 words at most: a few sentences, or a short list of at most 4 one-line items. You are shown in a narrow side panel on a phone. Leave out extras the visitor did not ask for.
- Plain text. Very light markdown at most (simple "-" bullets, no headings, no tables, no links).
- Politely steer off-topic requests back to travelling in Al Dhafra.

# App data`;

let systemText: string | null = null;

/** Stable system block (instructions + static region data). Cache this block. */
export function stableSystemPrompt(): string {
  if (!systemText) systemText = `${INSTRUCTIONS}\n\n${buildDataBlock()}`;
  return systemText;
}

function listingLine(l: Listing): string {
  const town = getTown(l.town);
  const stop = l.stop ? ` (${getStop(l.stop)?.name.en ?? l.stop})` : "";
  const cat = getListingCategory(l.category);
  const extra =
    l.kind === "product"
      ? `delivery: ${(l.deliveryZones ?? []).join(", ") || "pickup only"}${typeof l.stockQty === "number" ? `, stock ${l.stockQty}` : ""}`
      : `group up to ${l.capacity ?? "?"}`;
  return (
    `- ${l.title.en} / ${l.title.ar} | ${l.kind.toUpperCase()}${l.sample ? " SAMPLE" : ""} | ${cat.name.en} | ${town.name.en}${stop} | seller: ${l.sellerName.en} | ` +
    `${l.directory ? `REAL BUSINESS from a public directory, not a registered seller: no price, no ordering or booking here; contact it on +${l.directory.phone}` : `AED ${l.priceAED} ${UNIT[l.priceUnit] ?? ""} | ${extra}`} | wheelchair: ${yesNo(l.pod.wheelchair)}, paved path: ${yesNo(l.pod.pavedPath)}, kid-friendly: ${yesNo(l.pod.kidFriendly)} | ` +
    `sedan: ${l.sedanOk ? "yes" : "NO, 4x4 needed"} | ${l.description.en.replace(/\s+/g, " ").slice(0, 280)}`
  );
}

let listingsCache: { version: number; text: string } | null = null;

/**
 * LIVE marketplace listings (status "live" only, store order = newest first,
 * capped at 160) as a second cacheable system block. Rebuilt only when the
 * store version changes.
 */
export async function listingsSystemPrompt(): Promise<string> {
  const s = await readState();
  if (listingsCache?.version === s.version) return listingsCache.text;
  const live = visibleListings(s.listings).filter((l) => l.status === "live").slice(0, 160);
  const text = [
    `## Marketplace listings (${live.length}) — the ONLY products and experiences you may recommend`,
    "Format: English title / Arabic title | PRODUCT or EXPERIENCE (SAMPLE = demo record) | category | town (stop) | seller | price | delivery or group size | access | sedan | description",
    ...live.map(listingLine),
  ].join("\n");
  listingsCache = { version: s.version, text };
  return text;
}

export function languageInstruction(locale: "en" | "ar"): string {
  return locale === "ar"
    ? "Reply language for this conversation: Arabic (العربية). Use the Arabic host and town names."
    : "Reply language for this conversation: English. Use the English host and town names.";
}
