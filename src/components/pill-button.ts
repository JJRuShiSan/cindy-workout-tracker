import { cn } from "@/lib/utils";

/**
 * The Figma pill button (landing GET STARTED, START CINDY): 293 × 45, 24 px
 * corners, padding 18 at the sides, gap 8, uppercase `text-body` label.
 * Primary: accent with a primary label. Secondary: surface with a text label.
 * Disabled (design system §5.1): surface with a secondary label.
 */
export function pillButtonClass(variant: "primary" | "secondary" = "primary", className?: string): string {
  return cn(
    "mx-auto flex h-[45px] w-[293px] max-w-full shrink-0 items-center justify-center gap-2 rounded-[24px] px-[18px] text-body uppercase",
    "transition-transform duration-150 ease-out active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:bg-surface disabled:text-secondary disabled:active:scale-100",
    variant === "primary" ? "bg-accent text-primary focus-visible:outline-text" : "bg-surface text-text focus-visible:outline-accent",
    className,
  );
}
