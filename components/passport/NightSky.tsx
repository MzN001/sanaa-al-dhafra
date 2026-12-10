/**
 * Decorative night sky for the off-season card: a faint Milky Way band, a
 * deterministic star field (same on server and client) and a thin crescent.
 * Twinkle uses Tailwind's `animate-pulse`; the global reduced-motion rule and
 * `motion-reduce:animate-none` stop it.
 */

import { useId } from "react";
import { cn } from "@/lib/cn";

type Star = { x: number; y: number; r: number; o: number; twinkle: boolean; dur: number; delay: number };

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 400;
const H = 240;
/** Milky Way axis: a diagonal through the card. */
const BAND_ANGLE = -24;

function makeStars(): Star[] {
  const rnd = mulberry32(20270603);
  const round = (n: number) => Math.round(n * 10) / 10;
  const stars: Star[] = [];
  // Scattered field.
  for (let i = 0; i < 70; i++) {
    stars.push({
      x: round(rnd() * W),
      y: round(rnd() * H),
      r: round(0.35 + rnd() * 0.9),
      o: round(0.25 + rnd() * 0.6),
      twinkle: rnd() < 0.3,
      dur: round(2.4 + rnd() * 3.2),
      delay: round(rnd() * 4),
    });
  }
  // Denser, finer dust along the band.
  const rad = (BAND_ANGLE * Math.PI) / 180;
  for (let i = 0; i < 90; i++) {
    const along = (rnd() - 0.5) * W * 1.3;
    const across = (rnd() + rnd() + rnd() - 1.5) * 26;
    stars.push({
      x: round(W / 2 + along * Math.cos(rad) - across * Math.sin(rad)),
      y: round(H / 2 + along * Math.sin(rad) + across * Math.cos(rad)),
      r: round(0.25 + rnd() * 0.45),
      o: round(0.2 + rnd() * 0.45),
      twinkle: rnd() < 0.15,
      dur: round(3 + rnd() * 3),
      delay: round(rnd() * 4),
    });
  }
  return stars.filter((s) => s.x >= 0 && s.x <= W && s.y >= 0 && s.y <= H);
}

const STARS = makeStars();

export function StarField({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg aria-hidden focusable="false" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={cn("pointer-events-none", className)}>
      <defs>
        <radialGradient id={`mw-${uid}`}>
          <stop offset="0%" style={{ stopColor: "var(--glass-fg)", stopOpacity: 0.16 }} />
          <stop offset="55%" style={{ stopColor: "var(--glass-fg)", stopOpacity: 0.05 }} />
          <stop offset="100%" style={{ stopColor: "var(--glass-fg)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`warm-${uid}`}>
          <stop offset="0%" style={{ stopColor: "var(--terracotta)", stopOpacity: 0.14 }} />
          <stop offset="100%" style={{ stopColor: "var(--terracotta)", stopOpacity: 0 }} />
        </radialGradient>
        <filter id={`blur-${uid}`} x="-20%" y="-50%" width="140%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
      </defs>
      <g transform={`rotate(${BAND_ANGLE} ${W / 2} ${H / 2})`} filter={`url(#blur-${uid})`}>
        <ellipse cx={W / 2} cy={H / 2} rx={W * 0.7} ry={34} fill={`url(#mw-${uid})`} />
        <ellipse cx={W / 2 + 40} cy={H / 2 + 4} rx={W * 0.3} ry={18} fill={`url(#warm-${uid})`} />
      </g>
      <g fill="white">
        {STARS.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r}
            opacity={s.o}
            className={s.twinkle ? "animate-pulse motion-reduce:animate-none" : undefined}
            style={s.twinkle ? { animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s` } : undefined}
          />
        ))}
      </g>
    </svg>
  );
}

/** Thin crescent beside a dark new-moon disc. */
export function Crescent({ className }: { className?: string }) {
  return (
    <svg aria-hidden focusable="false" viewBox="0 0 64 64" className={className}>
      <circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" strokeOpacity={0.22} strokeWidth="1" />
      <path d="M32 8 A24 24 0 0 0 32 56 A20 24 0 0 1 32 8 Z" fill="currentColor" fillOpacity={0.9} />
    </svg>
  );
}
