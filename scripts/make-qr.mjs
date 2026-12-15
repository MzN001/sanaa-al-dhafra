// Builds public/qr-sanaa.png: the site's QR code with the Sanaa mark in the
// centre and the brand name underneath. Run: node scripts/make-qr.mjs
import QRCode from "qrcode";
import sharp from "sharp";

const URL = "https://sanaa-al-dhafra.vercel.app";
const GREEN = "#1e3f32";
const W = 1024;
const LABEL_H = 190;

// Level H keeps the code readable with the centre covered by the logo.
const qr = await QRCode.toBuffer(URL, { errorCorrectionLevel: "H", margin: 3, width: W, color: { dark: GREEN, light: "#ffffff" } });

const plate = Math.round(W * 0.2);
const markH = Math.round(plate * 0.74);
const mark = await sharp("public/logo-sanaa-mark.png").resize({ height: markH }).ensureAlpha().toBuffer({ resolveWithObject: true });
// Tint the mark brand green, keeping its own transparency.
const alpha = await sharp(mark.data).extractChannel("alpha").toBuffer();
const tinted = await sharp({ create: { width: mark.info.width, height: mark.info.height, channels: 3, background: GREEN } })
  .joinChannel(alpha)
  .png()
  .toBuffer();
const plateSvg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${plate}" height="${plate}"><rect width="${plate}" height="${plate}" rx="${plate * 0.2}" fill="#fff"/></svg>`,
);
const label = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${LABEL_H}">
    <rect width="${W}" height="${LABEL_H}" fill="#fff"/>
    <text x="${W / 2}" y="62" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="56" font-weight="600" letter-spacing="9" fill="${GREEN}">SANAA AL DHAFRA</text>
    <text x="${W / 2}" y="138" text-anchor="middle" font-family="Segoe UI, Tahoma, Arial, sans-serif" font-size="52" font-weight="600" fill="${GREEN}" direction="rtl">صناعة الظفرة</text>
  </svg>`,
);

const code = await sharp(qr)
  .composite([
    { input: plateSvg, left: Math.round((W - plate) / 2), top: Math.round((W - plate) / 2) },
    { input: tinted, left: Math.round((W - mark.info.width) / 2), top: Math.round((W - mark.info.height) / 2) },
  ])
  .png()
  .toBuffer();

await sharp({ create: { width: W, height: W + LABEL_H, channels: 3, background: "#ffffff" } })
  .composite([
    { input: code, left: 0, top: 0 },
    { input: label, left: 0, top: W - 30 },
  ])
  .png()
  .toFile("public/qr-sanaa.png");
console.log("wrote public/qr-sanaa.png");
