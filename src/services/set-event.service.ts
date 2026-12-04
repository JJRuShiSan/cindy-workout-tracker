import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { setEvents } from "@/db/schema";
import { conflict } from "@/lib/api/errors";
import { FINAL_TAP_GRACE_SECONDS, nextMovement, setSizeFor } from "@/lib/cindy";
import type { WorkoutDetailDto } from "@/types/api";
import type { LogSetInput, UndoSetInput } from "@/validators/set-event.validator";
import { assertInProgress, getWorkoutDetail, lockWorkout } from "./workout.service";

/** Logs one full set. The DB trigger re-checks order, size and time cap. */
export async function logSet(
  userId: string,
  workoutId: string,
  input: LogSetInput,
): Promise<WorkoutDetailDto> {
  await db().transaction(async (tx) => {
    const workout = await lockWorkout(tx, userId, workoutId);
    assertInProgress(workout);

    if (workout.totalReps !== input.afterTotalReps) {
      throw conflict("Your screen was out of date. Refreshed — tap again if needed.", {
        totalReps: workout.totalReps,
      });
    }

    const deadline =
      workout.startedAt.getTime() + (workout.timeCapSeconds + FINAL_TAP_GRACE_SECONDS) * 1000;
    if (Date.now() > deadline) throw conflict("Time cap reached");

    const expected = nextMovement(workout.totalReps);
    if (input.movement !== expected.movement) {
      throw conflict(`Next up is ${expected.label.toLowerCase()}`);
    }

    await tx.insert(setEvents).values({
      workoutId,
      movement: input.movement,
      reps: setSizeFor(input.movement),
      isPartial: false,
    });
  });

  return getWorkoutDetail(userId, workoutId);
}

/** Voids the most recent non-voided set. Nothing is deleted. */
export async function undoLastSet(
  userId: string,
  workoutId: string,
  input: UndoSetInput,
): Promise<WorkoutDetailDto> {
  await db().transaction(async (tx) => {
    const workout = await lockWorkout(tx, userId, workoutId);
    assertInProgress(workout);

    if (input.afterTotalReps !== undefined && workout.totalReps !== input.afterTotalReps) {
      throw conflict("Your screen was out of date. Refreshed — check before undoing again.", {
        totalReps: workout.totalReps,
      });
    }

    const [latest] = await tx
      .select({ id: setEvents.id })
      .from(setEvents)
      .where(and(eq(setEvents.workoutId, workoutId), isNull(setEvents.voidedAt)))
      .orderBy(desc(setEvents.createdAt))
      .limit(1);
    if (!latest) throw conflict("Nothing to undo");

    await tx.update(setEvents).set({ voidedAt: new Date() }).where(eq(setEvents.id, latest.id));
  });

  return getWorkoutDetail(userId, workoutId);
}
