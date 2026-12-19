/** External link builders. All return absolute https URLs. */

import type { Geo } from "@/data/aldhafra";

/** Keep digits only; "+971 50 000 0101" → "971500000101". */
export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

/**
 * While true, WhatsApp/Book never open a real chat: the seeded hosts and their
 * numbers are invented, and a wa.me link could reach a stranger. Set to false
 * only once data/aldhafra.ts holds real, consenting hosts' numbers.
 */
export const DEMO_CONTACTS = true;

/**
 * Demo hand-off number (digits with country code, e.g. 9715XXXXXXXX), set as
 * NEXT_PUBLIC_DEMO_WHATSAPP. The seeded sellers are invented and carry the
 * fictional +971 50 000 0xxx numbers; when this is set, their WhatsApp buttons
 * open a REAL chat to this one number (the team's own phone) with the
 * prefilled message, instead of the "demo" sheet. Empty = demo sheet.
 */
export const DEMO_WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_DEMO_WHATSAPP ?? "").replace(/\D/g, "");

/** The seed's invented numbers: +971 50 000 0xxx. Never dial these. */
export function isFictionalNumber(phone: string): boolean {
  return /^9715000000\d{2}$/.test(normalizePhone(phone));
}

/** https://wa.me/<digits>?text=<message> */
export function whatsappUrl(phone: string, message?: string): string {
  const digits = isFictionalNumber(phone) && DEMO_WHATSAPP_NUMBER ? DEMO_WHATSAPP_NUMBER : normalizePhone(phone);
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Google Maps search URL for a point (optionally with a label). */
export function mapsUrl(geo: Geo, label?: string): string {
  const q = label ? `${label} @${geo.lat},${geo.lng}` : `${geo.lat},${geo.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/** Google Maps driving directions to a point. */
export function directionsUrl(geo: Geo): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${geo.lat},${geo.lng}&travelmode=driving`;
}

/** "+971 50 000 0101" display format for a UAE number. */
export function formatPhone(phone: string): string {
  const d = normalizePhone(phone);
  if (d.startsWith("971") && d.length === 12) return `+971 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  // UAE landline, e.g. 97128862088 → +971 2 886 2088
  if (d.startsWith("971") && d.length === 11) return `+971 ${d.slice(3, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  return `+${d}`;
}

/** Stored when a voice seller taps "Skip for now" on the phone step. */
export const NO_PHONE_PLACEHOLDER = "971000000000";

/**
 * Per-record rule: SAMPLE records (seeded/invented — every legacy Host, every
 * Listing with sample: true) always use the demo sheet while DEMO_CONTACTS is
 * on; REAL user-created listings (sample: false) open a real wa.me chat.
 */
export function isDemoContact(record: { sample?: boolean; whatsapp?: string }): boolean {
  // A seller who skipped the phone step is stored with this placeholder: never dial it.
  if (record.whatsapp === NO_PHONE_PLACEHOLDER) return true;
  if (record.sample === false) return false;
  // Sample record: a real chat only when a demo hand-off number is configured.
  if (DEMO_WHATSAPP_NUMBER && !!record.whatsapp && isFictionalNumber(record.whatsapp)) return false;
  return DEMO_CONTACTS;
}

/**
 * The Sanaa WhatsApp listing bot (docs/WHATSAPP.md). Meta's free test number:
 * it answers only the phone numbers registered with the project.
 */
export const SANAA_BOT_WHATSAPP = "15556566400";
/** Opens the bot chat with "hi" ready to send, which starts the listing questions. */
export const SANAA_BOT_URL = `https://wa.me/${SANAA_BOT_WHATSAPP}?text=hi`;
