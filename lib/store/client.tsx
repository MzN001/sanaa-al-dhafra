"use client";

/**
 * Client store — one provider + hooks over the shared data layer.
 *
 *   <StoreProvider> (already mounted in app/layout.tsx)
 *
 *   const { syncState, listings } = useStore();          // "connecting" | "live" | "local"
 *   const list = useListings({ kind: "product", town: "liwa" });
 *   const l = useListing(id);
 *   const { seller, createSeller } = useSeller();
 *   const { orders, updateStatus } = useSellerOrders();
 *   const impact = useImpact();
 *   import { createListing, createOrder, createBooking, ... } from "@/lib/store/client";
 *
 * MODES
 *   live  — talks to /api/store/** (same origin, or NEXT_PUBLIC_API_BASE_URL
 *           in the static mobile export). Changes arrive by SSE
 *           (/api/store/events/) with a 4s /version poll fallback, and
 *           BroadcastChannel makes other tabs on this device update instantly.
 *   local — no API (static export without NEXT_PUBLIC_API_BASE_URL, or the
 *           server is unreachable): the SAME engine runs against
 *           localStorage ("sanaa:store:v1"), seeded from the same seed.
 *           Local changes stay on this device. The client re-probes the API
 *           every 15s and switches back to live when it answers (local-only
 *           changes are NOT uploaded).
 *
 * HYDRATION: the server render and the first client render both use the
 * deterministic seed snapshot (syncState "connecting"); real data replaces
 * it right after hydration.
 *
 * SELLER IDENTITY — NOT REAL AUTH: see lib/store/server.ts authSeller(). The
 * device keeps { seller, key } in localStorage per mode; mutations send
 * X-Seller-Id / X-Seller-Key.
 */

import { visibleListings } from "@/lib/store/visibility";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  applyBookingStatus,
  applyCreateBooking,
  applyCreateListing,
  applyCreateOrder,
  applyCreateSeller,
  applyDeleteListing,
  applyOrderStatus,
  applyUpdateListing,
  applyUpdateSeller,
  applyView,
  computeImpact,
  filterListings,
  getListingOrThrow,
  isStoreState,
  newSellerKey,
  passInfo,
  publicSeller,
  StoreError,
  validateBookingInput,
  validateListingInput,
  validateListingPatch,
  validateOrderInput,
  validateSellerInput,
} from "@/lib/store/engine";
import { buildSeedState } from "@/lib/store/seed";
import type {
  Booking,
  BookingInput,
  BookingStatus,
  ImpactSnapshot,
  Listing,
  ListingFilter,
  ListingInput,
  ListingPatch,
  ListingStatus,
  Order,
  OrderInput,
  OrderStatus,
  PassInfo,
  Seller,
  SellerInput,
  StoreErrorCode,
  StoreSnapshot,
  StoreState,
  SyncState,
} from "@/lib/store/types";

export { StoreError };
export type { StoreErrorCode };

/* ================================================================ config */

const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
const HAS_API = Boolean(BASE) || !STATIC_EXPORT;

const LOCAL_KEY = "sanaa:store:v1";
const SELLER_KEY = (mode: Mode) => `sanaa:seller:${mode}:v1`;
const MINE_KEY = "sanaa:mine:v1";
const VIEWED_KEY = "sanaa:viewed:v1";
const CHANNEL = "sanaa-store";
const POLL_MS = 4000;
const PROBE_MS = 15000;

type Mode = "live" | "local";

/** Absolute/relative URL for /api/store/<path>/ (trailing slash matches trailingSlash: true). */
function apiUrl(path: string, query?: Record<string, string | undefined>): string {
  const q = query ? new URLSearchParams(Object.entries(query).filter((e): e is [string, string] => !!e[1])).toString() : "";
  return `${BASE}/api/store/${path}/${q ? `?${q}` : ""}`;
}

/**
 * Photo src → URL usable in <img>. Server-hosted photos ("/api/store/photos/…")
 * get the API origin in the mobile export; data: and public paths pass through.
 */
export function resolvePhotoUrl(src: string): string {
  if (src.startsWith("/api/") && BASE) return `${BASE}${src}`;
  return src;
}

