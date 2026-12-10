import { WARNING_SECONDS } from "@/lib/cindy";
import { cn, formatClock } from "@/lib/utils";

export type CountdownPhase = "running" | "minute" | "final" | "over";

export function countdownPhase(secondsLeft: number, started: boolean): CountdownPhase {
  if (started && secondsLeft <= 0) return "over";
  if (started && secondsLeft <= WARNING_SECONDS.final) return "final";
  if (started && secondsLeft <= WARNING_SECONDS.oneMinute) return "minute";
  return "running";
}

/** Big mm:ss countdown. Turns terracotta at 1:00 and red (pulsing) at 0:10. */
export function Countdown({ secondsLeft, phase }: { secondsLeft: number; phase: CountdownPhase }) {
  return (
    <div className="flex items-center gap-2">
      <span
        role="timer"
        aria-live={phase === "final" ? "assertive" : "off"}
        className={cn(
          "text-[72px]  leading-none tracking-[-0.04em] tabular-nums short:text-[56px]",
          phase === "running" && "text-text",
          phase === "minute" && "text-accent",
          (phase === "final" || phase === "over") && "text-accent",
          phase === "final" && "animate-blink motion-reduce:animate-none",
        )}
      >
        {formatClock(secondsLeft)}
      </span>
      {phase === "minute" || phase === "final" ? (
        <span
          className={cn(
            "self-start rounded-full px-2.5 py-1 text-caption ",
            phase === "minute" ? "bg-surface text-accent" : "bg-accent-tint text-accent",
          )}
        >
          {phase === "minute" ? "1 min left" : "10 s"}
        </span>
      ) : null}
    </div>
  );
}

/** Thin bar showing how much of the time cap has passed. */
export function TimeProgress({ fraction }: { fraction: number; phase: CountdownPhase }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-surface" aria-hidden>
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-300 ease-linear"
        style={{ width: `${Math.min(100, Math.max(0, fraction * 100))}%` }}
      />
    </div>
  );
}
