"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CloudOff, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useStrings } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { useStore } from "@/lib/store/client";

const S = {
  en: {
    offline: "You're offline — showing saved listings",
    local: "Offline mode — showing listings saved on this device",
    dismiss: "Hide offline notice",
  },
  ar: {
    offline: "أنت غير متصل — نعرض المنتجات المحفوظة",
    local: "وضع عدم الاتصال — نعرض المنتجات المحفوظة على هذا الجهاز",
    dismiss: "إخفاء تنبيه عدم الاتصال",
  },
};

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** True when the browser reports no network (SSR: assume online). */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}

/**
 * Small floating notice, bottom inline-start: shown while the browser is
 * offline or the store has fallen back to local (device-only) mode.
 * Dismissible; it comes back if the state changes.
 */
export function OfflineIndicator() {
  const s = useStrings(S);
  const online = useOnline();
  const { syncState } = useStore();
  const reduced = useReducedMotion();
  const state: "offline" | "local" | null = !online ? "offline" : syncState === "local" ? "local" : null;
  const [dismissed, setDismissed] = useState<typeof state>(null);

  // Re-arm when the condition clears so the next outage shows again.
  useEffect(() => {
    if (state === null && dismissed !== null) {
      const id = requestAnimationFrame(() => setDismissed(null));
      return () => cancelAnimationFrame(id);
    }
  }, [state, dismissed]);

  const show = state !== null && dismissed !== state;
  const text = state === "offline" ? s.offline : s.local;

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-3 z-[60] flex justify-start sm:inset-x-5 sm:bottom-5">
      <AnimatePresence>
        {show && (
          <motion.div
            key={state}
            role="status"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: EASE_OUT }}
            className="pointer-events-auto flex max-w-[26rem] items-center gap-3 rounded-full bg-ink py-1.5 ps-4 pe-1.5 text-[0.9375rem] text-cream shadow-float"
          >
            <CloudOff aria-hidden className="size-5 shrink-0 text-accent" strokeWidth={2} />
            <span className="min-w-0 leading-snug">{text}</span>
            <button
              type="button"
              onClick={() => setDismissed(state)}
              aria-label={s.dismiss}
              title={s.dismiss}
              className="grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-white/10"
            >
              <X aria-hidden className="size-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
