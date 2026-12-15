// Builds the showcase timeline from the narration lengths (every cut lands on the beat grid)
// and composes the music + cut sounds for it as one piece. Nothing is downloaded.
//   src/brag/timeline.json      scene and line start frames
//   public/brag/music.wav       the track
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const voice = JSON.parse(fs.readFileSync(path.join(root, "src/brag/voice.json"), "utf8"));
const FPS = 30, BPM = 100, BEAT_F = 18, HALF_BAR = 36;

// ---- timeline
const order = ["hook", "reveal", "comfort", "voice", "market", "plan", "return", "outro"];
const scenes = []; const lines = []; let f = 0;
for (const id of order) {
  const ls = voice.lines.filter((l) => l.scene === id);
  let t = f + 14; // lead-in
  for (const l of ls) { lines.push({ id: l.id, scene: id, lang: l.lang || "en", text: l.text, file: l.file, from: t, frames: Math.ceil(l.durationSec * FPS) }); t += Math.ceil(l.durationSec * FPS) + 10; }
  let len = t - f + (id === "outro" ? 70 : 12);
  len = Math.ceil(len / HALF_BAR) * HALF_BAR;
  scenes.push({ id, from: f, frames: len }); f += len;
}
const total = f;
fs.writeFileSync(path.join(root, "src/brag/timeline.json"), JSON.stringify({ fps: FPS, bpm: BPM, total, scenes, lines }, null, 2) + "\n");
console.log("total", total, "frames", (total / FPS).toFixed(1) + "s", scenes.map((s) => s.id + ":" + (s.frames / FPS).toFixed(1)).join(" "));

// ---- music
const SR = 44100, DUR = total / FPS + 0.5, N = Math.floor(SR * DUR);
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const beat = 60 / BPM, bar = beat * 4;
const add = (buf, start, data, gain) => { const s = Math.floor(start * SR); for (let i = 0; i < data.length && s + i < N; i++) if (s + i >= 0) buf[s + i] += data[i] * gain; };
function pluck(freq, dur, bright = 0.5) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), d = Math.max(2, Math.round(SR / freq)), line = new Float32Array(d);
  for (let i = 0; i < d; i++) line[i] = rnd() * 2 - 1;
  let lp = 0; for (let i = 0; i < d; i++) { lp += (line[i] - lp) * (0.25 + bright * 0.6); line[i] = lp; }
  let p = 0; for (let i = 0; i < n; i++) { const a = line[p], b = line[(p + 1) % d]; out[i] = a; line[p] = (a + b) * 0.4985; p = (p + 1) % d; }
  const fi = Math.floor(0.004 * SR); for (let i = 0; i < fi; i++) out[i] *= i / fi;
  const r = Math.floor(0.08 * SR); for (let i = 0; i < r; i++) out[n - 1 - i] *= i / r;
  return out;
}
function pad(freqs, dur) {
  const n = Math.floor(dur * SR), out = new Float32Array(n);
  for (const fr of freqs) for (const det of [-0.3, 0, 0.3]) { const w = 2 * Math.PI * (fr * Math.pow(2, det / 120)) / SR, ph = rnd() * 6.28; for (let i = 0; i < n; i++) out[i] += Math.sin(w * i + ph) + 0.28 * Math.sin(2 * w * i + ph) + 0.1 * Math.sin(3 * w * i); }
  const a = Math.floor(1.2 * SR), r = Math.floor(1.8 * SR);
  for (let i = 0; i < n; i++) { let e = 1; if (i < a) e = i / a; if (i > n - r) e = Math.min(e, (n - i) / r); out[i] *= e * e / (freqs.length * 3); }
  return out;
}
function kick() { const n = Math.floor(0.45 * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = Math.sin(2 * Math.PI * (48 + 70 * Math.exp(-t * 38)) * t) * Math.exp(-t * 9); } return o; }
function tick() { const n = Math.floor(0.07 * SR), o = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { const v = rnd() * 2 - 1; lp += (v - lp) * 0.5; o[i] = (v - lp) * Math.exp(-i / SR * 70); } return o; }
/** Soft rising swell that lands on a cut, tuned to the key. */
function swell(freqs) { const n = Math.floor(0.9 * SR), o = new Float32Array(n); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += ((rnd() * 2 - 1) - lp) * (0.02 + 0.25 * t * t); let tone = 0; for (const fr of freqs) tone += Math.sin(2 * Math.PI * fr * i / SR); o[i] = (lp * 0.8 + tone * 0.06) * t * t * (1 - Math.pow(t, 12)); } return o; }
function bell(freq) { const n = Math.floor(1.6 * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / SR; o[i] = (Math.sin(2 * Math.PI * freq * t) + 0.4 * Math.sin(2 * Math.PI * freq * 2.01 * t) * Math.exp(-t * 6) + 0.2 * Math.sin(2 * Math.PI * freq * 3 * t) * Math.exp(-t * 9)) * Math.exp(-t * 3.2) * Math.min(1, t * 200); } return o; }

// D minor colour: Dm9, Bbmaj7, Fmaj7, C6 — one chord per bar pair.
const chords = [[38, 50, 57, 60, 64, 65], [34, 46, 53, 57, 62, 65], [41, 48, 53, 57, 60, 64], [36, 48, 55, 57, 60, 64]];
const totalBars = Math.ceil(DUR / bar);
const K = kick(), T = tick();
for (let b = 0; b < totalBars; b += 2) {
  const ch = chords[(b / 2) % chords.length], t0 = b * bar;
  const p = pad(ch.slice(1).map(hz), bar * 2 + 2); add(L, t0, p, 0.3); add(R, t0 + 0.009, p, 0.3);
  for (const k of [0, 3.5, 4, 7.5]) { const n = pluck(hz(ch[0]), 1.6, 0.12); add(L, t0 + k * beat, n, 0.5); add(R, t0 + k * beat, n, 0.5); }
  if (b >= 2) for (let k = 0; k < 16; k++) { const note = ch[2 + ((k * 3) % 4)] + 12; const n = pluck(hz(note), 0.9, 0.6); const pan = (k % 2) ? 0.72 : 0.28; add(L, t0 + k * beat / 2, n, 0.11 * (1 - pan) * 2); add(R, t0 + k * beat / 2, n, 0.11 * pan * 2); }
  if (b >= 4) for (let k = 0; k < 8; k++) { const t = t0 + k * beat; if (k % 2 === 0) { add(L, t, K, 0.34); add(R, t, K, 0.34); } add(L, t + beat / 2, T, 0.05); add(R, t + beat / 2, T, 0.06); }
}
// cut sounds: swell into each cut, bell on it (same key)
for (const s of scenes.slice(1)) { const t = s.from / FPS; const sw = swell([hz(62), hz(69)]); add(L, t - 0.9, sw, 0.16); add(R, t - 0.9, sw, 0.16); const bl = bell(hz(s.id === "outro" ? 74 : 81)); add(L, t, bl, 0.06); add(R, t + 0.006, bl, 0.07); }
const dl = Math.floor(beat * 0.75 * SR); for (let i = dl; i < N; i++) { L[i] += R[i - dl] * 0.2; R[i] += L[i - dl] * 0.2; }
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const fi = SR, fo = 3 * SR, buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { let g = 0.85 / peak; if (i < fi) g *= i / fi; if (i > N - fo) g *= (N - i) / fo; buf.writeInt16LE(Math.round(Math.tanh(L[i] * g * 1.15) * 30000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * g * 1.15) * 30000), 46 + i * 4); }
fs.writeFileSync(path.join(root, "public/brag/music.wav"), buf);
console.log("wrote public/brag/music.wav");
