/**
 * Bridges between the store's Listing and the legacy `Host` shape that the
 * Explore map (RegionMap / HostList / HostCard) still renders. New screens
 * should use Listing + <ListingCard> directly.
 */
import type { Host } from "@/data/aldhafra";
import { getListingCategory } from "@/lib/store/categories";
import type { Listing } from "@/lib/store/types";

/** Listing → Host (legacy category, name = title). `since` = creation year. */
export function listingToHost(l: Listing): Host {
  return {
    id: l.id,
    name: l.title,
    description: l.description,
    category: getListingCategory(l.category).legacy,
    town: l.town,
    stop: l.stop,
    priceAED: l.priceAED,
    priceUnit: l.priceUnit,
    pod: l.pod,
    sedanOk: l.sedanOk,
    whatsapp: l.whatsapp,
    x: l.x,
    y: l.y,
    geo: l.geo,
    since: Number(l.createdAt.slice(0, 4)) || 2026,
    languages: ["ar", "en"],
    sample: l.sample,
  };
}
