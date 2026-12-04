import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { repEvents, workouts } from "@/db/schema";
import { notFound } from "@/lib/api/errors";
import { TIME_CAP_SECONDS, toScore } from "@/lib/cindy";
import type { Workout } from "@/types/db";
import type {
  PersonalRecordDto,
  WorkoutAction,
  WorkoutDetailDto,
  WorkoutDto,
  WorkoutStatsDto,
  WorkoutStatus,
} from "@/types/api";
import type { CreateWorkoutInput, ListWorkoutsQuery } from "@/validators/workout.validator";
import { toRepEventDto } from "./rep-event.service";

/**
 * Workouts: business logic + DB access. Every query is scoped to userId.
 * Never touches Request/Response/cookies. Inputs are already validated.
 *
 * Status rules, start/end times and the one-workout-in-progress rule are
 * enforced by the database (see db/migrations); their errors are mapped to
 * HTTP answers in src/lib/api/errors.ts.
 */

/** How many completed attempts the stats trend shows. */
const TREND_POINTS = 50;

const iso = (d: Date | null) => (d ? d.toISOString() : null);

export function toWorkoutDto(w: Workout): WorkoutDto {
  return {
    id: w.id,
    status: w.status,
    scaling: w.scaling,
    notes: w.notes,
    timeCapSeconds: w.timeCapSeconds,
    startedAt: iso(w.startedAt),
    endedAt: iso(w.endedAt),
    totalReps: w.totalReps,
    score: toScore(w.totalReps),
    createdAt: w.createdAt.toISOString(),
  };
}

const ownWorkout = (userId: string, workoutId: string) =>
  and(eq(workouts.id, workoutId), eq(workouts.userId, userId));

/** Newest first. */
export async function listWorkouts(userId: string, query: ListWorkoutsQuery): Promise<WorkoutDto[]> {
  const rows = await db()
    .select()
    .from(workouts)
    .where(and(eq(workouts.userId, userId), query.status ? eq(workouts.status, query.status) : undefined))
    .orderBy(desc(workouts.createdAt), desc(workouts.id))
    .limit(query.limit);
  return rows.map(toWorkoutDto);
}

/** Creates a workout in `setup` status, with Cindy's time cap. */
export async function createWorkout(userId: string, input: CreateWorkoutInput): Promise<WorkoutDto> {
  const [row] = await db()
    .insert(workouts)
    .values({ userId, scaling: input.scaling, notes: input.notes, timeCapSeconds: TIME_CAP_SECONDS })
    .returning();
  if (!row) throw new Error("Insert returned no row");
  return toWorkoutDto(row);
}

/** The workout and every rep (voided included), in the order they count. */
export async function getWorkoutDetail(userId: string, workoutId: string): Promise<WorkoutDetailDto> {
  // One snapshot, so totalReps always matches the reps listed.
  return db().transaction(
    async (tx) => {
      const [workout] = await tx.select().from(workouts).where(ownWorkout(userId, workoutId));
      if (!workout) throw notFound("Workout");

      const reps = await tx
        .select()
        .from(repEvents)
        .where(eq(repEvents.workoutId, workoutId))
        .orderBy(asc(repEvents.performedAt), asc(repEvents.createdAt), asc(repEvents.id));

      return {
        ...toWorkoutDto(workout),
        reps: reps.map(toRepEventDto),
        serverTime: new Date().toISOString(),
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

const ACTION_STATUS: Record<WorkoutAction, WorkoutStatus> = {
  start: "in_progress",
  finish: "completed",
  abandon: "abandoned",
};

/**
 * start: setup → in_progress (the database sets started_at).
 * finish: in_progress → completed. abandon: setup | in_progress → abandoned.
 * Repeating the same action is a no-op, so a retried request is safe.
 */
export async function changeWorkoutStatus(
  userId: string,
  workoutId: string,
  action: WorkoutAction,
): Promise<WorkoutDto> {
  const [row] = await db()
    .update(workouts)
    .set({ status: ACTION_STATUS[action] })
    .where(ownWorkout(userId, workoutId))
    .returning();
  if (!row) throw notFound("Workout");
  return toWorkoutDto(row);
}

/** PRs (rx / scaled) and the trend, from completed workouts only. */
export async function getWorkoutStats(userId: string): Promise<WorkoutStatsDto> {
  const rows = await db()
    .select({
      id: workouts.id,
      scaling: workouts.scaling,
      totalReps: workouts.totalReps,
      startedAt: workouts.startedAt,
      createdAt: workouts.createdAt,
    })
    .from(workouts)
    .where(and(eq(workouts.userId, userId), eq(workouts.status, "completed")))
    .orderBy(asc(workouts.startedAt), asc(workouts.id));

  const prs: WorkoutStatsDto["prs"] = { rx: null, scaled: null };
  const trend: WorkoutStatsDto["trend"] = [];

  for (const row of rows) {
    // Completed workouts always have started_at (ck_workouts_started); createdAt only keeps the type honest.
    const startedAt = (row.startedAt ?? row.createdAt).toISOString();
    const best = prs[row.scaling];
    // Oldest first, so only a strictly higher score takes over: the earliest wins a tie.
    if (!best || row.totalReps > best.totalReps) {
      prs[row.scaling] = {
        workoutId: row.id,
        totalReps: row.totalReps,
        score: toScore(row.totalReps),
        startedAt,
      } satisfies PersonalRecordDto;
    }
    trend.push({ workoutId: row.id, scaling: row.scaling, totalReps: row.totalReps, startedAt });
  }

  return { prs, trend: trend.slice(-TREND_POINTS), completedCount: rows.length };
}
