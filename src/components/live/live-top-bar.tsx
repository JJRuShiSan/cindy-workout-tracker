"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Flag, MoreHorizontal, Volume2, VolumeX, X } from "@/components/icons";
import { LEVEL_LABEL } from "@/lib/workout-labels";
import { cn } from "@/lib/utils";
import type { WorkoutScaling } from "@/types/api";

/**
 * The live screen's small dark bar: level, whether reps are saved, and the
 * ⋯ menu (Finish early, Sound, Abandon). No navbar here: leaving goes
 * through the menu.
 */
export function LiveTopBar({
  scaling,
  online,
  waiting,
  menuOpen,
  onMenuOpenChange,
  soundOn,
  onSoundChange,
  onFinishEarly,
  onAbandon,
  menuDisabled,
}: {
  scaling: WorkoutScaling;
  online: boolean;
  waiting: number;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  soundOn: boolean;
  onSoundChange: (on: boolean) => void;
  onFinishEarly: () => void;
  onAbandon: () => void;
  menuDisabled: boolean;
}) {
  return (
    <header className="shrink-0 bg-primary pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center gap-3 px-4 pr-3">
        <span className="rounded-full bg-surface/15 px-3 py-1.5 text-[13px] text-text">{LEVEL_LABEL[scaling]}</span>
        <p role="status" className="flex min-w-0 items-center gap-1.5 text-[13px] text-secondary">
          <span aria-hidden className={cn("size-2 shrink-0 rounded-full", online ? "bg-accent" : "bg-surface/40")} />
          <span className="truncate">
            {online ? (waiting > 0 ? "Saving…" : "Saved") : waiting > 0 ? `Saving later · ${waiting} ${waiting === 1 ? "rep" : "reps"}` : "Offline · saving later"}
          </span>
        </p>

        <Dialog.Root open={menuOpen} onOpenChange={onMenuOpenChange}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              aria-label="Workout menu"
              disabled={menuDisabled}
              className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full text-text ring-[1.5px] ring-inset ring-secondary/25 active:bg-surface/10 disabled:opacity-40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              <MoreHorizontal size={22} aria-hidden />
            </button>
          </Dialog.Trigger>
          <Dialog.Overlay className="absolute inset-0 z-40 bg-scrim" />
          <Dialog.Content className="absolute inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-surface px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-5 focus:outline-hidden">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="text-h2 text-text">Workout</Dialog.Title>
                <Dialog.Description className="mt-0.5 text-[15px] text-secondary">The clock keeps running.</Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close"
                  className="-mr-1 -mt-1 flex size-11 items-center justify-center rounded-full text-secondary active:bg-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X size={22} aria-hidden />
                </button>
              </Dialog.Close>
            </div>

            <div className="mt-4 space-y-2">
              <SheetRow onClick={onFinishEarly} icon={<Flag size={20} aria-hidden />} label="Finish early" hint="Stop the clock and check your reps" />
              <button
                type="button"
                role="switch"
                aria-checked={soundOn}
                onClick={() => onSoundChange(!soundOn)}
                className="flex min-h-14 w-full items-center gap-3 rounded-md bg-surface px-4 text-left active:bg-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                {soundOn ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
                <span className="flex-1 text-body text-text">Sound</span>
                <span
                  aria-hidden
                  className={cn(
                    "relative h-7 w-12 rounded-full transition-colors",
                    soundOn ? "bg-accent" : "bg-primary",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 size-5 rounded-full transition-[left] motion-reduce:transition-none",
                      soundOn ? "left-6 bg-primary" : "left-1 bg-secondary",
                    )}
                  />
                </span>
                <span className="sr-only">{soundOn ? "on" : "off"}</span>
              </button>
              <button
                type="button"
                onClick={onAbandon}
                className="flex min-h-14 w-full items-center justify-center rounded-md text-body text-accent active:bg-accent-tint focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
              >
                Abandon workout
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Root>
      </div>
    </header>
  );
}

function SheetRow({ onClick, icon, label, hint }: { onClick: () => void; icon: React.ReactNode; label: string; hint: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 w-full items-center gap-3 rounded-md bg-surface px-4 py-2.5 text-left active:bg-surface focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
    >
      {icon}
      <span>
        <span className="block text-body text-text">{label}</span>
        <span className="block text-[13px] text-secondary">{hint}</span>
      </span>
    </button>
  );
}
