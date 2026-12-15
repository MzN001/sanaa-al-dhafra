import type { Metadata } from "next";
import { PlanScreen } from "@/components/landing/PlanScreen";

export const metadata: Metadata = { title: "Plan Your Trip" };

export default function Page() {
  return <PlanScreen />;
}
