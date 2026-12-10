import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/logo";
import { ProgressRing } from "@/components/progress-ring";
import { cn } from "@/lib/utils";

/**
 * Shared pieces of the Home and Summary screens (Figma: 24 px sides).
 *
 * ScreenHeader: title (24 px) and an optional line under it, the logo at the
 * right. Without the line, the title sits level with the logo (Profile).
 */
export function ScreenHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="flex items-start justify-between pt-7">
      <div className={cn("pl-3", children ? null : "pt-4")}>
        <h1 className="text-h1 leading-[30px] text-text">{title}</h1>
        {children ? <p className="text-body text-text">{children}</p> : null}
      </div>
      <LogoMark size="md" className="size-12" />
    </header>
  );
}

/** Section heading in a 79 px band (Figma), so the card after it starts 76 px below the one before. */
export function SectionTitle({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <h2 id={id} className={cn("flex h-[76px] items-center pt-[3px] text-h1 text-text", className)}>
      {children}
    </h2>
  );
}

/** "9 / rounds" over two lines (singular for 1). */
export function RoundsLines({ rounds }: { rounds: number }) {
  return (
    <>
      {rounds}
      <br />
      {rounds === 1 ? "round" : "rounds"}
    </>
  );
}

/** Classes of the score card box (354 × 181, accent-tint), for a div or a link. */
export const scoreCardClass = "flex min-h-[181px] items-start gap-2 rounded-md bg-accent-tint pb-5 pl-5 pt-5 text-text";

/** Inside of the score card: a lead line, the rounds, a footer line, and the ring for the unfinished round. */
/** `hidden`: the text is for sight only (the caller gives screen readers a sentence instead). */
export function ScoreCardBody({
  lead,
  rounds,
  footer,
  fraction,
  hidden = false,
}: {
  lead: string;
  rounds: ReactNode;
  footer: string;
  fraction: number;
  hidden?: boolean;
}) {
  return (
    <>
      <span aria-hidden={hidden || undefined} className="min-w-0 flex-1 pt-1">
        <span className="block text-body">{lead}</span>
        <span className="mt-[9px] block text-display">{rounds}</span>
        <span className="mt-4 block text-body">{footer}</span>
      </span>
      <ProgressRing fraction={fraction} className="relative mr-[23px] shrink-0 text-accent max-[360px]:mr-3" />
    </>
  );
}