/* ============================================================== identity */

export type SellerIdentity = { seller: Seller; key: string };

function readIdentity(mode: Mode): SellerIdentity | null {
  try {
    const raw = localStorage.getItem(SELLER_KEY(mode));
    if (!raw) return null;
    const v = JSON.parse(raw) as SellerIdentity;
    return v && typeof v.key === "string" && v.seller?.id ? v : null;
  } catch {
    return null;
  }
}

function writeIdentity(mode: Mode, id: SellerIdentity | null) {
  try {
    if (id) localStorage.setItem(SELLER_KEY(mode), JSON.stringify(id));
    else localStorage.removeItem(SELLER_KEY(mode));
  } catch {
    /* private mode */
  }
}

async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`sanaa-seller:${s}`));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

/* ========================================================= snapshot state */

export type StoreSnap = {
  syncState: SyncState;
  /** True once real (live or local) data has replaced the seed placeholder. */
  ready: boolean;
  version: number;
  updatedAt: string;
  listings: Listing[];
  sellers: Seller[];
  /** This device's seller for the current mode (null until they create one). */
  identity: SellerIdentity | null;
};

const SEED = buildSeedState();
const SERVER_SNAP: StoreSnap = {
  syncState: "connecting",
  ready: false,
  version: SEED.version,
  updatedAt: SEED.updatedAt,
  listings: visibleListings(SEED.listings),
  sellers: SEED.sellers.map(publicSeller),
  identity: null,
};

let snap: StoreSnap = SERVER_SNAP;
let mode: Mode | null = null;
let localState: StoreState | null = null;
const listeners = new Set<() => void>();

function emit(next: Partial<StoreSnap>) {
  snap = { ...snap, ...next };
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
const getSnap = () => snap;
const getServerSnap = () => SERVER_SNAP;

/* ============================================================= transport */

class OfflineError extends Error {
  constructor() {
    super("offline");
    this.name = "OfflineError";
  }
}

async function http<T>(method: string, path: string, opts: { body?: unknown; auth?: boolean; query?: Record<string, string | undefined>; timeout?: number } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const id = mode ? readIdentity("live") : null;
  if (opts.auth && id) {
    headers["X-Seller-Id"] = id.seller.id;
    headers["X-Seller-Key"] = id.key;
  }
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), opts.timeout ?? 15000);
  let res: Response;
  try {
    res = await fetch(apiUrl(path, opts.query), {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: "no-store",
      signal: ctrl.signal,
    });
  } catch {
    throw new OfflineError();
  } finally {
    window.clearTimeout(timer);
  }
  if (res.status >= 500 && res.status !== 503) throw new OfflineError();
  let json: unknown = null;
  try {
    json = await res.json();
  } catch {
    if (!res.ok) throw new OfflineError();
  }
  if (!res.ok) {
    const j = (json ?? {}) as { error?: StoreErrorCode; field?: string };
    if (res.status === 503 && j.error !== "unavailable") throw new OfflineError();
    throw new StoreError(j.error ?? "bad_request", j.field);
  }
  return json as T;
}

/* =========================================================== local mode */

function loadLocal(): StoreState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const v: unknown = JSON.parse(raw);
      if (isStoreState(v)) return v;
    }
  } catch {
    /* fall through */
  }
  return buildSeedState();
}

function saveLocal(s: StoreState) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(s));
  } catch {
    // Quota (photos are data URLs locally). Keep in memory; tell the caller.
    throw new StoreError("too_large", "storage");
  }
}

function snapFromLocal(): Partial<StoreSnap> {
  const s = localState!;
  const me = readIdentity("local")?.seller.id;
  return {
    version: s.version,
    updatedAt: s.updatedAt,
    listings: visibleListings(s.listings).filter((l) => l.status === "live" || l.sellerId === me),
    sellers: s.sellers.map(publicSeller),
  };
}

function enterLocal() {
  if (mode === "local") return;
  mode = "local";
  localState = loadLocal();
  stopLive();
  emit({ ...snapFromLocal(), syncState: "local", ready: true, identity: readIdentity("local") });
  if (HAS_API) scheduleProbe();
}

