import { Img, staticFile } from "remotion";
import { H, W } from "./theme";

/** Output of scripts/track-screen.mjs: for each clip frame (1-based), the phone screen's corners as fractions of the frame. */
export type RawTrack = Record<string, { q: number[][]; fill: number }>;
type Pt = [number, number];
type Quad = [Pt, Pt, Pt, Pt];
export type Track = { frames: number[]; quads: Map<number, Quad>; first: number; last: number };

/** The clips are 848x480 and are drawn to cover the 1920x1080 frame. */
const CLIP_H = (W * 480) / 848;
const toPx = ([x, y]: number[]): Pt => [x * W, y * CLIP_H - (CLIP_H - H) / 2];

/** Keeps only frames where the whole screen is inside the picture (later frames are extrapolated). */
export function buildTrack(raw: RawTrack, from = 0): Track {
  const frames = Object.keys(raw)
    .map(Number)
    .filter((k) => k >= from && raw[k].q.every(([x, y]) => x > 0.012 && x < 0.988 && y > 0.012 && y < 0.988))
    .sort((a, b) => a - b);
  const quads = new Map<number, Quad>();
  for (const k of frames) quads.set(k, raw[k].q.map(toPx) as Quad);
  return { frames, quads, first: frames[0], last: frames[frames.length - 1] };
}

const lerpQ = (a: Quad, b: Quad, t: number): Quad => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * t, p[1] + (b[i][1] - p[1]) * t]) as Quad;
const centre = (q: Quad): Pt => [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4];
const size = (q: Quad) => Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1]);

function sample(tr: Track, f: number): Quad {
  const c = Math.min(tr.last, Math.max(tr.first, f));
  let a = tr.first, b = tr.last;
  for (const k of tr.frames) { if (k <= c) a = k; if (k >= c) { b = k; break; } }
  const qa = tr.quads.get(a)!, qb = tr.quads.get(b)!;
  return a === b ? qa : lerpQ(qa, qb, (c - a) / (b - a));
}

/** Screen corners at a (fractional, 1-based) clip frame; null before the screen is trackable. */
export function quadAt(tr: Track, f: number): Quad | null {
  if (f < tr.first) return null;
  if (f <= tr.last) {
    // light smoothing against tracker jitter
    const a = sample(tr, f - 1.5), b = sample(tr, f), c = sample(tr, f + 1.5);
    return b.map((p, i) => [(a[i][0] + 2 * p[0] + c[i][0]) / 4, (a[i][1] + 2 * p[1] + c[i][1]) / 4]) as Quad;
  }
  // past the last frame where the whole screen was visible: keep it growing at the same rate
  const base = sample(tr, tr.last), ref = sample(tr, tr.last - 5);
  const g = Math.pow(size(base) / size(ref), 1 / 5), k = Math.pow(g, f - tr.last);
  const cb = centre(base), cr = centre(ref);
  const drift = Math.min(1, (f - tr.last) / 12);
  const cx = cb[0] + ((cb[0] - cr[0]) / 5) * (f - tr.last) * (1 - drift) + (W / 2 - cb[0]) * drift * 0.6;
  const cy = cb[1] + ((cb[1] - cr[1]) / 5) * (f - tr.last) * (1 - drift) + (H / 2 - cb[1]) * drift * 0.6;
  return base.map((p) => [cx + (p[0] - cb[0]) * k, cy + (p[1] - cb[1]) * k]) as Quad;
}

/** CSS matrix3d that maps a w×h box onto the four corners (tl, tr, br, bl). */
function homography(w: number, h: number, q: Quad): string {
  const src: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]];
  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = q[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < 8; r++) {
      if (r === c) continue;
      const m = A[r][c] / A[c][c];
      for (let k = c; k < 9; k++) A[r][k] -= m * A[c][k];
    }
  }
  const s = A.map((row, i) => row[8] / row[i]);
  return `matrix3d(${s[0]},${s[3]},0,${s[6]},${s[1]},${s[4]},0,${s[7]},0,0,1,0,${s[2]},${s[5]},0,1)`;
}

/** The real site, pinned onto the phone screen in an animated clip. `at` is the 0-based clip position. */
export function PinnedScreen({ track, at, src, opacity = 1 }: { track: Track; at: number; src: string; opacity?: number }) {
  const q = quadAt(track, at + 1);
  if (!q || opacity <= 0) return null;
  const w = 390, h = 844;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: homography(w, h, q), opacity, borderRadius: 34, overflow: "hidden", background: "#E3EDE5" }}>
      <Img src={staticFile(src)} style={{ width: w, height: h, display: "block" }} />
    </div>
  );
}
