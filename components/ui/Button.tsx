"use client";

import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode, Ref } from "react";
import { cn } from "@/lib/cn";
import { translate } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";

export type ButtonVariant = "primary" | "accent" | "emerald" | "secondary" | "ghost" | "glass";
export type ButtonSize = "md" | "lg" | "icon";

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading icon (decorative; the visible label names the action). */
  icon?: LucideIcon;
  /** Trailing icon. Directional icons: add `rtl:-scale-x-100` via iconClassName. */
  iconEnd?: LucideIcon;
  iconClassName?: string;
  loading?: boolean;
  fullWidth?: boolean;
  className?: string;
  children?: ReactNode;
};

type AsButton = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    href?: undefined;
    ref?: Ref<HTMLButtonElement>;
  };

type AsLink = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "className" | "children" | "href"> & {
    href: string;
    /** Open in a new tab with rel="noopener noreferrer" (wa.me, Google Maps). */
    external?: boolean;
    ref?: Ref<HTMLAnchorElement>;
  };

export type ButtonProps = AsButton | AsLink;

const base =
  "relative inline-flex items-center justify-center gap-2 rounded-full text-center leading-snug font-medium select-none text-balance " +
  "transition-[background-color,color,border-color,transform,filter] duration-200 ease-out active:scale-[0.97] " +
  "disabled:opacity-45 disabled:active:scale-100 aria-disabled:opacity-45";

/**
 * primary   — ink fill, cream text → hover: burnt-orange fill, ink text (THE default CTA)
 * secondary — hairline ink outline → hover: orange outline + deep-orange text
 * accent    — burnt-orange fill, ink text → hover: ink fill (rare: one hero action)
 * ghost     — text only, quiet hover wash
 * emerald   — legacy alias of primary (the palette has no green)
 * glass     — on ink/photo surfaces
 */
const variants: Record<ButtonVariant, string> = {
  primary: "bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)]",
  accent: "bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)]",
  emerald: "bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)]",
  secondary: "bg-card text-ink border border-line-strong hover:border-accent hover:text-accent-ink",
  ghost: "text-ink hover:bg-cream-deep",
  glass: "text-glass-fg hover:bg-glass-hover",
};

const sizes: Record<ButtonSize, string> = {
  md: "min-h-11 px-5 py-1.5 text-[0.9375rem]",
  lg: "min-h-13 px-6 py-2 text-base",
  icon: "size-11 p-0 text-base",
};

/**
 * Button / link-button. 44px min height (52px for lg — the one primary CTA
 * of a view). Accent (terracotta) is for that one main action; everything
 * else is primary (ink), secondary (hairline) or ghost. Renders:
 *  - <button> by default
 *  - next/link <Link> when `href` is internal
 *  - <a target="_blank"> when `external`
 * For size="icon", pass `aria-label` (and wrap in <Tooltip> if useful).
 */
export function Button(props: ButtonProps) {
  const { locale } = usePrefs();
  const {
    variant = "primary",
    size = "md",
    icon: Icon,
    iconEnd: IconEnd,
    iconClassName,
    loading,
    fullWidth,
    className,
    children,
  } = props;

  const cls = cn(base, variants[variant], sizes[size], fullWidth && "w-full", className);
  const iconSize = size === "lg" ? "size-5" : "size-[1.125rem]";
  const content = (
    <>
      {loading ? (
        <LoaderCircle aria-hidden className={cn(iconSize, "animate-spin")} />
      ) : (
        Icon && <Icon aria-hidden className={cn(iconSize, "shrink-0", iconClassName)} strokeWidth={2} />
      )}
      {children}
      {IconEnd && <IconEnd aria-hidden className={cn(iconSize, "shrink-0", iconClassName)} strokeWidth={2} />}
    </>
  );

  if (props.href !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { variant: _v, size: _s, icon: _i, iconEnd: _ie, iconClassName: _ic, loading: _l, fullWidth: _f, className: _c, children: _ch, external, href, ref, ...rest } = props;
    if (external) {
      return (
        <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" className={cls} {...rest}>
          {content}
          <span className="sr-only"> {translate(locale, "common.opensInNewTab")}</span>
        </a>
      );
    }
    return (
      <Link ref={ref} href={href} className={cls} {...rest}>
        {content}
      </Link>
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { variant: _v, size: _s, icon: _i, iconEnd: _ie, iconClassName: _ic, loading: _l, fullWidth: _f, className: _c, children: _ch, ref, type, disabled, ...rest } = props;
  return (
    <button ref={ref} type={type ?? "button"} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {content}
    </button>
  );
}
