import type { Metadata } from "next";
import { SellerHubScreen } from "@/components/seller/SellerHubScreen";

export const metadata: Metadata = { title: "Pro Seller Hub" };

export default function Page() {
  return <SellerHubScreen />;
}
