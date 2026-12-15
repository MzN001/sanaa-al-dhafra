import { loadFont as loadJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadPlexArabic } from "@remotion/google-fonts/IBMPlexSansArabic";

const jakarta = loadJakarta("normal", { weights: ["400", "500", "600", "700"], subsets: ["latin"] });
const plex = loadPlexArabic("normal", { weights: ["400", "500", "600"], subsets: ["arabic"] });

export const FONT = `${jakarta.fontFamily}, ${plex.fontFamily}, sans-serif`;
export const FONT_AR = `${plex.fontFamily}, ${jakarta.fontFamily}, sans-serif`;

/** Brand tokens (from the site's app/globals.css and the brief). */
export const C = {
  alabaster: "#F9F8F6",
  emerald: "#1E3F32",
  emeraldSoft: "#2F7D5B",
  mint: "#A8E0C2",
  gold: "#C88A36",
  ink: "#111827",
  page: "#E3EDE5",
};

export const FPS = 30;
export const W = 1920;
export const H = 1080;
/** 2:00. */
export const DURATION = 120 * FPS;
export const sec = (s: number) => Math.round(s * FPS);

/** Scene boundaries in frames. */
export const T = {
  s1: 0,
  s2: sec(21),
  s3: sec(50),
  s4: sec(88),
  hub: sec(92),
  outro: sec(111.5),
  end: DURATION,
};
