import type { Metadata } from "next";
import { OrdersScreen } from "@/components/checkout/OrdersScreen";

export const metadata: Metadata = { title: "My orders & passes" };

export default function OrdersPage() {
  return <OrdersScreen />;
}
