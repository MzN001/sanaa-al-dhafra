"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  CarFront,
  ChefHat,
  Clock,
  Compass,
  Mountain,
  Search,
  Sparkles,
  Spool,
  Store,
  Tent,
  Telescope,
  Waves,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { towns } from "@/data/aldhafra";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { qrMatrix, qrPath } from "@/lib/qr";
import { useStore } from "@/lib/store/client";
import { RouteDrawing } from "./RouteMap";
import { Segmented } from "./Segmented";
import { LANDING } from "./strings";
import { INTEREST_LABEL, isTripPlan, planFallbackTrip, TRIP_INTERESTS } from "./trip";
import type { TripInterest, TripPlan, TripRequest, TripTime } from "./trip";
import { TripResult } from "./TripResult";
import type { Vehicle } from "@/data/aldhafra";

const INTEREST_ICON: Record<TripInterest, LucideIcon> = {
  heritage: Compass,
  coastal: Waves,
  "camps-farms": Tent,
  food: ChefHat,
  crafts: Spool,
  stargazing: Telescope,
};

const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
const TRIP_URL = API_BASE ? `${API_BASE}/api/ai/trip/` : STATIC_EXPORT ? null : "/api/ai/trip/";

/** Minimum time on the loading animation, so the route visibly "draws". */
const MIN_LOADING_MS = 1400;

async function requestTrip(req: TripRequest, signal: AbortSignal): Promise<TripPlan> {
  if (!TRIP_URL) throw new Error("offline");
  const res = await fetch(TRIP_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req), signal });
  if (!res.ok) throw new Error(`http_${res.status}`);
  const json: unknown = await res.json();
  if (!isTripPlan(json)) throw new Error("bad_output");
  return json;
}

type Status = "idle" | "loading" | "done";

