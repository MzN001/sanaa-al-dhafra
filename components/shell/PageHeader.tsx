"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { SpeakButton } from "@/components/ui/SpeakButton";
import { cn } from "@/lib/cn";
import { riseItem, staggerContainer } from "@/lib/motion";
import { useIntroPhase } from "@/lib/intro";

export type PageHeaderProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  /** Controls aligned to the end on wide screens, below on narrow. */
  actions?: ReactNode;
  /** Text for the read-aloud button (defaults to title + subtitle when both are strings). */
  speakText?: string;
  /** Title and actions on one row with a small gap below (tool screens like Explore). */
  compact?: boolean;
  className?: string;
};

/**
 * Screen title block: one h1, a calm subtitle (max 60ch), optional actions.
 * Includes bottom margin (mb-8 / mb-10; compact: mb-4 / mb-5) — don't add more above your content.
 */
export function PageHeader({ title, subtitle, actions, speakText, compact = false, className }: PageHeaderProps) {
  const intro = useIntroPhase();
  const speech = speakText ?? (typeof title === "string" ? `${title}. ${typeof subtitle === "string" ? subtitle : ""}` : undefined);
  return (
    <motion.header
      variants={staggerContainer(0.06)}
      initial="hidden"
      animate={intro === "done" ? "show" : "hidden"}
      className={cn(
        "flex flex-col lg:flex-row lg:justify-between",
        compact ? "mb-4 gap-3 sm:mb-5 lg:items-center" : "mb-8 gap-5 sm:mb-10 lg:items-end",
        className,
      )}
    >
      <div className="min-w-0 max-w-[46rem]">
        <motion.h1 variants={riseItem} className={cn("font-semibold leading-[1.15]", compact ? "text-[1.75rem] sm:text-[2rem]" : "text-[1.875rem] sm:text-[2.25rem]")}>
          {title}
        </motion.h1>
        {subtitle && (
          <motion.p variants={riseItem} className="mt-2 max-w-[60ch] text-base text-ink-muted sm:text-[1.0625rem]">
            {subtitle}
          </motion.p>
        )}
      </div>
      {(actions || speech) && (
        <motion.div variants={riseItem} className="flex flex-wrap items-center gap-2">
          {speech && <SpeakButton text={speech} />}
          {actions}
        </motion.div>
      )}
    </motion.header>
  );
}
