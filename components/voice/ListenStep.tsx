"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, FastForward, Keyboard, MicOff, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { getRecognitionCtor, speakIn, useRecognitionSupport } from "./browser";
import type { Recognition } from "./browser";
import { htmlLang, isRtlLang, TRANSCRIPT_MAX } from "./contract";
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

export function ListenStep({
  s,
  guide,
  spokenLang,
  onSpokenLang,
  initialTranscript,
  onDone,
}: {
  s: VoiceStrings;
  guide: Guide;
  spokenLang: SpokenLang;
  onSpokenLang: (l: SpokenLang) => void;
  initialTranscript: string;
  onDone: (transcript: string, lang: SpokenLang) => void;
}) {
  const supported = useRecognitionSupport();
  const [mode, setMode] = useState<Mode>(initialTranscript ? "heard" : "idle");
  const [finalText, setFinalText] = useState(initialTranscript);
  const [interim, setInterim] = useState("");
  const [notice, setNotice] = useState<Notice>(null);
  const [demoLang, setDemoLang] = useState<SpokenLang | null>(null);
  const [typed, setTyped] = useState("");

  const recRef = useRef<Recognition | null>(null);
  const finalRef = useRef("");
  const errRef = useRef<Notice>(null);
  const timerRef = useRef<number | null>(null);
  const demoTimer = useRef<number | null>(null);
  const demoWords = useRef<string[]>([]);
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
    },
    [],
  );

  /* ---------------------------------------------------------------- demo */

  const endDemo = useCallback((full: string) => {
    if (demoTimer.current) window.clearInterval(demoTimer.current);
    demoTimer.current = null;
    setFinalText(full);
    setMode("heard");
  }, []);

  const playDemo = (id: DemoId) => {
    const d = DEMOS.find((x) => x.id === id)!;
    recRef.current?.abort();
    guide.stop();
    setNotice(null);
    setDemoLang(d.lang);
    setFinalText("");
    setInterim("");
    setMode("demo");
    focusMic();
    if (guide.on) speakIn(d.transcript, d.lang, 1.05);
    const words = d.transcript.split(" ");
    demoWords.current = words;
    let i = 0;
    if (demoTimer.current) window.clearInterval(demoTimer.current);
    demoTimer.current = window.setInterval(() => {
      i++;
      if (i >= words.length) return endDemo(d.transcript);
      setFinalText(words.slice(0, i).join(" "));
    }, 210);
  };

  const again = () => {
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

  return (
    <div className="flex flex-col items-center gap-6 sm:gap-8">
      {mode === "heard" ? (
        <motion.div
          key="heard"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE_OUT } }}
          className="flex w-full flex-col items-center gap-6"
        >
          <StepHeading title={s.heardTitle} speakLabel={s.hearAgain} stopLabel={s.stopVoice} speaking={guide.speaking} onSpeak={() => guide.toggle(s.heardPrompt)} />
          <blockquote
            lang={htmlLang(heardLang)}
            dir={isRtlLang(heardLang) ? "rtl" : "ltr"}
            className="w-full rounded-card border border-line bg-card p-6 text-[1.375rem] leading-relaxed text-ink [overflow-wrap:anywhere] sm:p-8 sm:text-[1.5rem]"
          >
            {finalText}
          </blockquote>
          <div className="sticky bottom-0 z-10 -mx-2 flex w-[calc(100%+1rem)] flex-col items-stretch gap-3 bg-sand/95 px-2 py-3 backdrop-blur-sm sm:static sm:mx-0 sm:w-full sm:flex-row sm:justify-center sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <BigButton variant="accent" icon={Check} onClick={() => onDone(finalText, heardLang)} className="sm:min-w-64">
              {s.useThis}
            </BigButton>
            <BigButton variant="secondary" size="lg" icon={RotateCcw} onClick={again} className="sm:self-center">
              {s.sayAgain}
            </BigButton>
          </div>
        </motion.div>
      ) : (
        <>
          {!listening && (
            <BigButton size="lg" variant="secondary" icon={guide.speaking ? Square : Volume2} aria-pressed={guide.speaking} onClick={() => guide.toggle(s.intro)}>
              {guide.speaking ? s.stopVoice : s.hearInstructions}
            </BigButton>
          )}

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
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {LANGS.map((l) => (
                  <Tile key={l.id} lang={l.lang} selected={spokenLang === l.id} onClick={() => onSpokenLang(l.id)} className="min-h-14 justify-center px-2 text-center">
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
            <BigButton size="lg" variant="secondary" icon={FastForward} iconClassName="rtl:-scale-x-100" onClick={() => endDemo(DEMOS.find((d) => d.lang === demoLang)!.transcript)}>
              {s.skip}
            </BigButton>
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

          {/* Typing is allowed, never required */}
          {!listening && (cannotListen || notice) && (
            <details className="group w-full rounded-card border border-line bg-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-center gap-2.5 px-5 text-[1.0625rem] font-medium [&::-webkit-details-marker]:hidden">
                <Keyboard aria-hidden className="size-6" />
                {s.typeInstead}
                <ChevronDown aria-hidden className="size-5 transition-transform group-open:rotate-180" />
              </summary>
              <div className="flex flex-col gap-3 px-5 pb-5">
                <label htmlFor="voice-type" className="text-[1rem] text-ink-muted">
                  {s.typeLabel}
                </label>
                <textarea
                  id="voice-type"
                  rows={4}
                  maxLength={TRANSCRIPT_MAX}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  className="w-full rounded-xl border-2 border-line-strong bg-sand p-4 text-[1.25rem] leading-relaxed focus-visible:border-accent focus-visible:outline-none"
                />
                <BigButton size="lg" icon={Check} disabled={tidy(typed).length < 3} onClick={() => onDone(tidy(typed), spokenLang)} className={cn("self-center")}>
                  {s.typeUse}
                </BigButton>
              </div>
            </details>
          )}
        </>
      )}
    </div>
  );
}
