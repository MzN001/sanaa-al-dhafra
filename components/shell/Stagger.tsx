"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { useIntroPhase } from "@/lib/intro";
import { riseItem, STAGGER, staggerContainer } from "@/lib/motion";

type ContainerTag = "div" | "ul" | "ol" | "section";
type ItemTag = "div" | "li" | "article" | "section";

const containers = { div: motion.div, ul: motion.ul, ol: motion.ol, section: motion.section } as const;
const items = { div: motion.div, li: motion.li, article: motion.article, section: motion.section } as const;

export type StaggerProps = {
  as?: ContainerTag;
  className?: string;
  /** Seconds between children (default 0.06). */
  stagger?: number;
  /** Seconds before the first child. */
  delay?: number;
  /** Animate when scrolled into view instead of on mount. */
  inView?: boolean;
  id?: string;
  "aria-label"?: string;
  children: ReactNode;
};

/**
 * Container that staggers its <StaggerItem> children in (rise 16px + fade,
 * 60ms apart). Waits for the intro to finish. Reduced motion → fade only.
 *
 *   <Stagger className="grid gap-6 sm:grid-cols-2">
 *     {hosts.map(h => <StaggerItem key={h.id}><HostCard host={h} /></StaggerItem>)}
 *   </Stagger>
 */
export function Stagger({ as = "div", className, stagger = STAGGER, delay = 0, inView = false, children, ...rest }: StaggerProps) {
  const intro = useIntroPhase();
  const Comp = containers[as];
  const ready = intro === "done";
  const variants = staggerContainer(stagger, delay);
  return inView ? (
    <Comp className={className} variants={variants} initial="hidden" whileInView={ready ? "show" : undefined} viewport={{ once: true, margin: "0px 0px -8% 0px" }} {...rest}>
      {children}
    </Comp>
  ) : (
    <Comp className={className} variants={variants} initial="hidden" animate={ready ? "show" : "hidden"} {...rest}>
      {children}
    </Comp>
  );
}

export type StaggerItemProps = {
  as?: ItemTag;
  className?: string;
  id?: string;
  children: ReactNode;
};

/** Child of <Stagger>. Must be a direct motion child (no extra wrapper between). */
export function StaggerItem({ as = "div", className, children, id }: StaggerItemProps) {
  const Comp = items[as];
  return (
    <Comp className={className} variants={riseItem} id={id}>
      {children}
    </Comp>
  );
}
