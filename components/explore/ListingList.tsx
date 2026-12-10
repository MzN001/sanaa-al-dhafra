"use client";

import { AnimatePresence, motion } from "motion/react";
import { Accessibility, Info, MapPinOff, RotateCcw, X } from "lucide-react";
import type { TownId, Vehicle } from "@/data/aldhafra";
import { getTown } from "@/data/aldhafra";
import { ListingCard } from "@/components/market/ListingCard";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { EXPLORE_STRINGS, fill } from "@/components/explore/strings";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import type { Listing } from "@/lib/store/types";

export type ListingListProps = {
  listings: Listing[];
  vehicle: Vehicle;
  selectedId: string | null;
  townFilter: TownId | null;
  podFilterOn: boolean;
  /** Ids that just arrived through live sync (brief highlight). */
  fresh: Set<string>;
  /** lg+: slim cards in a scrolling column beside the map. Below: snap row. */
  desktop: boolean;
  onSelect: (l: Listing) => void;
  onAction: (l: Listing) => void;
  onDetails: (l: Listing) => void;
  onClearTown: () => void;
  onClearFilters: () => void;
  onPodOff: () => void;
  className?: string;
};

/**
 * Result header (count + town chip) and slim ListingCards beside the map.
 * One list whose layout changes by breakpoint, so every card id
 * (listing-<id>) exists once. Tapping a card selects its pin; the action
 * button runs the same order / booking flow as the marketplace.
 */
export function ListingList({ listings, vehicle, selectedId, townFilter, podFilterOn, fresh, desktop, onSelect, onAction, onDetails, onClearTown, onClearFilters, onPodOff, className }: ListingListProps) {
  const { l, tn, fmtNumber } = useT();
  const s = useStrings(EXPLORE_STRINGS);
  const faded = vehicle === "sedan" ? listings.filter((x) => !x.sedanOk).length : 0;
  const townName = townFilter ? l(getTown(townFilter).name) : null;

  return (
    <section aria-labelledby="explore-places-title" className={cn("flex min-w-0 flex-col gap-3", className)}>
      <header className="flex flex-col gap-2.5">
        <div className="flex flex-col gap-0.5">
          <h2 id="explore-places-title" className="text-base font-semibold">
            {s.listingsTitle}
          </h2>
          <p aria-live="polite" className="text-[0.8125rem] text-ink-muted">
            <span className="font-medium text-ink">{tn("places", listings.length)}</span>
            {faded > 0 && <> · {fill(s.fadedNote, { count: fmtNumber(faded) })}</>}
          </p>
        </div>
        {(townName || podFilterOn) && (
          <div className="flex flex-wrap items-center gap-2">
            {townName && (
              <button
                type="button"
                onClick={onClearTown}
                aria-label={fill(s.clearTown, { town: townName })}
                className="hit inline-flex min-h-9 items-center gap-1.5 rounded-full bg-ink ps-3.5 pe-2.5 text-[0.875rem] font-medium text-cream transition-transform duration-200 active:scale-[0.97]"
              >
                {fill(s.showingTown, { town: townName })}
                <X aria-hidden className="size-4" />
              </button>
            )}
            {podFilterOn && (
              <Badge tone="outline" size="sm" icon={Accessibility}>
                {s.accessFilterOn}
              </Badge>
            )}
          </div>
        )}
      </header>

      {listings.length === 0 ? (
        <EmptyState podFilterOn={podFilterOn} onClearFilters={onClearFilters} onPodOff={onPodOff} />
      ) : (
        <ul
          className={cn(
            desktop
              ? "-me-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-1 pt-3 pe-3 pb-4"
              : "-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pt-3 pb-4 sm:-mx-8 sm:scroll-px-8 sm:px-8",
          )}
        >
          <AnimatePresence initial={false}>
            {listings.map((x) => {
              const isNew = fresh.has(x.id);
              return (
                <motion.li
                  key={x.id}
                  layout="position"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.3, ease: EASE_OUT }}
                  className={cn("relative", desktop ? "w-full" : "flex w-[min(21rem,84vw)] shrink-0 snap-start")}
                >
                  <ListingCard
                    listing={x}
                    variant="slim"
                    headingLevel="h3"
                    selected={x.id === selectedId || isNew}
                    dimmed={vehicle === "sedan" && !x.sedanOk}
                    onSelect={onSelect}
                    onAction={onAction}
                    actionLabel={x.kind === "product" ? s.actionProduct : s.actionExperience}
                    extraActions={
                      <Button variant="ghost" size="icon" icon={Info} aria-label={fill(s.detailsFor, { title: l(x.title) })} title={s.details} onClick={() => onDetails(x)} />
                    }
                    className={desktop ? undefined : "w-full"}
                  />
                  <AnimatePresence>
                    {isNew && (
                      <motion.span
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="eyebrow pointer-events-none absolute -top-2.5 end-4 z-20 inline-flex h-6 items-center rounded-full bg-accent px-3 !text-[0.6875rem] text-on-accent"
                      >
                        {s.newBadge}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}

function EmptyState({ podFilterOn, onClearFilters, onPodOff }: { podFilterOn: boolean; onClearFilters: () => void; onPodOff: () => void }) {
  const { t } = useT();
  const s = useStrings(EXPLORE_STRINGS);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_OUT }}
      className="flex flex-col items-start gap-4 rounded-card border border-dashed border-line-strong bg-card/60 p-5"
    >
      <span aria-hidden className="grid size-11 place-items-center rounded-full bg-sand-deep text-ink-muted">
        <MapPinOff className="size-5" />
      </span>
      <div>
        <h3 className="text-lg font-semibold">{t("explore.noResults")}</h3>
        <p className="mt-2 max-w-[42ch] text-ink-muted">{s.emptyHint}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" icon={RotateCcw} onClick={onClearFilters}>
          {t("common.clearFilters")}
        </Button>
        {podFilterOn && (
          <Button variant="secondary" icon={Accessibility} onClick={onPodOff}>
            {s.podOff}
          </Button>
        )}
        <SpeakButton text={`${t("explore.noResults")}. ${s.emptyHint}`} />
      </div>
    </motion.div>
  );
}
