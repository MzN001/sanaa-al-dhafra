/**
 * Recorded read-aloud clips.
 *
 * Arabic read-aloud uses clips recorded in the site's Emirati voice, because that
 * voice cannot be requested live on the current ElevenLabs plan. Each clip is
 * stored as /audio/read/ar/<clipKey(text)>.mp3 and listed in AR_CLIPS.
 * Text without a clip is read live (English) or by the device's voice.
 */
export const READ_ALOUD_MAX_CHARS = 600;

/** Stable short key for a sentence (FNV-1a, whitespace-normalised). */
export function clipKey(text: string): string {
  const t = text.replace(/\s+/g, " ").trim();
  let h = 0x811c9dc5;
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/** Keys of the Arabic sentences that have a recorded clip. */
export const AR_CLIPS: ReadonlySet<string> = new Set<string>(["11j5bby", "1aebaas", "1hi6clb", "1sqvbxl", "1teq65a", "1uqcyi0", "1usv3cm", "1whkcrv", "1yoqof6", "1yxfnve", "3ai9oi", "4pgmtf", "9g4yjm", "c0ebwj", "f9d44d", "n27v1a", "nrgbdc", "t4osyd", "uzhcd4", "uztuzq"]);
