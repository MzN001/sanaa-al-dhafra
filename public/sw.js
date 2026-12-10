/* Sanaa Al Dhafra — offline service worker (hand-written, no Workbox).
 *
 * Registered ONLY by production builds (components/pwa/ServiceWorker.tsx);
 * `next dev` unregisters it and clears these caches (kill switch).
 *
 * Strategies (same-origin GET only):
 *   /_next/static/*, fonts, icons, images  cache-first (immutable, hashed)
 *   pages (navigations), other JS/CSS      stale-while-revalidate
 *   RSC payloads (?_rsc= / RSC header)     network-first, cache fallback
 *   /api/store/{snapshot,version,impact}/  network-first, cache fallback
 *   every other /api/** (incl. /api/ai/*, /api/store/events SSE, exports,
 *   photos uploads), and every POST/PATCH/DELETE: never touched
 * Offline navigation with nothing cached → the inline offline page.
 *
 * Scope: the SW lives at the site root (/sw.js) and resolves every path
 * against its own location (self.registration.scope), so the same file works
 * for the server build and the static export (trailingSlash: true URLs).
 * Bump VERSION to invalidate every cache on the next activation.
 */
/* eslint-disable */
"use strict";

const VERSION = "v1";
const PREFIX = "sanaa-";
const SHELL = `${PREFIX}shell-${VERSION}`;
const RUNTIME = `${PREFIX}runtime-${VERSION}`;
const API = `${PREFIX}api-${VERSION}`;
const KEEP = [SHELL, RUNTIME, API];
const RUNTIME_MAX = 160;

const scopeUrl = (p) => new URL(p, self.registration.scope).href;

/** App shell: the main routes + manifest + icons. Missing ones are skipped. */
const SHELL_PATHS = ["./", "marketplace/", "explore/", "impact/", "passport/", "voice-sell/", "seller-hub/", "manifest.webmanifest", "icons/icon-192.png", "icons/icon.svg"];

const API_CACHED = /\/api\/store\/(snapshot|version|impact)\/?$/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await Promise.all(SHELL_PATHS.map((p) => cache.add(new Request(scopeUrl(p), { cache: "reload" })).catch(() => undefined)));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith(PREFIX) && !KEEP.includes(n)).map((n) => caches.delete(n)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => undefined);
      await self.clients.claim();
    })(),
  );
});

/** The page posts the resources it loaded (JS/CSS/fonts) after first load: precache them. */
self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "precache" && Array.isArray(data.urls)) {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(RUNTIME);
        const urls = data.urls.filter((u) => typeof u === "string" && isSameOrigin(u) && isStaticAsset(new URL(u))).slice(0, 200);
        await Promise.all(
          urls.map(async (u) => {
            if (await cache.match(u)) return;
            await cache.add(u).catch(() => undefined);
          }),
        );
      })(),
    );
  } else if (data.type === "skip-waiting") {
    self.skipWaiting();
  }
});

function isSameOrigin(u) {
  try {
    return new URL(u, self.location.href).origin === self.location.origin;
  } catch {
    return false;
  }
}

function isStaticAsset(url) {
  return (
    url.pathname.includes("/_next/static/") ||
    /\.(?:js|css|woff2?|ttf|otf|png|jpe?g|webp|gif|svg|ico|webmanifest)$/i.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return; // never cache writes
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.headers.get("range")) return;

  if (url.pathname.includes("/api/")) {
    if (API_CACHED.test(url.pathname)) event.respondWith(networkFirst(event, req, API));
    return; // /api/ai/*, SSE, export, photos, writes: straight to the network
  }

  if (req.mode === "navigate") {
    event.respondWith(navigate(event, req));
    return;
  }
  if (url.searchParams.has("_rsc") || req.headers.get("RSC") === "1") {
    event.respondWith(networkFirst(event, req, RUNTIME));
    return;
  }
  if (url.pathname.includes("/_next/static/") || /\.(?:woff2?|ttf|otf|png|jpe?g|webp|gif|ico)$/i.test(url.pathname)) {
    event.respondWith(cacheFirst(event, req));
    return;
  }
  if (isStaticAsset(url)) event.respondWith(staleWhileRevalidate(event, req, RUNTIME));
});

