import type { ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Callout, ClipFrame, Ring, Shots, Subtitles, arText, glass, pingPong, prog } from "./parts";
import { PinnedScreen, buildTrack } from "./pinned";
import type { RawTrack } from "./pinned";
import scanTrack from "./tracks/p-scan.json";
import overTrack from "./tracks/p-over.json";
import { OVER_FROM, SCAN_FROM } from "./tracks/ranges";
import type { Shot } from "./parts";
import { C, FONT, FONT_AR, H, T, W, sec } from "./theme";
import voiceover from "./voiceover.json";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inOut = Easing.bezier(0.65, 0, 0.35, 1);


/* ------------------------------------------------------------------ */
/* Scene 1 — Liwa Festival, QR scan, dive into the phone                */
/* ------------------------------------------------------------------ */

/** The animated clips are 24 fps; the video is 30 fps. */
const CLIP_SPEED = 24 / 30;
const TILT_END = 240; // opening tilt down over the festival painting (8 s)
const SCAN_END = TILT_END + 300; // scan, then over the shoulder into the phone (10 s)

/** Big chapter line, lower left. Frames are absolute. */
function Chapter({ from, to, kicker, title }: { from: number; to: number; kicker: string; title: string }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < from || frame > to) return null;
  const a = spring({ frame: frame - from, fps, config: { damping: 200 } });
  const b = spring({ frame: frame - from - 8, fps, config: { damping: 200 } });
  const out = interpolate(frame, [to - 14, to], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: out }}>
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(8,18,13,0.72) 0%, rgba(8,18,13,0) 46%)" }} />
      <div style={{ position: "absolute", left: 90, bottom: 190, color: "#fff", fontFamily: FONT }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, fontWeight: 700, letterSpacing: 6, textTransform: "uppercase", color: C.gold, opacity: a }}>
          <span style={{ width: 70 * a, height: 4, background: C.gold, borderRadius: 4 }} />
          {kicker}
        </div>
        <div style={{ marginTop: 12, fontSize: 92, fontWeight: 700, letterSpacing: -2.2, lineHeight: 1.02, opacity: b, transform: `translateY(${(1 - b) * 36}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.45)" }}>{title}</div>
      </div>
    </AbsoluteFill>
  );
}

const SCAN_TRACK = buildTrack(scanTrack as RawTrack, SCAN_FROM);
const OVER_TRACK = buildTrack(overTrack as RawTrack, OVER_FROM);
/** Clip frame from which the full site starts taking over the picture. */
const SCAN_SITE_FROM = SCAN_TRACK.last + 10;
const OVER_SITE_FROM = OVER_TRACK.last + 10;
const FEST_H = 2561;

function Scene1() {
  const frame = useCurrentFrame();
  const scanAt = (frame - TILT_END) * CLIP_SPEED;
  const site = interpolate(scanAt, [SCAN_SITE_FROM, 241], [0, 1], clamp);
  const settle = prog(frame, SCAN_END - 20, T.s2 - 10, inOut);
  // Opening: tilt down from the sunset sky onto the festival.
  const tilt = prog(frame, 0, TILT_END, Easing.bezier(0.45, 0, 0.25, 1));
  return (
    <AbsoluteFill style={{ backgroundColor: "#fff" }}>
      {frame < TILT_END + 16 && (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          <Img src={staticFile("scenes/p-festival-full.jpg")} style={{ position: "absolute", left: 0, top: 0, width: W, height: FEST_H, transformOrigin: "50% 70%", transform: `translateY(${-(FEST_H - H) * tilt}px) scale(${1.04 + 0.1 * tilt})` }} />
        </AbsoluteFill>
      )}
      {frame >= TILT_END && (
        <AbsoluteFill style={{ opacity: interpolate(frame, [TILT_END, TILT_END + 16], [0, 1], clamp) }}>
          <ClipFrame name="p-scan" count={241} at={scanAt} />
          <PinnedScreen track={SCAN_TRACK} at={Math.min(scanAt, 240)} src="screens/phone-home.png" opacity={interpolate(scanAt, [SCAN_TRACK.first - 1, SCAN_TRACK.first + 4], [0, 1], clamp)} />
        </AbsoluteFill>
      )}
      {site > 0 && (
        <AbsoluteFill style={{ opacity: site, transform: `scale(${1.22 - 0.22 * settle})` }}>
          <Img src={staticFile("screens/home-welcome.png")} style={{ width: W, height: H }} />
        </AbsoluteFill>
      )}
      <Chapter from={24} to={TILT_END - 6} kicker="December · Al Dhafra" title="Liwa Festival" />
      <Chapter from={TILT_END + 30} to={TILT_END + 190} kicker="The idea" title="One scan on a shop wall." />
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 2 — the real site: comfort bar, trip planner, marketplace      */
/* ------------------------------------------------------------------ */

const full = { s: 1, x: 0.5, y: 0.5 };
const S2: Shot[] = [
  { src: "screens/home.png", from: T.s2, to: T.s2 + 97, a: full, b: { s: 1.45, x: 0.55, y: 0.1 } },
  { src: "screens/home-large-text.png", from: T.s2 + 97, to: T.s2 + 157, a: { s: 1.45, x: 0.55, y: 0.1 }, b: { s: 1.15, x: 0.45, y: 0.35 } },
  { src: "screens/home-contrast.png", from: T.s2 + 157, to: T.s2 + 209, a: { s: 1.15, x: 0.45, y: 0.35 }, b: { s: 1.15, x: 0.5, y: 0.35 } },
  { src: "screens/home-arabic.png", from: T.s2 + 209, to: T.s2 + 266, a: { s: 1.15, x: 0.5, y: 0.35 }, b: { s: 1.3, x: 0.55, y: 0.3 } },
  { src: "screens/plan.png", from: T.s2 + 266, to: T.s2 + 330, a: full, b: { s: 1.55, x: 0.33, y: 0.42 } },
  { src: "screens/plan-4x4.png", from: T.s2 + 330, to: T.s2 + 387, a: { s: 1.55, x: 0.33, y: 0.42 } },
  { src: "screens/plan-result.png", from: T.s2 + 387, to: T.s2 + 508, a: { s: 1.3, x: 0.38, y: 0.6 }, b: { s: 1.3, x: 0.38, y: 0.8 } },
  { src: "screens/explore.png", from: T.s2 + 508, to: T.s2 + 628, a: full, b: { s: 1.2, x: 0.42, y: 0.5 } },
  { src: "screens/market.png", from: T.s2 + 628, to: T.s3, a: full, b: { s: 1.22, x: 0.5, y: 0.66 } },
];
const TOWNS = ["Liwa", "Mezairaa", "Madinat Zayed", "Al Marfa", "Ghayathi", "Al Sila'", "Delma Island"];

function Scene2() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = T.s2;
  return (
    <AbsoluteFill>
      <Shots shots={S2} />
      <Callout from={b + 16} to={b + 258} y={770} title="Comfort bar on every page" sub="Large text · Sunlight contrast · Read aloud · Easy access & family · Arabic / English" />
      <Callout from={b + 274} to={b + 379} y={64} x={1080} title="AI road-trip planner" sub="Normal sedan or 4x4, and the time you have" />
      <Callout from={b + 395} to={b + 499} y={64} x={1080} title="A safe route between real local places" sub="Each stop has its own contact details" />
      <Callout from={b + 516} to={b + 620} title="Across all of Al Dhafra" />
      <Callout from={b + 644} to={T.s3 - 8} title="Marketplace" sub="Products: Request delivery / pickup   ·   Experiences: Register / book spot" />
      {/* towns */}
      <div style={{ position: "absolute", left: 64, right: 64, bottom: 150, display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center" }}>
        {TOWNS.map((town, i) => {
          const at = b + 524 + i * 12;
          const s = spring({ frame: frame - at, fps, config: { damping: 14 } });
          const out = interpolate(frame, [b + 612, b + 624], [1, 0], clamp);
          if (frame < at || frame > b + 624) return null;
          return (
            <div
              key={town}
              style={{ padding: "14px 28px", borderRadius: 999, background: C.alabaster, border: `2px solid ${C.emerald}`, color: C.emerald, fontFamily: FONT, fontSize: 32, fontWeight: 600, opacity: s * out, transform: `scale(${0.6 + 0.4 * s})`, boxShadow: "0 10px 30px rgba(10,25,18,0.25)" }}
            >
              {town}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 3 — out of the phone to the shopkeeper; voice becomes a listing */
/* ------------------------------------------------------------------ */

const AR_WORDS = "عسل سدر طبيعي من ليوا وتمور خلاص، السعر ٩٠ درهم والتوصيل متاح لكل الإمارات".split(" ");

/** Scene 3 timing: over-the-shoulder pull-out, he speaks, over-the-shoulder push back in. */
const OVER_LEN = 190; // the 10 s camera move, played a little faster
const OVER_SPEED = 240 / OVER_LEN;
const CALM0 = T.s3 + OVER_LEN; // he starts speaking
const IN0 = T.s4 - OVER_LEN; // camera heads back into the phone

function Scene3() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const speak0 = CALM0 + 20;
  const panel0 = CALM0 + 200;
  const ui = interpolate(frame, [IN0 - 34, IN0 - 12], [1, 0], clamp);
  const panelIn = spring({ frame: frame - panel0, fps, config: { damping: 20, stiffness: 90 } }) * ui;
  const speaking = interpolate(frame, [speak0, speak0 + 20, panel0 + 60, panel0 + 110], [0, 1, 1, 0.25], clamp);
  const shown = Math.floor(interpolate(frame, [speak0 + 10, speak0 + 190], [0, AR_WORDS.length], clamp));
  const cardIn = spring({ frame: frame - speak0, fps, config: { damping: 18 } }) * ui;
  const step = (n: number) => spring({ frame: frame - (panel0 + 40 + n * 100), fps, config: { damping: 16 } });

  let picture;
  if (frame < CALM0) {
    // Out of the site: the same over-the-shoulder move as scene 1, run backwards.
    const at = Math.max(0, 240 - (frame - T.s3) * OVER_SPEED);
    picture = (
      <>
        <ClipFrame name="p-over" count={241} at={at} />
        <PinnedScreen track={OVER_TRACK} at={at} src="screens/phone-market.png" opacity={interpolate(at, [OVER_TRACK.first - 1, OVER_TRACK.first + 5], [0, 1], clamp)} />
        <AbsoluteFill style={{ opacity: interpolate(at, [OVER_SITE_FROM, 238], [0, 1], clamp), transform: `scale(${1 + 0.2 * interpolate(at, [OVER_SITE_FROM, 240], [1, 0], clamp)})` }}>
          <Img src={staticFile("screens/market.png")} style={{ width: W, height: H }} />
        </AbsoluteFill>
      </>
    );
  } else if (frame < IN0) {
    // He records his listing. Plays once, then drifts gently over his last two calm seconds.
    const played = (frame - CALM0) * CLIP_SPEED;
    const at = played <= 240 ? played : 240 - pingPong((played - 240) * 0.4, 50);
    picture = (
      <AbsoluteFill style={{ transform: `translateX(${-150 * panelIn}px) scale(${1 + 0.16 * panelIn})` }}>
        <ClipFrame name="p-talk" count={241} at={at} />
      </AbsoluteFill>
    );
  } else {
    // Back into the site, the same way the first scene went in.
    const at = Math.min(240, (frame - IN0) * OVER_SPEED);
    picture = (
      <>
        <ClipFrame name="p-over" count={241} at={at} />
        <PinnedScreen track={OVER_TRACK} at={at} src="screens/phone-market.png" opacity={interpolate(at, [OVER_TRACK.first - 1, OVER_TRACK.first + 5], [0, 1], clamp)} />
        <AbsoluteFill style={{ opacity: interpolate(at, [OVER_SITE_FROM, 238], [0, 1], clamp), transform: `scale(${1 + 0.2 * interpolate(at, [OVER_SITE_FROM, 240], [1, 0], clamp)})` }}>
          <Img src={staticFile("screens/hub.png")} style={{ width: W, height: H }} />
        </AbsoluteFill>
        {/* soften the cut from the talking shot */}
        <AbsoluteFill style={{ opacity: interpolate(frame, [IN0, IN0 + 10], [1, 0], clamp) }}>
          <ClipFrame name="p-talk" count={241} at={240 - pingPong(((IN0 - CALM0) * CLIP_SPEED - 240) * 0.4, 50)} />
        </AbsoluteFill>
      </>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#fff" }}>
      {picture}

      {/* live transcription */}
      {frame >= speak0 && (
        <div style={{ ...glass, position: "absolute", left: 60, top: 690, width: 900, padding: "24px 32px 28px", opacity: cardIn, transform: `translateY(${(1 - cardIn) * 30}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 24, fontWeight: 600, color: C.emeraldSoft, letterSpacing: 0.6, textTransform: "uppercase" }}>
            <span style={{ width: 14, height: 14, borderRadius: 14, background: "#d14b3a", opacity: 0.5 + 0.5 * Math.sin(frame / 5) }} />
            Speaking Arabic · live transcription
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 30, marginLeft: 8, opacity: speaking }}>
              {Array.from({ length: 11 }).map((_, i) => (
                <span key={i} style={{ width: 5, borderRadius: 5, background: C.emeraldSoft, height: 6 + 24 * Math.abs(Math.sin(frame / 4.2 + i * 0.9) * Math.cos(frame / 7 + i * 0.4)) }} />
              ))}
            </span>
          </div>
          <div style={{ ...arText, marginTop: 14, fontSize: 44, lineHeight: 1.55, fontWeight: 500, minHeight: 136 }}>
            {AR_WORDS.slice(0, shown).join(" ")}
            {shown < AR_WORDS.length && <span style={{ opacity: Math.sin(frame / 4) > 0 ? 1 : 0, color: C.emeraldSoft }}> ▍</span>}
          </div>
        </div>
      )}

      {/* what Sanaa builds from it */}
      {frame >= panel0 && (
        <div style={{ ...glass, position: "absolute", right: 40, top: 44, width: 860, height: 900, padding: 30, opacity: panelIn, transformOrigin: "100% 0", transform: `translateX(${(1 - panelIn) * 120}px) scale(0.84)` }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: C.emerald, letterSpacing: -0.3 }}>Sanaa builds the listing</div>
          <div style={{ fontSize: 22, color: "#55615b", marginTop: 4 }}>From one spoken sentence, in Arabic and English</div>

          {/* real review card, cropped from the live listing flow */}
          <div style={{ position: "absolute", left: 30, top: 126, width: 384, opacity: step(0), transform: `scale(${0.9 + 0.1 * step(0)})`, transformOrigin: "0 0" }}>
            <div style={{ width: 384, height: 468, overflow: "hidden", borderRadius: 22, border: "1.5px solid rgba(30,63,50,0.25)", boxShadow: "0 12px 30px rgba(10,25,18,0.18)", position: "relative" }}>
              <Img src={staticFile("screens/voice-review-2.png")} style={{ position: "absolute", width: W * 0.64, height: H * 0.64, left: -660 * 0.64, top: -200 * 0.64 }} />
            </div>
            <div style={{ marginTop: 10, fontSize: 19, color: "#55615b" }}>Real screen from the site's listing flow</div>
          </div>

          {/* bilingual title + price */}
          <div style={{ position: "absolute", left: 440, top: 126, width: 390, opacity: step(1), transform: `translateY(${(1 - step(1)) * 24}px)` }}>
            <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: 1.6, color: C.gold }}>BILINGUAL STOREFRONT</div>
            <div style={{ marginTop: 8, fontSize: 32, fontWeight: 700, lineHeight: 1.2 }}>Honey &amp; Dates in Liwa</div>
            <div style={{ ...arText, fontSize: 32, fontWeight: 600, marginTop: 6 }}>عسل وتمور في ليوا</div>
            <div style={{ marginTop: 12, display: "inline-block", padding: "8px 20px", borderRadius: 999, background: C.emerald, color: "#fff", fontSize: 30, fontWeight: 700 }}>AED 90</div>
          </div>

          {/* WhatsApp share message */}
          <div style={{ position: "absolute", left: 440, top: 372, width: 390, opacity: step(2), transform: `translateY(${(1 - step(2)) * 24}px)` }}>
            <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: 1.6, color: C.gold }}>WHATSAPP SHARE MESSAGE</div>
            <div style={{ marginTop: 10, padding: "16px 20px", borderRadius: "22px 22px 22px 6px", background: "#dcf8c6", fontSize: 23, lineHeight: 1.4, color: "#10301f", boxShadow: "0 8px 20px rgba(10,25,18,0.12)" }}>
              Honey &amp; Dates in Liwa · AED 90
              <div style={{ ...arText, fontSize: 23 }}>عسل وتمور في ليوا</div>
              <div style={{ color: "#1a6fb5", marginTop: 4 }}>sanaa-al-dhafra.vercel.app</div>
            </div>
          </div>

          {/* QR counter card */}
          <div style={{ position: "absolute", left: 30, top: 650, width: 800, display: "flex", alignItems: "center", gap: 24, opacity: step(3), transform: `translateY(${(1 - step(3)) * 24}px)` }}>
            <div style={{ width: 170, height: 170, borderRadius: 18, background: "#fff", border: "1.5px solid rgba(30,63,50,0.25)", overflow: "hidden", flexShrink: 0 }}>
              <Img src={staticFile("qr.png")} style={{ width: 170, height: 201 }} />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: 1.6, color: C.gold }}>PRINTABLE QR COUNTER CARD</div>
              <div style={{ fontSize: 26, lineHeight: 1.35, marginTop: 6 }}>Customers scan it at the shop counter to open the listing.</div>
              <div style={{ marginTop: 14, display: "inline-flex", alignItems: "center", gap: 12, padding: "10px 22px", borderRadius: 999, background: C.emeraldSoft, color: "#fff", fontSize: 26, fontWeight: 700, opacity: step(4), transform: `scale(${0.8 + 0.2 * step(4)})` }}>
                ✓ Published to the marketplace
              </div>
            </div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------------ */
