"use client";

import type { NextMovement } from "@/lib/cindy";
import { cn } from "@/lib/utils";

const movementColor: Record<NextMovement["movement"], string> = {
  pull_up: "bg-pullup active:brightness-90",
  push_up: "bg-pushup active:brightness-90",
  squat: "bg-squat active:brightness-90",
};

/** The giant "I finished this set" button. */
export function TapButton({
  next,
  disabled,
  onTap,
  className,
}: {
  next: NextMovement;
  disabled?: boolean;
  onTap: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onTap}
      aria-label={`Done: ${next.repsRemaining} ${next.label}`}
      className={cn(
        "flex w-full touch-manipulation select-none flex-col items-center justify-center rounded-[2rem] text-neutral-950 transition-[filter,transform] active:scale-[0.99]",
        "disabled:opacity-40",
        movementColor[next.movement],
        className,
      )}
    >
      <span className="font-mono text-[28vw] font-black leading-none tabular-nums md:text-[12rem]">
        {next.repsRemaining}
      </span>
      <span className="mt-2 text-[9vw] font-black uppercase leading-none tracking-tight md:text-6xl">
        {next.label}
      </span>
      <span className="mt-4 text-lg font-semibold uppercase opacity-70">Tap when done</span>
    </button>
  );
}
