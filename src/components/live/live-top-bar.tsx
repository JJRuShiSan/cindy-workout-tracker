"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Flag, MoreHorizontal, Volume2, VolumeX, X } from "lucide-react";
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
    <header className="shrink-0 bg-night pt-[env(safe-area-inset-top)]">
      <div className="flex h-16 items-center gap-3 px-4 pr-3">
        <span className="rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-bold text-surface">{LEVEL_LABEL[scaling]}</span>
        <p role="status" className="flex min-w-0 items-center gap-1.5 text-[13px] text-night-muted">
          <span aria-hidden className={cn("size-2 shrink-0 rounded-full", online ? "bg-success" : "bg-surface/40")} />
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
              className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full text-surface ring-[1.5px] ring-inset ring-white/25 active:bg-white/10 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-on-night"
            >
              <MoreHorizontal size={22} aria-hidden />
            </button>
          </Dialog.Trigger>
          <Dialog.Overlay className="absolute inset-0 z-40 bg-ink/40" />
          <Dialog.Content className="absolute inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-surface px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-5 focus:outline-none">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="text-xl font-bold text-ink-strong">Workout</Dialog.Title>
                <Dialog.Description className="mt-0.5 text-[15px] text-muted">The clock keeps running.</Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close"
                  className="-mr-1 -mt-1 flex size-11 items-center justify-center rounded-full text-muted active:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
                className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-sunken px-4 text-left active:bg-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {soundOn ? <Volume2 size={20} aria-hidden /> : <VolumeX size={20} aria-hidden />}
                <span className="flex-1 text-base font-bold text-ink-strong">Sound</span>
                <span
                  aria-hidden
                  className={cn(
                    "relative h-7 w-12 rounded-full transition-colors",
                    soundOn ? "bg-accent" : "bg-line",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 size-5 rounded-full bg-surface shadow transition-[left] motion-reduce:transition-none",
                      soundOn ? "left-6" : "left-1",
                    )}
                  />
                </span>
                <span className="sr-only">{soundOn ? "on" : "off"}</span>
              </button>
              <button
                type="button"
                onClick={onAbandon}
                className="flex min-h-14 w-full items-center justify-center rounded-2xl text-base font-bold text-danger active:bg-danger-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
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
      className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-sunken px-4 py-2.5 text-left active:bg-line focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      {icon}
      <span>
        <span className="block text-base font-bold text-ink-strong">{label}</span>
        <span className="block text-[13px] text-muted">{hint}</span>
      </span>
    </button>
  );
}
