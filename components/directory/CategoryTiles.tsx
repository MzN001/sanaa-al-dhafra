"use client";

import { Check } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import type { Category, CategoryId } from "@/data/aldhafra";
import { categories } from "@/data/aldhafra";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { DURATION, EASE_OUT, SPRING } from "@/lib/motion";

type CategoryTilesProps = {
  selected: CategoryId | null;
  counts: Record<CategoryId, number>;
  onToggle: (id: CategoryId) => void;
};

/**
 * Five oversized toggle tiles. 2 columns on phones (the fifth spans both),
 * 3 on sm, 5 on xl.
 */
export function CategoryTiles({ selected, counts, onToggle }: CategoryTilesProps) {
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 xl:grid-cols-5">
      {categories.map((cat, i) => (
        <li key={cat.id} className={cn("flex min-w-0", i === categories.length - 1 && "col-span-2 sm:col-span-1")}>
          <CategoryTile cat={cat} count={counts[cat.id]} selected={selected === cat.id} onToggle={onToggle} />
        </li>
      ))}
    </ul>
  );
}

function CategoryTile({ cat, count, selected, onToggle }: { cat: Category; count: number; selected: boolean; onToggle: (id: CategoryId) => void }) {
  const { l, tn } = useT();
  const Icon = cat.icon;

  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      onClick={() => onToggle(cat.id)}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.97 }}
      transition={SPRING}
      className={cn(
        "relative flex min-h-36 w-full min-w-0 flex-col items-start gap-5 rounded-card border border-line p-5 text-start shadow-card",
        "transition-[background-color,box-shadow] duration-300 ease-out hover:shadow-lift sm:min-h-44 sm:p-6",
        !selected && "bg-card",
      )}
      style={selected ? { backgroundColor: `color-mix(in oklab, ${cat.colorVar} 9%, var(--card))` } : undefined}
    >
      {/* Selected outline in the category colour (fades in, no layout shift). */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-card border-2"
        style={{ borderColor: cat.colorVar }}
        initial={false}
        animate={{ opacity: selected ? 1 : 0 }}
        transition={{ duration: DURATION.base, ease: EASE_OUT }}
      />

      <span className="flex w-full items-start justify-between gap-3">
        <motion.span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-xl transition-colors duration-300 sm:size-12"
          style={
            selected
              ? { backgroundColor: cat.colorVar, color: "var(--card)" }
              : { backgroundColor: `color-mix(in oklab, ${cat.colorVar} 13%, transparent)`, color: cat.colorVar }
          }
          initial={false}
          animate={{ scale: selected ? 1.06 : 1 }}
          transition={SPRING}
        >
          <Icon className="size-5 sm:size-6" strokeWidth={1.75} />
        </motion.span>

        <AnimatePresence initial={false}>
          {selected && (
            <motion.span
              key="check"
              aria-hidden
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5, transition: { duration: DURATION.fast } }}
              transition={SPRING}
              className="grid size-8 shrink-0 place-items-center rounded-full"
              style={{ backgroundColor: cat.colorVar, color: "var(--card)" }}
            >
              <Check className="size-4" strokeWidth={3} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>

      <span className="mt-auto flex min-w-0 flex-col gap-1.5">
        <span className="text-lg font-semibold leading-snug text-ink [overflow-wrap:anywhere] sm:text-xl">{l(cat.name)}</span>
        {/* Blurb: visible from sm up; still part of the accessible name on phones. */}
        <span className="sr-only text-sm leading-relaxed text-ink-muted sm:not-sr-only">{l(cat.blurb)}</span>
        <span className="tabular mt-1 text-sm font-medium text-ink-muted">{tn("places", count)}</span>
      </span>
    </motion.button>
  );
}
