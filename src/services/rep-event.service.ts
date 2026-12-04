import "server-only";

/** Rep events: logging (idempotent by client_event_id) and voiding. */

export async function logReps(_userId: string, _workoutId: string, _input: unknown) {
  // TODO
  throw new Error("Not implemented: logReps");
}

export async function voidRep(_userId: string, _workoutId: string, _input: unknown) {
  // TODO
  throw new Error("Not implemented: voidRep");
}
