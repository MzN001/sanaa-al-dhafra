"use client";

import { MessageCircle } from "lucide-react";
import { formatPriceRange } from "@/lib/priceRange";
import { useT } from "@/lib/i18n";
import type { Listing } from "@/lib/store/types";

/**
 * Shown instead of the total for listings priced as a RANGE (made through the
 * WhatsApp bot): there is no exact total, the buyer agrees the final price
 * with the seller on WhatsApp.
 */
export function RangeNote({ listing }: { listing: Listing }) {
  const { locale, l } = useT();
  if (!listing.priceRange) return null;
  const range = formatPriceRange(locale, listing.priceRange);
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-sand-deep/60 px-5 py-4">
      <MessageCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-accent-ink" />
      <p className="text-[0.9375rem] text-ink-muted">
        <span className="tabular block font-display text-lg font-medium text-ink">{range}</span>
        {locale === "ar"
          ? `السعر النهائي يُتفق عليه مع ${l(listing.sellerName)} عبر واتساب.`
          : `Agree the final price with ${l(listing.sellerName)} on WhatsApp.`}
      </p>
    </div>
  );
}
