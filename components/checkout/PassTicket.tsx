"use client";

import { Download, Printer } from "lucide-react";
import { useMemo } from "react";
import { getTown } from "@/data/aldhafra";
import { emblemSvgGroup } from "@/components/brand/sanaaMark";
import { downloadBlob, printSvg } from "@/components/market/QrCounterCard";
import { CHECKOUT_STRINGS, fill } from "@/components/checkout/strings";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { qrMatrix, qrPath } from "@/lib/qr";
import type { Booking, Listing } from "@/lib/store/types";

/**
 * Digital pass ("ticket") for a booking: logo, listing, date, group, town,
 * a REAL QR code of the pass and a Sadu band. One SVG string is shown on
 * screen (paper surface, stays light in dark mode), downloaded and printed.
 */

const C = { paper: "#FFFFFF", cream: "#F9F8F6", line: "#E4E4E7", ink: "#111827", muted: "#374151", accent: "#1E3F32" } as const;
const W = 560;
const H = 900;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** URL in the pass QR. Sellers scan it; the hub can look it up with fetchPass(code). */
export function passUrl(code: string, origin?: string) {
  const o = origin ?? (typeof window !== "undefined" ? window.location.origin : "https://sanaa-aldhafra.example");
  return `${o}/seller-hub/?pass=${encodeURIComponent(code)}`;
}

export type PassSvgInput = {
  code: string;
  url: string;
  titleEn: string;
  titleAr: string;
  dateEn: string;
  dateAr: string;
  groupEn: string;
  groupAr: string;
  townEn: string;
  townAr: string;
};