/** Run a local mutation: clone → engine → persist → emit → broadcast. */
async function localMutate<T>(fn: (draft: StoreState, now: string) => T | Promise<T>): Promise<T> {
  if (!localState) localState = loadLocal();
  const draft = structuredClone(localState);
  const result = await fn(draft, new Date().toISOString());
  saveLocal(draft);
  localState = draft;
  emit(snapFromLocal());
  broadcast();
  return result;
}

async function localAuth(draft: StoreState) {
  const id = readIdentity("local");
  if (!id) throw new StoreError("unauthorized");
  const s = draft.sellers.find((x) => x.id === id.seller.id);
  if (!s || s.keyHash !== (await sha256Hex(id.key))) throw new StoreError("unauthorized");
  return s;
}

/* ============================================================ live mode */

let es: EventSource | null = null;
let pollTimer: number | null = null;
let probeTimer: number | null = null;
let channel: BroadcastChannel | null = null;
let refreshing: Promise<void> | null = null;

async function refreshLive(): Promise<void> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const s = await http<StoreSnapshot>("GET", "snapshot", { auth: true, timeout: 8000 });
      if (mode !== "live") {
        mode = "live";
        startLive();
      }
      emit({ syncState: "live", ready: true, version: s.version, updatedAt: s.updatedAt, listings: visibleListings(s.listings), sellers: s.sellers, identity: readIdentity("live") });
    } catch (e) {
      if (e instanceof OfflineError) enterLocal();
      else throw e;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

function onRemoteVersion(v: number) {
  if (mode === "live" && v !== snap.version) void refreshLive();
}

function startLive() {
  if (probeTimer) {
    window.clearInterval(probeTimer);
    probeTimer = null;
  }
  if (typeof EventSource !== "undefined" && !es) {
    es = new EventSource(apiUrl("events"));
    es.addEventListener("version", (ev) => {
      try {
        onRemoteVersion((JSON.parse((ev as MessageEvent<string>).data) as { version: number }).version);
      } catch {
        /* ignore */
      }
    });
  }
  // Poll fallback whenever the SSE connection is not open.
  if (!pollTimer) {
    pollTimer = window.setInterval(() => {
      if (mode !== "live" || document.visibilityState === "hidden") return;
      if (es && es.readyState === EventSource.OPEN) return;
      http<{ version: number }>("GET", "version", { timeout: 5000 })
        .then((r) => onRemoteVersion(r.version))
        .catch((e) => {
          if (e instanceof OfflineError) enterLocal();
        });
    }, POLL_MS);
  }
}

function stopLive() {
  es?.close();
  es = null;
  if (pollTimer) window.clearInterval(pollTimer);
  pollTimer = null;
}

function scheduleProbe() {
  if (probeTimer || !HAS_API) return;
  probeTimer = window.setInterval(() => {
    if (document.visibilityState === "hidden") return;
    http<StoreSnapshot>("GET", "snapshot", { timeout: 5000 })
      .then(() => {
        window.clearInterval(probeTimer!);
        probeTimer = null;
        mode = "live";
        startLive();
        void refreshLive();
      })
      .catch(() => undefined);
  }, PROBE_MS);
}

function broadcast() {
  try {
    channel?.postMessage({ type: "changed", mode, version: snap.version });
  } catch {
    /* closed */
  }
}

/** Run an op live, falling back to local when the API is unreachable. */
async function run<T>(live: () => Promise<T>, local: () => Promise<T>): Promise<T> {
  await started;
  if (mode === "live") {
    try {
      return await live();
    } catch (e) {
      if (!(e instanceof OfflineError)) throw e;
      enterLocal();
    }
  }
  return local();
}

/** Apply a record returned by a live mutation to the cached snapshot. */
function applyLive(version: number, change: (listings: Listing[]) => Listing[], sellers?: (s: Seller[]) => Seller[]) {
  const jumped = version > snap.version + 1;
  emit({ version, listings: change(snap.listings), ...(sellers ? { sellers: sellers(snap.sellers) } : {}) });
  broadcast();
  if (jumped) void refreshLive();
}

/* ============================================================== startup */

let resolveStarted: () => void = () => {};
const started: Promise<void> = typeof window === "undefined" ? Promise.resolve() : new Promise((r) => (resolveStarted = r));
let booted = false;

function boot() {
  if (booted || typeof window === "undefined") return;
  booted = true;
  try {
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (ev: MessageEvent<{ type: string; mode: Mode; version: number }>) => {
      if (ev.data?.type !== "changed") return;
      if (mode === "live") onRemoteVersion(ev.data.version);
      else if (mode === "local") {
        localState = loadLocal();
        emit(snapFromLocal());
      }
    };
  } catch {
    channel = null;
  }
  window.addEventListener("storage", (e) => {
    if (mode === "local" && e.key === LOCAL_KEY) {
      localState = loadLocal();
      emit(snapFromLocal());
    }
    if (e.key?.startsWith("sanaa:seller:") && mode) emit({ identity: readIdentity(mode) });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && mode === "live") void refreshLive();
  });
  if (!HAS_API) {
    enterLocal();
    resolveStarted();
    return;
  }
  mode = "live";
  refreshLive()
    .catch(() => enterLocal())
    .finally(() => {
      if (mode === "live") startLive();
      resolveStarted();
    });
}

