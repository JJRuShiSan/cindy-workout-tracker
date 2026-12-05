/** TanStack Query keys, in one place so hooks and invalidations agree. */
export const queryKeys = {
  me: ["me"] as const,
  workouts: {
    all: ["workouts"] as const,
    lists: () => ["workouts", "list"] as const,
    list: (filter: { status?: string; limit?: number }) => ["workouts", "list", filter] as const,
    detail: (id: string) => ["workouts", "detail", id] as const,
    stats: () => ["workouts", "stats"] as const,
  },
};

/**
 * Rep logging, voiding and status changes for one workout share this scope,
 * so they reach the server one at a time, in the order they happened (a
 * finish never overtakes reps still being sent).
 */
export const repScope = (workoutId: string) => `reps:${workoutId}`;

export const mutationKeys = {
  /** Prefix matching both rep logs and rep voids of one workout. */
  reps: (workoutId: string) => ["reps", workoutId] as const,
  logRep: (workoutId: string) => ["reps", workoutId, "log"] as const,
  voidRep: (workoutId: string) => ["reps", workoutId, "void"] as const,
  workoutStatus: (workoutId: string) => ["workout-status", workoutId] as const,
};
