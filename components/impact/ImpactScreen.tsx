"use client";

/**
 * /impact — live community telemetry, built on useImpact() (ImpactSnapshot,
 * recomputed on every store change: live via SSE, or on-device in local
 * mode). Every figure is a Split {total, sample, live}; the data-mode bar
 * switches between "sample + live" (sample marks hatched) and "live only".
 *
 *   DataModeBar   legend · Live/Offline indicator · "Live only" switch
 *   Headline      AED routed + sellers / listings / orders / registrations + monthly chart
 *   Towns | Return
 *   Sources | Activity feed
 *   Export anonymized proof
 */

import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Mic, Store } from "lucide-react";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { SaduBand } from "@/components/brand/SaduBand";
import { PageHeader } from "@/components/shell/PageHeader";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { Toggle } from "@/components/ui/Toggle";
import { getTown } from "@/data/aldhafra";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { useImpact, useStore } from "@/lib/store/client";
import type { ListingSource, SyncState } from "@/lib/store/types";
import { ActivityFeed } from "./ActivityFeed";
import { ExportPanel } from "./ExportPanel";
import { LiveNumber } from "./LiveNumber";
import { buildView, HATCH, sum } from "./model";
import type { DataMode, ImpactView, Part } from "./model";
import { MonthlyAreaChart } from "./MonthlyAreaChart";
import { ReturnRing, ReturnSparkline } from "./ReturnRing";
import { IMPACT_STRINGS } from "./strings";
import { TownBars } from "./TownBars";
import { useReveal } from "./useReveal";

export function ImpactScreen() {
  const s = useStrings(IMPACT_STRINGS);
  const impact = useImpact();
  const { sellers, listings, syncState } = useStore();
  const [mode, setMode] = useState<DataMode>("all");
  const view = useMemo(() => (impact ? buildView(impact, sellers, listings, mode) : null), [impact, sellers, listings, mode]);

  return (
    <>
      <PageHeader title={s.title} subtitle={s.subtitle} />

      <DataModeBar mode={mode} onMode={setMode} syncState={syncState} generatedAt={impact?.generatedAt} />
      <p className="mt-3 max-w-[70ch] text-sm text-ink-muted">{mode === "all" ? s.modeHelpAll : s.modeHelpLive}</p>

      {!view ? (
        <ImpactSkeleton />
      ) : mode === "live" && view.liveEmpty ? (
        <div className="mt-8 flex flex-col gap-8 sm:mt-10 sm:gap-10">
          <EmptyLive onShowSample={() => setMode("all")} />
          <FeedSection view={view} />
          <ExportPanel />
        </div>
      ) : (
        <>
          <Stagger className="mt-8 sm:mt-10">
            <StaggerItem>
              <HeadlineSection view={view} />
            </StaggerItem>
          </Stagger>

          <Stagger inView className="mt-8 grid grid-cols-1 gap-8 sm:mt-10 sm:gap-10 xl:grid-cols-2">
            <StaggerItem className="min-w-0">
              <TownsSection view={view} />
            </StaggerItem>
            <StaggerItem className="min-w-0">
              <ReturnSection view={view} />
            </StaggerItem>
          </Stagger>

          <Stagger inView className="mt-8 grid grid-cols-1 gap-8 sm:mt-10 sm:gap-10 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <StaggerItem className="min-w-0">
              <SourcesSection view={view} />
            </StaggerItem>
            <StaggerItem className="min-w-0">
              <FeedSection view={view} />
            </StaggerItem>
          </Stagger>

          <Stagger inView className="mt-8 sm:mt-10">
            <StaggerItem>
              <ExportPanel />
            </StaggerItem>
          </Stagger>
        </>
      )}

      <ClosingLine />
    </>
  );
}

/* ------------------------------------------------------------ data mode bar */