/* ============================================================ mutations */

/** Create the device-bound seller (first listing). Returns the public profile. */
export async function createSeller(input: Omit<SellerInput, "key">): Promise<Seller> {
  const key = newSellerKey();
  const full = validateSellerInput({ ...input, key });
  return run(
    async () => {
      const r = await http<{ seller: Seller; version: number }>("POST", "sellers", { body: full });
      writeIdentity("live", { seller: r.seller, key });
      emit({ identity: readIdentity("live") });
      applyLive(r.version, (l) => l, (s) => [...s, r.seller]);
      return r.seller;
    },
    async () => {
      const hash = await sha256Hex(key);
      const rec = await localMutate((d, now) => applyCreateSeller(d, full, hash, now));
      const seller = publicSeller(rec);
      writeIdentity("local", { seller, key });
      emit({ identity: readIdentity("local") });
      return seller;
    },
  );
}

/** Update this device's seller profile. */
export async function updateSellerProfile(patch: Partial<Pick<Seller, "name" | "town" | "whatsapp" | "kind">>): Promise<Seller> {
  return run(
    async () => {
      const id = readIdentity("live");
      if (!id) throw new StoreError("unauthorized");
      const r = await http<{ seller: Seller; version: number }>("PATCH", `sellers/${id.seller.id}`, { body: patch, auth: true });
      writeIdentity("live", { ...id, seller: r.seller });
      emit({ identity: readIdentity("live") });
      applyLive(r.version, (ls) => ls.map((l) => (l.sellerId === r.seller.id ? { ...l, sellerName: r.seller.name } : l)), (s) => s.map((x) => (x.id === r.seller.id ? r.seller : x)));
      return r.seller;
    },
    async () => {
      const seller = await localMutate(async (d, now) => publicSeller(applyUpdateSeller(d, await localAuth(d), patch, now)));
      const id = readIdentity("local")!;
      writeIdentity("local", { ...id, seller });
      emit({ identity: readIdentity("local") });
      return seller;
    },
  );
}

/** Forget this device's seller identity (does not delete their listings). */
export function forgetSeller() {
  if (!mode) return;
  writeIdentity(mode, null);
  emit({ identity: null });
}

/**
 * Create a listing for this device's seller. If the device has no seller yet,
 * pass `sellerIfNew` and one is created first (Voice Listing flow).
 * Photos may be data URLs (downscale first; ≤900 KB each, ≤6).
 */
export async function createListing(input: ListingInput, sellerIfNew?: Omit<SellerInput, "key">): Promise<Listing> {
  const valid = validateListingInput(input);
  await started;
  if (!readIdentity(mode ?? "live")) {
    if (!sellerIfNew) throw new StoreError("unauthorized");
    await createSeller(sellerIfNew);
  }
  return run(
    async () => {
      const r = await http<{ listing: Listing; version: number }>("POST", "listings", { body: valid, auth: true });
      applyLive(r.version, (ls) => [r.listing, ...ls]);
      return r.listing;
    },
    () => localMutate(async (d, now) => applyCreateListing(d, await localAuth(d), valid, now)),
  );
}

