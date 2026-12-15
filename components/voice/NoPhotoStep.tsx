"use client";

/**
 * Shown once, right before the review screen, when the listing has no photo.
 * One decision per screen: own photo · illustrative photo · continue without. Choosing "illustrative" opens a
 * picker of free-licence photos for the category (lib/listingImage.ts); the
 * listing is then published with photoKind "illustrative" and labelled.
 */

import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, Camera, Check, ImageIcon, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { interpolate } from "@/lib/i18n";
import { illustrativePhotosFor } from "@/lib/listingImage";
import type { IllustrativeSource } from "@/lib/listingImage";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { resolvePhotoUrl } from "@/lib/store/client";
import type { VoiceStrings } from "./strings";
import { BigButton, StepHeading, Tile } from "./ui";
import type { Guide } from "./VoiceSellScreen";

type View = "ask" | "pick";

export function NoPhotoStep({
  s,
  guide,
  listing,
  current,
  onOwn,
  onIllustrative,
  onContinue,
}: {
  s: VoiceStrings;
  guide: Guide;
  listing: IllustrativeSource;
  /** The illustrative photo already chosen (when coming back from review), to start the picker there. */
  current: string | null;
  onOwn: () => void;
  onIllustrative: (src: string) => void;
  onContinue: () => void;
}) {
  const [view, setView] = useState<View>("ask");
  const photos = useMemo(() => illustrativePhotosFor(listing), [listing]);
  const [idx, setIdx] = useState(() => Math.max(0, current ? photos.indexOf(current) : 0));

  // Each sub-view is its own screen: move focus to its heading.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    document.querySelector<HTMLElement>("[data-voice-flow] [data-step-heading]")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [view]);

  const open = (v: View, prompt?: string) => {
    guide.stop();
    setView(v);
    if (prompt && guide.on) guide.say(prompt);
  };

  const enter = { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE_OUT } } };

  if (view === "pick") {
    const src = photos[idx % photos.length];
    return (
      <motion.div key="pick" {...enter} className="flex flex-col items-center gap-6">
        <StepHeading title={s.pickTitle} speakLabel={s.hearAgain} stopLabel={s.stopVoice} speaking={guide.speaking} onSpeak={() => guide.toggle(s.pickPrompt)} />
        <figure className="w-full max-w-md">
          <div className="relative overflow-hidden rounded-card border border-line bg-cream-deep shadow-card">
            {/* eslint-disable-next-line @next/next/no-img-element -- local public photo */}
            <img key={src} src={resolvePhotoUrl(src)} alt={s.illustrativeAlt} className="aspect-[4/3] max-h-[38vh] w-full object-cover" />
            <span className="absolute end-2 bottom-2 rounded-full bg-card/85 px-2.5 py-0.5 text-[0.8125rem] text-ink-muted">{s.photoIllustrative}</span>
          </div>
          <figcaption className="mt-3 flex flex-col items-center gap-1 text-center">
            <span className="text-[1.0625rem] text-ink">{s.pickNote}</span>
            <span className="tabular text-[0.9375rem] text-ink-muted">{interpolate(s.pickCount, { n: (idx % photos.length) + 1, total: photos.length })}</span>
          </figcaption>
        </figure>
        <div className="flex w-full max-w-md flex-col gap-3">
          <BigButton variant="accent" icon={Check} onClick={() => onIllustrative(src)} fullWidth>
            {s.useThisPhoto}
          </BigButton>
          {photos.length > 1 && (
            <BigButton size="lg" variant="secondary" icon={RefreshCw} onClick={() => setIdx((i) => (i + 1) % photos.length)} fullWidth>
              {s.anotherOne}
            </BigButton>
          )}
          <BigButton size="lg" variant="quiet" icon={ArrowLeft} iconClassName="rtl:-scale-x-100" onClick={() => open("ask")} fullWidth>
            {s.back}
          </BigButton>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div key="ask" {...enter} className="flex flex-col items-center gap-8">
      <StepHeading title={s.noPhotoTitle} speakLabel={s.hearAgain} stopLabel={s.stopVoice} speaking={guide.speaking} onSpeak={() => guide.toggle(s.noPhotoPrompt)}>
        <p className="max-w-[34ch] text-[1.25rem] leading-snug text-ink-muted">{s.noPhotoBody}</p>
      </StepHeading>

      <div className="flex w-full max-w-md flex-col gap-3">
        <Tile icon={Camera} onClick={onOwn} sub={s.addOwnPhotoSub}>
          {s.addOwnPhoto}
        </Tile>
        <Tile icon={ImageIcon} onClick={() => open("pick", s.pickPrompt)} sub={s.useIllustrativeSub}>
          {s.useIllustrative}
        </Tile>
        <div className="hairline my-2" />
        <BigButton size="lg" variant="secondary" icon={ArrowRight} iconClassName="rtl:-scale-x-100" onClick={onContinue} fullWidth>
          {s.continueNoPhoto}
        </BigButton>
      </div>
    </motion.div>
  );
}
