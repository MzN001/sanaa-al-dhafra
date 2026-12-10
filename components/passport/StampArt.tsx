"use client";

/**
 * Hand-drawn passport stamps: a rosette with a double ring, the town name in
 * English (top arc) and Arabic (bottom arc), and a tiny motif per town.
 * All drawn in `currentColor`, so the ink tone comes from a text-* class.
 */

import { useId } from "react";
import type { Bilingual } from "@/lib/i18n";
import type { TownId } from "@/data/aldhafra";

/** Per-town look: ink tone and the slight angle the stamp lands at. */
export const STAMP_STYLE: Record<TownId, { tone: "terracotta" | "emerald"; angle: number; seed: number }> = {
  liwa: { tone: "terracotta", angle: -8, seed: 3 },
  "madinat-zayed": { tone: "terracotta", angle: 6, seed: 7 },
  "al-marfa": { tone: "emerald", angle: -5, seed: 11 },
  ghayathi: { tone: "emerald", angle: 9, seed: 13 },
  "al-sila": { tone: "terracotta", angle: -11, seed: 17 },
  delma: { tone: "emerald", angle: 4, seed: 19 },
};

export const toneClass = (tone: "terracotta" | "emerald") => (tone === "terracotta" ? "text-terracotta" : "text-emerald");

/** Motifs live inside the inner ring (centre 60,60; roughly the 40–80 box). */
export function StampMotif({ town }: { town: TownId }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (town) {
    case "liwa": // dunes under a low sun
      return (
        <g {...common}>
          <circle cx="68" cy="50" r="4.5" fill="currentColor" stroke="none" />
          <path d="M41 69 C47 61 55 60 61 65 C66 69 72 69 79 63" />
          <path d="M46 76 C54 71 63 71 74 76" strokeWidth={1.8} />
        </g>
      );
    case "madinat-zayed": // fort tower with crenellations and an arched door
      return (
        <g {...common}>
          <path d="M47 76 V56 H51 V51 H55 V56 H58 V51 H62 V56 H65 V51 H69 V56 H73 V76" />
          <path d="M56 76 V69 A4 4 0 0 1 64 69 V76" />
          <path d="M41 76 H79" />
          <path d="M53 62 V64 M67 62 V64" strokeWidth={1.8} />
        </g>
      );
    case "al-marfa": // dhow on the water
      return (
        <g {...common}>
          <path d="M60 66 V43" />
          <path d="M60 45 L73 63 H60" fill="currentColor" fillOpacity={0.18} />
          <path d="M42 66 H78 L72 73 H48 Z" />
          <path d="M42 79 q4.5 -3 9 0 t9 0 t9 0 t9 0" strokeWidth={1.8} />
        </g>
      );
    case "ghayathi": // ghaf / date palm on the sand
      return (
        <g {...common}>
          <path d="M60 77 C60 70 61.5 62 60 54" />
          <path d="M60 54 C54 48 48 49 43 54" />
          <path d="M60 54 C66 48 72 49 77 54" />
          <path d="M60 54 C56 46 52 43 47 43" />
          <path d="M60 54 C64 46 68 43 73 43" />
          <path d="M44 78 C52 75 68 75 76 78" strokeWidth={1.8} />
        </g>
      );
    case "al-sila": // border gate by the shore
      return (
        <g {...common}>
          <path d="M47 74 V57 A13 13 0 0 1 73 57 V74" />
          <path d="M54 74 V60 A6 6 0 0 1 66 60 V74" strokeWidth={1.8} />
          <path d="M44 74 H76" />
          <path d="M41 80 q4.75 -3 9.5 0 t9.5 0 t9.5 0 t9.5 0" strokeWidth={1.8} />
        </g>
      );
    case "delma": // pearl in an open shell over the island
      return (
        <g {...common}>
          <circle cx="60" cy="52" r="5.5" fill="currentColor" fillOpacity={0.2} />
          <path d="M57.8 50.2 a2.6 2.6 0 0 1 2.6 -1.4" strokeWidth={1.4} />
          <path d="M48 58 C51 66 69 66 72 58" />
          <path d="M43 72 C50 64 70 64 77 72" />
          <path d="M41 79 q4.75 -3 9.5 0 t9.5 0 t9.5 0 t9.5 0" strokeWidth={1.8} />
        </g>
      );
  }
}

export type InkStampProps = {
  town: TownId;
  name: Bilingual;
  /** Skip the ink-texture filter (high contrast). */
  plain?: boolean;
  className?: string;
};

/** The full inked stamp (decorative; the cell names the town in text). */
export function InkStamp({ town, name, plain, className }: InkStampProps) {
  const uid = useId().replace(/:/g, "");
  const filterId = `ink-${uid}`;
  const topId = `top-${uid}`;
  const bottomId = `bottom-${uid}`;
  const { seed } = STAMP_STYLE[town];

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden focusable="false">
      <defs>
        {!plain && (
          <filter id={filterId} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed} result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.8" xChannelSelector="R" yChannelSelector="G" result="rough" />
            {/* Speckle mask: knocks tiny holes in the ink like a real rubber stamp. */}
            <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5 3.7" result="speckle" />
            <feComposite in="rough" in2="speckle" operator="in" />
          </filter>
        )}
        <path id={topId} d="M19 60 A41 41 0 0 1 101 60" />
        <path id={bottomId} d="M12 60 A48 48 0 0 0 108 60" />
      </defs>
      <g filter={plain ? undefined : `url(#${filterId})`} opacity={plain ? 1 : 0.92}>
        <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="2.6" />
        <circle cx="60" cy="60" r="52.5" fill="none" stroke="currentColor" strokeWidth="0.9" />
        <circle cx="60" cy="60" r="36" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="0.6" strokeDasharray="1.5 2.2" />
        <text fill="currentColor" fontSize="9.5" fontWeight={700} letterSpacing="1.4" textAnchor="middle" direction="ltr">
          <textPath href={`#${topId}`} startOffset="50%">
            {name.en.toUpperCase()}
          </textPath>
        </text>
        <text fill="currentColor" fontSize="10" fontWeight={700} textAnchor="middle" direction="rtl">
          <textPath href={`#${bottomId}`} startOffset="50%">
            {name.ar}
          </textPath>
        </text>
        {/* separators at 9 and 3 o'clock */}
        <path d="M15 60 l2.5 -2.5 l2.5 2.5 l-2.5 2.5 Z M100 60 l2.5 -2.5 l2.5 2.5 l-2.5 2.5 Z" fill="currentColor" />
        <StampMotif town={town} />
      </g>
    </svg>
  );
}

/** Empty slot waiting for a stamp: the dashed ring. */
export function DashedRing({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden focusable="false">
      <circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" strokeLinecap="round" />
    </svg>
  );
}

/** A faint preview of the motif inside an empty slot. */
export function GhostMotif({ town, className }: { town: TownId; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden focusable="false">
      <g opacity={0.24}>
        <circle cx="60" cy="60" r="36" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <StampMotif town={town} />
      </g>
    </svg>
  );
}
