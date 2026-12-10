"use client";

import { CalendarCheck, CarFront, MapPin, MessageCircle } from "lucide-react";
import { useState } from "react";
import type { MouseEvent, Ref } from "react";
import type { Host } from "@/data/aldhafra";
import { getCategory, getStop, getTown } from "@/data/aldhafra";
import { BookingSheet } from "@/components/hosts/BookingSheet";
import { PodBadges } from "@/components/hosts/PodBadges";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { Tooltip } from "@/components/ui/Tooltip";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { isDemoContact, mapsUrl, whatsappUrl } from "@/lib/links";
import { DemoContactSheet } from "@/components/hosts/DemoContactSheet";

export type HostCardProps = {
  host: Host;
  /** Highlight (terracotta ring) — e.g. its map pin is selected. */
  selected?: boolean;
  /** Narrow card for horizontal snap rows: no description. */
  compact?: boolean;
  /** Slimmest row-like card (Explore list): name, town · price, one line of badges, actions. */
  slim?: boolean;
  /** Dimmed + "4x4 needed" note (e.g. sedan mode on Explore). Actions stay usable. */
  dimmed?: boolean;
  /** Makes the title a toggle button (aria-pressed=selected) and the card clickable. */
  onSelect?: (host: Host) => void;
  /** Heading level for the host name (default h3). */
  headingLevel?: "h2" | "h3" | "h4";
  className?: string;
  ref?: Ref<HTMLElement>;
};

/**
 * Shared host card (Explore + Directory). Shows category, town, AED price,
 * POD badges (quiet text + icon), read-aloud, WhatsApp and Maps (icon
 * buttons) and a Book button (ink; opens BookingSheet).
 * The root <article> has id="host-<id>" for scrollIntoView.
 */
