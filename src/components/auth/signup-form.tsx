"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { signup } from "@/app/(auth)/actions";
import { EMPTY_AUTH_FORM } from "@/types/auth";
import { DISPLAY_NAME_MAX, PASSWORD_MIN } from "@/validators/auth.validator";
import { FormMessage, PasswordField, SubmitButton, TextField, useFocusFirstInvalid } from "./form-fields";

export function SignupForm() {
  const [state, action] = useActionState(signup, EMPTY_AUTH_FORM);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, state);

  return (
    <form ref={formRef} action={action} noValidate className="space-y-5">
      <FormMessage>{state.error}</FormMessage>
      <TextField
        label="Name"
        note="Optional"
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
      <div className="pt-2">
        <SubmitButton pendingLabel="Creating account…">Create account</SubmitButton>
      </div>
      <p className="text-center text-[15px] font-light text-muted">
        Have an account?{" "}
        <Link href="/login" className="font-medium text-accent-text underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </form>
  );
}