/** Patch one of this seller's listings (optimistic). */
export async function updateListing(id: string, patch: ListingPatch): Promise<Listing> {
  const valid = validateListingPatch(patch);
  return run(
    async () => {
      const prev = snap.listings;
      emit({ listings: prev.map((l) => (l.id === id ? { ...l, ...stripGeo(valid), pod: { ...l.pod, ...(valid.pod ?? {}) } } : l)) });
      try {
        const r = await http<{ listing: Listing; version: number }>("PATCH", `listings/${id}`, { body: valid, auth: true });
        applyLive(r.version, (ls) => ls.map((l) => (l.id === id ? r.listing : l)));
        return r.listing;
      } catch (e) {
        emit({ listings: prev });
        throw e;
      }
    },
    () =>
      localMutate(async (d, now) => {
        const s = await localAuth(d);
        const l = getListingOrThrow(d, id);
        if (l.sellerId !== s.id) throw new StoreError("forbidden");
        return applyUpdateListing(d, l, valid, now);
      }),
  );
}

function stripGeo(p: ListingPatch): Partial<Listing> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { geo, ...rest } = p;
  return rest as Partial<Listing>;
}

export const setListingStatus = (id: string, status: ListingStatus) => updateListing(id, { status });

export async function deleteListing(id: string): Promise<void> {
  return run(
    async () => {
      const prev = snap.listings;
      emit({ listings: prev.filter((l) => l.id !== id) });
      try {
        const r = await http<{ version: number }>("DELETE", `listings/${id}`, { auth: true });
        applyLive(r.version, (ls) => ls.filter((l) => l.id !== id));
      } catch (e) {
        emit({ listings: prev });
        throw e;
      }
    },
    () =>
      localMutate(async (d, now) => {
        const s = await localAuth(d);
        if (getListingOrThrow(d, id).sellerId !== s.id) throw new StoreError("forbidden");
        applyDeleteListing(d, id, now);
      }),
  );
}

/** Visitor: request delivery / pickup of a product. Remembered on this device (useMyActivity). */
export async function createOrder(input: OrderInput): Promise<Order> {
  const valid = validateOrderInput(input);
  const order = await run(
    async () => {
      const r = await http<{ order: Order; version: number }>("POST", "orders", { body: valid });
      applyLive(r.version, (ls) => ls.map((l) => (l.id === r.order.listingId && typeof l.stockQty === "number" ? { ...l, stockQty: Math.max(0, l.stockQty - r.order.qty) } : l)));
      return r.order;
    },
    () => localMutate((d, now) => applyCreateOrder(d, valid, now)),
  );
  rememberMine({ order });
  return order;
}

/** Visitor: book a spot on an experience. Returns the booking with its passCode. Remembered on this device. */
export async function createBooking(input: BookingInput): Promise<Booking> {
  const valid = validateBookingInput(input);
  const booking = await run(
    async () => {
      const r = await http<{ booking: Booking; version: number }>("POST", "bookings", { body: valid });
      applyLive(r.version, (ls) => ls);
      return r.booking;
    },
    () => localMutate((d, now) => applyCreateBooking(d, valid, now)),
  );
  rememberMine({ booking });
  return booking;
}

export async function updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
  return run(
    async () => {
      const r = await http<{ order: Order; version: number }>("PATCH", `orders/${id}`, { body: { status }, auth: true });
      applyLive(r.version, (ls) => ls);
      void refreshLive(); // stock may have changed
      return r.order;
    },
    () =>
      localMutate(async (d, now) => {
        const s = await localAuth(d);
        const o = d.orders.find((x) => x.id === id);
        if (!o) throw new StoreError("not_found", "order");
        if (o.sellerId !== s.id) throw new StoreError("forbidden");
        return applyOrderStatus(d, id, status, now);
      }),
  );
}

