"use client";

import { AudioLines, Square, Volume2 } from "lucide-react";
import { useId } from "react";
import type { MouseEvent } from "react";
import { cn } from "@/lib/cn";
import type { Bilingual } from "@/lib/i18n";
import { useT } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { useSpeech } from "@/lib/speech";

export type SpeakButtonProps = {
  /** What to read. A { en, ar } pair is read in the current language. */
  text: string | Bilingual;
  /** Accessible/visible label override (default "Listen"). */
  label?: string;
  /**
   * md   — pill with icon + "Listen" (default)
   * icon — 44px round icon button (aria-label + title)
   */
  size?: "md" | "icon";
  /** Use on dark surfaces. */
  tone?: "light" | "dark";
  className?: string;
};

/**
 * Read-aloud trigger. Renders NOTHING unless the Read-Aloud comfort switch is
 * on and the browser supports speechSynthesis — so it is safe to drop on every
 * card and step. Toggles between speak and stop.
 */
export function SpeakButton({ text, label, size = "md", tone = "light", className }: SpeakButtonProps) {
  const { readAloud, locale } = usePrefs();
  const { t } = useT();
  const { supported, speakingId, speak, cancel } = useSpeech();
  const id = useId();

  if (!readAloud || !supported) return null;

  const speakingThis = speakingId === id;
  const content = typeof text === "string" ? text : text[locale];
  const name = speakingThis ? t("common.stopListening") : (label ?? t("common.listen"));
  const Icon = speakingThis ? Square : Volume2;

  const onClick = (e: MouseEvent) => {
    e.stopPropagation();
    if (speakingThis) cancel();
    else speak(content, locale, id);
  };

  const toneCls =
    tone === "dark"
      ? "border-white/15 text-glass-fg hover:bg-glass-hover"
      : speakingThis
        ? "border-terracotta bg-terracotta-soft text-ink"
        : "border-line text-ink hover:bg-sand-deep";

  if (size === "icon") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={name}
        aria-pressed={speakingThis}
        title={name}
        className={cn("relative grid size-11 shrink-0 place-items-center rounded-full border transition-colors", toneCls, className)}
      >
        {speakingThis ? <AudioLines aria-hidden className="size-5 animate-pulse text-terracotta" /> : <Icon aria-hidden className="size-5" />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={speakingThis}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-[0.9375rem] font-medium transition-colors",
        toneCls,
        className,
      )}
    >
      {speakingThis ? <AudioLines aria-hidden className="size-5 animate-pulse text-terracotta" /> : <Icon aria-hidden className="size-5" />}
      <span>{speakingThis ? t("common.speaking") : name}</span>
    </button>
  );
}
