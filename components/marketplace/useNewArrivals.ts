"use client";

import { useEffect, useRef, useState } from "react";
import type { Listing } from "@/lib/store/types";

const FRESH_MS = 9000;

/**
 * Ids of listings that arrived through live sync after the first real data
 * (not the ones present on load). Each stays "fresh" for ~9 s. `lastBatch`
 * is the size of the most recent arrival (for an aria-live note).
 */
export function useNewArrivals(listings: Listing[], ready: boolean) {
  const known = useRef<Set<string> | null>(null);
  const timers = useRef<number[]>([]);
  const [fresh, setFresh] = useState<Set<string>>(() => new Set());
  const [lastBatch, setLastBatch] = useState({ n: 0, at: 0 });

  useEffect(() => {
    if (!ready) return;
    if (!known.current) {
      known.current = new Set(listings.map((l) => l.id));
      return;
    }
    const added = listings.filter((l) => !known.current!.has(l.id)).map((l) => l.id);
    if (!added.length) return;
    added.forEach((id) => known.current!.add(id));
    setFresh((f) => new Set([...f, ...added]));
    setLastBatch({ n: added.length, at: Date.now() });
    timers.current.push(
      window.setTimeout(() => {
        setFresh((f) => {
          const n = new Set(f);
          added.forEach((id) => n.delete(id));
          return n;
        });
      }, FRESH_MS),
    );
  }, [listings, ready]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((t) => window.clearTimeout(t));
  }, []);

  return { fresh, lastBatch };
}
