"use client";

import { CalendarCheck, MessageCircle, Minus, Plus } from "lucide-react";
import { useState } from "react";
import type { Host } from "@/data/aldhafra";
import { getCategory } from "@/data/aldhafra";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { useT } from "@/lib/i18n";
import { isDemoContact, whatsappUrl } from "@/lib/links";
import { DemoContactSheet } from "@/components/hosts/DemoContactSheet";

type Day = "today" | "tomorrow" | "weekend";

export type BookingSheetProps = {
  host: Host | null;
  open: boolean;
  onClose: () => void;
};

/** "Book" confirm sheet: pick day + guests → opens WhatsApp with a prefilled message. No payment. */
export function BookingSheet({ host, open, onClose }: BookingSheetProps) {
  const { t, tn, l, fmtAED } = useT();
  const [day, setDay] = useState<Day>("tomorrow");
  const [guests, setGuests] = useState(2);
  const [demoOpen, setDemoOpen] = useState(false);

  if (!host) return null;
  const cat = getCategory(host.category);
  const perHead = host.priceUnit === "person";
  const total = perHead ? host.priceAED * guests : host.priceAED;
  const dayLabel = t(`booking.${day}`);
  const message = t("booking.message", { name: l(host.name), guests: tn("guests", guests), day: dayLabel });
  const CatIcon = cat.icon;

  return (
    <>
    <DemoContactSheet host={host} open={demoOpen} onClose={() => setDemoOpen(false)} message={message} />
    <Sheet
      open={open}
      onClose={onClose}
      title={t("booking.title", { name: l(host.name) })}
      description={t("booking.body")}
      leading={
        <span aria-hidden className="mt-1 grid size-12 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${cat.colorVar} 14%, transparent)`, color: cat.colorVar }}>
          <CatIcon className="size-6" />
        </span>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          {isDemoContact(host) ? (
            <Button
              variant="accent"
              icon={MessageCircle}
              onClick={() => {
                onClose();
                setDemoOpen(true);
              }}
            >
              {t("booking.confirm")}
            </Button>
          ) : (
            <Button variant="accent" icon={MessageCircle} href={whatsappUrl(host.whatsapp, message)} external onClick={onClose}>
              {t("booking.confirm")}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-8">
        <fieldset>
          <legend className="mb-3 flex items-center gap-2 font-medium">
            <CalendarCheck aria-hidden className="size-5 text-terracotta" />
            {t("booking.day")}
          </legend>
          <div className="flex flex-wrap gap-3">
            {(["today", "tomorrow", "weekend"] as Day[]).map((d) => (
              <Chip key={d} selected={day === d} onClick={() => setDay(d)}>
                {t(`booking.${d}`)}
              </Chip>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-3 font-medium">{t("booking.guests")}</legend>
          <div className="flex items-center gap-4">
            <Button
              variant="secondary"
              size="icon"
              icon={Minus}
              aria-label={t("booking.removeGuest")}
              disabled={guests <= 1}
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
            />
            <output aria-live="polite" className="tabular min-w-24 text-center text-xl font-semibold">
              {tn("guests", guests)}
            </output>
            <Button
              variant="secondary"
              size="icon"
              icon={Plus}
              aria-label={t("booking.addGuest")}
              disabled={guests >= 20}
              onClick={() => setGuests((g) => Math.min(20, g + 1))}
            />
          </div>
        </fieldset>

        <div className="flex items-baseline justify-between gap-4 rounded-card bg-sand-deep/70 px-5 py-4">
          <span className="text-ink-muted">{t("booking.estimate")}</span>
          <span className="tabular text-xl font-semibold">{fmtAED(total)}</span>
        </div>
        <p className="text-sm text-ink-muted">{t("booking.note")}</p>
      </div>
    </Sheet>
    </>
  );
}
