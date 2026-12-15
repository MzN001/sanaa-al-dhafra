import { visibleListings } from "@/lib/store/visibility";
import { preflight } from "@/lib/ai/http";
import { publicSeller } from "@/lib/store/engine";
import { handle, ok } from "@/lib/store/http";
import { authSeller, readState } from "@/lib/store/server";
import type { StoreSnapshot } from "@/lib/store/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/**
 * GET → StoreSnapshot { version, updatedAt, listings, sellers (public) }.
 * Listings: every LIVE listing, plus the caller's own paused/draft listings
 * when valid seller headers (X-Seller-Id, X-Seller-Key) are sent.
 */
export function GET(req: Request) {
  return handle(req, async () => {
    const s = await readState();
    let me: string | null = null;
    if (req.headers.get("x-seller-key")) {
      try {
        me = authSeller(s, req).id;
      } catch {
        me = null;
      }
    }
    const snap: StoreSnapshot = {
      version: s.version,
      updatedAt: s.updatedAt,
      listings: visibleListings(s.listings).filter((l) => l.status === "live" || (me !== null && l.sellerId === me)),
      sellers: s.sellers.map(publicSeller),
    };
    return ok(req, snap);
  });
}
