import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, FONT, FONT_AR, H, W } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = Easing.bezier(0.4, 0, 0.2, 1);
/** 0→1 between two frames, eased. */
export const prog = (frame: number, from: number, to: number, easing = ease) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing });

export type Cam = { s: number; x: number; y: number };
/** CSS transform that puts the normalised point (x, y) of a full-frame layer at the centre at scale s, never showing an edge. */
export function camTransform(c: Cam): string {
  const tx = Math.min(0, Math.max(W - W * c.s, W / 2 - c.x * W * c.s));
  const ty = Math.min(0, Math.max(H - H * c.s, H / 2 - c.y * H * c.s));
  return `translate(${tx}px, ${ty}px) scale(${c.s})`;
}
export const mixCam = (a: Cam, b: Cam, p: number): Cam => ({ s: a.s + (b.s - a.s) * p, x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p });

export type Shot = { src: string; from: number; to: number; a: Cam; b?: Cam };
/** A run of real site screens, each with a slow camera move, cross-faded. Frames are absolute. */
export function Shots({ shots, fade = 14 }: { shots: Shot[]; fade?: number }) {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.page }}>
      {shots.map((sh, i) => {
        if (frame < sh.from - fade || frame > sh.to + fade) return null;
        const p = prog(frame, sh.from, sh.to);
        const opacity = i === 0 ? 1 : interpolate(frame, [sh.from - fade, sh.from], [0, 1], clamp);
        return (
          <AbsoluteFill key={sh.src + sh.from} style={{ opacity }}>
            <Img src={staticFile(sh.src)} style={{ width: W, height: H, transformOrigin: "0 0", transform: camTransform(mixCam(sh.a, sh.b ?? sh.a, p)) }} />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
}

/**
 * Camera move between an illustrated scene and a site screen, through the
 * phone in the picture. p = 0: the scene; p = 1: the screen fills the frame.
 */
export function PhoneDive({ scene, screen, phone, p, baseScale = 1, children }: { scene: string | ReactNode; screen: string; phone: { x: number; y: number }; p: number; baseScale?: number; children?: ReactNode }) {
  const sceneScale = baseScale * (1 + Math.pow(p, 1.7) * 10);
  const k = interpolate(p, [0, 1], [0.05, 1]);
  const cx = interpolate(p, [0, 1], [phone.x * W, W / 2]);
  const cy = interpolate(p, [0, 1], [phone.y * H, H / 2]);
  return (
    <AbsoluteFill style={{ backgroundColor: "#0c1a14" }}>
      <AbsoluteFill
        style={{
          transformOrigin: `${phone.x * 100}% ${phone.y * 100}%`,
          transform: `scale(${sceneScale})`,
          opacity: interpolate(p, [0.55, 0.92], [1, 0], clamp),
          filter: `blur(${interpolate(p, [0.2, 0.9], [0, 10], clamp)}px)`,
        }}
      >
        {typeof scene === "string" ? <Img src={staticFile(scene)} style={{ width: W, height: H }} /> : scene}
        {children}
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: H,
          transformOrigin: "0 0",
          transform: `translate(${cx - (W * k) / 2}px, ${cy - (H * k) / 2}px) scale(${k})`,
          borderRadius: interpolate(p, [0, 0.85, 1], [260, 70, 0], clamp),
          overflow: "hidden",
          opacity: interpolate(p, [0.06, 0.32], [0, 1], clamp),
          boxShadow: `0 0 ${interpolate(p, [0, 1], [500, 0])}px rgba(168,224,194,0.9)`,
        }}
      >
        <Img src={staticFile(screen)} style={{ width: W, height: H }} />
      </div>
    </AbsoluteFill>
  );
}

/** Label pill, top-left. Frames are absolute. */
export function Callout({ from, to, title, sub, x = 64, y = 64 }: { from: number; to: number; title: string; sub?: string; x?: number; y?: number }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame < from || frame > to) return null;
  const inS = spring({ frame: frame - from, fps, config: { damping: 18, stiffness: 140 } });
  const out = interpolate(frame, [to - 10, to], [1, 0], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        maxWidth: 760,
        padding: "20px 28px 22px",
        borderRadius: 26,
        background: "rgba(30,63,50,0.94)",
        color: "#fff",
        fontFamily: FONT,
        boxShadow: "0 18px 50px rgba(10,25,18,0.35)",
        border: "1.5px solid rgba(168,224,194,0.45)",
        opacity: inS * out,
        transform: `translateY(${(1 - inS) * -26}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 36, fontWeight: 700, letterSpacing: -0.4 }}>
        <span style={{ width: 14, height: 14, borderRadius: 14, background: C.gold, flexShrink: 0 }} />
        {title}
      </div>
      {sub && <div style={{ marginTop: 8, marginLeft: 28, fontSize: 25, lineHeight: 1.35, color: "rgba(255,255,255,0.86)" }}>{sub}</div>}
    </div>
  );
}

/** A glowing outline around part of the frame (pixels of the 1920×1080 frame). */
export function Ring({ from, to, rect }: { from: number; to: number; rect: { x: number; y: number; w: number; h: number } }) {
  const frame = useCurrentFrame();
  if (frame < from || frame > to) return null;
  const a = interpolate(frame, [from, from + 10, to - 10, to], [0, 1, 1, 0], clamp);
  const pulse = 0.75 + 0.25 * Math.sin((frame - from) / 6);
  return (
    <div
      style={{
        position: "absolute",
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        borderRadius: 22,
        border: `5px solid ${C.gold}`,
        boxShadow: `0 0 ${34 * pulse}px rgba(200,138,54,0.85), inset 0 0 22px rgba(200,138,54,0.25)`,
        opacity: a,
      }}
    />
  );
}

/** Small tag marking the illustrated scenes. */
export function IllustrationTag({ opacity = 1 }: { opacity?: number }) {
  return (
    <div style={{ position: "absolute", right: 36, top: 32, padding: "8px 18px", borderRadius: 999, background: "rgba(17,24,39,0.55)", color: "#fff", fontFamily: FONT, fontSize: 20, letterSpacing: 0.4, opacity }}>
      Illustration
    </div>
  );
}

export function Subtitles({ cues }: { cues: Array<{ from: number; to: number; text: string }> }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cue = cues.find((c) => t >= c.from && t < c.to);
  if (!cue) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 54 }}>
      <div
        style={{
          maxWidth: 1500,
          padding: "14px 30px 16px",
          borderRadius: 18,
          background: "rgba(10,18,14,0.78)",
          color: "#fff",
          fontFamily: FONT,
          fontSize: 38,
          fontWeight: 500,
          lineHeight: 1.3,
          textAlign: "center",
        }}
      >
        {cue.text}
      </div>
    </AbsoluteFill>
  );
}

export const glass: CSSProperties = {
  background: "rgba(249,248,246,0.96)",
  borderRadius: 30,
  border: "1.5px solid rgba(30,63,50,0.25)",
  boxShadow: "0 26px 70px rgba(10,25,18,0.4)",
  fontFamily: FONT,
  color: C.ink,
};
export const arText: CSSProperties = { fontFamily: FONT_AR, direction: "rtl" };

/**
 * Plays an animated clip that was split into numbered frames (public/clips/<name>/001.jpg ...).
 * `at` is a position in clip frames and may be fractional: neighbouring frames are blended,
 * which keeps slowed-down footage smooth.
 */
export function ClipFrame({ name, count, at }: { name: string; count: number; at: number }) {
  const pos = Math.min(count - 1, Math.max(0, at));
  const i = Math.floor(pos);
  const frac = pos - i;
  const src = (n: number) => staticFile(`clips/${name}/${String(Math.min(count, n + 1)).padStart(3, "0")}.jpg`);
  const style: CSSProperties = { position: "absolute", inset: 0, width: W, height: H, objectFit: "cover" };
  return (
    <AbsoluteFill>
      <Img src={src(i)} style={style} />
      {frac > 0.02 && i + 1 < count && <Img src={src(i + 1)} style={{ ...style, opacity: frac }} />}
    </AbsoluteFill>
  );
}
/** Back-and-forth position inside a clip of `count` frames. */
export const pingPong = (x: number, count: number) => {
  const period = 2 * (count - 1);
  const m = ((x % period) + period) % period;
  return m <= count - 1 ? m : period - m;
};
