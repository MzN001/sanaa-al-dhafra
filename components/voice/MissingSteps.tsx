"use client";

import { Check, Delete, MapPin, Minus, Plus, RotateCcw, SkipForward, X } from "lucide-react";
import { useState } from "react";
import type { PriceUnit, TownId } from "@/data/aldhafra";
import { getTown } from "@/data/aldhafra";
import { cn } from "@/lib/cn";
import { interpolate, useT } from "@/lib/i18n";
import type { ListingKind } from "@/lib/store/types";
import { EXPERIENCE_UNITS, PRODUCT_UNITS, TOWN_IDS } from "./contract";
import type { VoiceStrings } from "./strings";
import { BigButton, StepHeading, Tile } from "./ui";
import type { Guide } from "./VoiceSellScreen";

type Common = { s: VoiceStrings; guide: Guide; onSayAgain: () => void };

function SayAgain({ s, onSayAgain }: Pick<Common, "s" | "onSayAgain">) {
  return (
    <BigButton size="lg" variant="quiet" icon={RotateCcw} onClick={onSayAgain}>
      {s.sayAgain}
    </BigButton>
  );
}

/* ------------------------------------------------------------------ town */

export function TownStep({ s, guide, onSayAgain, value, onPick }: Common & { value: TownId | null; onPick: (t: TownId) => void }) {
  const { l } = useT();
  return (
    <div className="flex flex-col items-center gap-8">
      <StepHeading title={s.townTitle} speakLabel={s.hearAgain} stopLabel={s.stopVoice} speaking={guide.speaking} onSpeak={() => guide.toggle(s.townPrompt)} />
      <div className="grid w-full gap-3 sm:grid-cols-2">
        {TOWN_IDS.map((id) => (
          <Tile key={id} icon={MapPin} selected={value === id} onClick={() => onPick(id)}>
            {l(getTown(id).name)}
          </Tile>
        ))}
      </div>
      <SayAgain s={s} onSayAgain={onSayAgain} />
    </div>
  );
}

/* ----------------------------------------------------------------- price */

const PRESETS: Record<ListingKind, number[]> = {
  product: [25, 50, 100, 150, 250, 400],
  experience: [50, 100, 150, 200, 300, 500],
};

export function PriceStep({
  s,
  guide,
  onSayAgain,
  kind,
  value,
  unit,
  onDone,
}: Common & { kind: ListingKind; value: number | null; unit: PriceUnit | null; onDone: (price: number, unit: PriceUnit) => void }) {
  const { t, fmtAED } = useT();
  const units = kind === "product" ? PRODUCT_UNITS : EXPERIENCE_UNITS;
  const [price, setPrice] = useState<number | null>(value);
  const [u, setU] = useState<PriceUnit>(unit && units.includes(unit) ? unit : units[0]);
  const step = (price ?? 0) < 100 ? 5 : 10;
  const set = (n: number) => setPrice(Math.max(5, Math.min(100_000, n)));

  return (
    <div className="flex flex-col items-center gap-8">
      <StepHeading title={s.priceTitle} speakLabel={s.hearAgain} stopLabel={s.stopVoice} speaking={guide.speaking} onSpeak={() => guide.toggle(s.pricePrompt)} />

      <div className="grid w-full grid-cols-3 gap-3">
        {PRESETS[kind].map((n) => (
          <Tile key={n} selected={price === n} onClick={() => setPrice(n)} className="justify-center px-2 text-center whitespace-nowrap tabular">
            {fmtAED(n)}
          </Tile>
        ))}
      </div>

      {/* Stepper */}
      <div className="grid w-full grid-cols-2 gap-3 rounded-card border border-line bg-card p-4 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <output aria-live="polite" className="tabular col-span-2 text-center font-display text-[2.75rem] font-medium leading-none sm:order-2 sm:col-span-1 sm:px-4 sm:text-[3rem]">
          {price ? fmtAED(price) : "—"}
        </output>
        <BigButton variant="secondary" icon={Minus} disabled={!price || price <= 5} onClick={() => set((price ?? 0) - step)} className="px-4 sm:order-1">
          {s.less}
        </BigButton>
        <BigButton variant="secondary" icon={Plus} onClick={() => set((price ?? 0) + step)} className="px-4 sm:order-3">
          {s.more}
        </BigButton>
      </div>

      <fieldset className="w-full">
        <legend className="mb-3 w-full text-center text-[1.125rem] text-ink-muted">{s.priceUnit}</legend>
        <div className="flex flex-wrap justify-center gap-2">
          {units.map((x) => (
            <button
              key={x}
              type="button"
              aria-pressed={u === x}
              onClick={() => setU(x)}
              className={cn(
                "min-h-14 rounded-full border-2 px-5 text-[1.0625rem] font-medium transition-colors",
                "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] focus-visible:outline-solid",
                u === x ? "border-accent bg-accent-soft" : "border-line-strong bg-card hover:border-accent",
              )}
            >
              {t(`common.per.${x}`)}
            </button>
          ))}
        </div>
      </fieldset>

      <BigButton variant="accent" icon={Check} disabled={!price} onClick={() => price && onDone(price, u)} className="w-full sm:w-auto sm:min-w-64">
        {s.continue}
      </BigButton>
      <SayAgain s={s} onSayAgain={onSayAgain} />
    </div>
  );
}

