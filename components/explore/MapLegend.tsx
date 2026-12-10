"use client";

import { AnimatePresence, motion } from "motion/react";
import { Info, X } from "lucide-react";
import { useId, useState } from "react";
import type { Vehicle } from "@/data/aldhafra";
import { MAP_PAINT } from "@/components/explore/MapTerrain";
import { EXPLORE_STRINGS } from "@/components/explore/strings";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";

function LineSample({ stroke, dash, width, casing }: { stroke: string; dash?: string; width: number; casing?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 36 12" className="h-3 w-9 shrink-0 overflow-visible">
      {casing && <line x1="2" y1="6" x2="34" y2="6" strokeWidth={width + 3.5} strokeLinecap="round" style={{ stroke: MAP_PAINT.casing }} />}
      <line x1="2" y1="6" x2="34" y2="6" strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} style={{ stroke }} />
    </svg>
  );
}

/**
 * Collapsible key overlaid on a map corner: route styles, the faded 4x4 pin
 * and how to use the map. Closed by default so the map stays the hero.
 */
export function MapLegend({ vehicle, zoomed }: { vehicle: Vehicle; zoomed: boolean }) {
  const { t } = useT();
  const s = useStrings(EXPLORE_STRINGS);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="flex flex-col items-start gap-2">
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            key="legend"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.22, ease: EASE_OUT } }}
            exit={{ opacity: 0, y: 4, transition: { duration: 0.12 } }}
            className="w-[17rem] max-w-[calc(100vw-4rem)] rounded-2xl border border-line bg-card/95 p-4 text-ink shadow-lift backdrop-blur-sm"
          >
            <h2 className="text-[0.8125rem] font-semibold">{t("explore.legend")}</h2>
            <ul className="mt-2.5 flex flex-col gap-2 text-[0.8125rem] text-ink-muted">
              <li className="flex items-center gap-2.5">
                <LineSample stroke={MAP_PAINT.road} width={2.5} casing />
                {t("explore.road")}
              </li>
              <li className="flex items-center gap-2.5">
                <LineSample stroke={vehicle === "4x4" ? MAP_PAINT.track : MAP_PAINT.trackOff} width={3} dash="0.5 5" />
                {t("explore.track")}
              </li>
              <li className="flex items-center gap-2.5">
                <LineSample stroke={MAP_PAINT.ferry} width={2.5} dash="5 4" />
                {t("explore.ferry")}
              </li>
              <li className="flex items-center gap-2.5">
                <span aria-hidden className="mx-2.5 size-4 shrink-0 rounded-full border-2 border-dashed border-ink-muted bg-card opacity-70" />
                {t("explore.needs4x4")}
              </li>
            </ul>
            <p className="mt-3 flex items-start gap-2 border-t border-line pt-3 text-[0.8125rem] text-ink-muted">
              <Info aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              {zoomed ? s.mapHintZoomed : s.mapHint}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="hit inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-card/95 px-3.5 text-[0.8125rem] font-medium text-ink shadow-card backdrop-blur-sm transition-colors hover:bg-sand-deep"
      >
        {open ? <X aria-hidden className="size-3.5" strokeWidth={2.4} /> : <Info aria-hidden className="size-3.5" strokeWidth={2.4} />}
        {s.legend}
      </button>
    </div>
  );
}
