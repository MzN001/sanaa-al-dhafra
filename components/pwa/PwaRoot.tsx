"use client";

import { OfflineIndicator } from "./OfflineIndicator";
import { ServiceWorker } from "./ServiceWorker";

/** Mounted once in app/layout.tsx (inside <StoreProvider>): SW registration + offline notice. */
export function PwaRoot() {
  return (
    <>
      <ServiceWorker />
      <OfflineIndicator />
    </>
  );
}
