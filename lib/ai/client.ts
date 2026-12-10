import "server-only";

import Anthropic from "@anthropic-ai/sdk";

/**
 * Server-only Anthropic client + model settings.
 * The key is read from process.env.ANTHROPIC_API_KEY on the server and is
 * never sent to the browser (no NEXT_PUBLIC_ variable, not in any response).
 */

/** Claude Opus 5.5: the current default Claude model. Override with ANTHROPIC_MODEL. */
export const AI_MODEL = process.env.ANTHROPIC_MODEL?.trim() || "claude-fable-5-2";

/** Server-side refusal fallback (routes a policy decline to the API's default fallback model). */
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export function isAiConfigured(): boolean {
  return typeof process.env.ANTHROPIC_API_KEY === "string" && process.env.ANTHROPIC_API_KEY.trim().length > 0;
}

let cached: Anthropic | null = null;

/** Lazily created so a missing key never throws at import time. */
export function getAnthropic(): Anthropic {
  if (!cached) {
    cached = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      // Keep the UI responsive: one retry, and fail rather than hang.
      maxRetries: 1,
      timeout: 60_000,
    });
  }
  return cached;
}
