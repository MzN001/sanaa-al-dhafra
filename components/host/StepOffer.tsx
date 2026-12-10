"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, CircleCheck, Info, LocateFixed, MapPin, MapPinned } from "lucide-react";
import { useRef } from "react";
import type { KeyboardEvent } from "react";
import type { CategoryId } from "@/data/aldhafra";
import { categories, getTown, towns } from "@/data/aldhafra";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { DURATION, EASE_OUT, SPRING } from "@/lib/motion";
import { SectionTitle, StepHeading } from "./StepChrome";
import { HOST_STRINGS } from "./strings";
import type { Draft, HostActions } from "./useHostDraft";
import { FAR_KM } from "./useHostDraft";

/** Static class strings so Tailwind generates them. */
const RING: Record<CategoryId, string> = {
  food: "border-cat-food ring-cat-food",
  farms: "border-cat-farms ring-cat-farms",
  crafts: "border-cat-crafts ring-cat-crafts",
  garages: "border-cat-garages ring-cat-garages",
  guides: "border-cat-guides ring-cat-guides",
};

export function StepOffer({ draft, actions, eyebrow, autoFocus }: { draft: Draft; actions: HostActions; eyebrow: string; autoFocus: boolean }) {
  const { t } = useT();
  const s = useStrings(HOST_STRINGS);

  return (
    <div>
      <StepHeading eyebrow={eyebrow} title={t("host.step1")} lead={s.lead1} autoFocus={autoFocus} />
      <CategoryTiles value={draft.category} onChange={actions.setCategory} />
      <div className="mt-14 border-t border-line pt-10">
        <SectionTitle icon={MapPinned} id="host-where">
          {s.whereTitle}
        </SectionTitle>
        <p className="-mt-2 mb-6 max-w-[60ch] text-ink-muted">{s.whereLead}</p>
        <PlacePicker draft={draft} actions={actions} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ tiles */

function CategoryTiles({ value, onChange }: { value: CategoryId | null; onChange: (id: CategoryId) => void }) {
  const { t, l, isRTL } = useT();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const n = categories.length;
  const selectedIndex = categories.findIndex((c) => c.id === value);

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const delta =
      e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : e.key === "ArrowRight" ? (isRTL ? -1 : 1) : e.key === "ArrowLeft" ? (isRTL ? 1 : -1) : 0;
    if (!delta) return;
    e.preventDefault();
    const j = (i + delta + n) % n;
    onChange(categories[j].id);
    refs.current[j]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={t("host.chooseCategory")} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {categories.map((c, i) => {
        const selected = c.id === value;
        const Icon = c.icon;
        return (
          <motion.button
            key={c.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (selectedIndex === -1 && i === 0) ? 0 : -1}
            onClick={() => onChange(c.id)}
            onKeyDown={(e) => onKey(e, i)}
            whileTap={{ scale: 0.98 }}
            className={cn(
              "group relative flex min-h-[7.5rem] items-center gap-4 rounded-card border-2 bg-card p-4 text-start transition-[border-color,box-shadow,background-color] duration-200",
              "sm:min-h-[11rem] sm:flex-col sm:items-start sm:justify-between sm:gap-6 sm:p-6",
              selected ? cn(RING[c.id], "shadow-lift ring-1") : "border-line hover:border-line-strong hover:shadow-card",
            )}
          >
            <span aria-hidden className={cn("grid size-14 shrink-0 place-items-center rounded-2xl sm:size-[4.5rem]", c.classes.soft, c.classes.text)}>
              <Icon className="size-7 sm:size-9" strokeWidth={1.9} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1 pe-7 sm:flex-none sm:pe-0">
              <span className="text-lg font-semibold leading-snug sm:text-xl">{l(c.name)}</span>
              <span className="text-[0.9375rem] leading-snug text-ink-muted">{l(c.blurb)}</span>
            </span>
            <AnimatePresence>
              {selected && (
                <motion.span
                  aria-hidden
                  initial={{ scale: 0.3, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.3, opacity: 0, transition: { duration: 0.12 } }}
                  transition={SPRING}
                  className="absolute end-4 top-4 grid size-8 place-items-center rounded-full bg-ink text-sand"
                >
                  <Check className="size-5" strokeWidth={2.8} />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------ place */

function PlacePicker({ draft, actions }: { draft: Draft; actions: HostActions }) {
  const { t, l, fmtNumber } = useT();
  const s = useStrings(HOST_STRINGS);
  const { gps } = draft;
  const failed = gps === "failed" || gps === "denied" || gps === "unsupported";
  const showChips = draft.townPickerOpen || failed;
  const town = draft.town ? getTown(draft.town) : null;
  const far = gps === "pinned" && (draft.nearestKm ?? 0) > FAR_KM;

  const failMsg = gps === "unsupported" ? t("host.gpsUnsupported") : gps === "denied" ? s.gpsDenied : s.gpsFailedShort;
  const coord = (n: number) => fmtNumber(n, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  return (
    <div className="flex flex-col gap-6">
      {/* Status / action panel */}
      <div aria-live="polite" className="rounded-card bg-sand-deep/60 p-5 sm:p-6">
        <AnimatePresence mode="wait" initial={false}>
          {gps === "pinned" && draft.geo && town ? (
            <motion.div
              key="pinned"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-4">
                <motion.span
                  aria-hidden
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  transition={SPRING}
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald text-on-emerald"
                >
                  <CircleCheck className="size-6" strokeWidth={2.2} />
                </motion.span>
                <div className="min-w-0">
                  <p className="text-lg font-semibold">{t("host.pinned")}</p>
                  <p className="text-ink">
                    {interpolate(s.nearestTown, { town: l(town.name) })}
                    {draft.nearestKm !== null && draft.nearestKm > 1 && (
                      <span className="text-ink-muted"> · {interpolate(s.distance, { km: fmtNumber(draft.nearestKm) })}</span>
                    )}
                  </p>
                  <p className="tabular text-[0.9375rem] text-ink-muted">
                    <span className="sr-only">{s.yourLocation}: </span>
                    <span dir="ltr">
                      {coord(draft.geo.lat)}, {coord(draft.geo.lng)}
                    </span>
                  </p>
                  {far && <p className="mt-2 text-[0.9375rem] font-medium text-terracotta-ink">{s.farAway}</p>}
                </div>
              </div>
              {!showChips && (
                <Button variant="secondary" icon={MapPin} onClick={() => actions.setTownPicker(true)} className="self-start sm:self-center">
                  {s.changeTown}
                </Button>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="ask"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: DURATION.base, ease: EASE_OUT } }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              className="flex flex-col gap-4"
            >
              {failed && (
                <p className="flex items-start gap-3 text-ink">
                  <Info aria-hidden className="mt-0.5 size-6 shrink-0 text-terracotta" />
                  <span>{failMsg}</span>
                </p>
              )}
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {gps !== "unsupported" && (
                  <Button
                    size="lg"
                    variant={failed ? "secondary" : "primary"}
                    icon={LocateFixed}
                    loading={gps === "locating"}
                    onClick={actions.pinGps}
                    className="w-full sm:w-auto"
                  >
                    {gps === "locating" ? t("host.pinning") : failed ? t("common.retry") : t("host.pinGps")}
                  </Button>
                )}
                {!showChips && gps !== "locating" && (
                  <Button variant="ghost" icon={MapPin} onClick={() => actions.setTownPicker(true)} className="w-full sm:w-auto">
                    {s.chooseTownInstead}
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Manual town choice */}
      <AnimatePresence initial={false}>
        {showChips && (
          <motion.div
            key="chips"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto", transition: { duration: DURATION.slow, ease: EASE_OUT } }}
            exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }}
            className="-mx-2 overflow-hidden"
          >
            <div role="group" aria-labelledby="host-town-label" className="p-2">
              <p id="host-town-label" className="mb-4 font-semibold">
                {s.chooseTown}
              </p>
              <div className="flex flex-wrap gap-3">
                {towns.map((tw) => (
                  <Chip key={tw.id} size="lg" icon={MapPin} selected={draft.town === tw.id} onClick={() => actions.setTown(tw.id)}>
                    {l(tw.name)}
                  </Chip>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
