"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { login } from "@/app/(auth)/actions";
import { EMPTY_AUTH_FORM } from "@/types/auth";
import { FormMessage, PasswordField, SubmitButton, TextField, useFocusFirstInvalid } from "./form-fields";

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action] = useActionState(login, EMPTY_AUTH_FORM);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, state);

  return (
    <form ref={formRef} action={action} noValidate className="space-y-5">
      <FormMessage>{state === EMPTY_AUTH_FORM ? notice : state.error}</FormMessage>
      {next && <input type="hidden" name="next" value={next} />}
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
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        required
      />
      <div className="pt-2">
        <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
      </div>
      <p className="text-center text-[15px] font-light text-muted">
        New here?{" "}
        <Link href="/signup" className="font-medium text-accent-text underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </form>
  );
}
