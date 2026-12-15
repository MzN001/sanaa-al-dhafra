import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, FONT_AR } from "../theme";
import timeline from "./timeline.json";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.4, 0, 0.2, 1);
const W = 1920, H = 1080;

const scene = (id: string) => timeline.scenes.find((s) => s.id === id)!;
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;

/* ------------------------------------------------------------------ */
/* Building blocks                                                      */
/* ------------------------------------------------------------------ */

function Background() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 22% 18%, #2b5c48 0%, #1E3F32 42%, #11261d 100%)" }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            width: 900,
            height: 900,
            borderRadius: "50%",
            left: [-200, 1150, 520][i] + Math.sin(frame / (140 + i * 30) + i) * 90,
            top: [520, -340, 620][i] + Math.cos(frame / (170 + i * 25) + i * 2) * 70,
            background: ["rgba(168,224,194,0.10)", "rgba(200,138,54,0.10)", "rgba(47,125,91,0.22)"][i],
            filter: "blur(90px)",
          }}
        />
      ))}
    </AbsoluteFill>
  );
}

type Cam = { s: number; x: number; y: number };
type Shot = { src: string; at: number; a: Cam; b?: Cam; until?: number };
const FULL: Cam = { s: 1, x: 0.5, y: 0.5 };
const CW = 1216, CH = 684, K = CW / 1920;

function camNumbers(c: Cam) {
  const tx = Math.min(0, Math.max(CW - CW * c.s, CW / 2 - c.x * CW * c.s));
  const ty = Math.min(0, Math.max(CH - CH * c.s, CH / 2 - c.y * CH * c.s));
  return { s: c.s, tx, ty };
}
function shotCam(sh: Shot, next: number, f: number) {
  const p = interpolate(f, [sh.at, sh.until ?? next], [0, 1], { ...clamp, easing: ease });
  const b = sh.b ?? sh.a;
  return camNumbers({ s: sh.a.s + (b.s - sh.a.s) * p, x: sh.a.x + (b.x - sh.a.x) * p, y: sh.a.y + (b.y - sh.a.y) * p });
}

type CursorKey = { f: number; x: number; y: number; click?: boolean };
type RingSpec = { from: number; to: number; x: number; y: number; w: number; h: number };

