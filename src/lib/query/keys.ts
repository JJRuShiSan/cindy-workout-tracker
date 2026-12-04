export const queryKeys = {
  me: ["users", "me"] as const,
  workouts: {
    all: ["workouts"] as const,
    list: () => ["workouts", "list"] as const,
    stats: () => ["workouts", "stats"] as const,
    detail: (id: string) => ["workouts", "detail", id] as const,
  },
};
