"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as RadioGroup from "@radix-ui/react-radio-group";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { LEVEL_HINT, LEVEL_LABEL } from "@/lib/workout-labels";
import type { WorkoutScaling } from "@/types/api";
import { WORKOUT_NOTES_MAX } from "@/validators/workout.validator";

const LEVELS: WorkoutScaling[] = ["rx", "scaled"];

/** Standard / Modified, with one line explaining the one picked. */
export function LevelChoice({
  value,
  onChange,
  disabled,
}: {
  value: WorkoutScaling;
  onChange: (value: WorkoutScaling) => void;
  disabled: boolean;
}) {
  return (
    <div className="shrink-0">
      <RadioGroup.Root
        value={value}
        onValueChange={(v) => {
          const picked = LEVELS.find((l) => l === v);
          if (picked) onChange(picked);
        }}
        disabled={disabled}
        aria-label="Level"
        orientation="horizontal"
        className="grid h-[52px] grid-cols-2 gap-1 rounded-[18px] bg-sunken p-1 short:h-12"
      >
        {LEVELS.map((level) => (
          <RadioGroup.Item
            key={level}
            value={level}
            className={cn(
              "flex items-center justify-center gap-2.5 rounded-[14px] text-[17px] disabled:opacity-50",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-sunken",
              value === level ? "border-2 border-night bg-surface font-bold text-ink-strong" : "font-medium text-muted",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-[18px] place-items-center rounded-full border-2",
                value === level ? "border-accent" : "border-muted",
              )}
            >
              <RadioGroup.Indicator className="size-2 rounded-full bg-accent" />
            </span>
            {LEVEL_LABEL[level]}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      <p className="mt-1.5 px-1 text-[13px] text-muted">{LEVEL_HINT[value]}</p>
    </div>
  );
}

/** "Add a note" row; typing happens in a bottom sheet, so the page never scrolls under the keyboard. */
export function NoteRow({ note, onChange, disabled }: { note: string; onChange: (note: string) => void; disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(note);

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(note);
        setOpen(next);
      }}
    >
      <Dialog.Trigger asChild>
        <button
          type="button"
          disabled={disabled}
          className="flex h-11 w-full shrink-0 items-center gap-2.5 rounded-2xl border border-line bg-surface px-3.5 text-left text-[15px] active:bg-sunken disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Pencil size={17} aria-hidden className="shrink-0 text-muted" />
          {note ? (
            <>
              <span className="min-w-0 flex-1 truncate text-ink">{note}</span>
              <span className="font-bold text-accent-text underline underline-offset-2">Edit</span>
            </>
          ) : (
            <span className="min-w-0 flex-1 truncate text-muted">
              Add a note <span className="text-[13px]">· e.g. ring rows (optional)</span>
            </span>
          )}
        </button>
      </Dialog.Trigger>
      <Dialog.Overlay className="absolute inset-0 z-40 bg-ink/40" />
      <Dialog.Content className="absolute inset-x-0 bottom-0 z-50 space-y-3 rounded-t-[28px] bg-surface px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-6 focus:outline-none">
        <Dialog.Title className="text-xl font-bold text-ink-strong">Note</Dialog.Title>
        <Dialog.Description className="text-[15px] text-muted">
          What did you change? It shows in your history.
        </Dialog.Description>
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={WORKOUT_NOTES_MAX}
          rows={3}
          placeholder="e.g. ring rows instead of pull-ups"
          aria-label="Note"
          className="w-full resize-none rounded-2xl border border-line bg-paper p-3 text-[17px] text-ink focus:outline-none focus:ring-2 focus:ring-accent"
        />
        <div className="flex items-center justify-between">
          <span className="text-[13px] tabular-nums text-muted">
            {draft.length} / {WORKOUT_NOTES_MAX}
          </span>
          <Dialog.Close asChild>
            <button
              type="button"
              onClick={() => onChange(draft.trim())}
              className="h-12 rounded-full bg-accent px-6 text-[17px] font-bold text-ink-strong active:bg-accent-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              Done
            </button>
          </Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
