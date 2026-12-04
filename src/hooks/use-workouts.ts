"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { queryKeys } from "@/lib/query/keys";
import type { WorkoutDto, WorkoutScalingDto, WorkoutStatsDto } from "@/types/api";

export function useWorkouts() {
  return useQuery({
    queryKey: queryKeys.workouts.list(),
    queryFn: () => api.get<WorkoutDto[]>("/api/workouts"),
  });
}

export function useWorkoutStats() {
  return useQuery({
    queryKey: queryKeys.workouts.stats(),
    queryFn: () => api.get<WorkoutStatsDto>("/api/workouts/stats"),
  });
}

export function useStartWorkout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { scaling: WorkoutScalingDto; notes: string | null }) =>
      api.post<WorkoutDto>("/api/workouts", input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all }),
  });
}
