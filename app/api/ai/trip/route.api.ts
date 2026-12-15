import type { RouteNodeId } from "@/data/aldhafra";
import { visibleListings } from "@/lib/store/visibility";
import { getStop, getTown } from "@/data/aldhafra";
import {
  buildTripPlan,
  candidateListings,
  INTEREST_LABEL,
  isTripRequest,
  listingNode,
  nodeName,
  planFallbackTrip,
  scoreListing,
  shortestHop,
  TIME_BUDGET,
  TRIP_START,
} from "@/components/landing/trip";
import type { TripPlan, TripRequest } from "@/components/landing/trip";
import { AI_MODEL, FALLBACK_BETA, getAnthropic, isAiConfigured } from "@/lib/ai/client";
import { corsHeaders, jsonError, preflight, rateLimit, readJson } from "@/lib/ai/http";
import { getListingCategory } from "@/lib/store/categories";
import { readState } from "@/lib/store/server";
import type { Listing } from "@/lib/store/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/ai/trip/  — "Generate AI Road Trip" on the landing page.
 * Body: TripRequest { vehicle, time, interests, pod }.
 * Response: TripPlan (200). `source: "ai"` when Claude planned it, or
 * `source: "fallback"` (deterministic planner) when the key is missing,
 * the call fails, or the model's picks don't validate. Drive km / minutes
 * and 4x4 warnings are always computed on the server from the route graph.
 */

const pairSchema = {
  type: "object",
  properties: { en: { type: "string" }, ar: { type: "string" } },
  required: ["en", "ar"],
  additionalProperties: false,
} as const;

const SCHEMA = {
  type: "object",
  properties: {
    title: pairSchema,
    summary: pairSchema,
    stops: {
      type: "array",
      items: {
        type: "object",
        properties: { listingId: { type: "string" }, reason: pairSchema },
        required: ["listingId", "reason"],
        additionalProperties: false,
      },
    },
  },
  required: ["title", "summary", "stops"],
  additionalProperties: false,
} as const;

const SYSTEM = `You plan short road trips for visitors in the Al Dhafra region of Abu Dhabi, UAE, for "Sanaa Al Dhafra" (صناعة الظفرة), a bilingual heritage marketplace. Every trip starts at the Liwa festival grounds and visits local hosts and makers listed in the marketplace.

Return JSON:
- title: a short route name in English and Arabic that names the start and end towns, e.g. "Liwa to Al Marfa: Dunes, Dates & Mangroves" / "من ليوا إلى المرفأ: كثبان وتمور وقرم".
- summary: one plain sentence per language on why this route suits the visitor.
- stops: the stops in driving order. Each has listingId (copied EXACTLY from the candidate list) and reason: one line per language (max ~14 words) on why this stop fits the visitor's interests.

Rules:
- Use ONLY listing ids from the candidate list. Never invent ids, places, prices, opening hours or facts.
- Respect the stop count and the driving-time budget using the drive-minute table. Order stops to avoid backtracking.
- Prefer stops that match the visitor's interests; mix experiences with at least one product to take home when it fits.
- No two stops from the same seller.
- Listings marked SAMPLE are demo records: you may use them, but never promise availability.
- Arabic in clear, friendly Modern Standard Arabic natural to Emiratis. No emojis, markdown, links or phone numbers.`;

const NODES: RouteNodeId[] = ["liwa", "tal-moreb", "madinat-zayed", "ghayathi", "al-marfa", "al-sila", "delma"];

function driveTable(req: TripRequest): string {
  const rows: string[] = [];
  for (const a of NODES) {
    const cells = NODES.map((b) => {
      const h = shortestHop(a, b, req.vehicle);
      return `${nodeName(b).en}: ${h ? `${h.minutes} min` : "unreachable"}`;
    });
    rows.push(`- From ${nodeName(a).en}: ${cells.join("; ")}`);
  }
  return rows.join("\n");
}

function candidateLine(l: Listing): string {
  const town = getTown(l.town);
  const stop = l.stop ? ` (${getStop(l.stop)?.name.en ?? l.stop})` : "";
  const cat = getListingCategory(l.category);
  return `- id=${l.id} | ${l.kind.toUpperCase()}${l.sample ? " SAMPLE" : ""} | ${l.title.en} / ${l.title.ar} | ${cat.name.en} | ${town.name.en}${stop} [node ${nodeName(listingNode(l)).en}] | seller ${l.sellerId} | ${l.directory ? "real business, price not listed" : `AED ${l.priceAED}`} | rating ${l.rating ?? "n/a"} | ${l.description.en.replace(/\s+/g, " ").slice(0, 160)}`;
}

