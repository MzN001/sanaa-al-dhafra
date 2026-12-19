import { CalendarDays, Compass, HeartHandshake, Map as MapIcon, Mic, Route, Stamp, Store, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { TKey } from "@/lib/i18n";

/**
 * Route map (all routes use trailing slashes in links: `${href}/`, except
 * hash links on "/").
 *
 *   /              LandingScreen (components/landing)       — #how anchor
 *   /plan          PlanScreen (trip planner, components/landing)
 *   /explore       ExploreScreen (map + routes)
 *   /marketplace   MarketplaceScreen (components/marketplace)
 *   /events        EventsScreen (festivals and public events, data/events.ts)
 *   /voice-sell    VoiceSellScreen (components/voice)
 *   /seller-hub    SellerHubScreen (components/seller)
 *   /passport      PassportScreen
 *   /impact        ImpactScreen
 *   /directory  →  redirect to /marketplace/
 *   /host       →  redirect to /voice-sell/
 */
export type NavHref = "/#how" | "/plan" | "/explore" | "/marketplace" | "/events" | "/voice-sell" | "/seller-hub" | "/passport" | "/impact";

export type NavItem = {
  href: NavHref;
  label: TKey;
  icon: LucideIcon;
  /** Only in the menu sheet (<1280px); the desktop bar already shows it as a CTA button. */
  menuOnly?: boolean;
};

/** Primary links in the top navbar (≥1280px) and at the top of the menu sheet. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/#how", label: "nav.howItWorks", icon: Workflow },
  { href: "/plan", label: "nav.planTrip", icon: Compass, menuOnly: true },
  { href: "/explore", label: "nav.exploreRoutes", icon: Route },
  { href: "/marketplace", label: "nav.marketplace", icon: Store },
  { href: "/events", label: "nav.events", icon: CalendarDays },
  { href: "/voice-sell", label: "nav.voiceListing", icon: Mic },
  { href: "/seller-hub", label: "nav.sellerHub", icon: MapIcon },
];

/** Secondary destinations: menu sheet + footer only. */
export const NAV_SECONDARY: NavItem[] = [
  { href: "/passport", label: "nav.passport", icon: Stamp },
  { href: "/impact", label: "nav.impact", icon: HeartHandshake },
];

/** Call-to-action targets in the navbar / menu sheet. */
export const NAV_CTA = {
  planTrip: { href: "/plan/", label: "nav.planTrip" as TKey },
  becomeSeller: { href: "/voice-sell/", label: "nav.becomeSeller" as TKey },
} as const;

/** Link target for a nav href (trailing slash for pages; hash links as-is). */
export function navTarget(href: string): string {
  return href.includes("#") ? href : `${href}/`;
}

/** Active-route test that tolerates trailingSlash: true. Hash links are never "active". */
export function isActive(pathname: string | null, href: string): boolean {
  if (!pathname || href.includes("#")) return false;
  const p = pathname.replace(/\/+$/, "") || "/";
  return p === href || p.startsWith(`${href}/`);
}
