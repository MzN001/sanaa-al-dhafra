import { getCategory, getTown } from "@/data/aldhafra";
import { AI_MODEL, FALLBACK_BETA, getAnthropic, isAiConfigured } from "@/lib/ai/client";
import { isStorefrontCopy, NAME_MAX_CHARS, STORY_MAX_CHARS } from "@/lib/ai/contract";
import type { StorefrontRequest } from "@/lib/ai/contract";
import { corsHeaders, isRecord, jsonError, mapUpstreamError, preflight, rateLimit, readJson } from "@/lib/ai/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CATEGORIES = ["food", "farms", "crafts", "garages", "guides"] as const;
const TOWNS = ["liwa", "madinat-zayed", "al-marfa", "ghayathi", "al-sila", "delma"] as const;

function parse(body: unknown): StorefrontRequest | null {
  if (!isRecord(body)) return null;
  const { category, town, name, priceAED, pod, story, storyLang } = body;
  if (typeof category !== "string" || !(CATEGORIES as readonly string[]).includes(category)) return null;
  if (typeof town !== "string" || !(TOWNS as readonly string[]).includes(town)) return null;
  if (typeof name !== "string" || !name.trim() || name.length > NAME_MAX_CHARS) return null;
  if (priceAED !== null && (typeof priceAED !== "number" || !Number.isInteger(priceAED) || priceAED < 0 || priceAED > 99_999)) return null;
  if (!isRecord(pod) || typeof pod.wheelchair !== "boolean" || typeof pod.pavedPath !== "boolean" || typeof pod.kidFriendly !== "boolean") return null;
  if (typeof story !== "string" || story.length > STORY_MAX_CHARS) return null;
  if (storyLang !== "en" && storyLang !== "ar") return null;
  return {
    category: category as StorefrontRequest["category"],
    town: town as StorefrontRequest["town"],
    name: name.trim(),
    priceAED: priceAED as number | null,
    pod: { wheelchair: pod.wheelchair, pavedPath: pod.pavedPath, kidFriendly: pod.kidFriendly },
    story: story.trim(),
    storyLang,
  };
}

const pairSchema = {
  type: "object",
  properties: { en: { type: "string" }, ar: { type: "string" } },
  required: ["en", "ar"],
  additionalProperties: false,
} as const;

const SCHEMA = {
  type: "object",
  properties: { name: pairSchema, tagline: pairSchema, description: pairSchema },
  required: ["name", "tagline", "description"],
  additionalProperties: false,
} as const;

const SYSTEM = `You write the bilingual (English and Arabic) storefront for a small local host in the Al Dhafra region of Abu Dhabi, for the "Sanaa Al Dhafra" (صناعة الظفرة) heritage marketplace.

Return:
- name: the business name in both languages. Keep the owner's original spelling exactly in the language they typed it in. For the other language, transliterate or translate it sensibly (for example "Umm Saeed's Kitchen" <-> "مطبخ أم سعيد").
- tagline: one short line (max ~8 words) per language.
- description: 2–3 warm, honest, plain sentences per language.

Rules:
- Use ONLY what the owner said plus the category and town facts given. Do not invent dishes, products, services, opening hours, awards, ratings, history, amenities or prices.
- Mention accessibility (wheelchair access, paved path, good for children) only if it is flagged as yes. Never claim it otherwise.
- If the owner's story is empty, keep the description simple and generic to the category and town.
- No phone numbers, links, emojis, hashtags or markdown. Arabic in clear, friendly Modern Standard Arabic natural to Emiratis.`;

export async function POST(req: Request) {
  if (!isAiConfigured()) return jsonError(req, 503, "not_configured");

  const wait = rateLimit(req, "storefront");
  if (wait) return jsonError(req, 429, "rate_limited", { "Retry-After": String(wait) });

  const input = parse(await readJson(req, 16_000));
  if (!input) return jsonError(req, 400, "bad_request");

  const cat = getCategory(input.category);
  const town = getTown(input.town);
  const yn = (b: boolean) => (b ? "yes" : "no");
  const facts = [
    `Category: ${cat.name.en} / ${cat.name.ar} (${cat.blurb.en})`,
    `Town: ${town.name.en} / ${town.name.ar} (${town.blurb.en})`,
    `Business name as typed by the owner: ${JSON.stringify(input.name)}`,
    `Starting price: ${input.priceAED ? `AED ${input.priceAED}` : "not given"} (shown separately; do not repeat it)`,
    `Wheelchair accessible: ${yn(input.pod.wheelchair)}; paved path to the door: ${yn(input.pod.pavedPath)}; good for children: ${yn(input.pod.kidFriendly)}`,
    `The owner's story (told in ${input.storyLang === "ar" ? "Arabic" : "English"}; may be a rough voice transcript):`,
    input.story ? `<story>\n${input.story}\n</story>` : "<story>(none)</story>",
  ].join("\n");

  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort(), { once: true });

  try {
    const msg = await getAnthropic().beta.messages.create(
      {
        model: AI_MODEL,
        max_tokens: 4000,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
        system: SYSTEM,
        messages: [{ role: "user", content: facts }],
      },
      { signal: abort.signal },
    );

    if (msg.stop_reason === "refusal" || msg.stop_reason === "max_tokens") {
      console.warn(`[ai:storefront] unusable stop_reason=${msg.stop_reason}`);
      return jsonError(req, 502, "bad_output");
    }
    const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    let out: unknown;
    try {
      out = JSON.parse(text);
    } catch {
      out = undefined;
    }
    if (!isStorefrontCopy(out)) {
      console.warn("[ai:storefront] output failed validation");
      return jsonError(req, 502, "bad_output");
    }
    const clean = (s: string) => s.replace(/\s+/g, " ").trim();
    const result = {
      name: { en: clean(out.name.en), ar: clean(out.name.ar) },
      tagline: { en: clean(out.tagline.en), ar: clean(out.tagline.ar) },
      description: { en: clean(out.description.en), ar: clean(out.description.ar) },
    };
    console.info(`[ai:storefront] done in=${msg.usage.input_tokens} out=${msg.usage.output_tokens}`);
    return Response.json(result, { headers: { ...corsHeaders(req), "Cache-Control": "no-store" } });
  } catch (err) {
    if (abort.signal.aborted) return new Response(null, { status: 499 });
    return mapUpstreamError(req, err, "storefront");
  }
}

export function OPTIONS(req: Request) {
  return preflight(req);
}