/* Scene 4 — back into the site: seller hub, passport, return offer      */
/* ------------------------------------------------------------------ */

const S4: Shot[] = [
  { src: "screens/hub.png", from: T.hub, to: T.hub + 163, a: full, b: { s: 1.2, x: 0.38, y: 0.62 } },
  { src: "screens/hub-2.png", from: T.hub + 163, to: T.hub + 268, a: { s: 1.2, x: 0.38, y: 0.4 }, b: { s: 1.1, x: 0.42, y: 0.5 } },
  { src: "screens/passport.png", from: T.hub + 268, to: T.hub + 390, a: full, b: { s: 1.18, x: 0.5, y: 0.6 } },
  { src: "screens/passport-2.png", from: T.hub + 390, to: T.hub + 455, a: { s: 1.1, x: 0.5, y: 0.5 } },
  { src: "screens/passport-offseason.png", from: T.hub + 455, to: T.outro, a: full },
];

function Scene4() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < T.hub) {
    // Scene 3 ended with the seller hub filling the frame out of the phone.
    return (
      <AbsoluteFill>
        <Img src={staticFile("screens/hub.png")} style={{ width: W, height: H }} />
      </AbsoluteFill>
    );
  }
  const stampAt = T.hub + 293;
  const stamp = spring({ frame: frame - stampAt, fps, config: { damping: 11, stiffness: 170 } });
  const stampOut = interpolate(frame, [T.hub + 378, T.hub + 390], [1, 0], clamp);
  return (
    <AbsoluteFill>
      <Shots shots={S4} />
      <Callout from={T.hub + 8} to={T.hub + 260} y={770} title="Pro Seller Hub" sub="Listings, orders, bookings and QR cards in one place" />
      <Callout from={T.hub + 276} to={T.hub + 447} y={770} title="Six-town Explorer Passport" sub="A stamp for each town of Al Dhafra visited" />
      <Callout from={T.hub + 467} to={T.outro - 8} y={770} title="Off-season return offer" sub="A reason to come back when the festival is over" />
      <Ring from={T.hub + 475} to={T.outro - 8} rect={{ x: 176, y: 132, w: 1568, h: 632 }} />
      {frame >= stampAt && frame < T.hub + 390 && (
        <div
          style={{
            position: "absolute",
            right: 150,
            top: 250,
            width: 330,
            height: 330,
            borderRadius: "50%",
            border: `10px double ${C.emerald}`,
            color: C.emerald,
            background: "rgba(249,248,246,0.9)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONT,
            transform: `rotate(-12deg) scale(${2.4 - 1.4 * stamp})`,
            opacity: Math.min(1, stamp * 1.4) * stampOut,
            boxShadow: "0 20px 50px rgba(10,25,18,0.3)",
          }}
        >
          <div style={{ fontSize: 26, letterSpacing: 5, fontWeight: 600 }}>AL DHAFRA</div>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05 }}>LIWA</div>
          <div style={{ fontFamily: FONT_AR, fontSize: 40, fontWeight: 600 }}>ليوا</div>
          <div style={{ fontSize: 24, letterSpacing: 4, marginTop: 4, color: C.gold, fontWeight: 700 }}>✓ STAMPED</div>
        </div>
      )}
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------------ */
/* Closing card                                                         */
/* ------------------------------------------------------------------ */

