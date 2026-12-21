"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { signup } from "@/app/(auth)/actions";
import { EMPTY_AUTH_FORM } from "@/types/auth";
import { signupSchema } from "@/validators/auth.validator";
import { authCardClass } from "./auth-brand";
import { Turnstile } from "./turnstile";
import { FormMessage, PasswordField, SubmitButton, SwitchLine, TextField, useFocusFirstInvalid } from "./form-fields";

/**
 * Sign up (docs/design/signup.png): Email, Password, Confirm Password, SIGN UP.
 * No name field: the name is set later on Profile.
 */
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
    <>
      <form ref={formRef} action={action} onSubmit={checkPasswordsMatch} noValidate aria-label="Sign up" className={authCardClass}>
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
          name="password"
          autoComplete="new-password"
          error={state.fieldErrors?.password}
          required
        />
        <PasswordField
          label="Confirm Password"
          name="confirmPassword"
          autoComplete="new-password"
          error={confirmError?.message ?? state.fieldErrors?.confirmPassword}
          onChange={() => confirmError && setConfirmError(null)}
          required
        />
        <Turnstile resetKey={state} />
        <FormMessage>{state.error}</FormMessage>
        <SubmitButton pendingLabel="Signing up…">Sign up</SubmitButton>
      </form>
      <SwitchLine question="Already have an account?" href="/login" link="Sign In" />
    </>
  );
}
