"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Compass, Mic } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { SanaaMark } from "@/components/SanaaLogo";
import { useShell } from "@/components/shell/ShellContext";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { useIntroPhase } from "@/lib/intro";
import { EASE_OUT } from "@/lib/motion";

/** Once per browser session: set as soon as the card has been shown. */
const SESSION_KEY = "sanaa.welcomePrompt";
/** Wait after the intro has finished (or after mount when no intro plays). */
const AFTER_INTRO_MS = 3000;
const AFTER_MOUNT_MIN_MS = 4000;
/** Below this width the card is a full-width bar at the bottom. */
const NARROW_PX = 640;

/** Always shown in both languages, whatever the current locale. */
const TEXT = {
  name: { en: "Sanaa", ar: "صناعة" },
  question: {
    en: "Welcome to Sanaa Al Dhafra — what would you like to do?",
    ar: "أهلاً بك في صناعة الظفرة — ماذا تريد أن تفعل؟",
  },
  sell: { en: "I want to sell or host", ar: "أريد أن أبيع أو أستضيف" },
  visit: { en: "I'm visiting", ar: "أنا زائر" },
  dismiss: { en: "Just looking", ar: "أتصفّح فقط" },
} as const;

type Pair = { en: string; ar: string };

/**
 * Elements marked `data-welcome-avoid` (hero headline, hero buttons) must
 * never sit under the card. The card's footprint is estimated (not measured)
 * so showing/hiding it cannot feed back into the check.
 */
function heroIsClear(): boolean {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const narrow = vw < NARROW_PX;
  const zone = narrow
    ? { top: vh - 22 * rem, bottom: vh, left: 0, right: vw }
    : { top: vh - (vw < 1024 ? 16 : 10) * rem, bottom: vh, left: 0, right: vw };
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-welcome-avoid]"))) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    if (r.bottom > zone.top && r.top < zone.bottom && r.right > zone.left && r.left < zone.right) return false;
  }
  return true;
}

/**
 * Sanaa's welcome on "/" only: a small non-modal card that asks, in Arabic
 * and English at once, whether the visitor wants to sell/host or is visiting.
 *
 * - Appears a few seconds after the intro (or ~4s after mount when no intro).
 * - No backdrop, no scroll lock, never takes focus; Escape closes it.
 * - Stays tucked away while it would cover the hero headline or hero buttons
 *   (e.g. at the top of the page on phones) and while Ask Sanaa is open.
 * - Shown once per browser session (sessionStorage).
 */
