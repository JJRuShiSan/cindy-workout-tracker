import type { NextMovement } from "@/lib/cindy";

/**
 * The bottom of the live screen: [−1] movement and "3/5" [+1]. The count is
 * the biggest thing on screen, to read from 3 m. The ±1 buttons sit at the
 * screen edges, away from where a body moves past the camera.
 */
export function CountRow({
  next,
  canAdd,
  canRemove,
  onAdd,
  onRemove,
}: {
  next: NextMovement;
  canAdd: boolean;
  canRemove: boolean;
  onAdd: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex h-[152px] shrink-0 items-center justify-between gap-2 max-[380px]:h-[150px] short:h-[145px]">
      <EdgeButton label="Remove one rep" onClick={onRemove} disabled={!canRemove}>
        −1
      </EdgeButton>

      <div className="min-w-0 flex-1 text-center">
        <p className="truncate text-[26px] font-bold leading-tight tracking-[-0.01em] text-ink-strong">{next.label}</p>
        <p className="whitespace-nowrap leading-none tabular-nums" aria-live="polite">
          <span className="sr-only">
            {next.repsIntoSet} of {next.reps} {next.label}
          </span>
          <span aria-hidden className="text-[120px] font-bold tracking-[-0.05em] text-ink-strong max-[380px]:text-[108px] short:text-[104px]">
            {next.repsIntoSet}
          </span>
          <span aria-hidden className="text-[40px] font-light text-muted">/{next.reps}</span>
        </p>
      </div>

      <EdgeButton label="Add one rep" onClick={onAdd} disabled={!canAdd}>
        +1
      </EdgeButton>
    </div>
  );
}

function EdgeButton({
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
      className="flex h-[136px] w-[76px] shrink-0 items-center justify-center rounded-[22px] border-[1.5px] border-line bg-surface text-[32px] font-medium text-ink transition active:scale-95 active:bg-sunken disabled:opacity-40 max-[380px]:h-[132px] max-[380px]:w-[68px] short:h-[124px] short:w-[72px] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
    >
      {children}
    </button>
  );
}
