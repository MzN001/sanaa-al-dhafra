"use client";

import { Check, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Segmented } from "@/components/checkout/fields";
import { EXPLORE_STRINGS } from "@/components/explore/strings";
import { Popover } from "@/components/ui/Popover";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { LISTING_CATEGORY_META } from "@/lib/store/categories";
import type { ListingCategory, ListingKind } from "@/lib/store/types";

export type CategoryValue = ListingCategory | "all";
export type KindValue = ListingKind | "all";

/**
 * The one "Filter" control of the Explore toolbar: a kind switch
 * (All / Products / Experiences) and the listing categories with counts.
 * The button names what is active.
 */
export function CategoryFilter({
  kind,
  value,
  counts,
  onKind,
  onChange,
}: {
  kind: KindValue;
  value: CategoryValue;
  counts: Record<ListingCategory, number>;
  onKind: (k: KindValue) => void;
  onChange: (v: CategoryValue) => void;
}) {
  const { l, fmtNumber } = useT();
  const s = useStrings(EXPLORE_STRINGS);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const titleId = useId();
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const active = value === "all" ? null : LISTING_CATEGORY_META.find((c) => c.id === value)!;
  const ActiveIcon = active?.icon ?? SlidersHorizontal;
  const kindLabel = kind === "product" ? s.products : kind === "experience" ? s.experiences : null;
  const label = [kindLabel, active ? l(active.name) : null].filter(Boolean).join(" · ");

  const rows = [{ id: "all" as CategoryValue, name: s.allCategories, icon: LayoutGrid, count: total }, ...LISTING_CATEGORY_META.map((c) => ({ id: c.id as CategoryValue, name: l(c.name), icon: c.icon, count: counts[c.id] }))];

  const pick = (id: CategoryValue) => {
    onChange(id);
    setOpen(false);
    btn.current?.focus({ preventScroll: true });
  };

  return (
    <div className="relative">
      <button
        ref={btn}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? panelId : undefined}
        aria-label={label ? `${s.filter}: ${label}` : s.filter}
        className={cn(
          "hit inline-flex min-h-10 max-w-[16rem] items-center gap-2 rounded-full border px-4 text-[0.875rem] font-medium whitespace-nowrap transition-colors duration-200",
          label ? "border-ink bg-ink text-cream" : "border-line text-ink hover:bg-sand-deep",
        )}
      >
        <ActiveIcon aria-hidden className="size-4 shrink-0" strokeWidth={2} />
        <span className="truncate">{label || s.filter}</span>
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={btn} labelledBy={titleId} align="end" className="w-[19rem] max-w-[calc(100vw-2.5rem)] p-1.5">
        <div id={panelId}>
          <p id={titleId} className="px-3 pt-2 pb-2 text-[0.8125rem] font-medium text-ink-muted">
            {s.filterTitle}
          </p>
          <div className="px-1.5 pb-2">
            <Segmented
              value={kind}
              onChange={onKind}
              label={s.kindLabel}
              layoutId="explore-kind-pill"
              size="sm"
              className="flex w-full"
              options={[
                { id: "all", label: s.all },
                { id: "product", label: s.products },
                { id: "experience", label: s.experiences },
              ]}
            />
          </div>
          <div role="radiogroup" aria-label={s.categoryGroup} className="flex flex-col border-t border-line pt-1.5">
            {rows.map((r) => {
              const checked = value === r.id;
              const Icon = r.icon;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  disabled={r.count === 0 && !checked}
                  onClick={() => pick(r.id)}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-xl px-3 text-start text-[0.9375rem] transition-colors hover:bg-sand-deep disabled:opacity-40 disabled:hover:bg-transparent",
                    checked && "font-semibold",
                  )}
                >
                  <Icon aria-hidden className="size-[1.125rem] shrink-0 text-ink-muted" strokeWidth={2} />
                  <span className="flex-1">{r.name}</span>
                  <span className="tabular text-[0.8125rem] text-ink-muted">{fmtNumber(r.count)}</span>
                  <Check aria-hidden className={cn("size-4 shrink-0 text-accent", checked ? "opacity-100" : "opacity-0")} strokeWidth={2.4} />
                </button>
              );
            })}
          </div>
        </div>
      </Popover>
    </div>
  );
}
