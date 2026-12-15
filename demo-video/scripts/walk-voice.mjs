// Records the walkthrough narration, one clip per sentence, and writes src/walk/timeline.json.
//
// Voice: ElevenLabs when a key is available, otherwise Microsoft Edge's free online voice.
// To use ElevenLabs, EITHER set the environment variable ELEVENLABS_API_KEY,
// OR save the key as the only line of the file  demo-video/.elevenlabs-key  (it is git-ignored).
// Optional: ELEVENLABS_VOICE=<voice id> to pick another voice.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { parseFile } from "music-metadata";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "src/walk/beats.json"), "utf8"));
const out = path.join(root, "public/walk");
fs.mkdirSync(out, { recursive: true });
process.on("uncaughtException", (e) => console.warn("  (ignored socket error:", e?.message ?? e, ")"));

const keyFile = path.join(root, ".elevenlabs-key");
const key = (process.env.ELEVENLABS_API_KEY || (fs.existsSync(keyFile) ? fs.readFileSync(keyFile, "utf8") : "")).trim();
const voiceId = process.env.ELEVENLABS_VOICE || "JBFqnCBsd6RMkjVDRZzb"; // "George", a premade ElevenLabs voice
let engine = key ? "elevenlabs" : "edge";

async function eleven(text, file) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
    body: JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.2 } }),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 200)}`);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
async function edge(text, file) {
  for (let a = 1; ; a++) {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(process.env.VOICE || data.edgeVoice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const d = fs.mkdtempSync(path.join(out, "t-"));
      const r = await Promise.race([tts.toFile(d, text), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 30000))]);
      fs.copyFileSync(r.audioFilePath, file); fs.rmSync(d, { recursive: true, force: true }); return;
    } catch (e) { if (a >= 4) throw e; await new Promise((r) => setTimeout(r, 1500 * a)); }
  }
}

console.log("voice engine:", engine);
const FPS = 30; let f = 20; const beats = [];
for (let i = 0; i < data.beats.length; i++) {
  const b = data.beats[i], file = path.join(out, b.id + ".mp3");
  if (engine === "elevenlabs") {
    try { await eleven(b.text, file); }
    catch (e) { if (i > 0) throw e; console.warn("ElevenLabs failed, using the Edge voice instead:", e.message); engine = "edge"; await edge(b.text, file); }
  } else await edge(b.text, file);
  const { format } = await parseFile(file);
  const frames = Math.ceil(format.duration * FPS);
  const prev = data.beats[i - 1];
  if (prev && (prev.step !== b.step || prev.kind !== b.kind)) f += 10; // a breath between steps
  // the picture for a beat starts a little before its sentence
  beats.push({ ...b, file: `walk/${b.id}.mp3`, from: f, frames, show: Math.max(0, f - 8) });
  f += frames + (b.kind === "end" ? 90 : 9);
  console.log(b.id, format.duration.toFixed(1) + "s");
}
fs.writeFileSync(path.join(root, "src/walk/timeline.json"), JSON.stringify({ fps: FPS, engine, total: f, beats }, null, 2) + "\n");
console.log("total", f, "frames", (f / FPS).toFixed(1) + "s", "engine", engine);
process.exit(0);
