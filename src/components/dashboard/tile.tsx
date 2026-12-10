import { ChevronRight } from "@/components/icons";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Dashboard tile look: a card that reads as a button. When pressed it scales
 * down slightly (design system §5.1). Plain cards use `cardClass`.
 */
export function tileClass(className?: string): string {
  return cn(
    "flex flex-col rounded-md bg-surface p-[18px] text-left",
    "transition-transform duration-150 ease-out active:scale-[0.97]",
    "motion-reduce:transition-none motion-reduce:active:scale-100",
    "focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-primary",
    className,
  );
}

/** A card that is not a button: no shadow, no pressed state. */
export function cardClass(className?: string): string {
  return cn("flex flex-col rounded-md p-[18px]", className);
}

/** Small uppercase label at the top of a tile, with an optional date on the right. */
export function Eyebrow({ children, aside, className }: { children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 text-[13px]  uppercase tracking-[0.08em] text-accent",
        className,
      )}
    >
      {children}
      {aside ? (
        <span className="ml-auto text-caption normal-case tracking-normal text-secondary">{aside}</span>
      ) : null}
    </span>
  );
}

/** Bottom row of a tappable tile: what tapping does, and an arrow. */
export function TileFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "mt-auto flex items-center justify-between gap-2 pt-4 text-[15px] text-text",
        className,
      )}
    >
      <span>{children}</span>
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-text">
        <ChevronRight size={20} strokeWidth={2.5} />
      </span>
    </span>
  );
}

/** "Standard" / "Modified" tag next to a score. */
export function LevelTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full bg-surface px-2.5 text-[13px]  tracking-[0.02em] text-text",
        className,
      )}
    >
      {children}
    </span>
  );
}
