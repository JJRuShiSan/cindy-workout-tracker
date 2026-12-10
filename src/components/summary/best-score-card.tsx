import { Ban, Trophy } from "@/components/icons";
import { formatScore } from "@/lib/cindy";
import { compareToBest } from "@/lib/dashboard";
import { LEVEL_LABEL } from "@/lib/workout-labels";
import { cn } from "@/lib/utils";
import type { WorkoutDto, WorkoutStatsDto } from "@/types/api";
import { cardClass } from "@/components/dashboard/tile";

/**
 * Under the score: how it compares with the best score at the same level.
 * "New best" and "first" are only said right after the workout, once it's
 * saved; opened later (or while the finish is still being sent), a best score
 * just says it is the best.
 */
export function BestScoreCard({
  workout,
  stats,
  justFinished,
  saved,
}: {
  workout: Pick<WorkoutDto, "id" | "scaling" | "totalReps" | "startedAt" | "createdAt">;
  stats: WorkoutStatsDto;
  justFinished: boolean;
  /** The finish has reached the server. */
  saved: boolean;
}) {
  const level = LEVEL_LABEL[workout.scaling];
  const best = stats.prs[workout.scaling];
  const comparison = compareToBest(
    { workoutId: workout.id, scaling: workout.scaling, totalReps: workout.totalReps, startedAt: workout.startedAt ?? workout.createdAt },
    best,
  );

  if (comparison.kind === "below" && best) {
    return (
      <div className={cardClass("flex-row items-center gap-3.5 border border-surface bg-surface")}>
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-accent">
          <Trophy size={22} strokeWidth={2.2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] leading-snug text-secondary">
            Your best {level} score is <b className="tabular-nums text-text">{formatScore(best.totalReps)}</b>
          </p>
          <div aria-hidden className="mt-2.5 h-2 overflow-hidden rounded-full bg-surface">
            <div className="h-full rounded-full bg-accent" style={{ width: `${comparison.percent}%` }} />
          </div>
          <p className="mt-1.5 text-caption text-secondary">
            <b className="tabular-nums text-text">
              {comparison.repsShort} {comparison.repsShort === 1 ? "rep" : "reps"}
            </b>{" "}
            more to match it
          </p>
        </div>
      </div>
    );
  }

  if (comparison.kind === "equal") {
    return (
      <Banner tone="plain" icon={<Trophy size={22} strokeWidth={2.2} />}>
        <b className="text-accent">Matched</b> your best {level} score
      </Banner>
    );
  }

  // The best at this level. "First" only when the whole history is in the trend.
  const others = stats.trend.some((p) => p.scaling === workout.scaling && p.workoutId !== workout.id);
  const first = !others && stats.trend.length === stats.completedCount;
  return (
    <Banner tone="success" icon={<Trophy size={22} strokeWidth={2.2} />}>
      <b>
        {justFinished && saved ? (first ? `Your first ${level} Cindy!` : `New best ${level} score!`) : `Your best ${level} score`}
      </b>
    </Banner>
  );
}

/** Abandoned workouts don't count, so they get this instead of a comparison. */
export function AbandonedCard() {
  return (
    <Banner tone="muted" icon={<Ban size={22} strokeWidth={2.2} />}>
      <b className="block text-text">Abandoned · not counted</b>
      This score doesn&apos;t count toward your best.
    </Banner>
  );
}

function Banner({ tone, icon, children }: { tone: "success" | "plain" | "muted"; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        cardClass("flex-row items-center gap-3.5 text-[15px] leading-snug"),
        tone === "success" && "bg-accent-tint text-accent",
        tone === "plain" && "border border-surface bg-surface text-secondary",
        tone === "muted" && "bg-surface text-secondary",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-full",
          tone === "success" ? "bg-accent text-primary" : tone === "plain" ? "bg-accent-tint text-accent" : "bg-surface text-secondary",
        )}
      >
        {icon}
      </span>
      <p className="min-w-0">{children}</p>
    </div>
  );
}
