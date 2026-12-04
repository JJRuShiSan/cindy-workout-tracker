"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { nextMovement } from "@/lib/cindy";
import { queryKeys } from "@/lib/query/keys";
import type { WorkoutDetailDto } from "@/types/api";

export function useWorkout(workoutId: string) {
  return useQuery({
    queryKey: queryKeys.workouts.detail(workoutId),
    queryFn: () => api.get<WorkoutDetailDto>(`/api/workouts/${workoutId}`),
  });
}

const setsMutationKey = (workoutId: string) => ["workouts", workoutId, "sets"] as const;

/**
 * Set logging + undo share one mutation scope so taps reach the server in
 * order, one at a time, while the UI updates optimistically on every tap.
 */
function useSetMutation<TVars>(
  workoutId: string,
  mutationFn: (vars: TVars) => Promise<WorkoutDetailDto>,
  optimistic: (current: WorkoutDetailDto, vars: TVars) => WorkoutDetailDto,
) {
  const queryClient = useQueryClient();
  const key = queryKeys.workouts.detail(workoutId);

  return useMutation({
    mutationKey: setsMutationKey(workoutId),
    scope: { id: `workout-sets-${workoutId}` },
    mutationFn,
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<WorkoutDetailDto>(key);
      if (previous) queryClient.setQueryData(key, optimistic(previous, vars));
      return { previous };
    },
    onError: (_error, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSuccess: (data) => {
      // Only accept the server snapshot once no later tap is still queued,
      // otherwise it would briefly erase that tap's optimistic update.
      if (queryClient.isMutating({ mutationKey: setsMutationKey(workoutId) }) <= 1) {
        queryClient.setQueryData(key, data);
      }
    },
    onSettled: () => {
      if (queryClient.isMutating({ mutationKey: setsMutationKey(workoutId) }) <= 1) {
        void queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}

/** Log the next full set. `afterTotalReps` is read from the (optimistic) cache. */
export function useLogSet(workoutId: string) {
  return useSetMutation(
    workoutId,
    (vars: { afterTotalReps: number }) => {
      const next = nextMovement(vars.afterTotalReps);
      return api.post<WorkoutDetailDto>(`/api/workouts/${workoutId}/sets`, {
        movement: next.movement,
        afterTotalReps: vars.afterTotalReps,
      });
    },
    (current) => {
      const next = nextMovement(current.totalReps);
      const now = new Date().toISOString();
      return {
        ...current,
        totalReps: current.totalReps + next.repsRemaining,
        events: [
          ...current.events,
          {
            id: `optimistic-${now}`,
            movement: next.movement,
            reps: next.repsRemaining,
            isPartial: false,
            createdAt: now,
            voidedAt: null,
          },
        ],
      };
    },
  );
}

/** Void the last set. */
export function useUndoSet(workoutId: string) {
  return useSetMutation(
    workoutId,
    (vars: { afterTotalReps: number }) =>
      api.patch<WorkoutDetailDto>(`/api/workouts/${workoutId}/sets`, vars),
    (current) => {
      const events = [...current.events];
      for (let i = events.length - 1; i >= 0; i--) {
        const event = events[i]!;
        if (!event.voidedAt) {
          events[i] = { ...event, voidedAt: new Date().toISOString() };
          return { ...current, events, totalReps: current.totalReps - event.reps };
        }
      }
      return current;
    },
  );
}

function useWorkoutAction<TVars>(workoutId: string, body: (vars: TVars) => unknown) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: TVars) => api.patch<WorkoutDetailDto>(`/api/workouts/${workoutId}`, body(vars)),
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys.workouts.detail(workoutId), data);
      void queryClient.invalidateQueries({ queryKey: queryKeys.workouts.list() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.workouts.stats() });
    },
  });
}

export function useFinishWorkout(workoutId: string) {
  return useWorkoutAction(workoutId, (vars: { partialReps: number }) => ({
    action: "finish",
    partialReps: vars.partialReps,
  }));
}

export function useAbandonWorkout(workoutId: string) {
  return useWorkoutAction(workoutId, () => ({ action: "abandon" }));
}
