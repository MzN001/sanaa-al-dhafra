"use client";

/**
 * Directory — every Al Dhafra host in one calm list.
 *   Band 1: five oversized category toggle tiles (live counts)
 *   Band 2: large search field + town chips
 *   Band 3: results header + animated HostCard grid / empty state
 * State is local (static export, no URL state).
 */

import { Accessibility, ChevronDown, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDeferredValue, useId, useMemo, useRef, useState } from "react";
import type { CategoryId, TownId } from "@/data/aldhafra";
import { countByCategory, countByTown, filterHosts } from "@/data/aldhafra";
import { HostCard } from "@/components/hosts/HostCard";
import { PageHeader } from "@/components/shell/PageHeader";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { Button } from "@/components/ui/Button";
import { useStrings, useT } from "@/lib/i18n";
import { DURATION, EASE_IN, EASE_OUT } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { CategoryTiles } from "./CategoryTiles";
import { EmptyState } from "./EmptyState";
import { SearchBand } from "./SearchBand";
import { DIRECTORY_STRINGS } from "./strings";

const PAGE_SIZE = 9;

export function DirectoryScreen() {
  const { t, tn, fmtNumber } = useT();
  const s = useStrings(DIRECTORY_STRINGS);
  const { podFilter, podNeeds, setPodFilter } = usePrefs();

  const [category, setCategory] = useState<CategoryId | null>(null);
  const [town, setTown] = useState<TownId | null>(null);
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query).trim();

  const pod = podFilter ? podNeeds : null;

  const results = useMemo(() => filterHosts({ category, town, query: q, pod }), [category, town, q, pod]);
  const total = useMemo(() => filterHosts({ pod }).length, [pod]);
  // Live counts: each filter's counts reflect every OTHER active filter.
  const categoryCounts = useMemo(() => countByCategory(filterHosts({ town, query: q, pod })), [town, q, pod]);
  const townHosts = useMemo(() => filterHosts({ category, query: q, pod }), [category, q, pod]);
  const townCounts = useMemo(() => countByTown(townHosts), [townHosts]);
  // When nothing shows, would turning POD off help?
  const podHidden = useMemo(
    () => (pod && results.length === 0 ? filterHosts({ category, town, query: q }).length : 0),
    [pod, results.length, category, town, q],
  );

  // A calm first page: nine cards, then an explicit "Show N more" instead of a
  // 28-card wall (16,000px on a phone). Expansion resets when filters change.
  const signature = `${category}|${town}|${q}|${pod ? JSON.stringify(pod) : ""}`;
  const [expandedFor, setExpandedFor] = useState<string | null>(null);
  const expanded = expandedFor === signature;
  const visible = expanded ? results : results.slice(0, PAGE_SIZE);
  const hiddenCount = results.length - visible.length;

  const hasFilters = category !== null || town !== null || query.trim() !== "";
  const filtered = results.length !== total;

  const headingId = useId();
  const catHeadingId = useId();
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  const clearAll = () => {
    setCategory(null);
    setTown(null);
    setQuery("");
    resultsHeadingRef.current?.focus();
  };

  const showing = filtered
    ? s.showingSome
        .replace("{places}", tn("places", results.length))
        .replace("{count}", fmtNumber(results.length))
        .replace("{total}", fmtNumber(total))
    : s.showingAll.replace("{places}", tn("places", results.length));

  return (
    <>
      <PageHeader title={t("directory.title")} subtitle={t("directory.subtitle")} />

      <Stagger className="flex flex-col gap-14 sm:gap-16">
        {/* Band 1 — categories */}
        <StaggerItem className="min-w-0">
          <section aria-labelledby={catHeadingId}>
            <div className="mb-8">
              <h2 id={catHeadingId} className="text-2xl font-semibold">
                {t("directory.categoriesTitle")}
              </h2>
              <p className="mt-2 max-w-[60ch] text-ink-muted">{s.categoryHint}</p>
            </div>
            <CategoryTiles
              selected={category}
              counts={categoryCounts}
              onToggle={(id) => setCategory((c) => (c === id ? null : id))}
            />
          </section>
        </StaggerItem>

        {/* Band 2 — search + town */}
        <StaggerItem className="min-w-0">
          <SearchBand
            query={query}
            onQuery={setQuery}
            town={town}
            onTown={setTown}
            townCounts={townCounts}
            allCount={townHosts.length}
          />
        </StaggerItem>

        {/* Band 3 — results */}
        <StaggerItem className="min-w-0">
          <section aria-labelledby={headingId}>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <div className="min-w-0">
                <h2 id={headingId} ref={resultsHeadingRef} tabIndex={-1} className="text-2xl font-semibold">
                  {t("directory.resultsTitle")}
                </h2>
                <p className="tabular mt-2 text-ink-muted" aria-live="polite" aria-atomic="true">
                  {showing}
                </p>
                {podFilter && (
                  <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-emerald-soft px-4 py-2 text-sm font-medium text-ink">
                    <Accessibility aria-hidden className="size-4 shrink-0 text-emerald" strokeWidth={2.25} />
                    {s.podOn}
                  </p>
                )}
              </div>
              <AnimatePresence initial={false}>
                {hasFilters && (
                  <motion.div
                    key="clear"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT } }}
                    exit={{ opacity: 0, transition: { duration: DURATION.fast, ease: EASE_IN } }}
                  >
                    <Button variant="secondary" icon={RotateCcw} onClick={clearAll}>
                      {t("common.clearFilters")}
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence initial={false} mode="wait">
              {results.length > 0 ? (
                <motion.ul
                  key="grid"
                  className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: DURATION.base } }}
                  exit={{ opacity: 0, transition: { duration: DURATION.fast } }}
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {visible.map((host) => (
                      <motion.li
                        key={host.id}
                        layout="position"
                        className="flex min-w-0"
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.97, transition: { duration: DURATION.fast, ease: EASE_IN } }}
                        transition={{ duration: DURATION.base, ease: EASE_OUT }}
                      >
                        <HostCard host={host} className="w-full" />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  {hiddenCount > 0 && (
                    <li className="col-span-full flex justify-center pt-4">
                      <Button variant="secondary" size="lg" iconEnd={ChevronDown} onClick={() => setExpandedFor(signature)}>
                        {s.showMore.replace("{count}", fmtNumber(hiddenCount))}
                      </Button>
                    </li>
                  )}
                </motion.ul>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT } }}
                  exit={{ opacity: 0, transition: { duration: DURATION.fast } }}
                >
                  <EmptyState
                    query={q}
                    podHidden={podHidden}
                    hasFilters={hasFilters}
                    onClear={clearAll}
                    onPodOff={() => setPodFilter(false)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        </StaggerItem>
      </Stagger>
    </>
  );
}
