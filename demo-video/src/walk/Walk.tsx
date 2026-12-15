import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, FONT_AR } from "../theme";
import timeline from "./timeline.json";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const W = 1920, H = 1080;
const ORANGE = "#F5A524";
const PAPER = "#F9F8F6";

type Beat = (typeof timeline.beats)[number] & { kind?: string; step?: string; screen?: string; rect?: number[]; label?: string; labelBelow?: boolean; lang?: string; sub?: string };
const BEATS = timeline.beats as Beat[];
const SCREEN_BEATS = BEATS.filter((b) => b.screen);
const FIRST_SCREEN = SCREEN_BEATS[0].show;
const END = BEATS.find((b) => b.kind === "end")!;

export const WALK_FRAMES = timeline.total;

/* ------------------------------------------------------------------ */

function Brand({ size = 1 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 16 * size, fontFamily: FONT, color: C.emerald }}>
      <div style={{ width: 54 * size, height: 54 * size, borderRadius: 14 * size, background: C.emerald, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Img src={staticFile("logo-mark.png")} style={{ height: 38 * size, filter: "brightness(0) invert(1)" }} />
      </div>
      <div style={{ fontSize: 34 * size, fontWeight: 700, letterSpacing: -0.4 }}>Sanaa Al Dhafra</div>
      <div style={{ fontFamily: FONT_AR, fontSize: 30 * size, fontWeight: 600, color: C.emeraldSoft }}>صناعة الظفرة</div>
    </div>
  );
}

function TitleCard() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = (d: number) => spring({ frame: frame - d, fps, config: { damping: 200 } });
  const out = interpolate(frame, [FIRST_SCREEN - 10, FIRST_SCREEN], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: PAPER, fontFamily: FONT, color: C.ink, opacity: out }}>
      <div style={{ position: "absolute", left: 250, top: 250, width: 1420 }}>
        <div style={{ opacity: a(2) }}>
          <Brand />
        </div>
        <div style={{ marginTop: 44, fontSize: 92, fontWeight: 700, lineHeight: 1.06, letterSpacing: -2.6, opacity: a(8), transform: `translateY(${(1 - a(8)) * 24}px)` }}>What happens after the festival crowds drive home?</div>
        <div style={{ marginTop: 34, fontSize: 36, lineHeight: 1.45, color: "#4b5563", maxWidth: 1180, opacity: a(20) }}>
          Liwa Festival brings visitors to Al Dhafra every December. Sanaa Al Dhafra is a local marketplace and trip planner that keeps them connected to the people who live and sell here.
        </div>
        <div style={{ marginTop: 50, height: 2, background: "rgba(17,24,39,0.16)", opacity: a(28) }} />
        <div style={{ marginTop: 26, fontSize: 25, color: "#6b7280", opacity: a(32) }}>Tatweer Hackathon · Track 2: Community · Al Dhafra, Abu Dhabi · sanaa-al-dhafra.vercel.app</div>
      </div>
    </AbsoluteFill>
  );
}

function Fact({ n, text }: { n: string; text: string }) {
  return (
    <div style={{ width: 350 }}>
      <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2.4, color: C.emerald }}>{n}</div>
      <div style={{ marginTop: 6, fontSize: 28, lineHeight: 1.35, color: "#4b5563" }}>{text}</div>
    </div>
  );
}

