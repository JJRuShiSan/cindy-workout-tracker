/** Result of a login / sign-up server action, shown by the form (useActionState). */
export interface AuthFormState {
  /** Problem with the whole form (wrong password, rate limit…). */
  error?: string;
  /** Problem with one field, keyed by the input's name. */
  fieldErrors?: Partial<Record<"displayName" | "email" | "password" | "confirmPassword", string>>;
  /** What the person typed, so the form can be refilled (never a password). */
  values?: { displayName?: string; email?: string };
  /** The change-password action worked: the form shows its "done" prompt. */
  done?: boolean;
}

export const EMPTY_AUTH_FORM: AuthFormState = {};
