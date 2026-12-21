"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { login } from "@/app/(auth)/actions";
import { EMPTY_AUTH_FORM } from "@/types/auth";
import { authCardClass } from "./auth-brand";
import { Turnstile } from "./turnstile";
import { FormMessage, PasswordField, SubmitButton, SwitchLine, TextField, useFocusFirstInvalid } from "./form-fields";

/** Sign in (docs/design/login.png): Email, Password, SIGN IN, Forgot Password?, then the sign-up line. */
export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action] = useActionState(login, EMPTY_AUTH_FORM);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, state);

  return (
    <>
      <form ref={formRef} action={action} noValidate aria-label="Sign in" className={authCardClass}>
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
        <Turnstile resetKey={state} />
        <FormMessage>{state === EMPTY_AUTH_FORM ? notice : state.error}</FormMessage>
        <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
        {/* Figma: 24 px line, centred, accent and underlined, 21 px under the button. */}
        <Link
          href="/forgot-password"
          className="mx-auto mt-[21px] block w-fit rounded-md text-center text-body text-accent underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Forgot Password?
        </Link>
      </form>
      <SwitchLine question="Don’t have an account?" href="/signup" link="Sign Up" />
    </>
  );
}