function EndCard() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = frame - END.show;
  const a = (d: number) => spring({ frame: f - d, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: PAPER, fontFamily: FONT, color: C.ink, opacity: interpolate(f, [0, 10], [0, 1], clamp) }}>
      <div style={{ position: "absolute", left: 180, top: 150, width: 1150 }}>
        <div style={{ opacity: a(4) }}>
          <Brand />
        </div>
        <div style={{ marginTop: 40, fontSize: 80, fontWeight: 700, lineHeight: 1.08, letterSpacing: -2.2, opacity: a(10) }}>
          From visitors, to <span style={{ color: C.emeraldSoft }}>lasting opportunity.</span>
        </div>
        <div style={{ marginTop: 56, display: "flex", gap: 30, opacity: a(22) }}>
          <Fact n="28" text="listings live on the marketplace" />
          <Fact n="2" text="languages on every page: Arabic and English" />
          <Fact n="6" text="towns to stamp in the visitor passport" />
        </div>
        <div style={{ marginTop: 54, height: 2, background: "rgba(17,24,39,0.16)", opacity: a(30) }} />
        <div style={{ marginTop: 28, fontSize: 32, opacity: a(34) }}>
          Open it: <span style={{ color: C.emeraldSoft, fontWeight: 700 }}>sanaa-al-dhafra.vercel.app</span>
        </div>
        <div style={{ marginTop: 8, fontSize: 28, color: "#374151", opacity: a(36) }}>
          Code: <span style={{ fontWeight: 600 }}>github.com/MzN001/sanaa-al-dhafra</span>
        </div>
        <div style={{ marginTop: 14, fontSize: 23, color: "#6b7280", opacity: a(38) }}>Three of the listings were made by two people outside the team who tested the listing flow. No app to install.</div>
      </div>
      <div style={{ position: "absolute", right: 170, top: 230, width: 380, borderRadius: 30, overflow: "hidden", background: "#fff", boxShadow: "0 24px 70px rgba(17,24,39,0.18)", border: "1.5px solid rgba(17,24,39,0.08)", opacity: a(18), transform: `translateY(${(1 - a(18)) * 30}px)` }}>
        <Img src={staticFile("qr.png")} style={{ width: 380, display: "block" }} />
      </div>
    </AbsoluteFill>
  );
}

/* ------------------------------------------------------------------ */

/** The real site, full screen, with the part being explained boxed in orange and the rest dimmed. */
function Screens() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < FIRST_SCREEN - 10 || frame >= END.show + 10) return null;
  let i = 0;
  for (let k = 0; k < SCREEN_BEATS.length; k++) if (frame >= SCREEN_BEATS[k].show) i = k;
  const b = SCREEN_BEATS[i], prev = SCREEN_BEATS[i - 1];
  const sameScreen = !!prev && prev.screen === b.screen;
  const f = frame - b.show;
  const p = spring({ frame: f - (sameScreen ? 0 : 5), fps, config: { damping: 20, stiffness: 120 } });
  const cur = b.rect!, from = sameScreen ? prev!.rect! : cur;
  const r = cur.map((v, k) => from[k] + (v - from[k]) * (sameScreen ? p : 1));
  const grow = sameScreen ? 0 : (1 - p) * 18;
  const boxOpacity = sameScreen ? 1 : Math.min(1, p * 1.3);
  const next = SCREEN_BEATS[i + 1];
  const endsAt = next ? next.show : END.show;
  // slow push towards the highlighted area keeps a still screen alive
  const z = 1 + 0.035 * interpolate(frame, [b.show, endsAt], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const ox = ((r[0] + r[2] / 2) / W) * 100, oy = ((r[1] + r[3] / 2) / H) * 100;
  const below = b.labelBelow || cur[1] < 70;
  const labelShow = spring({ frame: f - (sameScreen ? 6 : 12), fps, config: { damping: 18 } });

  return (
    <AbsoluteFill style={{ background: C.page }}>
      <AbsoluteFill style={{ transformOrigin: `${ox}% ${oy}%`, transform: `scale(${sameScreen ? 1.035 : z})` }}>
        {!sameScreen && prev && f < 9 && <Img src={staticFile(`screens/${prev.screen}.png`)} style={{ position: "absolute", width: W, height: H }} />}
        <Img src={staticFile(`screens/${b.screen}.png`)} style={{ position: "absolute", width: W, height: H, opacity: sameScreen || !prev ? 1 : interpolate(f, [0, 9], [0, 1], clamp) }} />
        {/* dim everything except the box */}
        <div
          style={{
            position: "absolute",
            left: r[0] - grow,
            top: r[1] - grow,
            width: r[2] + grow * 2,
            height: r[3] + grow * 2,
            borderRadius: 14,
            border: `5px solid ${ORANGE}`,
            boxShadow: `0 0 0 4000px rgba(17,28,22,${0.36 * boxOpacity}), 0 0 34px rgba(245,165,36,0.55)`,
            opacity: boxOpacity,
          }}
        />
        {b.label && (
          <div
            style={{
              position: "absolute",
              left: r[0] - 2,
              top: below ? r[1] + r[3] + 12 : r[1] - 58,
              padding: "8px 18px 9px",
              borderRadius: 10,
              background: ORANGE,
              color: "#1f1503",
              fontFamily: FONT,
              fontSize: 27,
              fontWeight: 700,
              whiteSpace: "nowrap",
              opacity: Math.min(1, labelShow * 1.4),
              transform: `translateY(${(1 - labelShow) * (below ? -10 : 10)}px)`,
              boxShadow: "0 8px 22px rgba(0,0,0,0.25)",
            }}
          >
            {b.label}
          </div>
        )}
      </AbsoluteFill>
      {/* step label */}
      <StepPill beat={b} prev={prev} f={f} />
    </AbsoluteFill>
  );
}

