"use client";

import { formatPriceRange } from "@/lib/priceRange";
import { directoryWhatsappHref } from "@/lib/store/directory";
import { AnimatePresence, motion } from "motion/react";
import { CalendarCheck, CalendarDays, Check, ChevronLeft, ChevronRight, Link2, MapPin, MessageCircle, Package, PackageCheck, Phone, Share2, Star, Store, Truck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { getStop, getTown } from "@/data/aldhafra";
import { PodBadges } from "@/components/hosts/PodBadges";
import { CategoryArt } from "@/components/market/CategoryArt";
import { KindTag, PublicTag, RealUserTag, SampleTag, VehicleBadge } from "@/components/market/Tags";
import { isCommunityListing } from "@/lib/store/community-data";
import { formatPhone } from "@/lib/links";
import { listingUrl, whatsappShareMessage } from "@/components/market/whatsapp";
import { copyText } from "@/components/passport/ReturnAlertList";
import { Fact } from "@/components/checkout/fields";
import { CHECKOUT_STRINGS, fill } from "@/components/checkout/strings";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { EASE_OUT } from "@/lib/motion";
import { getListingCategory } from "@/lib/store/categories";
import { pingView, resolvePhotoUrl } from "@/lib/store/client";
import { todayDubai } from "@/lib/store/engine";
import type { Listing } from "@/lib/store/types";

export function ListingDetailSheet({ listing, open, onClose, onAction }: { listing: Listing | undefined; open: boolean; onClose: () => void; onAction: (l: Listing) => void }) {
  const { t, l, locale, fmtAED, fmtNumber, fmtDate } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  const [copied, setCopied] = useState(false);
  const id = listing?.id;

  useEffect(() => {
    if (open && id) pingView(id);
  }, [open, id]);

  if (!listing) return <Sheet open={false} onClose={onClose} title="" />;

  const cat = getListingCategory(listing.category);
  const town = getTown(listing.town);
  const stop = listing.stop ? getStop(listing.stop) : undefined;
  const waHref = directoryWhatsappHref(listing, locale);
  const place = listing.directory?.place ? l(listing.directory.place) : listing.place ? l(listing.place) : stop ? `${l(stop.name)}, ${l(town.name)}` : l(town.name);
  // A price range (WhatsApp listings) has no "per unit".
  const priceText = listing.priceRange ? formatPriceRange(locale, listing.priceRange) : fmtAED(listing.priceAED);
  const unitText = listing.priceRange ? "" : t(`common.per.${listing.priceUnit}`);
  const other = locale === "ar" ? "en" : "ar";
  const isProduct = listing.kind === "product";
  const soldOut = isProduct && listing.stockQty === 0;
  const today = todayDubai();
  const sessions = (listing.sessions ?? []).filter((x) => x.date >= today).slice(0, 6);
  const url = listingUrl(listing.id);
  const shareHref = `https://wa.me/?text=${encodeURIComponent(whatsappShareMessage(listing, locale, { url }))}`;
  const speech = `${l(listing.title)}. ${l(cat.name)}, ${place}. ${l(listing.description)} ${priceText} ${unitText}.`;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      size="lg"
      title={l(listing.title)}
      description={
        <span className="flex flex-wrap items-center gap-x-1.5">
          <span>{t("market.by", { name: l(listing.sellerName) })}</span>
          <span aria-hidden>·</span>
          <span>{place}</span>
        </span>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.close")}
          </Button>
          {waHref && (
            <Button variant="secondary" size="lg" icon={MessageCircle} href={waHref} external>
              WhatsApp
            </Button>
          )}
          <Button variant="primary" size="lg" icon={listing.directory ? Phone : isProduct ? PackageCheck : CalendarCheck} disabled={soldOut} onClick={() => onAction(listing)}>
            {listing.directory ? (other === "en" ? "اتصال" : "Call") : soldOut ? s.soldOut : isProduct ? t("market.requestDelivery") : t("market.bookSpot")}
          </Button>
        </>
      }
    >
      <Gallery key={listing.id} listing={listing} />

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {listing.directory ? <PublicTag /> : <KindTag kind={listing.kind} />}
        {listing.sample && <SampleTag />}
        {isCommunityListing(listing) && <RealUserTag />}
        <span className="eyebrow ms-1 text-ink-muted">{l(cat.name)}</span>
        <span className="ms-auto">
          <SpeakButton text={speech} size="icon" />
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        {listing.directory ? (
          <p className="tabular font-display text-[1.5rem] font-medium text-ink" dir="ltr">
            {formatPhone(listing.directory.phone)}
          </p>
        ) : (
          <p className="text-ink-muted">
            <span className="tabular font-display text-[1.75rem] font-medium text-ink">{priceText}</span> {unitText}
          </p>
        )}
        {typeof listing.rating === "number" && (
          <span className="inline-flex items-center gap-1 text-sm font-medium">
            <Star aria-hidden className="size-4 fill-accent text-accent" />
            <span className="tabular">{listing.rating.toFixed(1)}</span>
            <span className="sr-only">{t("market.rating", { rating: listing.rating.toFixed(1) })}</span>
          </span>
        )}
        <span className="text-[0.8125rem] text-ink-subtle">{fill(s.views, { count: fmtNumber(listing.views) })}</span>
      </div>

      <p className="mt-4 max-w-[62ch] text-[1.0625rem] leading-relaxed [overflow-wrap:anywhere]">{l(listing.description)}</p>
      {/* Second language, unless the seller wrote one text for both (WhatsApp listings). */}
      {listing.description[other] !== l(listing.description) && (
        <p lang={other} dir={other === "ar" ? "rtl" : "ltr"} className="mt-3 max-w-[62ch] border-s-2 border-line ps-4 text-[0.9375rem] leading-relaxed text-ink-muted [overflow-wrap:anywhere]">
          {listing.description[other]}
        </p>
      )}

      <dl className="mt-6 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <Fact icon={Store} label={s.seller}>
          {l(listing.sellerName)}
        </Fact>
        <Fact icon={MapPin} label={s.where}>
          {place}
        </Fact>
        {isProduct ? (
          <>
            <Fact icon={Package} label={s.stock}>
              {typeof listing.stockQty === "number" ? (listing.stockQty > 0 ? fill(s.inStock, { count: fmtNumber(listing.stockQty) }) : s.soldOut) : "—"}
            </Fact>
            <Fact icon={Truck} label={s.delivery}>
              <ul className="flex flex-col gap-0.5">
                {(listing.deliveryZones ?? []).map((z) => (
                  <li key={z} className="flex items-center gap-1.5">
                    <Check aria-hidden className="size-3.5 shrink-0 text-ink-muted" strokeWidth={2.4} />
                    {s.zoneTitle[z]}
                  </li>
                ))}
              </ul>
            </Fact>
          </>
        ) : (
          <>
            <Fact icon={Users} label={s.seats}>
              {typeof listing.capacity === "number" ? fill(s.upTo, { count: fmtNumber(listing.capacity) }) : "—"}
            </Fact>
            <Fact icon={CalendarDays} label={s.sessions}>
              {sessions.length ? (
                <ul className="flex flex-col gap-0.5">
                  {sessions.map((x) => (
                    <li key={x.id} className="tabular">
                      {fmtDate(`${x.date}T12:00:00Z`, { weekday: "short", day: "numeric", month: "short" })}
                      {x.time ? ` · ${x.time}` : ""}
                    </li>
                  ))}
                </ul>
              ) : (
                s.anyDate
              )}
            </Fact>
          </>
        )}
      </dl>

      <div className="mt-5 flex flex-col gap-2 border-t border-line pt-5">
        <p className="text-[0.8125rem] text-ink-muted">{s.access}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <VehicleBadge sedanOk={listing.sedanOk} size="md" />
          <PodBadges pod={listing.pod} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-5">
        <Button variant="secondary" icon={Share2} href={shareHref} external>
          {s.shareWhatsapp}
        </Button>
        <Button
          variant="ghost"
          icon={copied ? Check : Link2}
          onClick={() =>
            void copyText(url).then((ok) => {
              if (!ok) return;
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1800);
            })
          }
        >
          {copied ? s.linkCopied : s.copyLink}
        </Button>
        <span aria-live="polite" className="sr-only">
          {copied ? s.linkCopied : ""}
        </span>
      </div>

      {listing.sample && <p className="mt-5 text-[0.8125rem] text-ink-subtle">{s.sampleNote}</p>}
      {listing.directory && (
        <p className="mt-5 text-[0.8125rem] text-ink-subtle">
          {other === "en"
            ? "منشأة حقيقية أُدرجت من مصادر عامة ولم تسجّل بعد في المنصة. تواصل معها مباشرة للتأكد من التفاصيل. الصورة توضيحية."
            : "A real business listed from public sources; it has not registered on this platform yet. Contact it directly to confirm details. The photo is illustrative."}{" "}
          <a href={listing.directory.sourceUrl} target="_blank" rel="noopener noreferrer" className="link">
            {other === "en" ? "المصدر" : "Source"}
          </a>
          {listing.directory.website && (
            <>
              {" · "}
              <a href={listing.directory.website} target="_blank" rel="noopener noreferrer" className="link">
                {other === "en" ? "الموقع الرسمي" : "Official page"}
              </a>
            </>
          )}
        </p>
      )}
      {listing.directory?.accessSource && (
        <p className="mt-3 text-[0.8125rem] text-ink-subtle">
          {other === "en" ? "سهولة الوصول: " : "Accessibility: "}
          {listing.directory.accessNote ? l(listing.directory.accessNote) + " " : ""}
          <a href={listing.directory.accessSource} target="_blank" rel="noopener noreferrer" className="link">
            {other === "en" ? "مصدر المعلومة" : "Where this is stated"}
          </a>
        </p>
      )}
    </Sheet>
  );
}

