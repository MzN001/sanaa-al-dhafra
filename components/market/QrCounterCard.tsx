"use client";

import { Download, Image as ImageIcon, Printer } from "lucide-react";
import { useMemo } from "react";
import { getTown } from "@/data/aldhafra";
import { emblemSvgGroup } from "@/components/brand/sanaaMark";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { formatAED, translate, useT } from "@/lib/i18n";
import { qrMatrix, qrPath } from "@/lib/qr";
import type { Listing } from "@/lib/store/types";

/**
 * Printable seller QR counter card with the Sanaa logo and a REAL scannable
 * QR code (error correction H, the mark sits in a small cream window in the
 * centre). Paper surface: stays light in dark mode.
 *
 *   <QrCounterCard listing={l} url={listingUrl(l.id)} />
 *   <QrCounterCard title={{ en: "Umm Saeed", ar: "أم سعيد" }} url="https://…" />   // seller-level card
 */
export type QrCounterCardProps = {
  /** URL encoded in the QR (absolute). */
  url: string;
  listing?: Listing;
  /** Used when no listing is given (e.g. a seller card). */
  title?: { en: string; ar: string };
  subtitle?: { en: string; ar: string };
  /** Hide the download/print buttons. */
  hideActions?: boolean;
  className?: string;
};

const C = { cream: "#F9F8F6", card: "#FFFFFF", line: "#E4E4E7", ink: "#111827", muted: "#374151", accent: "#1E3F32" } as const;
const W = 600;
const H = 860;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export type CounterCardInput = {
  url: string;
  titleEn: string;
  titleAr: string;
  lineEn: string;
  lineAr: string;
  kindEn?: string;
  scanEn: string;
  scanAr: string;
};