export function HeroPlanner() {
  const s = useStrings(LANDING);
  const [tab, setTab] = useState<"plan" | "browse">("plan");
  return (
    <div className="rounded-panel border border-line bg-card shadow-lift">
      <div role="tablist" aria-label={s.planner} className="flex gap-1 border-b border-line px-3 pt-2 sm:px-5">
        {(
          [
            ["plan", s.tabPlan, Sparkles],
            ["browse", s.tabBrowse, Store],
          ] as const
        ).map(([key, label, Icon]) => {
          const on = tab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              id={`planner-tab-${key}`}
              aria-selected={on}
              aria-controls={`planner-panel-${key}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setTab(key)}
              onKeyDown={(e) => {
                if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
                  e.preventDefault();
                  const next = key === "plan" ? "browse" : "plan";
                  setTab(next);
                  document.getElementById(`planner-tab-${next}`)?.focus();
                }
              }}
              className={cn(
                "relative flex min-h-12 items-center gap-2 px-3 text-[0.9375rem] font-medium transition-colors",
                on ? "text-ink" : "text-ink-muted hover:text-ink",
              )}
            >
              <Icon aria-hidden className={cn("size-4", on && "text-accent")} />
              {label}
              {on && <motion.span layoutId="planner-tab-line" transition={{ duration: 0.25, ease: EASE_OUT }} aria-hidden className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-accent" />}
            </button>
          );
        })}
      </div>
      <div className="p-4 sm:p-5">
        {tab === "plan" ? (
          <div role="tabpanel" id="planner-panel-plan" aria-labelledby="planner-tab-plan">
            <PlanRoute />
          </div>
        ) : (
          <div role="tabpanel" id="planner-panel-browse" aria-labelledby="planner-tab-browse">
            <BrowseMarketplace />
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================================================ Plan Route */

function PlanRoute() {
  const s = useStrings(LANDING);
  const { l } = useT();
  const { podFilter, podNeeds } = usePrefs();
  const { listings } = useStore();
  const [vehicle, setVehicle] = useState<Vehicle>("sedan");
  const [time, setTime] = useState<TripTime>("1d");
  const [interests, setInterests] = useState<TripInterest[]>(["heritage", "coastal"]);
  const [status, setStatus] = useState<Status>("idle");
  const [plan, setPlan] = useState<TripPlan | null>(null);
  const [runs, setRuns] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (status !== "loading") return;
    const t = window.setInterval(() => setStepIdx((i) => (i + 1) % s.loadingSteps.length), 900);
    return () => window.clearInterval(t);
  }, [status, s.loadingSteps.length]);

  const toggle = (i: TripInterest) => setInterests((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));

  const generate = async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    const req: TripRequest = { vehicle, time, interests, pod: podFilter ? podNeeds : null };
    setStatus("loading");
    setStepIdx(0);
    const started = Date.now();
    let next: TripPlan;
    try {
      next = await requestTrip(req, ctrl.signal);
    } catch {
      if (ctrl.signal.aborted) return;
      // API unreachable / rate limited: plan on this device from the same store data.
      next = planFallbackTrip(listings, req);
    }
    const wait = MIN_LOADING_MS - (Date.now() - started);
    if (wait > 0) await new Promise((r) => window.setTimeout(r, wait));
    if (ctrl.signal.aborted) return;
    setPlan(next);
    setRuns((n) => n + 1);
    setStatus("done");
    window.requestAnimationFrame(() => resultRef.current?.focus({ preventScroll: true }));
  };

  return (
    <AnimatePresence mode="wait" initial={false}>
      {status === "done" && plan ? (
        <motion.div
          key="result"
          ref={resultRef}
          tabIndex={-1}
          aria-live="polite"
          className="outline-none"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: DURATION.base, ease: EASE_OUT }}
        >
          <TripResult plan={plan} drawKey={String(runs)} onEdit={() => setStatus("idle")} />
        </motion.div>
      ) : status === "loading" ? (
        <motion.div
          key="loading"
          role="status"
          className="flex flex-col items-center gap-4 py-2 sm:flex-row sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.base }}
        >
          <div className="hairline aspect-[4/3] w-full max-w-60 overflow-hidden rounded-xl sm:w-52">
            <RouteDrawing label={s.loading} />
          </div>
          <div className="flex flex-col gap-1.5 text-center sm:text-start">
            <p className="font-display text-xl font-medium">{s.loading}…</p>
            <AnimatePresence mode="wait">
              <motion.p
                key={stepIdx}
                className="text-[0.9375rem] text-ink-muted"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.25 }}
              >
                {s.loadingSteps[stepIdx]}
              </motion.p>
            </AnimatePresence>
          </div>
        </motion.div>
      ) : (
        <motion.form
          key="form"
          onSubmit={(e) => {
            e.preventDefault();
            void generate();
          }}
          className="flex flex-col gap-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.fast }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={s.vehicle} icon={CarFront}>
              <Segmented
                label={s.vehicle}
                value={vehicle}
                onChange={setVehicle}
                options={[
                  { value: "4x4", label: s.v4x4, icon: Mountain },
                  { value: "sedan", label: s.vSedan, icon: CarFront },
                ]}
              />
            </Field>
            <Field label={s.time} icon={Clock}>
              <Segmented
                label={s.time}
                value={time}
                onChange={setTime}
                options={[
                  { value: "6h", label: s.t6h },
                  { value: "1d", label: s.t1d },
                  { value: "weekend", label: s.tWeekend },
                ]}
              />
            </Field>
          </div>

          <fieldset>
            <legend className="mb-2 flex items-baseline gap-2 text-[0.8125rem] font-medium text-ink">
              {s.interests} <span className="font-normal text-ink-subtle">· {s.interestsHint}</span>
            </legend>
            <div className="flex flex-wrap gap-x-1.5 gap-y-2">
              {TRIP_INTERESTS.map((i) => {
                const on = interests.includes(i);
                const Icon = INTEREST_ICON[i];
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(i)}
                    className={cn(
                      "hit inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[0.8125rem] font-medium whitespace-nowrap transition-[background-color,color,border-color,transform] duration-200 active:scale-[0.97]",
                      on ? "border-ink bg-ink text-cream" : "border-line-strong text-ink hover:border-accent hover:text-accent-ink",
                    )}
                  >
                    {on && <Icon aria-hidden className="size-3.5" strokeWidth={1.6} />}
                    {l(INTEREST_LABEL[i])}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {podFilter && <p className="text-[0.8125rem] text-ink-muted">{s.podOn}</p>}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <Button type="submit" size="lg" iconEnd={Sparkles} className="sm:flex-1">
              {s.generate}
            </Button>
            <ScanPrompt />
          </div>
        </motion.form>
      )}
    </AnimatePresence>
  );
}

function Field({ label, icon: Icon, children }: { label: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span aria-hidden className="flex items-center gap-1.5 text-[0.8125rem] font-medium text-ink">
        <Icon className="size-4 text-ink-muted" />
        {label}
      </span>
      {children}
    </div>
  );
}

/** Small REAL QR (scans to this site) with the festival prompt. */
function ScanPrompt() {
  const s = useStrings(LANDING);
  const { hydrated } = usePrefs();
  const url = hydrated ? `${window.location.origin}/plan/` : "https://sanaa-aldhafra.example/plan/";
  const qr = useMemo(() => {
    const m = qrMatrix(url, "M");
    return { d: qrPath(m, 2), n: m.length + 4 };
  }, [url]);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line-strong px-3 py-2">
      <div className="paper shrink-0 rounded-md bg-white p-0.5">
        <svg viewBox={`0 0 ${qr.n} ${qr.n}`} className="block size-12" shapeRendering="crispEdges" role="img" aria-label={s.scanAlt}>
          <rect width={qr.n} height={qr.n} fill="#fff" />
          <path d={qr.d} fill="#111" />
        </svg>
      </div>
      <p className="text-[0.8125rem] leading-snug text-ink-muted">
        <span className="block font-medium text-ink">{s.scanTitle}</span>
        {s.scanBody}
      </p>
    </div>
  );
}

/* ===================================================== Browse Marketplace */

function BrowseMarketplace() {
  const s = useStrings(LANDING);
  const { l } = useT();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | "product" | "experience">("all");
  const [town, setTown] = useState<string>("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (kind !== "all") p.set("kind", kind);
    if (town) p.set("town", town);
    const qs = p.toString();
    router.push(`/marketplace/${qs ? `?${qs}` : ""}`);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span className="text-[0.8125rem] font-medium">{s.search}</span>
        <span className="relative">
          <Search aria-hidden className="pointer-events-none absolute start-4 top-1/2 size-4.5 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={s.searchPh}
            className="min-h-12 w-full rounded-full border border-line-strong bg-cream ps-11 pe-4 text-[0.9375rem] outline-none focus-visible:border-ink"
          />
        </span>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <span aria-hidden className="text-[0.8125rem] font-medium">
            {s.kind}
          </span>
          <Segmented
            label={s.kind}
            value={kind}
            onChange={setKind}
            options={[
              { value: "all", label: s.kindAll },
              { value: "product", label: s.kindProducts },
              { value: "experience", label: s.kindExperiences },
            ]}
          />
        </div>
        <label className="flex flex-col gap-2">
          <span className="text-[0.8125rem] font-medium">{s.town}</span>
          <select
            value={town}
            onChange={(e) => setTown(e.target.value)}
            className="min-h-13 w-full rounded-full border border-line-strong bg-cream px-4 text-[0.9375rem] outline-none focus-visible:border-ink"
          >
            <option value="">{s.anyTown}</option>
            {towns.map((t) => (
              <option key={t.id} value={t.id}>
                {l(t.name)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Button type="submit" size="lg" icon={Store}>
        {s.browse}
      </Button>
    </form>
  );
}
