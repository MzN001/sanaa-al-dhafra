/**
 * Which listings visitors see. The invented SAMPLE listings stay in the store
 * (the sample orders, bookings and the Impact baseline refer to them) but are
 * hidden from every visitor view while this is false: marketplace, map, home
 * page, trip planner and Ask Sanaa then show real businesses and real sellers'
 * listings only. Set to true to bring the samples back.
 */
import type { Listing } from "@/lib/store/types";

export const SHOW_SAMPLES = false;

export function visibleListings<T extends Pick<Listing, "sample">>(listings: T[]): T[] {
  return SHOW_SAMPLES ? listings : listings.filter((l) => !l.sample);
}
