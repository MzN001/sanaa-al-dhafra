"use client";

import { RangeNote } from "@/components/checkout/RangeNote";
import { formatPriceRange } from "@/lib/priceRange";
import { AnimatePresence, motion } from "motion/react";
import { History, PackageCheck, Store, Tent, Truck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useId, useState } from "react";
import { getTown, towns } from "@/data/aldhafra";
import type { TownId } from "@/data/aldhafra";
import { whatsappOrderMessage } from "@/components/market/whatsapp";
import { Field, OptionCard, SelectInput, Stepper, TextArea } from "@/components/checkout/fields";
import { BuyerFields, DiscountField, ErrorNote, HandoffButton, SuccessHeader, TotalBlock, errorText, scrollSheetTop, tryDiscount } from "@/components/checkout/parts";
import { CHECKOUT_STRINGS, fill } from "@/components/checkout/strings";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { createOrder } from "@/lib/store/client";
import { todayDubai } from "@/lib/store/engine";
import { productTotal } from "@/lib/store/seed";
import { DELIVERY_ZONES } from "@/lib/store/types";
import type { DeliveryZone, Listing, Order } from "@/lib/store/types";

const ZONE_ICON: Record<DeliveryZone, LucideIcon> = { "festival-pickup": Tent, "al-dhafra-delivery": Store, "uae-wide": Truck };
const EMIRATES = ["abu-dhabi", "dubai", "sharjah"] as const;
type Emirate = (typeof EMIRATES)[number];
/** Stored on the order in English (the seller hub shows it as-is). */
const EMIRATE_EN: Record<Emirate, string> = { "abu-dhabi": "Abu Dhabi", dubai: "Dubai", sharjah: "Sharjah" };

