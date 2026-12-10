"use client";

import { Info } from "lucide-react";
import type { Host } from "@/data/aldhafra";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { useStrings, useT } from "@/lib/i18n";

export type DemoContactSheetProps = {
  host: Host;
  open: boolean;
  onClose: () => void;
  /** The WhatsApp message that would have been sent, if any. */
  message?: string;
};

/**
 * Shown instead of opening WhatsApp while DEMO_CONTACTS is on: the seeded hosts
 * and their numbers are invented, so a real wa.me link could reach a stranger.
 */
export function DemoContactSheet({ host, open, onClose, message }: DemoContactSheetProps) {
  const { l } = useT();
  const s = useStrings({
    en: {
      title: "Sample listing",
      body: "{name} is a sample host, so this demo does not open a real WhatsApp chat. Real hosts will be reachable here once they join.",
      wouldSend: "Your message would say",
      ok: "Got it",
    },
    ar: {
      title: "قائمة تجريبية",
      body: "{name} مضيف تجريبي، لذلك لا يفتح هذا العرض محادثة واتساب حقيقية. سيتاح التواصل مع المضيفين الحقيقيين هنا بعد انضمامهم.",
      wouldSend: "نص رسالتك سيكون",
      ok: "فهمت",
    },
  });

  return (
    <Sheet
      open={open}
      onClose={onClose}
      size="sm"
      title={s.title}
      description={s.body.replace("{name}", l(host.name))}
      leading={
        <span aria-hidden className="mt-1 grid size-12 shrink-0 place-items-center rounded-full bg-terracotta-soft text-terracotta">
          <Info className="size-6" />
        </span>
      }
      footer={
        <Button variant="primary" onClick={onClose}>
          {s.ok}
        </Button>
      }
    >
      {message ? (
        <div className="rounded-card bg-sand-deep/70 px-5 py-4">
          <p className="text-sm text-ink-muted">{s.wouldSend}</p>
          <p className="mt-2 whitespace-pre-line">{message}</p>
        </div>
      ) : null}
    </Sheet>
  );
}
