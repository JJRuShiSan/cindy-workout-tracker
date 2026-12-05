"use client";

import { useIsMutating } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { mutationKeys } from "@/lib/query/keys";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/**
 * Whether this workout's reps are reaching the server. Offline, reps wait in
 * the queue (TanStack Query pauses them) and are sent when the connection
 * comes back; `waiting` is how many.
 */
export function useSaveStatus(workoutId: string) {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  const waiting = useIsMutating({ mutationKey: mutationKeys.reps(workoutId) });
  return { online, waiting };
}
