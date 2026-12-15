/**
 * Public directory entries: real businesses listed from public sources.
 * They never go through ordering/booking; the only action is to contact the
 * business on the number it publishes itself.
 */
import { whatsappUrl } from "@/lib/links";
import type { Listing } from "@/lib/store/types";

export type DirectoryContact = { kind: "whatsapp" | "call"; href: string };

export function directoryContact(l: Pick<Listing, "directory" | "title">, locale: "en" | "ar"): DirectoryContact | null {
  const d = l.directory;
  if (!d) return null;
  if (d.whatsapp) {
    const name = l.title[locale] || l.title.en;
    const message =
      locale === "ar"
        ? `مرحبًا ${name}، وجدتكم عبر دليل صناعة الظفرة وأودّ الاستفسار عن خدماتكم وأوقات العمل.`
        : `Hello ${name}, I found you on the Sanaa Al Dhafra directory and would like to ask about your services and opening hours.`;
    return { kind: "whatsapp", href: whatsappUrl(d.phone, message) };
  }
  return { kind: "call", href: `tel:+${d.phone}` };
}

/** Open the business's own contact channel (used where a button, not a link, triggers it). */
export function openDirectoryContact(l: Pick<Listing, "directory" | "title">, locale: "en" | "ar"): void {
  const c = directoryContact(l, locale);
  if (!c || typeof window === "undefined") return;
  if (c.kind === "whatsapp") window.open(c.href, "_blank", "noopener,noreferrer");
  else window.location.href = c.href;
}
