"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BRAND, SanaaMark } from "@/components/SanaaLogo";
import { useT } from "@/lib/i18n";
import { finishIntro, useIntroPhase } from "@/lib/intro";

/**
 * Opening animation — once per session (sessionStorage), never under
 * prefers-reduced-motion (the inline head script decides before paint by
 * setting html[data-intro="play"]).
 *
 * Calm by design (it plays in front of an audience): nothing rushes at the
 * viewer. The logo turns, the brand introduces itself, then a round window
 * opens from the logo and the site is seen through it.
 *
 *   0       cream screen; the mark fades in while making one slow turn around
 *           its vertical axis; the wordmark, Arabic name and a one-line
 *           introduction settle in beneath it
 *   2500ms  "open": the text fades, a round window grows out of the logo
 *           (thin orange rim) and the page — already staggering its content
 *           in — is seen through it; the mark eases back and fades
 *   3900ms  overlay removed
 *
 * Timer-driven CSS transitions (no rAF loop), hard-capped, so a throttled or
 * background tab can never hang on it. Click, tap or any key skips.
 * Server render is null → no hydration mismatch; the static body::before
 * cover hides the app until the overlay paints.
 */
export function IntroReveal() {
  // Decided once on mount: the overlay outlives the shared "playing" phase,
  // because the page starts its own entrance while the window is still opening.
  // `holding` keeps it mounted after the phase flips to "done". The phase comes
  // through useSyncExternalStore ("done" on the server), so hydration matches.
  const phase = useIntroPhase();
  const [holding, setHolding] = useState(false);
  const [gone, setGone] = useState(false);
  const hold = useCallback(() => setHolding(true), []);
  const leave = useCallback(() => setGone(true), []);
  if (gone || (phase !== "playing" && !holding)) return null;
  return <IntroOverlay onMount={hold} onGone={leave} />;
}

type Stage = "pre" | "in" | "open";

const T_IN = 40;
const T_OPEN = 2500;
const T_END = 3900;
const T_CAP = 4600;

const EASE = "cubic-bezier(0.65, 0, 0.25, 1)";
const SETTLE = "cubic-bezier(0.16, 1, 0.3, 1)";

function IntroOverlay({ onMount, onGone }: { onMount: () => void; onGone: () => void }) {
  const { locale } = useT();
  const [stage, setStage] = useState<Stage>("pre");
  const released = useRef(false);

  /** Let the page begin its own entrance (idempotent). */
  const release = useCallback(() => {
    if (released.current) return;
    released.current = true;
    finishIntro();
  }, []);

  const end = useCallback(() => {
    release();
    onGone();
  }, [release, onGone]);

  // The overlay is painted: drop the static pre-hydration cover.
  useLayoutEffect(() => {
    document.documentElement.dataset.intro = "running";
    onMount();
  }, [onMount]);

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setStage("in"), T_IN),
      window.setTimeout(() => {
        setStage("open");
        release();
      }, T_OPEN),
      window.setTimeout(end, T_END),
      window.setTimeout(end, T_CAP),
    ];
    const skip = () => end();
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, [end, release]);

  const open = stage === "open";
  const shown = stage !== "pre";
  const ar = locale === "ar";
  const tagline = ar ? "سوق الظفرة المحلي — من أهلها مباشرة" : "The local marketplace of Al Dhafra";

  return (
    <div data-intro-stage={stage} aria-hidden className="pointer-events-auto fixed inset-0 z-[100] cursor-pointer overflow-hidden">
      {/* The window: a transparent disc whose huge cream shadow is the curtain.
          It grows from the logo, so the site is revealed through the logo's place. */}
      <div
        className="absolute rounded-full"
        style={{
          left: "50%",
          top: "44%",
          width: open ? "260vmax" : "0px",
          height: open ? "260vmax" : "0px",
          transform: "translate(-50%, -50%)",
          boxShadow: "0 0 0 300vmax var(--sand)",
          border: "2px solid var(--terracotta)",
          transition: open ? `width 1400ms ${EASE}, height 1400ms ${EASE}` : "none",
        }}
      />
      {/* Solid cream until the window starts; removed in one step (never a see-through wash). */}
      {!open && <div className="absolute inset-0 bg-sand" />}

      <div className="absolute inset-x-0 flex flex-col items-center px-6" style={{ top: "44%", transform: "translateY(-64px)" }}>
        {/* The mark: one slow turn around its vertical axis, then it eases back and fades. */}
        <div style={{ perspective: "900px" }}>
          <div
            className="text-ink will-change-transform"
            style={{
              transform: open ? "rotateY(360deg) scale(0.9)" : shown ? "rotateY(360deg) scale(1)" : "rotateY(0deg) scale(0.92)",
              opacity: open ? 0 : shown ? 1 : 0,
              transition: open
                ? `transform 700ms ${EASE}, opacity 520ms ease-out`
                : `transform 2000ms ${EASE}, opacity 700ms ease-out`,
            }}
          >
            <SanaaMark size={128} />
          </div>
        </div>

        <div
          className="mt-8 flex flex-col items-center gap-2.5 text-center"
          style={{ opacity: open ? 0 : 1, transform: open ? "translateY(6px)" : "none", transition: "opacity 360ms ease-out, transform 360ms ease-out" }}
        >
          <p
            lang="en"
            dir="ltr"
            className="font-display text-lg font-medium text-ink uppercase sm:text-[1.375rem]"
            style={{
              opacity: shown ? 1 : 0,
              letterSpacing: shown ? "0.18em" : "0.34em",
              transition: `opacity 800ms ease-out 500ms, letter-spacing 1400ms ${SETTLE} 500ms`,
            }}
          >
            {BRAND.wordmark}
          </p>
          <p lang="ar" dir="rtl" className="text-lg font-medium text-ink-muted" style={{ opacity: shown ? 1 : 0, transition: "opacity 800ms ease-out 900ms" }}>
            {BRAND.ar}
          </p>
          <span
            className="mt-2 block h-px bg-accent"
            style={{ width: shown ? "56px" : "0px", transition: `width 900ms ${SETTLE} 1200ms` }}
          />
          <p
            lang={ar ? "ar" : "en"}
            dir={ar ? "rtl" : "ltr"}
            className="mt-1 text-[0.9375rem] text-ink-muted"
            style={{
              opacity: shown ? 1 : 0,
              transform: shown ? "none" : "translateY(6px)",
              transition: `opacity 800ms ease-out 1400ms, transform 900ms ${SETTLE} 1400ms`,
            }}
          >
            {tagline}
          </p>
        </div>
      </div>
      <span className="sr-only">{ar ? BRAND.ar : BRAND.en}</span>
    </div>
  );
}
