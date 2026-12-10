import type { Metadata } from "next";
import { PassportScreen } from "@/components/passport/PassportScreen";

export const metadata: Metadata = { title: "Passport" };

export default function PassportPage() {
  return <PassportScreen />;
}
