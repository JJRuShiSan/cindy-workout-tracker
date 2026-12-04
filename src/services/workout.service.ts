import "server-only";

/**
 * Workouts: business logic + DB access. Every query is scoped to userId.
 * Never touches Request/Response/cookies. Inputs are already validated.
 */

export async function listWorkouts(_userId: string) {
  // TODO
  throw new Error("Not implemented: listWorkouts");
}

/** Creates a workout in `setup` status. */
export async function createWorkout(_userId: string, _input: unknown) {
  // TODO
  throw new Error("Not implemented: createWorkout");
}

export async function getWorkoutDetail(_userId: string, _workoutId: string) {
  // TODO
  throw new Error("Not implemented: getWorkoutDetail");
}

/** setup → in_progress (sets started_at). */
export async function startWorkout(_userId: string, _workoutId: string) {
  // TODO
  throw new Error("Not implemented: startWorkout");
}

/** in_progress → completed. */
export async function finishWorkout(_userId: string, _workoutId: string) {
  // TODO
  throw new Error("Not implemented: finishWorkout");
}

/** → abandoned. */
export async function abandonWorkout(_userId: string, _workoutId: string) {
  // TODO
  throw new Error("Not implemented: abandonWorkout");
}

/** PRs (rx / scaled) + trend. */
export async function getWorkoutStats(_userId: string) {
  // TODO
  throw new Error("Not implemented: getWorkoutStats");
}
