/**
 * Ask Sanaa — suggestions, greeting and the OFFLINE fallback.
 * Live answers stream from /api/ai/ask (see lib/aiClient.ts and
 * AskMurshidPanel). When the AI is not configured or a request fails, the
 * panel uses `cannedAnswer()` below: the original keyword-matched replies.
 */

import type { Bilingual, Dict } from "@/lib/i18n";
import { dictionaries } from "@/lib/i18n";

export type AskSuggestion = { id: "q1" | "q2" | "q3"; question: Bilingual; answer: Bilingual };

const pair = (k: keyof Dict["ask"]): Bilingual => ({ en: dictionaries.en.ask[k], ar: dictionaries.ar.ask[k] });

export const ASK_SUGGESTIONS: AskSuggestion[] = [
  { id: "q1", question: pair("q1"), answer: pair("a1") },
  { id: "q2", question: pair("q2"), answer: pair("a2") },
  { id: "q3", question: pair("q3"), answer: pair("a3") },
];

export const ASK_GREETING: Bilingual = pair("greeting");

const KEYWORDS: Array<[AskSuggestion["id"], RegExp]> = [
  ["q1", /(sedan|liwa|day|car|ليوا|سيارة|يوم)/i],
  ["q2", /(kid|child|animal|camel|goat|أطفال|طفل|حيوان|إبل|ماعز)/i],
  ["q3", /(wheel|access|marfa|food|eat|كرسي|متحرك|المرفأ|مطعم|أكل)/i],
];

/** Offline answer: exact suggestion match, then keywords, then a polite fallback. */
export function cannedAnswer(question: string): Bilingual {
  const exact = ASK_SUGGESTIONS.find((s) => s.question.en === question || s.question.ar === question);
  if (exact) return exact.answer;
  const hit = KEYWORDS.find(([, re]) => re.test(question));
  if (hit) return ASK_SUGGESTIONS.find((s) => s.id === hit[0])!.answer;
  return pair("fallback");
}
