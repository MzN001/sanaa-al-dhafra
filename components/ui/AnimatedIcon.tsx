"use client";

/**
 * Any lucide icon that "draws itself in" when its row is hovered / focused /
 * tapped, or when `trigger` turns truthy (e.g. a nav item becoming active).
 *
 *   <AnimatedIcon icon={Map} className="size-6" />                 replays on hover/focus of the closest <a>/<button>
 *   <AnimatedIcon icon={Map} trigger={active} />                   also replays when `active` becomes true
 *   <AnimatedIcon icon={Sparkles} effect="twinkle" />               scale + spin twinkle instead of a stroke draw
 *
 * How: every drawable child of the lucide <svg> gets pathLength="1", then the
 * Web Animations API runs stroke-dashoffset 1 → 0 on each (small stagger) with
 * a tiny scale/tilt on the svg. WAAPI animations hold no fill, so when they end
 * (or are cancelled) the icon is simply its static, fully drawn self — it can
 * never stay half drawn. Skipped entirely under prefers-reduced-motion.
 */

import type { LucideIcon, LucideProps } from "lucide-react";
import { useCallback, useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/prefs";

const DRAWABLE = "path, circle, line, rect, polyline, polygon, ellipse";
const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

export type AnimatedIconProps = Omit<LucideProps, "ref"> & {
  icon: LucideIcon;
  /** draw (default): strokes redraw; twinkle: small scale + spin pop. */
  effect?: "draw" | "twinkle";
  /** Replays whenever this changes to a truthy value (not on first mount). */
  trigger?: unknown;
  /** Listen to pointerenter / keyboard focus on the closest link or button (default true). */
  hover?: boolean;
  /** Draw duration in ms (default 520). */
  duration?: number;
};

export function AnimatedIcon({ icon: Icon, effect = "draw", trigger, hover = true, duration = 520, ...props }: AnimatedIconProps) {
  const ref = useRef<SVGSVGElement>(null);
  const running = useRef<Animation[]>([]);

  const play = useCallback(() => {
    const svg = ref.current;
    if (!svg || prefersReducedMotion() || typeof svg.animate !== "function") return;
    running.current.forEach((a) => a.cancel());
    running.current = [];

    if (effect === "twinkle") {
      running.current.push(
        svg.animate(
          [
            { transform: "scale(1) rotate(0deg)" },
            { transform: "scale(1.28) rotate(18deg)", offset: 0.4 },
            { transform: "scale(0.92) rotate(-8deg)", offset: 0.72 },
            { transform: "scale(1) rotate(0deg)" },
          ],
          { duration: 560, easing: "ease-out" },
        ),
      );
      return;
    }

    const parts = Array.from(svg.querySelectorAll<SVGGeometryElement>(DRAWABLE));
    parts.forEach((el, i) => {
      el.setAttribute("pathLength", "1");
      running.current.push(
        el.animate(
          [
            { strokeDasharray: "1 1", strokeDashoffset: 1, opacity: 0.35 },
            { strokeDasharray: "1 1", strokeDashoffset: 0, opacity: 1 },
          ],
          { duration, delay: i * 45, easing: EASE, fill: "backwards" },
        ),
      );
    });
    running.current.push(
      svg.animate([{ transform: "scale(0.86) rotate(-7deg)" }, { transform: "scale(1.06) rotate(2deg)", offset: 0.6 }, { transform: "none" }], {
        duration: duration + parts.length * 45,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
      }),
    );
  }, [effect, duration]);

  // Hover / keyboard focus / tap on the closest interactive ancestor.
  useEffect(() => {
    if (!hover) return;
    const host = ref.current?.closest<HTMLElement>("a, button, [role='button']");
    if (!host) return;
    const onEnter = () => play();
    const onFocus = () => {
      if (host.matches(":focus-visible")) play();
    };
    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("focus", onFocus);
    return () => {
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("focus", onFocus);
    };
  }, [hover, play]);

  // External trigger (skip the first mount so icons don't all fire on load).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (trigger) play();
  }, [trigger, play]);

  useEffect(() => () => running.current.forEach((a) => a.cancel()), []);

  return <Icon ref={ref} {...props} style={{ transformOrigin: "50% 50%", ...props.style }} />;
}
