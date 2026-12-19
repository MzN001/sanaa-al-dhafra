"use client";

import { RangeNote } from "@/components/checkout/RangeNote";
import { formatPriceRange } from "@/lib/priceRange";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, CalendarCheck, CarFront, CheckCircle2, Mountain, Stamp as StampIcon } from "lucide-react";
import { useId, useState } from "react";
import { getTown } from "@/data/aldhafra";
import { whatsappBookingMessage } from "@/components/market/whatsapp";
import { InkStamp, STAMP_STYLE, toneClass } from "@/components/passport/StampArt";
import { ReturnAlertList } from "@/components/passport/ReturnAlertList";
import { stampFromBooking } from "@/components/passport/usePassport";
import { activateReturnAlerts, relevantAlerts } from "@/components/passport/useReturnAlerts";
import { Field, OptionCard, Segmented, Stepper, TextInput } from "@/components/checkout/fields";
import { PassTicket } from "@/components/checkout/PassTicket";
import { BuyerFields, DiscountField, ErrorNote, HandoffButton, TotalBlock, errorText, scrollSheetTop, tryDiscount } from "@/components/checkout/parts";
import { CHECKOUT_STRINGS, fill } from "@/components/checkout/strings";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { usePrefs } from "@/lib/prefs";
import { createBooking } from "@/lib/store/client";
import { todayDubai } from "@/lib/store/engine";
import { experienceTotal } from "@/lib/store/seed";
import type { Booking, Listing, Vehicle } from "@/lib/store/types";

/** EXPERIENCE → "Register / book spot": date, group, vehicle, optional contact, code → createBooking → pass + passport stamp + return alerts + WhatsApp. */
export function BookingSheet({ listing, open, onClose }: { listing: Listing; open: boolean; onClose: () => void }) {
  const { t, l, locale, fmtAED, fmtDate, fmtNumber } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  const today = todayDubai();
  const sessions = (listing.sessions ?? []).filter((x) => x.date >= today);
  const [sessionId, setSessionId] = useState<string | null>(sessions[0]?.id ?? null);
  const [freeDate, setFreeDate] = useState(today);
  const [group, setGroup] = useState(2);
  const [vehicle, setVehicle] = useState<Vehicle>(listing.sedanOk ? "sedan" : "4x4");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ booking: Booking; newStamp: boolean } | null>(null);
  const dateId = useId();

  const session = sessions.find((x) => x.id === sessionId) ?? null;
  const date = session ? session.date : freeDate;
  const cap = Math.min(session?.capacity ?? listing.capacity ?? 60, 60);
  const g = Math.max(1, Math.min(group, cap));
  const pctRaw = tryDiscount(listing, code, date);
  const pct = pctRaw === "invalid" ? 0 : pctRaw;
  const subtotal = experienceTotal(listing.priceAED, listing.priceUnit, g);
  const total = experienceTotal(listing.priceAED, listing.priceUnit, g, pct);
  const blocked = !listing.sedanOk && vehicle === "sedan";
  const dateOk = /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= today;

  const submit = async () => {
    if (blocked || !dateOk) return;
    setBusy(true);
    setError(null);
    try {
      const b = await createBooking({
        listingId: listing.id,
        date,
        ...(session ? { sessionId: session.id } : {}),
        groupSize: g,
        vehicle,
        ...(name.trim() ? { buyerName: name.trim() } : {}),
        ...(phone.trim() ? { buyerPhone: phone.trim() } : {}),
        ...(code && pctRaw !== "invalid" ? { discountCode: code } : {}),
      });
      const newStamp = stampFromBooking(listing.town, b.id);
      activateReturnAlerts(relevantAlerts(listing).map((a) => a.id));
      setDone({ booking: b, newStamp });
    } catch (e) {
      setError(errorText(e, s));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      size="md"
      title={done ? s.bookingDone : s.bookTitle}
      description={done ? undefined : `${l(listing.title)} · ${listing.priceRange ? formatPriceRange(locale, listing.priceRange) : `${fmtAED(listing.priceAED)} ${t(`common.per.${listing.priceUnit}`)}`}`}
      footer={
        done ? (
          <>
            <Button variant="secondary" icon={StampIcon} href="/passport/" onClick={onClose}>
              {s.openPassport}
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
            <Button variant="primary" size="lg" icon={CalendarCheck} loading={busy} disabled={busy || blocked || !dateOk} onClick={() => void submit()}>
              {busy ? s.sending : s.confirmBooking}
            </Button>
          </>
        )
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div key="done" ref={scrollSheetTop} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: EASE_OUT }} className="flex flex-col gap-8">
            <StampHero listing={listing} newStamp={done.newStamp} />
            <PassTicket booking={done.booking} listing={listing} />
            <HandoffButton listing={listing} message={whatsappBookingMessage(listing, done.booking, locale)} label={fill(s.whatsappSeller, { seller: l(listing.sellerName) })} size="lg" fullWidth />
            <section aria-labelledby="return-alerts-title" className="border-t border-line pt-6">
              <h3 id="return-alerts-title" className="text-lg font-semibold">
                {s.alertsTitle}
              </h3>
              <p className="mt-1 text-[0.9375rem] text-ink-muted">{s.alertsIntro}</p>
              <ReturnAlertList alerts={relevantAlerts(listing)} compact className="mt-2" />
            </section>
          </motion.div>
        ) : (
          <motion.div key="form" exit={{ opacity: 0, transition: { duration: 0.15 } }} className="flex flex-col gap-6">
            {sessions.length > 0 ? (
              <fieldset>
                <legend className="mb-3 text-[0.9375rem] font-medium">{s.chooseDate}</legend>
                <div role="radiogroup" aria-label={s.chooseDate} className="grid gap-2 sm:grid-cols-2">
                  {sessions.slice(0, 8).map((x) => (
                    <OptionCard
                      key={x.id}
                      checked={sessionId === x.id}
                      onSelect={() => setSessionId(x.id)}
                      title={fmtDate(`${x.date}T12:00:00Z`, { weekday: "short", day: "numeric", month: "short" })}
                      hint={[x.time, typeof (x.capacity ?? listing.capacity) === "number" ? fill(s.maxGroup, { count: fmtNumber((x.capacity ?? listing.capacity)!) }) : null].filter(Boolean).join(" · ")}
                    />
                  ))}
                </div>
              </fieldset>
            ) : (
              <Field label={s.pickDate} htmlFor={dateId} hint={!dateOk ? s.errDate : undefined}>
                <TextInput id={dateId} type="date" min={today} value={freeDate} onChange={(e) => setFreeDate(e.target.value)} aria-invalid={!dateOk || undefined} />
              </Field>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[0.9375rem] font-medium">{s.groupSize}</p>
                <p className="text-[0.8125rem] text-ink-muted">{fill(s.maxGroup, { count: fmtNumber(cap) })}</p>
              </div>
              <Stepper value={g} max={cap} onChange={setGroup} label={s.groupSize} decLabel={s.decrease} incLabel={s.increase} />
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[0.9375rem] font-medium" id={`${dateId}-veh`}>
                  {s.vehicle}
                </p>
                <Segmented
                  value={vehicle}
                  onChange={setVehicle}
                  label={s.vehicle}
                  layoutId={`booking-vehicle-${listing.id}`}
                  size="sm"
                  options={[
                    { id: "sedan", label: s.sedan, icon: CarFront },
                    { id: "4x4", label: s.fourByFour, icon: Mountain },
                  ]}
                />
              </div>
              <AnimatePresence initial={false} mode="wait">
                {blocked ? (
                  <motion.div key="warn" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="flex items-start gap-3 rounded-2xl border border-accent bg-accent-soft px-4 py-3">
                    <AlertTriangle aria-hidden className="mt-0.5 size-5 shrink-0 text-accent-ink" />
                    <div>
                      <p className="font-medium">{s.needs4x4Title}</p>
                      <p className="mt-0.5 text-[0.875rem] text-ink-muted">{s.needs4x4Body}</p>
                    </div>
                  </motion.div>
                ) : listing.sedanOk ? (
                  <motion.p key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center gap-2 text-[0.8125rem] text-ink-muted">
                    <CheckCircle2 aria-hidden className="size-4 shrink-0" />
                    {s.sedanFine}
                  </motion.p>
                ) : null}
              </AnimatePresence>
            </div>

            <BuyerFields name={name} phone={phone} onName={setName} onPhone={setPhone} />
            <DiscountField listing={listing} date={date} applied={code} onApply={setCode} />
            {listing.priceRange ? <RangeNote listing={listing} /> : <TotalBlock subtotal={subtotal} total={total} pct={pct} />}
            {error && <ErrorNote>{error}</ErrorNote>}
          </motion.div>
        )}
      </AnimatePresence>
    </Sheet>
  );
}

