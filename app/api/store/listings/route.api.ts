import { preflight } from "@/lib/ai/http";
import { visibleListings } from "@/lib/store/visibility";
import { applyCreateListing, filterListings, StoreError, validateListingInput } from "@/lib/store/engine";
import { body, guardWrite, handle, ok } from "@/lib/store/http";
import { authSeller, ingestPhotos, mutate, readState } from "@/lib/store/server";
import type { ListingFilter } from "@/lib/store/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * GET ?kind=&category=&town=&sellerId=&status=live|paused|draft|any&q=&vehicle=sedan&includeSample=0&sort=
 *   → { listings: Listing[], version }
 */
export function GET(req: Request) {
  return handle(req, async () => {
    const sp = new URL(req.url).searchParams;
    const f: ListingFilter = {
      kind: (sp.get("kind") as ListingFilter["kind"]) || undefined,
      category: (sp.get("category") as ListingFilter["category"]) || undefined,
      town: (sp.get("town") as ListingFilter["town"]) || undefined,
      sellerId: sp.get("sellerId") || undefined,
      status: (sp.get("status") as ListingFilter["status"]) || undefined,
      query: sp.get("q")?.slice(0, 100) || undefined,
      vehicle: sp.get("vehicle") === "sedan" ? "sedan" : undefined,
      includeSample: sp.get("includeSample") === "0" ? false : undefined,
      sort: (sp.get("sort") as ListingFilter["sort"]) || undefined,
    };
    const s = await readState();
    // Paused/draft listings are private: only the owning seller (headers) may list them.
    if (f.status && f.status !== "live") f.sellerId = authSeller(s, req).id;
    return ok(req, { listings: filterListings(visibleListings(s.listings), f), version: s.version });
  });
}

/** POST (headers X-Seller-Id, X-Seller-Key) ListingInput → 201 { listing, version } */
export function POST(req: Request) {
  return handle(req, async () => {
    guardWrite(req, "listing", 30);
    const input = validateListingInput(await body(req, 7_000_000));
    const photos = await ingestPhotos(input.photos);
    const res = await mutate((draft, now) => {
      const seller = authSeller(draft, req);
      if (!seller) throw new StoreError("unauthorized");
      const listing = applyCreateListing(draft, seller, { ...input, photos }, now);
      return { listing, version: draft.version };
    });
    return ok(req, res, 201);
  });
}
