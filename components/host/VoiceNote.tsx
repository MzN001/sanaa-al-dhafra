"use client";

import { motion, useReducedMotion } from "motion/react";
import { Mic, RotateCcw, Square } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import type { Locale } from "@/lib/prefs";
import { cn } from "@/lib/cn";
import { DURATION, EASE_OUT, SPRING } from "@/lib/motion";
import { fmtClock, HOST_STRINGS } from "./strings";
import { STORY_MAX } from "./useHostDraft";

const BARS = 32;
/** Deterministic "speech-like" bar heights (0.18–1), used when no live audio level is available. */
const HEIGHTS = Array.from({ length: BARS }, (_, i) => {
  const v = Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.55)) * 0.7 + Math.abs(Math.sin(i * 0.37)) * 0.3;
  return Math.round((0.18 + v * 0.82) * 100) / 100;
});
const MAX_SECONDS = 120;

/* ---------------------------------------------- Web Speech API (minimal types) */

type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; length: number; [i: number]: RecognitionAlternative };
type RecognitionEvent = { results: { length: number; [i: number]: RecognitionResult } };
type RecognitionErrorEvent = { error: string };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noopSubscribe = () => () => {};
/** null on the server (unknown), then true/false on the client. */
function useDictationSupport(): boolean | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => getRecognitionCtor() !== null,
    () => null,
  );
}

type Status = "idle" | "recording" | "recorded";
type Notice = "denied" | "noSpeech" | "failed" | "empty" | null;

export type VoiceNoteProps = {
  lang: Locale;
  story: string;
  onLang: (l: Locale) => void;
  onStory: (text: string) => void;
};

const tidy = (s: string) => s.replace(/\s+/g, " ").trimStart();

/**
 * Voice note → text. Real dictation with the browser's SpeechRecognition
 * (ar-AE / en-US), a live waveform from the microphone level when allowed,
 * and an always-available textarea so the story can be typed or corrected.
 */
