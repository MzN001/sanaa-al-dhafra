"use client";

import { useEffect } from "react";

/**
 * Registers /sw.js — PRODUCTION BUILDS ONLY.
 *
 * Kill switch: whenever registration is off (any non-production build, i.e.
 * `next dev`, or NEXT_PUBLIC_DISABLE_SW=1 at build time), every existing
 * registration on this origin is unregistered and the "sanaa-*" caches are
 * deleted, so a worker left over from a production run can never serve stale
 * files during development.
 *
 * After the first load the page posts the JS/CSS/font/image URLs it actually
 * loaded to the worker, which precaches them (the app shell for offline use).
 */
const ENABLED = process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_DISABLE_SW !== "1";
const SW_URL = "/sw.js";

async function killSwitch() {
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.unregister()));
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith("sanaa-")).map((n) => caches.delete(n)));
    }
  } catch {
    /* ignore */
  }
}

function loadedAssetUrls(): string[] {
  try {
    const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    return entries.map((e) => e.name).filter((u) => u.startsWith(location.origin) && !u.includes("/api/"));
  } catch {
    return [];
  }
}

export function ServiceWorker() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    // Service workers need a secure context (https or localhost).
    if (!window.isSecureContext) return;
    if (!ENABLED) {
      void killSwitch();
      return;
    }
    let cancelled = false;
    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register(SW_URL, { scope: "/" });
        await navigator.serviceWorker.ready;
        if (cancelled) return;
        (reg.active ?? navigator.serviceWorker.controller)?.postMessage({ type: "precache", urls: loadedAssetUrls() });
      } catch {
        /* unsupported scheme (e.g. some WebViews) — the app still works online */
      }
    };
    if (document.readyState === "complete") void register();
    else window.addEventListener("load", () => void register(), { once: true });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
