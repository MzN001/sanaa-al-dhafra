"use client";

import { Accessibility, Baby, Footprints } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import { translate, useT } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import type { PodNeeds } from "@/lib/prefs";

export const POD_ICONS: Record<keyof PodNeeds, LucideIcon> = {
  wheelchair: Accessibility,
  pavedPath: Footprints,
  kidFriendly: Baby,
};

export const POD_KEYS: Array<keyof PodNeeds> = ["wheelchair", "pavedPath", "kidFriendly"];

export type PodBadgesProps = {
  pod: PodNeeds;
  size?: "sm" | "md";
  /** Long labels ("Wheelchair accessible"). */
  long?: boolean;
  /** On dark surfaces (dark) or as quiet text + icon without fills (quiet). */
  tone?: "light" | "dark" | "quiet";
  /** Render in a fixed language (e.g. the bilingual Host Studio preview) instead of the UI language. */
  locale?: Locale;
  className?: string;
};

/** Emerald badges for each POD/family feature the host has. Renders nothing if none. */
export function PodBadges({ pod, size = "sm", long = false, tone = "light", locale, className }: PodBadgesProps) {
  const { t: tUi } = useT();
  const t: typeof tUi = locale ? (key, vars) => translate(locale, key, vars) : tUi;
  const keys = POD_KEYS.filter((k) => pod[k]);
  if (keys.length === 0) return null;
  return (
    <ul className={cn("flex flex-wrap", tone === "quiet" ? "gap-x-3 gap-y-1" : "gap-2", className)} aria-label={t("pod.title")}>
      {keys.map((k) => (
        <li key={k}>
          <Badge tone={tone === "dark" ? "dark" : tone === "quiet" ? "quiet" : "emerald"} size={size} icon={POD_ICONS[k]}>
            {t(long ? (`pod.${k}Long` as const) : (`pod.${k}` as const))}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
