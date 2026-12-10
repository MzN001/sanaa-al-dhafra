"use client";

import { Check, MessageCircle, PackageCheck, PackageOpen, ShoppingBag, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { isDemoContact, whatsappUrl } from "@/lib/links";
import { EASE_OUT } from "@/lib/motion";
import { updateOrderStatus } from "@/lib/store/client";
import type { Mover } from "./optimistic";
import type { Listing, Order, OrderStatus } from "@/lib/store/types";
import { ConfirmSheet, EmptyState, relTime, StatusPill, TabHeading, useToast } from "./shared";
import { SELLER_STRINGS } from "./strings";

const ACTIVE: OrderStatus[] = ["new", "accepted", "ready"];
const DONE: OrderStatus[] = ["completed", "cancelled"];
const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { new: "accepted", accepted: "ready", ready: "completed" };

/** Shown when the buyer left no number (or it's a sample record). */
export function NoPhoneNote({ text }: { text: string }) {
  return <p className="text-sm text-ink-subtle">{text}</p>;
}

export function Fact({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn("min-w-0", wide && "col-span-2 sm:col-span-3")}>
      <dt className="text-[0.8125rem] text-ink-subtle">{label}</dt>
      <dd className="text-[0.9375rem] break-words">{children}</dd>
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-36" rounded="rounded-card" />
      ))}
    </div>
  );
}

function OrderCard({ order: o, listing, fresh, onMove }: { order: Order; listing?: Listing; fresh: boolean; onMove: Mover<OrderStatus> }) {
  const S = useStrings(SELLER_STRINGS);
  const s = S.orders;
  const { t, l, locale, fmtAED, fmtNumber, fmtDate } = useT();
  const toast = useToast();
  const reduced = useReducedMotion();
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const title = listing ? l(listing.title) : s.listingGone;

  const move = async (status: OrderStatus) => {
    const from = o.status;
    setBusy(status);
    onMove(o.id, from, status);
    try {
      await updateOrderStatus(o.id, status);
      toast(s.updated);
    } catch {
      onMove(o.id, from, from);
      toast(S.listings.actionFailed, "error");
    } finally {
      setBusy(null);
      setConfirmCancel(false);
    }
  };

  const waMessage = () =>
    interpolate(S.waOrder[locale][o.status], {
      name: o.buyerName ? ` ${o.buyerName}` : "",
      title,
      qty: o.qty,
      total: fmtAED(o.totalAED),
      method: t(`market.zones.${o.method}`),
    });
  const canMessage = !!o.buyerPhone && !isDemoContact(o);
  const nextStatus = NEXT[o.status];
  const nextLabel = nextStatus === "accepted" ? s.accept : nextStatus === "ready" ? s.ready : s.complete;
  const NextIcon = nextStatus === "ready" ? PackageCheck : Check;

  return (
    <motion.li
      layout={!reduced}
      initial={fresh && !reduced ? { opacity: 0, y: -8 } : false}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE_OUT } }}
      className={cn(
        "rounded-card border bg-card p-4 transition-colors duration-700 sm:p-5",
        fresh ? "border-accent shadow-[inset_3px_0_0_var(--terracotta)] rtl:shadow-[inset_-3px_0_0_var(--terracotta)]" : "border-line",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={o.status} label={s.groups[o.status]} />
            {fresh && <span className="eyebrow !text-[0.6875rem] text-accent-ink">{s.justIn}</span>}
          </div>
          <h4 className="mt-2 font-display text-lg font-medium leading-snug">
            {title} <span className="tabular text-ink-muted">× {fmtNumber(o.qty)}</span>
          </h4>
          <p className="text-sm text-ink-subtle">
            <time dateTime={o.createdAt} title={fmtDate(o.createdAt, { dateStyle: "medium", timeStyle: "short" })}>
              {interpolate(s.placed, { time: relTime(locale, o.createdAt) })}
            </time>
          </p>
        </div>
        <p className="tabular font-display text-xl font-medium">{fmtAED(o.totalAED)}</p>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        <Fact label={s.buyer}>{o.buyerName ?? <span className="text-ink-subtle">{s.anonymous}</span>}</Fact>
        <Fact label={s.method}>{t(`market.zones.${o.method}`)}</Fact>
        {o.area && <Fact label={s.area}>{o.area}</Fact>}
        {o.discountCode && <Fact label={S.editor.code}>{o.discountCode}</Fact>}
        {o.note && (
          <Fact label={s.note} wide>
            <span className="whitespace-pre-line text-ink-muted">{o.note}</span>
          </Fact>
        )}
      </dl>

      <div className="mt-4 flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {nextStatus && (
            <Button icon={NextIcon} onClick={() => move(nextStatus)} loading={busy === nextStatus}>
              {nextLabel}
            </Button>
          )}
          {ACTIVE.includes(o.status) && (
            <Button variant="ghost" icon={X} onClick={() => setConfirmCancel(true)}>
              {s.cancel}
            </Button>
          )}
        </div>
        {canMessage ? (
          <Button variant="secondary" icon={MessageCircle} href={whatsappUrl(o.buyerPhone!, waMessage())} external>
            {s.whatsapp}
          </Button>
        ) : (
          <NoPhoneNote text={o.buyerPhone ? s.demoPhone : s.noPhone} />
        )}
      </div>

      <ConfirmSheet
        open={confirmCancel}
        title={s.cancelTitle}
        body={s.cancelBody}
        confirmLabel={s.cancelConfirm}
        cancelLabel={s.keep}
        onConfirm={() => move("cancelled")}
        onClose={() => setConfirmCancel(false)}
        busy={busy === "cancelled"}
      />
    </motion.li>
  );
}

export function OrdersTab({ orders, loading, listings, fresh, onMove }: { orders: Order[]; loading: boolean; listings: Listing[]; fresh: Set<string>; onMove: Mover<OrderStatus> }) {
  const all = useStrings(SELLER_STRINGS);
  const S = all.orders;
  const { fmtNumber } = useT();
  const [showDone, setShowDone] = useState(false);
  const byId = new Map(listings.map((x) => [x.id, x]));
  const done = orders.filter((o) => DONE.includes(o.status));
  const groups = (showDone ? [...ACTIVE, ...DONE] : ACTIVE).map((st) => ({ st, items: orders.filter((o) => o.status === st) })).filter((g) => g.items.length);

  return (
    <div>
      <TabHeading title={S.title} />
      {loading ? (
        <FeedSkeleton />
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingBag} title={S.emptyTitle} body={S.emptyBody} />
      ) : (
        <div className="flex flex-col gap-9">
          {groups.map((g) => (
            <section key={g.st} aria-labelledby={`og-${g.st}`}>
              <h3 id={`og-${g.st}`} className="mb-3 flex items-baseline gap-2 text-lg font-medium">
                {S.groups[g.st]}
                <span className="tabular text-base font-normal text-ink-subtle">{fmtNumber(g.items.length)}</span>
              </h3>
              <ul className="flex flex-col gap-4">
                <AnimatePresence initial={false}>
                  {g.items.map((o) => (
                    <OrderCard key={o.id} order={o} listing={byId.get(o.listingId)} fresh={fresh.has(o.id)} onMove={onMove} />
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          ))}
          {groups.length === 0 && !showDone && <p className="text-ink-muted">{all.overview.attentionEmpty}</p>}
          {done.length > 0 && (
            <Button variant="secondary" icon={PackageOpen} className="self-start" onClick={() => setShowDone((v) => !v)} aria-expanded={showDone}>
              {showDone ? S.hideDone : interpolate(S.showDone, { count: fmtNumber(done.length) })}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
