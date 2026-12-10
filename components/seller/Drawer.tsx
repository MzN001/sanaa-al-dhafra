"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const noop = () => () => {};

/**
 * Roomy side drawer for the listing form: slides in from the inline-end edge
 * (right in LTR, left in RTL), full width on phones, up to 64rem on desktop.
 * role="dialog" aria-modal, focus trap, Esc closes, focus restored, body
 * scroll locked. Sticky header + footer; the body scrolls.
 */
export function Drawer({
  open,
  onClose,
  title,
  eyebrow,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  eyebrow?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const { t, isRTL } = useT();
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true }) ?? panel.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Let nested dialogs (sheets) handle their own Esc first.
        if (document.querySelectorAll('[role="dialog"][aria-modal="true"]').length > 1) return;
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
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
      document.body.style.overflow = overflow;
      prev?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!mounted) return null;
  const off = isRTL ? "-100%" : "100%";

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[55] flex justify-end">
          <motion.div aria-hidden className="absolute inset-0 bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={reduced ? { opacity: 0 } : { x: off }}
            animate={reduced ? { opacity: 1 } : { x: 0, transition: { duration: 0.42, ease: EASE_OUT } }}
            exit={reduced ? { opacity: 0 } : { x: off, transition: { duration: 0.24 } }}
            className="relative flex h-dvh w-full max-w-[64rem] flex-col border-s border-line bg-sand text-ink shadow-float outline-none"
          >
            <header className="flex items-start gap-4 border-b border-line bg-card px-5 py-4 sm:px-8 sm:py-5">
              <div className="min-w-0 flex-1">
                {eyebrow && <p className="eyebrow text-ink-muted">{eyebrow}</p>}
                <h2 id={titleId} className="mt-0.5 truncate text-xl font-medium sm:text-2xl">
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("common.close")}
                className="-me-2 grid size-11 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-cream-deep hover:text-ink"
              >
                <X aria-hidden className="size-5" />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8 sm:py-8">{children}</div>
            {footer && (
              <footer className="flex flex-col-reverse gap-3 border-t border-line bg-card px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-end sm:px-8">
                {footer}
              </footer>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
