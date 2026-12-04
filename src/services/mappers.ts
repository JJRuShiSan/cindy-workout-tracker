import "server-only";
import type { SetEvent, Workout } from "@/types/db";
import type { SetEventDto, WorkoutDto } from "@/types/api";

export function toWorkoutDto(w: Workout): WorkoutDto {
  return {
    id: w.id,
    status: w.status,
    scaling: w.scaling,
    notes: w.notes,
    timeCapSeconds: w.timeCapSeconds,
    startedAt: w.startedAt.toISOString(),
    endedAt: w.endedAt?.toISOString() ?? null,
    totalReps: w.totalReps,
  };
}

export function toSetEventDto(e: SetEvent): SetEventDto {
  return {
    id: e.id,
    movement: e.movement,
    reps: e.reps,
    isPartial: e.isPartial,
    createdAt: e.createdAt.toISOString(),
    voidedAt: e.voidedAt?.toISOString() ?? null,
  };
}
