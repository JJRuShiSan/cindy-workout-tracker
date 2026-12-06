import { NotebookPen } from "lucide-react";
import type { ReactNode } from "react";
import { ROUND, ROUND_REPS, type Movement } from "@/lib/cindy";
import { cn, formatClock } from "@/lib/utils";
import { fastestAndSlowest, type WorkoutSummary } from "@/lib/workout-summary";
import { cardClass, Eyebrow } from "@/components/dashboard/tile";

const card = (className?: string) => cardClass(cn("border border-line bg-surface", className));

/** Movement colours in the total-reps bar, in round order. */
const MOVEMENT_SWATCH: Record<Movement, string> = { pull_up: "bg-night", push_up: "bg-accent", squat: "bg-accent-soft" };

/** Total reps, and one bar split by movement with the numbers written under it. */
export function TotalRepsCard({ totalReps, summary }: { totalReps: number; summary: WorkoutSummary }) {
  return (
    <section aria-labelledby="total-title" className={card("col-span-2")}>
      <Eyebrow>
        <span id="total-title">Total reps</span>
      </Eyebrow>
      <p className="mt-2.5 text-[40px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink-strong">{totalReps}</p>
      {totalReps > 0 ? (
        <div aria-hidden className="mt-4 flex h-3.5 gap-[3px] overflow-hidden rounded-full">
          {ROUND.map((step) =>
            summary.byMovement[step.movement] > 0 ? (
              <i key={step.movement} className={cn("block h-full", MOVEMENT_SWATCH[step.movement])} style={{ flex: summary.byMovement[step.movement] }} />
            ) : null,
          )}
        </div>
      ) : null}
      <dl className="mt-3.5 grid grid-cols-3 gap-2">
        {ROUND.map((step) => (
          <Legend key={step.movement} swatch={MOVEMENT_SWATCH[step.movement]} label={step.label} value={summary.byMovement[step.movement]} />
        ))}
      </dl>
    </section>
  );
}

/** How long it ran: the full time, or when it was finished early. */
export function TimeCard({ summary, abandoned, timeCapSeconds }: { summary: WorkoutSummary; abandoned: boolean; timeCapSeconds: number }) {
  const { durationSeconds } = summary;
  const note =
    durationSeconds === null
      ? "Saving…"
      : abandoned
        ? "Stopped early"
        : summary.finishedEarly
          ? "Finished early"
          : `The full ${Math.round(timeCapSeconds / 60)} minutes`;
  return (
    <section className={card()}>
      <Eyebrow>Time</Eyebrow>
      <p className="mt-2.5 text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink-strong">
        {durationSeconds === null ? "–" : formatClock(durationSeconds)}
      </p>
      <p className="mt-1.5 text-[13px] text-muted">{note}</p>
    </section>
  );
}

/** Average time of the completed rounds. */
export function PerRoundCard({ splits }: { splits: readonly number[] }) {
  const average = splits.length > 0 ? splits.reduce((sum, s) => sum + s, 0) / splits.length : null;
  return (
    <section className={card()}>
      <Eyebrow>Per round</Eyebrow>
      <p className="mt-2.5 text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink-strong">
        {average === null ? "–" : formatClock(average)}
      </p>
      <p className="mt-1.5 text-[13px] text-muted">
        {splits.length === 0 ? "No full round yet" : `Over ${splits.length} ${splits.length === 1 ? "round" : "rounds"}`}
      </p>
    </section>
  );
}

/**
 * A bar per round, the fastest green and the slowest copper, and the
 * unfinished round striped. The bars are decoration; the times are listed
 * for screen readers and the key spells out the highlights.
 */
