"use client";

import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2, MessageCircle, TicketPercent, X } from "lucide-react";
import { createContext, useContext, useId, useState } from "react";
import type { ReactNode } from "react";
import { whatsappHandoff } from "@/components/market/whatsapp";
import { Field, TextInput } from "@/components/checkout/fields";
import { CHECKOUT_STRINGS, fill } from "@/components/checkout/strings";
import type { CheckoutStrings } from "@/components/checkout/strings";
import { Button } from "@/components/ui/Button";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { StoreError } from "@/lib/store/client";
import { discountFor } from "@/lib/store/engine";
import type { Listing } from "@/lib/store/types";

/* ------------------------------------------------------------ errors */

export function errorText(e: unknown, s: CheckoutStrings): string {
  if (e instanceof StoreError) {
    switch (e.code) {
      case "out_of_stock":
        return s.errOutOfStock;
      case "full":
        return s.errFull;
      case "invalid_code":
        return s.errCode;
      case "rate_limited":
        return s.errRate;
      case "not_found":
        return s.errUnavailable;
      case "bad_request":
        if (e.field === "buyerPhone") return s.errPhone;
        if (e.field === "date" || e.field === "sessionId") return s.errDate;
        if (e.field === "listingId") return s.errUnavailable;
        return s.errGeneric;
      default:
        return s.errGeneric;
    }
  }
  return s.errGeneric;
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <motion.p
      role="alert"
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: EASE_OUT }}
      className="flex items-start gap-2.5 rounded-2xl border border-accent bg-accent-soft px-4 py-3 text-[0.9375rem] text-ink"
    >
      <AlertCircle aria-hidden className="mt-0.5 size-[1.125rem] shrink-0 text-accent-ink" />
      <span>{children}</span>
    </motion.p>
  );
}

/* ---------------------------------------------------------- discount */

/** % for a code at a date; "invalid" when the store would reject it. */
export function tryDiscount(listing: Listing, code: string | null, date: string): number | "invalid" {
  if (!code) return 0;
  try {
    return discountFor(listing, code, date);
  } catch {
    return "invalid";
  }
}

export function DiscountField({ listing, date, applied, onApply }: { listing: Listing; date: string; applied: string | null; onApply: (code: string | null) => void }) {
  const s = useStrings(CHECKOUT_STRINGS);
  const id = useId();
  const [text, setText] = useState("");
  const [tried, setTried] = useState<string | null>(null);
  const appliedPct = applied ? tryDiscount(listing, applied, date) : 0;
  const triedPct = tried ? tryDiscount(listing, tried, date) : 0;
  const offSeason = (code: string) => listing.discountCodes?.find((c) => c.code === code)?.offSeasonOnly;

  const apply = () => {
    const code = text.trim().toUpperCase();
    if (!code) return;
    setTried(code);
    if (tryDiscount(listing, code, date) !== "invalid") {
      onApply(code);
      setText("");
    }
  };

  const err = applied && appliedPct === "invalid" ? applied : tried && triedPct === "invalid" ? tried : null;

  return (
    <Field label={s.code} htmlFor={id}>
      {applied && appliedPct !== "invalid" ? (
        <div className="flex min-h-12 items-center gap-3 rounded-xl border border-ink bg-sand-deep/50 ps-4 pe-1.5">
          <TicketPercent aria-hidden className="size-5 shrink-0 text-accent-ink" />
          <span className="font-display font-medium tracking-[0.06em]" dir="ltr">
            {applied}
          </span>
          <span className="text-[0.875rem] text-ink-muted">{fill(s.codeOk, { pct: appliedPct })}</span>
          <button type="button" onClick={() => onApply(null)} aria-label={`${s.remove} ${applied}`} className="ms-auto grid size-11 place-items-center rounded-full text-ink-muted hover:bg-sand-deep hover:text-ink">
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <TextInput
            id={id}
            value={text}
            onChange={(e) => setText(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                apply();
              }
            }}
            placeholder={s.codePlaceholder}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            dir="ltr"
            aria-invalid={err ? true : undefined}
            className="flex-1 font-display tracking-[0.06em] rtl:text-end"
          />
          <Button variant="secondary" onClick={apply} disabled={!text.trim()}>
            {s.apply}
          </Button>
        </div>
      )}
      <AnimatePresence>
        {err && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-start gap-1.5 text-[0.8125rem] text-accent-ink" role="alert">
            <AlertCircle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            {offSeason(err) ? s.codeOffSeason : s.codeBad}
          </motion.p>
        )}
      </AnimatePresence>
    </Field>
  );
}