export async function updateBookingStatus(id: string, status: BookingStatus): Promise<Booking> {
  return run(
    async () => {
      const r = await http<{ booking: Booking; version: number }>("PATCH", `bookings/${id}`, { body: { status }, auth: true });
      applyLive(r.version, (ls) => ls);
      return r.booking;
    },
    () =>
      localMutate(async (d, now) => {
        const s = await localAuth(d);
        const b = d.bookings.find((x) => x.id === id);
        if (!b) throw new StoreError("not_found", "booking");
        if (b.sellerId !== s.id) throw new StoreError("forbidden");
        return applyBookingStatus(d, id, status, now);
      }),
  );
}

/** Count a listing view — at most once per listing per browser session. Fire-and-forget. */
export function pingView(id: string) {
  if (typeof window === "undefined") return;
  try {
    const seen = new Set<string>(JSON.parse(sessionStorage.getItem(VIEWED_KEY) ?? "[]") as string[]);
    if (seen.has(id)) return;
    seen.add(id);
    sessionStorage.setItem(VIEWED_KEY, JSON.stringify([...seen].slice(-200)));
  } catch {
    /* ignore */
  }
  void run(
    async () => {
      await http("POST", `listings/${id}/view`);
    },
    async () => {
      try {
        await localMutate((d) => applyView(d, id));
      } catch {
        /* ignore */
      }
    },
  ).catch(() => undefined);
}

/** Look up a digital pass by code (sellers verifying a scanned pass). */
export async function fetchPass(code: string): Promise<PassInfo> {
  return run(
    async () => (await http<{ pass: PassInfo }>("GET", `passes/${encodeURIComponent(code)}`)).pass,
    async () => passInfo(localState ?? loadLocal(), code),
  );
}

/* ====================================================== visitor activity */

type Mine = { orders: Order[]; bookings: Booking[] };
const EMPTY_MINE: Mine = { orders: [], bookings: [] };
let mineCache: Mine = EMPTY_MINE;
let mineRaw: string | null = null;
const mineListeners = new Set<() => void>();

function readMine(): Mine {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(MINE_KEY);
  } catch {
    return mineCache;
  }
  if (raw !== mineRaw) {
    mineRaw = raw;
    try {
      const v = raw ? (JSON.parse(raw) as Mine) : EMPTY_MINE;
      mineCache = { orders: Array.isArray(v.orders) ? v.orders : [], bookings: Array.isArray(v.bookings) ? v.bookings : [] };
    } catch {
      mineCache = EMPTY_MINE;
    }
  }
  return mineCache;
}

function rememberMine(add: { order?: Order; booking?: Booking }) {
  const cur = readMine();
  const next: Mine = {
    orders: add.order ? [add.order, ...cur.orders].slice(0, 100) : cur.orders,
    bookings: add.booking ? [add.booking, ...cur.bookings].slice(0, 100) : cur.bookings,
  };
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  mineListeners.forEach((l) => l());
}

function subscribeMine(cb: () => void) {
  mineListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === MINE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    mineListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** The visitor's own orders & bookings made on this device (newest first). Statuses are as created. */
export function useMyActivity(): Mine {
  return useSyncExternalStore(subscribeMine, readMine, () => EMPTY_MINE);
}

/* ================================================================ hooks */

const StoreContext = createContext(false);

/** Starts sync once on the client. Mounted in app/layout.tsx. */
export function StoreProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    boot();
  }, []);
  return <StoreContext.Provider value>{children}</StoreContext.Provider>;
}

/** Whole snapshot: { syncState, ready, version, listings (live + mine), sellers, identity }. */
export function useStore(): StoreSnap {
  useContext(StoreContext);
  return useSyncExternalStore(subscribe, getSnap, getServerSnap);
}

/** Filtered listings (default: status "live", samples included, store order). Memoised on the filter's values. */
export function useListings(filter: ListingFilter = {}): Listing[] {
  const { listings } = useStore();
  const key = JSON.stringify(filter);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => filterListings(listings, filter), [listings, key]);
}

export function useListing(id: string | null | undefined): Listing | undefined {
  const { listings } = useStore();
  return useMemo(() => (id ? listings.find((l) => l.id === id) : undefined), [listings, id]);
}

