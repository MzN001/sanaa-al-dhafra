// Generates the narration with Microsoft Edge's online text-to-speech (free,
// no key) and writes the timing file the video reads.
//   public/audio/<scene>.mp3     one clip per scene
//   src/voiceover.json           clip lengths + subtitle cues (seconds)
// Run: npm run voiceover        (needs an internet connection)
// Another voice: VOICE=en-GB-RyanNeural npm run voiceover
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { parseFile } from "music-metadata";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const script = JSON.parse(fs.readFileSync(path.join(root, "src/script.json"), "utf8"));
const voice = process.env.VOICE || script.voice;
const audioDir = path.join(root, "public/audio");
fs.mkdirSync(audioDir, { recursive: true });

/** Split narration into subtitle lines of about 7 to 11 words, breaking at punctuation where possible. */
function chunk(text) {
  const words = text.split(/\s+/);
  const out = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    const endsClause = /[,.:;!?]$/.test(w);
    if (cur.length >= 11 || (cur.length >= 6 && endsClause)) {
      out.push(cur.join(" "));
      cur = [];
    }
  }
  if (cur.length) {
    if (cur.length < 3 && out.length) out[out.length - 1] += " " + cur.join(" ");
    else out.push(cur.join(" "));
  }
  return out;
}

// One connection for all clips; a fresh one per retry if the service drops it.
async function speak(text, dir) {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const tts = new MsEdgeTTS();
      await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
      const res = await Promise.race([tts.toFile(dir, text), new Promise((_, no) => setTimeout(() => no(new Error("speech service timed out")), 30000))]);
      return res.audioFilePath;
    } catch (e) {
      lastError = e;
      await new Promise((r) => setTimeout(r, 1500 * attempt));
    }
  }
  throw lastError;
}
// The service sometimes closes the socket after a clip is already saved.
process.on("uncaughtException", (e) => console.warn("  (ignored socket error:", e?.message ?? e, ")"));

const result = { voice, scenes: [] };
for (const sc of script.scenes) {
  const tmp = fs.mkdtempSync(path.join(audioDir, "tmp-"));
  const audioFilePath = await speak(sc.text, tmp);
  const file = path.join(audioDir, `${sc.id}.mp3`);
  fs.copyFileSync(audioFilePath, file);
  fs.rmSync(tmp, { recursive: true, force: true });

  const { format } = await parseFile(file);
  const duration = format.duration;
  const window = sc.endSec - sc.voiceAtSec;
  if (duration > window) console.warn(`! ${sc.id}: narration is ${duration.toFixed(1)}s but only ${window}s are left in the scene`);

  // Subtitle timing: share the clip length between lines by character count.
  const lines = chunk(sc.text);
  const total = lines.reduce((n, l) => n + l.length, 0);
  let t = sc.voiceAtSec;
  const cues = lines.map((line) => {
    const len = (line.length / total) * duration;
    const cue = { from: +t.toFixed(2), to: +(t + len).toFixed(2), text: line };
    t += len;
    return cue;
  });
  result.scenes.push({ id: sc.id, file: `audio/${sc.id}.mp3`, startSec: sc.voiceAtSec, durationSec: +duration.toFixed(2), cues });
  console.log(sc.id, duration.toFixed(1) + "s", `(${lines.length} subtitle lines)`);
}
fs.writeFileSync(path.join(root, "src/voiceover.json"), JSON.stringify(result, null, 2) + "\n");
console.log("wrote src/voiceover.json");
process.exit(0);
