"use client";

import { motion } from "motion/react";
import { CloudOff, MapPin, RefreshCw, Sparkles } from "lucide-react";
import type { CategoryId } from "@/data/aldhafra";
import { getCategory } from "@/data/aldhafra";
import { PodBadges } from "@/components/hosts/PodBadges";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import type { PodNeeds } from "@/lib/prefs";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { StepHeading } from "./StepChrome";
import { HOST_STRINGS } from "./strings";
import type { Storefront, StorefrontSide } from "./generateStorefront";
import type { AiStorefrontStatus } from "./useAiStorefront";

export function StepPreview({
  storefront,
  category,
  pod,
  photoUrl,
  publishing,
  aiStatus,
  onRegenerate,
  eyebrow,
  autoFocus,
}: {
  storefront: Storefront;
  category: CategoryId;
  pod: PodNeeds;
  photoUrl: string | null;
  publishing: boolean;
  aiStatus: AiStorefrontStatus;
  onRegenerate: () => void;
  eyebrow: string;
  autoFocus: boolean;
}) {
  const { t, isRTL } = useT();
  const s = useStrings(HOST_STRINGS);
  // Current language first, so it reads naturally on phones (stacked).
  const order: Array<"en" | "ar"> = isRTL ? ["ar", "en"] : ["en", "ar"];
  const loading = aiStatus === "loading";

  return (
    <div>
      <StepHeading eyebrow={eyebrow} title={t("host.step3")} lead={s.lead3} autoFocus={autoFocus} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-semibold">{t("host.previewTitle")}</h3>
        <div className="flex flex-wrap items-center gap-3">
          {aiStatus === "ai" && (
            <Badge tone="terracotta" icon={Sparkles} className="max-w-full whitespace-normal!">
              {s.aiDraft}
            </Badge>
          )}
          <Button variant="secondary" icon={RefreshCw} onClick={onRegenerate} disabled={loading || publishing}>
            {s.regenerate}
          </Button>
        </div>
      </div>

      <div aria-busy={loading || undefined} className="min-h-0">
        {loading && (
          <p className="mb-5 flex items-center gap-2.5 text-ink-muted">
            <Sparkles aria-hidden className="size-5 shrink-0 animate-pulse text-terracotta" />
            {s.generating}
          </p>
        )}
        {aiStatus === "fallback" && (
          <p className="mb-5 flex items-start gap-2 text-[0.9375rem] text-ink-muted">
            <CloudOff aria-hidden className="mt-0.5 size-5 shrink-0" />
            {s.aiOffline}
          </p>
        )}

        <motion.div
          animate={{ opacity: publishing ? 0.6 : 1 }}
          transition={{ duration: DURATION.base }}
          className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-6"
        >
          {order.map((lang, i) => (
            <div key={lang} className="flex flex-col gap-3">
              <p className="text-sm font-medium text-ink-muted">{lang === "en" ? s.inEnglish : s.inArabic}</p>
              <StorefrontPanel
                // Replays the "generated" sweep whenever new copy arrives.
                key={loading ? "loading" : `${storefront[lang].name}|${storefront[lang].description.length}`}
                side={storefront[lang]}
                category={category}
                pod={pod}
                photoUrl={photoUrl}
                index={i}
                loading={loading}
              />
            </div>
          ))}
        </motion.div>
      </div>

      <p className="mt-8 text-ink-muted">
        {s.publishHint} {t("host.previewNote")}
      </p>
    </div>
  );
}

function StorefrontPanel({
  side,
  category,
  pod,
  photoUrl,
  index,
  loading,
}: {
  side: StorefrontSide;
  category: CategoryId;
  pod: PodNeeds;
  photoUrl: string | null;
  index: number;
  loading: boolean;
}) {
  const cat = getCategory(category);
  const Icon = cat.icon;
  const rtl = side.lang === "ar";
  const delay = 0.15 + index * 0.18;

  return (
    <article
      lang={rtl ? "ar" : "en"}
      dir={rtl ? "rtl" : "ltr"}
      className="relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-card shadow-card"
    >
      {/* Media */}
      <div className={cn("relative aspect-[16/10] overflow-hidden", !photoUrl && cat.classes.soft)}>
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob: preview
          <img src={photoUrl} alt="" className="size-full object-cover" />
        ) : (
          <div className={cn("relative grid size-full place-items-center", cat.classes.text)}>
            <svg aria-hidden viewBox="0 0 320 200" preserveAspectRatio="none" className="absolute inset-0 size-full opacity-25">
              <path d="M0,150 C60,120 120,122 180,146 C230,166 280,160 320,138" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M0,176 C70,156 140,158 210,178 C250,189 290,186 320,174" fill="none" stroke="currentColor" strokeWidth="2" />
              <circle cx="262" cy="56" r="18" fill="currentColor" opacity="0.5" />
            </svg>
            <span className="relative flex flex-col items-center gap-2">
              <span className="grid size-20 place-items-center rounded-full bg-card/80 shadow-card">
                <Icon aria-hidden className="size-10" strokeWidth={1.8} />
              </span>
              <span className="text-sm font-medium text-ink-muted">{HOST_STRINGS[side.lang].photoPlaceholder}</span>
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: DURATION.slow, ease: EASE_OUT, delay: delay + 0.25 }}
        className="flex flex-1 flex-col gap-4 p-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" icon={Icon} iconColor={cat.colorVar}>
            {side.categoryName}
          </Badge>
        </div>
        {loading ? (
          <div aria-hidden className="flex flex-col gap-4">
            <Skeleton className="h-7 w-3/4" rounded="rounded-full" />
            <Skeleton className="h-4 w-1/2" rounded="rounded-full" />
            <SkeletonText lines={4} className="mt-2" />
          </div>
        ) : (
          <>
            <div>
              <h4 className="text-2xl font-semibold leading-tight break-words" dir="auto">
                {side.name}
              </h4>
              <p className="mt-1 text-ink-muted" dir="auto">
                {side.tagline}
              </p>
              <p className="mt-1 flex items-center gap-1.5 text-ink-muted">
                <MapPin aria-hidden className="size-4 shrink-0" />
                {side.townName}
              </p>
            </div>
            <p className="leading-relaxed text-ink">{side.description}</p>
          </>
        )}
        <PodBadges pod={pod} locale={side.lang} />
        <p className="mt-auto border-t border-line pt-4 text-lg font-semibold">{side.price}</p>
      </motion.div>

      {/* "Generated" shimmer sweep — ends invisible, so reduced motion is unaffected. */}
      {!loading && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-linear-to-r from-transparent via-sheen to-transparent"
          initial={{ opacity: 0, x: rtl ? "100%" : "-100%" }}
          animate={{ opacity: [0, 1, 1, 0], x: rtl ? "-100%" : "100%" }}
          transition={{ duration: 1.1, ease: "easeInOut", delay }}
        />
      )}
    </article>
  );
}
