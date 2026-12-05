import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Dashboard tile look: a card with a thick dark border and a solid shadow
 * under it, so it reads as a button. When pressed it sinks 3 px. Only tiles
 * you can tap get the shadow; plain cards use `cardClass`.
 */
export function tileClass(className?: string): string {
  return cn(
    "flex flex-col rounded-3xl border-2 border-night bg-surface p-[18px] text-left",
    "shadow-[0_4px_0_theme(colors.night.DEFAULT)] transition-[transform,box-shadow] duration-100 ease-out",
    "active:translate-y-[3px] active:shadow-[0_1px_0_theme(colors.night.DEFAULT)]",
    "motion-reduce:transition-none motion-reduce:active:translate-y-0",
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper",
    className,
  );
}

/** A card that is not a button: no shadow, no pressed state. */
export function cardClass(className?: string): string {
  return cn("flex flex-col rounded-3xl p-[18px]", className);
}

/** Small uppercase label at the top of a tile, with an optional date on the right. */
export function Eyebrow({ children, aside, className }: { children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-[0.08em] text-accent-text",
        className,
      )}
    >
      {children}
      {aside ? (
        <span className="ml-auto text-sm font-medium normal-case tracking-normal text-muted">{aside}</span>
      ) : null}
    </span>
  );
}

/** Bottom row of a tappable tile: what tapping does, and an arrow. */
export function TileFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "mt-auto flex items-center justify-between gap-2 pt-4 text-[15px] font-bold text-ink-strong",
        className,
      )}
    >
      <span>{children}</span>
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-night text-surface">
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
        "inline-flex h-6 items-center rounded-full bg-sunken px-2.5 text-[13px] font-bold tracking-[0.02em] text-ink",
        className,
      )}
    >
      {children}
    </span>
  );
}