function Gallery({ listing }: { listing: Listing }) {
  const { l, isRTL, locale } = useT();
  const s = useStrings(CHECKOUT_STRINGS);
  const photos = listing.photos;
  const [i, setI] = useState(0);
  const idx = Math.min(i, Math.max(0, photos.length - 1));
  const many = photos.length > 1;
  const Prev = isRTL ? ChevronRight : ChevronLeft;
  const Next = isRTL ? ChevronLeft : ChevronRight;

  if (!photos.length) {
    return (
      <div className="aspect-[16/9] overflow-hidden rounded-2xl bg-cream-deep">
        <CategoryArt category={listing.category} seed={listing.id} />
      </div>
    );
  }
  const nav = "absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-card/90 text-ink shadow-card transition-colors hover:bg-accent hover:text-on-accent";
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-cream-deep">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.img
          key={photos[idx]}
          src={resolvePhotoUrl(photos[idx])}
          alt={`${l(listing.title)} — ${fill(s.photoN, { n: idx + 1, total: photos.length })}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3, ease: EASE_OUT }}
          className="absolute inset-0 size-full object-cover"
        />
      </AnimatePresence>
      {/* photoKind describes the cover (photos[0]); the seller's own photos are never labelled. */}
      {idx === 0 && !listing.directory && listing.photoKind === "illustrative" && (
        <span className="absolute end-3 top-3 rounded-full bg-card/85 px-2.5 py-0.5 text-[0.75rem] text-ink-muted">{locale === "ar" ? "صورة توضيحية" : "Illustrative photo"}</span>
      )}
      {many && (
        <>
          <button type="button" aria-label={s.prevPhoto} onClick={() => setI((idx - 1 + photos.length) % photos.length)} className={cn(nav, "start-3")}>
            <Prev aria-hidden className="size-5" />
          </button>
          <button type="button" aria-label={s.nextPhoto} onClick={() => setI((idx + 1) % photos.length)} className={cn(nav, "end-3")}>
            <Next aria-hidden className="size-5" />
          </button>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
            {photos.map((p, k) => (
              <span key={p + k} className={cn("h-1.5 rounded-full bg-card transition-all", k === idx ? "w-5 opacity-100" : "w-1.5 opacity-60")} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
