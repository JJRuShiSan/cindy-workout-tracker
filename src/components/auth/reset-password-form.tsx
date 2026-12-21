"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import { useActionState, useRef } from "react";
import { changePassword } from "@/app/(auth)/actions";
import { pillButtonClass } from "@/components/pill-button";
import { AFTER_SIGN_IN } from "@/lib/auth-routes";
import { EMPTY_AUTH_FORM } from "@/types/auth";
import { authCardClass } from "./auth-brand";
import { FormMessage, PasswordField, SubmitButton, TextField, useFocusFirstInvalid } from "./form-fields";

/**
 * Change password (Figma): the sign-up card with "New Password", "Confirm New
 * Password" and CHANGE PASSWORD. The email is the one the reset link was sent
 * to (the account the link signed in), shown but not editable. When it works,
 * a prompt says so, and OK goes to the dashboard.
 */
export function ResetPasswordForm({ email }: { email: string }) {
  const [state, action] = useActionState(changePassword, EMPTY_AUTH_FORM);
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  useFocusFirstInvalid(formRef, state);

  return (
    <>
      <form ref={formRef} action={action} noValidate aria-label="Change password" className={authCardClass}>
        {/* No name: shown only. The action takes the account from the session, never from the form. */}
        <TextField label="Email" type="email" autoComplete="email" defaultValue={email} readOnly />
        <PasswordField
          label="New Password"
          name="password"
          autoComplete="new-password"
          error={state.fieldErrors?.password}
          required
        />
        <PasswordField
          label="Confirm New Password"
          name="confirmPassword"
          autoComplete="new-password"
          error={state.fieldErrors?.confirmPassword}
          required
        />
        <FormMessage>{state.error}</FormMessage>
        <SubmitButton pendingLabel="Changing…">Change password</SubmitButton>
      </form>

      {/* Kept inside the phone frame (no portal), like the stop dialog. Only OK closes it. */}
      <Dialog.Root open={Boolean(state.done)}>
        <Dialog.Overlay className="absolute inset-0 z-40 bg-scrim" />
        <Dialog.Content
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
          className="absolute left-1/2 top-1/2 z-50 w-[319px] max-w-[calc(100%-32px)] -translate-x-1/2 -translate-y-1/2 rounded-md bg-primary px-[15px] py-5 focus:outline-hidden"
        >
          <div className="flex flex-col rounded-md bg-surface px-[28px] pb-6 pt-5 text-center">
            <Dialog.Title className="text-h2 text-text">Password changed successfully</Dialog.Title>
            <Dialog.Description className="sr-only">Your new password is saved.</Dialog.Description>
            <button type="button" onClick={() => router.replace(AFTER_SIGN_IN)} className={pillButtonClass("primary", "mt-5 w-full")}>
              OK
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Root>
    </>
  );
}
