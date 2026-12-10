"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";

export type TooltipProps = {
  label: ReactNode;
  /** Logical side: "end" = right of the trigger in LTR, left in RTL. */
  side?: "top" | "bottom" | "start" | "end";
  /** Dark pill (default) or light pill. */
  tone?: "dark" | "light";
  disabled?: boolean;
  /** Class for the wrapper span (e.g. "w-full" when the trigger is full width). */
  className?: string;
  children: ReactNode;
};

type Pos = { x: number; y: number; tx: string; ty: string };

const GAP = 12;
const noopSubscribe = () => () => {};

/**
 * Hover / keyboard-focus tooltip pill, portalled to <body> with fixed
 * positioning so it is never clipped (works inside the sidebar).
 * VISUAL ONLY (aria-hidden): the trigger must already have an accessible
 * name (visible text or aria-label).
 */
export function Tooltip({ label, side = "top", tone = "dark", disabled, className, children }: TooltipProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<Pos | null>(null);
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const show = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const rtl = document.documentElement.dir === "rtl";
    const physical = side === "start" ? (rtl ? "right" : "left") : side === "end" ? (rtl ? "left" : "right") : side;
    const p: Pos =
      physical === "right"
        ? { x: r.right + GAP, y: r.top + r.height / 2, tx: "0", ty: "-50%" }
        : physical === "left"
          ? { x: r.left - GAP, y: r.top + r.height / 2, tx: "-100%", ty: "-50%" }
          : physical === "bottom"
            ? { x: r.left + r.width / 2, y: r.bottom + GAP, tx: "-50%", ty: "0" }
            : { x: r.left + r.width / 2, y: r.top - GAP, tx: "-50%", ty: "-100%" };
    setPos(p);
  }, [side]);
  const hide = useCallback(() => setPos(null), []);

  const open = pos !== null && !disabled;

  return (
    <span
      ref={ref}
      className={cn("relative inline-flex", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && show()}
      onPointerLeave={hide}
      onFocus={(e) => (e.target as HTMLElement).matches(":focus-visible") && show()}
      onBlur={hide}
      onKeyDown={(e) => e.key === "Escape" && hide()}
      onClick={hide}
    >
      {children}
      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.span
                key="tip"
                aria-hidden
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.16 } }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                className="pointer-events-none fixed z-[70] whitespace-nowrap"
                style={{ top: pos.y, left: pos.x, translate: `${pos.tx} ${pos.ty}` }}
              >
                <span
                  className={cn(
                    "block rounded-full px-3.5 py-2 text-sm font-medium shadow-float",
                    tone === "dark" ? "bg-ink text-sand" : "border border-line bg-card text-ink",
                  )}
                >
                  {label}
                </span>
              </motion.span>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </span>
  );
}
