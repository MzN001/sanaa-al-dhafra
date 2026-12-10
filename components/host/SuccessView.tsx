"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check, Download, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SanaaMark } from "@/components/SanaaLogo";
import { Button } from "@/components/ui/Button";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { interpolate, useStrings, useT } from "@/lib/i18n";
import { EASE_OUT, SPRING_SOFT } from "@/lib/motion";
import type { Storefront } from "./generateStorefront";
import { buildQrCardSvg, downloadSvg, QR_SIZE, qrMatrix, qrPath, slugify } from "./qr";
import { HOST_STRINGS } from "./strings";

const QUIET = 2;

export function SuccessView({ storefront, onStartOver }: { storefront: Storefront; onStartOver: () => void }) {
  const { t } = useT();
  const s = useStrings(HOST_STRINGS);
  const reduced = useReducedMotion();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [reduced]);

  const save = () => {
    const svg = buildQrCardSvg({
      name: storefront.en.name,
      taglineEn: storefront.en.tagline,
      taglineAr: storefront.ar.tagline,
      townEn: storefront.en.townName,
      townAr: storefront.ar.townName,
      seed: storefront.seed,
      previewNoteEn: HOST_STRINGS.en.qrPreviewNote,
      previewNoteAr: HOST_STRINGS.ar.qrPreviewNote,
      scanEn: HOST_STRINGS.en.scanEn,
      scanAr: HOST_STRINGS.en.scanAr,
    });
    downloadSvg(svg, `sanaa-qr-${slugify(storefront.en.name)}.svg`);
    setSaved(true);
  };

  return (
    <div className="flex flex-col items-center text-center">
      {/* Emerald check with a soft ring pulse */}
      <div className="relative grid size-20 place-items-center">
        {!reduced &&
          [0, 0.5].map((d) => (
            <motion.span
              key={d}
              aria-hidden
              className="absolute inset-0 rounded-full border-2 border-emerald"
              initial={{ scale: 1, opacity: 0.6 }}
              animate={{ scale: 2, opacity: 0 }}
              transition={{ duration: 1.6, ease: "easeOut", delay: 0.2 + d, repeat: 1, repeatDelay: 0.4 }}
            />
          ))}
        <motion.span
          aria-hidden
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SPRING_SOFT}
          className="relative grid size-20 place-items-center rounded-full bg-emerald text-on-emerald shadow-lift"
        >
          <Check className="size-10" strokeWidth={2.6} />
        </motion.span>
      </div>

      <h2 ref={headingRef} tabIndex={-1} className="mt-7 scroll-mt-28 text-[1.75rem] font-semibold outline-none sm:text-[2rem]">
        {t("host.successTitle")}
      </h2>
      <p className="mt-3 max-w-[52ch] text-lg text-ink-muted">{t("host.successBody")}</p>
      <SpeakButton text={`${t("host.successTitle")} ${t("host.successBody")}`} className="mt-5" />

      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ ...SPRING_SOFT, delay: 0.15 }}
        className="mt-10 w-full max-w-[23rem]"
      >
        <QrCard storefront={storefront} label={interpolate(s.qrAlt, { name: storefront.en.name })} note={s.qrPreviewNote} />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE_OUT, delay: 0.45 }}
        className="mt-10 grid w-full grid-cols-1 gap-3 sm:w-auto sm:grid-cols-2"
      >
        <Button variant="accent" size="lg" icon={Download} onClick={save}>
          {t("host.saveQr")}
        </Button>
        <Button variant="secondary" size="lg" icon={RotateCcw} onClick={onStartOver}>
          {t("host.startOver")}
        </Button>
      </motion.div>
      <p role="status" className="mt-4 min-h-7 text-[0.9375rem] font-medium text-emerald">
        {saved ? s.saved : ""}
      </p>
    </div>
  );
}

/** On-screen, printable-looking QR card (tokens; the download uses buildQrCardSvg). Stays light ("paper") in dark mode so it scans. */
function QrCard({ storefront, label, note }: { storefront: Storefront; label: string; note: string }) {
  const units = QR_SIZE + QUIET * 2;
  const d = useMemo(() => qrPath(qrMatrix(storefront.seed), QUIET), [storefront.seed]);
  const S = HOST_STRINGS;

  return (
    <figure className="paper rounded-[1.75rem] border border-line bg-card p-6 text-ink shadow-lift sm:p-7">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
        <span className="flex items-center gap-2">
          <SanaaMark size={36} />
          <span lang="en" dir="ltr" className="text-[0.9375rem] font-semibold">
            Sanaa Al Dhafra
          </span>
        </span>
        <span lang="ar" dir="rtl" className="text-[0.9375rem] font-semibold">
          صناعة الظفرة
        </span>
      </div>

      <p className="mt-5 text-[1.375rem] font-semibold leading-tight break-words" dir="auto">
        {storefront.en.name}
      </p>
      {storefront.ar.name !== storefront.en.name && (
        <p lang="ar" dir="rtl" className="text-[1.25rem] font-semibold leading-tight break-words">
          {storefront.ar.name}
        </p>
      )}
      <p lang="en" dir="ltr" className="mt-1 text-[0.9375rem] text-ink-muted">
        {storefront.en.tagline}
      </p>
      <p lang="ar" dir="rtl" className="text-[0.9375rem] text-ink-muted">
        {storefront.ar.tagline}
      </p>

      <div className="mx-auto mt-5 w-full max-w-[15rem] rounded-2xl border border-line bg-sand p-2.5">
        <svg viewBox={`0 0 ${units} ${units}`} role="img" aria-label={label} shapeRendering="crispEdges" className="block aspect-square w-full rounded-lg bg-card">
          <path d={d} fill="currentColor" />
        </svg>
      </div>

      <figcaption className="mt-5 flex flex-col gap-0.5">
        <span lang="en" dir="ltr" className="font-semibold">
          {S.en.scanEn}
        </span>
        <span lang="ar" dir="rtl" className="font-semibold">
          {S.en.scanAr}
        </span>
        <span className="mt-2 text-[0.9375rem] text-ink-muted">
          <span lang="en">{storefront.en.townName}</span> · <span lang="ar">{storefront.ar.townName}</span>
        </span>
        <span className="mt-3 text-sm text-ink-muted">{note}</span>
      </figcaption>
    </figure>
  );
}
