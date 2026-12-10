/**
 * REAL, scannable QR codes (the `qrcode` package), rendered as our own SVG so
 * they can be themed, embedded in cards and downloaded. Server- and
 * client-safe (no DOM).
 *
 *   qrMatrix("https://…")                        → boolean[][] (true = dark)
 *   qrPath(matrix, quiet)                        → one SVG path, 1 unit per module
 *   qrSvgString("https://…", { size: 240 })      → standalone <svg>
 *
 * Keep QR codes dark-on-light (ink on white/cream) — inverted codes scan badly.
 */

import QRCode from "qrcode";

export type QrLevel = "L" | "M" | "Q" | "H";

export function qrMatrix(text: string, level: QrLevel = "M"): boolean[][] {
  const qr = QRCode.create(text || " ", { errorCorrectionLevel: level });
  const n = qr.modules.size;
  const data = qr.modules.data;
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => Boolean(data[r * n + c])));
}

/** One SVG path for all dark modules (module = 1 unit), offset by `quiet` units. */
export function qrPath(matrix: boolean[][], quiet = 4): string {
  let d = "";
  matrix.forEach((row, r) => {
    let c = 0;
    while (c < row.length) {
      if (!row[c]) {
        c++;
        continue;
      }
      const start = c;
      while (c < row.length && row[c]) c++;
      d += `M${start + quiet} ${r + quiet}h${c - start}v1h-${c - start}z`;
    }
  });
  return d;
}

export type QrSvgOptions = { size?: number; color?: string; background?: string; quiet?: number; level?: QrLevel };

export function qrSvgString(text: string, opts: QrSvgOptions = {}): string {
  const quiet = opts.quiet ?? 4;
  const m = qrMatrix(text, opts.level);
  const units = m.length + quiet * 2;
  const size = opts.size ?? 240;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${units} ${units}" width="${size}" height="${size}" shape-rendering="crispEdges">` +
    `<rect width="${units}" height="${units}" fill="${opts.background ?? "#FFFFFF"}"/>` +
    `<path d="${qrPath(m, quiet)}" fill="${opts.color ?? "#111111"}"/></svg>`
  );
}
