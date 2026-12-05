"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { signup } from "@/app/(auth)/actions";
import { TextLink } from "@/components/button";
import { EMPTY_AUTH_FORM } from "@/types/auth";
import { DISPLAY_NAME_MAX, PASSWORD_MIN, signupSchema } from "@/validators/auth.validator";
import { FormMessage, PasswordField, SubmitButton, TextField, useFocusFirstInvalid } from "./form-fields";

export function SignupForm() {
  const [state, action] = useActionState(signup, EMPTY_AUTH_FORM);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, state);

  // A mismatch is caught here before sending, but only when it's the one
  // problem: otherwise the server reports every field error together (and
  // checks the match again). A new object per failed submit, so focus moves
  // back even if the text is the same.
  const [confirmError, setConfirmError] = useState<{ message: string } | null>(null);
  useEffect(() => {
    if (confirmError) formRef.current?.querySelector<HTMLElement>("[name=confirmPassword]")?.focus();
  }, [confirmError]);

  function checkPasswordsMatch(event: FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const confirmPassword = data.get("confirmPassword");
    // Left empty: let the server report it together with any other field errors.
    if (!confirmPassword) return setConfirmError(null);
    const result = signupSchema.safeParse(Object.fromEntries(data));
    const issues = result.error?.issues ?? [];
    const issue = issues.find((i) => i.path[0] === "confirmPassword");
    if (issue && issues.length === 1) {
      event.preventDefault();
      setConfirmError({ message: issue.message });
    } else {
      setConfirmError(null);
    }
  }

  return (
    <form ref={formRef} action={action} onSubmit={checkPasswordsMatch} noValidate className="space-y-5">
      <TextField
        label="What should we call you?"
        note="Optional"
        hint="Shown on your dashboard."
        name="displayName"
        autoComplete="nickname"
        maxLength={DISPLAY_NAME_MAX}
        defaultValue={state.values?.displayName}
        error={state.fieldErrors?.displayName}
      />
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
        required
      />
      <PasswordField
        label="Password"
        note={`At least ${PASSWORD_MIN} characters`}
        name="password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        required
      />
      <PasswordField
        label="Confirm password"
        name="confirmPassword"
        autoComplete="new-password"
        error={confirmError?.message ?? state.fieldErrors?.confirmPassword}
        onChange={() => confirmError && setConfirmError(null)}
        required
      />
      <div className="space-y-4 pt-2">
        <FormMessage>{state.error}</FormMessage>
        <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
      </div>
      <p className="text-center text-[15px] font-light text-night-muted">Video never leaves your phone.</p>
      <p className="-mt-3 text-center text-[15px] font-light text-night-muted">
        Already have an account?{" "}
        <TextLink href="/login" on="night">
          Sign in
        </TextLink>
      </p>
    </form>
  );
}
