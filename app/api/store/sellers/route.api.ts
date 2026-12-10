import { preflight } from "@/lib/ai/http";
import { applyCreateSeller, publicSeller, validateSellerInput } from "@/lib/store/engine";
import { body, guardWrite, handle, ok } from "@/lib/store/http";
import { hashKey, mutate } from "@/lib/store/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function OPTIONS(req: Request) {
  return preflight(req);
}

/** POST SellerInput { name, town, whatsapp, kind, key } → 201 { seller (public), version }. The key itself is never stored. */
export function POST(req: Request) {
  return handle(req, async () => {
    guardWrite(req, "seller", 10);
    const input = validateSellerInput(await body(req));
    const res = await mutate((draft, now) => {
      const rec = applyCreateSeller(draft, input, hashKey(input.key), now);
      return { seller: publicSeller(rec), version: draft.version };
    });
    return ok(req, res, 201);
  });
}
