/**
 * Shared motion tokens. Use these instead of ad-hoc values so every screen
 * moves with the same rhythm. All motion is wrapped in
 * <MotionConfig reducedMotion="user"> at the root, so transforms are
 * dropped automatically for users who prefer reduced motion.
 */

import type { Transition, Variants } from "motion/react";

/** Exponential ease-out — arrivals. */
export const EASE_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];
/** Ease-in — departures (keep exits ~60–70% of enter duration). */
export const EASE_IN: [number, number, number, number] = [0.7, 0, 0.84, 0];

export const DURATION = { fast: 0.16, base: 0.28, slow: 0.48, page: 0.25 } as const;

/** Stagger between list/grid items. */
export const STAGGER = 0.06;

/** Snappy spring for pills, toggles, sidebar width. */
export const SPRING: Transition = { type: "spring", stiffness: 420, damping: 36, mass: 0.9 };
/** Softer spring for panels. */
export const SPRING_SOFT: Transition = { type: "spring", stiffness: 260, damping: 30 };

/** Rise + fade, used by <StaggerItem>. */
export const riseItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE_OUT } },
};

export const staggerContainer = (stagger = STAGGER, delayChildren = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren } },
});
