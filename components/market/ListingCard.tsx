"use client";

import { CalendarCheck, MapPin, MessageCircle, PackageCheck, Phone, Star } from "lucide-react";
import type { MouseEvent, ReactNode, Ref } from "react";
import { getStop, getTown } from "@/data/aldhafra";
import { formatPriceRange } from "@/lib/priceRange";
import { PodBadges } from "@/components/hosts/PodBadges";
import { CategoryArt } from "@/components/market/CategoryArt";
import { KindTag, PublicTag, RealUserTag, SampleTag, VehicleBadge } from "@/components/market/Tags";
import { isCommunityListing } from "@/lib/store/community-data";
import { Button } from "@/components/ui/Button";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { cn } from "@/lib/cn";
import { useT } from "@/lib/i18n";
import { getListingCategory } from "@/lib/store/categories";
import { resolvePhotoUrl } from "@/lib/store/client";
import { directoryCallHref, directoryWhatsappHref } from "@/lib/store/directory";
import { formatPhone } from "@/lib/links";
import type { Listing } from "@/lib/store/types";

export type ListingCardProps = {
  listing: Listing;
  /**
   * default — cover (4:3), tags, title, seller · town, short description, price, badges, action
   * slim    — horizontal row: square thumb + text + action (lists, map side panels)
   * compact — narrow snap-row card: cover (1:1), title, price, action (no description)
   */
  variant?: "default" | "slim" | "compact";
  /** Primary button. Label follows kind: "Request delivery / pickup" (product) / "Register / book spot" (experience). Omit to hide the button. */
  onAction?: (listing: Listing) => void;
  /** Override the action label. */
  actionLabel?: string;
  /** Makes the whole card a toggle (title becomes the button; aria-pressed=selected). */
  onSelect?: (listing: Listing) => void;
  /** Burnt-orange ring (e.g. its map pin is selected). */
  selected?: boolean;
  /** Dimmed (e.g. 4x4-only while sedan mode is on). Actions stay usable. */
  dimmed?: boolean;
  /** Extra controls in the footer (e.g. a WhatsApp or share icon button). */
  extraActions?: ReactNode;
  headingLevel?: "h2" | "h3" | "h4";
  className?: string;
  ref?: Ref<HTMLElement>;
};

/**
 * Shared marketplace card for products AND experiences. Root <article> has
 * id="listing-<id>" for scrollIntoView. Cover = first photo, else
 * <CategoryArt>. Shows a "Sample" tag on invented records.
 */
