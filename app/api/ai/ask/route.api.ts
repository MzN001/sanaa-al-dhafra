import type Anthropic from "@anthropic-ai/sdk";
import { AI_MODEL, FALLBACK_BETA, getAnthropic, isAiConfigured } from "@/lib/ai/client";
import { ASK_MAX_CHARS, ASK_MAX_MESSAGES } from "@/lib/ai/contract";
import type { AskMessage, AiLocale } from "@/lib/ai/contract";
import { languageInstruction, listingsSystemPrompt, stableSystemPrompt } from "@/lib/ai/grounding";
import { corsHeaders, isRecord, jsonError, mapUpstreamError, preflight, rateLimit, readJson } from "@/lib/ai/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TOTAL_MAX_CHARS = 16_000;

function parse(body: unknown): { messages: AskMessage[]; locale: AiLocale } | null {
  if (!isRecord(body)) return null;
  const locale = body.locale === "ar" ? "ar" : body.locale === "en" ? "en" : null;
  if (!locale || !Array.isArray(body.messages) || body.messages.length === 0) return null;

  // Keep only the most recent turns.
  const raw = body.messages.slice(-ASK_MAX_MESSAGES);
  const messages: AskMessage[] = [];
  for (const m of raw) {
    if (!isRecord(m)) return null;
    if (m.role !== "user" && m.role !== "assistant") return null;
    if (typeof m.content !== "string") return null;
    const content = m.content.trim();
    if (!content) continue;
    if (content.length > ASK_MAX_CHARS) return null;
    messages.push({ role: m.role, content });
  }
  // The API needs the conversation to start with the user and end on a user turn.
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length || messages[messages.length - 1].role !== "user") return null;
  let total = messages.reduce((n, m) => n + m.content.length, 0);
  while (total > TOTAL_MAX_CHARS && messages.length > 1) {
    total -= messages.shift()!.content.length;
    while (messages.length && messages[0].role !== "user") total -= messages.shift()!.content.length;
  }
  if (!messages.length) return null;
  return { messages, locale };
}

/**
 * Streaming chat for "Ask Sanaa". Response: text/plain stream of the reply
 * (text deltas only). Errors before the first token come back as JSON
 * { error } with a 4xx/5xx status; an error mid-stream aborts the body.
 */
export async function POST(req: Request) {
  if (!isAiConfigured()) return jsonError(req, 503, "not_configured");

  const wait = rateLimit(req, "ask");
  if (wait) return jsonError(req, 429, "rate_limited", { "Retry-After": String(wait) });

  const parsed = parse(await readJson(req, 64_000));
  if (!parsed) return jsonError(req, 400, "bad_request");

  const client = getAnthropic();
  const abort = new AbortController();
  // Client disconnected → stop generating (and stop billing) upstream.
  req.signal.addEventListener("abort", () => abort.abort(), { once: true });

  const stream = client.beta.messages.stream(
    {
      model: AI_MODEL,
      max_tokens: 4000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      // Medium (Opus 5.5's default, set explicitly): at "low" the model
      // occasionally misquoted a price from the data; medium stays grounded
      // with first tokens still arriving in ~2-3 s.
      output_config: { effort: "medium" },
      system: [
        // Stable instructions + seeded app data: cached prefix.
        { type: "text", text: stableSystemPrompt(), cache_control: { type: "ephemeral" } },
        // LIVE marketplace listings (changes only when the store version changes): second cached block.
        { type: "text", text: await listingsSystemPrompt(), cache_control: { type: "ephemeral" } },
        // Per-request part after the breakpoint.
        { type: "text", text: languageInstruction(parsed.locale) },
      ],
      messages: parsed.messages as Anthropic.Beta.BetaMessageParam[],
    },
    { signal: abort.signal },
  );

  const iterator = stream[Symbol.asyncIterator]();

  // Wait for the first event so auth/rate/validation errors map to a clean JSON status.
  let first: IteratorResult<Anthropic.Beta.BetaRawMessageStreamEvent>;
  try {
    first = await iterator.next();
  } catch (err) {
    if (abort.signal.aborted) return new Response(null, { status: 499 });
    return mapUpstreamError(req, err, "ask");
  }

  const encoder = new TextEncoder();
  const textOf = (ev: Anthropic.Beta.BetaRawMessageStreamEvent) =>
    ev.type === "content_block_delta" && ev.delta.type === "text_delta" ? ev.delta.text : "";

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (!first.done) {
          const t = textOf(first.value);
          if (t) controller.enqueue(encoder.encode(t));
          for (;;) {
            const next = await iterator.next();
            if (next.done) break;
            const text = textOf(next.value);
            if (text) controller.enqueue(encoder.encode(text));
          }
        }
        const final = await stream.finalMessage().catch(() => null);
        if (final) {
          const u = final.usage;
          console.info(
            `[ai:ask] done stop=${final.stop_reason} in=${u.input_tokens} cache_read=${u.cache_read_input_tokens ?? 0} cache_write=${u.cache_creation_input_tokens ?? 0} out=${u.output_tokens}`,
          );
        }
        controller.close();
      } catch (err) {
        if (!abort.signal.aborted) {
          console.warn(`[ai:ask] stream interrupted ${err instanceof Error ? err.name : "unknown"}`);
          controller.error(new Error("stream_interrupted"));
        } else {
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        }
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(body, {
    headers: {
      ...corsHeaders(req),
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

export function OPTIONS(req: Request) {
  return preflight(req);
}
