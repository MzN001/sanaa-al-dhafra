"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Copy, MessageCircle, Plus, QrCode, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ListingCard } from "@/components/market/ListingCard";
import { QrCounterCard } from "@/components/market/QrCounterCard";
import { listingUrl, whatsappShareMessage } from "@/components/market/whatsapp";
import { SaduBand } from "@/components/brand/SaduBand";
import { useT } from "@/lib/i18n";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { useListing } from "@/lib/store/client";
import type { Listing } from "@/lib/store/types";
import type { VoiceStrings } from "./strings";
import { BigButton } from "./ui";
import type { Guide } from "./VoiceSellScreen";

export function DoneStep({ s, guide, published, onAnother }: { s: VoiceStrings; guide: Guide; published: Listing; onAnother: () => void }) {
  const { locale } = useT();
  const reduced = useReducedMotion();
  const live = useListing(published.id) ?? published;
  const [qr, setQr] = useState(false);
  const [copied, setCopied] = useState(false);
  // Rendered only after a client-side publish, so window.location is available.
  const url = listingUrl(live.id);
  const message = useMemo(() => whatsappShareMessage(live, locale, { url }), [live, locale, url]);
  const shareHref = `https://wa.me/?text=${encodeURIComponent(message)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked: the preview below stays selectable */
    }
  };

  return (
    <div className="flex flex-col items-center gap-8">
      {/* Calm celebration */}
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="relative grid size-28 place-items-center">
          {!reduced && (
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full border-2 border-accent"
              initial={{ scale: 0.6, opacity: 0.8 }}
              animate={{ scale: 1.35, opacity: 0 }}
              transition={{ duration: 1.4, ease: EASE_OUT, repeat: 2, repeatDelay: 0.4 }}
            />
          )}
          <motion.span
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 18 }}
            className="grid size-24 place-items-center rounded-full bg-accent text-on-accent"
          >
            <Check aria-hidden className="size-12" strokeWidth={2.6} />
          </motion.span>
        </div>
        <h2 tabIndex={-1} data-step-heading className="text-[2.25rem] font-semibold leading-tight outline-none sm:text-[2.75rem]">
          {s.liveTitle}
        </h2>
        <p className="text-[1.25rem] text-ink-muted">{s.liveSub}</p>
        <SaduBand variant="zigzag" tone="accent" height={10} fade className="w-40" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0, transition: { duration: DURATION.slow, ease: EASE_OUT, delay: 0.15 } }}
        className="w-full max-w-md"
      >
        <ListingCard listing={live} headingLevel="h3" />
      </motion.div>

      {/* Three big actions */}
      <div className="flex w-full max-w-md flex-col gap-3">
        <a
          href={shareHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => guide.stop()}
          className="inline-flex min-h-[4.5rem] w-full items-center justify-center gap-3 rounded-full bg-ink px-8 py-3 text-[1.25rem] font-medium text-cream transition-colors hover:bg-accent hover:text-on-accent focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-[var(--ring)] focus-visible:outline-solid"
        >
          <MessageCircle aria-hidden className="size-7" />
          {s.shareWhatsapp}
        </a>
        <BigButton variant="secondary" icon={qr ? X : QrCode} aria-expanded={qr} onClick={() => setQr((v) => !v)} fullWidth>
          {qr ? s.hideQr : s.printQr}
        </BigButton>
        <BigButton size="lg" variant="secondary" icon={Plus} onClick={onAnother} fullWidth>
          {s.listAnother}
        </BigButton>
      </div>

      <AnimatePresence initial={false}>
        {qr && (
          <motion.div
            key="qr"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto", transition: { duration: DURATION.slow, ease: EASE_OUT } }}
            exit={{ opacity: 0, height: 0, transition: { duration: DURATION.base } }}
            className="w-full overflow-hidden"
          >
            <QrCounterCard listing={live} url={url} className="py-2" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message preview + copy */}
      <section aria-labelledby="voice-msg" className="w-full max-w-md">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 id="voice-msg" className="eyebrow text-ink-muted">
            {s.messagePreview}
          </h3>
          <BigButton size="lg" variant="quiet" icon={copied ? Check : Copy} onClick={copy} aria-live="polite" className="px-4">
            {copied ? s.copied : s.copyMessage}
          </BigButton>
        </div>
        <pre
          dir={locale === "ar" ? "rtl" : "ltr"}
          lang={locale}
          className="max-h-80 overflow-auto rounded-card border border-line bg-card p-5 font-sans text-[1rem] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]"
        >
          {message}
        </pre>
      </section>

      <Link href={`/marketplace/?l=${encodeURIComponent(live.id)}`} className="link inline-flex min-h-14 items-center gap-2 text-[1.125rem] font-medium">
        {s.seeInMarket}
        <ArrowRight aria-hidden className="size-5 rtl:-scale-x-100" />
      </Link>
    </div>
  );
}
