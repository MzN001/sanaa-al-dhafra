"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Languages, X } from "lucide-react";
import { SiteQr } from "@/components/shell/SiteQr";
import { usePrefs } from "@/lib/prefs";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { SanaaMark } from "@/components/SanaaLogo";
import { isActive, NAV_CTA, NAV_ITEMS, NAV_SECONDARY, navTarget } from "@/components/shell/nav";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const noop = () => () => {};

/**
 * Navigation below 1280px: a full-height panel from the inline-end edge with
 * the five primary links as large text, Passport + Impact as smaller links,
 * and the two CTAs (Plan Your Trip / Become a Seller). Modal: focus trapped,
 * Esc / scrim closes, focus returns to the menu button, body scroll locked.
 */
export function MenuSheet({ open, onClose, readyStamps }: { open: boolean; onClose: () => void; readyStamps: number }) {
  const { t, isRTL, locale } = useT();
  const { toggleLocale } = usePrefs();
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus({ preventScroll: true }));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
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
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open]);

  if (!mounted) return null;
  const from = isRTL ? "-100%" : "100%";

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] min-[1280px]:hidden">
          <motion.div aria-hidden className="absolute inset-0 bg-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={{ x: from }}
            animate={{ x: 0, transition: { duration: 0.45, ease: EASE_OUT } }}
            exit={{ x: from, transition: { duration: 0.25, ease: [0.7, 0, 0.84, 0] } }}
            className="absolute inset-y-0 end-0 flex w-[86%] max-w-sm flex-col border-s border-line bg-sand text-ink shadow-float"
          >
            <div className="flex h-[var(--bar-h)] shrink-0 items-center justify-between px-4 sm:px-6">
              <Link href="/" onClick={onClose} className="flex min-h-11 items-center gap-2.5 rounded-full" aria-label={t("nav.home")}>
                <SanaaMark size={32} />
                <span id={titleId} className="text-[0.9375rem] font-semibold">
                  {t("nav.menu")}
                </span>
              </Link>
              <button
                type="button"
                onClick={onClose}
                aria-label={t("nav.closeMenu")}
                className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-sand-deep"
              >
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <nav aria-label={t("nav.mainNav")} className="flex-1 overflow-y-auto px-4 pt-6 pb-10 sm:px-6">
              <ul className="flex flex-col">
                {[...NAV_ITEMS, ...NAV_SECONDARY].map((item, i) => {
                  const active = isActive(pathname, item.href);
                  const badge = item.href === "/passport" && readyStamps > 0 ? readyStamps : null;
                  return (
                    <motion.li
                      key={item.href}
                      initial={{ opacity: 0, x: isRTL ? -16 : 16 }}
                      animate={{ opacity: 1, x: 0, transition: { duration: 0.4, ease: EASE_OUT, delay: 0.08 + i * 0.04 } }}
                    >
                      <Link
                        href={navTarget(item.href)}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group flex items-center justify-between gap-4 border-b border-line leading-tight text-ink transition-colors hover:text-accent-ink",
                          i < NAV_ITEMS.length ? "min-h-14 py-2.5 font-display text-[1.1875rem] font-medium" : "min-h-12 py-2 text-[1.0625rem] font-medium text-ink-muted",
                          active && "text-accent-ink",
                        )}
                      >
                        <span className="flex items-center gap-3">
                          <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-full", active ? "bg-[var(--brand)] text-[var(--on-brand)]" : "bg-accent-soft text-accent-ink")}>
                            <item.icon className="size-5" strokeWidth={1.9} />
                          </span>
                          {t(item.label)}
                          {badge !== null && (
                            <sup aria-hidden className="tabular text-sm font-semibold text-terracotta-ink">
                              {badge}
                            </sup>
                          )}
                          {badge !== null && <span className="sr-only">, {t("nav.stampsReady", { count: badge })}</span>}
                        </span>
                        <ArrowUpRight aria-hidden className="size-5 shrink-0 opacity-40 transition-opacity group-hover:opacity-100 rtl:-scale-x-100" />
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={toggleLocale}
                className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full border border-line-strong px-5 text-base font-medium text-ink transition-colors hover:border-accent hover:text-accent-ink"
              >
                <Languages aria-hidden className="size-5" />
                <span>{t("common.switchLanguage")}:</span>
                <span lang={locale === "ar" ? "en" : "ar"}>{t("common.otherLanguage")}</span>
              </button>
              <div className="mt-3">
                <SiteQr />
              </div>
              <div className="mt-6 flex flex-col gap-3">
                <Button href={NAV_CTA.becomeSeller.href} onClick={onClose} variant="primary" size="lg" fullWidth>
                  {t(NAV_CTA.becomeSeller.label)}
                </Button>
              </div>
            </nav>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
