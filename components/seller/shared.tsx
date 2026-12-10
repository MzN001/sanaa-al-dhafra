"use client";

import { AnimatePresence, motion } from "motion/react";
import { CircleCheck, CircleDashed, CircleDot, CirclePause, CircleX, PackageCheck, PencilLine } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import { interpolate } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import type { BookingStatus, ListingStatus, OrderStatus } from "@/lib/store/types";

/* ----------------------------------------------------------------- urls */

/** Public marketplace URL of a seller's shop (QR + share). The Marketplace should honour ?seller=. */
export function shopUrl(sellerId: string): string {
  const o = typeof window !== "undefined" ? window.location.origin : "https://sanaa-aldhafra.example";
  return `${o}/marketplace/?seller=${encodeURIComponent(sellerId)}`;
}

/** Same, as an internal path for links. */
export const shopPath = (sellerId: string) => `/marketplace/?seller=${encodeURIComponent(sellerId)}`;

/** wa.me share link without a recipient (the user picks a chat). */
export function waShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/* --------------------------------------------------------------- status */

type AnyStatus = ListingStatus | OrderStatus | BookingStatus;

const STATUS_STYLE: Record<AnyStatus, { icon: LucideIcon; cls: string }> = {
  live: { icon: CircleDot, cls: "bg-ink text-cream border-ink" },
  paused: { icon: CirclePause, cls: "border-line-strong text-ink-muted" },
  draft: { icon: PencilLine, cls: "border-dashed border-line-strong text-ink-muted" },
  new: { icon: CircleDashed, cls: "bg-accent text-on-accent border-accent" },
  accepted: { icon: CircleCheck, cls: "border-ink text-ink" },
  ready: { icon: PackageCheck, cls: "bg-accent-soft border-accent text-ink" },
  completed: { icon: CircleCheck, cls: "bg-cream-deep border-transparent text-ink" },
  cancelled: { icon: CircleX, cls: "border-line text-ink-subtle line-through decoration-1" },
};

/** Status pill: icon + text, never colour alone. */
export function StatusPill({ status, label, className }: { status: AnyStatus; label: string; className?: string }) {
  const s = STATUS_STYLE[status];
  const Icon = s.icon;
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[0.8125rem] font-medium whitespace-nowrap", s.cls, className)}>
      <Icon aria-hidden className="size-3.5 shrink-0" strokeWidth={2.2} />
      {label}
    </span>
  );
}

/* ---------------------------------------------------------- empty state */

export function EmptyState({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line-strong px-6 py-14 text-center">
      <span aria-hidden className="grid size-14 place-items-center rounded-full bg-cream-deep text-ink">
        <Icon className="size-6" strokeWidth={1.8} />
      </span>
      <h3 className="mt-5 text-xl font-medium">{title}</h3>
      <p className="mt-2 max-w-[48ch] text-ink-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------- confirm */

export function ConfirmSheet({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onClose,
  busy,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      description={body}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button variant="primary" onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}

/* --------------------------------------------------------------- toast */

type Toast = { id: number; text: string; tone: "ok" | "error" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});

export function useToast() {
  return useContext(ToastCtx);
}

/** Small polite status messages at the bottom of the viewport (aria-live). */
export function ToastHost({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: EASE_OUT } }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              className={cn(
                "pointer-events-auto max-w-md rounded-full px-5 py-3 text-[0.9375rem] font-medium shadow-float",
                t.tone === "ok" ? "bg-ink text-cream" : "border border-accent bg-card text-ink",
              )}
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------------------------------------------------------- misc */

/** "5 min ago" style relative time. */
export function relTime(locale: Locale, iso: string, now = Date.now()): string {
  const diff = (new Date(iso).getTime() - now) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale === "ar" ? "ar-AE-u-nu-latn" : "en-AE", { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), "second");
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}

export { interpolate as fill };

/** Section heading used inside tabs. */
export function TabHeading({ title, lede, actions }: { title: string; lede?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-2xl font-medium sm:text-[1.75rem]">{title}</h2>
        {lede && <p className="mt-1.5 max-w-[60ch] text-ink-muted">{lede}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
