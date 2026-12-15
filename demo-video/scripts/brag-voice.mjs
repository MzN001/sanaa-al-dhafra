// Records the showcase narration (Edge online TTS) into public/brag/<id>.mp3 and writes src/brag/voice.json with clip lengths.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { parseFile } from "music-metadata";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const script = JSON.parse(fs.readFileSync(path.join(root, "src/brag/script.json"), "utf8"));
const out = path.join(root, "public/brag");
process.on("uncaughtException", (e) => console.warn("  (ignored socket error:", e?.message ?? e, ")"));
const res = [];
for (const l of script.lines) {
  let ok = false;
  for (let a = 1; a <= 4 && !ok; a++) {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(process.env.VOICE || script.voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const d = fs.mkdtempSync(path.join(out, "t-"));
      const r = await Promise.race([tts.toFile(d, l.text), new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 30000))]);
      fs.copyFileSync(r.audioFilePath, path.join(out, l.id + ".mp3")); fs.rmSync(d, { recursive: true, force: true }); ok = true;
    } catch (e) { console.warn(l.id, "retry", a, e.message.slice(0, 40)); await new Promise((r) => setTimeout(r, 1500 * a)); }
  }
  if (!ok) throw new Error("failed: " + l.id);
  const { format } = await parseFile(path.join(out, l.id + ".mp3"));
  res.push({ ...l, file: `brag/${l.id}.mp3`, durationSec: +format.duration.toFixed(2) });
  console.log(l.id, format.duration.toFixed(1) + "s");
}
fs.writeFileSync(path.join(root, "src/brag/voice.json"), JSON.stringify({ voice: script.voice, lines: res }, null, 2) + "\n");
console.log("total", res.reduce((n, r) => n + r.durationSec, 0).toFixed(1));
process.exit(0);
