"use client";

import { ArrowLeft, ArrowRight, ImagePlus, LoaderCircle, Star, X } from "lucide-react";
import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { cn } from "@/lib/cn";
import { interpolate, useStrings } from "@/lib/i18n";
import { LIMITS } from "@/lib/store/engine";
import { resolvePhotoUrl } from "@/lib/store/client";
import { SELLER_STRINGS } from "./strings";

/**
 * Keep each photo well under LIMITS.photoBytes (900 KB decoded): the server
 * caps a listing body at ~7 MB, and local mode stores photos in
 * localStorage, so we aim for ~450 KB.
 */
const TARGET_BYTES = Math.min(450_000, LIMITS.photoBytes);
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

const dataUrlBytes = (u: string) => Math.floor(((u.length - u.indexOf(",") - 1) * 3) / 4);

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("decode"));
      img.src = url;
    });
    return img;
  } finally {
    // Safe to revoke after load: the decoded bitmap stays.
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

/** Downscale (long edge 1600 → 1280 → 1024) and JPEG-compress until under TARGET_BYTES. */
export async function compressPhoto(file: File): Promise<string> {
  const img = await loadImage(file);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  for (const edge of [1600, 1280, 1024, 800]) {
    const scale = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    ctx.fillStyle = "#ffffff"; // transparent PNGs → white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.72, 0.62]) {
      const out = canvas.toDataURL("image/jpeg", q);
      if (dataUrlBytes(out) <= TARGET_BYTES) return out;
    }
  }
  throw new Error("too_large");
}

export function PhotoUploader({ photos, onChange, error, alt }: { photos: string[]; onChange: (p: string[]) => void; error?: string; alt: string }) {
  const S = useStrings(SELLER_STRINGS).photos;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const max = LIMITS.photosPerListing;
  const full = photos.length >= max;

  const add = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, max - photos.length);
    if (!list.length) return;
    setBusy(true);
    setProblem(null);
    const out: string[] = [];
    let bad = false;
    for (const f of list) {
      if (!ACCEPT.includes(f.type)) {
        bad = true;
        continue;
      }
      try {
        out.push(await compressPhoto(f));
      } catch {
        bad = true;
      }
    }
    setBusy(false);
    if (bad) setProblem(S.failed);
    if (out.length) onChange([...photos, ...out].slice(0, max));
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length || from === to) return;
    const next = [...photos];
    const [p] = next.splice(from, 1);
    next.splice(to, 0, p);
    onChange(next);
  };

  const onDropZone = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files?.length) void add(e.dataTransfer.files);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-ink-subtle">{interpolate(S.hint, { max })}</p>
      {photos.length > 0 && (
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p, i) => (
            <li
              key={`${p.slice(-24)}-${i}`}
              draggable
              onDragStart={(e) => {
                setDragIndex(i);
                e.dataTransfer?.setData("text/plain", String(i));
              }}
              onDragEnd={() => setDragIndex(null)}
              onDragOver={(e) => {
                e.preventDefault();
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dragIndex !== null) move(dragIndex, i);
                else if (e.dataTransfer?.files?.length) void add(e.dataTransfer.files);
                setDragIndex(null);
              }}
              className={cn(
                "group relative overflow-hidden rounded-xl border bg-cream-deep",
                i === 0 ? "border-ink" : "border-line",
                dragIndex === i && "opacity-50",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={resolvePhotoUrl(p)} alt={`${alt} — ${interpolate(S.alt, { n: i + 1, total: photos.length })}`} className="aspect-[4/3] w-full cursor-grab object-cover" />
              {i === 0 && (
                <span className="absolute start-2 top-2 inline-flex h-6 items-center gap-1 rounded-full bg-ink px-2 text-xs font-medium text-cream">
                  <Star aria-hidden className="size-3" />
                  {S.cover}
                </span>
              )}
              <button
                type="button"
                onClick={() => onChange(photos.filter((_, j) => j !== i))}
                aria-label={`${S.remove} ${i + 1}`}
                className="absolute end-1 top-1 grid size-11 place-items-center rounded-full"
              >
                <span className="grid size-8 place-items-center rounded-full bg-card/95 text-ink shadow-card transition-colors hover:bg-accent hover:text-on-accent">
                  <X aria-hidden className="size-4" />
                </span>
              </button>
              <div className="flex items-center justify-between gap-1 border-t border-line bg-card px-1">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                  aria-label={`${S.moveEarlier} (${i + 1})`}
                  className="grid size-11 place-items-center rounded-full text-ink-muted hover:text-ink disabled:opacity-30"
                >
                  <ArrowLeft aria-hidden className="size-4 rtl:-scale-x-100" />
                </button>
                {i !== 0 ? (
                  <button type="button" onClick={() => move(i, 0)} className="min-h-11 rounded-full px-2 text-[0.8125rem] font-medium text-ink hover:text-accent-ink">
                    {S.makeCover}
                  </button>
                ) : (
                  <span className="text-[0.8125rem] text-ink-subtle">1/{photos.length}</span>
                )}
                <button
                  type="button"
                  disabled={i === photos.length - 1}
                  onClick={() => move(i, i + 1)}
                  aria-label={`${S.moveLater} (${i + 1})`}
                  className="grid size-11 place-items-center rounded-full text-ink-muted hover:text-ink disabled:opacity-30"
                >
                  <ArrowRight aria-hidden className="size-4 rtl:-scale-x-100" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      {full ? (
        <p className="text-sm text-ink-muted">{interpolate(S.full, { max })}</p>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDropZone}
          className={cn(
            "flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors",
            over ? "border-accent bg-accent-soft" : "border-line-strong",
          )}
        >
          {busy ? (
            <p className="inline-flex items-center gap-2 text-ink-muted" role="status">
              <LoaderCircle aria-hidden className="size-5 animate-spin" />
              {S.adding}
            </p>
          ) : (
            <>
              <ImagePlus aria-hidden className="size-6 text-ink-muted" />
              <p className="text-ink-muted">
                {S.drop}{" "}
                <button type="button" onClick={() => input.current?.click()} className="link min-h-11 font-medium text-ink">
                  {S.pick}
                </button>
              </p>
            </>
          )}
          <input
            ref={input}
            type="file"
            accept={ACCEPT.join(",")}
            multiple
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              if (e.target.files) void add(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      )}
      {(problem || error) && (
        <p role="alert" className="text-sm font-medium text-accent-ink">
          {error ?? problem}
        </p>
      )}
    </div>
  );
}
