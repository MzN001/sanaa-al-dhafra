"use client";

import { Check, Lightbulb, RotateCcw, Sparkles, WifiOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { getTown } from "@/data/aldhafra";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { getListingCategory } from "@/lib/store/categories";
import { COPY_LIMITS, isCopyResponse } from "./copyContract";
import type { CopyAssistRequest, CopyAssistResponse, CopyLocale, CopyMode, CopyTone } from "./copyContract";
import type { ListingForm } from "./editorModel";
import { Segmented, TextArea } from "./fields";
import { SELLER_STRINGS } from "./strings";

const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
const ENDPOINT = BASE ? `${BASE}/api/ai/copy-assist/` : STATIC_EXPORT ? null : "/api/ai/copy-assist/";

type Result = { copy: CopyAssistResponse; offline: boolean };

const firstSentence = (s: string) => (s.split(/(?<=[.!?؟])\s|\n/)[0] ?? s).trim();
const clip = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).trimEnd()}…`);

/**
 * Deterministic, non-AI draft: tidy the seller's own words, never invent.
 * The language we can't translate gets a plain category · town line so the
 * listing is still bilingual; the seller is told to check it.
 */
export function fallbackCopy(req: CopyAssistRequest): CopyAssistResponse {
  const cat = getListingCategory(req.category);
  const town = getTown(req.town);
  const src = req.sourceLocale;
  const other: CopyLocale = src === "en" ? "ar" : "en";
  const tidy = (s: string) => {
    const t = s.replace(/\s+/g, " ").trim();
    return t ? t[0].toUpperCase() + t.slice(1) : "";
  };
  const notes = tidy(req.notes);
  const srcTitle = req.title[src] || req.title[other] || clip(firstSentence(notes), 70) || `${cat.name[src]}`;
  const srcDesc = req.description[src] || notes || req.description[other] || "";
  const generic = {
    en: `${cat.name.en} from ${town.name.en}, Al Dhafra.`,
    ar: `${cat.name.ar} من ${town.name.ar}، الظفرة.`,
  };
  const title = { [src]: clip(tidy(srcTitle), COPY_LIMITS.title), [other]: req.title[other] || clip(`${cat.name[other]} · ${town.name[other]}`, COPY_LIMITS.title) } as { en: string; ar: string };
  const description = {
    [src]: clip(tidy(srcDesc) || generic[src], COPY_LIMITS.description),
    [other]: req.description[other] || generic[other],
  } as { en: string; ar: string };
  return { title, description, tip: { en: "", ar: "" } };
}

async function requestCopy(req: CopyAssistRequest): Promise<Result> {
  if (!ENDPOINT) return { copy: fallbackCopy(req), offline: true };
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 70_000);
  try {
    const res = await fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req), cache: "no-store", signal: ctrl.signal });
    if (!res.ok) return { copy: fallbackCopy(req), offline: true };
    const j: unknown = await res.json();
    if (!isCopyResponse(j)) return { copy: fallbackCopy(req), offline: true };
    return { copy: j, offline: false };
  } catch {
    return { copy: fallbackCopy(req), offline: true };
  } finally {
    window.clearTimeout(timer);
  }
}

type FieldKey = "titleEn" | "titleAr" | "descEn" | "descAr";

export function CopyAssist({ form, onApply }: { form: ListingForm; onApply: (patch: Partial<Pick<ListingForm, FieldKey>>) => void }) {
  const S = useStrings(SELLER_STRINGS).ai;
  const { locale } = useT();
  const [notes, setNotes] = useState("");
  const [tone, setTone] = useState<CopyTone>("warm");
  const [mode, setMode] = useState<CopyMode>("write");
  const [source, setSource] = useState<CopyLocale>(locale);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [used, setUsed] = useState<Set<FieldKey>>(new Set());
  const [need, setNeed] = useState(false);

  const hasText = !!(form.titleEn || form.titleAr || form.descEn || form.descAr);

  const run = async () => {
    if (!notes.trim() && !hasText) {
      setNeed(true);
      return;
    }
    setNeed(false);
    setBusy(true);
    setUsed(new Set());
    const req: CopyAssistRequest = {
      kind: form.kind,
      category: form.category,
      town: form.town,
      tone,
      mode,
      sourceLocale: source,
      notes: notes.slice(0, COPY_LIMITS.notes),
      title: { en: form.titleEn.slice(0, COPY_LIMITS.title), ar: form.titleAr.slice(0, COPY_LIMITS.title) },
      description: { en: form.descEn.slice(0, COPY_LIMITS.description), ar: form.descAr.slice(0, COPY_LIMITS.description) },
      facts: {
        priceAED: /^\d+$/.test(form.price) && Number(form.price) <= 100_000 ? Number(form.price) : null,
        priceUnit: form.unit,
        sedanOk: form.sedanOk,
        pod: form.pod,
        deliveryZones: form.kind === "product" ? form.zones : [],
        capacity: form.kind === "experience" && /^\d+$/.test(form.capacity) && Number(form.capacity) >= 1 && Number(form.capacity) <= 500 ? Number(form.capacity) : null,
      },
    };
    const r = await requestCopy(req);
    setResult(r);
    setBusy(false);
  };

  const apply = (keys: FieldKey[]) => {
    if (!result) return;
    const c = result.copy;
    const v: Record<FieldKey, string> = { titleEn: c.title.en, titleAr: c.title.ar, descEn: c.description.en, descAr: c.description.ar };
    onApply(Object.fromEntries(keys.map((k) => [k, v[k]])) as Partial<Pick<ListingForm, FieldKey>>);
    setUsed((u) => new Set([...u, ...keys]));
  };

  const fields: Array<{ key: FieldKey; label: string; dir: "ltr" | "rtl"; value: string; long?: boolean }> = result
    ? [
        { key: "titleEn", label: "EN", dir: "ltr", value: result.copy.title.en },
        { key: "titleAr", label: "ع", dir: "rtl", value: result.copy.title.ar },
        { key: "descEn", label: "EN", dir: "ltr", value: result.copy.description.en, long: true },
        { key: "descAr", label: "ع", dir: "rtl", value: result.copy.description.ar, long: true },
      ]
    : [];
  const tip = result ? result.copy.tip[locale] || result.copy.tip.en : "";

  return (
    <section aria-labelledby="copy-assist-title" className="rounded-card border border-line bg-cream-deep/50 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-cream">
          <Sparkles className="size-4" />
        </span>
        <div className="min-w-0">
          <h4 id="copy-assist-title" className="font-display text-lg font-medium">
            {S.title}
          </h4>
          <p className="text-sm text-ink-muted">{S.body}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-4">
        <TextArea label={S.notes} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={S.notesPlaceholder} maxLength={COPY_LIMITS.notes} rows={3} className="[&_textarea]:min-h-24" />
        <Segmented<CopyMode>
          legend={S.mode}
          value={mode}
          onChange={setMode}
          columns={3}
          options={(["write", "improve", "translate"] as const).map((m) => ({ value: m, label: S.modes[m] }))}
        />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <div role="group" aria-label={S.source} className="flex flex-col gap-1.5">
              <span className="text-[0.9375rem] font-medium">{S.source}</span>
              <div className="flex gap-2">
                <Chip selected={source === "en"} onClick={() => setSource("en")}>
                  {S.sourceEn}
                </Chip>
                <Chip selected={source === "ar"} onClick={() => setSource("ar")}>
                  {S.sourceAr}
                </Chip>
              </div>
            </div>
            <div role="group" aria-label={S.tone} className="flex flex-col gap-1.5">
              <span className="text-[0.9375rem] font-medium">{S.tone}</span>
              <div className="flex flex-wrap gap-2">
                {(["warm", "simple", "festive"] as const).map((t) => (
                  <Chip key={t} selected={tone === t} onClick={() => setTone(t)}>
                    {S.tones[t]}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
          <Button icon={Sparkles} onClick={run} loading={busy} className="shrink-0">
            {busy ? S.generating : S.generate}
          </Button>
        </div>
        {need && (
          <p role="alert" className="text-sm font-medium text-accent-ink">
            {S.needInput}
          </p>
        )}
      </div>

      <AnimatePresence initial={false}>
        {result && !busy && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_OUT } }}
            exit={{ opacity: 0 }}
            className="mt-5 rounded-xl border border-line bg-card p-4"
            aria-live="polite"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="eyebrow text-ink-muted">{S.result}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" icon={RotateCcw} onClick={run}>
                  {S.again}
                </Button>
                <Button onClick={() => apply(["titleEn", "titleAr", "descEn", "descAr"])} icon={Check}>
                  {S.useAll}
                </Button>
              </div>
            </div>
            {result.offline && (
              <p className="mt-3 flex items-start gap-2 rounded-lg bg-cream-deep px-3 py-2 text-sm text-ink">
                <WifiOff aria-hidden className="mt-0.5 size-4 shrink-0" />
                {S.offline}
              </p>
            )}
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.key} className={cn("flex min-w-0 flex-col gap-1.5 rounded-lg border border-line p-3", f.long && "sm:row-start-2")}>
                  <dt className="flex items-center justify-between gap-2">
                    <span className="eyebrow !text-[0.6875rem] text-ink-subtle">{f.label}</span>
                    <button
                      type="button"
                      onClick={() => apply([f.key])}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm font-medium transition-colors",
                        used.has(f.key) ? "text-ink-muted" : "text-ink hover:bg-cream-deep",
                      )}
                    >
                      {used.has(f.key) && <Check aria-hidden className="size-3.5" />}
                      {used.has(f.key) ? S.used : S.useField}
                    </button>
                  </dt>
                  <dd dir={f.dir} lang={f.dir === "rtl" ? "ar" : "en"} className={cn("whitespace-pre-line", f.long ? "text-[0.9375rem] leading-relaxed text-ink-muted" : "font-medium")}>
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
            {tip && (
              <p className="mt-3 flex items-start gap-2 text-sm text-ink-muted">
                <Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
                <span>
                  <span className="font-medium text-ink">{S.tip}: </span>
                  {tip}
                </span>
              </p>
            )}
            <p className="mt-3 text-[0.8125rem] text-ink-subtle">{S.honest}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
