"use client";

import { Copy, Ellipsis, Eye, Pause, PencilLine, Play, Plus, QrCode, Share2, Store, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { getTown } from "@/data/aldhafra";
import { CategoryArt } from "@/components/market/CategoryArt";
import { QrCounterCard } from "@/components/market/QrCounterCard";
import { KindTag } from "@/components/market/Tags";
import { listingUrl, whatsappShareMessage } from "@/components/market/whatsapp";
import { Button } from "@/components/ui/Button";
import { Popover } from "@/components/ui/Popover";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { createListing, deleteListing, resolvePhotoUrl, setListingStatus } from "@/lib/store/client";
import type { Listing, ListingInput } from "@/lib/store/types";
import { ConfirmSheet, EmptyState, StatusPill, TabHeading, useToast, waShareUrl } from "./shared";
import { SELLER_STRINGS } from "./strings";

export function Thumb({ listing, className }: { listing: Listing; className?: string }) {
  const cover = listing.photos[0];
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-lg border border-line bg-cream-deep", className)}>
      {cover ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={resolvePhotoUrl(cover)} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        <CategoryArt category={listing.category} seed={listing.id} className="size-full" />
      )}
    </div>
  );
}

function stockText(l: Listing, s: { stock: string; seats: string }, fmt: (n: number) => string) {
  if (l.kind === "product") return interpolate(s.stock, { count: fmt(l.stockQty ?? 0) });
  return interpolate(s.seats, { count: fmt(l.capacity ?? 0) });
}

/** One row of actions: Edit, Pause/Resume, More (duplicate, share, QR, delete). */
function RowActions({ listing: l, onEdit, onQr, onDelete, compact = false }: { listing: Listing; onEdit: () => void; onQr: () => void; onDelete: () => void; compact?: boolean }) {
  const S = useStrings(SELLER_STRINGS).listings;
  const { locale, l: pick } = useT();
  const toast = useToast();
  const more = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    try {
      const next = l.status === "live" ? "paused" : "live";
      await setListingStatus(l.id, next);
      toast(next === "live" ? S.resumed : S.paused);
    } catch {
      toast(S.actionFailed, "error");
    } finally {
      setBusy(false);
    }
  };

  const duplicate = async () => {
    setOpen(false);
    try {
      const prefix = { en: `${SELLER_STRINGS.en.listings.copyPrefix} `, ar: `${SELLER_STRINGS.ar.listings.copyPrefix} ` };
      const input: ListingInput = {
        kind: l.kind,
        title: { en: `${prefix.en}${l.title.en}`.slice(0, 90), ar: `${prefix.ar}${l.title.ar}`.slice(0, 90) },
        description: l.description,
        category: l.category,
        town: l.town,
        ...(l.stop ? { stop: l.stop } : {}),
        geo: l.geo,
        priceAED: l.priceAED,
        priceUnit: l.priceUnit,
        photos: l.photos,
        pod: l.pod,
        sedanOk: l.sedanOk,
        ...(l.kind === "product" ? { stockQty: l.stockQty ?? 0, deliveryZones: l.deliveryZones } : { capacity: l.capacity, sessions: l.sessions ?? [] }),
        discountCodes: l.discountCodes ?? [],
        source: "hub",
        status: "draft",
      };
      await createListing(input);
      toast(S.duplicated);
    } catch {
      toast(S.actionFailed, "error");
    }
  };

  const share = () => {
    setOpen(false);
    const msg = whatsappShareMessage(l, locale, { url: listingUrl(l.id) });
    window.open(waShareUrl(msg), "_blank", "noopener,noreferrer");
  };

  const item = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-start hover:bg-cream-deep";
  return (
    <div className={cn("flex items-center gap-1.5", compact ? "flex-wrap" : "justify-end")}>
      <Button variant="secondary" icon={PencilLine} onClick={onEdit} aria-label={`${S.edit}: ${pick(l.title)}`}>
        {S.edit}
      </Button>
      <Button
        variant="ghost"
        icon={l.status === "live" ? Pause : Play}
        onClick={toggle}
        loading={busy}
        className="whitespace-nowrap"
        aria-label={`${l.status === "live" ? S.pause : l.status === "draft" ? S.publish : S.resume}: ${pick(l.title)}`}
      >
        {l.status === "live" ? S.pause : l.status === "draft" ? S.publish : S.resume}
      </Button>
      <div className="relative">
        <Button
          ref={more}
          variant="ghost"
          size="icon"
          icon={Ellipsis}
          aria-label={interpolate(S.more, { title: pick(l.title) })}
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((o) => !o)}
        />
        <Popover open={open} onClose={() => setOpen(false)} anchorRef={more} label={interpolate(S.more, { title: pick(l.title) })} align="end" className="w-[15rem]">
          <div id={menuId} className="p-1.5">
            <button type="button" className={item} onClick={duplicate}>
              <Copy aria-hidden className="size-[1.125rem]" />
              {S.duplicate}
            </button>
            <button type="button" className={item} onClick={share}>
              <Share2 aria-hidden className="size-[1.125rem]" />
              {S.share}
            </button>
            <button
              type="button"
              className={item}
              onClick={() => {
                setOpen(false);
                onQr();
              }}
            >
              <QrCode aria-hidden className="size-[1.125rem]" />
              {S.qr}
            </button>
            <div className="hairline my-1" />
            <button
              type="button"
              className={cn(item, "text-accent-ink")}
              onClick={() => {
                setOpen(false);
                onDelete();
              }}
            >
              <Trash2 aria-hidden className="size-[1.125rem]" />
              {S.delete}
            </button>
          </div>
        </Popover>
      </div>
    </div>
  );
}

