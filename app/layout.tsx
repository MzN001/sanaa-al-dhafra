import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans } from "next/font/google";
import { AppShell } from "@/components/shell/AppShell";
// PWA (impact/offline agent): service worker (production only) + offline notice.
import { PwaRoot } from "@/components/pwa/PwaRoot";
import { PREFS_BOOT_SCRIPT, THEME_COLORS } from "@/lib/boot";
import { PrefsProvider } from "@/lib/prefs";
import { StoreProvider } from "@/lib/store/client";
import "./globals.css";

/** All Arabic text (UI and headings). */
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

/** All Latin text: UI, headings, the wordmark. */
const latin = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-latin",
  display: "swap",
  // No metric-adjusted fallback face (local Arial): it would catch Arabic
  // glyphs before IBM Plex Sans Arabic does.
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: {
    default: "Sanaa Al Dhafra | صناعة الظفرة",
    template: "%s · Sanaa Al Dhafra",
  },
  description:
    "Sanaa Al Dhafra — a bilingual heritage marketplace for the Al Dhafra region of Abu Dhabi: local products, home kitchens, farm visits, crafts and guided experiences, listed by the people who make them.",
  applicationName: "Sanaa Al Dhafra",
  appleWebApp: { capable: true, title: "Sanaa", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: THEME_COLORS.light,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr" data-text="normal" data-contrast="normal" suppressHydrationWarning className={`${latin.variable} ${arabic.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_BOOT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>
        <PrefsProvider>
          <StoreProvider>
            <AppShell>{children}</AppShell>
            {/* PWA: see components/pwa/PwaRoot.tsx */}
            <PwaRoot />
          </StoreProvider>
        </PrefsProvider>
      </body>
    </html>
  );
}
