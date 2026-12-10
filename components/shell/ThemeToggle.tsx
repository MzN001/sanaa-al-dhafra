"use client";

import type { AnimationItem } from "lottie-web";
import { useEffect, useRef } from "react";
import type { MouseEvent } from "react";
import moonToSun from "@/assets/moon-to-sun.json";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { prefersReducedMotion, usePrefs } from "@/lib/prefs";

// Lottie "moon-to-sun" by Christopher Raeside (LottieFiles, free animation).
// Frame 0 is the moon (dark mode), the last frame is the sun (light mode).
const PLAYBACK_SPEED = 2.4;

export type ThemeToggleProps = {
  /**
   * rail   — sidebar row: disc centred in the collapsed rail + "Dark mode" label (shown when the rail is open)
   * header — 44px round hit area around a 32px disc (top bar)
   */
  variant?: "rail" | "header";
  className?: string;
  /** Stagger index for the rail label reveal. */
  index?: number;
};

/**
 * Light/dark switch. The disc is dark in both themes (the Lottie art is drawn
 * for a dark ground) with a hairline ring. Clicking grows the new theme as a
 * circle out of this button (View Transitions; see switchTheme in lib/prefs).
 */
export function ThemeToggle({ variant = "header", className, index = 0 }: ThemeToggleProps) {
  const { t } = useT();
  const { theme, toggleTheme } = usePrefs();
  const box = useRef<HTMLSpanElement>(null);
  const disc = useRef<HTMLSpanElement>(null);
  const anim = useRef<AnimationItem | null>(null);

  // lottie touches `document` when imported, so load it in the browser only.
  useEffect(() => {
    let cancelled = false;
    let item: AnimationItem | null = null;
    import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (cancelled || !box.current) return;
      item = lottie.loadAnimation({
        container: box.current,
        renderer: "svg",
        loop: false,
        autoplay: false,
        animationData: moonToSun,
      });
      item.setSpeed(PLAYBACK_SPEED);
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      item.goToAndStop(isDark ? 0 : item.totalFrames - 1, true);
      anim.current = item;
    });
    return () => {
      cancelled = true;
      item?.destroy();
      anim.current = null;
    };
  }, []);

  // Play moon → sun (to light) or sun → moon (to dark). Reverses smoothly if clicked mid-way.
  useEffect(() => {
    const a = anim.current;
    if (!a) return;
    const isDark = theme === "dark";
    // Hydration can re-render with the stored theme before any click: only play on a real change.
    const atEnd = Math.round(a.currentFrame) >= Math.round(a.totalFrames - 1);
    if ((isDark && a.currentFrame === 0 && a.isPaused) || (!isDark && atEnd && a.isPaused)) return;
    if (prefersReducedMotion()) {
      a.goToAndStop(isDark ? 0 : a.totalFrames - 1, true);
      return;
    }
    a.setDirection(isDark ? -1 : 1);
    a.play();
  }, [theme]);

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    // Origin = centre of the visible disc (keyboard clicks have no pointer position).
    const r = (disc.current ?? e.currentTarget).getBoundingClientRect();
    toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };

  const dark = theme === "dark";
  const label = dark ? t("nav.toLight") : t("nav.toDark");

  const discEl = (
    <span
      ref={disc}
      aria-hidden
      className={cn(
        // A real border (not a ring) so the hairline survives high contrast, which strips box-shadows.
        "grid shrink-0 place-items-center rounded-full border bg-dusk transition-transform duration-200 ease-out group-hover/theme:scale-105 group-active/theme:scale-95",
        variant === "rail" ? "size-10 border-[var(--glass-line)]" : "size-8 border-line-strong transition-colors group-hover/theme:border-accent",
      )}
    >
      <span ref={box} className={cn("block", variant === "rail" ? "size-7" : "size-6")} />
    </span>
  );

  if (variant === "rail") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={dark}
        className={cn(
          "group/theme relative flex h-[56px] w-full items-center gap-3.5 ps-4 pe-3 text-[0.9375rem] font-medium text-glass-muted transition-colors hover:text-glass-fg",
          className,
        )}
      >
        {discEl}
        <span className="rail-label whitespace-nowrap" style={{ ["--i" as string]: index }}>
          {dark ? t("nav.darkMode") : t("nav.lightMode")}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={dark}
      title={label}
      className={cn("group/theme grid size-11 shrink-0 place-items-center rounded-full", className)}
    >
      {discEl}
    </button>
  );
}
