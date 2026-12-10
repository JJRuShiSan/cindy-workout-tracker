"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { RefObject } from "react";
import { cn } from "@/lib/utils";

interface ConfirmSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  /** Default "Cancel". */
  cancelLabel?: string;
  /** Red for actions that lose something (default); copper for ones that don't. */
  tone?: "danger" | "accent";
  /** While the action runs: both buttons off. */
  busy?: boolean;
  /** Where focus goes when the sheet closes (there's no Dialog.Trigger to return to). */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/** Bottom sheet confirm, kept inside the phone frame (no portal). */
export function ConfirmSheet({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  cancelLabel = "Cancel",
  tone = "danger",
  busy = false,
  returnFocusRef,
}: ConfirmSheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Overlay className="absolute inset-0 z-40 bg-scrim" />
      <Dialog.Content
        onCloseAutoFocus={(event) => {
          if (!returnFocusRef) return;
          event.preventDefault();
          returnFocusRef.current?.focus();
        }}
        className="absolute inset-x-0 bottom-0 z-50 space-y-4 rounded-t-[28px] bg-surface px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-6 focus:outline-hidden">
        <Dialog.Title className="text-h2 text-text">{title}</Dialog.Title>
        <Dialog.Description className="text-[15px] text-secondary">{description}</Dialog.Description>
        <div className="grid grid-cols-2 gap-3 pt-1">
          <Dialog.Close asChild>
            <button
              type="button"
              disabled={busy}
              className="h-14 rounded-md bg-surface text-body text-text active:bg-surface disabled:opacity-60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
            >
              {cancelLabel}
            </button>
          </Dialog.Close>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={cn(
              "h-14 rounded-md text-body  active:opacity-90 disabled:opacity-60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
              tone === "danger"
                ? "bg-accent text-primary focus-visible:ring-accent"
                : "bg-accent text-primary focus-visible:ring-accent",
            )}
          >
            {confirmLabel}
          </button>
        </div>
      </Dialog.Content>
    </Dialog.Root>
  );
}
