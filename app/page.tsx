import { LandingScreen } from "@/components/landing/LandingScreen";

/**
 * "/" — landing page (full-bleed: AppShell adds no padding here).
 * A plain page (no server-only code), so it exports as index.html in the
 * static mobile build; the intro plays and reveals into it.
 */
export default function Home() {
  return <LandingScreen />;
}
