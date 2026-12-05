import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PillHeadingProps {
  /** h1 on single-purpose screens (sign in…), h2 for sections of a longer page. */
  as: "h1" | "h2";
  children: ReactNode;
  id?: string;
  /** -1 when the heading is a scroll/focus target (e.g. "Get started"). */
  tabIndex?: number;
  className?: string;
}

/**
 * Section heading drawn as an accent tab flush with the left screen edge
 * (square left side, round right side) with a 2 px accent line filling the
 * rest of the width. Render it outside any horizontal padding. White bold
 * text at 28 px is large text, so 3.9:1 on `accent` passes.
 */
export function PillHeading({ as: Tag, children, id, tabIndex, className }: PillHeadingProps) {
  return (
    <div className={cn("flex items-center", className)}>
      <Tag
        id={id}
        tabIndex={tabIndex}
        className="flex h-[60px] shrink-0 items-center whitespace-nowrap rounded-r-full bg-accent pl-6 pr-8 text-[28px] font-bold leading-none tracking-[-0.02em] text-white outline-none short:h-14 short:pr-7 short:text-[24px]"
      >
        {children}
      </Tag>
      <span aria-hidden className="h-0.5 min-w-6 flex-1 bg-accent" />
    </div>
  );
}