function ok(req: Request, plan: TripPlan): Response {
  return Response.json(plan, { headers: { ...corsHeaders(req), "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const wait = rateLimit(req, "trip");
  if (wait) return jsonError(req, 429, "rate_limited", { "Retry-After": String(wait) });

  const body = await readJson(req, 4_000);
  if (!isTripRequest(body)) return jsonError(req, 400, "bad_request");
  const input: TripRequest = {
    vehicle: body.vehicle,
    time: body.time,
    interests: [...new Set(body.interests)],
    pod: body.pod ? { wheelchair: body.pod.wheelchair, pavedPath: body.pod.pavedPath, kidFriendly: body.pod.kidFriendly } : null,
  };

  const state = await readState();
  const listings = visibleListings(state.listings).filter((l) => l.status === "live");
  const fallback = () => planFallbackTrip(listings, input);

  if (!isAiConfigured()) return ok(req, fallback());

  const candidates = candidateListings(listings, input)
    .map((l) => ({ l, s: scoreListing(l, input) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 60)
    .map((x) => x.l);
  if (candidates.length < 3) return ok(req, fallback());

  const budget = TIME_BUDGET[input.time];
  const facts = [
    `Visitor's vehicle: ${input.vehicle === "4x4" ? "4x4 (desert tracks allowed)" : "normal sedan (paved roads only)"}.`,
    `Time available: ${input.time === "6h" ? "6 hours" : input.time === "1d" ? "1 day" : "a weekend (2 days)"}. Total driving must stay under ${budget.driveMinutes} minutes. Plan ${budget.minStops === budget.maxStops ? budget.maxStops : `${budget.minStops} to ${budget.maxStops}`} stops.`,
    `Interests: ${input.interests.length ? input.interests.map((i) => INTEREST_LABEL[i].en).join(", ") : "open to anything"}.`,
    input.pod
      ? `Accessibility needs (already filtered): ${[input.pod.wheelchair && "wheelchair", input.pod.pavedPath && "paved path", input.pod.kidFriendly && "children"].filter(Boolean).join(", ")}.`
      : "",
    `Start: ${nodeName(TRIP_START).en} festival grounds.`,
    "",
    "## Drive minutes between places (for this vehicle)",
    driveTable(input),
    "",
    `## Candidate listings (${candidates.length}) — the ONLY ids you may use`,
    ...candidates.map(candidateLine),
  ]
    .filter((x) => x !== "")
    .join("\n");

  const abort = new AbortController();
  req.signal.addEventListener("abort", () => abort.abort(), { once: true });

  try {
    const msg = await getAnthropic().beta.messages.create(
      {
        model: AI_MODEL,
        max_tokens: 8000,
        betas: [FALLBACK_BETA],
        fallbacks: "default",
        output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
        system: SYSTEM,
        messages: [{ role: "user", content: facts }],
      },
      { signal: abort.signal },
    );
    if (msg.stop_reason === "refusal" || msg.stop_reason === "max_tokens") {
      console.warn(`[ai:trip] unusable stop_reason=${msg.stop_reason}`);
      return ok(req, fallback());
    }
    const text = msg.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    let out: unknown;
    try {
      out = JSON.parse(text);
    } catch {
      out = undefined;
    }
    const plan = toPlan(out, candidates, listings, input);
    console.info(`[ai:trip] done in=${msg.usage.input_tokens} out=${msg.usage.output_tokens} valid=${plan ? "yes" : "no"}`);
    return ok(req, plan ?? fallback());
  } catch (err) {
    if (abort.signal.aborted) return new Response(null, { status: 499 });
    console.warn(`[ai:trip] upstream failure ${err instanceof Error ? err.name : "unknown"}`);
    return ok(req, fallback());
  }
}

const clean = (s: string, max: number) => s.replace(/\s+/g, " ").trim().slice(0, max);

/** Validate the model output: every id must be a real candidate (vehicle/POD-safe), unique seller, within the stop range. */
function toPlan(out: unknown, candidates: Listing[], listings: Listing[], input: TripRequest): TripPlan | null {
  if (typeof out !== "object" || out === null) return null;
  const o = out as { title?: { en?: unknown; ar?: unknown }; summary?: { en?: unknown; ar?: unknown }; stops?: unknown };
  const pair = (p: { en?: unknown; ar?: unknown } | undefined, max: number) =>
    p && typeof p.en === "string" && typeof p.ar === "string" && p.en.trim() && p.ar.trim() ? { en: clean(p.en, max), ar: clean(p.ar, max) } : null;
  const title = pair(o.title, 90);
  const summary = pair(o.summary, 260);
  if (!title || !summary || !Array.isArray(o.stops)) return null;

  const allowed = new Map(candidates.map((l) => [l.id, l]));
  const sellers = new Set<string>();
  const picks: Array<{ listingId: string; reason: { en: string; ar: string } }> = [];
  for (const s of o.stops as Array<{ listingId?: unknown; reason?: { en?: unknown; ar?: unknown } }>) {
    if (typeof s?.listingId !== "string") continue;
    const l = allowed.get(s.listingId);
    const reason = pair(s.reason, 160);
    if (!l || !reason || sellers.has(l.sellerId) || picks.some((p) => p.listingId === l.id)) continue;
    sellers.add(l.sellerId);
    picks.push({ listingId: l.id, reason });
  }
  const budget = TIME_BUDGET[input.time];
  const plan = buildTripPlan(listings, input, picks.slice(0, budget.maxStops), { source: "ai", title, summary });
  if (plan.stops.length < 3) return null;
  // Allow a little slack over the budget; beyond that the plan is not what the visitor asked for.
  if (plan.totalMinutes > budget.driveMinutes * 1.25) return null;
  return plan;
}

export function OPTIONS(req: Request) {
  return preflight(req);
}