function Outro() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - T.outro;
  const a = (d: number) => spring({ frame: f - d, fps, config: { damping: 200 } });
  const rise = (d: number) => ({ opacity: a(d), transform: `translateY(${(1 - a(d)) * 30}px)` });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 28% 30%, #2c5a47 0%, ${C.emerald} 46%, #12281f 100%)`, color: "#fff", fontFamily: FONT, opacity: interpolate(f, [0, 16], [0, 1], clamp) }}>
      <div style={{ position: "absolute", left: 130, top: 150, width: 1080 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34, ...rise(8) }}>
          <Img src={staticFile("logo-mark.png")} style={{ height: 170, filter: "brightness(0) invert(1)" }} />
          <div>
            <div style={{ fontSize: 70, fontWeight: 500, letterSpacing: 10 }}>SANAA AL DHAFRA</div>
            <div style={{ fontFamily: FONT_AR, fontSize: 62, fontWeight: 500, direction: "rtl", textAlign: "left" }}>صناعة الظفرة</div>
          </div>
        </div>
        <div style={{ marginTop: 80, fontSize: 66, fontWeight: 700, lineHeight: 1.15, letterSpacing: -0.8, ...rise(26) }}>
          From Visitors to <span style={{ color: C.mint }}>Lasting Opportunity</span>
        </div>
        <div style={{ marginTop: 26, display: "inline-flex", alignItems: "center", gap: 14, fontSize: 34, fontWeight: 600, color: C.gold, ...rise(42) }}>
          <span style={{ width: 16, height: 16, borderRadius: 16, background: C.gold }} />
          Track 2: Community
        </div>
        <div style={{ marginTop: 56, ...rise(58) }}>
          <span style={{ display: "inline-block", padding: "18px 38px", borderRadius: 999, background: C.alabaster, color: C.emerald, fontSize: 42, fontWeight: 700 }}>sanaa-al-dhafra.vercel.app</span>
        </div>
      </div>
      <div style={{ position: "absolute", right: 140, top: 210, width: 440, borderRadius: 34, overflow: "hidden", background: "#fff", boxShadow: "0 30px 80px rgba(0,0,0,0.45)", ...rise(34) }}>
        <Img src={staticFile("qr.png")} style={{ width: 440, display: "block" }} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------------ */

