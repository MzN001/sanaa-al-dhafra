"use client";

import { useState } from "react";
import { getTown } from "@/data/aldhafra";
import { QrCounterCard } from "@/components/market/QrCounterCard";
import { listingUrl } from "@/components/market/whatsapp";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import type { Listing, Seller } from "@/lib/store/types";
import { Thumb } from "./ListingsTab";
import { shopUrl, TabHeading } from "./shared";
import { SELLER_STRINGS } from "./strings";

export function QrTab({ seller, listings }: { seller: Seller; listings: Listing[] }) {
  const S = useStrings(SELLER_STRINGS).qr;
  const { l } = useT();
  const live = listings.filter((x) => x.status === "live");
  const [pick, setPick] = useState<string | null>(null);
  const chosen = live.find((x) => x.id === pick) ?? live[0];
  const town = getTown(seller.town);

  return (
    <div>
      <TabHeading title={S.title} lede={S.body} />
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="qr-shop-h" className="min-w-0 rounded-card border border-line bg-card p-5 sm:p-6">
          <h3 id="qr-shop-h" className="text-lg font-medium">
            {S.shop}
          </h3>
          <p className="mb-5 text-sm text-ink-muted">
            {S.shopSub} · {S.note}
          </p>
          <QrCounterCard url={shopUrl(seller.id)} title={seller.name} subtitle={{ en: `${town.name.en} · Al Dhafra`, ar: `${town.name.ar} · الظفرة` }} />
        </section>

        <section aria-labelledby="qr-list-h" className="min-w-0 rounded-card border border-line bg-card p-5 sm:p-6">
          <h3 id="qr-list-h" className="text-lg font-medium">
            {S.perListing}
          </h3>
          {live.length === 0 ? (
            <p className="mt-2 text-ink-muted">{S.none}</p>
          ) : (
            <>
              <fieldset className="mt-3 mb-5 min-w-0">
                <legend className="sr-only">{S.choose}</legend>
                <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                  {live.map((x) => {
                    const on = chosen?.id === x.id;
                    return (
                      <label
                        key={x.id}
                        className={cn(
                          "relative flex min-h-12 shrink-0 cursor-pointer items-center gap-2 rounded-full border py-1 ps-1 pe-4 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--ring)]",
                          on ? "border-ink bg-ink text-cream" : "border-line-strong hover:border-ink",
                        )}
                      >
                        <input type="radio" name="qr-listing" className="sr-only" checked={on} onChange={() => setPick(x.id)} />
                        <Thumb listing={x} className="size-9 rounded-full" />
                        <span className="max-w-[12rem] truncate">{l(x.title)}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
              {chosen && <QrCounterCard key={chosen.id} listing={chosen} url={listingUrl(chosen.id)} />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
