"use client";

import { useIsMutating } from "@tanstack/react-query";
import type { RefObject } from "react";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { useSignOut } from "@/hooks/use-sign-out";

/**
 * "Sign out?" confirm, used by the navbar menu and Account. Copper normally
 * (nothing is lost); red with a warning when reps are still waiting to be
 * sent, because signing out now would lose them. Render it outside any
 * positioned element but inside the screen's `relative` root (it's `absolute`).
 */
export function SignOutSheet({
  open,
  onOpenChange,
  returnFocusRef,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The button that opened it, to focus again on close. */
  returnFocusRef: RefObject<HTMLElement | null>;
}) {
  const { signOut, pending } = useSignOut();
  // Reps logged but not sent yet (an unsent −1 isn't a rep to lose).
  const unsent = useIsMutating({ predicate: (m) => m.options.mutationKey?.[0] === "reps" && m.options.mutationKey?.[2] === "log" });

  return (
    <ConfirmSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Sign out?"
      description={
        unsent > 0
          ? `${unsent} ${unsent === 1 ? "rep hasn't" : "reps haven't"} been saved yet. Signing out now loses ${unsent === 1 ? "it" : "them"}.`
          : "Your workouts stay saved. Sign in again to see them."
      }
      confirmLabel={pending ? "Signing out…" : "Sign out"}
      tone={unsent > 0 ? "danger" : "accent"}
      busy={pending}
      onConfirm={() => void signOut()}
      returnFocusRef={returnFocusRef}
    />
  );
}
