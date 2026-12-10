"use client";

/**
 * Extra-large building blocks used ONLY on /voice-sell (persona: elders,
 * people of determination, non-readers). Main controls ≥ 72px, secondary
 * ≥ 56px, icon + word on everything.
 */

import { motion, useReducedMotion } from "motion/react";
import { Mic, Square, Volume2, VolumeX } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { DURATION, EASE_OUT } from "@/lib/motion";

/* ------------------------------------------------------------ BigButton */

type BigButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: LucideIcon;
  children: ReactNode;
  /** primary = ink → orange on hover · accent = orange (THE one action) · secondary = outline · quiet = text */
  variant?: "primary" | "accent" | "secondary" | "quiet";
  /** xl = 72px (main controls) · lg = 56px (secondary) */
  size?: "xl" | "lg";
  fullWidth?: boolean;
  iconClassName?: string;
};

const BB_VARIANTS = {
  primary: "bg-ink text-cream hover:bg-accent hover:text-on-accent",
  accent: "bg-accent text-on-accent hover:bg-ink hover:text-cream",
  secondary: "border-2 border-ink text-ink hover:border-accent hover:bg-accent-soft",
  quiet: "text-ink underline-offset-4 hover:bg-cream-deep",
} as const;

export function BigButton({ icon: Icon, children, variant = "primary", size = "xl", fullWidth, iconClassName, className, type, ...rest }: BigButtonProps) {
  return (
    <button
      type={type ?? "button"}
      className={cn(
        "inline-flex items-center justify-center gap-3 rounded-full text-center font-medium leading-tight text-balance select-none",
        "transition-[background-color,color,border-color,transform] duration-200 ease-out active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100",
        "focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[var(--ring)] focus-visible:outline-solid",
        size === "xl" ? "min-h-[4.5rem] px-8 py-3 text-[1.25rem]" : "min-h-14 px-6 py-2.5 text-[1.0625rem]",
        BB_VARIANTS[variant],
        fullWidth && "w-full",
        className,
      )}
      {...rest}
    >
      <Icon aria-hidden strokeWidth={2} className={cn(size === "xl" ? "size-7" : "size-6", "shrink-0", iconClassName)} />
      <span>{children}</span>
    </button>
  );
}

/* --------------------------------------------------------------- Tile */

/** Big choice tile (town, language, amount). aria-pressed when `selected` is given. */
export function Tile({
  selected,
  children,
  className,
  icon: Icon,
  sub,
  lang,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { selected?: boolean; children: ReactNode; icon?: LucideIcon; sub?: ReactNode; lang?: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected === undefined ? undefined : selected}
      lang={lang}
      className={cn(
        "flex min-h-[4.5rem] items-center gap-3 rounded-2xl border-2 px-5 py-3 text-start transition-[background-color,border-color,color] duration-200",
        "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] focus-visible:outline-solid",
        selected ? "border-accent bg-accent-soft text-ink" : "border-line-strong bg-card text-ink hover:border-accent",
        className,
      )}
      {...rest}
    >
      {Icon && <Icon aria-hidden className={cn("size-7 shrink-0", selected ? "text-accent-ink" : "text-ink")} strokeWidth={2} />}
      <span className="min-w-0 flex-1">
        <span className="block text-[1.25rem] font-medium leading-tight">{children}</span>
        {sub && <span className="mt-0.5 block text-[0.9375rem] text-ink-muted">{sub}</span>}
      </span>
    </button>
  );
}

/* ---------------------------------------------------------- StepHeading */

