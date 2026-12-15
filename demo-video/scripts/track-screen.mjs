// Finds the glowing white phone screen in each frame of a clip and writes its four corners
// (as fractions of the frame) to src/tracks/<clip>.json, so the video can put the real site on it.
// usage: node scripts/track-screen.mjs <clip> <firstFrame> [debugSheet.jpg]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const sharp = require("../../node_modules/sharp");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [clip, firstArg, debug] = process.argv.slice(2);
const first = Number(firstArg || 1);
const dir = path.join(root, "public/clips", clip);
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".jpg")).sort();
const TH = Number(process.env.TH || 246);
const out = {};
let prev = null;
for (let fi = first - 1; fi < files.length; fi++) {
  const { data, info } = await sharp(path.join(dir, files[fi])).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, mask = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (data[i * 3] >= TH && data[i * 3 + 1] >= TH && data[i * 3 + 2] >= TH) mask[i] = 1;
  // connected components
  const seen = new Uint8Array(W * H); let best = null;
  const stack = new Int32Array(W * H);
  for (let s = 0; s < W * H; s++) {
    if (!mask[s] || seen[s]) continue;
    let sp = 0, n = 0, sx = 0, sy = 0; stack[sp++] = s; seen[s] = 1;
    let tl = [0, 0, 1e9], br = [0, 0, -1e9], tr = [0, 0, -1e9], bl = [0, 0, 1e9];
    while (sp) {
      const p = stack[--sp], x = p % W, y = (p - x) / W; n++; sx += x; sy += y;
      if (x + y < tl[2]) tl = [x, y, x + y]; if (x + y > br[2]) br = [x, y, x + y];
      if (x - y > tr[2]) tr = [x, y, x - y]; if (x - y < bl[2]) bl = [x, y, x - y];
      if (x > 0 && mask[p - 1] && !seen[p - 1]) { seen[p - 1] = 1; stack[sp++] = p - 1; }
      if (x < W - 1 && mask[p + 1] && !seen[p + 1]) { seen[p + 1] = 1; stack[sp++] = p + 1; }
      if (y > 0 && mask[p - W] && !seen[p - W]) { seen[p - W] = 1; stack[sp++] = p - W; }
      if (y < H - 1 && mask[p + W] && !seen[p + W]) { seen[p + W] = 1; stack[sp++] = p + W; }
    }
    if (n < 600) continue;
    const q = [tl, tr, br, bl];
    let area = 0; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; area += a[0] * b[1] - b[0] * a[1]; }
    area = Math.abs(area) / 2;
    const solidity = n / Math.max(1, area);
    // prefer solid blobs, and blobs near the previous position
    let score = n * Math.min(1, solidity);
    if (prev) { const d = Math.hypot(sx / n - prev[0], sy / n - prev[1]); score /= 1 + d / 60; }
    if (solidity > 0.72 && (!best || score > best.score)) best = { score, n, q, c: [sx / n, sy / n], solidity };
  }
  if (best) { prev = best.c; out[fi + 1] = { q: best.q.map(([x, y]) => [+(x / W).toFixed(4), +(y / H).toFixed(4)]), fill: +(best.n / (W * H)).toFixed(3) }; }
}
fs.mkdirSync(path.join(root, "src/tracks"), { recursive: true });
fs.writeFileSync(path.join(root, "src/tracks", clip + ".json"), JSON.stringify(out));
const keys = Object.keys(out).map(Number);
console.log(clip, "tracked", keys.length, "frames", keys[0], "to", keys[keys.length - 1], "fill at end", out[keys[keys.length - 1]]?.fill);
if (debug) {
  const pick = []; for (let i = 0; i < 12; i++) pick.push(keys[Math.floor(i * (keys.length - 1) / 11)]);
  const comps = [];
  for (let i = 0; i < pick.length; i++) {
    const k = pick[i], q = out[k].q, w = 480, h = 272;
    const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><polygon points="${q.map(([x, y]) => `${x * w},${y * h}`).join(" ")}" fill="rgba(255,0,0,0.25)" stroke="red" stroke-width="2"/><text x="6" y="18" fill="yellow" font-size="16">${k}</text></svg>`;
    const img = await sharp(path.join(dir, String(k).padStart(3, "0") + ".jpg")).resize(w, h).composite([{ input: Buffer.from(svg) }]).toBuffer();
    comps.push({ input: img, left: (i % 4) * w, top: Math.floor(i / 4) * h });
  }
  await sharp({ create: { width: 1920, height: 816, channels: 3, background: "#000" } }).composite(comps).jpeg({ quality: 82 }).toFile(debug);
}
