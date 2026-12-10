import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "terracotta" | "emerald" | "ink" | "outline" | "dark" | "quiet";

export type BadgeProps = {
  tone?: BadgeTone;
  icon?: LucideIcon;
  size?: "sm" | "md";
  className?: string;
  /** Optional colour for the icon (e.g. a category colorVar). */
  iconColor?: string;
  children: ReactNode;
  title?: string;
};

const tones: Record<BadgeTone, string> = {
  neutral: "bg-sand-deep text-ink border-transparent",
  terracotta: "bg-terracotta-soft text-terracotta-ink border-transparent",
  emerald: "bg-emerald-soft text-emerald border-transparent",
  ink: "bg-ink text-sand border-transparent",
  outline: "bg-transparent text-ink-muted border-line",
  dark: "bg-white/10 text-glass-fg border-white/10",
  /** Text + icon, no fill (host cards). */
  quiet: "bg-transparent text-ink-muted !px-0 [&>svg]:text-emerald",
};

/** Non-interactive label (POD flags, status). Icon + text, never colour alone. */
export function Badge({ tone = "neutral", icon: Icon, size = "md", className, iconColor, children, title }: BadgeProps) {
  return (
    <span
      title={title}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap",
        tone !== "quiet" && "border",
        size === "sm" ? "px-2.5 py-0.5 text-[0.8125rem]" : "px-3 py-1 text-sm",
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon aria-hidden className={size === "sm" ? "size-3.5" : "size-4"} strokeWidth={2.2} style={iconColor ? { color: iconColor } : undefined} />}
      {children}
    </span>
  );
}
