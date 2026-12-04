"use client";

/**
 * Logs a rep (camera or manual) with an optimistic update. Each rep carries a
 * client-generated client_event_id so retries never double count.
 */
export function useLogRep(_workoutId: string) {
  // TODO: useMutation POST /api/workouts/[id]/reps
  throw new Error("Not implemented: useLogRep");
}
