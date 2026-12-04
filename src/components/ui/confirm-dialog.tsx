"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Button } from "./button";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  /** Optional less-prominent alternative, shown under the main buttons. */
  secondaryAction?: { label: string; onClick: () => void };
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  destructive,
  pending,
  onConfirm,
  secondaryAction,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/70" />
        <Dialog.Content className="fixed inset-x-4 bottom-4 z-50 space-y-4 rounded-3xl bg-neutral-900 p-6 shadow-xl md:inset-x-auto md:left-1/2 md:top-1/2 md:bottom-auto md:w-full md:max-w-md md:-translate-x-1/2 md:-translate-y-1/2">
          <Dialog.Title className="text-xl font-bold">{title}</Dialog.Title>
          <Dialog.Description className="text-neutral-300">{description}</Dialog.Description>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <Dialog.Close asChild>
              <Button variant="secondary" size="lg">
                {cancelLabel}
              </Button>
            </Dialog.Close>
            <Button
              variant={destructive ? "danger" : "primary"}
              size="lg"
              disabled={pending}
              onClick={onConfirm}
            >
              {pending ? "…" : confirmLabel}
            </Button>
          </div>
          {secondaryAction ? (
            <button
              type="button"
              onClick={secondaryAction.onClick}
              className="w-full rounded-xl py-3 text-sm font-semibold text-red-300 active:bg-neutral-800"
            >
              {secondaryAction.label}
            </button>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