export function WelcomePrompt() {
  const { locale } = useT();
  const { askOpen } = useShell();
  const intro = useIntroPhase();
  const reduced = useReducedMotion();
  const titleId = useId();
  const card = useRef<HTMLDivElement>(null);
  const mountedAt = useRef(0);

  const [status, setStatus] = useState<"waiting" | "ready" | "closed">("waiting");
  const [clear, setClear] = useState(false);

  // Already seen this session → never again.
  useEffect(() => {
    mountedAt.current = Date.now();
    try {
      if (sessionStorage.getItem(SESSION_KEY)) setStatus("closed");
    } catch {
      /* storage blocked: still show once for this page view */
    }
  }, []);

  // Timer: starts once the intro is done.
  useEffect(() => {
    if (status !== "waiting" || intro !== "done") return;
    const since = Date.now() - mountedAt.current;
    const wait = Math.max(AFTER_INTRO_MS, AFTER_MOUNT_MIN_MS - since);
    const t = window.setTimeout(() => setStatus("ready"), wait);
    return () => window.clearTimeout(t);
  }, [status, intro]);

  // Keep the hero headline and buttons uncovered.
  useEffect(() => {
    if (status !== "ready") return;
    let raf = 0;
    const check = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setClear(heroIsClear()));
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [status]);

  const visible = status === "ready" && clear && !askOpen;

  // Count it as "shown" for this session the first time it appears.
  useEffect(() => {
    if (!visible) return;
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
  }, [visible]);

  const close = useCallback(() => {
    // If focus was inside the card, hand it back to the page instead of losing it.
    if (card.current?.contains(document.activeElement)) {
      document.getElementById("main")?.focus({ preventScroll: true });
    }
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      /* ignore */
    }
    setStatus("closed");
  }, []);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [visible, close]);

  // Current language first, the other one beneath it.
  const order: Array<"en" | "ar"> = locale === "ar" ? ["ar", "en"] : ["en", "ar"];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="welcome"
          ref={card}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_OUT } }}
          exit={reduced ? { opacity: 0, transition: { duration: 0.15 } } : { opacity: 0, y: 16, transition: { duration: 0.2 } }}
          className={cn(
            "fixed z-[41] rounded-panel border-[1.5px] border-accent/45 bg-card text-ink shadow-float",
            "inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] p-4",
            "sm:inset-x-0 sm:bottom-5 sm:mx-auto sm:w-[min(60rem,calc(100%-2.5rem))] sm:px-5 sm:py-4",
            "lg:flex lg:items-center lg:gap-5",
          )}
        >
          <div className="min-w-0 lg:flex-1">
          <div className="flex items-center gap-3">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-[var(--on-brand)]">
              <SanaaMark size={24} />
            </span>
            <p className="min-w-0 flex-1 text-[0.8125rem] leading-tight font-medium text-ink-muted">
              <span lang="en" dir="ltr">
                {TEXT.name.en}
              </span>
              <span aria-hidden className="mx-1.5 text-line-strong">
                ·
              </span>
              <span lang="ar" dir="rtl">
                {TEXT.name.ar}
              </span>
            </p>
            <button
              type="button"
              onClick={close}
              className="-me-2 inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-[0.8125rem] font-medium text-ink-muted underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              <BiLine pair={TEXT.dismiss} order={order} inline />
            </button>
          </div>

          <div id={titleId} className="mt-3 flex flex-col gap-1">
            {order.map((lang, i) => (
              <p key={lang} className={cn("text-start leading-snug", i === 0 ? "text-[1.0625rem] font-medium text-ink" : "text-[0.9375rem] text-ink-muted")}>
                <span lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
                  {TEXT.question[lang]}
                </span>
              </p>
            ))}
          </div>

          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5 lg:mt-0 lg:w-[27rem] lg:shrink-0">
            <Choice href="/voice-sell/" icon={Mic} pair={TEXT.sell} order={order} primary onPick={close} />
            <Choice href="/plan/" icon={Compass} pair={TEXT.visit} order={order} onPick={close} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Two languages in one label; each part keeps its own direction. */
function BiLine({ pair, order, inline = false }: { pair: Pair; order: Array<"en" | "ar">; inline?: boolean }) {
  if (inline) {
    return (
      <>
        <span lang={order[0]} dir={order[0] === "ar" ? "rtl" : "ltr"}>
          {pair[order[0]]}
        </span>
        <span aria-hidden className="mx-1">
          /
        </span>
        <span lang={order[1]} dir={order[1] === "ar" ? "rtl" : "ltr"}>
          {pair[order[1]]}
        </span>
      </>
    );
  }
  return (
    <span className="flex min-w-0 flex-col text-start">
      {order.map((lang, i) => (
        <span key={lang} className={cn("block", i === 0 ? "text-[0.9375rem] font-medium" : "text-[0.875rem] opacity-80")}>
          <span lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
            {pair[lang]}
          </span>
        </span>
      ))}
    </span>
  );
}

function Choice({
  href,
  icon: Icon,
  pair,
  order,
  primary = false,
  onPick,
}: {
  href: string;
  icon: LucideIcon;
  pair: Pair;
  order: Array<"en" | "ar">;
  primary?: boolean;
  onPick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onPick}
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-card px-3.5 py-2.5 leading-snug transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.98]",
        primary
          ? "bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)]"
          : "border border-line-strong bg-card text-ink hover:border-accent hover:text-accent-ink",
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0 max-sm:hidden" strokeWidth={1.9} />
      <BiLine pair={pair} order={order} />
    </Link>
  );
}
