"use client";

import { AnimatePresence, motion } from "motion/react";
import { ImagePlus, RefreshCw, Trash } from "lucide-react";
import { useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useStrings, useT } from "@/lib/i18n";
import { DURATION, EASE_OUT } from "@/lib/motion";
import { HOST_STRINGS } from "./strings";

/**
 * Photo picker with local preview. Creates an object URL for the chosen file;
 * the draft hook revokes it when the photo is replaced/removed or on unmount.
 */
export function PhotoField({ url, onChange }: { url: string | null; onChange: (url: string | null) => void }) {
  const { t } = useT();
  const s = useStrings(HOST_STRINGS);
  const [dragging, setDragging] = useState(false);

  const take = (file: File | undefined | null) => {
    if (!file || !file.type.startsWith("image/")) return;
    onChange(URL.createObjectURL(file));
  };
  const onInput = (e: ChangeEvent<HTMLInputElement>) => {
    take(e.target.files?.[0]);
    e.target.value = ""; // allow choosing the same file again
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    take(e.dataTransfer.files?.[0]);
  };
  const dragProps = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop,
  };

  const fileInput = <input type="file" accept="image/*" onChange={onInput} className="sr-only" />;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {url ? (
        <motion.div
          key="preview"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1, transition: { duration: DURATION.slow, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
          className="flex flex-col gap-4"
          {...dragProps}
        >
          <figure className="overflow-hidden rounded-card border border-line bg-sand-deep">
            {/* eslint-disable-next-line @next/next/no-img-element -- local blob: preview, next/image can't optimise it */}
            <img src={url} alt={t("host.photoAlt")} className="aspect-[4/3] w-full object-cover" />
          </figure>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line px-5 text-[0.9375rem] font-medium text-ink",
                "transition-colors duration-200 hover:border-line-strong hover:bg-sand-deep",
                "has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-[3px] has-[:focus-visible]:outline-ink has-[:focus-visible]:outline-solid",
              )}
            >
              <RefreshCw aria-hidden className="size-5" />
              <span>{t("host.photoChange")}</span>
              {fileInput}
            </label>
            <Button variant="secondary" icon={Trash} onClick={() => onChange(null)}>
              {s.removePhoto}
            </Button>
          </div>
        </motion.div>
      ) : (
        <motion.label
          key="empty"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: DURATION.base } }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          {...dragProps}
          className={cn(
            "flex min-h-[15rem] cursor-pointer flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed p-6 text-center",
            "transition-colors duration-200",
            "has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-[3px] has-[:focus-visible]:outline-ink has-[:focus-visible]:outline-solid",
            dragging ? "border-terracotta bg-terracotta-soft" : "border-line-strong bg-sand-deep/40 hover:border-terracotta hover:bg-sand-deep/70",
          )}
        >
          <span aria-hidden className="grid size-16 place-items-center rounded-full bg-card text-terracotta shadow-card">
            <ImagePlus className="size-8" strokeWidth={1.9} />
          </span>
          <span className="text-lg font-semibold">{t("host.photo")}</span>
          <span className="max-w-[24ch] text-ink-muted">{s.photoDrop}</span>
          <span className="text-sm text-ink-muted">{t("host.photoHint")}</span>
          {fileInput}
        </motion.label>
      )}
    </AnimatePresence>
  );
}
