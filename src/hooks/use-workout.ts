"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { api } from "@/lib/api/client";
import { mutationKeys, queryKeys, repScope } from "@/lib/query/keys";
import { pendingRepMutations, repWorkToReplay } from "@/lib/query/pending-reps";
import { applyPending, clockOffset, toLocalMs, type WorkoutDetail } from "@/lib/query/workout-cache";
import type { WorkoutAction, WorkoutDetailDto, WorkoutDto } from "@/types/api";

/** Fetches the detail and re-applies reps and voids still on their way, so a refetch mid-workout never makes the count jump. */
export async function fetchWorkout(
  queryClient: QueryClient,
  workoutId: string,
  signal?: AbortSignal,
): Promise<WorkoutDetail> {
  const pendingAtSend = pendingRepMutations(queryClient, workoutId);
  const sentAt = Date.now();
  const dto = await api.get<WorkoutDetailDto>(`/api/workouts/${workoutId}`, signal);
  const server: WorkoutDetail = { ...dto, clockOffsetMs: clockOffset(dto.serverTime, sentAt, Date.now()) };
  const replay = repWorkToReplay(queryClient, workoutId, pendingAtSend);
  return applyPending(server, replay.logs, replay.voids, new Date().toISOString());
}

/**
 * Workout detail + start / finish / abandon (TanStack Query).
 *
 * `startedAtMs` is the start in this phone's clock (corrected by the server
 * clock offset), ready for useCountdown. Status changes share the rep queue,
 * so finishing waits until every rep has been sent.
 */
export function useWorkout(workoutId: string) {
  const queryClient = useQueryClient();
  const detailKey = queryKeys.workouts.detail(workoutId);

  const query = useQuery({
    queryKey: detailKey,
    queryFn: ({ signal }) => fetchWorkout(queryClient, workoutId, signal),
  });

  const status = useMutation({
    mutationKey: mutationKeys.workoutStatus(workoutId),
    scope: { id: repScope(workoutId) },
    // Retry-safe: repeating an action the server already applied is a no-op.
    mutationFn: (action: WorkoutAction) => api.patch<WorkoutDto>(`/api/workouts/${workoutId}`, { action }),
    onSuccess: (w) => {
      // Only the status fields: the count stays with the reps listed.
      queryClient.setQueryData<WorkoutDetail>(detailKey, (old) =>
        old ? { ...old, status: w.status, startedAt: w.startedAt, endedAt: w.endedAt } : old,
      );
      // Lists change at once too, so the dashboard doesn't show a finished or
      // abandoned workout as still open while the refetch runs.
      queryClient.setQueriesData<WorkoutDto[]>({ queryKey: queryKeys.workouts.lists() }, (list) =>
        list?.map((item) => (item.id === w.id ? { ...item, status: w.status, startedAt: w.startedAt, endedAt: w.endedAt } : item)),
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
    },
  });

  const { mutateAsync } = status;
  const start = useCallback(() => mutateAsync("start"), [mutateAsync]);
  const finish = useCallback(() => mutateAsync("finish"), [mutateAsync]);
  const abandon = useCallback(() => mutateAsync("abandon"), [mutateAsync]);

  const workout = query.data;
  return {
    workout,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    startedAtMs: workout?.startedAt ? toLocalMs(workout.startedAt, workout.clockOffsetMs) : null,
    start,
    finish,
    abandon,
    isChangingStatus: status.isPending,
    statusError: status.error,
  };
}
