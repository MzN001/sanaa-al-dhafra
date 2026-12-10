"use client";

/**
 * Passport — the 6-town explorer pass and the off-season alert.
 *   Band 1: progress summary (count, six-node track, next step)
 *   Band 2: stamp grid with the animated ink-stamp reveal
 *   Band 3: the visitor's digital passes (bookings made on this device, live status)
 *   Band 4: off-season return alerts — the night-sky card (new moon) plus the
 *           other RETURN_ALERTS, each with an "alert me" switch and its 40% code
 */

import { useReducedMotion } from "motion/react";
import { RotateCcw, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BookingRow, useLiveBookingStatuses } from "@/components/checkout/MyActivity";
import { SaduBand } from "@/components/brand/SaduBand";
import { PageHeader } from "@/components/shell/PageHeader";
import { Stagger, StaggerItem } from "@/components/shell/Stagger";
import { Button } from "@/components/ui/Button";
import type { TownId } from "@/data/aldhafra";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { useMyActivity, useStore } from "@/lib/store/client";
import { ReturnAlertList } from "./ReturnAlertList";
import { OffSeasonCard } from "./OffSeasonCard";
import { ProgressBand } from "./ProgressBand";
import { StampCell } from "./StampCell";
import { STRINGS } from "./strings";
import { usePassport } from "./usePassport";
import { activateReturnAlerts, useReturnAlerts } from "./useReturnAlerts";

