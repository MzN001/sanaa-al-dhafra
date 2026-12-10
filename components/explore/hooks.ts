"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Size } from "@/components/explore/geometry";

/** matchMedia as an external store. Server / first paint → false. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (cb: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", cb);
      return () => mql.removeEventListener("change", cb);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Content-box size of an element (null until measured). */
export function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width < 1 || height < 1) return;
      setSize((prev) => (prev && Math.abs(prev.w - width) < 0.5 && Math.abs(prev.h - height) < 0.5 ? prev : { w: width, h: height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, size };
}

/**
 * Registry of label elements whose rendered size we need (for collision-free
 * placement). `tick` bumps whenever any label resizes (locale, Large Text).
 */
export function useLabelSizes() {
  const els = useRef(new Map<string, HTMLElement>());
  const roRef = useRef<ResizeObserver | null>(null);
  const [tick, setTick] = useState(0);

  const getRO = () => {
    if (!roRef.current && typeof ResizeObserver !== "undefined") {
      roRef.current = new ResizeObserver(() => setTick((t) => t + 1));
    }
    return roRef.current;
  };

  useEffect(() => () => roRef.current?.disconnect(), []);

  /** Stable ref callback per id (a new function each render would re-observe and loop). */
  const callbacks = useRef(new Map<string, (el: HTMLElement | null) => void>());
  const register = useCallback((id: string) => {
    const cached = callbacks.current.get(id);
    if (cached) return cached;
    const cb = (el: HTMLElement | null) => {
      const ro = getRO();
      const prev = els.current.get(id);
      if (prev && prev !== el) {
        ro?.unobserve(prev);
        els.current.delete(id);
      }
      if (el) {
        els.current.set(id, el);
        ro?.observe(el);
      }
    };
    callbacks.current.set(id, cb);
    return cb;
  }, []);

  const measure = useCallback((id: string) => {
    const el = els.current.get(id);
    return el ? { w: el.offsetWidth, h: el.offsetHeight } : null;
  }, []);

  return { register, measure, tick };
}
