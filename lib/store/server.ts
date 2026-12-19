import "server-only";

/**
 * Server store — a small JSON-file-backed store behind a StorageAdapter.
 *
 *   .data/store.json         the whole StoreState (created from the seed on first use)
 *   .data/photos/<id>.<ext>  listing photos (uploaded as data URLs, served by
 *                            GET /api/store/photos/<id>/)
 *
 * When Upstash Redis is configured (KV_REST_API_URL / KV_REST_API_TOKEN, set by
 * Vercel's Upstash integration) the RedisAdapter below is used instead, and
 * data does persist on Vercel.
 *
 * ⚠ FILE STORAGE DOES NOT PERSIST ON SERVERLESS HOSTS (Vercel, Netlify, …):
 * their filesystem is read-only or wiped per instance, and instances don't
 * share it. It is fine for `next start` on one machine / one container with a
 * volume. For production, implement StorageAdapter against a database (e.g.
 * Postgres/SQLite/KV + object storage for photos) and swap `adapter` below —
 * nothing else changes. Set SANAA_DATA_DIR to move the data directory.
 *
 * Concurrency: every mutation runs inside an in-process mutex, re-checks the
 * file's mtime (so several processes on one disk stay roughly coherent),
 * applies a pure engine function and writes atomically (tmp file + rename).
 * State lives on globalThis so all route bundles in one Node process share it
 * (Next dev compiles routes separately).
 */

import { createHash, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { redis, redisConfigured } from "@/lib/store/redis";
import { buildSeedState } from "@/lib/store/seed";
import { isStoreState, LIMITS, newId, StoreError, validatePhoto } from "@/lib/store/engine";
import type { SellerRecord, StoreState } from "@/lib/store/types";

/* ------------------------------------------------------------ adapter */

export interface StorageAdapter {
  /** Returns null when nothing is stored yet. */
  read(): Promise<{ state: StoreState; stamp: number } | null>;
  write(state: StoreState): Promise<number>;
  /** Cheap change marker (e.g. mtime) for cross-process coherence; null if unknown. */
  stamp(): Promise<number | null>;
  putPhoto(id: string, mime: string, data: Buffer): Promise<void>;
  getPhoto(id: string): Promise<{ mime: string; data: Buffer } | null>;
  deletePhoto(id: string): Promise<void>;
}

const MIME_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const EXT_MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };
/** Hard cap on store.json size (photos are stored separately). */
const MAX_FILE_BYTES = 25_000_000;

class FileAdapter implements StorageAdapter {
  constructor(private dir: string) {}
  private get file() {
    return path.join(this.dir, "store.json");
  }
  private get photoDir() {
    return path.join(this.dir, "photos");
  }
  async read() {
    try {
      const [raw, st] = await Promise.all([fs.readFile(this.file, "utf8"), fs.stat(this.file)]);
      const parsed: unknown = JSON.parse(raw);
      if (!isStoreState(parsed)) {
        console.warn("[store] store.json is not a valid store; starting from the seed");
        return null;
      }
      return { state: parsed, stamp: st.mtimeMs };
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "ENOENT") console.warn("[store] read failed:", (e as Error).name);
      return null;
    }
  }
  async write(state: StoreState) {
    const json = JSON.stringify(state);
    if (json.length > MAX_FILE_BYTES) throw new StoreError("limit_reached", "storage");
    await fs.mkdir(this.dir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tmp, json, "utf8");
    await fs.rename(tmp, this.file);
    return (await fs.stat(this.file)).mtimeMs;
  }
  async stamp() {
    try {
      return (await fs.stat(this.file)).mtimeMs;
    } catch {
      return null;
    }
  }
  async putPhoto(id: string, mime: string, data: Buffer) {
    await fs.mkdir(this.photoDir, { recursive: true });
    await fs.writeFile(path.join(this.photoDir, `${id}.${MIME_EXT[mime]}`), data);
  }
  async getPhoto(id: string) {
    if (!/^[a-z0-9-]{4,60}$/.test(id)) return null;
    for (const ext of Object.keys(EXT_MIME)) {
      try {
        return { mime: EXT_MIME[ext], data: await fs.readFile(path.join(this.photoDir, `${id}.${ext}`)) };
      } catch {
        /* try next */
      }
    }
    return null;
  }
  async deletePhoto(id: string) {
    if (!/^[a-z0-9-]{4,60}$/.test(id)) return;
    for (const ext of Object.keys(EXT_MIME)) await fs.rm(path.join(this.photoDir, `${id}.${ext}`), { force: true });
  }
}

/**
 * Upstash Redis (set up through Vercel → Storage). Used automatically when
 * KV_REST_API_URL / KV_REST_API_TOKEN are present, so listings and photos
 * survive Vercel cold starts and are shared by every server instance.
 *   sanaa:state        the whole StoreState as JSON
 *   sanaa:stamp        a counter bumped on every write (change marker)
 *   sanaa:photo:<id>   {"mime": "...", "b64": "..."}
 */
