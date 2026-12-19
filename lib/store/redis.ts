import "server-only";

/**
 * Tiny Upstash Redis client over its REST API (no extra dependency).
 *
 * Vercel's Upstash integration sets KV_REST_API_URL + KV_REST_API_TOKEN;
 * a direct Upstash setup uses UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN.
 * Either pair works. Without them, redisConfigured() is false and callers
 * fall back to files / memory.
 */

const URL_ = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "").trim().replace(/\/+$/, "");
const TOKEN = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "").trim();

export function redisConfigured(): boolean {
  return URL_.length > 0 && TOKEN.length > 0;
}

type Arg = string | number;

/** Run one Redis command, e.g. redis(["SET", "k", "v"]). Throws on HTTP or Redis errors. */
export async function redis<T = unknown>(args: Arg[]): Promise<T> {
  const res = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(args.map(String)),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as { result?: T; error?: string } | null;
  if (!res.ok || !json || json.error) throw new Error(`redis ${String(args[0])} failed: ${json?.error ?? res.status}`);
  return json.result as T;
}