/** One clear heading per step + a big "hear again" button. */
export function StepHeading({ title, onSpeak, speaking, speakLabel, stopLabel, children }: { title: string; onSpeak?: () => void; speaking?: boolean; speakLabel: string; stopLabel: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <h2 tabIndex={-1} data-step-heading className="text-[2rem] font-semibold leading-tight text-balance outline-none sm:text-[2.5rem]">
        {title}
      </h2>
      {children}
      {onSpeak && (
        <BigButton size="lg" variant="secondary" icon={speaking ? Square : Volume2} onClick={onSpeak} aria-pressed={speaking}>
          {speaking ? stopLabel : speakLabel}
        </BigButton>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ GuideToggle */

export function GuideToggle({ on, onToggle, onLabel, offLabel }: { on: boolean; onToggle: () => void; onLabel: string; offLabel: string }) {
  const Icon = on ? Volume2 : VolumeX;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-14 items-center gap-2.5 rounded-full border-2 px-5 text-[1.0625rem] font-medium transition-colors",
        "focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] focus-visible:outline-solid",
        on ? "border-ink bg-ink text-cream" : "border-line-strong bg-card text-ink",
      )}
    >
      <Icon aria-hidden className="size-6" />
      {on ? onLabel : offLabel}
    </button>
  );
}

/* --------------------------------------------------------------- Waveform */

const BARS = 28;
const SHAPE = Array.from({ length: BARS }, (_, i) => {
  const v = Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.55)) * 0.7 + Math.abs(Math.sin(i * 0.37)) * 0.3;
  return 0.2 + v * 0.8;
});

/** Animated speech waveform. `pulse` changes (e.g. word count) make the bars jump. */
export function Waveform({ active, pulse = 0, className }: { active: boolean; pulse?: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <div aria-hidden className={cn("flex h-16 items-center justify-center gap-[3px]", className)}>
      {SHAPE.map((h, i) => {
        const jump = active && pulse % 2 === i % 2 ? 1 : 0.8;
        return (
          <motion.span
            key={i}
            className={cn("block w-[5px] origin-center rounded-full", active ? "bg-accent" : "bg-line-strong")}
            style={{ height: "100%" }}
            initial={false}
            animate={
              active && !reduced
                ? { scaleY: [h * 0.35, h * jump, h * 0.5, Math.min(1, h * 1.1), h * 0.35] }
                : { scaleY: active ? h : h * 0.25 }
            }
            transition={active && !reduced ? { duration: 0.9 + (i % 5) * 0.13, repeat: Infinity, ease: "easeInOut", delay: (i % 7) * 0.05 } : { duration: DURATION.base, ease: EASE_OUT }}
          />
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------- MicButton */

export function MicButton({ recording, onClick, label, disabled }: { recording: boolean; onClick: () => void; label: string; disabled?: boolean }) {
  const reduced = useReducedMotion();
  const Icon = recording ? Square : Mic;
  return (
    <div className="relative grid size-[12rem] place-items-center sm:size-[13rem]">
      {/* Pulsing rings */}
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          aria-hidden
          className={cn("absolute inset-0 rounded-full border-2", recording ? "border-accent" : "border-ink/25")}
          initial={false}
          animate={
            reduced
              ? { opacity: recording ? 0.6 - i * 0.2 : 0.35 - i * 0.1, scale: 1 + i * 0.08 }
              : recording
                ? { scale: [1, 1.32 + i * 0.06], opacity: [0.7, 0] }
                : { scale: [1, 1.12 + i * 0.05], opacity: [0.35, 0] }
          }
          transition={reduced ? { duration: 0 } : { duration: recording ? 1.6 : 2.8, repeat: Infinity, ease: "easeOut", delay: i * (recording ? 0.5 : 0.9) }}
        />
      ))}
      <motion.button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-pressed={recording}
        whileTap={{ scale: 0.96 }}
        className={cn(
          "relative z-10 flex size-[10.5rem] flex-col items-center justify-center gap-2 rounded-full shadow-lift sm:size-[11.5rem]",
          "transition-colors duration-200 disabled:opacity-45",
          "focus-visible:outline-[4px] focus-visible:outline-offset-4 focus-visible:outline-[var(--ring)] focus-visible:outline-solid",
          recording ? "bg-accent text-on-accent" : "bg-ink text-cream hover:bg-accent hover:text-on-accent",
        )}
      >
        <Icon aria-hidden className={recording ? "size-12" : "size-16"} strokeWidth={recording ? 2.4 : 1.8} fill={recording ? "currentColor" : "none"} />
        <span className="max-w-[8.5rem] text-[1.125rem] font-semibold leading-tight">{label}</span>
      </motion.button>
    </div>
  );
}
