import { ROUND } from "@/lib/cindy";
import { cn } from "@/lib/utils";

const dot: Record<string, string> = {
  pull_up: "bg-pullup",
  push_up: "bg-pushup",
  squat: "bg-squat",
};

/** The Cindy round as a compact list. Optionally highlights the current step. */
export function RoundPlan({ activeIndex, className }: { activeIndex?: number; className?: string }) {
  return (
    <ol className={cn("space-y-2", className)}>
      {ROUND.map((step, i) => (
        <li
          key={step.movement}
          className={cn(
            "flex items-center gap-3 rounded-2xl px-4 py-3 text-lg",
            activeIndex === i ? "bg-neutral-800 font-bold" : "bg-neutral-900",
          )}
        >
          <span className={cn("h-3 w-3 rounded-full", dot[step.movement])} aria-hidden />
          <span className="w-8 font-mono font-black tabular-nums">{step.reps}</span>
          <span>{step.label}</span>
        </li>
      ))}
    </ol>
  );
}
