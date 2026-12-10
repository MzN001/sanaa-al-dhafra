import type { Metadata } from "next";
import { MarketplaceScreen } from "@/components/marketplace/MarketplaceScreen";

export const metadata: Metadata = { title: "Marketplace" };

export default function Page() {
  return <MarketplaceScreen />;
}
