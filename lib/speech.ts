/**
 * Read-aloud. English is read in the site's ElevenLabs voice (via /api/tts/),
 * Arabic from clips recorded in the site's Emirati voice; anything else, and
 * every failure, falls back to the device's own voice (Web Speech API).
 *
 *   speak("Hello", "en", "card-1")  // cancels anything already speaking
 *   cancelSpeech()
 *   const { supported, speaking, speakingId, speak, cancel } = useSpeech();
 *
 * Voice choice: exact ar-AE / en-US first, then any voice of that language.
 * Everything no-ops (returns false) when speechSynthesis is missing.
 */

import { useSyncExternalStore } from "react";
import type { Locale } from "@/lib/prefs";
import { AR_CLIPS, READ_ALOUD_MAX_CHARS, clipKey } from "@/lib/speech-clips";

type SpeechState = { speakingId: string | null };

let state: SpeechState = { speakingId: null };
/** How fast every voice on the site plays: recorded clips, the AI voice and the device voice. 1 = as recorded. */
export const SPEECH_SPEED = 1.15;

const listeners = new Set<() => void>();
const emit = (next: SpeechState) => {
  state = next;
  listeners.forEach((l) => l());
};

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";
}

let counter = 0;

const LANG: Record<Locale, string> = { en: "en-US", ar: "ar-AE" };

let voicesCache: SpeechSynthesisVoice[] = [];
function voices(): SpeechSynthesisVoice[] {
  if (!isSpeechSupported()) return [];
  const v = window.speechSynthesis.getVoices();
  if (v.length) voicesCache = v;
  return voicesCache;
}
if (typeof window !== "undefined" && isSpeechSupported()) {
  voices();
  window.speechSynthesis.addEventListener?.("voiceschanged", () => voices());
}

export function pickVoice(locale: Locale): SpeechSynthesisVoice | undefined {
  const all = voices();
  const want = LANG[locale].toLowerCase();
  const base = locale;
  return (
    all.find((v) => v.lang.toLowerCase() === want) ??
    all.find((v) => v.lang.toLowerCase().replace("_", "-") === want) ??
    all.find((v) => v.lang.toLowerCase().startsWith(base))
  );
}

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
const HAS_API = !(process.env.NEXT_PUBLIC_STATIC_EXPORT === "1" && !API_BASE);
/** After a failed request the site voice is skipped for a while, so a click is never slow twice. */
const siteVoiceOffUntil: Record<Locale, number> = { en: 0, ar: 0 };

/** URL of this text in the site's voice, or null when it has to be the device's voice. */
function siteVoiceUrl(text: string, locale: Locale): string | null {
  const clean = text.replace(/\s+/g, " ").trim();
  if (locale === "ar") {
    const key = clipKey(clean);
    if (AR_CLIPS.has(key)) return `/audio/read/ar/${key}.mp3`;
  }
  if (!HAS_API || clean.length > READ_ALOUD_MAX_CHARS || Date.now() < siteVoiceOffUntil[locale]) return null;
  return `${API_BASE}/api/tts/?l=${locale}&t=${encodeURIComponent(clean)}`;
}

/**
 * Speak `text` in the site's voice when it is available, otherwise in the
 * device's voice. Cancels whatever was speaking. Returns false when nothing can
 * speak it; `onFail` runs if that only becomes clear after trying.
 */
export function speak(text: string, locale: Locale, id?: string, onFail?: () => void): boolean {
  if (!text.trim()) return false;
  const url = siteVoiceUrl(text, locale);
  if (url) {
    const myId = id ?? `speech-${++counter}`;
    const remote = url.includes("/api/tts/");
    const ok = playClip(url, myId, () => {
      if (remote) siteVoiceOffUntil[locale] = Date.now() + 5 * 60_000;
      if (!speakWithDevice(text, locale, myId)) onFail?.();
    });
    if (ok) return true;
  }
  return speakWithDevice(text, locale, id);
}

function speakWithDevice(text: string, locale: Locale, id?: string): boolean {
  if (!isSpeechSupported() || !text.trim()) return false;
  stopClip();
  const synth = window.speechSynthesis;
  // The device's voice list is loaded and has no voice for this language (common for
  // Arabic on Windows desktops): speaking would be silent, so report failure instead.
  if (voices().length > 0 && !pickVoice(locale)) return false;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANG[locale];
  const v = pickVoice(locale);
  if (v) u.voice = v;
  u.rate = (locale === "ar" ? 0.92 : 0.95) * SPEECH_SPEED;
  const myId = id ?? `speech-${++counter}`;
  u.onstart = () => emit({ speakingId: myId });
  const end = () => {
    if (state.speakingId === myId) emit({ speakingId: null });
  };
  u.onend = end;
  u.onerror = end;
  emit({ speakingId: myId });
  synth.speak(u);
  return true;
}

let clip: HTMLAudioElement | null = null;
function stopClip() {
  if (clip) {
    clip.onended = clip.onerror = null;
    clip.pause();
    clip = null;
  }
}

/**
 * Play a recorded clip (used for the Arabic voice guide, so it works on devices
 * without an Arabic voice). Shares the speaking state with speak(). If the file
 * cannot play, `onFail` runs so the caller can fall back.
 */
export function playClip(url: string, id: string, onFail?: () => void): boolean {
  if (typeof window === "undefined" || typeof Audio === "undefined") return false;
  if (isSpeechSupported()) window.speechSynthesis.cancel();
  stopClip();
  const a = new Audio(url);
  a.defaultPlaybackRate = a.playbackRate = SPEECH_SPEED;
  clip = a;
  const end = () => {
    if (clip === a) clip = null;
    if (state.speakingId === id) emit({ speakingId: null });
  };
  a.onended = end;
  a.onerror = () => {
    end();
    onFail?.();
  };
  emit({ speakingId: id });
  a.play().catch(() => {
    if (clip === a) {
      end();
      onFail?.();
    }
  });
  return true;
}

export function cancelSpeech() {
  stopClip();
  if (isSpeechSupported()) window.speechSynthesis.cancel();
  emit({ speakingId: null });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const noopSubscribe = () => () => {};

export function useSpeech() {
  const s = useSyncExternalStore(subscribe, () => state, () => state);
  const supported = useSyncExternalStore(noopSubscribe, isSpeechSupported, () => false);
  return {
    supported,
    speaking: s.speakingId !== null,
    speakingId: s.speakingId,
    speak,
    cancel: cancelSpeech,
  };
}
