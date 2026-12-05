/**
 * Pure helpers for the workout detail held in TanStack Query's cache:
 * optimistic reps, confirming or rolling them back, voids, and the clock
 * offset to the server. No React, no I/O, so they're unit tested.
 */

import { nextMovement, toScore, type Movement } from "@/lib/cindy";
import type { RepEventDto, RepSource, VoidedReason, WorkoutDetailDto } from "@/types/api";

/** The workout detail plus how far the server's clock is ahead of this phone's (ms). */
export interface WorkoutDetail extends WorkoutDetailDto {
  clockOffsetMs: number;
}

const OPTIMISTIC_PREFIX = "optimistic:";

/** A rep shown on screen but not yet confirmed by the server. */
export const isOptimistic = (rep: RepEventDto) => rep.id.startsWith(OPTIMISTIC_PREFIX);

/**
 * Server clock minus phone clock, measured from one request: the server's
 * time is compared with the middle of the round trip.
 */
export function clockOffset(serverTime: string, sentAtMs: number, receivedAtMs: number): number {
  return Date.parse(serverTime) - (sentAtMs + receivedAtMs) / 2;
}

/** Phone time (ms) for a server timestamp, e.g. started_at for the countdown. */
export const toLocalMs = (iso: string, clockOffsetMs: number) => Date.parse(iso) - clockOffsetMs;

/** totalReps and score always follow the reps listed (voided ones don't count). */
function withReps(detail: WorkoutDetail, reps: RepEventDto[]): WorkoutDetail {
  const totalReps = reps.filter((r) => !r.voidedAt).length;
  return { ...detail, reps, totalReps, score: toScore(totalReps) };
}

/** The last rep that still counts, or null. */
export function latestCountedRep(detail: WorkoutDetail): RepEventDto | null {
  for (let i = detail.reps.length - 1; i >= 0; i--) {
    const rep = detail.reps[i];
    if (rep && !rep.voidedAt) return rep;
  }
  return null;
}

/** The movement the next rep must be. */
export const expectedMovement = (detail: WorkoutDetail): Movement => nextMovement(detail.totalReps).movement;

/**
 * performedAt for a rep made now, in server time. Never earlier than the
 * last counted rep, which the server would refuse as out of order.
 */
export function nextPerformedAt(detail: WorkoutDetail, nowMs: number): string {
  const last = latestCountedRep(detail);
  const at = Math.max(nowMs + detail.clockOffsetMs, last ? Date.parse(last.performedAt) : -Infinity);
  return new Date(at).toISOString();
}

export interface NewRep {
  clientEventId: string;
  movement: Movement;
  source: RepSource;
  confidence: number | null;
  performedAt: string;
}

export function addOptimisticRep(detail: WorkoutDetail, rep: NewRep): WorkoutDetail {
  const optimistic: RepEventDto = {
    ...rep,
    id: `${OPTIMISTIC_PREFIX}${rep.clientEventId}`,
    createdAt: rep.performedAt,
    voidedAt: null,
    voidedReason: null,
  };
  return withReps(detail, [...detail.reps, optimistic]);
}

/**
 * Swap reps for the server's copies (matched by clientEventId); unknown ones
 * are appended. A rep already undone on screen stays undone while its void
 * is still on its way.
 */
export function confirmReps(detail: WorkoutDetail, confirmed: RepEventDto[]): WorkoutDetail {
  const byId = new Map(confirmed.map((r) => [r.clientEventId, r]));
  const reps = detail.reps.map((r) => {
    const server = byId.get(r.clientEventId);
    if (!server) return r;
    byId.delete(r.clientEventId);
    return r.voidedAt && !server.voidedAt
      ? { ...server, voidedAt: r.voidedAt, voidedReason: r.voidedReason }
      : server;
  });
  return withReps(detail, [...reps, ...byId.values()]);
}

export function removeRep(detail: WorkoutDetail, clientEventId: string): WorkoutDetail {
  return withReps(
    detail,
    detail.reps.filter((r) => r.clientEventId !== clientEventId),
  );
}

export function markVoided(
  detail: WorkoutDetail,
  clientEventId: string,
  reason: VoidedReason,
  atIso: string,
): WorkoutDetail {
  return withReps(
    detail,
    detail.reps.map((r) =>
      r.clientEventId === clientEventId && !r.voidedAt ? { ...r, voidedAt: atIso, voidedReason: reason } : r,
    ),
  );
}

/** Put a rep back as it was (rolls back an optimistic void). */
export function restoreRep(detail: WorkoutDetail, rep: RepEventDto): WorkoutDetail {
  return withReps(
    detail,
    detail.reps.map((r) => (r.clientEventId === rep.clientEventId ? rep : r)),
  );
}

export interface PendingVoid {
  clientEventId: string;
  reason: VoidedReason;
}

/**
 * A fresh server copy of the detail with the reps and voids still on their
 * way applied on top, so a refetch mid-workout doesn't make the count jump.
 * Only work that is really still pending is applied: a refused rep stays gone.
 */
export function applyPending(
  server: WorkoutDetail,
  pendingLogs: readonly NewRep[],
  pendingVoids: readonly PendingVoid[],
  nowIso: string,
): WorkoutDetail {
  let detail = server;
  const known = new Set(server.reps.map((r) => r.clientEventId));
  for (const rep of pendingLogs) {
    if (!known.has(rep.clientEventId)) detail = addOptimisticRep(detail, rep);
  }
  for (const v of pendingVoids) detail = markVoided(detail, v.clientEventId, v.reason, nowIso);
  return detail;
}
