"use client";

/**
 * Off-season return alerts the visitor switched on (per device, localStorage).
 * The alerts themselves are static (RETURN_ALERTS in lib/store/seed.ts).
 *
 *   const { active, isOn, toggle } = useReturnAlerts();
 *   activateReturnAlerts(["mangrove-tides-apr-2027"]);   // e.g. after a booking
 */

import { useCallback, useSyncExternalStore } from "react";
import { RETURN_ALERTS } from "@/lib/store/seed";
import type { Listing, ReturnAlert } from "@/lib/store/types";

const KEY = "sanaa:return-alerts:v1";
const VALID = new Set(RETURN_ALERTS.map((a) => a.id));
const EMPTY: string[] = [];

let cache: string[] = EMPTY;
let cacheRaw: string | null = null;
const listeners = new Set<() => void>();

function read(): string[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    try {
      const v = raw ? (JSON.parse(raw) as unknown) : [];
      cache = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && VALID.has(x)) : EMPTY;
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}

function write(ids: string[]) {
  const raw = JSON.stringify(ids);
  cache = ids;
  cacheRaw = raw;
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    /* private mode: memory only */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** Switch alerts on (idempotent). Usable outside React. */
export function activateReturnAlerts(ids: string[]) {
  const cur = read();
  const next = [...cur, ...ids.filter((id) => VALID.has(id) && !cur.includes(id))];
  if (next.length !== cur.length) write(next);
}

/** Alerts that fit a listing: same town, or a category the code covers. Falls back to all. */
export function relevantAlerts(listing: Pick<Listing, "town" | "category">): ReturnAlert[] {
  const hit = RETURN_ALERTS.filter((a) => a.town === listing.town || a.categories?.includes(listing.category));
  return hit.length ? hit : RETURN_ALERTS;
}

export function useReturnAlerts() {
  const active = useSyncExternalStore(subscribe, read, () => EMPTY);
  const toggle = useCallback((id: string) => {
    const cur = read();
    write(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
  }, []);
  const isOn = useCallback((id: string) => active.includes(id), [active]);
  return { active, isOn, toggle, alerts: RETURN_ALERTS };
}
