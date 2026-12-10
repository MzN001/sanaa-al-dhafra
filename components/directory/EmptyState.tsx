"use client";

import { Accessibility, RotateCcw, SearchX } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/Button";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { useStrings, useT } from "@/lib/i18n";
import { DIRECTORY_STRINGS } from "./strings";

type EmptyStateProps = {
  query: string;
  /** Hosts that would match if the POD filter were off (0 = POD is not the cause). */
  podHidden: number;
  hasFilters: boolean;
  onClear: () => void;
  onPodOff: () => void;
};

/** Friendly "nothing matches" panel with a recovery action. */
export function EmptyState({ query, podHidden, hasFilters, onClear, onPodOff }: EmptyStateProps) {
  const { t, tn } = useT();
  const s = useStrings(DIRECTORY_STRINGS);
  const podCause = podHidden > 0;

  const title = podCause ? s.podTitle : t("directory.emptyTitle");
  const body = podCause
    ? s.podBody.replace("{places}", tn("places", podHidden))
    : query
      ? t("directory.emptyBody", { query })
      : t("directory.emptyBodyNoQuery");

  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-card/60 px-6 py-14 text-center sm:px-10 sm:py-20">
      {/* Illustration: a quiet sun over two dune lines, with the search mark. */}
      <div aria-hidden className="relative grid size-32 place-items-center">
        <span className="absolute inset-0 rounded-full bg-terracotta-soft" />
        <span className="absolute inset-4 rounded-full border border-dashed border-terracotta/40" />
        <motion.span
          className="relative grid size-16 place-items-center rounded-full bg-card text-terracotta shadow-card"
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
        >
          {podCause ? <Accessibility className="size-8" strokeWidth={1.75} /> : <SearchX className="size-8" strokeWidth={1.75} />}
        </motion.span>
        <svg viewBox="0 0 128 32" className="absolute -bottom-2 w-36 text-terracotta/50" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M4 22 C28 10 48 10 70 22" />
          <path d="M58 26 C82 14 104 14 124 26" />
        </svg>
      </div>

      <h3 className="mt-10 text-xl font-semibold text-ink sm:text-2xl">{title}</h3>
      <p className="mt-3 max-w-[46ch] text-ink-muted [overflow-wrap:anywhere]">{body}</p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {podCause ? (
          <>
            <Button variant="accent" icon={Accessibility} onClick={onPodOff}>
              {s.podOff}
            </Button>
            {hasFilters && (
              <Button variant="secondary" icon={RotateCcw} onClick={onClear}>
                {t("directory.emptyAction")}
              </Button>
            )}
          </>
        ) : (
          <Button variant="accent" icon={RotateCcw} onClick={onClear}>
            {t("directory.emptyAction")}
          </Button>
        )}
        <SpeakButton text={`${title}. ${body}`} />
      </div>
    </div>
  );
}
