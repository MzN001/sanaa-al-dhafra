// Records the three "Try a demo recording" clips on /voice-sell as real audio files,
// so they sound the same on every phone (most devices have no Urdu voice, and the
// built-in English voice is robotic).
//   public/audio/demo/ar.mp3   Emirati Arabic, woman   (ar-AE-FatimaNeural, slowed a little)
//   public/audio/demo/en.mp3   English, man            (en-US-BrianMultilingualNeural)
//   public/audio/demo/ur.mp3   Urdu, man               (ur-PK-AsadNeural)
// The words come straight from components/voice/demos.ts, so text and sound always match.
// Uses Microsoft Edge's free online voices through the `msedge-tts` package:
//   npm i --no-save msedge-tts music-metadata && node scripts/make-demo-audio.mjs
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const req = (() => { for (const base of [root, path.join(root, "demo-video")]) { try { const r = createRequire(path.join(base, "package.json")); r.resolve("msedge-tts"); return r; } catch {} } throw new Error("msedge-tts is not installed (see the header of this file)"); })();
const { MsEdgeTTS, OUTPUT_FORMAT } = req("msedge-tts");
const src = fs.readFileSync(path.join(root, "components/voice/demos.ts"), "utf8");
const VOICES = { ar: "ar-AE-FatimaNeural", en: "en-US-BrianMultilingualNeural", ur: "ur-PK-AsadNeural" };
/** Speaking pace per clip. Arabic is slowed a little so each word is easy to make out. */
const PACE = { ar: "-14%" };
/**
 * ElevenLabs voices, used for a clip when ELEVENLABS_API_KEY is set and the clip is named in ELEVEN
 * (e.g. ELEVEN=en or ELEVEN=ar,en,ur). The key is read from the environment only; load .env in the
 * command, never print it:   set -a; . ./.env; set +a; ELEVEN=en ONLY=en node scripts/make-demo-audio.mjs
 *   en  Chris (built-in voice, works on the free plan)
 *   ar  Khalifa Emirati, ur  Farooq Naeem (Voice Library voices: through the key these need a paid
 *       ElevenLabs plan. On the free plan they were generated on elevenlabs.io's Text to Speech page
 *       with the same sentences, then fetched with GET /v1/history/<id>/audio.)
 */
const ELEVEN_VOICES = { en: "iP95p4xoKVk53GoZ742B", ar: "pu898dCezKb5nwKM5RJV", ur: "EOVWRw7W6a4APRVJCVFC" };
const ELEVEN_LANG = { en: "en", ar: "ar", ur: "ur" };
const ELEVEN = new Set((process.env.ELEVEN || "").split(",").map((x) => x.trim()).filter(Boolean));
async function eleven(id, text, file) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${ELEVEN_VOICES[id]}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: "eleven_v4", language_code: ELEVEN_LANG[id], voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 220)}`);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
/** Record only one clip: ONLY=ar node scripts/make-demo-audio.mjs */
const ONLY = process.env.ONLY;
const out = path.join(root, "public/audio/demo");
fs.mkdirSync(out, { recursive: true });
process.on("uncaughtException", (e) => console.warn("  (ignored socket error:", e?.message ?? e, ")"));
const durations = {};
for (const id of Object.keys(VOICES).filter((k) => !ONLY || k === ONLY)) {
  const m = src.match(new RegExp(`id: "${id}",[\\s\\S]*?transcript:\\s*\\n?\\s*"((?:[^"\\\\]|\\\\.)*)"`));
  if (!m) throw new Error("transcript not found: " + id);
  const text = JSON.parse(`"${m[1]}"`);
  let ok = false;
  if (ELEVEN.has(id)) {
    if (!process.env.ELEVENLABS_API_KEY) throw new Error("ELEVENLABS_API_KEY is not set");
    await eleven(id, text, path.join(out, id + ".mp3"));
    ok = true;
  }
  for (let a = 1; a <= 4 && !ok; a++) {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(VOICES[id], OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const dir = fs.mkdtempSync(path.join(out, "t-"));
      const r = await Promise.race([tts.toFile(dir, text, PACE[id] ? { rate: PACE[id] } : undefined), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 40000))]);
      fs.copyFileSync(r.audioFilePath, path.join(out, id + ".mp3")); fs.rmSync(dir, { recursive: true, force: true }); ok = true;
    } catch (e) { console.warn(id, "retry", a, String(e.message).slice(0, 50)); await new Promise((r) => setTimeout(r, 1500 * a)); }
  }
  if (!ok) throw new Error("could not record " + id);
  try { const mm = await import(req.resolve("music-metadata")); durations[id] = +(await mm.parseFile(path.join(out, id + ".mp3"))).format.duration.toFixed(1); } catch { durations[id] = null; }
  console.log(id, ELEVEN.has(id) ? "elevenlabs:" + ELEVEN_VOICES[id] : VOICES[id], fs.statSync(path.join(out, id + ".mp3")).size, "bytes", durations[id], "s", "| words:", text.split(" ").length);
}
process.exit(0);
