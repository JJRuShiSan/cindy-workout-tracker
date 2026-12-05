import type { MutationCache, QueryClient } from "@tanstack/react-query";
import { mutationKeys } from "./keys";
import type { NewRep, PendingVoid } from "./workout-cache";

type RepMutation = ReturnType<MutationCache["findAll"]>[number];

/** Rep logs and voids for this workout still waiting for the server (sent, queued or paused offline). */
export function pendingRepMutations(queryClient: QueryClient, workoutId: string): RepMutation[] {
  return queryClient
    .getMutationCache()
    .findAll({ mutationKey: mutationKeys.reps(workoutId), status: "pending" });
}

/**
 * The rep work to re-apply on top of a server snapshot: everything pending
 * when the request was sent or when it came back, unless the server refused
 * it. Work that succeeded while the request was out may be missing from the
 * snapshot, so it's kept too (the next refetch has it for real).
 */
export function repWorkToReplay(queryClient: QueryClient, workoutId: string, pendingAtSend: readonly RepMutation[]) {
  const all = new Map<number, RepMutation>();
  for (const m of [...pendingAtSend, ...pendingRepMutations(queryClient, workoutId)]) all.set(m.mutationId, m);

  const logKey = mutationKeys.logRep(workoutId)[2];
  const logs: NewRep[] = [];
  const voids: PendingVoid[] = [];
  for (const m of [...all.values()].sort((a, b) => a.mutationId - b.mutationId)) {
    if (m.state.status === "error" || m.state.variables === undefined) continue;
    if (m.options.mutationKey?.[2] === logKey) logs.push(m.state.variables as NewRep);
    else voids.push(m.state.variables as PendingVoid);
  }
  return { logs, voids };
}
