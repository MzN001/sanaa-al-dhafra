/**
 * Public directory entries: real businesses listed from public sources.
 * They never go through ordering/booking; the only actions are to call the
 * number the business publishes and, when it publishes a WhatsApp number
 * itself, to message it there.
 */
import { whatsappUrl } from "@/lib/links";
import type { Listing } from "@/lib/store/types";

type L = Pick<Listing, "directory" | "title">;

export function directoryCallHref(l: L): string | null {
  return l.directory ? `tel:+${l.directory.phone}` : null;
}

/** wa.me link with a ready-made message, or null when no WhatsApp number is confirmed. */
export function directoryWhatsappHref(l: L, locale: "en" | "ar"): string | null {
  const d = l.directory;
  if (!d || typeof d.whatsapp !== "string" || !d.whatsapp) return null; // older stored records held a boolean here
  const name = l.title[locale] || l.title.en;
  const message =
    locale === "ar"
      ? `مرحبًا ${name}، وجدتكم عبر دليل صناعة الظفرة وأودّ الاستفسار عن خدماتكم وأوقات العمل.`
      : `Hello ${name}, I found you on the Sanaa Al Dhafra directory and would like to ask about your services and opening hours.`;
  return whatsappUrl(d.whatsapp, message);
}

/** Primary action where a single button triggers it: call the business. */
export function openDirectoryContact(l: L): void {
  const href = directoryCallHref(l);
  if (href && typeof window !== "undefined") window.location.href = href;
}