/* ----------------------------------------------------------------- phone */

const fmtLocal = (d: string) => [d.slice(0, 3), d.slice(3, 6), d.slice(6, 10)].filter(Boolean).join(" ");

export function PhoneStep({ s, guide, onSayAgain, onDone, onSkip }: Common & { onDone: (digits: string) => void; onSkip: () => void }) {
  const [digits, setDigits] = useState("");
  const valid = /^05\d{8}$/.test(digits);
  const press = (k: string) => setDigits((d) => (d.length >= 10 ? d : d + k));

  const key = "grid min-h-[4.5rem] place-items-center rounded-2xl border-2 border-line-strong bg-card text-[1.75rem] font-medium tabular transition-colors hover:border-accent active:bg-accent-soft focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] focus-visible:outline-solid";

  return (
    <div className="flex flex-col items-center gap-6">
      <StepHeading title={s.phoneTitle} speakLabel={s.hearAgain} stopLabel={s.stopVoice} speaking={guide.speaking} onSpeak={() => guide.toggle(s.phonePrompt)} />
      <div className="w-full max-w-sm">
        <output
          dir="ltr"
          aria-live="polite"
          className={cn("block min-h-[4.5rem] rounded-2xl border-2 bg-card px-4 py-3 text-center font-display text-[2rem] tabular leading-tight tracking-wide", valid ? "border-accent" : "border-line")}
        >
          {digits ? fmtLocal(digits) : <span className="text-ink-muted">05_ ___ ____</span>}
        </output>
        <p className={cn("mt-2 text-center text-[1rem]", digits.length === 10 && !valid ? "font-medium text-accent-ink" : "text-ink-muted")}>
          {digits.length === 10 && !valid ? s.phoneInvalid : s.phoneHint}
        </p>
      </div>

      <div dir="ltr" className="grid w-full max-w-sm grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => (
          <button key={k} type="button" className={key} onClick={() => press(k)} aria-label={interpolate(s.digit, { d: k })}>
            {k}
          </button>
        ))}
        <button type="button" className={cn(key, "text-[1.0625rem]")} onClick={() => setDigits("")} disabled={!digits}>
          <span className="flex flex-col items-center gap-0.5">
            <X aria-hidden className="size-6" />
            {s.clear}
          </span>
        </button>
        <button type="button" className={key} onClick={() => press("0")} aria-label={interpolate(s.digit, { d: "0" })}>
          0
        </button>
        <button type="button" className={cn(key, "text-[1.0625rem]")} onClick={() => setDigits((d) => d.slice(0, -1))} disabled={!digits} aria-label={s.backspace}>
          <Delete aria-hidden className="size-8" />
        </button>
      </div>

      <div className="flex w-full max-w-sm flex-col gap-3">
        <BigButton variant="accent" icon={Check} disabled={!valid} onClick={() => onDone(digits)} fullWidth>
          {s.done}
        </BigButton>
        <BigButton size="lg" variant="secondary" icon={SkipForward} iconClassName="rtl:-scale-x-100" onClick={onSkip} fullWidth>
          {s.skipForNow}
        </BigButton>
      </div>
      <SayAgain s={s} onSayAgain={onSayAgain} />
    </div>
  );
}
