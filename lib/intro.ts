/**
 * Intro state shared by IntroReveal, the shell (sidebar/comfort bar entrance)
 * and PageTransition (skeleton → content after the reveal).
 *
 *   "playing" — the opening animation is on screen
 *   "done"    — app is fully revealed
 *
 * Screens normally don't need this; <Stagger> already waits for it.
 */

import { useSyncExternalStore } from "react";

export type IntroPhase = "playing" | "done";

import { INTRO_SESSION_KEY } from "@/lib/boot";

export { INTRO_SESSION_KEY };

let phase: IntroPhase | null = null;
const listeners = new Set<() => void>();

function initial(): IntroPhase {
  if (typeof document === "undefined") return "done";
  const v = document.documentElement.dataset.intro;
  return v === "play" || v === "running" ? "playing" : "done";
}

export function getIntroPhase(): IntroPhase {
  if (phase === null) phase = initial();
  return phase;
}

export function finishIntro() {
  try {
    sessionStorage.setItem(INTRO_SESSION_KEY, "1");
  } catch {
    /* ignore */
  }
  delete document.documentElement.dataset.intro;
  phase = "done";
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useIntroPhase(): IntroPhase {
  return useSyncExternalStore(subscribe, getIntroPhase, () => "done");
}
