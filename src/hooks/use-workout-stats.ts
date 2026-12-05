"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { WorkoutStatsDto } from "@/types/api";

/** PRs (Rx and Scaled) + trend, from completed workouts (TanStack Query). */
export function useWorkoutStats() {
  return useQuery({
    queryKey: queryKeys.workouts.stats(),
    queryFn: ({ signal }) => api.get<WorkoutStatsDto>("/api/workouts/stats", signal),
  });
}
