"use client";

import { cn } from "@/lib/cn";
import { useStrings } from "@/lib/i18n";
import { MARKET_STRINGS } from "@/components/marketplace/strings";

/** Subtle sync indicator: an orange "Live" dot when the store streams changes, "Offline" otherwise. */
export function SyncDot({ state, className }: { state: "connecting" | "live" | "local"; className?: string }) {
  const s = useStrings(MARKET_STRINGS);
  if (state === "connecting") return null;
  const live = state === "live";
  return (
    <span className={cn("ms-auto inline-flex items-center gap-2 text-[0.8125rem] text-ink-muted", className)} title={live ? s.liveHint : s.localHint}>
      <span aria-hidden className="relative grid size-2.5 place-items-center">
        {live && <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />}
        <span className={cn("relative size-2 rounded-full", live ? "bg-accent" : "border border-ink-muted")} />
      </span>
      <span>{live ? s.live : s.local}</span>
      <span className="sr-only">. {live ? s.liveHint : s.localHint}</span>
    </span>
  );
}