export function ListingsTab({ listings, onNew, onEdit }: { listings: Listing[]; onNew: () => void; onEdit: (l: Listing) => void }) {
  const S = useStrings(SELLER_STRINGS).listings;
  const { t, l, fmtAED, fmtNumber } = useT();
  const toast = useToast();
  const [qrFor, setQrFor] = useState<Listing | null>(null);
  const [deleting, setDeleting] = useState<Listing | null>(null);
  const [busy, setBusy] = useState(false);

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteListing(deleting.id);
      toast(S.deleted);
      setDeleting(null);
    } catch {
      toast(S.actionFailed, "error");
    } finally {
      setBusy(false);
    }
  };

  const price = (x: Listing) => `${fmtAED(x.priceAED)} ${t(`common.per.${x.priceUnit}`)}`;

  return (
    <div>
      <TabHeading
        title={S.title}
        lede={listings.length ? interpolate(S.count, { count: fmtNumber(listings.length) }) : undefined}
        actions={
          <Button icon={Plus} onClick={onNew}>
            {S.newListing}
          </Button>
        }
      />

      {listings.length === 0 ? (
        <EmptyState
          icon={Store}
          title={S.emptyTitle}
          body={S.emptyBody}
          action={
            <Button icon={Plus} onClick={onNew}>
              {S.newListing}
            </Button>
          }
        />
      ) : (
        <>
          {/* Wide screens: a calm table */}
          <div className="hidden overflow-hidden rounded-card border border-line bg-card lg:block">
            <table className="w-full border-collapse text-start">
              <thead>
                <tr className="border-b border-line text-[0.8125rem] text-ink-muted">
                  <th scope="col" className="px-5 py-3 text-start font-medium">
                    {S.colListing}
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    {S.colPrice}
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    {S.colStock}
                  </th>
                  <th scope="col" className="px-3 py-3 text-end font-medium">
                    {S.colViews}
                  </th>
                  <th scope="col" className="px-3 py-3 text-start font-medium">
                    {S.colStatus}
                  </th>
                  <th scope="col" className="px-5 py-3 text-end font-medium">
                    <span className="sr-only">{S.colActions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {listings.map((x) => (
                  <tr key={x.id} className="border-b border-line last:border-b-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-4">
                        <Thumb listing={x} className="size-16" />
                        <div className="min-w-0">
                          <KindTag kind={x.kind} />
                          <p className="mt-1 line-clamp-2 max-w-[28ch] font-medium leading-snug">{l(x.title)}</p>
                          <p className="text-sm text-ink-subtle">{l(getTown(x.town).name)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="tabular px-3 py-4 text-[0.9375rem] whitespace-nowrap">{price(x)}</td>
                    <td className={cn("tabular px-3 py-4 text-[0.9375rem] whitespace-nowrap", x.kind === "product" && (x.stockQty ?? 0) <= 2 && "font-medium text-accent-ink")}>
                      {stockText(x, S, fmtNumber)}
                    </td>
                    <td className="tabular px-3 py-4 text-end text-[0.9375rem]">{fmtNumber(x.views)}</td>
                    <td className="px-3 py-4">
                      <StatusPill status={x.status} label={t(`market.status.${x.status}`)} />
                    </td>
                    <td className="px-5 py-4">
                      <RowActions listing={x} onEdit={() => onEdit(x)} onQr={() => setQrFor(x)} onDelete={() => setDeleting(x)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Phones and tablets: cards */}
          <ul className="grid gap-4 md:grid-cols-2 lg:hidden">
            {listings.map((x) => (
              <li key={x.id} className="rounded-card border border-line bg-card p-4">
                <div className="flex gap-4">
                  <Thumb listing={x} className="size-20" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <KindTag kind={x.kind} />
                      <StatusPill status={x.status} label={t(`market.status.${x.status}`)} />
                    </div>
                    <p className="mt-1.5 line-clamp-2 font-medium leading-snug">{l(x.title)}</p>
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div>
                    <dt className="text-ink-subtle">{S.colPrice}</dt>
                    <dd className="tabular font-medium">{fmtAED(x.priceAED)}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-subtle">{S.colStock}</dt>
                    <dd className={cn("tabular font-medium", x.kind === "product" && (x.stockQty ?? 0) <= 2 && "text-accent-ink")}>
                      {fmtNumber(x.kind === "product" ? (x.stockQty ?? 0) : (x.capacity ?? 0))}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-ink-subtle">{S.colViews}</dt>
                    <dd className="tabular inline-flex items-center gap-1 font-medium">
                      <Eye aria-hidden className="size-3.5 text-ink-subtle" />
                      {fmtNumber(x.views)}
                    </dd>
                  </div>
                </dl>
                <div className="mt-3 border-t border-line pt-3">
                  <RowActions listing={x} compact onEdit={() => onEdit(x)} onQr={() => setQrFor(x)} onDelete={() => setDeleting(x)} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet open={qrFor !== null} onClose={() => setQrFor(null)} title={S.qrTitle} description={qrFor ? l(qrFor.title) : undefined} size="md">
        {qrFor && <QrCounterCard listing={qrFor} url={listingUrl(qrFor.id)} />}
      </Sheet>

      <ConfirmSheet
        open={deleting !== null}
        title={S.deleteTitle}
        body={deleting ? interpolate(S.deleteBody, { title: l(deleting.title) }) : ""}
        confirmLabel={S.deleteConfirm}
        cancelLabel={t("common.cancel")}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
        busy={busy}
      />
    </div>
  );
}
