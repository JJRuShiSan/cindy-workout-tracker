import { Play } from "@/components/icons";
import Link from "next/link";
import { ROUND, TIME_CAP_SECONDS } from "@/lib/cindy";
// import { LEVEL_LABEL } from "@/lib/workout-labels";
import { cn } from "@/lib/utils";
import { Eyebrow, TileFooter, tileClass } from "./tile";

/** The main action: start a new Cindy. Accent, full width, first on the page. */
export function StartTile({ firstTime }: { firstTime: boolean }) {
  return (
    <Link href="/start" className={tileClass("col-span-2 bg-accent active:bg-accent")}>
      <Eyebrow className="text-primary">{firstTime ? "Start here" : "New workout"}</Eyebrow>
      <span className="mt-2.5 flex items-center gap-4">
        <span aria-hidden className="grid size-[72px] shrink-0 place-items-center rounded-full bg-primary text-accent">
          <Play size={32} fill="currentColor" strokeWidth={0} className="translate-x-0.5" />
        </span>
        <span>
          <span className="block text-[30px] leading-[1.1] tracking-[-0.02em] text-primary">
            {firstTime ? "Your first Cindy" : "Start Cindy"}
          </span>
          <span className="mt-1 block text-[15px] leading-snug text-primary">
            {TIME_CAP_SECONDS / 60} minutes, as many rounds as you can
          </span>
        </span>
      </span>
      <span className="mt-3.5 flex flex-wrap gap-1.5" aria-label="One round">
        {ROUND.map((step) => (
          <span
            key={step.movement}
            className={cn(
              "inline-flex h-[30px] items-center rounded-full bg-primary px-3 text-caption text-text",
            )}
          >
            {step.reps} {step.label.toLowerCase()}
          </span>
        ))}
      </span>
      <TileFooter className="pt-3.5 text-primary">
        Just set up your camera!
      </TileFooter>
    </Link>
  );
}
