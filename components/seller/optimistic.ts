"use client";

import { useCallback, useMemo, useState } from "react";

/** Record an optimistic status move: shown while the server still reports `from`. */
export type Mover<S extends string> = (id: string, from: S, to: S) => void;

/**
 * The seller feeds refetch after a store version bump, which can take a
 * second or two. Overlay the seller's own moves so the card regroups, the
 * badge drops and stats update at once. An override applies only while the
 * server still says `from`, so a later change from another device wins.
 */
export function useOptimisticStatus<S extends string, T extends { id: string; status: S }>(items: T[]): [T[], Mover<S>] {
  const [over, setOver] = useState<Record<string, { from: S; to: S }>>({});
  const view = useMemo(
    () =>
      items.map((item) => {
        const o = over[item.id];
        return o && o.from !== o.to && item.status === o.from ? { ...item, status: o.to } : item;
      }),
    [items, over],
  );
  const move = useCallback<Mover<S>>((id, from, to) => setOver((m) => ({ ...m, [id]: { from, to } })), []);
  return [view, move];
}