export function PassportScreen() {
  const { t, l } = useT();
  const s = useStrings(STRINGS);
  const reduced = useReducedMotion();
  const { stamps, stampedCount, localStampCount, returnPass, stamp, resetStamps, holdReturnPass } = usePassport();
  const [justStamped, setJustStamped] = useState<TownId | null>(null);
  const [live, setLive] = useState("");
  const { listings } = useStore();
  const { bookings } = useMyActivity();
  const statuses = useLiveBookingStatuses(bookings, true);
  const { alerts, isOn } = useReturnAlerts();
  const byId = useMemo(() => new Map(listings.map((x) => [x.id, x])), [listings]);
  const titleForBooking = (bookingId?: string) => {
    if (!bookingId) return undefined;
    const b = bookings.find((x) => x.id === bookingId);
    const lst = b ? byId.get(b.listingId) : undefined;
    return lst ? l(lst.title) : undefined;
  };
  const moon = alerts.find((a) => a.theme === "new-moon")!;
  const moonHeld = returnPass || isOn(moon.id);
  const holdMoon = () => {
    holdReturnPass();
    activateReturnAlerts([moon.id]);
  };
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  const announce = useCallback((msg: string) => {
    // Clear first so repeating the same message is still announced.
    setLive("");
    timers.current.push(window.setTimeout(() => setLive(msg), 60));
  }, []);

  const onStamp = (id: TownId) => {
    const item = stamps.find((x) => x.town.id === id);
    if (!item || item.status !== "unlocked") return;
    setJustStamped(id);
    stamp(id);

    const count = stampedCount + 1;
    const remainingReady = stamps.filter((x) => x.status === "unlocked" && x.town.id !== id).length;
    const locked = stamps.filter((x) => x.status === "locked");
    let msg = `${t("passport.justStamped", { town: l(item.town.name) })} ${t("passport.progress", { count, total: stamps.length })}.`;
    if (remainingReady === 0) {
      msg += locked.length
        ? ` ${s.allReadyTitle}. ${interpolate(s.allReadyBody, { towns: locked.map((x) => l(x.town.name)).join(s.and) })}`
        : ` ${t("passport.allDone")}`;
    }
    announce(msg);

    // Keep keyboard focus on the cell that replaced the button.
    requestAnimationFrame(() => document.getElementById(`stamp-${id}`)?.focus({ preventScroll: true }));
    // A tiny haptic tick on the "hit", where supported.
    if (!reduced && typeof navigator !== "undefined" && "vibrate" in navigator) {
      timers.current.push(window.setTimeout(() => navigator.vibrate?.(14), 340));
    }
  };

  const goToStamp = (id: TownId) => {
    const cell = document.getElementById(`stamp-${id}`);
    cell?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    document.getElementById(`stamp-btn-${id}`)?.focus({ preventScroll: true });
  };

  const onReset = () => {
    setJustStamped(null);
    resetStamps();
    announce(s.resetDone);
  };

  return (
    <>
      <PageHeader title={t("passport.title")} subtitle={t("passport.subtitle")} />

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {live}
      </div>

      <Stagger className="flex flex-col">
        {/* Band 1 — progress */}
        <StaggerItem>
          <ProgressBand stamps={stamps} stampedCount={stampedCount} onGoToStamp={goToStamp} />
        </StaggerItem>

        {/* Band 2 — stamp grid */}
        <StaggerItem className="mt-16">
          <section aria-labelledby="passport-grid-title">
            <h2 id="passport-grid-title" className="text-2xl font-semibold">
              {s.gridTitle}
            </h2>
            <p className="mt-2 max-w-[60ch] text-ink-muted">{s.gridIntro}</p>

            <Stagger as="ul" className="mt-8 grid grid-cols-2 gap-6 md:grid-cols-3" delay={0.1}>
              {stamps.map((item) => (
                <StaggerItem as="li" key={item.town.id} className="min-w-0">
                  <StampCell
                    key={`${item.town.id}-${item.status}`}
                    item={item}
                    justStamped={justStamped === item.town.id}
                    onStamp={() => onStamp(item.town.id)}
                    bookedTitle={titleForBooking(item.bookingId)}
                  />
                </StaggerItem>
              ))}
            </Stagger>

            {localStampCount > 0 && (
              <div className="mt-6 flex justify-center">
                <Button variant="ghost" icon={RotateCcw} onClick={onReset}>
                  {s.resetStamps}
                </Button>
              </div>
            )}
          </section>
        </StaggerItem>

        {/* Band 3 — passes */}
        <StaggerItem className="mt-16">
          <section aria-labelledby="passport-passes-title">
            <h2 id="passport-passes-title" className="text-2xl font-semibold">
              {s.passesTitle}
            </h2>
            <p className="mt-2 max-w-[60ch] text-ink-muted">{bookings.length ? s.passesIntro : s.noPasses}</p>
            {bookings.length > 0 ? (
              <ul className="mt-4 grid gap-x-10 md:grid-cols-2">
                {bookings.map((b, i) => (
                  <BookingRow key={b.id} booking={b} listing={byId.get(b.listingId)} status={statuses[b.passCode] ?? b.status} first={i === 0 || i === 1} />
                ))}
              </ul>
            ) : (
              <Button variant="primary" icon={Search} href="/marketplace/?kind=experience" className="mt-5">
                {s.findExperience}
              </Button>
            )}
          </section>
        </StaggerItem>

        <StaggerItem className="mt-16">
          <SaduBand variant="zigzag" tone="muted" height={10} fade />
        </StaggerItem>

        {/* Band 4 — off-season return alerts */}
        <StaggerItem className="mt-12">
          <section aria-labelledby="passport-alerts-title">
            <h2 id="passport-alerts-title" className="text-2xl font-semibold">
              {s.alertsTitle}
            </h2>
            <p className="mt-2 mb-8 max-w-[60ch] text-ink-muted">{s.alertsIntro}</p>
            <OffSeasonCard held={moonHeld} onHold={holdMoon} announce={announce} code={moonHeld ? moon.code : undefined} />
            <h3 className="mt-10 text-lg font-semibold">{s.moreAlerts}</h3>
            <ReturnAlertList alerts={alerts.filter((a) => a.id !== moon.id)} className="mt-2" />
          </section>
        </StaggerItem>
      </Stagger>
    </>
  );
}
