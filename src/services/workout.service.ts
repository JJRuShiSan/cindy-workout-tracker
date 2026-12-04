import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db, type Database } from "@/db";
import { setEvents, workouts } from "@/db/schema";
import { AppError, conflict, notFound } from "@/lib/api/errors";
import { isValidPartial, nextMovement, roundSplits } from "@/lib/cindy";
import type { PersonalRecordDto, WorkoutDetailDto, WorkoutDto, WorkoutStatsDto } from "@/types/api";
import type { Workout } from "@/types/db";
import type { StartWorkoutInput } from "@/validators/workout.validator";
import { toSetEventDto, toWorkoutDto } from "./mappers";

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** Locks the user's workout row for the rest of the transaction. */
export async function lockWorkout(tx: Tx, userId: string, workoutId: string): Promise<Workout> {
  const [workout] = await tx
    .select()
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)))
    .for("update");
  if (!workout) throw notFound("Workout");
  return workout;
}

export function assertInProgress(workout: Workout): void {
  if (workout.status !== "in_progress") {
    throw conflict(`This workout is already ${workout.status}`);
  }
}

function capEnd(workout: Pick<Workout, "startedAt" | "timeCapSeconds">): Date {
  return new Date(workout.startedAt.getTime() + workout.timeCapSeconds * 1000);
}

export async function listWorkouts(userId: string, limit = 200): Promise<WorkoutDto[]> {
  const rows = await db()
    .select()
    .from(workouts)
    .where(eq(workouts.userId, userId))
    .orderBy(desc(workouts.startedAt))
    .limit(limit);
  return rows.map(toWorkoutDto);
}

export async function getWorkoutDetail(userId: string, workoutId: string): Promise<WorkoutDetailDto> {
  const workout = await db().query.workouts.findFirst({
    where: and(eq(workouts.id, workoutId), eq(workouts.userId, userId)),
    with: { setEvents: { orderBy: [asc(setEvents.createdAt)] } },
  });
  if (!workout) throw notFound("Workout");

  const { setEvents: events, ...row } = workout;
  return {
    ...toWorkoutDto(row),
    events: events.map(toSetEventDto),
    roundSplits: roundSplits(events, row.startedAt),
    serverNow: new Date().toISOString(),
  };
}

export async function startWorkout(userId: string, input: StartWorkoutInput): Promise<WorkoutDto> {
  return db().transaction(async (tx) => {
    const [open] = await tx
      .select()
      .from(workouts)
      .where(and(eq(workouts.userId, userId), eq(workouts.status, "in_progress")))
      .for("update");

    if (open) {
      if (Date.now() < capEnd(open).getTime()) {
        throw conflict("You already have a workout in progress", { workoutId: open.id });
      }
      // The clock ran out and it was never finished: close it with what was logged.
      await tx
        .update(workouts)
        .set({ status: "completed", endedAt: capEnd(open) })
        .where(eq(workouts.id, open.id));
    }

    const [created] = await tx
      .insert(workouts)
      .values({ userId, scaling: input.scaling, notes: input.notes })
      .returning();
    if (!created) throw new AppError("internal_error", "Could not start workout");
    return toWorkoutDto(created);
  });
}

/** Ends the workout, logging the optional partial set first. */
export async function finishWorkout(
  userId: string,
  workoutId: string,
  partialReps: number,
): Promise<WorkoutDetailDto> {
  await db().transaction(async (tx) => {
    const workout = await lockWorkout(tx, userId, workoutId);
    assertInProgress(workout);

    if (partialReps > 0) {
      const next = nextMovement(workout.totalReps);
      if (!isValidPartial(workout.totalReps, partialReps)) {
        throw new AppError(
          "validation_error",
          `Partial ${next.label.toLowerCase()} must be between 1 and ${next.repsRemaining - 1}`,
        );
      }
      await tx.insert(setEvents).values({
        workoutId,
        movement: next.movement,
        reps: partialReps,
        isPartial: true,
      });
    }

    const now = new Date();
    const end = capEnd(workout);
    await tx
      .update(workouts)
      .set({ status: "completed", endedAt: now < end ? now : end })
      .where(eq(workouts.id, workoutId));
  });

  return getWorkoutDetail(userId, workoutId);
}

export async function abandonWorkout(userId: string, workoutId: string): Promise<WorkoutDetailDto> {
  await db().transaction(async (tx) => {
    const workout = await lockWorkout(tx, userId, workoutId);
    assertInProgress(workout);
    await tx
      .update(workouts)
      .set({ status: "abandoned", endedAt: new Date() })
      .where(eq(workouts.id, workoutId));
  });
  return getWorkoutDetail(userId, workoutId);
}

export async function getWorkoutStats(userId: string): Promise<WorkoutStatsDto> {
  const rows = await db()
    .select()
    .from(workouts)
    .where(eq(workouts.userId, userId))
    .orderBy(asc(workouts.startedAt));

  const completed = rows.filter((w) => w.status === "completed");
  const inProgress = rows.find((w) => w.status === "in_progress") ?? null;

  const bestFor = (scaling: Workout["scaling"]): PersonalRecordDto | null => {
    let best: Workout | null = null;
    for (const w of completed) {
      if (w.scaling === scaling && (!best || w.totalReps > best.totalReps)) best = w;
    }
    return best
      ? { workoutId: best.id, totalReps: best.totalReps, startedAt: best.startedAt.toISOString() }
      : null;
  };

  const last = completed.at(-1) ?? null;

  return {
    prs: { rx: bestFor("rx"), scaled: bestFor("scaled") },
    lastCompleted: last ? toWorkoutDto(last) : null,
    inProgress: inProgress ? toWorkoutDto(inProgress) : null,
    completedCount: completed.length,
    trend: completed.map((w) => ({
      workoutId: w.id,
      startedAt: w.startedAt.toISOString(),
      totalReps: w.totalReps,
      scaling: w.scaling,
    })),
  };
}
