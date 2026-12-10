"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Mic, Play, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { QuietPanel } from "./QuietPanel";
import { SampleTag } from "@/components/market/Tags";
import { Button } from "@/components/ui/Button";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { useListing } from "@/lib/store/client";
import { LANDING } from "./strings";

/** Rounded to 2 decimals so the server and client serialise the same transform (no hydration mismatch). */
const r2 = (n: number) => Math.round(n * 100) / 100;
const BARS = Array.from({ length: 34 }, (_, i) => r2(0.22 + 0.78 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.55))));
const DEMO_ID = "p-sidr-honey-jar";

type Phase = "idle" | "listening" | "building" | "done";

/** Voice-to-Listing preview: tap play → waveform "listens" → morphs into a mini bilingual listing. */
export function VoicePreview() {
  const s = useStrings(LANDING);
  const { fmtAED, t } = useT();
  const reduced = useReducedMotion();
  const demo = useListing(DEMO_ID);
  const [phase, setPhase] = useState<Phase>("idle");
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((x) => window.clearTimeout(x)), []);

  const play = () => {
    timers.current.forEach((x) => window.clearTimeout(x));
    setPhase("listening");
    const fast = reduced ? 0.4 : 1;
    timers.current = [window.setTimeout(() => setPhase("building"), 2200 * fast), window.setTimeout(() => setPhase("done"), 3100 * fast)];
  };

  const title = demo?.title ?? { en: "Liwa Sidr Honey, 500 g jar", ar: "عسل سدر ليوا، برطمان 500 غ" };
  const price = demo ? `${fmtAED(demo.priceAED)} ${t(`common.per.${demo.priceUnit}`)}` : null;
  const active = phase === "listening";

  return (
    <div className="flex h-full flex-col gap-4 rounded-panel border border-line bg-card p-5 sm:p-6">
      <div>
        <p className="eyebrow text-accent-ink">{s.voiceEyebrow}</p>
        <h3 className="mt-1.5 text-[1.375rem] leading-tight font-medium">{s.voiceTitle}</h3>
        <p className="mt-2 text-[0.9375rem] leading-snug text-ink-muted">{s.voiceBody}</p>
      </div>

      <div className="relative min-h-[9.5rem] rounded-2xl bg-cream-deep p-4" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {phase !== "done" ? (
            <motion.div key="wave" className="flex h-full flex-col gap-3" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={play}
                  disabled={phase !== "idle"}
                  aria-label={s.voicePlay}
                  className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-cream transition-colors hover:bg-accent hover:text-on-accent disabled:opacity-100"
                >
                  {active ? <Mic aria-hidden className="size-5" strokeWidth={1.6} /> : <Play strokeWidth={1.6} aria-hidden className="size-5 translate-x-px rtl:-scale-x-100" />}
                </button>
                <div aria-hidden className="flex h-12 flex-1 items-center gap-[3px] overflow-hidden" dir="ltr">
                  {BARS.map((h, i) => (
                    <motion.span
                      key={i}
                      className={`h-full w-[3px] shrink-0 rounded-full bg-ink transition-opacity ${phase === "idle" ? "opacity-55" : ""}`}
                      initial={false}
                      animate={
                        phase === "listening" && !reduced
                          ? { scaleY: [h * 0.5, h, BARS[(i + 7) % BARS.length], h * 0.6] }
                          : phase === "building"
                            ? { scaleY: 0.06 }
                            : { scaleY: r2(h * 0.75) }
                      }
                      transition={phase === "listening" && !reduced ? { duration: 0.9, repeat: Infinity, delay: (i % 6) * 0.05, ease: "easeInOut" } : { duration: 0.4, ease: EASE_OUT }}
                    />
                  ))}
                </div>
              </div>
              <p className="text-[0.875rem] leading-snug text-ink-muted">
                {phase === "idle" ? s.voicePlay : phase === "listening" ? s.voiceQuote : s.voiceBuilding}
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="card"
              className="flex items-stretch gap-3"
              initial={{ opacity: 0, scale: 0.98, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
            >
              <div className="w-24 shrink-0 overflow-hidden rounded-xl">
                <QuietPanel />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="eyebrow !text-[0.625rem] text-ink-muted">{s.voiceDemoNote}</span>
                  <SampleTag className="!h-5" />
                </div>
                <p lang="en" dir="ltr" className="text-start font-display text-[0.9375rem] leading-tight font-medium">
                  {title.en}
                </p>
                <p lang="ar" dir="rtl" className="text-start text-[0.9375rem] leading-tight font-medium">
                  {title.ar}
                </p>
                {price && <p className="tabular text-[0.8125rem] text-ink-muted">{price}</p>}
                <button type="button" onClick={play} className="link mt-auto inline-flex min-h-11 items-center gap-1.5 self-start text-[0.8125rem]">
                  <RotateCcw aria-hidden className="size-3.5" />
                  {s.voiceReplay}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] font-medium">
        <span lang="ar" dir="rtl" className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-line-strong px-3">
          <Mic aria-hidden className="size-3.5" />
          {s.voiceFlowA}
        </span>
        <ArrowRight aria-hidden className="size-4 text-accent rtl:-scale-x-100" />
        <span lang="en" dir="ltr" className="inline-flex min-h-8 items-center rounded-full border border-line-strong px-3">
          {s.voiceFlowB}
        </span>
      </p>

      <Button href="/voice-sell/" variant="secondary" iconEnd={ArrowRight} iconClassName="rtl:-scale-x-100" className="mt-auto self-start">
        {s.voiceCta}
      </Button>
    </div>
  );
}