/** The town stamp slamming onto the page (fade only under reduced motion). */
function StampHero({ listing, newStamp }: { listing: Listing; newStamp: boolean }) {
  const { l } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  const reduced = useReducedMotion();
  const { highContrast } = usePrefs();
  const town = getTown(listing.town);
  const style = STAMP_STYLE[town.id];
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative size-32">
        {!reduced && (
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-full border-2 border-accent"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: [0.85, 1.5], opacity: [0.6, 0] }}
            transition={{ duration: 0.7, delay: 0.5, ease: EASE_OUT }}
          />
        )}
        <motion.div
          className={cn("size-full", toneClass(style.tone))}
          initial={reduced ? { opacity: 0, rotate: style.angle } : { opacity: 0, scale: 1.8, rotate: style.angle - 24 }}
          animate={reduced ? { opacity: 1, rotate: style.angle } : { opacity: [0, 1, 1, 1], scale: [1.8, 1.06, 0.98, 1], rotate: [style.angle - 24, style.angle + 5, style.angle - 1.5, style.angle] }}
          transition={reduced ? { duration: 0.3 } : { duration: 0.62, delay: 0.16, times: [0, 0.55, 0.78, 1], ease: "easeOut" }}
        >
          <InkStamp town={town.id} name={town.name} plain={highContrast} className="size-full" />
        </motion.div>
      </div>
      <p className="mt-5 max-w-[44ch] text-ink-muted">{fill(s.bookingDoneBody, { seller: l(listing.sellerName) })}</p>
      <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-accent-soft px-3.5 py-1.5 text-[0.875rem] font-medium" role="status">
        <StampIcon aria-hidden className="size-4 text-accent-ink" />
        {fill(newStamp ? s.stamped : s.alreadyStamped, { town: l(town.name) })}
      </p>
    </div>
  );
}