export function VoiceNote({ lang, story, onLang, onStory }: VoiceNoteProps) {
  const { t } = useT();
  const s = useStrings(HOST_STRINGS);
  const reduced = useReducedMotion();
  const supported = useDictationSupport();
  const storyId = useId();
  const hintId = useId();

  const [status, setStatus] = useState<Status>("idle");
  const [seconds, setSeconds] = useState(0);
  const [interim, setInterim] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [levels, setLevels] = useState<number[] | null>(null);

  const recRef = useRef<Recognition | null>(null);
  const baseRef = useRef("");
  const gotTextRef = useRef(false);
  const errorRef = useRef<Notice>(null);
  const onStoryRef = useRef(onStory);
  useEffect(() => {
    onStoryRef.current = onStory;
  }, [onStory]);

  /* ------------------------------------------------------- level meter */
  const meterRef = useRef<{ stream: MediaStream; ctx: AudioContext; raf: number } | null>(null);

  const stopMeter = useCallback(() => {
    const m = meterRef.current;
    meterRef.current = null;
    if (m) {
      cancelAnimationFrame(m.raf);
      m.stream.getTracks().forEach((tr) => tr.stop());
      void m.ctx.close().catch(() => {});
    }
    setLevels(null);
  }, []);

  const startMeter = useCallback(async () => {
    if (reduced || !navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!recRef.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.7;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const usable = Math.floor(data.length * 0.6); // speech lives in the lower bins
      let frame = 0;
      const tick = () => {
        if (!meterRef.current) return;
        meterRef.current.raf = requestAnimationFrame(tick);
        if (frame++ % 2) return; // ~30 fps is plenty
        analyser.getByteFrequencyData(data);
        const next: number[] = [];
        for (let i = 0; i < BARS; i++) {
          // Mirror around the centre so the wave looks balanced.
          const k = Math.abs(i - (BARS - 1) / 2) / (BARS / 2);
          const v = data[Math.min(usable - 1, Math.floor(k * usable))] / 255;
          next.push(Math.max(0.08, Math.min(1, v * 1.25)));
        }
        setLevels(next);
      };
      meterRef.current = { stream, ctx, raf: requestAnimationFrame(tick) };
    } catch {
      /* no level meter — the animated waveform is used instead */
    }
  }, [reduced]);

  /* --------------------------------------------------------- dictation */
  const finish = useCallback(() => {
    recRef.current = null;
    stopMeter();
    setInterim("");
    const err = errorRef.current;
    if (err) setNotice(err);
    else if (!gotTextRef.current) setNotice("empty");
    setStatus(gotTextRef.current ? "recorded" : "idle");
  }, [stopMeter]);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor || recRef.current) return;
    const rec = new Ctor();
    rec.lang = lang === "ar" ? "ar-AE" : "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    const base = story.trim();
    baseRef.current = base ? `${base} ` : "";
    gotTextRef.current = false;
    errorRef.current = null;

    rec.onresult = (e) => {
      let fin = "";
      let int = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        const piece = r[0]?.transcript ?? "";
        if (r.isFinal) fin += ` ${piece}`;
        else int += ` ${piece}`;
      }
      if (fin.trim() || int.trim()) gotTextRef.current = true;
      setInterim(tidy(int));
      onStoryRef.current((baseRef.current + tidy(fin)).slice(0, STORY_MAX));
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") errorRef.current = "denied";
      else if (e.error === "no-speech") errorRef.current = "noSpeech";
      else if (e.error !== "aborted") errorRef.current = "failed";
    };
    rec.onend = finish;

    try {
      rec.start();
    } catch {
      setNotice("failed");
      return;
    }
    recRef.current = rec;
    setNotice(null);
    setSeconds(0);
    setStatus("recording");
    void startMeter();
  }, [lang, story, finish, startMeter]);

  const stop = useCallback(() => {
    recRef.current?.stop();
  }, []);

  // Timer + auto-stop.
  useEffect(() => {
    if (status !== "recording") return;
    const id = window.setInterval(() => {
      setSeconds((n) => {
        if (n + 1 >= MAX_SECONDS) recRef.current?.stop();
        return n + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Leaving the step (unmount) stops everything.
  useEffect(
    () => () => {
      const rec = recRef.current;
      recRef.current = null;
      if (rec) {
        rec.onend = null;
        rec.abort();
      }
      stopMeter();
    },
    [stopMeter],
  );

  const recording = status === "recording";
  const recorded = status === "recorded";
  const label = recording ? t("host.stopRecording") : recorded ? t("host.recordAgain") : t("host.voiceNote");
  const Icon = recording ? Square : recorded ? RotateCcw : Mic;
  const shown = recording && interim ? `${story}${story && !story.endsWith(" ") ? " " : ""}${interim}` : story;

  const noticeText =
    supported === false
      ? s.voiceUnsupported
      : notice === "denied"
        ? s.voiceDenied
        : notice === "noSpeech"
          ? s.voiceNoSpeech
          : notice === "failed"
            ? s.voiceFailed
            : notice === "empty"
              ? s.voiceEmpty
              : null;

  return (
    <div className="flex flex-col items-center gap-6 rounded-card bg-sand-deep/60 px-5 py-7 text-center sm:px-8">
      {/* Voice language: segmented radio */}
      <div className="flex flex-col items-center gap-2">
        <span id="host-voice-lang" className="text-[0.9375rem] font-medium text-ink-muted">
          {t("host.voiceLanguage")}
        </span>
        <div role="radiogroup" aria-labelledby="host-voice-lang" className="inline-grid grid-cols-2 gap-1 rounded-full border border-line bg-card p-1">
          {(["ar", "en"] as const).map((code) => {
            const on = lang === code;
            return (
              <button
                key={code}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={recording}
                onClick={() => onLang(code)}
                lang={code === "ar" ? "ar" : "en"}
                className={cn(
                  "relative min-h-11 min-w-[7rem] rounded-full px-4 text-[0.9375rem] font-medium transition-colors duration-200 disabled:opacity-60",
                  on ? "text-sand" : "text-ink hover:bg-sand-deep",
                )}
              >
                {on && <motion.span layoutId="host-voice-lang-pill" transition={SPRING} className="absolute inset-0 rounded-full bg-ink" />}
                <span className="relative">{code === "ar" ? s.voiceLangAr : s.voiceLangEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {supported !== false && (
        <>
          {/* Big record button */}
          <button
            type="button"
            onClick={recording ? stop : start}
            disabled={supported === null}
            aria-pressed={recording}
            className="group flex flex-col items-center gap-3 rounded-[2rem] p-2 disabled:opacity-60"
          >
            <span
              className={cn(
                "relative grid size-28 place-items-center rounded-full shadow-lift transition-[background-color,transform] duration-200 group-active:scale-95",
                recording ? "bg-ink text-sand" : "bg-terracotta text-on-terracotta",
              )}
            >
              {recording && !reduced && (
                <>
                  <motion.span
                    aria-hidden
                    className="absolute inset-0 rounded-full border-4 border-terracotta"
                    initial={{ scale: 1, opacity: 0.7 }}
                    animate={{ scale: 1.45, opacity: 0 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                  />
                  <motion.span
                    aria-hidden
                    className="absolute inset-0 rounded-full border-4 border-terracotta"
                    initial={{ scale: 1, opacity: 0.7 }}
                    animate={{ scale: 1.45, opacity: 0 }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut", delay: 0.8 }}
                  />
                </>
              )}
              <Icon aria-hidden className={recording ? "size-9" : "size-11"} strokeWidth={recording ? 2.4 : 1.9} fill={recording ? "currentColor" : "none"} />
            </span>
            <span className="text-lg font-semibold">{label}</span>
          </button>

          {/* Waveform + timer */}
          <div className="flex w-full max-w-[22rem] flex-col items-center gap-3">
            <div aria-hidden className="flex h-16 w-full items-center justify-between gap-[3px]" dir="ltr">
              {HEIGHTS.map((h, i) =>
                recording && levels ? (
                  <span
                    key={i}
                    className="block h-full flex-1 origin-center rounded-full bg-terracotta transition-transform duration-75 ease-out"
                    style={{ transform: `scaleY(${levels[i]})` }}
                  />
                ) : (
                  <motion.span
                    key={i}
                    className={cn(
                      "block h-full flex-1 origin-center rounded-full transition-colors duration-300",
                      status === "idle" ? "bg-line-strong" : "bg-terracotta",
                    )}
                    initial={false}
                    animate={
                      recording && !reduced
                        ? { scaleY: [h * 0.35, h, h * 0.55, Math.min(1, h * 1.15), h * 0.35] }
                        : { scaleY: status === "idle" ? 0.1 : h }
                    }
                    transition={
                      recording && !reduced
                        ? { duration: 0.9 + (i % 5) * 0.14, repeat: Infinity, ease: "easeInOut", delay: (i % 7) * 0.05 }
                        : { duration: DURATION.slow, ease: EASE_OUT, delay: recorded ? i * 0.012 : 0 }
                    }
                  />
                ),
              )}
            </div>
            <p className="tabular min-h-7 text-base font-medium">
              {recording && (
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden className="size-2.5 animate-pulse rounded-full bg-terracotta" />
                  <span role="status">{s.listening}</span>
                  <span aria-hidden className="text-ink-muted">{fmtClock(seconds)}</span>
                </span>
              )}
              {recorded && (
                <span role="status" className="text-ink">
                  {t("host.recorded")} · <span className="text-ink-muted">{interpolate(s.recordedFor, { time: fmtClock(Math.max(1, seconds)) })}</span>
                </span>
              )}
              {status === "idle" && !noticeText && <span className="text-ink-muted">{t("host.voiceHint")}</span>}
            </p>
          </div>
        </>
      )}

      {noticeText && (
        <p role="status" className="max-w-[34ch] rounded-2xl border border-line bg-card px-4 py-3 text-[0.9375rem] text-ink">
          {noticeText}
        </p>
      )}

      {/* The story itself: live transcript while speaking, editable otherwise. */}
      <div className="w-full text-start">
        <label htmlFor={storyId} className="mb-1 block font-semibold">
          {recording ? s.heardTitle : s.storyLabel}
        </label>
        <p id={hintId} className="mb-2 text-sm text-ink-muted">
          {s.storyHint}
        </p>
        <textarea
          id={storyId}
          aria-describedby={hintId}
          value={shown}
          readOnly={recording}
          aria-busy={recording || undefined}
          onChange={(e) => onStory(e.target.value)}
          maxLength={STORY_MAX}
          rows={5}
          dir="auto"
          lang={lang === "ar" ? "ar" : "en"}
          placeholder={s.storyPlaceholder}
          className={cn(
            "block min-h-36 w-full resize-y rounded-2xl border border-line bg-card px-5 py-4 text-[1.0625rem] leading-relaxed text-ink transition-colors duration-200",
            "hover:border-line-strong focus:border-ink focus-visible:outline-[3px] focus-visible:outline-offset-2",
            recording && "border-terracotta",
          )}
        />
      </div>
    </div>
  );
}