/** PRODUCT → "Request delivery / pickup": zone, quantity, optional contact, code, live total → createOrder → reference + WhatsApp handoff. */
export function OrderSheet({ listing, open, onClose, onOpenActivity }: { listing: Listing; open: boolean; onClose: () => void; onOpenActivity: () => void }) {
  const { t, l, locale, fmtNumber, fmtAED } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  const zones = listing.deliveryZones?.length ? listing.deliveryZones : DELIVERY_ZONES;
  const [zone, setZone] = useState<DeliveryZone>(zones[0]);
  const [qty, setQty] = useState(1);
  const [town, setTown] = useState<TownId>(listing.town);
  const [emirate, setEmirate] = useState<Emirate>("abu-dhabi");
  const [note, setNote] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const areaId = useId();
  const noteId = useId();

  const stock = typeof listing.stockQty === "number" ? listing.stockQty : 99;
  const max = Math.max(1, Math.min(stock, 99));
  const q = Math.min(qty, max);
  const today = todayDubai();
  const pctRaw = tryDiscount(listing, code, today);
  const pct = pctRaw === "invalid" ? 0 : pctRaw;
  const subtotal = productTotal(listing.priceAED, q);
  const total = productTotal(listing.priceAED, q, pct);
  const soldOut = stock <= 0;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const area = zone === "al-dhafra-delivery" ? getTown(town).name.en : zone === "uae-wide" ? EMIRATE_EN[emirate] : undefined;
      const o = await createOrder({
        listingId: listing.id,
        qty: q,
        method: zone,
        ...(name.trim() ? { buyerName: name.trim() } : {}),
        ...(phone.trim() ? { buyerPhone: phone.trim() } : {}),
        ...(area ? { area } : {}),
        ...(zone !== "festival-pickup" && note.trim() ? { note: note.trim() } : {}),
        ...(code && pctRaw !== "invalid" ? { discountCode: code } : {}),
      });
      setOrder(o);
    } catch (e) {
      setError(errorText(e, s));
    } finally {
      setBusy(false);
    }
  };

  const ref = order ? order.id.toUpperCase() : "";

  return (
    <Sheet
      open={open}
      onClose={onClose}
      size="md"
      title={order ? s.orderSent : s.orderTitle}
      description={order ? undefined : `${l(listing.title)} · ${listing.priceRange ? formatPriceRange(locale, listing.priceRange) : `${fmtAED(listing.priceAED)} ${t(`common.per.${listing.priceUnit}`)}`}`}
      footer={
        order ? (
          <>
            <Button variant="secondary" icon={History} onClick={onOpenActivity}>
              {s.myActivity}
            </Button>
            <Button variant="primary" onClick={onClose}>
              {s.done}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              {t("common.cancel")}
            </Button>
            <Button variant="primary" size="lg" icon={PackageCheck} loading={busy} disabled={soldOut || busy} onClick={() => void submit()}>
              {busy ? s.sending : s.confirmOrder}
            </Button>
          </>
        )
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {order ? (
          <motion.div key="done" ref={scrollSheetTop} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE_OUT }} className="flex flex-col gap-6">
            <SuccessHeader title={s.orderSent} body={fill(s.orderSentBody, { seller: l(listing.sellerName) })} />
            <div className="rounded-2xl border border-dashed border-ink/50 px-5 py-4 text-center">
              <p className="eyebrow text-ink-muted">{s.reference}</p>
              <p className="tabular mt-1 font-display text-xl font-medium tracking-[0.06em] [overflow-wrap:anywhere]" dir="ltr">
                {ref}
              </p>
              <p className="mt-2 text-[0.9375rem] text-ink-muted">
                {l(listing.title)} {fill(s.qtyOf, { qty: fmtNumber(order.qty) })} · {s.zoneTitle[order.method]} · <span className="tabular font-medium text-ink">{listing.priceRange ? formatPriceRange(locale, listing.priceRange) : fmtAED(order.totalAED)}</span>
              </p>
            </div>
            <HandoffButton listing={listing} message={whatsappOrderMessage(listing, order, locale)} label={fill(s.whatsappSeller, { seller: l(listing.sellerName) })} size="lg" fullWidth />
          </motion.div>
        ) : (
          <motion.div key="form" exit={{ opacity: 0, transition: { duration: 0.15 } }} className="flex flex-col gap-6">
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-[0.9375rem] font-medium">{s.howToGet}</legend>
              <div role="radiogroup" aria-label={s.howToGet} className="flex flex-col gap-2">
                {zones.map((z) => (
                  <OptionCard key={z} checked={zone === z} onSelect={() => setZone(z)} icon={ZONE_ICON[z]} title={s.zoneTitle[z]} hint={s.zoneHint[z]} />
                ))}
              </div>
              <AnimatePresence initial={false}>
                {zone !== "festival-pickup" && (
                  <motion.div key="where" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28, ease: EASE_OUT }} className="overflow-hidden">
                    <div className="grid gap-3 pt-2">
                      {zone === "al-dhafra-delivery" ? (
                        <Field label={s.deliveryTown} htmlFor={areaId}>
                          <SelectInput id={areaId} value={town} onChange={(e) => setTown(e.target.value as TownId)}>
                            {towns.map((tw) => (
                              <option key={tw.id} value={tw.id}>
                                {l(tw.name)}
                              </option>
                            ))}
                          </SelectInput>
                        </Field>
                      ) : (
                        <Field label={s.emirate} htmlFor={areaId}>
                          <SelectInput id={areaId} value={emirate} onChange={(e) => setEmirate(e.target.value as Emirate)}>
                            {EMIRATES.map((em) => (
                              <option key={em} value={em}>
                                {s.emirates[em]}
                              </option>
                            ))}
                          </SelectInput>
                        </Field>
                      )}
                      <Field label={s.noteLabel} htmlFor={noteId}>
                        <TextArea id={noteId} value={note} onChange={(e) => setNote(e.target.value.slice(0, 280))} placeholder={s.notePlaceholder} rows={2} />
                      </Field>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </fieldset>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[0.9375rem] font-medium">{s.quantity}</p>
                <p className="text-[0.8125rem] text-ink-muted">{soldOut ? s.soldOut : fill(s.maxStock, { count: fmtNumber(stock) })}</p>
              </div>
              <Stepper value={q} max={max} onChange={setQty} label={s.quantity} decLabel={s.decrease} incLabel={s.increase} />
            </div>

            <BuyerFields name={name} phone={phone} onName={setName} onPhone={setPhone} />
            <DiscountField listing={listing} date={today} applied={code} onApply={setCode} />
            {listing.priceRange ? <RangeNote listing={listing} /> : <TotalBlock subtotal={subtotal} total={total} pct={pct} />}
            {error && <ErrorNote>{error}</ErrorNote>}
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  );
}