/* ------------------------------------------------------------- buyer */

export function BuyerFields({ name, phone, onName, onPhone }: { name: string; phone: string; onName: (v: string) => void; onPhone: (v: string) => void }) {
  const s = useStrings(CHECKOUT_STRINGS);
  const nameId = useId();
  const phoneId = useId();
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="text-[0.9375rem] font-medium">{s.you}</legend>
      <p className="-mt-1 text-[0.8125rem] text-ink-muted">{s.youWhy}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={s.name} htmlFor={nameId}>
          <TextInput id={nameId} value={name} onChange={(e) => onName(e.target.value.slice(0, 60))} autoComplete="name" />
        </Field>
        <Field label={s.phone} htmlFor={phoneId}>
          <TextInput id={phoneId} value={phone} onChange={(e) => onPhone(e.target.value.slice(0, 20))} type="tel" inputMode="tel" autoComplete="tel" placeholder={s.phonePlaceholder} dir="ltr" className="rtl:text-end" />
        </Field>
      </div>
    </fieldset>
  );
}

/* ------------------------------------------------------------- total */

export function TotalBlock({ subtotal, total, pct }: { subtotal: number; total: number; pct: number }) {
  const { fmtAED } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  return (
    <div className="rounded-2xl bg-sand-deep/60 px-5 py-4">
      {pct > 0 && (
        <dl className="mb-2 flex flex-col gap-1 border-b border-line pb-2 text-[0.9375rem]">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">{s.subtotal}</dt>
            <dd className="tabular">{fmtAED(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">{s.discount}</dt>
            <dd className="tabular text-accent-ink">−{fmtAED(subtotal - total)}</dd>
          </div>
        </dl>
      )}
      <div className="flex items-baseline justify-between gap-4">
        <span className="font-medium">{s.total}</span>
        <motion.span key={total} initial={{ opacity: 0.4, y: -3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE_OUT }} className="tabular font-display text-2xl font-medium" aria-live="polite">
          {fmtAED(total)}
        </motion.span>
      </div>
      <p className="mt-1 text-[0.8125rem] text-ink-muted">{s.payNote}</p>
    </div>
  );
}

/* ----------------------------------------------------------- handoff */

type DemoFn = (listing: Listing, message: string) => void;
export const DemoHandoffContext = createContext<DemoFn>(() => {});

/** 1-tap WhatsApp handoff: real listings → wa.me; SAMPLE listings → the demo contact sheet. */
export function HandoffButton({ listing, message, label, variant = "primary", size = "md", fullWidth }: { listing: Listing; message: string; label: string; variant?: "primary" | "secondary"; size?: "md" | "lg"; fullWidth?: boolean }) {
  const showDemo = useContext(DemoHandoffContext);
  const h = whatsappHandoff(listing, message);
  if (h.kind === "real") {
    return (
      <Button variant={variant} size={size} icon={MessageCircle} href={h.url} external fullWidth={fullWidth}>
        {label}
      </Button>
    );
  }
  return (
    <Button variant={variant} size={size} icon={MessageCircle} onClick={() => showDemo(listing, h.message)} fullWidth={fullWidth}>
      {label}
    </Button>
  );
}

/* ----------------------------------------------------------- success */

export function SuccessHeader({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <motion.span
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 380, damping: 22 }}
        className="grid size-14 place-items-center rounded-full bg-accent text-on-accent"
        aria-hidden
      >
        <CheckCircle2 className="size-7" strokeWidth={2} />
      </motion.span>
      <span className="sr-only">{title}</span>
      <p className="mt-4 max-w-[44ch] text-ink-muted">{body}</p>
    </div>
  );
}

/** Ref callback: scroll the enclosing Sheet body back to the top (e.g. when a success state replaces a long form). */
export function scrollSheetTop(el: HTMLElement | null) {
  el?.closest(".overflow-y-auto")?.scrollTo({ top: 0 });
}
