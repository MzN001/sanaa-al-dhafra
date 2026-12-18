/**
 * Downloads the recorded Arabic read-aloud clips from the ElevenLabs history
 * (they are generated on elevenlabs.io in the Emirati voice) into
 * public/audio/read/ar/<key>.mp3 and rewrites the AR_CLIPS list.
 *
 *   npx tsx scripts/read-aloud-texts.mts > texts.json
 *   node scripts/fetch-read-aloud-clips.mjs texts.json     (needs ELEVENLABS_API_KEY in the environment)
 */
import fs from "node:fs";

const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) throw new Error("ELEVENLABS_API_KEY is not set");
const VOICE = "pu898dCezKb5nwKM5RJV";
const texts = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const norm = (s) => s.normalize("NFC").replace(/\s+/g, " ").trim();
const api = (p) => fetch(`https://api.elevenlabs.io${p}`, { headers: { "xi-api-key": KEY } });

const items = [];
let after = "";
for (let page = 0; page < 4; page++) {
  const r = await (await api(`/v1/history?page_size=100${after ? `&start_after_history_item_id=${after}` : ""}`)).json();
  items.push(...(r.history ?? []));
  if (!r.has_more) break;
  after = r.last_history_item_id;
}

fs.mkdirSync("public/audio/read/ar", { recursive: true });
const done = [];
for (const t of texts) {
  // Clips made on the website are stored as one-line "dialogues": the text and voice sit in dialogue[0].
  const said = (h) => norm(h.text || (h.dialogue ?? []).map((d) => d.text).join(" "));
  const voice = (h) => h.voice_id ?? h.dialogue?.[0]?.voice_id;
  const all = items.filter((h) => voice(h) === VOICE && said(h) === norm(t.text));
  const hit = all.some((h) => h.model_id === "eleven_v4") ? all.filter((h) => h.model_id === "eleven_v4") : all;
  if (!hit.length) {
    console.log("MISSING", t.key, t.text.slice(0, 40));
    continue;
  }
  const pick = hit[hit.length - 1]; // oldest of the takes = "Version 1"
  const a = await api(`/v1/history/${pick.history_item_id}/audio`);
  if (!a.ok) {
    console.log("FAILED", t.key, a.status);
    continue;
  }
  const buf = Buffer.from(await a.arrayBuffer());
  fs.writeFileSync(`public/audio/read/ar/${t.key}.mp3`, buf);
  done.push(t.key);
  console.log("ok", t.key, buf.length, `(${hit.length} takes)`);
}

const file = "lib/speech-clips.ts";
const src = fs.readFileSync(file, "utf8");
const list = done.sort().map((k) => `"${k}"`).join(", ");
fs.writeFileSync(file, src.replace(/new Set<string>\(\[[^\]]*\]\)/, `new Set<string>([${list}])`));
console.log(done.length, "of", texts.length, "clips");
