import type { Metadata } from "next";
import { PrivacyScreen } from "@/components/privacy/PrivacyScreen";

export const metadata: Metadata = { title: "Privacy & data deletion" };

export default function PrivacyPage() {
  return <PrivacyScreen />;
}
