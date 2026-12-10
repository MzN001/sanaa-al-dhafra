import type { Metadata } from "next";
import { ClientRedirect } from "@/components/shell/ClientRedirect";

/** /directory → /marketplace/ (client redirect: works in the static export too). Old DirectoryScreen is parked. */
export const metadata: Metadata = { title: "Marketplace", robots: { index: false } };

export default function DirectoryRedirect() {
  return <ClientRedirect to="/marketplace/" />;
}
