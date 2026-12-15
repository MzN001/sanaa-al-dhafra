"use client";

/**
 * One provider for every listing interaction, shared by /marketplace and /explore:
 *
 *   <ListingActionsProvider onDetailChange={(id) => …url…}>
 *     const { openDetail, act, openActivity } = useListingActions();
 *     <ListingCard listing={l} onAction={act} onSelect={(l) => openDetail(l.id)} />
 *
 * act(listing) → PRODUCT: OrderSheet · EXPERIENCE: BookingSheet.
 * WhatsApp handoffs from SAMPLE listings open the demo contact sheet.
 */

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { DemoContactSheet } from "@/components/hosts/DemoContactSheet";
import { BookingSheet } from "@/components/checkout/BookingSheet";
import { ListingDetailSheet } from "@/components/checkout/ListingDetailSheet";
import { MyActivitySheet } from "@/components/checkout/MyActivity";
import { OrderSheet } from "@/components/checkout/OrderSheet";
import { DemoHandoffContext } from "@/components/checkout/parts";
import { listingToHost } from "@/lib/store/adapters";
import { useListing } from "@/lib/store/client";
import { openDirectoryContact } from "@/lib/store/directory";
import { usePrefs } from "@/lib/prefs";
import type { Listing } from "@/lib/store/types";

type Ctx = {
  openDetail: (id: string) => void;
  act: (listing: Listing) => void;
  openActivity: () => void;
};

const ActionsContext = createContext<Ctx | null>(null);

export function useListingActions(): Ctx {
  const c = useContext(ActionsContext);
  if (!c) throw new Error("useListingActions needs <ListingActionsProvider>");
  return c;
}

export function ListingActionsProvider({ children, onDetailChange, onBrowse }: { children: ReactNode; onDetailChange?: (id: string | null) => void; onBrowse?: () => void }) {
  const [detail, setDetail] = useState<{ id: string; open: boolean } | null>(null);
  const [flow, setFlow] = useState<{ id: string; open: boolean; session: number } | null>(null);
  const [activity, setActivity] = useState(false);
  const [demo, setDemo] = useState<{ listing: Listing; message: string; open: boolean } | null>(null);
  const sessionRef = useRef(0);
  const { locale } = usePrefs();
  const cb = useRef(onDetailChange);
  cb.current = onDetailChange;

  const detailListing = useListing(detail?.id);
  const flowListing = useListing(flow?.id);
  const demoOpen = demo?.open ?? false;

  const openDetail = useCallback((id: string) => {
    setDetail({ id, open: true });
    cb.current?.(id);
  }, []);

  const closeDetail = useCallback(() => {
    setDetail((d) => (d ? { ...d, open: false } : d));
    cb.current?.(null);
  }, []);

  const act = useCallback((l: Listing) => {
    // Real businesses from the public directory: contact them directly, no order/booking flow.
    if (l.directory) return openDirectoryContact(l, locale);
    setDetail((d) => (d?.open ? { ...d, open: false } : d));
    cb.current?.(null);
    sessionRef.current += 1;
    setFlow({ id: l.id, open: true, session: sessionRef.current });
  }, [locale]);

  const openActivity = useCallback(() => {
    setFlow((f) => (f ? { ...f, open: false } : f));
    setActivity(true);
  }, []);

  const showDemo = useCallback((listing: Listing, message: string) => setDemo({ listing, message, open: true }), []);

  // Esc / scrim on the sheet underneath must not close it while the demo sheet sits on top.
  const closeFlow = useCallback(() => {
    if (demoOpen) return;
    setFlow((f) => (f ? { ...f, open: false } : f));
  }, [demoOpen]);

  const value = useMemo(() => ({ openDetail, act, openActivity }), [openDetail, act, openActivity]);

  return (
    <ActionsContext.Provider value={value}>
      <DemoHandoffContext.Provider value={showDemo}>
        {children}
        <ListingDetailSheet listing={detailListing} open={!!detail?.open && !!detailListing} onClose={closeDetail} onAction={act} />
        {flowListing &&
          (flowListing.kind === "product" ? (
            <OrderSheet key={flow!.session} listing={flowListing} open={flow!.open} onClose={closeFlow} onOpenActivity={openActivity} />
          ) : (
            <BookingSheet key={flow!.session} listing={flowListing} open={flow!.open} onClose={closeFlow} />
          ))}
        <MyActivitySheet
          open={activity}
          onClose={() => setActivity(false)}
          onBrowse={
            onBrowse
              ? () => {
                  setActivity(false);
                  onBrowse();
                }
              : undefined
          }
        />
        {demo && (
          <DemoContactSheet
            host={{ ...listingToHost(demo.listing), name: demo.listing.sellerName }}
            open={demo.open}
            onClose={() => setDemo((d) => (d ? { ...d, open: false } : d))}
            message={demo.message}
          />
        )}
      </DemoHandoffContext.Provider>
    </ActionsContext.Provider>
  );
}