class RedisAdapter implements StorageAdapter {
  async read() {
    const [raw, stamp] = await redis<[string | null, string | null]>(["MGET", "sanaa:state", "sanaa:stamp"]);
    if (!raw) return null;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    if (!isStoreState(parsed)) {
      console.warn("[store] redis state is not a valid store; starting from the seed");
      return null;
    }
    return { state: withFreshSeed(parsed), stamp: Number(stamp) || 0 };
  }
  async write(state: StoreState) {
    const json = JSON.stringify(state);
    if (json.length > MAX_FILE_BYTES) throw new StoreError("limit_reached", "storage");
    await redis(["SET", "sanaa:state", json]);
    return Number(await redis<number>(["INCR", "sanaa:stamp"]));
  }
  async stamp() {
    const v = await redis<string | null>(["GET", "sanaa:stamp"]);
    return v === null ? null : Number(v);
  }
  async putPhoto(id: string, mime: string, data: Buffer) {
    await redis(["SET", `sanaa:photo:${id}`, JSON.stringify({ mime, b64: data.toString("base64") })]);
  }
  async getPhoto(id: string) {
    if (!/^[a-z0-9-]{4,60}$/.test(id)) return null;
    const raw = await redis<string | null>(["GET", `sanaa:photo:${id}`]);
    if (!raw) return null;
    try {
      const v = JSON.parse(raw) as { mime: string; b64: string };
      return { mime: v.mime, data: Buffer.from(v.b64, "base64") };
    } catch {
      return null;
    }
  }
  async deletePhoto(id: string) {
    if (!/^[a-z0-9-]{4,60}$/.test(id)) return;
    await redis(["DEL", `sanaa:photo:${id}`]);
  }
}

/**
 * Redis outlives deployments, so records that come from code (the real
 * directory, community listings, hidden samples) are refreshed from the
 * current seed on every read: edits to directory-data.ts etc. still show up
 * after a deploy. Records created by users (any id the seed doesn't have)
 * are kept as they are.
 */
function withFreshSeed(state: StoreState): StoreState {
  const seed = buildSeedState();
  const seedListingIds = new Set(seed.listings.map((l) => l.id));
  const seedSellerIds = new Set(seed.sellers.map((x) => x.id));
  const prevSeed = new Map(state.listings.filter((l) => seedListingIds.has(l.id)).map((l) => [l.id, l]));
  return {
    ...state,
    listings: [
      ...state.listings.filter((l) => !seedListingIds.has(l.id)),
      // Keep live counters (views, stock) of code records; take everything else from code.
      ...seed.listings.map((l) => {
        const prev = prevSeed.get(l.id);
        return prev ? { ...l, views: prev.views, ...(typeof prev.stockQty === "number" ? { stockQty: prev.stockQty } : {}) } : l;
      }),
    ],
    sellers: [...state.sellers.filter((x) => !seedSellerIds.has(x.id)), ...seed.sellers],
  };
}

const adapter: StorageAdapter = redisConfigured()
  ? new RedisAdapter()
  : new FileAdapter(
  // Serverless hosts (Vercel) have a read-only project folder: only the temp dir is writable there.
  process.env.SANAA_DATA_DIR?.trim() || (process.env.VERCEL ? path.join("/tmp", "sanaa-data") : path.join(process.cwd(), ".data")),
);

/* -------------------------------------------------- process-wide state */

type Listener = (version: number) => void;
type Holder = { state: StoreState | null; stamp: number | null; lock: Promise<unknown>; listeners: Set<Listener> };

const g = globalThis as typeof globalThis & { __sanaaStore?: Holder };
const holder: Holder = (g.__sanaaStore ??= { state: null, stamp: null, lock: Promise.resolve(), listeners: new Set() });

async function load(): Promise<StoreState> {
  const stamp = await adapter.stamp();
  if (holder.state && stamp !== null && stamp === holder.stamp) return holder.state;
  const got = await adapter.read();
  if (got) {
    holder.state = got.state;
    holder.stamp = got.stamp;
    return got.state;
  }
  if (holder.state && stamp === null) {
    // File vanished (or unwritable disk): keep serving memory.
    return holder.state;
  }
  const seed = buildSeedState();
  holder.state = seed;
  try {
    holder.stamp = await adapter.write(seed);
  } catch (e) {
    console.warn("[store] could not persist the seed (read-only filesystem?). Running in memory.", (e as Error).name);
  }
  return seed;
}

function notify(version: number) {
  for (const l of holder.listeners) {
    try {
      l(version);
    } catch {
      /* listener gone */
    }
  }
}

/** Read-only access to the current state (don't mutate it). */
export async function readState(): Promise<StoreState> {
  return load();
}

