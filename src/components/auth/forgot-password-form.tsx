"use client";

import { useActionState, useRef } from "react";
import { forgotPassword } from "@/app/(auth)/actions";
import { EMPTY_AUTH_FORM } from "@/types/auth";
import { cn } from "@/lib/utils";
import { authCardClass } from "./auth-brand";
import { FormMessage, SubmitButton, TextField, useFocusFirstInvalid } from "./form-fields";

/**
 * Forgot password (Figma): the card is 354 × 329 like the check-your-email
 * card, with the title and the text in the same places. Email label at 162,
 * the 40 px input at 189, SUBMIT at 258 (all measured from the card's top).
 */
export function ForgotPasswordForm() {
  const [state, action] = useActionState(forgotPassword, EMPTY_AUTH_FORM);
  const formRef = useRef<HTMLFormElement>(null);
  useFocusFirstInvalid(formRef, state);

  return (
    <form
      ref={formRef}
      action={action}
      noValidate
      aria-labelledby="forgot-title"
      className={cn(authCardClass, "pb-[26px] pt-[13px] text-text")}
    >
      <h2 id="forgot-title" className="flex min-h-[50px] items-center justify-center text-center text-h1 leading-6">
        Enter Your Email!
      </h2>
      <p className="mx-auto mb-[11px] mt-[11px] flex min-h-[77px] max-w-[301px] items-center justify-center text-center text-body">
        Please enter email address so we can check and let you change your password
      </p>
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
      <FormMessage>{state.error}</FormMessage>
      <SubmitButton pendingLabel="Sending…" className="mt-[29px]">
        Submit
      </SubmitButton>
    </form>
  );
}
