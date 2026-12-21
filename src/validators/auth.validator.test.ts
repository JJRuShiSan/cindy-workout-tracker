import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import { forgotPasswordSchema, resetPasswordSchema, signupSchema } from "./auth.validator";

const valid = { displayName: "", email: "Sam@Example.com ", password: "hunter2hunter2", confirmPassword: "hunter2hunter2" };

/** First message per field, like the actions show them. Sign-up unless another schema is given. */
function errors(input: unknown, schema: ZodType = signupSchema) {
  const result = schema.safeParse(input);
  if (result.success) return {};
  const out: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0]);
    out[key] ??= issue.message;
  }
  return out;
}

describe("signupSchema", () => {
  it("accepts matching passwords and normalises the rest", () => {
    const result = signupSchema.safeParse(valid);
    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({ email: "sam@example.com", displayName: undefined });
  });

  it("asks for the confirmation when it's empty", () => {
    expect(errors({ ...valid, confirmPassword: "" })).toEqual({ confirmPassword: "Confirm your password" });
  });

  it("says when the passwords don't match", () => {
    expect(errors({ ...valid, confirmPassword: "hunter2hunter3" })).toEqual({ confirmPassword: "Passwords don't match" });
  });

  it("reports a mismatch alongside other field errors on the same submit", () => {
    expect(errors({ ...valid, email: "", confirmPassword: "nope" })).toEqual({
      email: "Enter your email",
      confirmPassword: "Passwords don't match",
    });
  });

  it("rejects a missing confirmation field", () => {
    const { confirmPassword: _omit, ...rest } = valid;
    expect(signupSchema.safeParse(rest).success).toBe(false);
  });
});

describe("forgotPasswordSchema", () => {
  it("trims and lowercases the email", () => {
    expect(forgotPasswordSchema.parse({ email: " Sam@Example.com " })).toEqual({ email: "sam@example.com" });
  });

  it("asks for an email, and a valid one", () => {
    expect(errors({ email: "" }, forgotPasswordSchema)).toEqual({ email: "Enter your email" });
    expect(errors({ email: "nope" }, forgotPasswordSchema)).toEqual({ email: "Enter a valid email address" });
  });
});

describe("resetPasswordSchema", () => {
  const ok = { password: "hunter2hunter2", confirmPassword: "hunter2hunter2" };

  it("accepts matching passwords", () => {
    expect(resetPasswordSchema.safeParse(ok).success).toBe(true);
  });

  it("applies the same length rules as sign-up", () => {
    expect(errors({ password: "short", confirmPassword: "short" }, resetPasswordSchema)).toEqual({
      password: "Use at least 8 characters",
    });
  });

  it("says when the passwords don't match", () => {
    expect(errors({ ...ok, confirmPassword: "hunter2hunter3" }, resetPasswordSchema)).toEqual({
      confirmPassword: "Passwords don't match",
    });
  });
});
