"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { cn } from "@/lib/cn";
import { EASE_OUT } from "@/lib/motion";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type PopoverProps = {
  open: boolean;
  onClose: () => void;
  /** The trigger: focus returns here on Esc, and clicks on it don't count as "outside". */
  anchorRef: RefObject<HTMLElement | null>;
  /** Accessible name of the dialog. */
  label?: string;
  labelledBy?: string;
  /** Logical edge the panel lines up with. */
  align?: "start" | "end";
  /** Width class, e.g. "w-[340px]". */
  className?: string;
  children: ReactNode;
};

/**
 * Anchored, non-modal popover (render it inside a `relative` wrapper next to
 * the trigger). role="dialog"; focus moves to the first control on open; Esc
 * closes and returns focus to the trigger; a click outside closes it. The
 * trigger should carry aria-expanded + aria-controls.
 */
export function Popover({ open, onClose, anchorRef, label, labelledBy, align = "end", className, children }: PopoverProps) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      const first = ref.current?.querySelector<HTMLElement>(FOCUSABLE) ?? ref.current;
      first?.focus({ preventScroll: true });
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onCloseRef.current();
      anchorRef.current?.focus({ preventScroll: true });
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onCloseRef.current();
    };
    // Focus leaving (Tab past the end) closes quietly.
    const onFocusIn = (e: FocusEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onCloseRef.current();
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [open, anchorRef]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={ref}
          role="dialog"
          aria-label={label}
          aria-labelledby={labelledBy}
          tabIndex={-1}
          initial={{ opacity: 0, y: -6, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.24, ease: EASE_OUT } }}
          exit={{ opacity: 0, y: -4, transition: { duration: 0.14 } }}
          style={{ transformOrigin: "top center" }}
          className={cn(
            "absolute top-[calc(100%+0.5rem)] z-50 rounded-[20px] border border-line bg-card text-ink shadow-float outline-none",
            align === "end" ? "end-0" : "start-0",
            className,
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