export async function currentVersion(): Promise<{ version: number; updatedAt: string }> {
  const s = await load();
  return { version: s.version, updatedAt: s.updatedAt };
}

/**
 * Run a mutation under the mutex. `fn` mutates a deep copy; if it throws
 * nothing is written. Persists, then notifies SSE listeners.
 */
export async function mutate<T>(fn: (draft: StoreState, now: string) => T | Promise<T>): Promise<T> {
  const run = async () => {
    const cur = await load();
    const draft = structuredClone(cur);
    const before = draft.version;
    const result = await fn(draft, new Date().toISOString());
    if (draft.version !== before || JSON.stringify(draft) !== JSON.stringify(cur)) {
      try {
        holder.stamp = await adapter.write(draft);
      } catch (e) {
        if (e instanceof StoreError) throw e;
        console.warn("[store] write failed; change kept in memory only", (e as Error).name);
      }
      holder.state = draft;
      if (draft.version !== before) notify(draft.version);
    }
    return result;
  };
  const p = holder.lock.then(run, run);
  holder.lock = p.catch(() => undefined);
  return p;
}

/** Subscribe to version changes in THIS process (SSE). Returns unsubscribe. */
export function onChange(l: Listener): () => void {
  holder.listeners.add(l);
  return () => holder.listeners.delete(l);
}

/* -------------------------------------------------------- seller keys */

export function hashKey(key: string): string {
  return createHash("sha256").update(`sanaa-seller:${key}`).digest("hex");
}

/**
 * Device-bound seller identity — NOT REAL AUTHENTICATION. The browser makes
 * a random secret on first listing and keeps it in localStorage; the server
 * stores only its hash and requires it (X-Seller-Id + X-Seller-Key headers)
 * for that seller's mutations and private reads. It stops casual tampering
 * between visitors; it does not prove who anyone is, cannot be recovered if
 * the device is wiped, and is only as safe as the device. Replace with real
 * auth (phone OTP / passkeys) before production.
 */
export function authSeller(state: StoreState, req: Request): SellerRecord {
  const id = req.headers.get("x-seller-id") ?? "";
  const key = req.headers.get("x-seller-key") ?? "";
  if (!id || !key) throw new StoreError("unauthorized");
  const s = state.sellers.find((x) => x.id === id);
  if (!s || !s.keyHash) throw new StoreError("unauthorized");
  const a = Buffer.from(hashKey(key), "hex");
  const b = Buffer.from(s.keyHash, "hex");
  if (a.length !== b.length || !timingSafeEqual(a, b)) throw new StoreError("unauthorized");
  return s;
}

/* ---------------------------------------------------------- photos */

export const PHOTO_PATH = "/api/store/photos";

/** Data URLs → stored files + "/api/store/photos/<id>/" URLs. Other srcs pass through. */
export async function ingestPhotos(photos: string[] | undefined): Promise<string[] | undefined> {
  if (!photos) return undefined;
  const out: string[] = [];
  for (const [i, src] of photos.slice(0, LIMITS.photosPerListing).entries()) {
    validatePhoto(src, `photos.${i}`);
    const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(src);
    if (!m) {
      out.push(src);
      continue;
    }
    const data = Buffer.from(m[2], "base64");
    if (!sniffImage(data, m[1])) throw new StoreError("bad_request", `photos.${i}`);
    const id = newId("ph").toLowerCase();
    await adapter.putPhoto(id, m[1], data);
    out.push(`${PHOTO_PATH}/${id}/`);
  }
  return out;
}

/** Max bytes for a photo that arrives from WhatsApp (already compressed by WhatsApp). */
const WA_PHOTO_BYTES = 4_000_000;

/** Store raw image bytes (e.g. a WhatsApp photo) and return its "/api/store/photos/<id>/" URL. */
export async function storePhotoBytes(mime: string, data: Buffer): Promise<string> {
  if (!MIME_EXT[mime] || data.length > WA_PHOTO_BYTES || !sniffImage(data, mime)) throw new StoreError("bad_request", "photo");
  const id = newId("ph").toLowerCase();
  await adapter.putPhoto(id, mime, data);
  return `${PHOTO_PATH}/${id}/`;
}

/** Magic-byte check so a "photo" really is the image type it claims. */
function sniffImage(b: Buffer, mime: string): boolean {
  if (mime === "image/jpeg") return b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (mime === "image/png") return b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (mime === "image/webp") return b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}

export async function readPhoto(id: string) {
  return adapter.getPhoto(id);
}

/** Remove stored photo files no longer referenced (call after a listing edit/delete). */
export async function dropPhotos(urls: string[]) {
  for (const u of urls) {
    const m = new RegExp(`^${PHOTO_PATH}/([a-z0-9-]+)/?$`).exec(u);
    if (m) await adapter.deletePhoto(m[1]).catch(() => undefined);
  }
}
