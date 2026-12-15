"use client";

import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Compass, Mic, ShoppingBag, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { SanaaMark } from "@/components/SanaaLogo";
import { useShell } from "@/components/shell/ShellContext";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { useIntroPhase } from "@/lib/intro";
import { EASE_OUT } from "@/lib/motion";

/** Fired by the header logo: show the welcome again, right now. */
export const WELCOME_EVENT = "sanaa:welcome";
/** Wait after the intro has finished (or after mount when no intro plays). */
const AFTER_INTRO_MS = 1200;
const AFTER_MOUNT_MIN_MS = 1800;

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
  // Phone popup
  phoneQuestion: { en: "Are you buying or selling?", ar: "هل تريد الشراء أم البيع؟" },
  phoneHello: { en: "Welcome to Sanaa Al Dhafra", ar: "أهلاً بك في صناعة الظفرة" },
  buy: { en: "I want to buy", ar: "أريد أن أشتري" },
  buyHint: { en: "Browse local products and experiences", ar: "تصفّح المنتجات والتجارب المحلية" },
  sellShort: { en: "I want to sell", ar: "أريد أن أبيع" },
  sellHint: { en: "List by voice or by typing", ar: "أضف عرضك بالصوت أو بالكتابة" },
  trip: { en: "Plan a trip instead", ar: "أو خطّط لرحلة" },
} as const;