/** A browser window showing real screens of the site, with a camera, a cursor and highlight rings. `f` is the scene-local frame. */
function SiteWindow({ f, shots, cursor, rings, path = "", left = 640, top = 150, enter = 0 }: { f: number; shots: Shot[]; cursor?: CursorKey[]; rings?: RingSpec[]; path?: string; left?: number; top?: number; enter?: number }) {
  const { fps } = useVideoConfig();
  const inS = spring({ frame: f - enter, fps, config: { damping: 22, stiffness: 110 } });
  let active = 0;
  for (let i = 0; i < shots.length; i++) if (f >= shots[i].at) active = i;
  const cam = shotCam(shots[active], shots[active + 1]?.at ?? shots[active].at + 150, f);

  let cur: { x: number; y: number; press: number; ripple: number } | null = null;
  if (cursor && cursor.length && f >= cursor[0].f - 6) {
    let i = 0;
    while (i < cursor.length - 1 && f >= cursor[i + 1].f) i++;
    const a = cursor[i], b = cursor[Math.min(i + 1, cursor.length - 1)];
    const p = a === b ? 1 : interpolate(f, [a.f + 6, b.f], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.2, 1) });
    const sx = a.x + (b.x - a.x) * p, sy = a.y + (b.y - a.y) * p;
    const lastClick = [...cursor].reverse().find((k) => k.click && f >= k.f);
    const since = lastClick ? f - lastClick.f : 999;
    cur = { x: sx * K * cam.s + cam.tx, y: sy * K * cam.s + cam.ty, press: since < 5 ? 0.82 : 1, ripple: since };
  }

  return (
    <div style={{ position: "absolute", left, top, width: CW, opacity: Math.min(1, inS * 1.3), transform: `translateY(${(1 - inS) * 60}px) scale(${0.96 + 0.04 * inS})`, transformOrigin: "50% 60%" }}>
      <div style={{ borderRadius: 22, overflow: "hidden", background: "#F4F7F4", boxShadow: "0 50px 120px rgba(0,0,0,0.5), 0 0 0 1.5px rgba(255,255,255,0.14)" }}>
        <div style={{ height: 46, display: "flex", alignItems: "center", gap: 8, padding: "0 18px", background: "#E9EFEA", borderBottom: "1px solid rgba(30,63,50,0.14)" }}>
          {["#e0655b", "#e2b24a", "#5fb56a"].map((c) => (
            <span key={c} style={{ width: 12, height: 12, borderRadius: 12, background: c }} />
          ))}
          <div style={{ marginLeft: 18, flex: 1, maxWidth: 560, height: 28, borderRadius: 14, background: "#fff", display: "flex", alignItems: "center", padding: "0 16px", fontFamily: FONT, fontSize: 15, color: "#4b5a52" }}>
            sanaa-al-dhafra.vercel.app{path}
          </div>
        </div>
        <div style={{ position: "relative", width: CW, height: CH, overflow: "hidden", background: C.page }}>
          {shots.map((sh, i) => {
            if (i > active || i < active - 1) return null;
            const c = i === active ? cam : shotCam(sh, shots[i + 1].at, f);
            const op = i === active && i > 0 ? interpolate(f, [sh.at, sh.at + 9], [0, 1], clamp) : 1;
            return <Img key={sh.src + sh.at} src={staticFile(sh.src)} style={{ position: "absolute", left: 0, top: 0, width: CW, height: CH, transformOrigin: "0 0", transform: `translate(${c.tx}px, ${c.ty}px) scale(${c.s})`, opacity: op }} />;
          })}
          {rings?.map((r, i) => {
            if (f < r.from || f > r.to) return null;
            const a = interpolate(f, [r.from, r.from + 8, r.to - 8, r.to], [0, 1, 1, 0], clamp);
            const grow = spring({ frame: f - r.from, fps, config: { damping: 14 } });
            return (
              <div
                key={i}
                style={{ position: "absolute", left: r.x * K * cam.s + cam.tx - 8, top: r.y * K * cam.s + cam.ty - 8, width: r.w * K * cam.s + 16, height: r.h * K * cam.s + 16, borderRadius: 16, border: `4px solid ${C.gold}`, boxShadow: "0 0 26px rgba(200,138,54,0.8)", opacity: a, transform: `scale(${1.25 - 0.25 * grow})` }}
              />
            );
          })}
          {cur && (
            <>
              {cur.ripple < 16 && (
                <div style={{ position: "absolute", left: cur.x - 30, top: cur.y - 30, width: 60, height: 60, borderRadius: 60, border: `3px solid ${C.gold}`, opacity: 1 - cur.ripple / 16, transform: `scale(${0.4 + cur.ripple / 12})` }} />
              )}
              <svg width="30" height="38" viewBox="0 0 30 38" style={{ position: "absolute", left: cur.x - 4, top: cur.y - 3, transform: `scale(${cur.press})`, transformOrigin: "4px 3px", filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.35))" }}>
                <path d="M4 3 L4 29 L11 23 L16 35 L21 33 L16 21 L25 21 Z" fill="#111827" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
              </svg>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Left column: small gold kicker, a headline, and chips that pop in one by one. */
function Copy({ f, kicker, title, chips = [], left = 80, top = 210, width = 500 }: { f: number; kicker: string; title: ReactNode; chips?: Array<{ at: number; text: string }>; left?: number; top?: number; width?: number }) {
  const { fps } = useVideoConfig();
  const a = spring({ frame: f - 4, fps, config: { damping: 200 } });
  const b = spring({ frame: f - 10, fps, config: { damping: 200 } });
  return (
    <div style={{ position: "absolute", left, top, width, fontFamily: FONT, color: "#fff" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, fontWeight: 700, letterSpacing: 5, textTransform: "uppercase", color: C.gold, opacity: a }}>
        <span style={{ width: 54 * a, height: 4, borderRadius: 4, background: C.gold }} />
        {kicker}
      </div>
      <div style={{ marginTop: 18, fontSize: 66, fontWeight: 700, lineHeight: 1.04, letterSpacing: -1.8, opacity: b, transform: `translateY(${(1 - b) * 30}px)` }}>{title}</div>
      <div style={{ marginTop: 34, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 14 }}>
        {chips.map((c) => {
          const s = spring({ frame: f - c.at, fps, config: { damping: 15, stiffness: 150 } });
          return (
            <div key={c.text} style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 24px 14px 18px", borderRadius: 999, background: "rgba(249,248,246,0.97)", color: C.emerald, fontSize: 28, fontWeight: 600, opacity: f >= c.at ? Math.min(1, s * 1.4) : 0, transform: `translateX(${(1 - s) * -40}px)`, boxShadow: "0 12px 30px rgba(0,0,0,0.25)" }}>
              <span style={{ width: 30, height: 30, borderRadius: 30, background: C.emeraldSoft, color: "#fff", fontSize: 19, display: "flex", alignItems: "center", justifyContent: "center" }}>✓</span>
              {c.text}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Phone({ f, src, left, top, enter, height = 620 }: { f: number; src: string; left: number; top: number; enter: number; height?: number }) {
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - enter, fps, config: { damping: 16, stiffness: 110 } });
  if (f < enter) return null;
  const w = (height * 390) / 844;
  return (
    <div style={{ position: "absolute", left, top, width: w + 20, height: height + 20, borderRadius: 46, background: "#0c1512", padding: 10, boxShadow: "0 40px 90px rgba(0,0,0,0.55), 0 0 0 2px rgba(255,255,255,0.12)", transform: `translateY(${(1 - s) * 220}px) rotate(${-5 + (1 - s) * -6}deg)`, opacity: Math.min(1, s * 1.5) }}>
      <div style={{ width: w, height, borderRadius: 37, overflow: "hidden" }}>
        <Img src={staticFile(src)} style={{ width: w, height }} />
      </div>
    </div>
  );
}

/** Scene wrapper: content slides out a little at the end and in at the start, dipping through the background. */
function SceneShell({ id, children }: { id: string; children: (f: number, len: number) => ReactNode }) {
  const frame = useCurrentFrame();
  const sc = scene(id);
  const f = frame - sc.from;
  if (f < 0 || f >= sc.frames) return null;
  const out = id === "outro" ? 1 : interpolate(f, [sc.frames - 9, sc.frames - 1], [1, 0], clamp);
  const inn = interpolate(f, [0, 8], [0, 1], clamp);
  return <AbsoluteFill style={{ opacity: Math.min(out, inn), transform: `scale(${1 + (1 - out) * 0.03})` }}>{children(f, sc.frames)}</AbsoluteFill>;
}

/* ------------------------------------------------------------------ */
/* Scenes                                                               */
/* ------------------------------------------------------------------ */

function Words({ f, text, at, size, color = "#fff", weight = 700 }: { f: number; text: string; at: number; size: number; color?: string; weight?: number }) {
  const { fps } = useVideoConfig();
  return (
    <div style={{ fontSize: size, fontWeight: weight, letterSpacing: -size / 34, lineHeight: 1.05, color }}>
      {text.split(" ").map((w, i) => {
        const s = spring({ frame: f - at - i * 3, fps, config: { damping: 200 } });
        return (
          <span key={i} style={{ display: "inline-block", marginRight: size * 0.24, opacity: s, transform: `translateY(${(1 - s) * size * 0.35}px)` }}>
            {w}
          </span>
        );
      })}
    </div>
  );
}

function Hook({ f }: { f: number }) {
  const second = line("hook").from - scene("hook").from + 112; // "Then everyone drives home."
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      {/* festival lights that go out when everyone leaves */}
      {Array.from({ length: 90 }).map((_, i) => {
        const x = random(`x${i}`) * W, y = 120 + random(`y${i}`) * 840;
        const on = interpolate(f, [8 + random(`a${i}`) * 50, 20 + random(`a${i}`) * 50], [0, 1], clamp);
        const off = interpolate(f, [second + random(`o${i}`) * 55, second + 14 + random(`o${i}`) * 55], [1, 0.06], clamp);
        const tw = 0.65 + 0.35 * Math.sin(f / 5 + i * 1.7);
        const r = 5 + random(`r${i}`) * 7;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: r, height: r, borderRadius: r, background: "#ffd58a", boxShadow: `0 0 ${r * 3}px ${r}px rgba(255,200,110,0.55)`, opacity: on * off * tw }} />;
      })}
      <div style={{ position: "absolute", left: 130, top: 300, width: 1500 }}>
        <Words f={f} text="Every December," at={12} size={64} color={C.gold} weight={600} />
        <div style={{ height: 14 }} />
        <Words f={f} text="Liwa Festival fills the desert." at={30} size={118} />
        <div style={{ height: 40 }} />
        <Words f={f} text="Then everyone drives home." at={second} size={84} color={C.mint} />
      </div>
    </AbsoluteFill>
  );
}

function Reveal({ f }: { f: number }) {
  const { fps } = useVideoConfig();
  const logo = spring({ frame: f - 4, fps, config: { damping: 18 } });
  const move = interpolate(f, [96, 128], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: "#fff" }}>
      {/* brand lock-up: centred first, then it steps aside for the product */}
      <div style={{ position: "absolute", left: interpolate(move, [0, 1], [460, 80]), top: interpolate(move, [0, 1], [330, 150]), transform: `scale(${interpolate(move, [0, 1], [1, 0.4])})`, transformOrigin: "0 0", width: 1300, whiteSpace: "nowrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34, opacity: logo, transform: `scale(${0.9 + 0.1 * logo})`, transformOrigin: "0 50%" }}>
          <Img src={staticFile("logo-mark.png")} style={{ height: 190, filter: "brightness(0) invert(1)" }} />
          <div>
            <div style={{ fontSize: 78, fontWeight: 500, letterSpacing: 11 }}>SANAA AL DHAFRA</div>
            <div style={{ fontFamily: FONT_AR, fontSize: 68, fontWeight: 500 }}>صناعة الظفرة</div>
          </div>
        </div>
        <div style={{ marginTop: 44, fontSize: 46, fontWeight: 600, color: C.mint, opacity: interpolate(f, [26, 40, 92, 104], [0, 1, 1, 0], clamp) }}>A local marketplace and trip planner for Al Dhafra</div>
      </div>
      {f >= 110 && (
        <>
          <Copy f={f - 112} top={390} kicker="No app" title={<>Opens in any phone browser.</>} chips={[{ at: 92, text: "Nothing to download" }, { at: 118, text: "Works from a QR code" }]} />
          <SiteWindow f={f} enter={112} shots={[{ src: "screens/home.png", at: 0, a: FULL, b: { s: 1.12, x: 0.42, y: 0.45 }, until: 360 }]} />
          <Phone f={f} src="screens/phone-home.png" left={1610} top={330} enter={170} height={540} />
        </>
      )}
    </AbsoluteFill>
  );
}

function Comfort({ f }: { f: number }) {
  const top: Cam = { s: 1.55, x: 0.62, y: 0.12 };
  return (
    <AbsoluteFill>
      <Copy f={f} kicker="For everyone" title={<>A comfort bar on every page.</>} chips={[{ at: 62, text: "Larger text" }, { at: 122, text: "Sunlight contrast" }, { at: 160, text: "Read aloud" }, { at: 206, text: "Arabic and English" }]} />
      <SiteWindow
        f={f}
        shots={[
          { src: "screens/home.png", at: 0, a: FULL, b: top, until: 40 },
          { src: "screens/home-large-text.png", at: 60, a: top, b: { s: 1.3, x: 0.5, y: 0.3 }, until: 110 },
          { src: "screens/home-contrast.png", at: 120, a: { s: 1.3, x: 0.5, y: 0.3 }, b: { s: 1.3, x: 0.62, y: 0.2 }, until: 190 },
          { src: "screens/home-arabic.png", at: 204, a: { s: 1.3, x: 0.62, y: 0.2 }, b: { s: 1.12, x: 0.55, y: 0.4 }, until: 280 },
        ]}
        cursor={[
          { f: 14, x: 1250, y: 420 },
          { f: 56, x: 816, y: 36, click: true },
          { f: 116, x: 1116, y: 36, click: true },
          { f: 200, x: 1330, y: 124, click: true },
          { f: 240, x: 1500, y: 420 },
        ]}
      />
    </AbsoluteFill>
  );
}

const AR_SAID = "عسل سدر طبيعي من ليوا وتمور خلاص، السعر ٩٠ درهم".split(" ");

function Voice({ f }: { f: number }) {
  const { fps } = useVideoConfig();
  const s0 = scene("voice").from;
  const ar = line("voice-ar"), v2 = line("voice2");
  const arFrom = ar.from - s0, arTo = arFrom + ar.frames, v2From = v2.from - s0;
  const bubble = spring({ frame: f - (arFrom - 10), fps, config: { damping: 18 } });
  const shown = Math.ceil(interpolate(f, [arFrom + 6, arTo - 8], [0, AR_SAID.length], clamp));
  const speaking = f >= arFrom && f <= arTo ? 1 : 0.15;
  const listing = f >= v2From;
  return (
    <AbsoluteFill>
      <Copy
        f={f}
        kicker="Voice listing"
        title={listing ? <>One sentence in. A listing out.</> : <>Sellers just say what they sell.</>}
        chips={listing ? [{ at: v2From + 40, text: "Arabic and English" }, { at: v2From + 84, text: "Photo and price" }, { at: v2From + 128, text: "WhatsApp contact" }] : []}
      />
      {/* what the seller says */}
      {f >= arFrom - 10 && !listing && (
        <div style={{ position: "absolute", left: 80, top: 520, width: 500, padding: "24px 28px 28px", borderRadius: 30, background: "rgba(249,248,246,0.97)", color: C.ink, fontFamily: FONT, boxShadow: "0 24px 60px rgba(0,0,0,0.4)", opacity: bubble, transform: `translateY(${(1 - bubble) * 40}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 21, fontWeight: 700, letterSpacing: 2, color: C.emeraldSoft, textTransform: "uppercase" }}>
            <span style={{ width: 13, height: 13, borderRadius: 13, background: "#d14b3a", opacity: 0.5 + 0.5 * Math.sin(f / 4) }} />
            The seller says
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 30, marginLeft: 6 }}>
              {Array.from({ length: 12 }).map((_, i) => (
                <span key={i} style={{ width: 5, borderRadius: 5, background: C.emeraldSoft, height: 5 + 25 * speaking * Math.abs(Math.sin(f / 3.4 + i * 0.9) * Math.cos(f / 6 + i * 0.5)) }} />
              ))}
            </span>
          </div>
          <div style={{ marginTop: 14, fontFamily: FONT_AR, direction: "rtl", fontSize: 44, lineHeight: 1.5, fontWeight: 600, minHeight: 200 }}>{AR_SAID.slice(0, shown).join(" ")}</div>
          <div style={{ marginTop: 6, fontSize: 21, color: "#5b6660", opacity: interpolate(f, [arTo - 30, arTo - 10], [0, 1], clamp) }}>"Natural sidr honey from Liwa and Khalas dates, 90 dirhams."</div>
        </div>
      )}
      <SiteWindow
        f={f}
        path="/voice-sell"
        shots={[
          { src: "screens/voice.png", at: 0, a: FULL, b: { s: 1.25, x: 0.5, y: 0.62 }, until: arFrom },
          { src: "screens/voice-typed.png", at: arFrom + 20, a: { s: 1.6, x: 0.5, y: 0.5 }, b: { s: 1.85, x: 0.5, y: 0.56 }, until: arTo },
          { src: "screens/voice-review-2.png", at: v2From, a: { s: 1.25, x: 0.5, y: 0.5 }, b: { s: 1.6, x: 0.5, y: 0.62 }, until: v2From + 100 },
          { src: "screens/voice-review-3.png", at: v2From + 110, a: { s: 1.5, x: 0.5, y: 0.55 }, b: { s: 1.75, x: 0.5, y: 0.74 }, until: v2From + 240 },
        ]}
        cursor={f < arFrom + 20 ? [{ f: 30, x: 1300, y: 300 }, { f: 84, x: 960, y: 672, click: true }] : undefined}
      />
    </AbsoluteFill>
  );
}

function Market({ f }: { f: number }) {
  return (
    <AbsoluteFill>
      <SiteWindow
        f={f}
        left={64}
        path="/marketplace"
        shots={[
          { src: "screens/market-top.png", at: 0, a: FULL, b: { s: 1.1, x: 0.5, y: 0.6 }, until: 80 },
          { src: "screens/market.png", at: 84, a: FULL },
        ]}
        rings={[
          { from: 120, to: 190, x: 208, y: 896, w: 342, h: 64 },
          { from: 196, to: 262, x: 1258, y: 896, w: 292, h: 64 },
          { from: 280, to: 380, x: 530, y: 222, w: 140, h: 36 },
        ]}
      />
      <Copy f={f} left={1340} width={520} kicker="Marketplace" title={<>Made, grown and hosted here.</>} chips={[{ at: 120, text: "Order: delivery or pickup" }, { at: 196, text: "Book an experience" }, { at: 280, text: "Real user badge" }]} />
    </AbsoluteFill>
  );
}

function Plan({ f }: { f: number }) {
  return (
    <AbsoluteFill>
      <Copy f={f} kicker="Trip planner" title={<>A road trip that fits your car.</>} chips={[{ at: 70, text: "Sedan or 4x4" }, { at: 118, text: "The time you have" }, { at: 160, text: "What you enjoy" }, { at: 226, text: "A route of real places" }]} />
      <SiteWindow
        f={f}
        path="/plan"
        shots={[
          { src: "screens/plan.png", at: 0, a: FULL, b: { s: 1.5, x: 0.3, y: 0.44 }, until: 50 },
          { src: "screens/plan-4x4.png", at: 78, a: { s: 1.5, x: 0.3, y: 0.44 } },
          { src: "screens/plan-result.png", at: 212, a: { s: 1.22, x: 0.36, y: 0.55 }, b: { s: 1.22, x: 0.36, y: 0.85 }, until: 330 },
          { src: "screens/explore.png", at: 336, a: FULL, b: { s: 1.15, x: 0.4, y: 0.5 }, until: 432 },
        ]}
        cursor={f < 212 ? [{ f: 30, x: 900, y: 300 }, { f: 74, x: 480, y: 426, click: true }, { f: 130, x: 850, y: 426 }, { f: 205, x: 590, y: 585, click: true }] : undefined}
      />
    </AbsoluteFill>
  );
}

function Return({ f }: { f: number }) {
  return (
    <AbsoluteFill>
      <SiteWindow
        f={f}
        left={64}
        path={f < 118 ? "/seller-hub" : "/passport"}
        shots={[
          { src: "screens/hub.png", at: 0, a: FULL, b: { s: 1.15, x: 0.36, y: 0.5 }, until: 114 },
          { src: "screens/passport.png", at: 118, a: FULL, b: { s: 1.15, x: 0.5, y: 0.55 }, until: 226 },
          { src: "screens/passport-offseason.png", at: 230, a: FULL, b: { s: 1.12, x: 0.5, y: 0.4 }, until: 360 },
        ]}
      />
      <Copy f={f} left={1340} width={520} kicker="All year round" title={<>Reasons to come back.</>} chips={[{ at: 40, text: "Seller hub and QR card" }, { at: 130, text: "Six-town passport" }, { at: 236, text: "Off-season offers" }]} />
    </AbsoluteFill>
  );
}

function Outro({ f }: { f: number }) {
  const { fps } = useVideoConfig();
  const a = (d: number) => spring({ frame: f - d, fps, config: { damping: 200 } });
  const rise = (d: number): CSSProperties => ({ opacity: a(d), transform: `translateY(${(1 - a(d)) * 30}px)` });
  return (
    <AbsoluteFill style={{ color: "#fff", fontFamily: FONT }}>
      <div style={{ position: "absolute", left: 130, top: 170, width: 1100 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34, ...rise(4) }}>
          <Img src={staticFile("logo-mark.png")} style={{ height: 170, filter: "brightness(0) invert(1)" }} />
          <div>
            <div style={{ fontSize: 70, fontWeight: 500, letterSpacing: 10 }}>SANAA AL DHAFRA</div>
            <div style={{ fontFamily: FONT_AR, fontSize: 62, fontWeight: 500 }}>صناعة الظفرة</div>
          </div>
        </div>
        <div style={{ marginTop: 76, fontSize: 82, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2, ...rise(30) }}>
          From visitors, to <span style={{ color: C.mint }}>lasting opportunity.</span>
        </div>
        <div style={{ marginTop: 52, display: "flex", alignItems: "center", gap: 26, ...rise(56) }}>
          <span style={{ padding: "18px 38px", borderRadius: 999, background: C.alabaster, color: C.emerald, fontSize: 42, fontWeight: 700 }}>sanaa-al-dhafra.vercel.app</span>
          <span style={{ fontSize: 30, fontWeight: 600, color: C.gold }}>Scan to open</span>
        </div>
      </div>
      <div style={{ position: "absolute", right: 130, top: 200, width: 430, borderRadius: 34, overflow: "hidden", background: "#fff", boxShadow: "0 30px 80px rgba(0,0,0,0.45)", ...rise(40) }}>
        <Img src={staticFile("qr.png")} style={{ width: 430, display: "block" }} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------------ */
/* Subtitles, audio, root                                               */
/* ------------------------------------------------------------------ */

/** Splits a narration line into subtitle chunks, timed by character count. */
function cuesFor(l: (typeof timeline.lines)[number]) {
  if (l.lang === "ar") return [{ from: l.from, to: l.from + l.frames, text: l.text, ar: true }];
  const words = l.text.split(/\s+/), parts: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 9 || (cur.length >= 5 && /[,.:;!?]$/.test(w))) { parts.push(cur.join(" ")); cur = []; }
  }
  if (cur.length) { if (cur.length < 3 && parts.length) parts[parts.length - 1] += " " + cur.join(" "); else parts.push(cur.join(" ")); }
  const total = parts.reduce((n, p) => n + p.length, 0);
  let t = l.from;
  return parts.map((p) => { const len = (p.length / total) * l.frames; const c = { from: t, to: t + len, text: p, ar: false }; t += len; return c; });
}
const CUES = timeline.lines.flatMap(cuesFor);

function Subtitles() {
  const frame = useCurrentFrame();
  const cue = CUES.find((c) => frame >= c.from && frame < c.to + 4);
  if (!cue || frame === 0) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 56 }}>
      <div style={{ maxWidth: 1500, padding: "13px 30px 15px", borderRadius: 18, background: "rgba(6,14,10,0.78)", color: "#fff", fontFamily: cue.ar ? FONT_AR : FONT, direction: cue.ar ? "rtl" : "ltr", fontSize: cue.ar ? 42 : 37, fontWeight: 500, lineHeight: 1.3, textAlign: "center" }}>{cue.text}</div>
    </AbsoluteFill>
  );
}

const VOICE_WINDOWS = timeline.lines.map((l) => [l.from, l.from + l.frames]);
function musicVolume(f: number) {
  let duck = 0;
  for (const [a, b] of VOICE_WINDOWS) duck = Math.max(duck, interpolate(f, [a - 12, a, b, b + 16], [0, 1, 1, 0], clamp));
  return (0.42 - 0.26 * duck) * interpolate(f, [timeline.total - 60, timeline.total - 4], [1, 0], clamp);
}

export const BRAG_FRAMES = timeline.total;

export function Brag() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#11261d" }}>
      <Background />
      {frame === 0 ? (
        // Poster frame: the settled closing card, so thumbnails show the product name.
        <Outro f={220} />
      ) : (
        <>
          <SceneShell id="hook">{(f) => <Hook f={f} />}</SceneShell>
          <SceneShell id="reveal">{(f) => <Reveal f={f} />}</SceneShell>
          <SceneShell id="comfort">{(f) => <Comfort f={f} />}</SceneShell>
          <SceneShell id="voice">{(f) => <Voice f={f} />}</SceneShell>
          <SceneShell id="market">{(f) => <Market f={f} />}</SceneShell>
          <SceneShell id="plan">{(f) => <Plan f={f} />}</SceneShell>
          <SceneShell id="return">{(f) => <Return f={f} />}</SceneShell>
          <SceneShell id="outro">{(f) => <Outro f={f} />}</SceneShell>
        </>
      )}
      {timeline.lines.map((l) => (
        <Sequence key={l.id} from={l.from} layout="none">
          <Audio src={staticFile(l.file)} volume={1.7} />
        </Sequence>
      ))}
      <Audio src={staticFile("brag/music.wav")} volume={musicVolume} />
      <Subtitles />
    </AbsoluteFill>
  );
}
