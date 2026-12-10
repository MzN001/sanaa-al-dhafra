"use client";

/**
 * Passport state: the seed stamps from data/aldhafra.ts, plus the stamps the
 * visitor collects on this device (persisted in localStorage).
 *
 * Hydration-safe: useSyncExternalStore with an empty server snapshot, so the
 * server render and the first client render both show the seed state.
 */

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { getTown, passportStamps } from "@/data/aldhafra";
import type { PassportStamp, StampStatus, Town, TownId } from "@/data/aldhafra";

const STORAGE_KEY = "murshid.passport.v1";

type Stored = {
  /** Towns the visitor stamped on this device → ISO date (YYYY-MM-DD). */
  stamps: Partial<Record<TownId, string>>;
  /** Off-season return pass held. */
  returnPass: boolean;
  /**
   * Stamps earned from a marketplace booking (stampFromBooking) → { date, bookingId }.
   * Any town may be stamped this way, including seed-"locked" ones.
   */
  bookings: Partial<Record<TownId, { date: string; bookingId: string }>>;
};

const EMPTY: Stored = { stamps: {}, returnPass: false, bookings: {} };

/** Grid order (west-east tour order used in the brief). */
export const TOWN_ORDER: TownId[] = ["liwa", "madinat-zayed", "al-marfa", "ghayathi", "al-sila", "delma"];

const stampable = new Set(passportStamps.filter((s) => s.status === "unlocked").map((s) => s.town));

let cache: Stored = EMPTY;
let cacheRaw: string | null = null;
const listeners = new Set<() => void>();

function parse(raw: string | null): Stored {
  if (!raw) return EMPTY;
  try {
    const p = JSON.parse(raw) as Partial<Stored>;
    const stamps: Stored["stamps"] = {};
    if (p.stamps && typeof p.stamps === "object") {
      for (const [k, v] of Object.entries(p.stamps)) {
        if (stampable.has(k as TownId) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) stamps[k as TownId] = v;
      }
    }
    const bookings: Stored["bookings"] = {};
    if (p.bookings && typeof p.bookings === "object") {
      for (const [k, v] of Object.entries(p.bookings)) {
        if (TOWN_ORDER.includes(k as TownId) && v && typeof v.date === "string" && typeof v.bookingId === "string") bookings[k as TownId] = { date: v.date, bookingId: v.bookingId };
      }
    }
    return { stamps, returnPass: p.returnPass === true, bookings };
  } catch {
    return EMPTY;
  }
}

function getSnapshot(): Stored {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return cache;
  }
  if (raw !== cacheRaw) {
    cacheRaw = raw;
    cache = parse(raw);
  }
  return cache;
}

const getServerSnapshot = () => EMPTY;

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function write(next: Stored) {
  const raw = JSON.stringify(next);
  cache = next;
  cacheRaw = raw;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    /* private mode: keep in memory */
  }
  listeners.forEach((l) => l());
}

/** Today in Al Dhafra as YYYY-MM-DD. */
function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export type ResolvedStamp = {
  town: Town;
  seed: PassportStamp;
  status: StampStatus;
  /** ISO date when stamped. */
  date?: string;
  /** Set when the stamp came from a marketplace booking. */
  bookingId?: string;
};

/**
 * THE passport hook-up for bookings: "stamp town X from booking Y".
 * Idempotent per town (the first booking wins). Usable outside React, e.g.
 *   const b = await createBooking(input); stampFromBooking(listing.town, b.id);
 * Returns true if a new stamp was added.
 */
export function stampFromBooking(town: TownId, bookingId: string): boolean {
  const cur = getSnapshot();
  if (cur.bookings[town] || cur.stamps[town]) return false;
  write({ ...cur, bookings: { ...cur.bookings, [town]: { date: todayISO(), bookingId } } });
  return true;
}

export function usePassport() {
  const stored = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const stamps = useMemo<ResolvedStamp[]>(
    () =>
      TOWN_ORDER.map((id) => {
        const seed = passportStamps.find((s) => s.town === id)!;
        const town = getTown(id);
        const local = stored.stamps[id];
        if (seed.status === "stamped") return { town, seed, status: "stamped", date: seed.stampedOn };
        const fromBooking = stored.bookings[id];
        if (fromBooking) return { town, seed, status: "stamped", date: fromBooking.date, bookingId: fromBooking.bookingId };
        if (seed.status === "unlocked" && local) return { town, seed, status: "stamped", date: local };
        return { town, seed, status: seed.status };
      }),
    [stored],
  );

  const stamp = useCallback((id: TownId) => {
    if (!stampable.has(id)) return;
    const cur = getSnapshot();
    if (cur.stamps[id]) return;
    write({ ...cur, stamps: { ...cur.stamps, [id]: todayISO() } });
  }, []);

  const resetStamps = useCallback(() => {
    const cur = getSnapshot();
    write({ ...cur, stamps: {}, bookings: {} });
  }, []);

  const holdReturnPass = useCallback(() => {
    write({ ...getSnapshot(), returnPass: true });
  }, []);

  return {
    stamps,
    stampedCount: stamps.filter((s) => s.status === "stamped").length,
    localStampCount: Object.keys(stored.stamps).length + Object.keys(stored.bookings).length,
    returnPass: stored.returnPass,
    stamp,
    stampFromBooking,
    resetStamps,
    holdReturnPass,
  };
}