export function RoundTimesCard({ summary }: { summary: WorkoutSummary }) {
  const { splits, partial } = summary;
  const marks = fastestAndSlowest(splits);
  const bars = [...splits.map((seconds) => ({ seconds, partial: false })), ...(partial ? [{ seconds: partial.seconds, partial: true }] : [])];
  const max = Math.max(...bars.map((b) => b.seconds), 1);
  const showAxis = (i: number) => i === 0 || (i + 1) % 5 === 0 || i === bars.length - 1;

  return (
    <section aria-labelledby="splits-title" className={card("col-span-2")}>
      <Eyebrow>
        <span id="splits-title">Round times</span>
      </Eyebrow>

      <div aria-hidden className="mt-[30px] flex h-[132px] items-end gap-1">
        {bars.map((bar, i) => {
          const height = Math.max(4, (bar.seconds / max) * 100);
          const fastest = marks?.fastest === i;
          const slowest = marks?.slowest === i;
          // The unfinished round has no label over it (it would crowd the slowest bar); the key below names it.
          const flag = !bar.partial && (fastest || slowest) ? formatClock(bar.seconds) : null;
          return (
            <div key={i} className="relative flex h-full flex-1 items-end">
              <div
                className={cn(
                  "w-full rounded-t-[5px] rounded-b-[2px]",
                  bar.partial ? "bar-partial" : fastest ? "bg-success" : slowest ? "bg-accent" : "bg-bar",
                )}
                style={{ height: `${height}%` }}
              />
              {flag ? (
                <span
                  className={cn(
                    "absolute whitespace-nowrap text-xs font-bold tabular-nums",
                    // Keep the labels of the edge bars inside the card.
                    i === 0 && bars.length > 1 ? "left-0" : i === bars.length - 1 && bars.length > 1 ? "right-0" : "left-1/2 -translate-x-1/2",
                    fastest ? "text-success-text" : "text-accent-text",
                  )}
                  style={{ bottom: `calc(${height}% + 4px)` }}
                >
                  {flag}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
      <div aria-hidden className="mt-1.5 flex gap-1">
        {bars.map((_, i) => (
          <span key={i} className="flex-1 text-center text-[11px] tabular-nums text-muted">
            {showAxis(i) ? i + 1 : ""}
          </span>
        ))}
      </div>

      <ul className="sr-only">
        {splits.map((s, i) => (
          <li key={i}>
            Round {i + 1}: {formatClock(s)}
          </li>
        ))}
        {partial ? (
          <li>
            Round {partial.round}, not finished: {formatClock(partial.seconds)}, {partial.reps} of {ROUND_REPS} reps
          </li>
        ) : null}
      </ul>

      <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3.5 text-sm text-muted">
        {marks ? (
          <>
            <Key swatch="bg-success">
              Fastest <b className="font-bold tabular-nums text-ink-strong">Round {marks.fastest + 1} · {formatClock(splits[marks.fastest]!)}</b>
            </Key>
            <Key swatch="bg-accent">
              Slowest <b className="font-bold tabular-nums text-ink-strong">Round {marks.slowest + 1} · {formatClock(splits[marks.slowest]!)}</b>
            </Key>
          </>
        ) : null}
        {partial ? (
          <Key swatch="bar-partial">
            Round {partial.round}{" "}
            <b className="font-bold tabular-nums text-ink-strong">
              {partial.reps} of {ROUND_REPS} reps
            </b>
          </Key>
        ) : null}
      </p>
    </section>
  );
}

/** Camera vs. hand, and how many reps were taken back. */
export function CountedCard({ summary }: { summary: WorkoutSummary }) {
  const { camera, manual } = summary.bySource;
  return (
    <section aria-labelledby="counted-title" className={card("col-span-2")}>
      <Eyebrow>
        <span id="counted-title">How reps were counted</span>
      </Eyebrow>
      {camera + manual > 0 ? (
        <div aria-hidden className="mt-3.5 flex h-3.5 gap-[3px] overflow-hidden rounded-full">
          {camera > 0 ? <i className="block h-full bg-night" style={{ flex: camera }} /> : null}
          {manual > 0 ? <i className="block h-full min-w-2 bg-accent" style={{ flex: manual }} /> : null}
        </div>
      ) : null}
      <dl className="mt-3.5 grid grid-cols-3 gap-2">
        <Legend swatch="bg-night" label="By camera" value={camera} />
        <Legend swatch="bg-accent" label="By hand" value={manual} />
        <Legend swatch="bg-danger-tint ring-[1.5px] ring-inset ring-danger" label="Removed" value={summary.removed} />
      </dl>
      {/*
        Later: checking reps one by one. A "6 reps to check · Show" button went
        here, jumping to the rep list below (reps with low camera confidence).
        Set aside for v1, where we only count; see the "Your reps" note in
        summary-screen.tsx.
      */}
    </section>
  );
}

/** The note written for this workout, if any. */
export function NoteCard({ note }: { note: string }) {
  return (
    <section aria-label="Your note" className={card("col-span-2 flex-row items-start gap-3")}>
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-sunken text-accent-text">
        <NotebookPen size={20} strokeWidth={2.2} />
      </span>
      <div className="min-w-0">
        <Eyebrow className="text-muted">Your note</Eyebrow>
        <p className="mt-1 break-words text-base leading-snug text-ink">{note}</p>
      </div>
    </section>
  );
}

function Legend({ swatch, label, value }: { swatch: string; label: string; value: number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="flex items-center gap-1.5 text-[13px] text-muted">
        <i aria-hidden className={cn("block size-2.5 shrink-0 rounded-[3px]", swatch)} />
        {label}
      </dt>
      <dd className="text-xl font-bold tabular-nums text-ink-strong">{value}</dd>
    </div>
  );
}

function Key({ swatch, children }: { swatch: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <i aria-hidden className={cn("inline-block size-2.5 shrink-0 rounded-[3px]", swatch)} />
      <span>{children}</span>
    </span>
  );
}