async function put(cacheName, req, res) {
  if (!res || !res.ok || res.type === "opaque") return;
  const cc = res.headers.get("Cache-Control") || "";
  if (cacheName !== API && /no-store/.test(cc) && !/\/_next\//.test(req.url) && req.mode !== "navigate") return;
  const cache = await caches.open(cacheName);
  await cache.put(req, res);
  if (cacheName === RUNTIME) trim(cache);
}

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length > RUNTIME_MAX) await Promise.all(keys.slice(0, keys.length - RUNTIME_MAX).map((k) => cache.delete(k)));
}

async function cacheFirst(event, req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  event.waitUntil(put(RUNTIME, req, res.clone()));
  return res;
}

async function staleWhileRevalidate(event, req, cacheName) {
  const hit = await caches.match(req, { ignoreVary: true });
  const net = fetch(req)
    .then((res) => {
      event.waitUntil(put(cacheName, req, res.clone()));
      return res;
    })
    .catch(() => undefined);
  if (hit) {
    event.waitUntil(net);
    return hit;
  }
  return (await net) || Response.error();
}

async function networkFirst(event, req, cacheName) {
  try {
    const res = await fetch(req);
    event.waitUntil(put(cacheName, req, res.clone()));
    return res;
  } catch (e) {
    const hit = await caches.match(req, { ignoreVary: true });
    if (hit) {
      const h = new Headers(hit.headers);
      h.set("X-SW-Cache", "fallback");
      return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: h });
    }
    throw e;
  }
}

/** Pages: stale-while-revalidate (cached copy of THIS url), else network, else the offline page. */
async function navigate(event, req) {
  const cache = await caches.open(RUNTIME);
  const hit = (await cache.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true }));
  const net = (async () => {
    try {
      const res = (await event.preloadResponse) || (await fetch(req));
      if (res && res.ok) event.waitUntil(cache.put(req, res.clone()));
      return res;
    } catch {
      return undefined;
    }
  })();
  if (hit) {
    event.waitUntil(net);
    return hit;
  }
  const res = await net;
  // Never substitute another route's HTML (it would hydrate the wrong page).
  return res || offlinePage();
}

function offlinePage() {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline · Sanaa Al Dhafra</title><style>
:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#F9F8F6;color:#111;font:16px/1.6 system-ui,"Segoe UI",Tahoma,sans-serif;padding:24px}
@media (prefers-color-scheme:dark){body{background:#121413;color:#F3F4F6}a{color:#F9F8F6}}
main{max-width:30rem}h1{font-size:1.75rem;line-height:1.2;margin:0 0 .5rem}p{margin:.25rem 0 1rem}.ar{direction:rtl;text-align:right;border-top:1px solid #E4E4E7;padding-top:1rem;margin-top:1.5rem}
.bar{height:4px;width:64px;background:#1E3F32;border-radius:2px;margin-bottom:1.5rem}a{display:inline-flex;min-height:44px;align-items:center;padding:0 20px;border-radius:999px;background:#111;color:#F9F8F6;text-decoration:none}
</style></head><body><main><div class="bar"></div><h1>You're offline</h1><p>This page hasn't been saved on this device yet. Pages you've already opened, and the saved listings, still work without a connection.</p><a href="${scopeUrl("./")}">Back to Sanaa Al Dhafra</a>
<div class="ar" lang="ar"><h1>أنت غير متصل</h1><p>لم تُحفظ هذه الصفحة على جهازك بعد. الصفحات التي فتحتها سابقًا والمنتجات المحفوظة تعمل دون اتصال.</p></div></main></body></html>`;
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
