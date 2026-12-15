"use client";

import { ArrowLeftRight, BookOpen, RotateCcw, CalendarCheck, Camera, Info, MapPin, MessageCircle, Package, Send, Square, Tag, UserRound, UsersRound, WifiOff } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getTown } from "@/data/aldhafra";
import { ListingCard } from "@/components/market/ListingCard";
import { cn } from "@/lib/cn";
import { interpolate, useT } from "@/lib/i18n";
import { formatPhone } from "@/lib/links";
import { getListingCategory } from "@/lib/store/categories";
import type { Listing } from "@/lib/store/types";
import type { Bilingual } from "@/lib/i18n";
import type { VoiceStrings } from "./strings";
import { BigButton, StepHeading } from "./ui";
import type { Guide } from "./VoiceSellScreen";

export type SellerChoice = { existing: Bilingual; spoken: Bilingual; useNew: boolean } | null;

export function ReviewStep({
  s,
  guide,
  preview,
  hasPhone,
  offline,
  sellerChoice,
  onSellerChoice,
  onFlipKind,
  onFix,
  photoLabel,
  onPublish,
  publishing,
  error,
  onSayAgain,
}: {
  s: VoiceStrings;
  guide: Guide;
  preview: Listing;
  hasPhone: boolean;
  offline: boolean;
  sellerChoice: SellerChoice;
  onSellerChoice: (useNew: boolean) => void;
  onFlipKind: () => void;
  onFix: (f: "town" | "price" | "phone" | "photo") => void;
  /** Short words for the current photo: none / own / illustrative / AI. */
  photoLabel: string;
  onPublish: () => void;
  publishing: boolean;
  error: string | null;
  onSayAgain: () => void;
}) {
  const { t, l, fmtAED, locale } = useT();
  const isProduct = preview.kind === "product";
  const KindIcon = isProduct ? Package : CalendarCheck;
  const other = isProduct ? s.experience : s.product;
  const cat = getListingCategory(preview.category);
  const town = getTown(preview.town);
  const priceLine = `${fmtAED(preview.priceAED)} ${t(`common.per.${preview.priceUnit}`)}`;
  const readText = `${l(preview.title)}. ${isProduct ? s.product : s.experience}, ${l(cat.name)}, ${l(town.name)}. ${l(preview.description)} ${priceLine}. ${t("market.by", { name: l(preview.sellerName) })}.`;

  return (
    <div className="flex flex-col items-center gap-8">
      <StepHeading title={s.reviewTitle} speakLabel={s.hearAgain} stopLabel={s.stopVoice} speaking={guide.speaking} onSpeak={() => guide.toggle(s.reviewPrompt)} />

      {offline && (
        <p role="status" className="flex w-full items-start gap-3 rounded-xl border border-line bg-cream-deep p-4 text-[1rem] leading-snug">
          <WifiOff aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{s.aiOffline}</span>
        </p>
      )}

      {/* PRODUCT / EXPERIENCE with one-tap flip */}
      <section aria-label={s.thisIs} className="flex w-full flex-col items-center gap-4 rounded-card border-2 border-ink bg-card p-5 sm:flex-row sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-accent text-on-accent">
            <KindIcon aria-hidden className="size-8" />
          </span>
          <div>
            <p className="text-[1rem] text-ink-muted">{s.thisIs}</p>
            <p className="font-display text-[1.75rem] font-semibold uppercase leading-none tracking-wide">{isProduct ? s.product : s.experience}</p>
            <p className="mt-1 text-[0.9375rem] text-ink-muted">{isProduct ? s.productHint : s.experienceHint}</p>
          </div>
        </div>
        <BigButton size="lg" variant="secondary" icon={ArrowLeftRight} onClick={onFlipKind}>
          {interpolate(s.changeTo, { kind: other })}
        </BigButton>
      </section>

      <div className="w-full max-w-md">
        <ListingCard listing={preview} headingLevel="h3" />
      </div>

      <BigButton variant="secondary" icon={guide.speaking ? Square : BookOpen} aria-pressed={guide.speaking} onClick={() => guide.toggle(readText)}>
        {guide.speaking ? s.stopVoice : s.readToMe}
      </BigButton>

      {/* Zero-typing fixes */}
      <div className="grid w-full gap-3 sm:grid-cols-2">
        <FixButton icon={MapPin} label={s.fixTown} value={l(town.name)} onClick={() => onFix("town")} />
        <FixButton icon={Tag} label={s.fixPrice} value={priceLine} onClick={() => onFix("price")} />
        <FixButton icon={MessageCircle} label={s.fixPhone} value={hasPhone ? formatPhone(preview.whatsapp) : "—"} onClick={() => onFix("phone")} />
        <FixButton icon={Camera} label={s.fixPhoto} value={photoLabel} onClick={() => onFix("photo")} />
      </div>
      {!hasPhone && (
        <p className="flex w-full items-start gap-3 rounded-xl border border-line bg-cream-deep p-4 text-[1rem] leading-snug">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
          <span>{s.noPhoneNote}</span>
        </p>
      )}

      {/* Both languages, correct lang/dir */}
      <section aria-labelledby="voice-both" className="w-full">
        <h3 id="voice-both" className="eyebrow mb-3 text-center text-ink-muted">
          {s.bothLangs}
        </h3>
        <div className="grid gap-3 md:grid-cols-2">
          {(["en", "ar"] as const).map((lng) => (
            <div key={lng} lang={lng} dir={lng === "ar" ? "rtl" : "ltr"} className="rounded-card border border-line bg-card p-5 text-start">
              <p className="eyebrow text-accent-ink">{lng === "en" ? s.english : s.arabic}</p>
              <p className="mt-2 font-display text-[1.375rem] font-medium leading-snug">{preview.title[lng]}</p>
              <p className="mt-2 text-[1.0625rem] leading-relaxed text-ink-muted">{preview.description[lng]}</p>
              <p className="mt-3 text-[1rem] font-medium">{preview.sellerName[lng]}</p>
            </div>
          ))}
        </div>
      </section>

      {sellerChoice && (
        <fieldset className="w-full">
          <legend className="mb-3 w-full text-center text-[1.125rem] font-medium">{s.publishAs}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { useNew: false, icon: UserRound, name: sellerChoice.existing, sub: s.thisDevice },
              { useNew: true, icon: UsersRound, name: sellerChoice.spoken, sub: s.someoneElse },
            ].map((o) => (
              <button
                key={String(o.useNew)}
                type="button"
                aria-pressed={sellerChoice.useNew === o.useNew}
                onClick={() => onSellerChoice(o.useNew)}
                className={cn(
                  "flex min-h-[4.5rem] items-center gap-3 rounded-2xl border-2 px-5 py-3 text-start transition-colors",
                  "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] focus-visible:outline-solid",
                  sellerChoice.useNew === o.useNew ? "border-accent bg-accent-soft" : "border-line-strong bg-card hover:border-accent",
                )}
              >
                <o.icon aria-hidden className="size-7 shrink-0" />
                <span>
                  <span className="block text-[1.25rem] font-medium leading-tight">{o.name[locale]}</span>
                  <span className="block text-[0.9375rem] text-ink-muted">{o.sub}</span>
                </span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {error && (
        <p role="alert" className="w-full rounded-xl border-2 border-accent bg-accent-soft p-4 text-center text-[1.125rem]">
          {error}
        </p>
      )}

      <BigButton size="lg" variant="quiet" icon={RotateCcw} onClick={onSayAgain}>
        {s.sayAgain}
      </BigButton>

      <div className="sticky bottom-0 z-10 -mx-2 w-[calc(100%+1rem)] bg-sand/95 px-2 py-3 backdrop-blur-sm">
        <BigButton variant="accent" icon={Send} iconClassName="rtl:-scale-x-100" onClick={onPublish} disabled={publishing} fullWidth className="min-h-[5.5rem] text-[1.5rem]">
          {publishing ? s.publishing : s.publish}
        </BigButton>
      </div>
    </div>
  );
}

function FixButton({ icon: Icon, label, value, onClick }: { icon: LucideIcon; label: string; value: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-line-strong bg-card px-4 py-2.5 text-start transition-colors hover:border-accent focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] focus-visible:outline-solid"
    >
      <Icon aria-hidden className="size-6 shrink-0" />
      <span className="min-w-0">
        <span className="block text-[0.9375rem] text-ink-muted">{label}</span>
        <span dir="auto" className="block truncate text-[1.125rem] font-medium">
          {value}
        </span>
      </span>
    </button>
  );
}
