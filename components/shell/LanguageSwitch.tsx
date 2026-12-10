"use client";

import { Languages } from "lucide-react";
import type { CSSProperties } from "react";
import { AnimatedIcon } from "@/components/ui/AnimatedIcon";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";

export type LanguageSwitchProps = {
  /**
   * pill    — icon + other language name (header, ≥sm)
   * stacked — icon above short code (mobile header)
   * glass   — for the dark sidebar; `showLabel` controls the text
   */
  variant?: "pill" | "stacked" | "glass";
  showLabel?: boolean;
  className?: string;
  /** glass only: stagger index for the rail label reveal. */
  index?: number;
};

/** EN ⇄ AR switch. The label is the language you switch TO, written in that language. */
export function LanguageSwitch({ variant = "pill", showLabel = true, className, index = 0 }: LanguageSwitchProps) {
  const { toggleLocale, locale } = usePrefs();
  const { t } = useT();
  const target = locale === "ar" ? "en" : "ar";
  const common = {
    type: "button" as const,
    onClick: toggleLocale,
    "aria-label": `${t("common.switchLanguage")}: ${t("common.otherLanguage")}`,
  };

  if (variant === "stacked") {
    return (
      <button
        {...common}
        className={cn(
          "flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-2xl px-2 text-[0.8125rem] font-medium text-ink transition-colors hover:bg-sand-deep",
          className,
        )}
      >
        <Languages aria-hidden className="size-5" />
        <span lang={target}>{t("common.otherLanguageCode")}</span>
      </button>
    );
  }

  if (variant === "glass") {
    // Sidebar rail row: icon centred in the 72px rail; the label is revealed by the rail's CSS (.rail-label).
    return (
      <button
        {...common}
        className={cn(
          "group/row relative flex h-[56px] w-full items-center gap-3.5 ps-6 pe-3 text-[0.9375rem] text-glass-muted transition-colors hover:text-glass-fg focus-visible:[outline-offset:-3px]",
          className,
        )}
      >
        <span aria-hidden className="pointer-events-none absolute inset-x-[calc((var(--rail-w)-44px)/2)] inset-y-[6px] rounded-xl bg-glass-hover opacity-0 transition-opacity duration-200 group-hover/row:opacity-100" />
        <AnimatedIcon icon={Languages} aria-hidden className="relative z-10 size-6 shrink-0" strokeWidth={1.8} />
        {showLabel && (
          <span lang={target} className="rail-label relative z-10 truncate font-medium" style={{ "--i": index } as CSSProperties}>
            {t("common.otherLanguage")}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      {...common}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 font-medium text-ink transition-colors hover:bg-sand-deep",
        className,
      )}
    >
      <Languages aria-hidden className="size-5" />
      <span lang={target}>{t("common.otherLanguage")}</span>
    </button>
  );
}
