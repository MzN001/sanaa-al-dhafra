"use client";

import { Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useRef } from "react";
import type { TownId } from "@/data/aldhafra";
import { towns } from "@/data/aldhafra";
import { Chip } from "@/components/ui/Chip";
import { Tooltip } from "@/components/ui/Tooltip";
import { useStrings, useT } from "@/lib/i18n";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { DIRECTORY_STRINGS } from "./strings";

type SearchBandProps = {
  query: string;
  onQuery: (q: string) => void;
  town: TownId | null;
  onTown: (t: TownId | null) => void;
  townCounts: Record<TownId, number>;
  allCount: number;
};

/** Large search field + town chip row. */
export function SearchBand({ query, onQuery, town, onTown, townCounts, allCount }: SearchBandProps) {
  const { t, l } = useT();
  const s = useStrings(DIRECTORY_STRINGS);
  const inputId = useId();
  const townLabelId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const clear = () => {
    onQuery("");
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-10">
      <form
        role="search"
        className="flex max-w-2xl flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          inputRef.current?.blur();
        }}
      >
        <label htmlFor={inputId} className="text-lg font-semibold text-ink">
          {t("directory.searchLabel")}
        </label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute start-4.5 top-1/2 size-5 -translate-y-1/2 text-ink-muted" strokeWidth={2} />
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault();
                onQuery("");
              }
            }}
            placeholder={t("directory.searchPlaceholder")}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            className={
              "min-h-13 w-full rounded-full border border-line bg-card ps-12 pe-14 text-base text-ink " +
              "transition-[border-color] duration-200 hover:border-line-strong focus-visible:border-ink " +
              "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
            }
          />
          <AnimatePresence initial={false}>
            {query && (
              <motion.div
                key="clear"
                className="absolute end-1 top-1/2 -translate-y-1/2"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1, transition: { duration: DURATION.fast, ease: EASE_OUT } }}
                exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.1 } }}
              >
                <Tooltip label={s.clearSearch}>
                  <button
                    type="button"
                    aria-label={s.clearSearch}
                    onClick={clear}
                    className="grid size-11 place-items-center rounded-full text-ink-muted transition-colors hover:bg-sand-deep hover:text-ink"
                  >
                    <X aria-hidden className="size-5" strokeWidth={2.25} />
                  </button>
                </Tooltip>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </form>

      <div className="flex min-w-0 flex-col gap-3">
        <p id={townLabelId} className="text-base font-semibold text-ink">
          {t("directory.townFilter")}
        </p>
        {/* Scrolls sideways on phones (inside its own box, so the page never overflows); wraps from sm. */}
        <div
          role="group"
          aria-labelledby={townLabelId}
          className="no-scrollbar -mx-2 flex gap-2.5 overflow-x-auto px-2 pt-2 pb-4 sm:flex-wrap sm:overflow-visible"
        >
          {/* Label-only chips (as on Explore): towns with no match are dimmed instead of carrying a "0" bubble. */}
          <Chip className="shrink-0" selected={town === null} aria-label={`${t("common.allTowns")} (${allCount})`} onClick={() => onTown(null)}>
            {t("common.allTowns")}
          </Chip>
          {towns.map((tw) => (
            <Chip
              key={tw.id}
              className="shrink-0"
              selected={town === tw.id}
              aria-label={`${l(tw.name)} (${townCounts[tw.id] ?? 0})`}
              disabled={!townCounts[tw.id] && town !== tw.id}
              onClick={() => onTown(town === tw.id ? null : tw.id)}
            >
              {l(tw.name)}
            </Chip>
          ))}
        </div>
      </div>
    </div>
  );
}
