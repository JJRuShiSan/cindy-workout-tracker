import { Play } from "lucide-react";
import type { NextMovement } from "@/lib/cindy";
import { cn } from "@/lib/utils";

type Flash = "plus" | "minus" | null;

interface RepCounterProps {
  next: NextMovement;
  started: boolean;
  disabled: boolean;
  canDecrement: boolean;
  flash: Flash;
  flashKey: number;
  onIncrement: () => void;
  onDecrement: () => void;
  onStart: () => void;
}

/**
 * Bottom control bar. Before the workout: one big Start button.
 * During: [−1] movement + "3/10" [+1], with the ±1 buttons at the edges,
 * away from where a body moves past the camera.
 */
export function RepCounter({
  next,
  started,
  disabled,
  canDecrement,
  flash,
  flashKey,
  onIncrement,
  onDecrement,
  onStart,
}: RepCounterProps) {
  if (!started) {
    return (
      <button
        type="button"
        onClick={onStart}
        className="flex h-16 w-full items-center justify-center gap-2.5 rounded-[20px] bg-accent text-lg font-bold tracking-[-0.01em] text-ink-strong transition active:scale-[.98] active:bg-accent-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper motion-reduce:active:scale-100"
      >
        <Play size={18} fill="currentColor" aria-hidden />
        Start workout
      </button>
    );
  }

  return (
    <div
      className={cn(
        "flex h-[104px] items-center justify-between gap-2 rounded-[20px] px-2 transition-colors duration-300 short:h-[84px]",
        flash === "plus" ? "bg-success-tint" : flash === "minus" ? "bg-sunken" : "bg-transparent",
      )}
    >
      <StepButton label="Remove one rep" onClick={onDecrement} disabled={disabled || !canDecrement}>
        −1
      </StepButton>

      <div className="min-w-0 flex-1 text-center">
        <p key={next.movement} className="truncate text-2xl font-medium leading-tight tracking-[-0.01em] short:text-xl">
          {next.label}
        </p>
        <p className="leading-[0.95] tabular-nums" aria-live="polite">
          <span
            key={flashKey}
            className={cn(
              "inline-block text-[64px] font-bold tracking-[-0.03em] text-ink-strong short:text-[52px]",
              flash === "plus" && "animate-pop motion-reduce:animate-none",
            )}
          >
            {next.repsIntoSet}
          </span>
          <span className="text-[32px] font-light text-muted short:text-[28px]">/{next.reps}</span>
        </p>
      </div>

      <StepButton label="Add one rep" onClick={onIncrement} disabled={disabled}>
        +1
      </StepButton>
    </div>
  );
}

function StepButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-16 w-[72px] shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-[28px] font-medium text-ink transition active:scale-95 active:bg-sunken disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent motion-reduce:active:scale-100"
    >
      {children}
    </button>
  );
}