const CUES = voiceover.scenes.flatMap((s) => s.cues);

/** Music sits lower while the narrator is speaking. */
const VOICE_WINDOWS = voiceover.scenes.map((s) => [s.startSec * 30, (s.startSec + s.durationSec) * 30]);
function musicVolume(f: number) {
  let duck = 0;
  for (const [a, b] of VOICE_WINDOWS) duck = Math.max(duck, interpolate(f, [a - 18, a, b, b + 24], [0, 1, 1, 0], clamp));
  return (0.5 - 0.3 * duck) * interpolate(f, [T.end - 90, T.end - 6], [1, 0], clamp);
}

/** Scenes are written against absolute frame numbers (theme.ts), so they are simply shown in their window. */
function Between({ from, to, children }: { from: number; to: number; children: ReactNode }) {
  const frame = useCurrentFrame();
  return frame >= from && frame < to ? <>{children}</> : null;
}

export function SanaaDemo() {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0c1a14" }}>
      <Between from={T.s1} to={T.s2}>
        <Scene1 />
      </Between>
      <Between from={T.s2} to={T.s3}>
        <Scene2 />
      </Between>
      <Between from={T.s3} to={T.s4}>
        <Scene3 />
      </Between>
      <Between from={T.s4} to={T.outro}>
        <Scene4 />
      </Between>
      <Between from={T.outro} to={T.end}>
        <Outro />
      </Between>

      {voiceover.scenes.map((s) => (
        <Sequence key={s.id} from={sec(s.startSec)} layout="none">
          <Audio src={staticFile(s.file)} volume={1.9} />
        </Sequence>
      ))}
      <Audio src={staticFile("audio/music.wav")} volume={musicVolume} />
      <Subtitles cues={CUES} />
    </AbsoluteFill>
  );
}