/** Public seller profile by id. */
export function useSellerProfile(id: string | null | undefined): Seller | undefined {
  const { sellers } = useStore();
  return useMemo(() => (id ? sellers.find((s) => s.id === id) : undefined), [sellers, id]);
}

/** This device's seller + identity actions. `seller` is null until one is created. */
export function useSeller() {
  const { identity, syncState } = useStore();
  return {
    seller: identity?.seller ?? null,
    /** Mode the identity belongs to (live ids don't exist offline and vice versa). */
    syncState,
    createSeller,
    updateSellerProfile,
    forgetSeller,
  };
}

/** This seller's listings, every status (newest first). */
export function useMyListings(): Listing[] {
  const { listings, identity } = useStore();
  const id = identity?.seller.id;
  return useMemo(() => (id ? filterListings(listings, { sellerId: id, status: "any", sort: "newest" }) : []), [listings, id]);
}

type SellerFeed<T> = { items: T[]; loading: boolean; error: StoreErrorCode | null; refresh: () => void };

function useSellerFeed<T extends Order | Booking>(path: "orders" | "bookings"): SellerFeed<T> {
  const { version, identity, syncState } = useStore();
  const [state, setState] = useState<{ items: T[]; loading: boolean; error: StoreErrorCode | null }>({ items: [], loading: true, error: null });
  const [tick, setTick] = useState(0);
  const sellerId = identity?.seller.id;
  useEffect(() => {
    let cancelled = false;
    if (!sellerId || syncState === "connecting") {
      Promise.resolve().then(() => !cancelled && setState({ items: [], loading: syncState === "connecting", error: null }));
      return () => {
        cancelled = true;
      };
    }
    run(
      async () => (await http<Record<string, T[]>>("GET", path, { auth: true }))[path],
      async () => ((localState ?? loadLocal())[path] as T[]).filter((x) => x.sellerId === sellerId),
    )
      .then((items) => !cancelled && setState({ items, loading: false, error: null }))
      .catch((e) => !cancelled && setState((s) => ({ ...s, loading: false, error: e instanceof StoreError ? e.code : "unavailable" })));
    return () => {
      cancelled = true;
    };
  }, [path, version, sellerId, syncState, tick]);
  const refresh = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, refresh };
}

/** Orders for this device's seller (newest first) + status update. Refreshes on every store change. */
export function useSellerOrders() {
  const f = useSellerFeed<Order>("orders");
  return { orders: f.items, loading: f.loading, error: f.error, refresh: f.refresh, updateStatus: updateOrderStatus };
}

/** Bookings for this device's seller (newest first) + status update. */
export function useSellerBookings() {
  const f = useSellerFeed<Booking>("bookings");
  return { bookings: f.items, loading: f.loading, error: f.error, refresh: f.refresh, updateStatus: updateBookingStatus };
}

/** Derived impact (live: GET /api/store/impact/ on each change; local: computed on device). null while loading. */
export function useImpact(): ImpactSnapshot | null {
  const { version, syncState } = useStore();
  const [impact, setImpact] = useState<ImpactSnapshot | null>(null);
  const last = useRef(-1);
  useEffect(() => {
    if (syncState === "connecting") return;
    let cancelled = false;
    const t = window.setTimeout(
      () => {
        run(
          () => http<ImpactSnapshot>("GET", "impact"),
          async () => computeImpact(localState ?? loadLocal()),
        )
          .then((i) => {
            if (!cancelled) {
              last.current = version;
              setImpact(i);
            }
          })
          .catch(() => undefined);
      },
      last.current < 0 ? 0 : 250,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [version, syncState]);
  return impact;
}

/** All mutations in one object (same functions as the named exports). */
export function useStoreActions() {
  return STORE_ACTIONS;
}

export const STORE_ACTIONS = {
  createSeller,
  updateSellerProfile,
  forgetSeller,
  createListing,
  updateListing,
  setListingStatus,
  deleteListing,
  createOrder,
  createBooking,
  updateOrderStatus,
  updateBookingStatus,
  pingView,
  fetchPass,
} as const;