export function ListingCard({
  listing: l,
  variant = "default",
  onAction,
  actionLabel,
  onSelect,
  selected = false,
  dimmed = false,
  extraActions,
  headingLevel = "h3",
  className,
  ref,
}: ListingCardProps) {
  const { t, l: pick, fmtAED, locale } = useT();
  const dir = l.directory;
  const callHref = directoryCallHref(l);
  const waHref = directoryWhatsappHref(l, locale);
  const H = headingLevel;
  const cat = getListingCategory(l.category);
  const town = getTown(l.town);
  const stop = l.stop ? getStop(l.stop) : undefined;
  const place = l.directory?.place ? pick(l.directory.place) : l.place ? pick(l.place) : stop ? `${pick(stop.name)}, ${pick(town.name)}` : pick(town.name);
  // A price range (WhatsApp listings) has no "per unit".
  const unit = l.priceRange ? "" : t(`common.per.${l.priceUnit}`);
  const priceText = l.priceRange ? formatPriceRange(locale, l.priceRange) : fmtAED(l.priceAED);
  const label = actionLabel ?? (l.kind === "product" ? t("market.requestDelivery") : t("market.bookSpot"));
  const ActionIcon = l.kind === "product" ? PackageCheck : CalendarCheck;
  const soldOut = l.kind === "product" && l.stockQty === 0;
  const speech = dir
    ? `${pick(l.title)}. ${pick(cat.name)}, ${place}. ${pick(l.description)}`
    : `${pick(l.title)}. ${l.kind === "product" ? t("market.product") : t("market.experience")}, ${pick(cat.name)}, ${place}. ${pick(l.description)} ${priceText} ${unit}.`;
  const cover = l.photos[0];
  // Directory photos and illustrative seller photos are stock images. The seller's own photos are not labelled.
  const photoNote = cover && (dir || l.photoKind === "illustrative") ? (locale === "ar" ? "صورة توضيحية" : "Illustrative photo") : null;

  const onCardClick = (e: MouseEvent<HTMLElement>) => {
    if (!onSelect) return;
    if (!e.currentTarget.contains(e.target as Node)) return;
    if ((e.target as HTMLElement).closest("a,button,input,select,textarea")) return;
    onSelect(l);
  };

  const title = onSelect ? (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(l)}
      className="text-start after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none focus-visible:after:outline-[3px] focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--ring)] focus-visible:after:outline-solid"
    >
      {pick(l.title)}
    </button>
  ) : (
    pick(l.title)
  );

  const media = (
    <div className={cn("relative overflow-hidden bg-cream-deep", variant === "slim" ? "size-24 shrink-0 rounded-xl sm:size-28" : "rounded-t-[calc(var(--radius-card)-1px)]", variant === "default" && "aspect-[4/3]", variant === "compact" && "aspect-square")}>
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={resolvePhotoUrl(cover)} alt={t("market.photoOf", { title: pick(l.title) })} loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <CategoryArt category={l.category} seed={l.id} />
      )}
      {photoNote && variant === "default" && (
        <span className="absolute end-2 bottom-2 rounded-full bg-card/85 px-2 py-0.5 text-[0.625rem] text-ink-muted">{photoNote}</span>
      )}
      {variant !== "slim" && (
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {dir ? <PublicTag className="border-transparent bg-card" /> : <KindTag kind={l.kind} tone="solid" />}
          {l.sample && <SampleTag className="border-cream/70 bg-cream/90 text-ink" />}
          {isCommunityListing(l) && <RealUserTag className="border-transparent bg-card" />}
        </div>
      )}
    </div>
  );

  const price = dir ? (
    <a href={`tel:+${dir.phone}`} className="link tabular relative z-10 text-[0.9375rem] font-medium" dir="ltr">
      {formatPhone(dir.phone)}
    </a>
  ) : (
    <p className="text-[0.875rem] text-ink-muted">
      <span className="tabular font-display text-lg font-medium text-ink">{priceText}</span> {unit}
    </p>
  );

  const rating =
    typeof l.rating === "number" ? (
      <span className="inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink" title={t("market.rating", { rating: l.rating.toFixed(1) })}>
        <Star aria-hidden className="size-3.5 fill-accent text-accent" />
        <span className="tabular">{l.rating.toFixed(1)}</span>
        <span className="sr-only">{t("market.rating", { rating: l.rating.toFixed(1) })}</span>
      </span>
    ) : null;

  const action = dir ? (
    callHref && (
      <>
        <Button variant="primary" icon={Phone} href={callHref} className={variant === "default" ? "flex-1 sm:flex-none" : undefined}>
          {locale === "ar" ? "اتصال" : "Call"}
        </Button>
        {waHref && (
          <Button variant="secondary" icon={MessageCircle} href={waHref} external className={variant === "default" ? "flex-1 sm:flex-none" : undefined}>
            WhatsApp
          </Button>
        )}
      </>
    )
  ) : onAction ? (
    <Button variant="primary" icon={ActionIcon} onClick={() => onAction(l)} disabled={soldOut} className={variant === "default" ? "flex-1 sm:flex-none" : undefined}>
      {soldOut ? t("market.soldOut") : label}
    </Button>
  ) : null;

  return (
    <article
      ref={ref}
      id={`listing-${l.id}`}
      onClick={onCardClick}
      className={cn(
        "group/card relative flex min-w-0 rounded-card border bg-card text-ink",
        "transition-[transform,box-shadow,border-color,opacity] duration-300 ease-out",
        selected ? "border-accent ring-2 ring-accent" : "border-line hover:border-line-strong",
        onSelect && "cursor-pointer hover:-translate-y-0.5 hover:shadow-lift",
        dimmed && "opacity-60",
        variant === "slim" ? "items-stretch gap-4 p-3" : "flex-col",
        className,
      )}
    >
      {media}
      <div className={cn("flex min-w-0 flex-1 flex-col", variant === "slim" ? "gap-1.5" : variant === "compact" ? "gap-2 p-4" : "gap-3 p-5")}>
        {variant === "slim" && (
          <div className="flex items-center gap-2">
            {dir ? <PublicTag /> : <KindTag kind={l.kind} />}
            {l.sample && <SampleTag />}
            {isCommunityListing(l) && <RealUserTag />}
          </div>
        )}
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="eyebrow truncate text-ink-muted">{pick(cat.name)}</p>
            <H className={cn("mt-1 font-medium text-balance", variant === "default" ? "text-[1.1875rem] leading-snug" : "text-[1.0625rem] leading-snug")}>{title}</H>
          </div>
          <SpeakButton text={speech} size="icon" className="-me-1 -mt-1" />
        </div>
        <p className="flex min-w-0 items-center gap-1.5 text-[0.8125rem] text-ink-muted">
          <MapPin aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">
            {dir ? place : <>{t("market.by", { name: pick(l.sellerName) })} · {place}</>}
          </span>
        </p>
        {variant === "default" && <p className="line-clamp-2 text-[0.9375rem] text-ink-muted [overflow-wrap:anywhere]">{pick(l.description)}</p>}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {price}
          {rating}
        </div>
        {variant !== "compact" && !dir && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8125rem]">
            <VehicleBadge sedanOk={l.sedanOk} />
            <PodBadges pod={l.pod} tone="quiet" />
          </div>
        )}
        {(action || extraActions) && (
          <div className={cn("relative z-10 flex items-center gap-1", variant === "default" ? "mt-auto pt-1" : "mt-1")}>
            {action}
            {extraActions && <span className="ms-auto flex items-center">{extraActions}</span>}
          </div>
        )}
      </div>
    </article>
  );
}
