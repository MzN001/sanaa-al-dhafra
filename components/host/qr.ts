// PARKED (route /host redirects to /voice-sell). Use components/market/QrCounterCard + lib/qr for real QR codes.
/**
 * QR-STYLE pattern (a preview, not a scannable code — no QR library in the
 * project). 25×25 modules laid out like a version-2 QR: three finder squares
 * with separators, timing lines, one alignment square and a dark module.
 * The "data" modules are filled from a PRNG seeded by the listing, so the
 * same listing always gets the same pattern.
 */

import { emblemSvgGroup } from "@/components/brand/sanaaMark";

export const QR_SIZE = 25;

/** FNV-1a → 32-bit seed. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 PRNG. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** true = dark module. */
export function qrMatrix(seed: string): boolean[][] {
  const n = QR_SIZE;
  const m: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const set = (r: number, c: number, v: boolean) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    m[r][c] = v;
    reserved[r][c] = true;
  };

  // Finder squares (7×7) + 1-module white separators.
  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const ring = inside && (r === 0 || r === 6 || c === 0 || c === 6);
        const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        set(r0 + r, c0 + c, ring || core);
      }
    }
  };
  finder(0, 0);
  finder(0, n - 7);
  finder(n - 7, 0);

  // Timing patterns.
  for (let i = 8; i < n - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  // Alignment square centred at (18, 18).
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      set(18 + r, 18 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
    }
  }

  // Dark module.
  set(n - 8, 8, true);

  // Seeded data modules.
  const next = rng(hash(seed || "murshid"));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!reserved[r][c]) m[r][c] = next() < 0.48;
    }
  }
  return m;
}

/** One SVG path for all dark modules (module = 1 unit), offset by `quiet` units. */
export function qrPath(matrix: boolean[][], quiet = 0): string {
  let d = "";
  matrix.forEach((row, r) =>
    row.forEach((dark, c) => {
      if (dark) d += `M${c + quiet} ${r + quiet}h1v1h-1z`;
    }),
  );
  return d;
}

/* ------------------------------------------------ printable card (SVG file) */

/**
 * Brand colours for the DOWNLOADED file only. A standalone SVG can't read the
 * app's CSS variables, so these mirror the :root tokens in app/globals.css.
 */
const PRINT = {
  card: "#FFFFFF",
  line: "#E7E0D5",
  sand: "#F8F5F0",
  ink: "#18181B",
  muted: "#57534E",
  terracotta: "#C26D3A",
} as const;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export type QrCardSvgInput = {
  name: string;
  taglineEn: string;
  taglineAr: string;
  townEn: string;
  townAr: string;
  seed: string;
  previewNoteEn: string;
  previewNoteAr: string;
  scanEn: string;
  scanAr: string;
};

/** Full printable QR card (600×860) as an SVG string, for "Save QR card". */
export function buildQrCardSvg(input: QrCardSvgInput): string {
  const W = 600;
  const H = 860;
  const font = `font-family="Readex Pro, Segoe UI, Tahoma, Arial, sans-serif"`;
  const nameSize = Math.max(22, Math.min(40, Math.floor(520 / Math.max(1, input.name.length * 0.56))));
  const quiet = 2;
  const qrUnits = QR_SIZE + quiet * 2;
  const qrPx = 330;
  const qrX = (W - qrPx) / 2;
  const qrY = 300;
  const path = qrPath(qrMatrix(input.seed), quiet);

  const emblem = emblemSvgGroup(48, 50, 54, PRINT.ink);

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="36" fill="${PRINT.card}" stroke="${PRINT.line}" stroke-width="2"/>`,
    emblem,
    `<text x="120" y="88" ${font} font-size="22" font-weight="600" fill="${PRINT.ink}">Sanaa Al Dhafra</text>`,
    `<text x="${W - 48}" y="88" ${font} font-size="22" font-weight="600" fill="${PRINT.ink}" text-anchor="end" direction="rtl">صناعة الظفرة</text>`,
    `<line x1="48" y1="132" x2="${W - 48}" y2="132" stroke="${PRINT.line}" stroke-width="2"/>`,
    `<text x="${W / 2}" y="${190}" ${font} font-size="${nameSize}" font-weight="700" fill="${PRINT.ink}" text-anchor="middle">${esc(input.name)}</text>`,
    `<text x="${W / 2}" y="232" ${font} font-size="20" fill="${PRINT.muted}" text-anchor="middle">${esc(input.taglineEn)}</text>`,
    `<text x="${W / 2}" y="266" ${font} font-size="20" fill="${PRINT.muted}" text-anchor="middle" direction="rtl">${esc(input.taglineAr)}</text>`,
    `<rect x="${qrX - 14}" y="${qrY - 14}" width="${qrPx + 28}" height="${qrPx + 28}" rx="24" fill="${PRINT.sand}" stroke="${PRINT.line}" stroke-width="2"/>`,
    `<svg x="${qrX}" y="${qrY}" width="${qrPx}" height="${qrPx}" viewBox="0 0 ${qrUnits} ${qrUnits}" shape-rendering="crispEdges">`,
    `<rect width="${qrUnits}" height="${qrUnits}" fill="${PRINT.card}"/>`,
    `<path d="${path}" fill="${PRINT.ink}"/>`,
    `</svg>`,
    `<text x="${W / 2}" y="${qrY + qrPx + 62}" ${font} font-size="22" font-weight="600" fill="${PRINT.ink}" text-anchor="middle">${esc(input.scanEn)}</text>`,
    `<text x="${W / 2}" y="${qrY + qrPx + 96}" ${font} font-size="22" font-weight="600" fill="${PRINT.ink}" text-anchor="middle" direction="rtl">${esc(input.scanAr)}</text>`,
    `<text x="${W / 2}" y="${qrY + qrPx + 148}" ${font} font-size="20" fill="${PRINT.muted}" text-anchor="middle">${esc(input.townEn)} · ${esc(input.townAr)}</text>`,
    `<text x="${W / 2}" y="${H - 40}" ${font} font-size="15" fill="${PRINT.muted}" text-anchor="middle">${esc(input.previewNoteEn)} · ${esc(input.previewNoteAr)}</text>`,
    `</svg>`,
  ].join("");
}

/** Trigger a download of an SVG string via a Blob URL. */
export function downloadSvg(svg: string, filename: string) {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Filesystem-safe slug ("Umm Saeed's Kitchen" → "umm-saeeds-kitchen"); falls back for Arabic-only names. */
export function slugify(s: string): string {
  const slug = s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug || "my-place";
}
