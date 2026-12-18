import { corsHeaders, preflight, rateLimit } from "@/lib/ai/http";
import { READ_ALOUD_MAX_CHARS } from "@/lib/speech-clips";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/tts/?l=en|ar&t=<text> → MP3 of the text in the site's chosen
 * ElevenLabs voice. The key stays on the server (ELEVENLABS_API_KEY).
 *
 * Any failure (no key, quota used up, voice not allowed on the plan) answers
 * with an error status; the browser then reads with the device's own voice.
 * Answers are cached by the CDN, so the same sentence is only paid for once.
 */
const VOICES: Record<"en" | "ar", string> = {
  en: "iP95p4xoKVk53GoZ742B", // Chris
  ar: "pu898dCezKb5nwKM5RJV", // Khalifa (Emirati). A library voice: needs a paid ElevenLabs plan over the API.
};
const MODEL = "eleven_flash_v2_5";

const fail = (req: Request, status: number) => new Response(null, { status, headers: { ...corsHeaders(req), "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return fail(req, 503);

  const url = new URL(req.url);
  const locale = url.searchParams.get("l") === "ar" ? "ar" : "en";
  const text = (url.searchParams.get("t") ?? "").replace(/\s+/g, " ").trim();
  if (!text || text.length > READ_ALOUD_MAX_CHARS) return fail(req, 400);

  if (rateLimit(req, "tts", 40)) return fail(req, 429);

  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICES[locale]}?output_format=mp3_44100_64`, {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: MODEL, language_code: locale }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) {
      console.warn(`[tts] upstream ${r.status} (${locale})`);
      return fail(req, r.status === 402 ? 402 : 502);
    }
    const audio = await r.arrayBuffer();
    return new Response(audio, {
      status: 200,
      headers: {
        ...corsHeaders(req),
        "Content-Type": "audio/mpeg",
        "Content-Length": String(audio.byteLength),
        "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
      },
    });
  } catch {
    return fail(req, 502);
  }
}

export function OPTIONS(req: Request) {
  return preflight(req);
}
