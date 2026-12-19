"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, FastForward, Keyboard, Mic, MicOff, Play, RotateCcw, Square, Volume2, VolumeX, MessageCircle, ArrowUpRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { interpolate } from "@/lib/i18n";
import { SANAA_BOT_URL } from "@/lib/links";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { getRecognitionCtor, speakIn, useRecognitionSupport } from "./browser";
import { SPEECH_SPEED, cancelSpeech } from "@/lib/speech";
import type { Recognition } from "./browser";
import { detectTypedLang, htmlLang, isRtlLang, TRANSCRIPT_MAX, TYPED_MIN } from "./contract";
import type { SpokenLang } from "./contract";
import { DEMOS } from "./demos";
import type { DemoId } from "./demos";
import type { VoiceStrings } from "./strings";
import { BigButton, MicButton, StepHeading, Tile, Waveform } from "./ui";
import type { Guide } from "./VoiceSellScreen";

const LANGS: Array<{ id: SpokenLang; label: string; lang: string }> = [
  { id: "ar-AE", label: "العربية", lang: "ar" },
  { id: "en-US", label: "English", lang: "en" },
  { id: "ur-PK", label: "اردو", lang: "ur" },
  { id: "hi-IN", label: "हिन्दी", lang: "hi" },
];

const MAX_MS = 90_000;
type Mode = "idle" | "recording" | "demo" | "heard";
type Notice = "denied" | "failed" | "empty" | null;

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** "voice" = microphone, "type" = typing box, null = not chosen yet (typing when speech is unsupported). */
export type InputMode = "voice" | "type" | null;
export type EntryVia = "voice" | "typed";

