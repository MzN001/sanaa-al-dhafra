import type { Metadata } from "next";
import { ClientRedirect } from "@/components/shell/ClientRedirect";

/** /host → /voice-sell/ (client redirect). components/host/* is PARKED (reference for the Voice Listing flow). */
export const metadata: Metadata = { title: "Voice Listing", robots: { index: false } };

export default function HostRedirect() {
  return <ClientRedirect to="/voice-sell/" />;
}