/** Phones get the big popup; wider screens keep the slim bar. */
const PHONE_QUERY = "(max-width: 767.98px)";
const subscribePhone = (cb: () => void) => {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

type Pair = { en: string; ar: string };

/**
 * Sanaa's welcome on "/" only: a small non-modal card that asks, in Arabic
 * and English at once, whether the visitor wants to sell/host or is visiting.
 *
 * - Appears a few seconds after the intro (or ~4s after mount when no intro).
 * - No backdrop, no scroll lock, never takes focus; Escape closes it.
 * - Hidden while Ask Sanaa is open.
 * - Shown on every home-page load, and again when the header logo is clicked.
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
  const phone = useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE_QUERY).matches, () => false);


  // Shown on every visit to the home page (each load or navigation mounts this
  // afresh), and again whenever the header logo is clicked while already here.
  useEffect(() => {
    mountedAt.current = Date.now();
    const reopen = () => setStatus("ready");
    window.addEventListener(WELCOME_EVENT, reopen);
    return () => window.removeEventListener(WELCOME_EVENT, reopen);
  }, []);

  // Timer: starts once the intro is done.
  useEffect(() => {
    if (status !== "waiting" || intro !== "done") return;
    const since = Date.now() - mountedAt.current;
    const wait = Math.max(AFTER_INTRO_MS, AFTER_MOUNT_MIN_MS - since);
    const t = window.setTimeout(() => setStatus("ready"), wait);
    return () => window.clearTimeout(t);
  }, [status, intro]);

  const visible = status === "ready" && !askOpen;

  const close = useCallback(() => {
    // If focus was inside the card, hand it back to the page instead of losing it.
    if (card.current?.contains(document.activeElement)) {
      document.getElementById("main")?.focus({ preventScroll: true });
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

  if (phone) {
    return (
      <AnimatePresence>
        {visible && (
          <motion.div
            key="welcome-phone"
            className="fixed inset-0 z-[70] flex items-end justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            <div aria-hidden className="absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={close} />
            <motion.div
              ref={card}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              initial={reduced ? { opacity: 0 } : { y: "100%" }}
              animate={reduced ? { opacity: 1 } : { y: 0, transition: { type: "spring", stiffness: 320, damping: 32 } }}
              exit={reduced ? { opacity: 0 } : { y: "100%", transition: { duration: 0.22 } }}
              className="relative w-full max-w-md rounded-[1.75rem] border-[1.5px] border-accent/45 bg-card p-5 pt-3 text-ink shadow-float"
            >
              <span aria-hidden className="mx-auto mb-3 block h-1.5 w-11 rounded-full bg-line-strong/60" />
              <button
                type="button"
                onClick={close}
                aria-label={`${TEXT.dismiss.en} / ${TEXT.dismiss.ar}`}
                className="absolute end-3 top-3 grid size-11 place-items-center rounded-full text-ink-muted transition-colors hover:bg-sand-deep hover:text-ink"
              >
                <X aria-hidden className="size-5" />
              </button>
              <div className="flex flex-col items-center text-center">
                <span aria-hidden className="grid size-16 place-items-center rounded-full bg-[var(--brand)] text-[var(--on-brand)]">
                  <SanaaMark size={36} />
                </span>
                <p className="mt-3 text-[0.8125rem] font-medium text-ink-muted">
                  <span lang={order[0]} dir={order[0] === "ar" ? "rtl" : "ltr"}>
                    {TEXT.phoneHello[order[0]]}
                  </span>
                </p>
                <div id={titleId} className="mt-1 flex flex-col gap-1">
                  <p lang={order[0]} dir={order[0] === "ar" ? "rtl" : "ltr"} className="font-display text-[1.625rem] leading-tight font-semibold">
                    {TEXT.phoneQuestion[order[0]]}
                  </p>
                  <p lang={order[1]} dir={order[1] === "ar" ? "rtl" : "ltr"} className="text-[1.125rem] leading-snug text-ink-muted">
                    {TEXT.phoneQuestion[order[1]]}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex flex-col gap-3">
                <BigChoice href="/marketplace/" icon={ShoppingBag} pair={TEXT.buy} hint={TEXT.buyHint} order={order} onPick={close} />
                <BigChoice href="/voice-sell/" icon={Mic} pair={TEXT.sellShort} hint={TEXT.sellHint} order={order} primary onPick={close} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <Link
                  href="/plan/"
                  onClick={close}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-[0.9375rem] font-medium text-accent-ink underline-offset-4 hover:underline"
                >
                  <Compass aria-hidden className="size-[1.125rem]" />
                  <span lang={order[0]} dir={order[0] === "ar" ? "rtl" : "ltr"}>
                    {TEXT.trip[order[0]]}
                  </span>
                </Link>
                <button type="button" onClick={close} className="inline-flex min-h-11 items-center rounded-full px-2 text-[0.9375rem] font-medium text-ink-muted underline-offset-4 hover:underline">
                  <span lang={order[0]} dir={order[0] === "ar" ? "rtl" : "ltr"}>
                    {TEXT.dismiss[order[0]]}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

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

/** Phone popup tile: big icon, both languages, one-line hint. */
function BigChoice({
  href,
  icon: Icon,
  pair,
  hint,
  order,
  primary = false,
  onPick,
}: {
  href: string;
  icon: LucideIcon;
  pair: Pair;
  hint: Pair;
  order: Array<"en" | "ar">;
  primary?: boolean;
  onPick: () => void;
}) {
  const first = order[0];
  const second = order[1];
  return (
    <Link
      href={href}
      onClick={onPick}
      className={cn(
        "flex min-h-[5.5rem] items-center gap-4 rounded-[1.25rem] px-4 py-3.5 text-start transition-transform duration-200 active:scale-[0.98]",
        primary ? "bg-[var(--brand)] text-[var(--on-brand)]" : "border-[1.5px] border-accent/55 bg-accent-soft text-ink",
      )}
    >
      <span
        aria-hidden
        className={cn("grid size-14 shrink-0 place-items-center rounded-full", primary ? "bg-white/15" : "bg-[var(--brand)] text-[var(--on-brand)]")}
      >
        <Icon className="size-7" strokeWidth={1.9} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span lang={first} dir={first === "ar" ? "rtl" : "ltr"} className="text-[1.25rem] leading-tight font-semibold">
            {pair[first]}
          </span>
          <span lang={second} dir={second === "ar" ? "rtl" : "ltr"} className="text-[1rem] leading-tight opacity-80">
            {pair[second]}
          </span>
        </span>
        <span lang={first} dir={first === "ar" ? "rtl" : "ltr"} className="mt-1 text-[0.875rem] leading-snug opacity-80">
          {hint[first]}
        </span>
      </span>
    </Link>
  );
}
