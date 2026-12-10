"use client";

/**
 * AI storefront for Host Studio step 3.
 * - Calls /api/ai/storefront when `active` (step 3 is showing).
 * - Keyed on a hash of the inputs: an unchanged draft never refetches.
 * - Aborts the in-flight request when the step is left or the page unmounts.
 * - Falls back to the deterministic template when the AI is offline/fails.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchStorefront, getAiHealth, invalidateAiHealth, isAbortError } from "@/lib/aiClient";
import type { StorefrontCopy, StorefrontRequest } from "@/lib/aiClient";
import { generateStorefront, withAiCopy } from "./generateStorefront";
import type { Storefront, StorefrontInput } from "./generateStorefront";

export type AiStorefrontStatus = "idle" | "loading" | "ai" | "fallback";

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

function toRequest(input: StorefrontInput): StorefrontRequest {
  return {
    category: input.category,
    town: input.town,
    name: input.name.trim(),
    priceAED: input.priceAED,
    pod: { wheelchair: input.pod.wheelchair, pavedPath: input.pod.pavedPath, kidFriendly: input.pod.kidFriendly },
    story: input.story?.text.trim() ?? "",
    storyLang: input.story?.lang ?? "en",
  };
}

type Result = { key: string; status: Exclude<AiStorefrontStatus, "idle">; copy: StorefrontCopy | null };

export function useAiStorefront(input: StorefrontInput | null, active: boolean) {
  const request = useMemo(() => (input ? toRequest(input) : null), [input]);
  const key = useMemo(() => (request ? hash(JSON.stringify(request)) : ""), [request]);
  const base = useMemo(() => (input ? generateStorefront(input) : null), [input]);

  const cache = useRef(new Map<string, StorefrontCopy>());
  const [result, setResult] = useState<Result | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!active || !request) return;
    const cached = cache.current.get(key);
    if (cached) {
      setResult({ key, status: "ai", copy: cached });
      return;
    }
    const ctrl = new AbortController();
    setResult({ key, status: "loading", copy: null });
    void (async () => {
      const ok = await getAiHealth();
      if (ctrl.signal.aborted) return;
      if (!ok) {
        setResult({ key, status: "fallback", copy: null });
        return;
      }
      try {
        const copy = await fetchStorefront(request, ctrl.signal);
        cache.current.set(key, copy);
        setResult({ key, status: "ai", copy });
      } catch (err) {
        if (ctrl.signal.aborted || isAbortError(err)) return;
        invalidateAiHealth();
        setResult({ key, status: "fallback", copy: null });
      }
    })();
    return () => ctrl.abort();
  }, [active, key, request, nonce]);

  /** Ask for a fresh draft (drops the cached one for these inputs). */
  const regenerate = useCallback(() => {
    cache.current.delete(key);
    invalidateAiHealth();
    setNonce((n) => n + 1);
  }, [key]);

  const current = result && result.key === key ? result : null;
  const status: AiStorefrontStatus = current ? current.status : active && request ? "loading" : "idle";
  const storefront: Storefront | null = base && current?.copy ? withAiCopy(base, current.copy) : base;

  return { storefront, status, regenerate };
}
