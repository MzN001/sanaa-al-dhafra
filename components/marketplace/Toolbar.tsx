"use client";

import { ArrowDownUp, Check, ChevronDown, LayoutGrid, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";
import { towns } from "@/data/aldhafra";
import type { TownId } from "@/data/aldhafra";
import { Segmented } from "@/components/checkout/fields";
import { MARKET_STRINGS } from "@/components/marketplace/strings";
import { Popover } from "@/components/ui/Popover";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { LISTING_CATEGORY_META } from "@/lib/store/categories";
import type { ListingCategory, ListingFilter, ListingKind } from "@/lib/store/types";

export type KindValue = ListingKind | "all";
export type SortValue = NonNullable<ListingFilter["sort"]>;
export const SORTS: SortValue[] = ["newest", "price-asc", "price-desc", "popular", "rating"];

const pill =
  "hit inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-[0.875rem] font-medium whitespace-nowrap transition-colors duration-200";

/** Native <select> dressed as a toolbar pill (keeps the platform picker on phones). */
function PillSelect<T extends string>({ value, text, onChange, label, icon: Icon, active, children }: { value: T; text: string; onChange: (v: T) => void; label: string; icon: LucideIcon; active: boolean; children: ReactNode }) {
  return (
    <span className={cn(pill, "relative focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-[var(--ring)] focus-within:outline-solid", active ? "border-ink bg-ink text-cream" : "border-line text-ink hover:bg-sand-deep")}>
      <Icon aria-hidden className="size-4 shrink-0" strokeWidth={2} />
      <span aria-hidden className="max-w-[11rem] truncate">
        {text}
      </span>
      <ChevronDown aria-hidden className="size-4 shrink-0" />
      <select value={value} onChange={(e) => onChange(e.target.value as T)} aria-label={label} className="absolute inset-0 size-full cursor-pointer appearance-none rounded-full opacity-0">
        {children}
      </select>
    </span>
  );
}

export function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const s = useStrings(MARKET_STRINGS);
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">
        {s.searchLabel}
      </label>
      <Search aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-ink-muted" />
      <input
        ref={ref}
        id={id}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={s.searchPlaceholder}
        autoComplete="off"
        enterKeyHint="search"
        className="min-h-12 w-full rounded-full border border-line-strong bg-card ps-12 pe-12 text-base text-ink placeholder:text-ink-subtle transition-colors hover:border-ink/60 focus-visible:border-ink [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            ref.current?.focus();
          }}
          aria-label={s.clearSearch}
          className="absolute end-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-sand-deep hover:text-ink"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}
    </div>
  );
}

export function KindSwitch({ value, onChange, layoutId = "market-kind", className }: { value: KindValue; onChange: (v: KindValue) => void; layoutId?: string; className?: string }) {
  const s = useStrings(MARKET_STRINGS);
  return (
    <Segmented
      value={value}
      onChange={onChange}
      label={s.kindLabel}
      layoutId={layoutId}
      className={className}
      options={[
        { id: "all", label: s.all },
        { id: "product", label: s.products },
        { id: "experience", label: s.experiences },
      ]}
    />
  );
}

export function TownSelect({ value, onChange }: { value: TownId | "all"; onChange: (v: TownId | "all") => void }) {
  const { l } = useT();
  const s = useStrings(MARKET_STRINGS);
  const name = value === "all" ? s.allTowns : l(towns.find((t) => t.id === value)!.name);
  return (
    <PillSelect value={value} text={name} onChange={onChange} label={s.town} icon={MapPin} active={value !== "all"}>
        <option value="all">{s.allTowns}</option>
        {towns.map((t) => (
          <option key={t.id} value={t.id}>
            {l(t.name)}
          </option>
        ))}
    </PillSelect>
  );
}

export function SortSelect({ value, onChange }: { value: SortValue; onChange: (v: SortValue) => void }) {
  const s = useStrings(MARKET_STRINGS);
  return (
    <PillSelect value={value} text={s.sortBy[value]} onChange={onChange} label={s.sort} icon={ArrowDownUp} active={false}>
        {SORTS.map((k) => (
          <option key={k} value={k}>
            {s.sortBy[k]}
          </option>
        ))}
    </PillSelect>
  );
}

export function CategoryMenu({ value, counts, onChange }: { value: ListingCategory | "all"; counts: Record<ListingCategory, number>; onChange: (v: ListingCategory | "all") => void }) {
  const { l, fmtNumber } = useT();
  const s = useStrings(MARKET_STRINGS);
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const panelId = useId();
  const active = value === "all" ? null : LISTING_CATEGORY_META.find((c) => c.id === value)!;
  const Icon = active?.icon ?? SlidersHorizontal;
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const rows = [{ id: "all" as const, name: s.allCategories, icon: LayoutGrid, count: total }, ...LISTING_CATEGORY_META.map((c) => ({ id: c.id, name: l(c.name), icon: c.icon, count: counts[c.id] }))];
  const pick = (id: ListingCategory | "all") => {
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
        aria-label={active ? `${s.category}: ${l(active.name)}` : s.category}
        className={cn(pill, active ? "border-ink bg-ink text-cream" : "border-line text-ink hover:bg-sand-deep")}
      >
        <Icon aria-hidden className="size-4 shrink-0" strokeWidth={2} />
        <span className="max-w-[12rem] truncate">{active ? l(active.name) : s.category}</span>
        <ChevronDown aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={btn} labelledBy={titleId} align="start" className="w-[19rem] max-w-[calc(100vw-2.5rem)] p-1.5">
        <div id={panelId}>
          <p id={titleId} className="px-3 pt-2 pb-1.5 text-[0.8125rem] font-medium text-ink-muted">
            {s.categoryTitle}
          </p>
          <div role="radiogroup" aria-labelledby={titleId} className="flex flex-col">
            {rows.map((r) => {
              const checked = value === r.id;
              const RIcon = r.icon;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  disabled={r.count === 0 && !checked}
                  onClick={() => pick(r.id)}
                  className={cn("flex min-h-11 items-center gap-3 rounded-xl px-3 text-start text-[0.9375rem] transition-colors hover:bg-sand-deep disabled:opacity-40 disabled:hover:bg-transparent", checked && "font-semibold")}
                >
                  <RIcon aria-hidden className="size-[1.125rem] shrink-0 text-ink-muted" strokeWidth={2} />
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