/** The full card as a standalone SVG string (600×860). */
export function buildCounterCardSvg(i: CounterCardInput): string {
  const latin = `font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif"`;
  const arabic = `font-family="'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif"`;
  const quiet = 3;
  const m = qrMatrix(i.url, "H");
  const units = m.length + quiet * 2;
  const qrPx = 340;
  const qrX = (W - qrPx) / 2;
  const qrY = 286;
  const titleSize = Math.max(22, Math.min(38, Math.floor(520 / Math.max(1, i.titleEn.length * 0.55))));
  const zig = Array.from({ length: 26 }, (_, k) => `${k * 24},${H - 46} ${k * 24 + 12},${H - 62}`).join(" ");
  const win = 70; // centre window (px) — well inside H-level error correction (~30%)
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="28" fill="${C.cream}" stroke="${C.line}" stroke-width="2"/>`,
    emblemSvgGroup(48, 40, 54, C.ink),
    `<text x="112" y="66" ${latin} font-size="19" font-weight="500" letter-spacing="3.2" fill="${C.ink}">SANAA AL DHAFRA</text>`,
    `<text x="112" y="92" ${arabic} font-size="17" font-weight="500" fill="${C.muted}">صناعة الظفرة</text>`,
    i.kindEn
      ? `<g><rect x="${W - 48 - 128}" y="50" width="128" height="30" rx="15" fill="${C.ink}"/><text x="${W - 48 - 64}" y="70" ${latin} font-size="12" font-weight="500" letter-spacing="2.2" fill="${C.cream}" text-anchor="middle">${esc(i.kindEn.toUpperCase())}</text></g>`
      : "",
    `<line x1="48" y1="122" x2="${W - 48}" y2="122" stroke="${C.line}" stroke-width="2"/>`,
    `<text x="${W / 2}" y="180" ${latin} font-size="${titleSize}" font-weight="500" fill="${C.ink}" text-anchor="middle">${esc(i.titleEn)}</text>`,
    `<text x="${W / 2}" y="222" ${arabic} font-size="24" font-weight="500" fill="${C.ink}" text-anchor="middle" direction="rtl">${esc(i.titleAr)}</text>`,
    `<text x="${W / 2}" y="254" ${latin} font-size="16" fill="${C.muted}" text-anchor="middle">${esc(i.lineEn)} · <tspan ${arabic} direction="rtl">${esc(i.lineAr)}</tspan></text>`,
    `<rect x="${qrX - 16}" y="${qrY - 16}" width="${qrPx + 32}" height="${qrPx + 32}" rx="22" fill="#FFFFFF" stroke="${C.ink}" stroke-width="2"/>`,
    `<svg x="${qrX}" y="${qrY}" width="${qrPx}" height="${qrPx}" viewBox="0 0 ${units} ${units}" shape-rendering="crispEdges"><rect width="${units}" height="${units}" fill="#FFFFFF"/><path d="${qrPath(m, quiet)}" fill="${C.ink}"/></svg>`,
    `<rect x="${W / 2 - win / 2}" y="${qrY + qrPx / 2 - win / 2}" width="${win}" height="${win}" rx="12" fill="#FFFFFF"/>`,
    emblemSvgGroup(W / 2 - 25, qrY + qrPx / 2 - 27, 54, C.ink),
    `<text x="${W / 2}" y="${qrY + qrPx + 62}" ${latin} font-size="22" font-weight="500" fill="${C.ink}" text-anchor="middle">${esc(i.scanEn)}</text>`,
    `<text x="${W / 2}" y="${qrY + qrPx + 96}" ${arabic} font-size="21" font-weight="500" fill="${C.ink}" text-anchor="middle" direction="rtl">${esc(i.scanAr)}</text>`,
    `<line x1="${W / 2 - 24}" y1="${qrY + qrPx + 118}" x2="${W / 2 + 24}" y2="${qrY + qrPx + 118}" stroke="${C.accent}" stroke-width="3"/>`,
    `<g><rect x="0" y="${H - 70}" width="${W}" height="2" fill="${C.ink}"/><rect x="0" y="${H - 40}" width="${W}" height="2" fill="${C.ink}"/>`,
    `<polyline points="${zig}" fill="none" stroke="${C.accent}" stroke-width="3"/></g>`,
    `</svg>`,
  ].join("");
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** SVG string → PNG blob (2× scale) via canvas. Web fonts fall back to system fonts inside SVG images. */
export async function svgToPng(svg: string, scale = 2): Promise<Blob> {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("svg_load"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("png"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Print just the card (hidden iframe; no pop-up). */
export function printSvg(svg: string, title = "Sanaa Al Dhafra QR card") {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(
    `<!doctype html><html><head><title>${esc(title)}</title><style>@page{margin:12mm}html,body{margin:0;height:100%}body{display:grid;place-items:center}svg{width:100%;max-width:120mm;height:auto}</style></head><body>${svg}</body></html>`,
  );
  doc.close();
  window.setTimeout(() => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    window.setTimeout(() => frame.remove(), 1000);
  }, 150);
}

export function QrCounterCard({ url, listing, title, subtitle, hideActions = false, className }: QrCounterCardProps) {
  const { t } = useT();
  const svg = useMemo(() => {
    const town = listing ? getTown(listing.town) : undefined;
    const price = listing
      ? {
          en: `${formatAED("en", listing.priceAED)} ${translate("en", `common.per.${listing.priceUnit}`)} · ${town!.name.en}`,
          ar: `${town!.name.ar}`,
        }
      : (subtitle ?? { en: "Al Dhafra", ar: "الظفرة" });
    return buildCounterCardSvg({
      url,
      titleEn: listing?.title.en ?? title?.en ?? "Sanaa Al Dhafra",
      titleAr: listing?.title.ar ?? title?.ar ?? "صناعة الظفرة",
      lineEn: price.en,
      lineAr: price.ar,
      kindEn: listing ? (listing.kind === "product" ? "Product" : "Experience") : undefined,
      scanEn: translate("en", "qr.scan"),
      scanAr: translate("en", "qr.scanAr"),
    });
  }, [url, listing, title, subtitle]);

  const base = `sanaa-qr-${(listing?.id ?? title?.en ?? "card").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`;

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <div
        className="paper w-full max-w-[22rem] overflow-hidden rounded-[22px] shadow-float [&>svg]:block [&>svg]:h-auto [&>svg]:w-full"
        role="img"
        aria-label={`${t("qr.title")}: ${listing?.title.en ?? title?.en ?? ""}`}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {!hideActions && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="primary" icon={Printer} onClick={() => printSvg(svg)}>
            {t("qr.print")}
          </Button>
          <Button variant="secondary" icon={Download} onClick={() => downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `${base}.svg`)}>
            {t("qr.downloadSvg")}
          </Button>
          <Button
            variant="secondary"
            icon={ImageIcon}
            onClick={() =>
              svgToPng(svg)
                .then((b) => downloadBlob(b, `${base}.png`))
                .catch(() => undefined)
            }
          >
            {t("qr.downloadPng")}
          </Button>
        </div>
      )}
    </div>
  );
}
