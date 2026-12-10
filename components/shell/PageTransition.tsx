"use client";

import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Skeleton, SkeletonCard } from "@/components/ui/Skeleton";
import { useIntroPhase } from "@/lib/intro";

const SKELETON_MS = 250;
const AFTER_INTRO_MS = 380;

/** Generic page-shaped skeleton: title, subtitle, a row of three cards. */
export function PageSkeleton() {
  return (
    <div aria-hidden className="flex flex-col">
      <div className="mb-12 flex flex-col gap-4">
        <Skeleton className="h-10 w-2/3 max-w-md" rounded="rounded-2xl" />
        <Skeleton className="h-5 w-full max-w-xl" rounded="rounded-full" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard className="hidden sm:block" />
        <SkeletonCard className="hidden xl:block" />
      </div>
    </div>
  );
}

/**
 * Route-change choreography (the short version of the intro): content drops
 * to skeletons for 250ms, then the new screen mounts and its <Stagger> /
 * <PageHeader> children rise in. After the intro: skeleton for ~380ms first.
 * Moves focus to <main> on route change. Reduced motion: no skeleton delay.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const intro = useIntroPhase();
  const reduced = useReducedMotion();
  const [prevPath, setPrevPath] = useState(pathname);
  const [prevIntro, setPrevIntro] = useState(intro);
  /** ms to keep the skeleton up (0 = show content). */
  const [holdMs, setHoldMs] = useState(0);
  const [navigated, setNavigated] = useState(false);

  // Derive the hold from changes during render (React's "adjust state on prop change" pattern).
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setNavigated(true);
    if (!reduced) setHoldMs(SKELETON_MS);
  }
  if (intro !== prevIntro) {
    setPrevIntro(intro);
    if (intro === "done" && !reduced) setHoldMs(AFTER_INTRO_MS);
  }

  useEffect(() => {
    if (!holdMs) return;
    const id = window.setTimeout(() => setHoldMs(0), holdMs);
    return () => window.clearTimeout(id);
  }, [holdMs, pathname]);

  useEffect(() => {
    if (holdMs || !navigated) return;
    document.getElementById("main")?.focus({ preventScroll: true });
  }, [holdMs, navigated, pathname]);

  const holding = holdMs > 0;
  // The welcome screen ("/") is what the intro reveals into: it renders under
  // the reveal and staggers its own content in once the intro is done.
  const welcome = pathname === "/";
  const showSkeleton = !welcome && (intro === "playing" || holding);

  return showSkeleton ? (
    <motion.div key="skeleton" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
      <PageSkeleton />
    </motion.div>
  ) : (
    <div key={pathname} className={welcome ? "flex flex-1 flex-col" : undefined}>
      {children}
    </div>
  );
}
