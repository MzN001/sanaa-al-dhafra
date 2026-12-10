"use client";

/**
 * Browser helpers for /voice-sell: speech recognition (feature detection),
 * speaking a demo transcript in its own language, and photo compression.
 */

import { useSyncExternalStore } from "react";
import { cancelSpeech, isSpeechSupported } from "@/lib/speech";
import { LIMITS } from "@/lib/store/engine";
import type { SpokenLang } from "./contract";

/* ------------------------------------------------ SpeechRecognition types */

type RecognitionAlternative = { transcript: string };
type RecognitionResult = { isFinal: boolean; length: number; [i: number]: RecognitionAlternative };
export type RecognitionEvent = { resultIndex?: number; results: { length: number; [i: number]: RecognitionResult } };
export type RecognitionErrorEvent = { error: string };
export type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionCtor = new () => Recognition;

export function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const noopSubscribe = () => () => {};
/** null during SSR, then true/false. Also false outside a secure context (mic needs https). */
export function useRecognitionSupport(): boolean | null {
  return useSyncExternalStore(
    noopSubscribe,
    () => getRecognitionCtor() !== null && (window.isSecureContext ?? true),
    () => null,
  );
}

/* ------------------------------------------- speak a demo in its language */

/** Speak text with a voice for `lang` (e.g. ur-PK). Returns false (silently) when no matching voice exists. */
export function speakIn(text: string, lang: SpokenLang, rate = 1): boolean {
  if (!isSpeechSupported()) return false;
  const base = lang.slice(0, 2).toLowerCase();
  const voices = window.speechSynthesis.getVoices();
  const voice =
    voices.find((v) => v.lang.toLowerCase().replace("_", "-") === lang.toLowerCase()) ?? voices.find((v) => v.lang.toLowerCase().startsWith(base));
  if (!voice) return false;
  cancelSpeech();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.voice = voice;
  u.rate = rate;
  window.speechSynthesis.speak(u);
  return true;
}

/* ------------------------------------------------------ photo compression */

const MAX_EDGE = 1600;
/** Stay a little under the store cap (decoded bytes). */
const TARGET_BYTES = Math.floor(LIMITS.photoBytes * 0.92);

const dataUrlBytes = (u: string) => Math.floor(((u.length - u.indexOf(",") - 1) * 3) / 4);

async function loadBitmap(file: File): Promise<{ w: number; h: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { w: bmp.width, h: bmp.height, draw: (c, w, h) => c.drawImage(bmp, 0, 0, w, h), close: () => bmp.close() };
    } catch {
      /* fall through to <img> (e.g. older Safari) */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("decode"));
      i.src = url;
    });
    return { w: img.naturalWidth, h: img.naturalHeight, draw: (c, w, h) => c.drawImage(img, 0, 0, w, h), close: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

/**
 * Downscale (≤1600px long edge) and JPEG-compress a picked photo until it fits
 * the store's per-photo limit. Returns a data:image/jpeg URL.
 */
export async function compressPhoto(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("not_image");
  const src = await loadBitmap(file);
  try {
    let edge = MAX_EDGE;
    for (let attempt = 0; attempt < 6; attempt++) {
      const scale = Math.min(1, edge / Math.max(src.w, src.h));
      const w = Math.max(1, Math.round(src.w * scale));
      const h = Math.max(1, Math.round(src.h * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas");
      ctx.fillStyle = "#ffffff"; // transparent PNGs → white, not black
      ctx.fillRect(0, 0, w, h);
      src.draw(ctx, w, h);
      for (const q of [0.82, 0.72, 0.6]) {
        const url = canvas.toDataURL("image/jpeg", q);
        if (dataUrlBytes(url) <= TARGET_BYTES) return url;
      }
      edge = Math.round(edge * 0.75);
    }
    throw new Error("too_large");
  } finally {
    src.close();
  }
}
