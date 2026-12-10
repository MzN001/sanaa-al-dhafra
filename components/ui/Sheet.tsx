"use client";

import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Sticky action row at the bottom (e.g. Cancel + Confirm buttons). */
  footer?: ReactNode;
  /** Max width of the centred dialog on ≥640px. */
  size?: "sm" | "md" | "lg";
  /** Element to focus on open (defaults to the first focusable element). */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Optional element shown before the title (icon, emblem). */
  leading?: ReactNode;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const noopSubscribe = () => () => {};

const widths = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl" } as const;

/**
 * Accessible modal: bottom sheet on phones, centred dialog on ≥640px.
 * role="dialog" aria-modal, focus trapped, Esc / scrim click closes,
 * focus restored to the trigger, body scroll locked.
 */
export function Sheet({ open, onClose, title, description, children, footer, size = "md", initialFocusRef, leading }: SheetProps) {
  const { t } = useT();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descId = useId();
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFirst = () => {
      const panel = panelRef.current;
      if (!panel) return;
      const target = initialFocusRef?.current ?? panel.querySelector<HTMLElement>(FOCUSABLE) ?? panel;
      target.focus({ preventScroll: true });
    };
    const raf = requestAnimationFrame(focusFirst);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      previouslyFocused?.focus?.({ preventScroll: true });
    };
  }, [open, initialFocusRef]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-6">
          <motion.div
            aria-hidden
            className="absolute inset-0 bg-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.18 } }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descId : undefined}
            tabIndex={-1}
            initial={{ opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE_OUT } }}
            exit={{ opacity: 0, y: 32, transition: { duration: 0.2 } }}
            className={cn(
              "relative flex max-h-[92dvh] w-full flex-col overflow-hidden bg-card text-ink shadow-float outline-none",
              "rounded-t-[var(--radius-panel)] border border-line sm:rounded-[var(--radius-panel)]",
              widths[size],
            )}
          >
            <div aria-hidden className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-line-strong sm:hidden" />
            <div className="flex items-start gap-4 px-6 pt-5 sm:px-8 sm:pt-8">
              {leading && <div className="hidden shrink-0 sm:block">{leading}</div>}
              <div className="min-w-0 flex-1 pt-1">
                <h2 id={titleId} className="text-xl font-semibold sm:text-2xl">
                  {title}
                </h2>
                {description && (
                  <p id={descId} className="mt-2 text-ink-muted">
                    {description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("common.close")}
                className="-me-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-sand-deep hover:text-ink"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            {children && <div className="flex-1 overflow-y-auto px-6 pt-6 pb-6 sm:px-8">{children}</div>}
            {footer && (
              <div className="flex flex-col-reverse gap-3 border-t border-line px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:px-8">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/** Alias: same component, for call sites that read better as a dialog. */
export const Dialog = Sheet;
