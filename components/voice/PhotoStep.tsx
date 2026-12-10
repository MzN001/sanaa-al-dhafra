"use client";

import { motion } from "motion/react";
import { ArrowRight, Camera, Images, LoaderCircle, RefreshCw, SkipForward, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { compressPhoto } from "./browser";
import type { VoiceStrings } from "./strings";
import { BigButton, StepHeading } from "./ui";
import type { Guide } from "./VoiceSellScreen";

export function PhotoStep({ s, guide, photo, onPhoto, onNext }: { s: VoiceStrings; guide: Guide; photo: string | null; onPhoto: (p: string | null) => void; onNext: () => void }) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError(false);
    try {
      onPhoto(await compressPhoto(file));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-8">
      <StepHeading title={s.photoTitle} speakLabel={s.hearAgain} stopLabel={s.stopVoice} speaking={guide.speaking} onSpeak={() => guide.toggle(s.photoPrompt)} />

      {/* Two hidden pickers: camera (capture) and gallery */}
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden />
      <input ref={galleryRef} type="file" accept="image/*" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden />

      {photo ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1, transition: { duration: DURATION.slow, ease: EASE_OUT } }}
          className="flex w-full flex-col items-center gap-5"
        >
          <figure className="w-full max-w-md overflow-hidden rounded-card border border-line bg-cream-deep">
            {/* eslint-disable-next-line @next/next/no-img-element -- local data: preview */}
            <img src={photo} alt={s.photoAlt} className="aspect-[4/3] max-h-[36vh] w-full object-cover" />
          </figure>
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
            <BigButton variant="accent" icon={ArrowRight} iconClassName="rtl:-scale-x-100" onClick={onNext} className="sm:min-w-56">
              {s.continue}
            </BigButton>
            <BigButton size="lg" variant="secondary" icon={RefreshCw} onClick={() => cameraRef.current?.click()} className="sm:self-center">
              {s.retake}
            </BigButton>
            <BigButton size="lg" variant="quiet" icon={Trash2} onClick={() => onPhoto(null)} className="sm:self-center">
              {s.remove}
            </BigButton>
          </div>
        </motion.div>
      ) : (
        <div className="flex w-full max-w-md flex-col gap-3">
          <BigButton icon={busy ? LoaderCircle : Camera} iconClassName={busy ? "animate-spin" : undefined} disabled={busy} onClick={() => cameraRef.current?.click()} fullWidth>
            {busy ? s.photoWorking : s.takePhoto}
          </BigButton>
          <BigButton size="lg" variant="secondary" icon={Images} disabled={busy} onClick={() => galleryRef.current?.click()} fullWidth>
            {s.fromGallery}
          </BigButton>
          {error && (
            <p role="alert" className="rounded-xl border-2 border-accent bg-accent-soft p-4 text-center text-[1.125rem]">
              {s.photoFailed}
            </p>
          )}
          <div className="hairline my-3" />
          <BigButton size="lg" variant="secondary" icon={SkipForward} iconClassName="rtl:-scale-x-100" disabled={busy} onClick={onNext} fullWidth>
            {s.skip}
          </BigButton>
          <p className="text-center text-[1rem] text-ink-muted">{s.skipHint}</p>
        </div>
      )}
    </div>
  );
}
