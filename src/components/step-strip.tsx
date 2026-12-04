import { Check } from "lucide-react";
import { ROUND } from "@/lib/cindy";
import { cn } from "@/lib/utils";

/** "Pull-ups 5 · Push-ups 10 · Squats 15" with the current step highlighted. */
export function StepStrip({ activeIndex, started }: { activeIndex: number; started: boolean }) {
  return (
    <ol className="grid h-9 grid-cols-3 gap-1.5 short:h-8 tiny:hidden" aria-label="Round order">
      {ROUND.map((step, i) => {
        const active = started && i === activeIndex;
        const done = started && i < activeIndex;
        return (
          <li
            key={step.movement}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-full text-xs font-medium transition-colors duration-150",
              active ? "bg-accent text-ink-strong" : "bg-sunken text-muted",
            )}
          >
            {done ? <Check size={13} strokeWidth={2.5} aria-hidden /> : null}
            <span className="font-bold tabular-nums">{step.reps}</span>
            {step.label.replace("Air squats", "Squats")}
          </li>
        );
      })}
    </ol>
  );
}