export function ListenStep({
  s,
  guide,
  spokenLang,
  onSpokenLang,
  inputMode,
  onInputMode,
  initialTranscript,
  onDone,
}: {
  s: VoiceStrings;
  guide: Guide;
  spokenLang: SpokenLang;
  onSpokenLang: (l: SpokenLang) => void;
  inputMode: InputMode;
  onInputMode: (m: "voice" | "type") => void;
  initialTranscript: string;
  onDone: (transcript: string, lang: SpokenLang, via: EntryVia) => void;
}) {
  const supported = useRecognitionSupport();
  const [mode, setMode] = useState<Mode>(initialTranscript && inputMode !== "type" ? "heard" : "idle");
  const [finalText, setFinalText] = useState(inputMode !== "type" ? initialTranscript : "");
  const [interim, setInterim] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [demoLang, setDemoLang] = useState<SpokenLang | null>(null);
  /** The demo always starts with sound; this button silences it while the words keep appearing. */
  const [demoMuted, setDemoMuted] = useState(false);
  const [typed, setTyped] = useState(inputMode === "type" ? initialTranscript : "");
  const typeRef = useRef<HTMLTextAreaElement>(null);
  /** Typing is the default where the browser cannot listen. */
  const typing = inputMode === "type" || (inputMode === null && supported === false);

  const recRef = useRef<Recognition | null>(null);
  const finalRef = useRef("");
  const errRef = useRef<Notice>(null);
  const timerRef = useRef<number | null>(null);
  const demoTimer = useRef<number | null>(null);
  const demoWords = useRef<string[]>([]);
  /** The recorded clip of the demo that is playing (public/audio/demo/<id>.mp3). */
  const demoAudio = useRef<HTMLAudioElement | null>(null);
  const micRef = useRef<HTMLDivElement>(null);
  const focusMic = () => window.setTimeout(() => micRef.current?.scrollIntoView({ behavior: "instant", block: "start" }), 30);

  const heardLang = demoLang ?? spokenLang;
  const text = tidy(`${finalText} ${interim}`);
  const wordCount = text ? text.split(" ").length : 0;

  /* --------------------------------------------------------- recognition */

  const finish = useCallback(() => {
    recRef.current = null;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setInterim("");
    const got = tidy(finalRef.current);
    if (got) {
      setFinalText(got);
      setMode("heard");
      setNotice(null);
    } else {
      setMode("idle");
      setNotice(errRef.current ?? "empty");
    }
  }, []);

  const startRec = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    guide.stop();
    const rec = new Ctor();
    rec.lang = spokenLang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    finalRef.current = "";
    errRef.current = null;
    rec.onresult = (e) => {
      let fin = "";
      let int = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        const piece = r[0]?.transcript ?? "";
        if (r.isFinal) fin += ` ${piece}`;
        else int += ` ${piece}`;
      }
      finalRef.current = tidy(fin).slice(0, TRANSCRIPT_MAX);
      setFinalText(finalRef.current);
      setInterim(tidy(int));
      // Some engines never finalise before stop(): keep interim as a fallback.
      if (!tidy(fin) && tidy(int)) finalRef.current = tidy(int).slice(0, TRANSCRIPT_MAX);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed" || e.error === "audio-capture") errRef.current = "denied";
      else if (e.error === "no-speech") errRef.current = "empty";
      else if (e.error !== "aborted") errRef.current = "failed";
    };
    rec.onend = finish;
    try {
      rec.start();
    } catch {
      setNotice("failed");
      return;
    }
    recRef.current = rec;
    setDemoLang(null);
    setFinalText("");
    setInterim("");
    setNotice(null);
    setMode("recording");
    focusMic();
    timerRef.current = window.setTimeout(() => recRef.current?.stop(), MAX_MS);
  }, [finish, guide, spokenLang]);

  const stopRec = useCallback(() => {
    recRef.current?.stop();
  }, []);

  useEffect(
    () => () => {
      recRef.current?.abort();
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if (demoTimer.current) window.clearInterval(demoTimer.current);
      const a = demoAudio.current;
      demoAudio.current = null;
      if (a) {
        a.onended = null;
        a.onerror = null;
        a.pause();
      }
      cancelSpeech();
    },
    [],
  );

  /* ---------------------------------------------------------------- demo */

  /** Silences the demo at once: the recorded clip and any spoken fallback. */
  const stopDemoSound = useCallback(() => {
    const a = demoAudio.current;
    demoAudio.current = null;
    if (a) {
      a.onended = null;
      a.onerror = null;
      a.pause();
      a.removeAttribute("src");
      a.load();
    }
    cancelSpeech();
  }, []);

  const endDemo = useCallback((full: string) => {
    stopDemoSound();
    if (demoTimer.current) window.clearInterval(demoTimer.current);
    demoTimer.current = null;
    setFinalText(full);
    setMode("heard");
  }, [stopDemoSound]);

  const playDemo = (id: DemoId) => {
    const d = DEMOS.find((x) => x.id === id)!;
    recRef.current?.abort();
    guide.stop();
    setNotice(null);
    setDemoLang(d.lang);
    setDemoMuted(false);
    setFinalText("");
    setInterim("");
    setMode("demo");
    focusMic();
    stopDemoSound();
    const words = d.transcript.split(" ");
    demoWords.current = words;
    if (demoTimer.current) window.clearInterval(demoTimer.current);

    /** Words appear at a steady pace (when the clip cannot play and the device voice reads instead). */
    const typeOut = () => {
      let i = 0;
      if (demoTimer.current) window.clearInterval(demoTimer.current);
      demoTimer.current = window.setInterval(() => {
        i++;
        if (i >= words.length) return endDemo(d.transcript);
        setFinalText(words.slice(0, i).join(" "));
      }, 210);
    };

    // A recorded clip, so every language sounds the same on every phone. The words follow the clip.
    // Bump ?v= whenever a clip is re-recorded, so browsers do not keep playing their saved copy.
    const audio = new Audio(`/audio/demo/${d.id}.mp3?v=5`);
    audio.defaultPlaybackRate = audio.playbackRate = SPEECH_SPEED;
    demoAudio.current = audio;
    const fallBack = () => {
      if (demoAudio.current !== audio) return; // already skipped or replaced
      demoAudio.current = null;
      speakIn(d.transcript, d.lang, 1.05 * SPEECH_SPEED);
      typeOut();
    };
    audio.onended = () => {
      if (demoAudio.current === audio) endDemo(d.transcript);
    };
    audio.onerror = fallBack;
    demoTimer.current = window.setInterval(() => {
      if (demoAudio.current !== audio || !audio.duration || !Number.isFinite(audio.duration)) return;
      const shown = Math.min(words.length - 1, Math.floor((audio.currentTime / audio.duration) * words.length));
      setFinalText(words.slice(0, shown).join(" "));
    }, 120);
    audio.play().catch(fallBack);
  };

  const toggleDemoSound = () => {
    const next = !demoMuted;
    setDemoMuted(next);
    if (demoAudio.current) demoAudio.current.muted = next;
    // No clip playing means the device voice is reading: silence it (it cannot be resumed mid-sentence).
    else if (next) cancelSpeech();
  };

  const again = () => {
    stopDemoSound();
    guide.stop();
    setFinalText("");
    setInterim("");
    setDemoLang(null);
    setMode("idle");
    setNotice(null);
  };

  /* ---------------------------------------------------------------- view */

  const noticeText = notice === "denied" ? s.denied : notice === "failed" ? s.failed : notice === "empty" ? s.nothingHeard : null;
  const cannotListen = supported === false;
  const listening = mode === "recording" || mode === "demo";

  const typedText = tidy(typed);
  const typedReady = typedText.length >= TYPED_MIN;
  // Typed text goes straight on: it was read while writing, so there is no "this is what I heard" check.
  const submitTyped = () => {
    if (!typedReady) return;
    guide.stop();
    onDone(typedText.slice(0, TRANSCRIPT_MAX), detectTypedLang(typedText), "typed");
  };
  const chooseInput = (m: "voice" | "type") => {
    if (m === "type" && typing) return;
    guide.stop();
    setNotice(null);
    onInputMode(m);
    if (m === "type") window.setTimeout(() => typeRef.current?.focus(), 60);
  };

  return (
    <div className="flex flex-col items-center gap-6 sm:gap-8">
      {mode === "heard" ? (
        <motion.div
          key="heard"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE_OUT } }}
          className="flex w-full flex-col items-center gap-6"
        >
          {/* After an example, the words are the example seller's, not the visitor's: say so, and offer "Try it yourself". */}
          <StepHeading
            title={demoLang ? s.demoHeardTitle : s.heardTitle}
            speakLabel={s.hearAgain}
            stopLabel={s.stopVoice}
            speaking={guide.speaking}
            onSpeak={() => guide.toggle(demoLang ? s.demoHeardPrompt : s.heardPrompt)}
          />
          <blockquote
            lang={htmlLang(heardLang)}
            dir={isRtlLang(heardLang) ? "rtl" : "ltr"}
            className="w-full rounded-card border border-line bg-card p-6 text-[1.375rem] leading-relaxed text-ink [overflow-wrap:anywhere] sm:p-8 sm:text-[1.5rem]"
          >
            {finalText}
          </blockquote>
          <div className="sticky bottom-0 z-10 -mx-2 flex w-[calc(100%+1rem)] flex-col items-stretch gap-3 bg-sand/95 px-2 py-3 backdrop-blur-sm sm:static sm:mx-0 sm:w-full sm:flex-row sm:justify-center sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <BigButton variant="accent" icon={Check} onClick={() => onDone(finalText, heardLang, "voice")} className="sm:min-w-64">
              {s.useThis}
            </BigButton>
            <BigButton variant="secondary" size="lg" icon={RotateCcw} onClick={again} className="sm:self-center">
              {demoLang ? s.tryYourself : s.sayAgain}
            </BigButton>
          </div>
        </motion.div>
      ) : (
        <>
          {!listening && (
            <BigButton size="lg" variant="secondary" icon={guide.speaking ? Square : Volume2} aria-pressed={guide.speaking} onClick={() => guide.toggle(typing ? s.typeIntro : s.intro)}>
              {guide.speaking ? s.stopVoice : s.hearInstructions}
            </BigButton>
          )}

          {/* Three ways in: speak, type, or chat with the WhatsApp bot. Always visible, so the
              seller can switch at any time. Phones: speak and type side by side, WhatsApp full
              width under them. From 640px: three equal tiles. */}
          {!listening && (
            <div className="flex w-full flex-col gap-2">
              <div role="group" aria-label={`${s.inputSpeak} · ${s.typeInstead} · ${s.viaWhatsApp}`} className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
                <Tile icon={Mic} selected={!typing} onClick={() => chooseInput("voice")} sub={s.inputSpeakSub} className="px-4 sm:px-3.5">
                  {s.inputSpeak}
                </Tile>
                <Tile icon={Keyboard} selected={typing} onClick={() => chooseInput("type")} sub={s.typeInsteadSub} className="px-4 sm:px-3.5">
                  {s.typeInstead}
                </Tile>
                <a
                  href={SANAA_BOT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${s.viaWhatsApp}: ${s.viaWhatsAppSub} (${s.opensWhatsApp})`}
                  className="col-span-2 flex min-h-[4.5rem] items-center gap-3 rounded-2xl border-2 border-line-strong bg-card px-4 py-3 text-start text-ink transition-[background-color,border-color,color] duration-200 hover:border-accent focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] focus-visible:outline-solid sm:col-span-1 sm:px-3.5"
                >
                  <MessageCircle aria-hidden className="size-7 shrink-0 text-ink" strokeWidth={2} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[1.25rem] leading-tight font-medium">{s.viaWhatsApp}</span>
                    <span className="mt-0.5 block text-[0.9375rem] text-ink-muted">{s.viaWhatsAppSub}</span>
                  </span>
                  <ArrowUpRight aria-hidden className="size-5 shrink-0 text-ink-muted rtl:-scale-x-100" />
                </a>
              </div>
              <p className="text-center text-[0.875rem] text-ink-muted">{s.viaWhatsAppNote}</p>
            </div>
          )}

          {typing ? (
            <section aria-labelledby="voice-type-title" className="flex w-full flex-col gap-4 rounded-card border-[1.5px] border-accent/45 bg-card p-5 shadow-card sm:p-6">
              <h2 id="voice-type-title" className="text-center text-[1.75rem] font-semibold leading-tight text-balance sm:text-[2rem]">
                {s.typeTitle}
              </h2>
              <div className="flex flex-col gap-1">
                <label htmlFor="voice-type" className="text-[1.125rem] font-medium text-ink">
                  {s.typeLabel}
                </label>
                <p id="voice-type-hint" className="text-[1rem] text-ink-muted">
                  {s.typeHint}
                </p>
              </div>
              <textarea
                ref={typeRef}
                id="voice-type"
                dir="auto"
                rows={6}
                maxLength={TRANSCRIPT_MAX}
                value={typed}
                placeholder={s.typePlaceholder}
                aria-describedby="voice-type-hint voice-type-count"
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submitTyped();
                }}
                className="min-h-48 w-full resize-y rounded-xl border-2 border-line-strong bg-sand p-4 text-[1.25rem] leading-relaxed text-ink [overflow-wrap:anywhere] placeholder:text-ink-subtle focus-visible:border-accent focus-visible:outline-none"
              />
              <p id="voice-type-count" className="tabular -mt-2 text-end text-[0.9375rem] text-ink-muted">
                {interpolate(s.typeCount, { n: typed.length, max: TRANSCRIPT_MAX })}
              </p>
              <BigButton variant="accent" icon={ArrowRight} iconClassName="rtl:-scale-x-100" disabled={!typedReady} onClick={submitTyped} fullWidth>
                {s.continue}
              </BigButton>
              {!typedReady && typedText.length > 0 && (
                <p role="status" className="text-center text-[1rem] text-ink-muted">
                  {s.typeTooShort}
                </p>
              )}
            </section>
          ) : (
          <>
          {cannotListen ? (
            <div role="status" className="flex w-full flex-col items-center gap-4 rounded-card border border-line bg-card p-6 text-center">
              <MicOff aria-hidden className="size-12 text-ink-muted" />
              <p className="max-w-[32ch] text-[1.25rem] leading-snug">{s.unsupported}</p>
            </div>
          ) : (
            <div ref={micRef} className="flex scroll-mt-[calc(var(--bar-h)+0.5rem)] flex-col items-center gap-5">
              {mode === "demo" && <p className="eyebrow text-accent-ink">{s.playingDemo}</p>}
              <MicButton
                recording={listening}
                onClick={mode === "demo" ? () => endDemo(DEMOS.find((d) => d.lang === demoLang)!.transcript) : mode === "recording" ? stopRec : startRec}
                label={listening ? s.tapToStop : s.tapToSpeak}
              />
              <Waveform active={listening} pulse={wordCount} />
              <p className="text-center text-[1.125rem] text-ink-muted">{listening ? s.listening : s.sayHint}</p>
            </div>
          )}

          {/* Spoken-language picker */}
          {!listening && !cannotListen && (
            <fieldset className="w-full">
              <legend className="mb-2 w-full text-center text-[1.0625rem] font-medium text-ink-muted">{s.speakIn}</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                {LANGS.map((l) => (
                  <Tile key={l.id} lang={l.lang} selected={spokenLang === l.id} onClick={() => onSpokenLang(l.id)} className="min-h-14 min-w-0 justify-center px-2 text-center whitespace-nowrap">
                    {l.label}
                  </Tile>
                ))}
              </div>
            </fieldset>
          )}

          {/* Live transcript */}
          <AnimatePresence initial={false}>
            {listening && (
              <motion.p
                key="live"
                aria-live="polite"
                lang={htmlLang(heardLang)}
                dir={isRtlLang(heardLang) ? "rtl" : "ltr"}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="min-h-[4.5rem] w-full text-center text-[1.5rem] leading-relaxed text-ink [overflow-wrap:anywhere] sm:text-[1.75rem]"
              >
                {finalText}
                {interim && <span className="text-ink-muted"> {interim}</span>}
              </motion.p>
            )}
          </AnimatePresence>

          {mode === "demo" && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <BigButton size="lg" variant="secondary" icon={demoMuted ? Volume2 : VolumeX} aria-pressed={demoMuted} onClick={toggleDemoSound}>
                {demoMuted ? s.demoSoundOn : s.demoMute}
              </BigButton>
              <BigButton size="lg" variant="secondary" icon={FastForward} iconClassName="rtl:-scale-x-100" onClick={() => endDemo(DEMOS.find((d) => d.lang === demoLang)!.transcript)}>
                {s.skip}
              </BigButton>
            </div>
          )}

          {noticeText && !listening && (
            <div role="alert" className="flex w-full flex-col items-center gap-4 rounded-card border-2 border-accent bg-accent-soft p-5 text-center">
              <p className="text-[1.25rem] leading-snug text-ink">{noticeText}</p>
              {notice !== "denied" && (
                <BigButton size="lg" icon={RotateCcw} onClick={startRec}>
                  {s.tryAgain}
                </BigButton>
              )}
            </div>
          )}

          {/* Demo presets */}
          {!listening && (
            <section aria-labelledby="voice-demos" className="w-full">
              <div className="hairline mb-6" />
              <h3 id="voice-demos" className="text-center text-[1.25rem] font-medium">
                {s.demosTitle}
              </h3>
              <p className="mt-1 text-center text-[1rem] text-ink-muted">{s.demosHint}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {DEMOS.map((d) => (
                  <Tile key={d.id} icon={Play} onClick={() => playDemo(d.id)} sub={s.demoWho[d.id]} className="[&_svg]:rtl:-scale-x-100">
                    {s.demo[d.id]}
                  </Tile>
                ))}
              </div>
            </section>
          )}
          </>
          )}
        </>
      )}
    </div>
  );
}
