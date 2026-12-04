import type { CountdownPhase } from "@/hooks/use-countdown";
import { cn, formatClock } from "@/lib/utils";

const phaseClass: Record<CountdownPhase, string> = {
  running: "text-neutral-50",
  warning: "text-amber-400",
  final: "text-red-500 animate-pulse",
  over: "text-red-500",
};

export function Countdown({
  secondsLeft,
  phase,
  className,
}: {
  secondsLeft: number;
  phase: CountdownPhase;
  className?: string;
}) {
  return (
    <div
      role="timer"
      aria-live={phase === "final" ? "assertive" : "off"}
      className={cn("font-mono font-black tabular-nums leading-none", phaseClass[phase], className)}
    >
      {formatClock(secondsLeft)}
    </div>
  );
}
