import { Stop } from "@/components/icons";
import type { Movement, NextMovement } from "@/lib/cindy";
import { formatClock } from "@/lib/utils";

/** The design's word for each move under the count. */
const MOVE_NAME: Record<Movement, string> = { pull_up: "Pull Ups", push_up: "Push Ups", squat: "Squats" };

const countButton =
  "flex size-[75px] shrink-0 items-center max-[380px]:size-16 justify-center rounded-[24px] bg-accent text-[36px] leading-none text-primary transition-transform duration-150 ease-out active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text disabled:bg-surface disabled:text-secondary disabled:active:scale-100";

/**
 * The bottom card of the live screen (docs/design/live.png, Figma 402 × 194):
 * round, clock and stop on top; −1, the count in this set with the move, +1
 * below. The ±1 buttons sit at the edges, away from a body passing the camera.
 */
export function LivePanel({
  next,
  secondsLeft,
  warning,
  canAdd,
  canRemove,
  canStop,
  onAdd,
  onRemove,
  onStop,
}: {
  next: NextMovement;
  secondsLeft: number;
  /** "1 minute left" / "10 seconds left", announced once to screen readers when it changes. */
  warning: string | null;
  canAdd: boolean;
  canRemove: boolean;
  canStop: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onStop: () => void;
}) {
  const move = MOVE_NAME[next.movement];
  return (
    <section
      aria-label="Workout"
      className="relative z-10 shrink-0 rounded-t-md bg-primary pb-[env(safe-area-inset-bottom)] text-text"
    >
      <p aria-live="polite" className="sr-only">
        {warning}
      </p>
      <div className="grid h-[79px] grid-cols-[117px_1fr_117px] items-center max-[380px]:grid-cols-[96px_1fr_96px]">
        <p className="pr-1 text-center text-body opacity-50">Round {next.round}</p>
        <p role="timer" aria-label={`${formatClock(secondsLeft)} left`} className="text-center text-[36px] leading-none tabular-nums max-[380px]:text-[30px]">
          {formatClock(secondsLeft)}
        </p>
        <div className="flex justify-end pr-[35px] max-[380px]:pr-4">
          <button
            type="button"
            onClick={onStop}
            disabled={!canStop}
            aria-label="Stop workout"
            className="flex size-[50px] items-center justify-center rounded-md text-stop focus-visible:outline-2 focus-visible:outline-accent disabled:text-secondary"
          >
            <Stop size={50} />
          </button>
        </div>
      </div>

      <div className="flex h-[115px] items-start justify-between pl-5 pr-[21px] pt-1 max-[380px]:px-3">
        <button type="button" aria-label="Remove one rep" onClick={onRemove} disabled={!canRemove} className={countButton}>
          −1
        </button>
        <div className="mr-[5px] flex min-w-0 flex-col items-center pt-[3px]" aria-live="polite">
          <p className="whitespace-nowrap text-[64px] leading-none tabular-nums max-[380px]:text-[48px]">
            <span className="sr-only">
              {next.repsIntoSet} of {next.reps} {move}
            </span>
            <span aria-hidden>
              {next.repsIntoSet}/{next.reps}
            </span>
          </p>
          <p aria-hidden className="mt-[3px] text-body opacity-50">
            {move}
          </p>
        </div>
        <button type="button" aria-label="Add one rep" onClick={onAdd} disabled={!canAdd} className={countButton}>
          +1
        </button>
      </div>
    </section>
  );
}
