"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { playCue } from "@/lib/audio";
import { GET_READY_SECONDS } from "@/lib/cindy";
import type { WorkoutDto, WorkoutScaling } from "@/types/api";
import { useCreateWorkout, useWorkoutAction } from "./use-workouts";

export type LaunchState =
  | { phase: "idle" }
  | { phase: "counting"; secondsLeft: number }
  | { phase: "starting" }
  | { phase: "failed"; message: string };

function failureText(error: unknown): string {
  if (error instanceof ApiError && error.code === "workout_in_progress") return "You already have a workout in progress.";
  return "Couldn't start a workout. Check your connection and try again.";
}

/**
 * Start workout → a get-ready countdown (a tick each second, no speech) →
 * the clock starts → the live screen. The workout is created while the
 * countdown runs and started at zero, so the server's start time matches
 * "Go". Cancelling, or leaving the page before Go, abandons the new workout.
 */
export function useLaunchWorkout({ sound }: { sound: boolean }) {
  const router = useRouter();
  const create = useCreateWorkout();
  const action = useWorkoutAction();
  const [state, setState] = useState<LaunchState>({ phase: "idle" });

  // One launch at a time; a cancelled launch ignores its late answers.
  const token = useRef(0);
  const created = useRef<Promise<WorkoutDto> | null>(null);
  const timer = useRef(0);
  const live = useRef(false);
  const beganAt = useRef(0);

  const abandonCreated = useCallback(() => {
    const pending = created.current;
    created.current = null;
    pending?.then((w) => action.mutate({ workoutId: w.id, action: "abandon" })).catch(() => {});
  }, [action]);

  const go = useCallback(
    async (id: number) => {
      setState({ phase: "starting" });
      try {
        const workout = await created.current!;
        if (token.current !== id) return;
        await action.mutateAsync({ workoutId: workout.id, action: "start" });
        if (token.current !== id) return;
        live.current = true;
        router.replace(`/workouts/${workout.id}/live`);
      } catch (error) {
        if (token.current !== id) return;
        // The start may have landed even if its answer was lost; nobody is on the
        // live screen yet, so abandoning it is the safe way back.
        abandonCreated();
        setState({ phase: "failed", message: failureText(error) });
      }
    },
    [action, router, abandonCreated],
  );

  const begin = useCallback(
    (input: { scaling: WorkoutScaling; notes: string | null; staleSetupId?: string | null }) => {
      const id = ++token.current;
      window.clearInterval(timer.current);
      abandonCreated();
      beganAt.current = Date.now();
      // A workout left in setup (an older start that never began) would linger: abandon it first.
      const clearStale = input.staleSetupId
        ? action.mutateAsync({ workoutId: input.staleSetupId, action: "abandon" }).catch(() => undefined)
        : Promise.resolve(undefined);
      created.current = clearStale.then(() => create.mutateAsync({ scaling: input.scaling, notes: input.notes }));
      created.current.catch((error: unknown) => {
        if (token.current !== id) return;
        window.clearInterval(timer.current);
        created.current = null;
        setState({ phase: "failed", message: failureText(error) });
      });

      const endsAt = Date.now() + GET_READY_SECONDS * 1000;
      let shown = GET_READY_SECONDS;
      setState({ phase: "counting", secondsLeft: shown });
      playCue("tick", { sound });
      timer.current = window.setInterval(() => {
        const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
        if (left === shown) return;
        shown = left;
        if (left > 0) {
          setState({ phase: "counting", secondsLeft: left });
          playCue("tick", { sound });
        } else {
          window.clearInterval(timer.current);
          playCue("go", { sound });
          void go(id);
        }
      }, 100);
    },
    [action, create, go, sound, abandonCreated],
  );

  /** A second tap on Start lands on Cancel in the same spot: ignore it for a moment. */
  const cancel = useCallback(() => {
    if (Date.now() - beganAt.current < 600) return;
    token.current++;
    window.clearInterval(timer.current);
    abandonCreated();
    setState({ phase: "idle" });
  }, [abandonCreated]);

  // Leaving the page before Go: stop the countdown and abandon the new workout.
  const cleanup = useRef(() => {});
  useEffect(() => {
    cleanup.current = () => {
      // Late answers must not navigate away from wherever the user went.
      token.current++;
      window.clearInterval(timer.current);
      if (!live.current) abandonCreated();
    };
  });
  useEffect(() => () => cleanup.current(), []);

  return { state, begin, cancel, busy: state.phase === "counting" || state.phase === "starting" };
}
