/**
 * Server-safe constants (no "use client") used by the root layout.
 * The inline boot script runs in <head> before paint: it applies stored
 * prefs to <html> (lang, dir, data-text, data-contrast, data-read-aloud,
 * data-theme, data-rail), updates <meta name="theme-color"> and decides
 * whether the intro plays (data-intro="play"). A page opened from another
 * page of this site (for example Orders in a new tab) skips the intro.
 */

export const PREFS_STORAGE_KEY = "murshid:prefs:v1";
export const INTRO_SESSION_KEY = "murshid:intro:v1";
/** Desktop sidebar pinned open ("1"). A layout choice, kept apart from the comfort prefs. */
export const RAIL_PIN_KEY = "murshid:rail-pinned:v1";

/** Browser chrome colour per theme and contrast. */
export const THEME_COLORS = { light: "#E3EDE5", dark: "#121413", lightHigh: "#FFFFFF", darkHigh: "#000000" } as const;

export function themeColorFor(dark: boolean, high: boolean): string {
  return dark ? (high ? THEME_COLORS.darkHigh : THEME_COLORS.dark) : high ? THEME_COLORS.lightHigh : THEME_COLORS.light;
}

const C = JSON.stringify(THEME_COLORS);

/** Inline script for <head>: applies stored prefs before first paint. */
export const PREFS_BOOT_SCRIPT = `(function(){try{var h=document.documentElement;var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFS_STORAGE_KEY,
)})||"{}");var ar=p.locale==="ar";h.lang=ar?"ar-AE":"en";h.dir=ar?"rtl":"ltr";h.dataset.text=p.largeText?"large":"normal";h.dataset.contrast=p.highContrast?"high":"normal";h.dataset.readAloud=p.readAloud?"on":"off";var dk=p.theme==="dark",C=${C};if(dk)h.setAttribute("data-theme","dark");else h.removeAttribute("data-theme");var tc=dk?(p.highContrast?C.darkHigh:C.dark):(p.highContrast?C.lightHigh:C.light);var sm=function(){var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",tc);};sm();document.addEventListener("DOMContentLoaded",sm);try{if(localStorage.getItem(${JSON.stringify(
  RAIL_PIN_KEY,
)})==="1")h.dataset.rail="pinned";}catch(e){}var rm=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;var ik=${JSON.stringify(INTRO_SESSION_KEY)};var own=false;try{own=!!document.referrer&&new URL(document.referrer).origin===location.origin;}catch(e){}if(own){sessionStorage.setItem(ik,"1");}else if(!rm&&!sessionStorage.getItem(ik)){h.dataset.intro="play";}}catch(e){}})();`;
