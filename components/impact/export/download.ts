"use client";

import { isStoreState } from "@/lib/store/engine";
import { buildSeedState, RETURN_ALERTS } from "@/lib/store/seed";
import type { StoreState, SyncState } from "@/lib/store/types";
import { buildAnonExport, exportFilename, serialize } from "./anonymize";
import type { ExportFormat } from "./anonymize";

/**
 * Download the anonymized proof.
 *   live  → GET /api/store/export/?format=… (the whole server store)
 *   local → the same serializer on THIS device's store (localStorage),
 *           also used when the server can't be reached.
 */

const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";
const BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");
const HAS_API = Boolean(BASE) || !STATIC_EXPORT;
/** Same key as lib/store/client.tsx LOCAL_KEY (local-mode store). */
const LOCAL_KEY = "sanaa:store:v1";

function deviceState(): StoreState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      const v: unknown = JSON.parse(raw);
      if (isStoreState(v)) return v;
    }
  } catch {
    /* fall through */
  }
  return buildSeedState();
}

function save(body: BlobPart, mime: string, filename: string) {
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export type ExportResult = { producedBy: "server" | "device" };

export async function downloadAnonExport(format: ExportFormat, syncState: SyncState): Promise<ExportResult> {
  if (HAS_API && syncState !== "local") {
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch(`${BASE}/api/store/export/?format=${format}`, { cache: "no-store", signal: ctrl.signal }).finally(() =>
        window.clearTimeout(timer),
      );
      if (res.ok) {
        const blob = await res.blob();
        save(blob, blob.type || (format === "csv" ? "text/csv" : "application/json"), exportFilename(format, new Date().toISOString()));
        return { producedBy: "server" };
      }
      if (res.status === 429) throw new Error("rate_limited");
    } catch (e) {
      if (e instanceof Error && e.message === "rate_limited") throw e;
      /* unreachable → device fallback */
    }
  }
  const data = await buildAnonExport(deviceState(), { producedBy: "device", returnCodes: RETURN_ALERTS.map((a) => a.code) });
  const out = serialize(data, format);
  save(out.body, out.mime, out.filename);
  return { producedBy: "device" };
}
