"use client";

import * as RadioGroup from "@radix-ui/react-radio-group";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { RoundPlan } from "@/components/round-plan";
import { Button, buttonClasses } from "@/components/ui/button";
import { TextAreaField } from "@/components/ui/field";
import { useStartWorkout } from "@/hooks/use-workouts";
import { ApiClientError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import type { WorkoutScalingDto } from "@/types/api";

const options: { value: WorkoutScalingDto; label: string; description: string }[] = [
  { value: "rx", label: "Rx", description: "Strict or kipping pull-ups, full push-ups, full squats." },
  { value: "scaled", label: "Scaled", description: "Any modification. Add a note so you remember." },
];

export function StartForm() {
  const router = useRouter();
  const start = useStartWorkout();
  const [scaling, setScaling] = useState<WorkoutScalingDto>("rx");
  const [notes, setNotes] = useState("");

  const openWorkoutId =
    start.error instanceof ApiClientError &&
    start.error.code === "conflict" &&
    typeof (start.error.details as { workoutId?: unknown } | undefined)?.workoutId === "string"
      ? (start.error.details as { workoutId: string }).workoutId
      : null;

  const onStart = () => {
    start.mutate(
      { scaling, notes: notes.trim() || null },
      { onSuccess: (workout) => router.push(`/workouts/${workout.id}/live`) },
    );
  };

  return (
    <div className="space-y-6">
      <RadioGroup.Root
        value={scaling}
        onValueChange={(v) => setScaling(v as WorkoutScalingDto)}
        className="grid grid-cols-2 gap-3"
        aria-label="Scaling"
      >
        {options.map((o) => (
          <RadioGroup.Item
            key={o.value}
            value={o.value}
            className={cn(
              "rounded-3xl border-2 p-4 text-left transition-colors",
              scaling === o.value ? "border-brand bg-neutral-900" : "border-neutral-800 bg-neutral-950",
            )}
          >
            <span className="block text-2xl font-black">{o.label}</span>
            <span className="mt-1 block text-sm text-neutral-400">{o.description}</span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>

      <TextAreaField
        label="Note (optional)"
        placeholder={scaling === "scaled" ? "e.g. ring rows instead of pull-ups" : "e.g. new grips"}
        maxLength={500}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />

      <RoundPlan />

      {start.error ? (
        <div className="space-y-3 rounded-2xl bg-red-950/60 p-4 text-red-200" role="alert">
          <p>{start.error.message}</p>
          {openWorkoutId ? (
            <Link
              href={`/workouts/${openWorkoutId}/live`}
              className={buttonClasses({ variant: "secondary", className: "w-full" })}
            >
              Resume that workout
            </Link>
          ) : null}
        </div>
      ) : null}

      <Button size="xl" className="w-full" onClick={onStart} disabled={start.isPending}>
        {start.isPending ? "Starting…" : "Start the clock"}
      </Button>
    </div>
  );
}
