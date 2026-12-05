"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { WorkoutDto, WorkoutScaling, WorkoutStatus } from "@/types/api";

export interface WorkoutListFilter {
  status?: WorkoutStatus;
  limit?: number;
}

/** The user's workouts, newest first (history, last attempt on the dashboard). */
export function useWorkouts(filter: WorkoutListFilter = {}) {
  return useQuery({
    queryKey: queryKeys.workouts.list(filter),
    queryFn: ({ signal }) => {
      const params = new URLSearchParams();
      if (filter.status) params.set("status", filter.status);
      if (filter.limit) params.set("limit", String(filter.limit));
      const query = params.size ? `?${params}` : "";
      return api.get<WorkoutDto[]>(`/api/workouts${query}`, signal);
    },
  });
}

export interface CreateWorkoutInput {
  scaling: WorkoutScaling;
  notes?: string | null;
}

/** Creates a workout in `setup` (the start screen). */
export function useCreateWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWorkoutInput) => api.post<WorkoutDto>("/api/workouts", input),
    // Not idempotent: a blind retry could create two workouts.
    retry: false,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.workouts.lists() }),
  });
}
