"use client";

/**
 * Global user preferences (comfort controls + locale).
 *
 * - Backed by a tiny external store + useSyncExternalStore, so the server
 *   render and the first client render both use DEFAULT_PREFS (no hydration
 *   mismatch); stored prefs are applied immediately after hydration.
 * - Persisted to localStorage under PREFS_STORAGE_KEY.
 * - Mirrored onto <html>: lang, dir, data-text, data-contrast, data-read-aloud,
 *   data-theme ("dark" or absent) + <meta name="theme-color">.
 *   An inline <head> script (PREFS_BOOT_SCRIPT) applies the same attributes
 *   before first paint so there is no flash of the wrong direction/contrast.
 */

import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { ReactNode } from "react";

export type Locale = "en" | "ar";
export type Theme = "light" | "dark";

export type PodNeeds = {
  wheelchair: boolean;
  pavedPath: boolean;
  kidFriendly: boolean;
};

export type Prefs = {
  locale: Locale;
  /** Colour theme. Default light; the OS setting is deliberately not followed. */
  theme: Theme;
  largeText: boolean;
  highContrast: boolean;
  readAloud: boolean;
  /** POD & Family filter on/off (the Comfort Bar switch). */
  podFilter: boolean;
  /** Which needs the POD filter enforces when it is on (all must match). */
  podNeeds: PodNeeds;
};

import { PREFS_STORAGE_KEY, themeColorFor } from "@/lib/boot";

export { PREFS_STORAGE_KEY };

export const DEFAULT_PREFS: Prefs = {
  locale: "en",
  theme: "light",
  largeText: false,
  highContrast: false,
  readAloud: false,
  podFilter: false,
  podNeeds: { wheelchair: true, pavedPath: true, kidFriendly: false },
};

/* ------------------------------------------------------------------ store */

let current: Prefs = DEFAULT_PREFS;
let loaded = false;
const listeners = new Set<() => void>();

function readStored(): Prefs {
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      locale: parsed.locale === "ar" ? "ar" : "en",
      theme: parsed.theme === "dark" ? "dark" : "light",
      podNeeds: { ...DEFAULT_PREFS.podNeeds, ...(parsed.podNeeds ?? {}) },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function ensureLoaded() {
  if (!loaded && typeof window !== "undefined") {
    current = readStored();
    loaded = true;
  }
}

function getSnapshot(): Prefs {
  ensureLoaded();
  return current;
}

function getServerSnapshot(): Prefs {
  return DEFAULT_PREFS;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === PREFS_STORAGE_KEY) {
      current = readStored();
      listeners.forEach((l) => l());
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function setPrefs(update: Partial<Prefs> | ((p: Prefs) => Partial<Prefs>)) {
  ensureLoaded();
  const patch = typeof update === "function" ? update(current) : update;
  current = { ...current, ...patch };
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* storage unavailable (private mode) — keep in memory */
  }
  listeners.forEach((l) => l());
}

export function applyPrefsToDocument(p: Prefs) {
  const html = document.documentElement;
  html.lang = p.locale === "ar" ? "ar-AE" : "en";
  html.dir = p.locale === "ar" ? "rtl" : "ltr";
  html.dataset.text = p.largeText ? "large" : "normal";
  html.dataset.contrast = p.highContrast ? "high" : "normal";
  html.dataset.readAloud = p.readAloud ? "on" : "off";
  if (p.theme === "dark") html.setAttribute("data-theme", "dark");
  else html.removeAttribute("data-theme");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", themeColorFor(p.theme === "dark", p.highContrast));
}

/* ------------------------------------------------------------ theme switch */

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { ready: Promise<void> };
};

/**
 * Switch theme with a page-wide animation: the new theme grows as a circle out
 * of `origin` (the centre of the toggle that was clicked) via the View
 * Transitions API. Falls back to a 500ms colour fade where the API is missing,
 * and to an instant switch under prefers-reduced-motion.
 */
function switchTheme(next: Theme, origin?: { x: number; y: number }) {
  const apply = () => {
    setPrefs({ theme: next });
    applyPrefsToDocument(current);
  };

  if (prefersReducedMotion()) {
    apply();
    return;
  }

  const doc = document as ViewTransitionDoc;
  if (typeof doc.startViewTransition !== "function") {
    const root = document.documentElement;
    root.classList.add("theme-fading");
    apply();
    window.setTimeout(() => root.classList.remove("theme-fading"), 500);
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 0;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const transition = doc.startViewTransition(() => flushSync(apply));
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 700, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => undefined);
}

/* ---------------------------------------------------------------- context */

export type PrefsContextValue = Prefs & {
  /** True once stored prefs have been applied on the client. */
  hydrated: boolean;
  dir: "ltr" | "rtl";
  isRTL: boolean;
  setLocale: (l: Locale) => void;
  /** Flip light/dark with the circle reveal growing from `origin` (viewport px). */
  toggleTheme: (origin?: { x: number; y: number }) => void;
  toggleLocale: () => void;
  setLargeText: (v: boolean) => void;
  setHighContrast: (v: boolean) => void;
  setReadAloud: (v: boolean) => void;
  setPodFilter: (v: boolean) => void;
  setPodNeeds: (n: Partial<PodNeeds>) => void;
  /** Number of POD needs currently enforced (0 when the filter is off). */
  activePodCount: number;
};

const PrefsContext = createContext<PrefsContextValue | null>(null);

const emptySubscribe = () => () => {};

export function PrefsProvider({ children }: { children: ReactNode }) {
  const prefs = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  // Apply the STORE value (not the hydration-time server snapshot), so a dark /
  // RTL visitor is never flipped to the defaults for a frame. Layout effect:
  // runs before paint, and re-applies after dev-mode remounts reset <html>.
  useLayoutEffect(() => {
    applyPrefsToDocument(getSnapshot());
  }, [prefs]);

  const setLocale = useCallback((locale: Locale) => setPrefs({ locale }), []);
  const toggleLocale = useCallback(() => setPrefs((p) => ({ locale: p.locale === "ar" ? "en" : "ar" })), []);
  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => switchTheme(getSnapshot().theme === "dark" ? "light" : "dark", origin),
    [],
  );
  const setLargeText = useCallback((largeText: boolean) => setPrefs({ largeText }), []);
  const setHighContrast = useCallback((highContrast: boolean) => setPrefs({ highContrast }), []);
  const setReadAloud = useCallback((readAloud: boolean) => setPrefs({ readAloud }), []);
  const setPodFilter = useCallback((podFilter: boolean) => setPrefs({ podFilter }), []);
  const setPodNeeds = useCallback(
    (n: Partial<PodNeeds>) => setPrefs((p) => ({ podNeeds: { ...p.podNeeds, ...n } })),
    [],
  );

  const value = useMemo<PrefsContextValue>(() => {
    const isRTL = prefs.locale === "ar";
    const activePodCount = prefs.podFilter ? Object.values(prefs.podNeeds).filter(Boolean).length : 0;
    return {
      ...prefs,
      hydrated,
      dir: isRTL ? "rtl" : "ltr",
      isRTL,
      setLocale,
      toggleLocale,
      toggleTheme,
      setLargeText,
      setHighContrast,
      setReadAloud,
      setPodFilter,
      setPodNeeds,
      activePodCount,
    };
  }, [prefs, hydrated, setLocale, toggleLocale, toggleTheme, setLargeText, setHighContrast, setReadAloud, setPodFilter, setPodNeeds]);

  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs(): PrefsContextValue {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error("usePrefs must be used inside <PrefsProvider>");
  return ctx;
}
