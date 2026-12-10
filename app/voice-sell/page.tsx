import type { Metadata } from "next";
import { VoiceSellScreen } from "@/components/voice/VoiceSellScreen";

export const metadata: Metadata = { title: "Voice Listing" };

export default function Page() {
  return <VoiceSellScreen />;
}
