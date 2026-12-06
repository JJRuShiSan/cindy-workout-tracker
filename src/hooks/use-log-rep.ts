"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { api } from "@/lib/api/client";
import { mutationKeys, queryKeys, repScope } from "@/lib/query/keys";
import {
  addOptimisticRep,
  confirmReps,
  expectedMovement,
  latestCountedRep,
  markVoided,
  nextPerformedAt,
  removeRep,
  restoreRep,
  type NewRep,
  type WorkoutDetail,
} from "@/lib/query/workout-cache";
import type { RepEventDto, RepSource, RepsResultDto, VoidedReason } from "@/types/api";

/**
 * Rep logging and voiding for one workout, with optimistic updates.
 *
 * - Each rep gets a client_event_id when it's made, so retries (after a
 *   dropped connection) never count it twice.
 * - Reps, voids and status changes share one mutation scope: they reach the
 *   server one at a time, in the order they happened. While offline they
 *   wait, and they're sent when the connection comes back.
 * - One rep per request, so a rep the server refuses (out of order, past the
 *   time cap) is rolled back on its own, and the detail is refetched.
 * - A refetch re-applies whatever is still on its way (see fetchWorkout).
 */

export interface LogRepInput {
  source: RepSource;
  /** Camera reps: lowest landmark visibility (0–1). Manual reps: leave out. */
  confidence?: number | null;
}

export interface RepHookOptions {
  /** Called when the server refuses a rep or a void (e.g. to show a toast). It has already been rolled back. */
  onRefused?: (error: Error) => void;
}

function useRepCache(workoutId: string) {
  const queryClient = useQueryClient();
  return useMemo(() => {
    const key = queryKeys.workouts.detail(workoutId);
    const update = (fn: (d: WorkoutDetail) => WorkoutDetail) =>
      queryClient.setQueryData<WorkoutDetail>(key, (d) => (d ? fn(d) : d));
    const refresh = () => void queryClient.invalidateQueries({ queryKey: queryKeys.workouts.all });
    return {
      get: () => queryClient.getQueryData<WorkoutDetail>(key),
      update,
      refresh,
      /** Once the last queued rep or void has settled, catch up with the server. */
      settle: () => {
        // The mutation settling now still counts as running here.
        if (queryClient.isMutating({ mutationKey: mutationKeys.reps(workoutId) }) <= 1) refresh();
      },
    };
  }, [queryClient, workoutId]);
}

/**
 * Logs a rep: +1 shows at once, the server confirms in the background. The
 * movement is the one Cindy expects next, and the time is in server time.
 * Needs the workout detail in the cache (useWorkout).
 */
export function useLogRep(workoutId: string, options: RepHookOptions = {}) {
  const cache = useRepCache(workoutId);
  const { onRefused } = options;

  const { mutate, error } = useMutation({
    mutationKey: mutationKeys.logRep(workoutId),
    scope: { id: repScope(workoutId) },
    mutationFn: (rep: NewRep) =>
      api.post<RepsResultDto>(`/api/workouts/${workoutId}/reps`, { reps: [rep] }),
    onSuccess: (result) => cache.update((d) => confirmReps(d, result.reps)),
    onError: (err, rep) => {
      cache.update((d) => removeRep(d, rep.clientEventId));
      // Reps queued behind it may now be the wrong movement: resync at once.
      cache.refresh();
      onRefused?.(err);
    },
    onSettled: cache.settle,
  });

  /** Returns the new rep and the total it brings the count to, or null when the workout isn't loaded yet. */
  const logRep = useCallback(
    (input: LogRepInput): (NewRep & { totalAfter: number }) | null => {
      const detail = cache.get();
      if (!detail) return null;
      const rep: NewRep = {
        clientEventId: crypto.randomUUID(),
        movement: expectedMovement(detail),
        source: input.source,
        confidence: input.source === "camera" ? (input.confidence ?? 0) : null,
        performedAt: nextPerformedAt(detail, Date.now()),
      };
      // No need to cancel a refetch in flight: it re-applies this rep when it lands.
      cache.update((d) => addOptimisticRep(d, rep));
      mutate(rep);
      return { ...rep, totalAfter: cache.get()?.totalReps ?? detail.totalReps + 1 };
    },
    [cache, mutate],
  );

  return { logRep, lastError: error };
}

export interface VoidRepInput {
  clientEventId: string;
  reason: VoidedReason;
}

/**
 * Voids a rep, shown at once and rolled back if the server refuses.
 * `undoLast()` is the live −1 (manual_undo on the latest counted rep);
 * `voidRep({ clientEventId, reason: "review" })` is for checking reps after the workout (later).
 */
export function useVoidRep(workoutId: string, options: RepHookOptions = {}) {
  const cache = useRepCache(workoutId);
  const { onRefused } = options;

  const { mutate, error } = useMutation<RepsResultDto, Error, VoidRepInput & { original: RepEventDto }>({
    mutationKey: mutationKeys.voidRep(workoutId),
    scope: { id: repScope(workoutId) },
    mutationFn: ({ clientEventId, reason }) =>
      api.patch<RepsResultDto>(`/api/workouts/${workoutId}/reps`, { clientEventId, reason }),
    onSuccess: (result) => cache.update((d) => confirmReps(d, result.reps)),
    onError: (err, { original }) => {
      cache.update((d) => restoreRep(d, original));
      onRefused?.(err);
    },
    onSettled: cache.settle,
  });

  const voidRep = useCallback(
    (input: VoidRepInput): boolean => {
      const original = cache.get()?.reps.find((r) => r.clientEventId === input.clientEventId);
      if (!original || original.voidedAt) return false;
      cache.update((d) => markVoided(d, input.clientEventId, input.reason, new Date().toISOString()));
      mutate({ ...input, original });
      return true;
    },
    [cache, mutate],
  );

  /** The live −1. False when there's nothing to undo. */
  const undoLast = useCallback((): boolean => {
    const detail = cache.get();
    const last = detail ? latestCountedRep(detail) : null;
    return last ? voidRep({ clientEventId: last.clientEventId, reason: "manual_undo" }) : false;
  }, [cache, voidRep]);

  return { voidRep, undoLast, lastError: error };
}
