import { SaduBand } from "@/components/brand/SaduBand";

/** Photo-less listings get a quiet typographic panel: hairline hatching over a Sadu strip, no pictorial drawing. */
export function QuietPanel() {
  return (
    <div aria-hidden className="absolute inset-0 flex flex-col justify-end bg-[repeating-linear-gradient(135deg,transparent_0_7px,color-mix(in_oklab,var(--ink)_9%,transparent)_7px_8px)]">
      <SaduBand variant="band" tone="accent" height={8} />
    </div>
  );
}
