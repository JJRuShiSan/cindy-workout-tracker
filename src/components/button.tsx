import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary";
/** The background the button sits on; sets the focus-ring gap and secondary text colour. */
export type ButtonBackdrop = "paper" | "night";

/**
 * Shared button look. Primary: `accent` with `ink-strong` text (5.3:1; white
 * would fail). Secondary: accent outline. Both 64 px tall, full width, with a
 * pressed state and a visible focus ring (accent, 3.5:1+ on either backdrop).
 */
export function buttonClass(variant: ButtonVariant, on: ButtonBackdrop, className?: string): string {
  return cn(
    "flex h-16 w-full items-center justify-center gap-2 rounded-full px-6 text-lg font-bold tracking-[-0.01em]",
    "transition active:scale-[.98] disabled:opacity-60 motion-reduce:transition-none motion-reduce:active:scale-100",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
    on === "night" ? "focus-visible:ring-offset-night" : "focus-visible:ring-offset-paper",
    variant === "primary" && "bg-accent text-ink-strong active:bg-accent-pressed",
    variant === "secondary" && "border-2 border-accent",
    variant === "secondary" && (on === "night" ? "text-surface active:bg-white/10" : "text-ink-strong active:bg-sunken"),
    className,
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant: ButtonVariant; on: ButtonBackdrop };

/** A link that looks like a button (navigation, not an action). */
export function ButtonLink({ variant, on, className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClass(variant, on, className)} {...props} />;
}

/**
 * Inline text link, underlined, with a 44 px tall tap area. On paper it uses
 * `accent-text` (5.3:1), on night `accent-on-night` (5.8:1).
 */
export function textLinkClass(on: ButtonBackdrop, className?: string): string {
  return cn(
    "inline-flex min-h-11 items-center rounded-md px-1 font-medium underline decoration-2 underline-offset-4 active:opacity-70",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
    on === "night" ? "text-accent-on-night" : "text-accent-text",
    className,
  );
}

type TextLinkProps = ComponentProps<typeof Link> & { on: ButtonBackdrop };

export function TextLink({ on, className, ...props }: TextLinkProps) {
  return <Link className={textLinkClass(on, className)} {...props} />;
}
