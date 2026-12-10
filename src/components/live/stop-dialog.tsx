"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { pillButtonClass } from "@/components/pill-button";

/**
 * "Stop Workout?" (docs/design/live-stop-dialog.png): a surface card inside a
 * primary panel, FINISH EARLY and ABANDON WORKOUT. Tapping outside or Escape
 * closes it and the workout carries on. Kept inside the phone frame (no portal).
 */
export function StopDialog({
  open,
  onOpenChange,
  busy,
  onFinish,
  onAbandon,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  busy: "finish" | "abandon" | null;
  onFinish: () => void;
  onAbandon: () => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Overlay className="absolute inset-0 z-40 bg-scrim" />
      <Dialog.Content className="absolute left-1/2 top-1/2 z-50 w-[319px] max-w-[calc(100%-32px)] -translate-x-1/2 -translate-y-1/2 rounded-md bg-primary px-[15px] py-5 focus:outline-hidden">
        <div className="flex h-[180px] flex-col rounded-md bg-surface px-[28px] pt-2">
          <Dialog.Title className="-mx-3 text-body text-text">Stop Workout?</Dialog.Title>
          <Dialog.Description className="sr-only">
            Finish early to save your score, or abandon the workout so it doesn&apos;t count.
          </Dialog.Description>
          <button type="button" onClick={onFinish} disabled={busy !== null} className={pillButtonClass("primary", "mt-[13px] w-full")}>
            {busy === "finish" ? "Finishing…" : "Finish early"}
          </button>
          <button type="button" onClick={onAbandon} disabled={busy !== null} className={pillButtonClass("primary", "mt-[15px] w-full")}>
            {busy === "abandon" ? "Abandoning…" : "Abandon workout"}
          </button>
          {/* For screen readers; Escape and tapping outside also close it. */}
          <Dialog.Close tabIndex={-1} className="sr-only">
            Keep going
          </Dialog.Close>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
