"use client";

import { Braces, Check, EyeOff, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useStrings } from "@/lib/i18n";
import { useStore } from "@/lib/store/client";
import type { ExportFormat } from "./export/anonymize";
import { downloadAnonExport } from "./export/download";
import { IMPACT_STRINGS } from "./strings";

/** "Export Anonymized Proof" — what is and is not included, and two download buttons. */
export function ExportPanel() {
  const s = useStrings(IMPACT_STRINGS);
  const { syncState } = useStore();
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async (format: ExportFormat) => {
    setBusy(format);
    setStatus(null);
    try {
      const r = await downloadAnonExport(format, syncState);
      setStatus({ ok: true, text: r.producedBy === "server" ? s.exportDoneServer : s.exportDoneDevice });
    } catch (e) {
      setStatus({ ok: false, text: e instanceof Error && e.message === "rate_limited" ? s.exportRateLimited : s.exportFailed });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card as="section" padding="lg" aria-labelledby="impact-export">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start lg:gap-12">
        <div className="min-w-0">
          <h2 id="impact-export" className="text-xl font-semibold sm:text-2xl">
            {s.exportTitle}
          </h2>
          <p className="mt-2 max-w-[60ch] text-ink-muted">{s.exportBody}</p>
          <ul className="mt-5 flex max-w-[64ch] flex-col gap-3 text-[0.9375rem]">
            <li className="flex gap-3">
              <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" strokeWidth={2} />
              <span>{s.exportIncluded}</span>
            </li>
            <li className="flex gap-3">
              <EyeOff aria-hidden className="mt-0.5 size-5 shrink-0 text-accent-ink" strokeWidth={2} />
              <span>{s.exportExcluded}</span>
            </li>
            <li className="flex gap-3 text-ink-muted">
              <span aria-hidden className="mt-1 size-4 shrink-0 rounded-sm border border-ink-subtle bg-[repeating-linear-gradient(135deg,var(--ink-subtle)_0_1.5px,transparent_1.5px_5px)]" />
              <span>{s.exportSampleNote}</span>
            </li>
          </ul>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
          <Button variant="primary" icon={Braces} loading={busy === "json"} disabled={busy !== null} onClick={() => void run("json")}>
            {busy === "json" ? s.exportWorking : s.exportJson}
          </Button>
          <Button variant="secondary" icon={FileSpreadsheet} loading={busy === "csv"} disabled={busy !== null} onClick={() => void run("csv")}>
            {busy === "csv" ? s.exportWorking : s.exportCsv}
          </Button>
        </div>
      </div>
      <p aria-live="polite" className="mt-4 min-h-6 text-sm text-ink-muted">
        {status && (
          <span className="inline-flex items-center gap-2">
            {status.ok && <Check aria-hidden className="size-4" />}
            {status.text}
          </span>
        )}
      </p>
    </Card>
  );
}
