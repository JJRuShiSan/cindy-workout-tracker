import "server-only";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, type Database } from "@/db";
import { repEvents, workouts } from "@/db/schema";
import { AppError, notFound } from "@/lib/api/errors";
import { toScore } from "@/lib/cindy";
import type { RepEvent } from "@/types/db";
import type { RepEventDto, RepsResultDto } from "@/types/api";
import type { LogRepsInput, VoidRepInput } from "@/validators/rep-event.validator";

/**
 * Rep events: logging (idempotent by client_event_id) and voiding.
 *
 * Order, time cap, "workout is live" and void rules are enforced by the
 * triggers in db/migrations; their errors become 4xx in src/lib/api/errors.ts.
 */

type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export function toRepEventDto(r: RepEvent): RepEventDto {
  return {
    id: r.id,
    clientEventId: r.clientEventId,
    movement: r.movement,
    source: r.source,
    confidence: r.confidence,
    performedAt: r.performedAt.toISOString(),
    createdAt: r.createdAt.toISOString(),
    voidedAt: r.voidedAt ? r.voidedAt.toISOString() : null,
    voidedReason: r.voidedReason,
  };
}

/** The user's workout's current total_reps, or 404 if it isn't theirs. */
async function ownWorkoutTotal(tx: Tx, userId: string, workoutId: string): Promise<number> {
  const [w] = await tx
    .select({ totalReps: workouts.totalReps })
    .from(workouts)
    .where(and(eq(workouts.id, workoutId), eq(workouts.userId, userId)));
  if (!w) throw notFound("Workout");
  return w.totalReps;
}

const result = (totalReps: number, reps: RepEvent[]): RepsResultDto => ({
  totalReps,
  score: toScore(totalReps),
  reps: reps.map(toRepEventDto),
});

/**
 * Logs one or more reps, all or nothing. A rep whose clientEventId is already
 * stored is skipped (a retry), and the stored one is returned.
 */
export async function logReps(userId: string, workoutId: string, input: LogRepsInput): Promise<RepsResultDto> {
  // Oldest first; sort is stable, so reps with the same time keep the client's order.
  const reps = [...input.reps].sort((a, b) => Date.parse(a.performedAt) - Date.parse(b.performedAt));

  return db().transaction(async (tx) => {
    await ownWorkoutTotal(tx, userId, workoutId);

    // One statement per rep: the order trigger reads total_reps, which the
    // after-insert trigger only updates at the end of each statement.
    for (const rep of reps) {
      await tx
        .insert(repEvents)
        .values({
          workoutId,
          clientEventId: rep.clientEventId,
          movement: rep.movement,
          source: rep.source,
          confidence: rep.confidence,
          performedAt: new Date(rep.performedAt),
          // now() is the same for the whole transaction; clock_timestamp() keeps
          // reps with the same performedAt in the order they were inserted.
          createdAt: sql`clock_timestamp()`,
        })
        .onConflictDoNothing({ target: [repEvents.workoutId, repEvents.clientEventId] });
    }

    const stored = await tx
      .select()
      .from(repEvents)
      .where(
        and(
          eq(repEvents.workoutId, workoutId),
          inArray(
            repEvents.clientEventId,
            reps.map((r) => r.clientEventId),
          ),
        ),
      )
      .orderBy(asc(repEvents.performedAt), asc(repEvents.createdAt), asc(repEvents.id));

    return result(await ownWorkoutTotal(tx, userId, workoutId), stored);
  });
}

/**
 * Voids one rep. `manual_undo` only for the latest rep while the workout is
 * live; `review` for any rep once it's completed, as long as the order stays
 * valid. Voiding a rep again for the same reason is a no-op (a retry).
 */
export async function voidRep(userId: string, workoutId: string, input: VoidRepInput): Promise<RepsResultDto> {
  return db().transaction(async (tx) => {
    await ownWorkoutTotal(tx, userId, workoutId);

    const match = and(eq(repEvents.workoutId, workoutId), eq(repEvents.clientEventId, input.clientEventId));
    const [rep] = await tx.select().from(repEvents).where(match);
    if (!rep) throw notFound("Rep");

    let voided = rep;
    if (!(rep.voidedAt && rep.voidedReason === input.reason)) {
      // isNull: if a copy of this request voided it a moment ago, update nothing
      // and treat it as the retry it is, instead of a trigger "already voided".
      const [updated] = await tx
        .update(repEvents)
        .set({ voidedAt: sql`now()`, voidedReason: input.reason })
        .where(rep.voidedAt ? match : and(match, isNull(repEvents.voidedAt)))
        .returning();
      if (updated) {
        voided = updated;
      } else {
        const [again] = await tx.select().from(repEvents).where(match);
        if (!again?.voidedAt || again.voidedReason !== input.reason) {
          throw new AppError("rep_change_not_allowed", "This rep is already voided.", 409);
        }
        voided = again;
      }
    }

    return result(await ownWorkoutTotal(tx, userId, workoutId), [voided]);
  });
}
