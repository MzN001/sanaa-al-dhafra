import { preflight } from "@/lib/ai/http";
import { applyDeleteListing, applyUpdateListing, getListingOrThrow, StoreError, validateListingPatch } from "@/lib/store/engine";
import { body, guardWrite, handle, ok } from "@/lib/store/http";
import type { IdParams } from "@/lib/store/http";
import { authSeller, dropPhotos, ingestPhotos, mutate, readState } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** GET → { listing } */
export function GET(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    const { id } = await params;
    return ok(req, { listing: getListingOrThrow(await readState(), id) });
  });
}

/** PATCH (seller headers) ListingPatch → { listing, version }. Use { status } to pause / go live. */
export function PATCH(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    guardWrite(req, "listing", 60);
    const { id } = await params;
    const patch = validateListingPatch(await body(req, 7_000_000));
    if (patch.photos) patch.photos = await ingestPhotos(patch.photos);
    let removed: string[] = [];
    const res = await mutate((draft, now) => {
      const seller = authSeller(draft, req);
      const l = getListingOrThrow(draft, id);
      if (l.sellerId !== seller.id) throw new StoreError("forbidden");
      if (patch.photos) removed = l.photos.filter((p) => !patch.photos!.includes(p));
      const listing = applyUpdateListing(draft, l, patch, now);
      return { listing, version: draft.version };
    });
    if (removed.length) await dropPhotos(removed);
    return ok(req, res);
  });
}

/** DELETE (seller headers) → { ok: true, version } */
export function DELETE(req: Request, { params }: IdParams) {
  return handle(req, async () => {
    guardWrite(req, "listing", 60);
    const { id } = await params;
    let photos: string[] = [];
    const res = await mutate((draft, now) => {
      const seller = authSeller(draft, req);
      const l = getListingOrThrow(draft, id);
      if (l.sellerId !== seller.id) throw new StoreError("forbidden");
      photos = l.photos;
      applyDeleteListing(draft, id, now);
      return { ok: true, version: draft.version };
    });
    await dropPhotos(photos);
    return ok(req, res);
  });
}
