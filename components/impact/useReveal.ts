"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { useIntroPhase } from "@/lib/intro";

/**
 * Chart entrance trigger: `show` turns true once the element is in view AND
 * the intro has finished. `reduced` = prefers-reduced-motion; charts then
 * render their final state immediately with no transition.
 */
export function useReveal<T extends Element>() {
  const ref = useRef<T>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const intro = useIntroPhase();
  const reduced = useReducedMotion() === true;
  return { ref, show: reduced || (inView && intro === "done"), reduced };
}

/** Observed content-box size of an element (0×0 until measured). */
export function useElementSize<T extends Element>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) setSize((s) => (s.width === r.width && s.height === r.height ? s : { width: r.width, height: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}
