import { formatScore, toScore } from "@/lib/cindy";

/** Score as rounds+reps, e.g. "3+12", with an eyebrow label. */
export function ScoreBadge({ totalReps }: { totalReps: number }) {
  const { rounds, extraReps } = toScore(totalReps);
  return (
    <div className="text-right" aria-label={`Score: ${rounds} rounds plus ${extraReps} reps`}>
      <p className="text-caption uppercase tracking-widest text-secondary">Score</p>
      <p className="text-[32px] leading-tight tracking-[-0.02em] tabular-nums text-text short:text-[26px]">
        {formatScore(totalReps)}
      </p>
    </div>
  );
}