function StepPill({ beat, prev, f }: { beat: Beat; prev?: Beat; f: number }) {
  const { fps } = useVideoConfig();
  const changed = !prev || prev.step !== beat.step;
  const s = changed ? spring({ frame: f - 2, fps, config: { damping: 14, stiffness: 160 } }) : 1;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: (beat.rect?.[1] ?? 500) < 120 ? 160 : 86, display: "flex", justifyContent: "center" }}>
      <div style={{ padding: "12px 30px 13px", borderRadius: 999, background: C.emerald, color: "#fff", fontFamily: FONT, fontSize: 32, fontWeight: 700, boxShadow: "0 12px 34px rgba(0,0,0,0.3), 0 0 0 3px rgba(255,255,255,0.85)", transform: `scale(${0.8 + 0.2 * s})`, opacity: Math.min(1, s * 1.5) }}>{beat.step}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function cuesFor(b: Beat) {
  if (b.lang === "ar") return [{ from: b.from, to: b.from + b.frames, text: b.text, ar: true, sub: b.sub }];
  const words = b.text.split(/\s+/), parts: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 10 || (cur.length >= 5 && /[.:;!?]$/.test(w)) || (cur.length >= 7 && /,$/.test(w))) { parts.push(cur.join(" ")); cur = []; }
  }
  if (cur.length) { if (cur.length < 3 && parts.length) parts[parts.length - 1] += " " + cur.join(" "); else parts.push(cur.join(" ")); }
  const total = parts.reduce((n, p) => n + p.length, 0);
  let t = b.from;
  return parts.map((p) => { const len = (p.length / total) * b.frames; const c = { from: t, to: t + len, text: p, ar: false, sub: undefined as string | undefined }; t += len; return c; });
}
const CUES = BEATS.flatMap(cuesFor);

function Subtitles() {
  const frame = useCurrentFrame();
  const cue = CUES.find((c) => frame >= c.from && frame < c.to + 5);
  if (!cue) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 46 }}>
      <div style={{ maxWidth: 1560, padding: "14px 30px 16px", borderRadius: 16, background: "rgba(12,16,14,0.92)", color: "#fff", fontFamily: cue.ar ? FONT_AR : FONT, fontSize: cue.ar ? 44 : 39, fontWeight: 600, lineHeight: 1.3, textAlign: "center", boxShadow: "0 10px 30px rgba(0,0,0,0.3)" }}>
        <div style={{ direction: cue.ar ? "rtl" : "ltr" }}>{cue.text}</div>
        {cue.sub && <div style={{ marginTop: 4, fontFamily: FONT, fontSize: 27, fontWeight: 500, color: "rgba(255,255,255,0.78)" }}>{cue.sub}</div>}
      </div>
    </AbsoluteFill>
  );
}

const VOICE_WINDOWS = BEATS.map((b) => [b.from, b.from + b.frames]);
function musicVolume(f: number) {
  let duck = 0;
  for (const [a, b] of VOICE_WINDOWS) duck = Math.max(duck, interpolate(f, [a - 10, a, b, b + 14], [0, 1, 1, 0], clamp));
  return (0.26 - 0.15 * duck) * interpolate(f, [timeline.total - 70, timeline.total - 4], [1, 0], clamp);
}

export function Walk() {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      <Screens />
      {frame < FIRST_SCREEN && <TitleCard />}
      {frame >= END.show && <EndCard />}
      {BEATS.map((b) => (
        <Sequence key={b.id} from={b.from} layout="none">
          <Audio src={staticFile(b.file)} volume={1.6} />
        </Sequence>
      ))}
      <Audio src={staticFile("audio/music.wav")} volume={musicVolume} />
      <Subtitles />
    </AbsoluteFill>
  );
}