function SyncDot({ syncState }: { syncState: SyncState }) {
  const reduced = useReducedMotion();
  if (syncState === "live") {
    return (
      <span aria-hidden className="relative grid size-3 place-items-center">
        {!reduced && (
          <motion.span
            className="absolute inset-0 rounded-full bg-accent"
            animate={{ scale: [1, 2.2], opacity: [0.55, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
          />
        )}
        <span className="relative size-2.5 rounded-full bg-accent" />
      </span>
    );
  }
  return <span aria-hidden className={cn("size-2.5 rounded-full border-2", syncState === "local" ? "border-ink-subtle" : "border-line-strong")} />;
}

function DataModeBar({ mode, onMode, syncState, generatedAt }: { mode: DataMode; onMode: (m: DataMode) => void; syncState: SyncState; generatedAt?: string }) {
  const s = useStrings(IMPACT_STRINGS);
  const { fmtDate } = useT();
  const sync = syncState === "live" ? s.syncLive : syncState === "local" ? s.syncLocal : s.syncConnecting;
  const hint = syncState === "live" ? s.syncLiveHint : syncState === "local" ? s.syncLocalHint : "";

  return (
    <div
      role="region"
      aria-label={mode === "all" ? s.modeLegendAll : s.modeLegendLive}
      className="z-20 rounded-2xl border border-line bg-card/95 px-4 py-3 shadow-card backdrop-blur-sm sm:sticky sm:top-[calc(var(--bar-h)+0.75rem)] sm:px-5"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="flex min-h-11 items-center gap-2.5 text-[0.9375rem]" title={hint}>
          <SyncDot syncState={syncState} />
          <span className="font-semibold">{sync}</span>
          {generatedAt && syncState !== "connecting" && (
            <span className="hidden text-sm text-ink-subtle sm:inline">
              · {interpolate(s.updated, { time: fmtDate(generatedAt, { hour: "numeric", minute: "2-digit", second: "2-digit" }) })}
            </span>
          )}
          <span className="sr-only" aria-live="polite">
            {sync}. {hint}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-muted">
          <span className="eyebrow hidden text-ink lg:inline">{mode === "all" ? s.modeLegendAll : s.modeLegendLive}</span>
          {mode === "all" && (
            <span className="inline-flex items-center gap-2">
              <span aria-hidden className="h-3.5 w-6 rounded-sm" style={HATCH} />
              {s.keySample}
            </span>
          )}
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-3.5 w-6 rounded-sm bg-accent" />
            {s.keyLive}
          </span>
        </div>

        <Toggle layout="inline" checked={mode === "live"} onChange={(v) => onMode(v ? "live" : "all")} label={s.liveOnly} className="ms-auto" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- shared bits */

function SectionHead({ id, title, speak, children }: { id: string; title: string; speak: string; children?: ReactNode }) {
  const { t } = useT();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 id={id} className="pt-1 text-xl font-semibold sm:text-2xl">
          {title}
        </h2>
        {children}
      </div>
      <SpeakButton text={speak} size="icon" label={`${t("common.listen")}: ${title}`} />
    </div>
  );
}

/** A stat whose sample/live split is shown as a tiny two-part meter. */
function Stat({ label, value, sub, delay = 0 }: { label: string; value: Part; sub?: ReactNode; delay?: number }) {
  const { fmtNumber } = useT();
  const total = sum(value);
  return (
    <div className="min-w-0 border-s border-line ps-4 sm:ps-5">
      <dt className="text-[0.9375rem] text-ink-muted">{label}</dt>
      <dd className="mt-1">
        <LiveNumber value={total} format={(n) => fmtNumber(Math.round(n))} duration={1 + delay} className="text-[1.75rem] font-semibold leading-tight" />
        {sub && <span className="mt-1 block text-sm text-ink-subtle">{sub}</span>}
        <SplitMeter value={value} />
      </dd>
    </div>
  );
}

function SplitMeter({ value }: { value: Part }) {
  const total = sum(value);
  if (total === 0) return <span aria-hidden className="mt-2 block h-1.5 w-full max-w-[8rem] rounded-full bg-sand-deep" />;
  return (
    <span aria-hidden className="mt-2 flex h-1.5 w-full max-w-[8rem] gap-[2px] overflow-hidden rounded-full bg-sand-deep">
      {value.sample > 0 && <span className="h-full" style={{ ...HATCH, width: `${(value.sample / total) * 100}%` }} />}
      {value.live > 0 && <span className="h-full min-w-[3px] bg-accent" style={{ width: `${(value.live / total) * 100}%` }} />}
    </span>
  );
}

/* ---------------------------------------------------------------- headline */

function HeadlineSection({ view }: { view: ImpactView }) {
  const { fmtAED, fmtNumber } = useT();
  const s = useStrings(IMPACT_STRINGS);
  const total = sum(view.routed);
  const all = view.mode === "all";

  const speak = interpolate(s.routedSpeak, {
    total: fmtAED(total),
    sellers: fmtNumber(sum(view.activeSellers)),
    listings: fmtNumber(sum(view.listings)),
    products: fmtNumber(sum(view.products)),
    experiences: fmtNumber(sum(view.experiences)),
    orders: fmtNumber(sum(view.orders)),
    bookings: fmtNumber(sum(view.bookings)),
    regs: fmtNumber(sum(view.registrations)),
  });

  return (
    <Card as="section" padding="lg" aria-labelledby="impact-routed">
      <SectionHead id="impact-routed" title={s.routedTitle} speak={speak} />

      <div className="mt-6 grid grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,32rem)] xl:items-end">
        <div className="min-w-0">
          <p className="font-semibold leading-none text-ink">
            <LiveNumber value={total} format={(n) => fmtAED(n, { compact: true })} className="display text-[3rem] sm:hidden" />
            <LiveNumber value={total} format={(n) => fmtAED(n)} className="display hidden text-[3.5rem] sm:inline lg:text-[4rem]" />
          </p>
          {all && (
            <p className="mt-3 inline-flex items-center gap-2 text-[0.9375rem]">
              <span aria-hidden className="size-2.5 rounded-full bg-accent" />
              <span className="font-medium">{interpolate(s.ofWhichLive, { n: fmtAED(view.routed.live) })}</span>
            </p>
          )}
          <p className="mt-3 max-w-[48ch] text-ink-muted">
            {all ? interpolate(s.routedBodyAll, { baseline: fmtAED(view.baselineAED, { compact: true }) }) : s.routedBodyLive}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 sm:gap-x-6">
          <Stat label={s.activeSellers} value={view.activeSellers} />
          <Stat
            label={s.liveListings}
            value={view.listings}
            sub={`${fmtNumber(sum(view.products))} ${s.products} · ${fmtNumber(sum(view.experiences))} ${s.experiences}`}
            delay={0.1}
          />
          <Stat label={s.orders} value={view.orders} delay={0.15} />
          <Stat label={s.bookings} value={view.bookings} delay={0.2} />
          <Stat label={s.registrations} value={view.registrations} delay={0.25} />
        </dl>
      </div>

      <div className="mt-12 border-t border-line pt-6">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h3 className="text-lg font-semibold">{s.monthlyTitle}</h3>
          <p className="text-sm text-ink-muted">{s.monthlyCaption}</p>
        </div>
        <MonthlyAreaChart data={view.monthly} title={s.monthlyTitle} />
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------- towns */

function TownsSection({ view }: { view: ImpactView }) {
  const { l, fmtAED, fmtPercent } = useT();
  const s = useStrings(IMPACT_STRINGS);
  const total = view.towns.reduce((a, t) => a + sum(t), 0);
  const pct = fmtPercent(view.beyondTopTwoShare);
  const [before, after] = s.townsBody.split("{pct}");
  const list = view.towns.map((r) => `${l(getTown(r.town).name)}: ${fmtAED(sum(r))}, ${fmtPercent(total ? sum(r) / total : 0)}`).join("; ");

  return (
    <Card as="section" padding="lg" aria-labelledby="impact-towns" className="h-full">
      <SectionHead id="impact-towns" title={s.townsTitle} speak={total ? interpolate(s.townsSpeak, { pct, list }) : s.townsBodyEmpty} />
      <p className="mt-3 max-w-[44ch] text-lg text-ink-muted">
        {total > 0 ? (
          <>
            {before}
            <span className="font-semibold text-ink tabular">{pct}</span>
            {after}
          </>
        ) : (
          s.townsBodyEmpty
        )}
      </p>
      <div className="mt-8">
        <TownBars rows={view.towns} label={s.townsTitle} />
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ return */

function ReturnSection({ view }: { view: ImpactView }) {
  const { fmtPercent, fmtNumber, fmtMonth } = useT();
  const s = useStrings(IMPACT_STRINGS);
  const r = view.returnRate;
  const codes = sum(view.codesRedeemed);
  const codesLine = interpolate(s.returnCodesLive, { n: fmtNumber(view.codesRedeemed.live) });

  if (!r) {
    return (
      <Card as="section" padding="lg" aria-labelledby="impact-return" className="h-full">
        <SectionHead id="impact-return" title={s.returnTitle} speak={`${s.returnEmptyLive} ${codesLine}`} />
        <p className="mt-6 max-w-[44ch] text-lg text-ink-muted">{s.returnEmptyLive}</p>
        <dl className="mt-8">
          <Stat label={s.returnCodes} value={view.codesRedeemed} />
        </dl>
      </Card>
    );
  }

  const pts = Math.round((r.rate - r.prev) * 100);
  const first = r.series[0];
  const last = r.series[r.series.length - 1];
  const sentence = interpolate(s.returnSentence, { pct: fmtPercent(r.rate), prev: fmtPercent(r.prev) });
  const caption = interpolate(s.trendCaption, { start: fmtPercent(first.rate), startMonth: fmtMonth(first.month, "long"), end: fmtPercent(last.rate), endMonth: fmtMonth(last.month, "long") });

  return (
    <Card as="section" padding="lg" aria-labelledby="impact-return" className="h-full">
      <SectionHead id="impact-return" title={s.returnTitle} speak={`${sentence} ${caption} ${s.returnSampleNote} ${codesLine}`} />

      <div className="mt-6 grid grid-cols-1 items-center gap-8 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-10">
        <div className="justify-self-center sm:justify-self-start">
          <ReturnRing rate={r.rate} sample />
        </div>
        <div className="min-w-0">
          <p className="eyebrow inline-flex items-center gap-2 text-ink-muted">
            <span aria-hidden className="h-3 w-5 rounded-sm" style={HATCH} />
            {s.sample}
          </p>
          <p className="mt-2 font-medium tabular">{interpolate(s.ptsVsLastYear, { n: fmtNumber(pts, { signDisplay: "exceptZero" }) })}</p>
          <p className="mt-2 max-w-[36ch] text-ink-muted">{sentence}</p>
        </div>
      </div>

      <div className="mt-8 border-t border-line pt-5">
        <p className="text-sm font-medium text-ink-muted">{s.trendTitle}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3">
          <ReturnSparkline series={r.series} sample />
          <p className="max-w-[32ch] text-sm text-ink-muted">{caption}</p>
        </div>
        <p className="mt-4 text-sm text-ink-subtle">{s.returnSampleNote}</p>
        <p className="mt-2 flex items-center gap-2 text-sm">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-accent" />
          <span>
            {s.returnCodes}: <span className="font-semibold tabular">{fmtNumber(codes)}</span> · {codesLine}
          </span>
        </p>
      </div>
    </Card>
  );
}

/* ----------------------------------------------------------------- sources */

const SOURCE_ORDER: ListingSource[] = ["voice", "hub", "seed"];

function SourcesSection({ view }: { view: ImpactView }) {
  const { fmtNumber } = useT();
  const s = useStrings(IMPACT_STRINGS);
  const { ref, show, reduced } = useReveal<HTMLUListElement>();
  const names: Record<ListingSource, { name: string; hint: string; Icon: typeof Mic | null }> = {
    voice: { name: s.sourceVoice, hint: s.sourceVoiceHint, Icon: Mic },
    hub: { name: s.sourceHub, hint: s.sourceHubHint, Icon: Store },
    seed: { name: s.sourceSeed, hint: s.sourceSeedHint, Icon: null },
  };
  const rows = SOURCE_ORDER.filter((k) => view.mode === "all" || k !== "seed");
  const max = Math.max(1, ...rows.map((k) => view.sources[k]));
  const speak = interpolate(s.sourcesSpeak, { list: rows.map((k) => `${names[k].name}: ${fmtNumber(view.sources[k])}`).join("; ") });

  return (
    <Card as="section" padding="lg" aria-labelledby="impact-sources" className="h-full">
      <SectionHead id="impact-sources" title={s.sourcesTitle} speak={speak}>
        <p className="mt-2 max-w-[40ch] text-ink-muted">{s.sourcesBody}</p>
      </SectionHead>
      <ul ref={ref} className="mt-8 flex flex-col gap-6">
        {rows.map((k, i) => {
          const v = view.sources[k];
          const sample = k === "seed";
          const { Icon } = names[k];
          return (
            <li key={k}>
              <div className="flex items-center justify-between gap-4">
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className={cn("grid size-9 shrink-0 place-items-center rounded-full", sample ? "border border-dashed border-ink-subtle" : "bg-ink text-cream")}
                  >
                    {Icon ? <Icon className="size-[1.125rem]" strokeWidth={2} /> : <span className="h-3 w-4 rounded-sm" style={HATCH} />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium leading-snug">{names[k].name}</span>
                    <span className="block text-sm text-ink-subtle">{names[k].hint}</span>
                  </span>
                </span>
                <LiveNumber value={v} format={(n) => fmtNumber(Math.round(n))} className="text-xl font-semibold" />
              </div>
              <div aria-hidden className="mt-2.5 h-2 overflow-hidden rounded-full bg-sand-deep">
                <motion.div
                  className={cn("h-full rounded-e-full", !sample && "bg-accent")}
                  style={sample ? HATCH : { minWidth: v > 0 ? 4 : 0 }}
                  initial={{ width: reduced ? `${(v / max) * 100}%` : "0%" }}
                  animate={{ width: show ? `${(v / max) * 100}%` : "0%" }}
                  transition={reduced ? { duration: 0 } : { duration: 0.8, delay: 0.1 + i * 0.08, ease: EASE_OUT }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* -------------------------------------------------------------------- feed */

function FeedSection({ view }: { view: ImpactView }) {
  const { l, fmtAED } = useT();
  const s = useStrings(IMPACT_STRINGS);
  const typeLabel = { listing: s.feedListing, order: s.feedOrder, booking: s.feedBooking, registration: s.feedRegistration };
  const speak = view.feed.length
    ? interpolate(s.feedSpeak, {
        list: view.feed
          .slice(0, 5)
          .map((f) => `${typeLabel[f.type]}, ${l(getTown(f.town).name)}: ${l(f.label)}${typeof f.amountAED === "number" ? `, ${fmtAED(f.amountAED)}` : ""}`)
          .join("; "),
      })
    : s.feedEmpty;

  return (
    <Card as="section" padding="lg" aria-labelledby="impact-feed" className="h-full">
      <SectionHead id="impact-feed" title={s.feedTitle} speak={speak}>
        <p className="mt-2 max-w-[52ch] text-ink-muted">{s.feedBody}</p>
      </SectionHead>
      <div className="mt-5" aria-live="polite" aria-relevant="additions">
        <ActivityFeed items={view.feed} />
      </div>
    </Card>
  );
}

/* --------------------------------------------------------------- empty live */

function EmptyLive({ onShowSample }: { onShowSample: () => void }) {
  const s = useStrings(IMPACT_STRINGS);
  return (
    <Card as="section" padding="lg" aria-labelledby="impact-empty" className="overflow-hidden">
      <SaduBand variant="zigzag" tone="accent" height={10} className="w-24" />
      <h2 id="impact-empty" className="mt-6 text-2xl font-semibold sm:text-[2rem]">
        {s.emptyTitle}
      </h2>
      <p className="mt-3 max-w-[56ch] text-lg text-ink-muted">{s.emptyBody}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button href="/voice-sell/" icon={Mic}>
          {s.emptyVoice}
        </Button>
        <Button href="/seller-hub/" variant="secondary" icon={Store}>
          {s.emptyHub}
        </Button>
        <Button variant="ghost" onClick={onShowSample}>
          {s.showSample}
        </Button>
      </div>
    </Card>
  );
}

/* ---------------------------------------------------------------- skeleton */

function ImpactSkeleton() {
  return (
    <div aria-busy="true" className="mt-8 flex flex-col gap-8 sm:mt-10 sm:gap-10">
      <Card padding="lg">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="mt-6 h-16 w-80 max-w-full" />
        <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
        <Skeleton className="mt-12 h-48 w-full" />
      </Card>
      <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
        <Card padding="lg">
          <SkeletonText lines={6} />
        </Card>
        <Card padding="lg">
          <SkeletonText lines={6} />
        </Card>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- closing line */

function ClosingLine() {
  const s = useStrings(IMPACT_STRINGS);
  return (
    <div className="mt-14 flex flex-col items-start gap-4 border-t border-line pt-8 sm:mt-16 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
      <p className="text-lg text-ink-muted">{s.closingLead}</p>
      <Button href="/voice-sell/" variant="secondary" iconEnd={ArrowRight} iconClassName="rtl:-scale-x-100">
        {s.closingCta}
      </Button>
    </div>
  );
}
