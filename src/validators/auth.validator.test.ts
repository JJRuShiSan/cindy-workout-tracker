import { describe, expect, it } from "vitest";
import { signupConfirmParamsSchema, signupSchema } from "./auth.validator";

const valid = { displayName: "", email: "Sam@Example.com ", password: "hunter2hunter2", confirmPassword: "hunter2hunter2" };

/** First message per field, like the sign-up action shows them. */
function errors(input: unknown) {
  const result = signupSchema.safeParse(input);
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

describe("signupConfirmParamsSchema", () => {
  it("keeps a valid email", () => {
    expect(signupConfirmParamsSchema.parse({ email: "sam@example.com" }).email).toBe("sam@example.com");
  });

  it("drops a missing, malformed or repeated email", () => {
    for (const email of [undefined, "", "not-an-email", "<script>@x", ["a@b.co", "c@d.co"]]) {
      expect(signupConfirmParamsSchema.parse({ email }).email, String(email)).toBeUndefined();
    }
  });
});
