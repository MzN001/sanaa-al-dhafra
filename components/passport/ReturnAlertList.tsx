"use client";

import { AnimatePresence, motion } from "motion/react";
import { Bell, BellRing, Check, Copy, Moon, Sprout, Waves } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { getTown } from "@/data/aldhafra";
import { CHECKOUT_STRINGS, fill } from "@/components/checkout/strings";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import type { ReturnAlert, ReturnAlertTheme } from "@/lib/store/types";
import { useReturnAlerts } from "./useReturnAlerts";

export const ALERT_ICON: Record<ReturnAlertTheme, LucideIcon> = { "new-moon": Moon, "mangrove-tides": Waves, "oasis-harvest": Sprout };

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0;";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Code chip with copy-to-clipboard and a brief "Copied" confirmation. */
export function CopyCode({ code, tone = "light", className }: { code: string; tone?: "light" | "dark"; className?: string }) {
  const s = useStrings(CHECKOUT_STRINGS);
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() =>
        void copyText(code).then((ok) => {
          if (!ok) return;
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        })
      }
      aria-label={fill(s.copyCode, { code })}
      className={cn(
        "group inline-flex min-h-11 items-center gap-2 rounded-full border border-dashed ps-4 pe-3 font-display text-[0.9375rem] font-medium tracking-[0.08em] transition-colors",
        tone === "dark" ? "border-glass-fg/60 text-glass-fg hover:border-accent hover:text-accent" : "border-ink/60 text-ink hover:border-accent hover:text-accent-ink",
        className,
      )}
    >
      <span dir="ltr">{code}</span>
      <span aria-hidden className="grid size-6 place-items-center">
        {copied ? <Check className="size-4" strokeWidth={2.4} /> : <Copy className="size-4" strokeWidth={2} />}
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? s.copied : ""}
      </span>
    </button>
  );
}

/**
 * Off-season return alerts with an "Alert me" switch each and the 40% code.
 * `onlyActive` lists just the alerts the visitor switched on (passport).
 */
export function ReturnAlertList({ alerts, onlyActive = false, compact = false, className }: { alerts: ReturnAlert[]; onlyActive?: boolean; compact?: boolean; className?: string }) {
  const { l, fmtDate, fmtNumber } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  const { isOn, toggle } = useReturnAlerts();
  const list = onlyActive ? alerts.filter((a) => isOn(a.id)) : alerts;

  return (
    <ul className={cn("flex flex-col", className)}>
      <AnimatePresence initial={false}>
        {list.map((a, i) => {
          const on = isOn(a.id);
          const Icon = ALERT_ICON[a.theme];
          const windowText = fill(s.window, { start: fmtDate(a.window.start, { day: "numeric", month: "short" }), end: fmtDate(a.window.end) });
          return (
            <motion.li
              key={a.id}
              layout="position"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.3, ease: EASE_OUT }}
              className={cn("flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:gap-4", i > 0 && "border-t border-line")}
            >
              <span aria-hidden className={cn("grid size-11 shrink-0 place-items-center rounded-full", on ? "bg-accent text-on-accent" : "bg-sand-deep text-ink")}>
                <Icon className="size-5" strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-snug text-ink">{l(a.title)}</p>
                <p className="mt-1 text-[0.8125rem] text-ink-muted">
                  {l(getTown(a.town).name)} · {windowText} · <span className="font-medium text-accent-ink">-{fmtNumber(a.discountPct)}%</span>
                </p>
                {!compact && <p className="mt-2 max-w-[60ch] text-[0.9375rem] text-ink-muted">{l(a.body)}</p>}
                {on && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3">
                    <CopyCode code={a.code} />
                  </motion.div>
                )}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => toggle(a.id)}
                aria-label={`${s.alertMe}: ${l(a.title)}`}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-full border px-4 text-[0.875rem] font-medium transition-colors duration-200",
                  on ? "border-ink bg-ink text-cream hover:bg-accent hover:text-on-accent hover:border-accent" : "border-ink/70 text-ink hover:border-accent hover:text-accent-ink",
                )}
              >
                {on ? <BellRing aria-hidden className="size-4" /> : <Bell aria-hidden className="size-4" />}
                {on ? s.alertOn : s.alertMe}
              </button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
