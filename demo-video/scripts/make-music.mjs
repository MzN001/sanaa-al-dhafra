// Composes the background track from scratch (no samples, nothing downloaded):
// a warm pad, an oud-like plucked line in D hijaz, a soft frame drum.
// Writes public/audio/music.wav (140 s, 44.1 kHz stereo). Run: npm run music
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SR = 44100, DUR = 140, N = SR * DUR;
const L = new Float32Array(N), R = new Float32Array(N);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const BPM = 84, beat = 60 / BPM, bar = beat * 4;

function add(buf, start, data, gain) { const s = Math.floor(start * SR); for (let i = 0; i < data.length && s + i < N; i++) if (s + i >= 0) buf[s + i] += data[i] * gain; }
/** Karplus-Strong plucked string. */
function pluck(freq, dur, bright = 0.5) {
  const n = Math.floor(dur * SR), out = new Float32Array(n), d = Math.max(2, Math.round(SR / freq)), line = new Float32Array(d);
  for (let i = 0; i < d; i++) line[i] = rnd() * 2 - 1;
  let lp = 0; for (let i = 0; i < d; i++) { lp += (line[i] - lp) * (0.25 + bright * 0.6); line[i] = lp; }
  let p = 0;
  for (let i = 0; i < n; i++) { const a = line[p], b = line[(p + 1) % d]; const v = (a + b) * 0.4985; out[i] = a; line[p] = v; p = (p + 1) % d; }
  const f = Math.floor(0.004 * SR); for (let i = 0; i < f; i++) out[i] *= i / f;
  const r = Math.floor(0.08 * SR); for (let i = 0; i < r; i++) out[n - 1 - i] *= i / r;
  return out;
}
function pad(freqs, dur) {
  const n = Math.floor(dur * SR), out = new Float32Array(n);
  for (const f of freqs) for (const det of [-0.35, 0, 0.35]) {
    const w = 2 * Math.PI * (f * Math.pow(2, det / 120)) / SR, ph = rnd() * 6.28;
    for (let i = 0; i < n; i++) out[i] += Math.sin(w * i + ph) + 0.3 * Math.sin(2 * w * i + ph) + 0.12 * Math.sin(3 * w * i);
  }
  const a = Math.floor(1.6 * SR), r = Math.floor(2.2 * SR);
  for (let i = 0; i < n; i++) { let e = 1; if (i < a) e = i / a; if (i > n - r) e = Math.min(e, (n - i) / r); out[i] *= e * e / (freqs.length * 3); }
  return out;
}
function drum(freq, dur, noise) {
  const n = Math.floor(dur * SR), out = new Float32Array(n); let lp = 0;
  for (let i = 0; i < n; i++) { const t = i / SR, e = Math.exp(-t * (noise ? 38 : 13)); const f = freq * (1 + 1.2 * Math.exp(-t * 45)); lp += ((rnd() * 2 - 1) - lp) * 0.35; out[i] = (Math.sin(2 * Math.PI * f * t) * (noise ? 0.25 : 1) + lp * (noise ? 0.9 : 0.12)) * e; }
  return out;
}

// D hijaz: D Eb F# G A Bb C. Chords, one per 2 bars.
const chords = [[38, 50, 57, 62, 66], [43, 50, 55, 58, 62], [46, 53, 58, 62, 65], [45, 52, 57, 61, 64]];
const scale = [62, 63, 66, 67, 69, 70, 72, 74, 75, 78];
const motif = [[0, 0], [1.5, 2], [2, 4], [3, 3], [4, 2], [5.5, 1], [6, 2], [7, 0], [8, 4], [9.5, 5], [10, 4], [11, 2], [12, 3], [13.5, 2], [14, 1], [15, 0]];
const totalBars = Math.ceil(DUR / bar);
for (let b = 0; b < totalBars; b += 2) {
  const ch = chords[(b / 2) % chords.length], t0 = b * bar, section = Math.floor(b / 8);
  const p = pad(ch.map(hz), bar * 2 + 2.5);
  add(L, t0, p, 0.34); add(R, t0 + 0.011, p, 0.34);
  // bass
  for (const k of [0, 4]) { const n = pluck(hz(ch[0]), 2.6, 0.15); add(L, t0 + k * beat, n, 0.5); add(R, t0 + k * beat, n, 0.5); }
  // arpeggio (enters after the first 4 bars)
  if (b >= 4) for (let k = 0; k < 16; k++) { const note = ch[1 + ((k * 2) % 4)] + 12; const n = pluck(hz(note), 1.1, 0.55); const pan = (k % 2) ? 0.7 : 0.3; add(L, t0 + k * beat / 2, n, 0.13 * (1 - pan) * 2); add(R, t0 + k * beat / 2, n, 0.13 * pan * 2); }
  // oud melody, every other 2-bar phrase, varied by section
  if (b >= 8 && (b / 2) % 2 === 0) for (const [at, deg] of motif) { if (at >= 8) continue; const d = (deg + section) % scale.length; const n = pluck(hz(scale[d]), 1.6, 0.75); add(L, t0 + at * beat, n, 0.3); add(R, t0 + at * beat + 0.004, n, 0.26); }
  // frame drum from bar 8
  if (b >= 8) for (let k = 0; k < 8; k++) { const t = t0 + k * beat; const dum = drum(78, 0.5, false), tek = drum(420, 0.12, true); if (k % 4 === 0 || k % 8 === 3) { add(L, t, dum, 0.42); add(R, t, dum, 0.42); } if (k % 2 === 1) { add(L, t, tek, 0.1); add(R, t, tek, 0.13); } add(L, t + beat / 2, tek, 0.05); add(R, t + beat / 2, tek, 0.04); }
}
// simple stereo feedback delay for space
const dl = Math.floor(beat * 0.75 * SR);
for (let i = dl; i < N; i++) { L[i] += R[i - dl] * 0.22; R[i] += L[i - dl] * 0.22; }
// fades + normalise
let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const fi = 2 * SR, fo = 5 * SR, buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write("WAVEfmt ", 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { let g = 0.85 / peak; if (i < fi) g *= i / fi; if (i > N - fo) g *= (N - i) / fo; buf.writeInt16LE(Math.round(Math.tanh(L[i] * g * 1.2) * 30000), 44 + i * 4); buf.writeInt16LE(Math.round(Math.tanh(R[i] * g * 1.2) * 30000), 46 + i * 4); }
fs.writeFileSync(path.join(root, "public/audio/music.wav"), buf);
console.log("wrote public/audio/music.wav");
