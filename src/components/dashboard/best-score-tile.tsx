import { Trophy } from "lucide-react";
import Link from "next/link";
import { formatScore, toScore } from "@/lib/cindy";
import { formatDay } from "@/lib/dates";
import { LEVEL_LABEL } from "@/lib/workout-labels";
import type { PersonalRecordDto, WorkoutScaling } from "@/types/api";
import { Eyebrow, TileFooter, cardClass, tileClass } from "./tile";

/** Half-width tile: the best score at one level, or a dashed empty card when there is none. */
export function BestScoreTile({ level, best, now }: { level: WorkoutScaling; best: PersonalRecordDto | null; now: Date }) {
  const label = LEVEL_LABEL[level];

  if (!best) {
    return (
      <div className={cardClass("border-2 border-dashed border-muted")}>
        <Eyebrow className="text-muted">
          <Trophy size={16} strokeWidth={2.25} aria-hidden />
          Best {label}
        </Eyebrow>
        <p className="mt-1.5 text-[17px] font-bold leading-tight text-ink-strong">No {label} score yet</p>
        <p className="mt-1.5 text-[15px] leading-snug text-muted">Choose {label} when you start.</p>
      </div>
    );
  }

  const { rounds, extraReps } = toScore(best.totalReps);
  return (
    <Link
      href={`/workouts/${best.workoutId}/summary`}
      aria-label={`Best ${label} score: ${rounds} rounds and ${extraReps} reps, ${formatDay(best.startedAt, now)}. See the summary.`}
      className={tileClass()}
    >
      <Eyebrow>
        <Trophy size={16} strokeWidth={2.25} aria-hidden />
        Best {label}
      </Eyebrow>
      <span className="mt-3 text-[34px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink-strong">
        {formatScore(best.totalReps)}
      </span>
      <span className="mt-1 text-[13px] text-muted">{formatDay(best.startedAt, now)}</span>
      <TileFooter>Summary</TileFooter>
    </Link>
  );
}