export function HostCard({ host, selected = false, compact = false, slim = false, dimmed = false, onSelect, headingLevel = "h3", className, ref }: HostCardProps) {
  const { t, l, fmtAED } = useT();
  const [bookOpen, setBookOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  // Sample hosts: show a notice instead of opening a real WhatsApp chat.
  const waProps = isDemoContact(host) ? { onClick: () => setDemoOpen(true) } : { href: whatsappUrl(host.whatsapp), external: true as const };
  const cat = getCategory(host.category);
  const town = getTown(host.town);
  const stop = host.stop ? getStop(host.stop) : undefined;
  const CatIcon = cat.icon;
  const H = headingLevel;
  const place = stop ? `${l(stop.name)}, ${l(town.name)}` : l(town.name);
  const price = `${t("common.from")} ${fmtAED(host.priceAED)} ${t(`common.per.${host.priceUnit}`)}`;
  const speech = `${l(host.name)}. ${l(cat.name)}, ${place}. ${l(host.description)} ${price}.`;

  const onCardClick = (e: MouseEvent<HTMLElement>) => {
    if (!onSelect) return;
    // Ignore clicks from the portalled BookingSheet and from inner controls.
    if (!e.currentTarget.contains(e.target as Node)) return;
    if ((e.target as HTMLElement).closest("a,button,input,select,textarea")) return;
    onSelect(host);
  };

  const titleButton = onSelect ? (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(host)}
      className="text-start after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none focus-visible:after:outline-[3px] focus-visible:after:outline-offset-2 focus-visible:after:outline-ink focus-visible:after:outline-solid"
    >
      {l(host.name)}
    </button>
  ) : (
    l(host.name)
  );

  const badges = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <PodBadges pod={host.pod} tone="quiet" />
      {!host.sedanOk && (
        <Badge tone="quiet" size="sm" icon={CarFront} className="[&>svg]:!text-ink-muted">
          {t("common.needs4x4")}
        </Badge>
      )}
    </div>
  );

  const iconActions = (
    <>
      <Tooltip label={t("common.messageOnWhatsApp")}>
        <Button variant="ghost" size="icon" icon={MessageCircle} {...waProps} aria-label={t("common.messageOnWhatsApp")} />
      </Tooltip>
      <Tooltip label={t("common.openInMaps")}>
        <Button variant="ghost" size="icon" icon={MapPin} href={mapsUrl(host.geo, host.name.en)} external aria-label={t("common.openInMaps")} />
      </Tooltip>
    </>
  );

  return (
    <article
      ref={ref}
      id={`host-${host.id}`}
      onClick={onCardClick}
      className={cn(
        "group/card relative flex min-w-0 flex-col rounded-card border bg-card text-ink",
        "transition-[transform,box-shadow,border-color,opacity] duration-300 ease-out",
        selected ? "border-terracotta ring-2 ring-terracotta" : "border-line",
        onSelect && "cursor-pointer hover:-translate-y-0.5 hover:shadow-lift",
        dimmed && "opacity-60",
        slim ? "gap-2.5 p-4" : compact ? "gap-3 p-4" : "gap-3.5 p-5",
        className,
      )}
    >
      {slim ? (
        <>
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full"
              style={{ background: `color-mix(in oklab, ${cat.colorVar} 13%, transparent)`, color: cat.colorVar }}
            >
              <CatIcon className="size-4" strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1">
              <H className="text-[1rem] leading-snug font-semibold text-balance">{titleButton}</H>
              <p className="mt-0.5 truncate text-[0.8125rem] text-ink-muted">
                {place} · {t("common.from")} <span className="tabular font-semibold text-ink">{fmtAED(host.priceAED)}</span>
              </p>
            </div>
            <SpeakButton text={speech} size="icon" className="-me-1 -mt-1" />
          </div>
          <div className="text-[0.8125rem]">{badges}</div>
          <div className="relative z-10 flex items-center gap-1">
            <Button variant="primary" icon={CalendarCheck} onClick={() => setBookOpen(true)}>
              {t("common.book")}
            </Button>
            <span className="ms-auto flex items-center">{iconActions}</span>
          </div>
        </>
      ) : (
        <>
          {/* Category + place */}
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="grid size-8 shrink-0 place-items-center rounded-full"
              style={{ background: `color-mix(in oklab, ${cat.colorVar} 13%, transparent)`, color: cat.colorVar }}
            >
              <CatIcon className="size-4" strokeWidth={2} />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[0.8125rem] font-medium text-ink">{l(cat.name)}</p>
              <p className="mt-0.5 flex items-center gap-1 truncate text-[0.8125rem] text-ink-muted">
                <MapPin aria-hidden className="size-3 shrink-0" />
                {place}
              </p>
            </div>
            <SpeakButton text={speech} size="icon" />
          </div>

          {/* Name + description */}
          <div>
            <H className={cn("font-semibold text-balance", compact ? "text-[1.0625rem]" : "text-lg")}>{titleButton}</H>
            {!compact && <p className="mt-1.5 line-clamp-2 text-[0.9375rem] text-ink-muted [overflow-wrap:anywhere]">{l(host.description)}</p>}
          </div>

          {/* Price + badges */}
          <div className="flex flex-col gap-2">
            <p className="text-[0.875rem] text-ink-muted">
              {t("common.from")} <span className="tabular text-base font-semibold text-ink">{fmtAED(host.priceAED)}</span>{" "}
              {t(`common.per.${host.priceUnit}`)}
            </p>
            <div className="text-[0.8125rem]">{badges}</div>
          </div>

          {/* Actions (z-10 so they sit above the stretched title button) */}
          <div className="relative z-10 mt-auto flex items-center gap-1 pt-1">
            <Button variant="primary" icon={CalendarCheck} onClick={() => setBookOpen(true)} className={compact ? "flex-1" : undefined}>
              {t("common.book")}
            </Button>
            <span className="ms-auto flex items-center">{iconActions}</span>
          </div>
        </>
      )}

      <BookingSheet host={host} open={bookOpen} onClose={() => setBookOpen(false)} />
      <DemoContactSheet host={host} open={demoOpen} onClose={() => setDemoOpen(false)} />
    </article>
  );
}
