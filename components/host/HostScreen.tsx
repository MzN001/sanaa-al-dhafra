"use client";

/**
 * Host Studio — 3-step accessible self-listing wizard.
 *   1. What do you offer?   category tiles + GPS pin / town fallback
 *   2. Tell your story      name & price, dictated/typed story, photo, POD switches
 *   3. Preview & publish    AI bilingual storefront (template fallback) → publish → QR card
 * All draft state lives in useHostDraft (one reducer, no persistence).
 */

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Info, Send } from "lucide-react";
import { useId, useMemo } from "react";
import type { Variants } from "motion/react";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/shell/PageHeader";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useStrings, useT } from "@/lib/i18n";
import { DURATION, EASE_IN, EASE_OUT } from "@/lib/motion";
import type { StorefrontInput } from "./generateStorefront";
import { StepProgress } from "./StepChrome";
import { StepOffer } from "./StepOffer";
import { StepPreview } from "./StepPreview";
import { StepStory } from "./StepStory";
import { HOST_STRINGS } from "./strings";
import { SuccessView } from "./SuccessView";
import { useAiStorefront } from "./useAiStorefront";
import { useHostDraft } from "./useHostDraft";
import type { StepIndex } from "./useHostDraft";

const TOTAL = 3;

/** Direction-aware slide; `custom` = +1 (content comes from the inline-end) or -1. */
const slide: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d * 56 }),
  center: { opacity: 1, x: 0, transition: { duration: DURATION.slow, ease: EASE_OUT } },
  exit: (d: number) => ({ opacity: 0, x: d * -40, transition: { duration: 0.2, ease: EASE_IN } }),
};

export function HostScreen() {
  const { t, fmtNumber, isRTL, locale } = useT();
  const s = useStrings(HOST_STRINGS);
  const { draft, actions, missing } = useHostDraft();
  const hintId = useId();

  const step = draft.step;
  const published = draft.publish === "published";
  const publishing = draft.publish === "publishing";
  const titles = [t("host.step1"), s.step2Title, t("host.step3")];
  const eyebrow = t("host.stepOf", { n: fmtNumber(step + 1), total: fmtNumber(TOTAL) });

  // Physical slide sign: forward moves toward the inline-end (right in LTR, left in RTL).
  const slideDir = draft.direction * (isRTL ? -1 : 1);

  const storyLang = draft.voiceLang ?? locale;
  const storefrontInput = useMemo<StorefrontInput | null>(() => {
    if (!draft.category || !draft.town || !draft.name.trim()) return null;
    const price = draft.price ? Number.parseInt(draft.price, 10) : null;
    const story = draft.story.trim();
    return {
      category: draft.category,
      town: draft.town,
      name: draft.name,
      priceAED: price !== null && Number.isFinite(price) ? price : null,
      pod: draft.pod,
      story: story ? { text: story, lang: storyLang } : null,
    };
  }, [draft.category, draft.town, draft.name, draft.price, draft.pod, draft.story, storyLang]);

  // Generate (or reuse) the AI storefront while step 3 is showing.
  const ai = useAiStorefront(storefrontInput, step === 2);
  const storefront = ai.storefront;
  const generating = ai.status === "loading";

  const blockers = step === 2 ? [] : missing[step];
  const canContinue = blockers.length === 0;
  const blockerText = blockers
    .map((b) => (b === "category" ? s.needCategory : b === "place" ? s.needPlace : s.needName))
    .join(` ${s.and} `);

  const live = published
    ? s.publishedLive
    : publishing
      ? t("host.publishing")
      : step === 2 && generating
        ? s.generating
        : step === 2 && ai.status === "ai"
          ? s.aiReady
          : step === 2 && ai.status === "fallback"
            ? s.aiOffline
            : `${t("host.stepOf", { n: fmtNumber(step + 1), total: fmtNumber(TOTAL) })}: ${titles[step]}`;

  const viewKey = published ? "success" : `step-${step}`;
  const autoFocus = draft.navigated;

  let view: ReactNode;
  if (published && storefront) {
    view = <SuccessView storefront={storefront} onStartOver={actions.reset} />;
  } else if (step === 0) {
    view = <StepOffer draft={draft} actions={actions} eyebrow={eyebrow} autoFocus={autoFocus} />;
  } else if (step === 1) {
    view = <StepStory draft={draft} actions={actions} eyebrow={eyebrow} autoFocus={autoFocus} />;
  } else {
    view = storefront && draft.category && (
      <StepPreview
        storefront={storefront}
        category={draft.category}
        pod={draft.pod}
        photoUrl={draft.photoUrl}
        publishing={publishing}
        aiStatus={ai.status}
        onRegenerate={ai.regenerate}
        eyebrow={eyebrow}
        autoFocus={autoFocus}
      />
    );
  }

  const goBack = () => actions.go((step - 1) as StepIndex);
  const goNext = () => canContinue && actions.go((step + 1) as StepIndex);

  return (
    <>
      <PageHeader title={t("host.title")} subtitle={t("host.subtitle")} />

      <Stagger className="flex flex-col gap-8 sm:gap-10">
        <StaggerItem>
          <StepProgress step={step} complete={published} />
        </StaggerItem>

        <StaggerItem>
          <Card as="section" padding="none" aria-label={published ? t("host.successTitle") : titles[step]}>
            {/* Clip the horizontal slide; padding lives inside so focus rings aren't cut. */}
            <div className="overflow-x-clip px-5 py-8 sm:px-10 sm:py-10">
              <AnimatePresence mode="wait" initial={false} custom={slideDir}>
                <motion.div key={viewKey} custom={slideDir} variants={slide} initial="enter" animate="center" exit="exit">
                  {view}
                </motion.div>
              </AnimatePresence>
            </div>

            {!published && (
              <div className="flex flex-col gap-4 rounded-b-card border-t border-line bg-sand/60 px-5 py-5 sm:px-10 sm:py-6">
                <AnimatePresence initial={false}>
                  {!canContinue && (
                    <motion.p
                      key="hint"
                      id={hintId}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: DURATION.base, ease: EASE_OUT }}
                      className="flex items-start gap-2.5 overflow-hidden text-ink"
                    >
                      <Info aria-hidden className="mt-1 size-5 shrink-0 text-terracotta" />
                      <span>
                        <span className="font-semibold">{s.toContinue}</span> {blockerText}.
                      </span>
                    </motion.p>
                  )}
                </AnimatePresence>

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                  {step > 0 && (
                    <Button
                      variant="secondary"
                      icon={ArrowLeft}
                      iconClassName="rtl:-scale-x-100"
                      onClick={goBack}
                      disabled={publishing}
                      className="w-full sm:w-auto sm:shrink-0"
                    >
                      {t("common.back")}
                    </Button>
                  )}
                  <span className="hidden flex-1 sm:block" />
                  {step < 2 ? (
                    <Button
                      variant="accent"
                      size="lg"
                      iconEnd={ArrowRight}
                      iconClassName="rtl:-scale-x-100"
                      onClick={goNext}
                      disabled={!canContinue}
                      aria-describedby={canContinue ? undefined : hintId}
                      className="w-full sm:w-auto"
                    >
                      {s.continue}
                    </Button>
                  ) : (
                    <Button
                      variant="emerald"
                      size="lg"
                      icon={Send}
                      iconClassName="rtl:-scale-x-100"
                      loading={publishing}
                      disabled={generating}
                      onClick={actions.publish}
                      className="w-full sm:w-auto"
                    >
                      {publishing ? t("host.publishing") : t("host.publish")}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </Card>
        </StaggerItem>
      </Stagger>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {live}
      </p>
    </>
  );
}
