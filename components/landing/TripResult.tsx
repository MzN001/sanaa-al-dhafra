"use client";

import { ArrowLeft, Check, CloudOff, Map as MapIcon, Share2, Sparkles, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { motion } from "motion/react";
import { getTown } from "@/data/aldhafra";
import { SampleTag, VehicleBadge } from "@/components/market/Tags";
import { listingUrl } from "@/components/market/whatsapp";
import { Button } from "@/components/ui/Button";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { RouteMap } from "./RouteMap";
import { LANDING } from "./strings";
import { formatDrive } from "./trip";
import type { TripPlan } from "./trip";

function shareText(plan: TripPlan, locale: "en" | "ar", intro: string): string {
  const pick = (b: { en: string; ar: string }) => b[locale];
  const lines = [
    intro,
    `*${pick(plan.title)}*`,
    `${plan.totalKm} km · ${formatDrive(plan.totalMinutes, locale)}`,
    "",
    ...plan.stops.map((s, i) => `${i + 1}. ${pick(s.listing.title)} (${pick(getTown(s.listing.town).name)})\n${listingUrl(s.listingId)}`),
    "",
    "_Sanaa Al Dhafra · صناعة الظفرة_",
  ];
  return lines.join("\n");
}

export function TripResult({ plan, drawKey, onEdit }: { plan: TripPlan; drawKey: string; onEdit: () => void }) {
  const s = useStrings(LANDING);
  const { l, locale, fmtAED } = useT();
  const share = async () => {
    const text = shareText(plan, locale, s.shareIntro);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: l(plan.title), text });
        return;
      } catch {
        /* cancelled → fall through to WhatsApp */
      }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="eyebrow inline-flex items-center gap-1.5 text-accent-ink">
            {plan.source === "ai" && <Sparkles aria-hidden className="size-3.5" />}
            {plan.source === "ai" ? s.resultEyebrow : s.resultEyebrowFallback}
          </p>
          <h3 className="mt-1.5 text-[1.5rem] leading-tight font-medium">{l(plan.title)}</h3>
          <p className="tabular mt-1 text-[0.875rem] text-ink-muted">
            {plan.stops.length} {s.stops} · {plan.totalKm} km · {formatDrive(plan.totalMinutes, locale)} {s.driving}
          </p>
        </div>
        <Button variant="ghost" icon={ArrowLeft} iconClassName="rtl:-scale-x-100" onClick={onEdit} className="-me-3">
          {s.edit}
        </Button>
      </div>

      {plan.source === "fallback" && (
        <p className="flex items-start gap-2 rounded-xl bg-cream-deep px-3 py-2 text-[0.8125rem] text-ink-muted">
          <CloudOff aria-hidden className="mt-0.5 size-4 shrink-0" />
          {s.offline}
        </p>
      )}

      {plan.stops.length === 0 ? (
        <p className="text-ink-muted">{s.noStops}</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
          <div className="hairline relative aspect-[4/3] overflow-hidden rounded-xl sm:aspect-auto sm:min-h-56">
            <RouteMap start={plan.start} stops={plan.stops} drawKey={drawKey} title={s.mapLabel} className="absolute inset-0" />
            <p className="absolute start-2 bottom-2 rounded-full bg-card/90 px-2 py-0.5 text-[0.6875rem] font-medium text-ink">{s.start}</p>
          </div>
          <ol className="flex flex-col gap-3.5">
            {plan.stops.map((st, i) => (
              <motion.li
                key={`${drawKey}-${st.listingId}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.25 + i * 0.12, ease: EASE_OUT }}
                className="flex gap-3"
              >
                <span aria-hidden className="tabular mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ink font-display text-[0.875rem] font-medium text-cream">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <Link href={`/marketplace/?l=${encodeURIComponent(st.listingId)}`} className="link font-medium [overflow-wrap:anywhere]">
                    {l(st.listing.title)}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] text-ink-muted">
                    <span>{l(getTown(st.listing.town).name)}</span>
                    {st.listing.priceAED > 0 && (
                      <>
                        <span aria-hidden>·</span>
                        <span className="tabular">{fmtAED(st.listing.priceAED)}</span>
                      </>
                    )}
                    {st.listing.sample && <SampleTag className="h-5" />}
                    {!st.listing.sedanOk && <VehicleBadge sedanOk={false} />}
                  </p>
                  <p className="mt-1 text-[0.875rem] leading-snug text-ink">{l(st.reason)}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      )}

      {plan.warnings.length > 0 && (
        <ul className="flex flex-col gap-1.5 border-t border-line pt-3 text-[0.8125rem] text-ink-muted">
          {plan.warnings.map((w) => (
            <li key={w.en} className="flex items-start gap-2">
              {/^Paved/.test(w.en) ? <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-ink" /> : <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-accent-ink" />}
              {l(w)}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button href="/explore/" icon={MapIcon}>
          {s.openExplore}
        </Button>
        <Button variant="secondary" icon={Share2} onClick={share}>
          {s.share}
        </Button>
      </div>
    </div>
  );
}
