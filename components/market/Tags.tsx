"use client";

import { BadgeCheck, CarFront, Check, Mountain } from "lucide-react";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import type { ListingKind } from "@/lib/store/types";

/**
 * PRODUCT / EXPERIENCE tag. Uppercase, wide tracking (eyebrow style).
 *   tone "solid"   — ink fill, cream text (on photos / art)
 *   tone "outline" — hairline ink outline (on cards)
 */
export function KindTag({ kind, tone = "outline", className }: { kind: ListingKind; tone?: "solid" | "outline"; className?: string }) {
  const { t } = useT();
  return (
    <span
      className={cn(
        "eyebrow inline-flex h-6 items-center rounded-full px-2.5 !text-[0.6875rem] whitespace-nowrap",
        tone === "solid" ? "bg-ink text-cream" : "border border-ink/70 text-ink",
        className,
      )}
    >
      {kind === "product" ? t("market.product") : t("market.experience")}
    </span>
  );
}

/** "Public listing" marker: a real business listed from public sources (not a registered seller). */
export function PublicTag({ className }: { className?: string }) {
  const { locale } = useT();
  return (
    <span
      title={locale === "ar" ? "منشأة حقيقية من مصادر عامة — لم تسجّل بعد كبائع" : "Real business from public sources — not yet a registered seller"}
      className={cn("eyebrow inline-flex h-6 items-center rounded-full border border-accent/50 bg-accent-soft px-2 !text-[0.625rem] text-accent-ink", className)}
    >
      {locale === "ar" ? "منشأة حقيقية" : "Real business"}
    </span>
  );
}

/** Marks a listing made by a real person outside the team during user testing. */
export function RealUserTag({ className }: { className?: string }) {
  const { locale } = useT();
  return (
    <span
      title={locale === "ar" ? "أضافه شخص حقيقي من خارج الفريق أثناء اختبار الموقع" : "Listed by a real person outside the team during user testing"}
      className={cn("eyebrow inline-flex h-6 items-center gap-1 rounded-full border border-accent/50 bg-accent-soft px-2 !text-[0.625rem] text-accent-ink", className)}
    >
      <BadgeCheck aria-hidden className="size-3.5" strokeWidth={2.2} />
      {locale === "ar" ? "مستخدم حقيقي" : "Real user"}
    </span>
  );
}

/** "Sample" marker for invented records (quiet, dashed). */
export function SampleTag({ className }: { className?: string }) {
  const { t } = useT();
  return (
    <span
      title={t("market.sampleHint")}
      className={cn("eyebrow inline-flex h-6 items-center rounded-full border border-dashed border-ink-subtle px-2 !text-[0.625rem] text-ink-muted", className)}
    >
      {t("market.sample")}
    </span>
  );
}

/**
 * Vehicle access: "Sedan safe" (ink + check) vs "4x4 only" (burnt-orange
 * marker). Never colour alone: always icon + text.
 */
export function VehicleBadge({ sedanOk, size = "sm", className }: { sedanOk: boolean; size?: "sm" | "md"; className?: string }) {
  const { t } = useT();
  const Icon = sedanOk ? CarFront : Mountain;
  return (
    <span className={cn("inline-flex items-center gap-1.5 font-medium whitespace-nowrap text-ink", size === "sm" ? "text-[0.8125rem]" : "text-sm", className)}>
      <span
        aria-hidden
        className={cn("grid place-items-center rounded-full", size === "sm" ? "size-5" : "size-6", sedanOk ? "bg-cream-deep text-ink" : "bg-accent text-on-accent")}
      >
        <Icon className={size === "sm" ? "size-3" : "size-3.5"} strokeWidth={2.2} />
      </span>
      {sedanOk ? (
        <span className="inline-flex items-center gap-1">
          {t("market.sedanSafe")}
          <Check aria-hidden className="size-3.5" strokeWidth={2.4} />
        </span>
      ) : (
        t("market.only4x4")
      )}
    </span>
  );
}
