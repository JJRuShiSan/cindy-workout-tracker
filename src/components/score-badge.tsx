import { formatScore, toScore } from "@/lib/cindy";
import { cn } from "@/lib/utils";

type Size = "sm" | "md" | "xl";

const sizes: Record<Size, { score: string; label: string }> = {
  sm: { score: "text-xl", label: "text-[10px]" },
  md: { score: "text-4xl", label: "text-xs" },
  xl: { score: "text-8xl", label: "text-sm" },
};

/** Displays a score as rounds+reps, e.g. "14+12". */
export function ScoreBadge({
  totalReps,
  size = "md",
  showLabels = false,
  className,
}: {
  totalReps: number;
  size?: Size;
  showLabels?: boolean;
  className?: string;
}) {
  const { rounds, extraReps } = toScore(totalReps);
  const s = sizes[size];

  if (!showLabels) {
    return (
      <span className={cn("font-mono font-black tabular-nums", s.score, className)}>
        {formatScore(totalReps)}
      </span>
    );
  }

  return (
    <span
      className={cn("inline-flex items-end gap-3 font-mono font-black tabular-nums", className)}
      aria-label={`${rounds} rounds plus ${extraReps} reps`}
    >
      <span className="flex flex-col items-center">
        <span className={s.score}>{rounds}</span>
        <span className={cn("font-sans font-semibold uppercase text-neutral-400", s.label)}>rounds</span>
      </span>
      <span className={cn("text-neutral-500", s.score)}>+</span>
      <span className="flex flex-col items-center">
        <span className={s.score}>{extraReps}</span>
        <span className={cn("font-sans font-semibold uppercase text-neutral-400", s.label)}>reps</span>
      </span>
    </span>
  );
}

export function ScalingBadge({ scaling }: { scaling: "rx" | "scaled" }) {
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 text-xs font-bold uppercase",
        scaling === "rx" ? "bg-brand text-brand-fg" : "bg-neutral-700 text-neutral-100",
      )}
    >
      {scaling === "rx" ? "Rx" : "Scaled"}
    </span>
  );
}
