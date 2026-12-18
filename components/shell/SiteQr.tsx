"use client";

import { AnimatePresence, motion } from "motion/react";
import { Download, QrCode, X } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useT } from "@/lib/i18n";

/** The live site. The QR image (public/qr-sanaa.png) encodes exactly this address. */
export const SITE_URL = "https://sanaa-al-dhafra.vercel.app";
const QR_SRC = "/qr-sanaa.png";
const noop = () => () => {};

/**
 * Button + popup (an icon in the header) showing the site's QR code, so someone can hold up a
 * phone and let another person scan it. Escape or a tap outside closes it.
 */
export function SiteQr({ variant = "button" }: { variant?: "button" | "icon" }) {
  const { locale } = useT();
  const ar = locale === "ar";
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const trigger = opener.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <button
        ref={opener}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={variant === "icon" ? (ar ? "رمز QR للموقع" : "Site QR code") : undefined}
        title={variant === "icon" ? (ar ? "رمز QR للموقع" : "Site QR code") : undefined}
        className={
          variant === "icon"
            ? "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line-strong text-ink transition-colors hover:border-accent hover:text-accent-ink"
            : "inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/75 px-4 text-[0.875rem] font-medium transition-colors hover:border-accent hover:text-accent-ink"
        }
      >
        <QrCode aria-hidden className={variant === "icon" ? "size-[1.375rem]" : "size-[1.125rem]"} strokeWidth={1.9} />
        {variant === "icon" ? null : ar ? "رمز QR للموقع" : "Site QR code"}
      </button>
      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="fixed inset-0 z-[75] flex items-center justify-center p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                <div aria-hidden className="absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={() => setOpen(false)} />
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={titleId}
                  initial={{ scale: 0.94, y: 12 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.96 }}
                  className="relative w-full max-w-sm rounded-[1.75rem] border-[1.5px] border-accent/45 bg-card p-5 text-center text-ink shadow-float"
                >
                  <button
                    ref={closeBtn}
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label={ar ? "إغلاق" : "Close"}
                    className="absolute end-3 top-3 grid size-11 place-items-center rounded-full text-ink-muted transition-colors hover:bg-sand-deep hover:text-ink"
                  >
                    <X aria-hidden className="size-5" />
                  </button>
                  <h2 id={titleId} className="px-10 font-display text-[1.375rem] leading-tight font-semibold">
                    {ar ? "امسح الرمز لفتح صناعة الظفرة" : "Scan to open Sanaa Al Dhafra"}
                  </h2>
                  <p className="mt-1 text-[0.9375rem] text-ink-muted">{ar ? "وجّه كاميرا الهاتف نحو الرمز" : "Point a phone camera at the code"}</p>
                  {/* White plate in every theme so the code always scans. */}
                  <div className="mx-auto mt-4 w-full max-w-[17rem] rounded-2xl border border-line bg-white p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={QR_SRC} alt={ar ? "رمز QR لموقع صناعة الظفرة" : "QR code for the Sanaa Al Dhafra website"} width={1024} height={1214} className="block h-auto w-full rounded-xl" />
                  </div>
                  <p dir="ltr" className="mt-3 text-[0.9375rem] font-medium break-all">
                    {SITE_URL.replace("https://", "")}
                  </p>
                  <a
                    href={QR_SRC}
                    download="sanaa-al-dhafra-qr.png"
                    className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--brand)] px-5 text-[0.9375rem] font-medium text-[var(--on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
                  >
                    <Download aria-hidden className="size-[1.125rem]" />
                    {ar ? "تنزيل الرمز" : "Download QR code"}
                  </a>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
