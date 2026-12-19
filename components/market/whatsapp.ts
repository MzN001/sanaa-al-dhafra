/**
 * WhatsApp helpers for listings (pure; safe anywhere).
 *
 *   whatsappShareMessage(listing, "en", { url })   catalogue-style message to share a listing
 *   whatsappHandoff(listing, message)              → { kind: "real", url } | { kind: "demo" }
 *
 * SAMPLE listings (sample: true) have invented numbers: never open a real
 * chat for them — show <DemoContactSheet> instead (kind "demo"). REAL
 * listings created by users open wa.me to the seller's own number.
 */

import { formatPriceRange } from "@/lib/priceRange";
import { getStop, getTown } from "@/data/aldhafra";
import { formatAED, translate } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { isDemoContact, whatsappUrl } from "@/lib/links";
import { getListingCategory } from "@/lib/store/categories";
import type { Booking, Listing, Order } from "@/lib/store/types";

export type Handoff = { kind: "real"; url: string } | { kind: "demo"; message: string };

export function whatsappHandoff(listing: Pick<Listing, "sample" | "whatsapp">, message: string): Handoff {
  if (isDemoContact(listing)) return { kind: "demo", message };
  return { kind: "real", url: whatsappUrl(listing.whatsapp, message) };
}

const pick = (l: Locale, b: { en: string; ar: string }) => b[l] ?? b.en;

/**
 * WhatsApp-catalogue-style message (WhatsApp formatting: *bold*, _italic_):
 *
 *   *Liwa Sidr Honey, 500 g jar*
 *   Honey & Dates · Liwa
 *   AED 120 per jar
 *
 *   Single-season Sidr honey from …
 *
 *   ✓ Festival pickup · Al Dhafra delivery · UAE-wide delivery
 *   ✓ Sedan safe · Wheelchair accessible
 *   Seller: Al Hamra Sidr Honey Farm
 *   https://…/marketplace/?l=…
 *
 *   _Sanaa Al Dhafra · صناعة الظفرة_
 */
export function whatsappShareMessage(listing: Listing, locale: Locale, opts: { url?: string } = {}): string {
  const t = (k: Parameters<typeof translate>[1], v?: Record<string, string | number>) => translate(locale, k, v);
  const cat = getListingCategory(listing.category);
  const town = getTown(listing.town);
  const stop = listing.stop ? getStop(listing.stop) : undefined;
  const place = stop ? `${pick(locale, stop.name)}, ${pick(locale, town.name)}` : pick(locale, town.name);
  const price = `${formatAED(locale, listing.priceAED)} ${t(`common.per.${listing.priceUnit}`)}`;
  const desc = pick(locale, listing.description);
  const short = desc.length > 220 ? `${desc.slice(0, 217).trimEnd()}…` : desc;

  const facts: string[] = [];
  if (listing.kind === "product" && listing.deliveryZones?.length) {
    facts.push(listing.deliveryZones.map((z) => t(`market.zones.${z}`)).join(" · "));
  }
  const access = [listing.sedanOk ? t("market.sedanSafe") : t("market.only4x4")];
  if (listing.pod.wheelchair) access.push(t("pod.wheelchairLong"));
  if (listing.pod.kidFriendly) access.push(t("pod.kidFriendly"));
  facts.push(access.join(" · "));

  const lines = [
    `*${pick(locale, listing.title)}*`,
    `${pick(locale, cat.name)} · ${place}`,
    `${price}${listing.rating ? ` · ★ ${listing.rating.toFixed(1)}` : ""}`,
    "",
    short,
    "",
    ...facts.map((f) => `✓ ${f}`),
    `${locale === "ar" ? "البائع" : "Seller"}: ${pick(locale, listing.sellerName)}`,
    ...(opts.url ? [opts.url] : []),
    "",
    "_Sanaa Al Dhafra · صناعة الظفرة_",
  ];
  return lines.join("\n");
}

/** Message a visitor sends the seller after requesting delivery / pickup. */
export function whatsappOrderMessage(listing: Listing, order: Pick<Order, "qty" | "method" | "totalAED" | "id">, locale: Locale): string {
  const t = (k: Parameters<typeof translate>[1]) => translate(locale, k);
  return locale === "ar"
    ? `مرحبًا ${pick(locale, listing.sellerName)}، طلبت عبر صناعة الظفرة:\n*${pick(locale, listing.title)}* × ${order.qty}\n${t(`market.zones.${order.method}`)} · ${listing.priceRange ? formatPriceRange(locale, listing.priceRange) : formatAED(locale, order.totalAED)}\nرقم الطلب: ${order.id}`
    : `Hello ${pick(locale, listing.sellerName)}, I ordered on Sanaa Al Dhafra:\n*${pick(locale, listing.title)}* × ${order.qty}\n${t(`market.zones.${order.method}`)} · ${listing.priceRange ? formatPriceRange(locale, listing.priceRange) : formatAED(locale, order.totalAED)}\nOrder: ${order.id}`;
}

/** Message a visitor sends the seller after booking a spot. */
export function whatsappBookingMessage(listing: Listing, booking: Pick<Booking, "date" | "groupSize" | "passCode" | "totalAED">, locale: Locale): string {
  return locale === "ar"
    ? `مرحبًا ${pick(locale, listing.sellerName)}، حجزت عبر صناعة الظفرة:\n*${pick(locale, listing.title)}*\n${booking.date} · ${booking.groupSize} أشخاص · ${listing.priceRange ? formatPriceRange(locale, listing.priceRange) : formatAED(locale, booking.totalAED)}\nرمز التذكرة: ${booking.passCode}`
    : `Hello ${pick(locale, listing.sellerName)}, I booked on Sanaa Al Dhafra:\n*${pick(locale, listing.title)}*\n${booking.date} · ${booking.groupSize} people · ${listing.priceRange ? formatPriceRange(locale, listing.priceRange) : formatAED(locale, booking.totalAED)}\nPass: ${booking.passCode}`;
}

/** Absolute URL of a listing in the marketplace (for QR codes and shares). */
export function listingUrl(listingId: string, origin?: string): string {
  const o = origin ?? (typeof window !== "undefined" ? window.location.origin : "https://sanaa-aldhafra.example");
  return `${o}/marketplace/?l=${encodeURIComponent(listingId)}`;
}