export function buildPassSvg(i: PassSvgInput): string {
  const latin = `font-family="'Plus Jakarta Sans', 'Segoe UI', Arial, sans-serif"`;
  const arabic = `font-family="'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, Arial, sans-serif"`;
  const quiet = 2;
  const m = qrMatrix(i.url, "Q");
  const units = m.length + quiet * 2;
  const qr = 250;
  const qrX = (W - qr) / 2;
  const qrY = 536;
  const perfY = 486;
  const titleSize = Math.max(20, Math.min(32, Math.floor(470 / Math.max(1, i.titleEn.length * 0.52))));
  const col = (x: number, labelEn: string, labelAr: string, vEn: string, vAr: string) =>
    [
      `<text x="${x}" y="356" ${latin} font-size="12" letter-spacing="2" fill="${C.muted}">${esc(labelEn.toUpperCase())}</text>`,
      `<text x="${x}" y="374" ${arabic} font-size="12" fill="${C.muted}">${esc(labelAr)}</text>`,
      `<text x="${x}" y="408" ${latin} font-size="20" font-weight="500" fill="${C.ink}">${esc(vEn)}</text>`,
      `<text x="${x}" y="434" ${arabic} font-size="16" fill="${C.ink}">${esc(vAr)}</text>`,
    ].join("");
  const zig = Array.from({ length: 25 }, (_, k) => `${k * 24},${H - 40} ${k * 24 + 12},${H - 54}`).join(" ");
  const dots = Array.from({ length: 21 }, (_, k) => `<circle cx="${52 + k * 22.8}" cy="${perfY}" r="2.2" fill="${C.line}"/>`).join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`,
    // ticket body with two side notches at the perforation
    `<path d="M28 2 H${W - 28} A26 26 0 0 1 ${W - 2} 28 V${perfY - 18} A18 18 0 0 0 ${W - 2} ${perfY + 18} V${H - 28} A26 26 0 0 1 ${W - 28} ${H - 2} H28 A26 26 0 0 1 2 ${H - 28} V${perfY + 18} A18 18 0 0 0 2 ${perfY - 18} V28 A26 26 0 0 1 28 2 Z" fill="${C.paper}" stroke="${C.line}" stroke-width="2"/>`,
    emblemSvgGroup(40, 38, 48, C.ink),
    `<text x="96" y="60" ${latin} font-size="17" font-weight="500" letter-spacing="3" fill="${C.ink}">SANAA AL DHAFRA</text>`,
    `<text x="96" y="84" ${arabic} font-size="15" fill="${C.muted}">صناعة الظفرة</text>`,
    `<g><rect x="${W - 40 - 132}" y="44" width="132" height="30" rx="15" fill="${C.accent}"/><text x="${W - 40 - 66}" y="64" ${latin} font-size="12" font-weight="500" letter-spacing="2.2" fill="${C.ink}" text-anchor="middle">DIGITAL PASS</text></g>`,
    // sadu band under the header
    `<rect x="40" y="112" width="${W - 80}" height="2" fill="${C.ink}"/>`,
    `<polyline points="${Array.from({ length: 20 }, (_, k) => `${40 + k * 24},${128} ${52 + k * 24},${118}`).join(" ")} ${W - 40},128" fill="none" stroke="${C.accent}" stroke-width="2.5"/>`,
    `<rect x="40" y="132" width="${W - 80}" height="2" fill="${C.ink}"/>`,
    `<text x="${W / 2}" y="206" ${latin} font-size="${titleSize}" font-weight="500" fill="${C.ink}" text-anchor="middle">${esc(i.titleEn)}</text>`,
    `<text x="${W / 2}" y="250" ${arabic} font-size="22" font-weight="500" fill="${C.ink}" text-anchor="middle" direction="rtl">${esc(i.titleAr)}</text>`,
    `<line x1="40" y1="300" x2="${W - 40}" y2="300" stroke="${C.line}" stroke-width="2"/>`,
    col(40, "Date", "التاريخ", i.dateEn, i.dateAr),
    col(232, "Group", "المجموعة", i.groupEn, i.groupAr),
    col(392, "Town", "المدينة", i.townEn, i.townAr),
    dots,
    `<rect x="${qrX - 14}" y="${qrY - 14}" width="${qr + 28}" height="${qr + 28}" rx="18" fill="#FFFFFF" stroke="${C.ink}" stroke-width="2"/>`,
    `<svg x="${qrX}" y="${qrY}" width="${qr}" height="${qr}" viewBox="0 0 ${units} ${units}" shape-rendering="crispEdges"><rect width="${units}" height="${units}" fill="#FFFFFF"/><path d="${qrPath(m, quiet)}" fill="${C.ink}"/></svg>`,
    `<text x="${W / 2}" y="${qrY + qr + 52}" ${latin} font-size="30" font-weight="500" letter-spacing="4" fill="${C.ink}" text-anchor="middle">${esc(i.code)}</text>`,
    `<rect x="0" y="${H - 62}" width="${W}" height="2" fill="${C.ink}"/><rect x="0" y="${H - 32}" width="${W}" height="2" fill="${C.ink}"/>`,
    `<polyline points="${zig}" fill="none" stroke="${C.accent}" stroke-width="3"/>`,
    `</svg>`,
  ].join("");
}

async function passPng(svg: string, scale = 2): Promise<Blob> {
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
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("png"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

type PassBooking = Pick<Booking, "passCode" | "date" | "groupSize">;

export function usePassSvg(booking: PassBooking, listing: Pick<Listing, "title" | "town"> | undefined) {
  return useMemo(() => {
    const town = listing ? getTown(listing.town) : undefined;
    const d = new Date(`${booking.date}T12:00:00Z`);
    const fmt = (loc: string) => new Intl.DateTimeFormat(loc, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(d);
    return buildPassSvg({
      code: booking.passCode,
      url: passUrl(booking.passCode),
      titleEn: listing?.title.en ?? "Sanaa Al Dhafra",
      titleAr: listing?.title.ar ?? "صناعة الظفرة",
      dateEn: fmt("en-AE"),
      dateAr: fmt("ar-AE-u-nu-latn"),
      groupEn: booking.groupSize === 1 ? "1 person" : `${booking.groupSize} people`,
      groupAr: booking.groupSize === 1 ? "شخص واحد" : `${booking.groupSize} أشخاص`,
      townEn: town?.name.en ?? "",
      townAr: town?.name.ar ?? "",
    });
  }, [booking.passCode, booking.date, booking.groupSize, listing]);
}

export function PassTicket({ booking, listing, hideActions = false, className }: { booking: PassBooking; listing: Pick<Listing, "title" | "town"> | undefined; hideActions?: boolean; className?: string }) {
  const { l } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  const svg = usePassSvg(booking, listing);
  const name = `sanaa-pass-${booking.passCode.toLowerCase()}`;
  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <div
        role="img"
        aria-label={`${fill(s.passFor, { title: listing ? l(listing.title) : "" })}. ${s.passCode}: ${booking.passCode}`}
        className="paper w-full max-w-[19rem] [&>svg]:block [&>svg]:h-auto [&>svg]:w-full [&>svg]:drop-shadow-[0_18px_30px_rgb(17_17_17/0.18)]"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {!hideActions && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            variant="secondary"
            icon={Download}
            onClick={() =>
              passPng(svg)
                .then((b) => downloadBlob(b, `${name}.png`))
                .catch(() => downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), `${name}.svg`))
            }
          >
            {s.download}
          </Button>
          <Button variant="secondary" icon={Printer} onClick={() => printSvg(svg, `${s.passTitle} ${booking.passCode}`)}>
            {s.print}
          </Button>
        </div>
      )}
    </div>
  );
}
