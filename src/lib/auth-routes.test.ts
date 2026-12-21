import { describe, expect, it } from "vitest";
import { isGuestOnlyPath, isProtectedPath, safeNextPath } from "./auth-routes";

describe("isProtectedPath", () => {
  it("protects the account pages and their children", () => {
    for (const p of ["/start", "/dashboard", "/history", "/account", "/workouts/abc/live", "/workouts", "/reset-password"]) {
      expect(isProtectedPath(p), p).toBe(true);
    }
  });

  it("leaves public pages and look-alikes open", () => {
    for (const p of ["/", "/login", "/signup", "/api/workouts", "/dashboards", "/startup", "/models/x.task"]) {
      expect(isProtectedPath(p), p).toBe(false);
    }
  });
});

describe("isGuestOnlyPath", () => {
  it("covers login, signup and forgot password, including their follow-up screens", () => {
    expect(isGuestOnlyPath("/login")).toBe(true);
    expect(isGuestOnlyPath("/signup")).toBe(true);
    expect(isGuestOnlyPath("/signup/confirm")).toBe(true);
    expect(isGuestOnlyPath("/forgot-password")).toBe(true);
    expect(isGuestOnlyPath("/forgot-password/sent")).toBe(true);
    expect(isGuestOnlyPath("/reset-password")).toBe(false);
    expect(isGuestOnlyPath("/loginx")).toBe(false);
    expect(isGuestOnlyPath("/dashboard")).toBe(false);
  });

  it("covers the landing page as an exact match only", () => {
    expect(isGuestOnlyPath("/")).toBe(true);
    for (const p of ["/practice", "/dashboard", "/history", "/api/workouts", "/models/x.task", "/workouts/abc/live", "//"]) {
      expect(isGuestOnlyPath(p), p).toBe(false);
    }
  });
});

describe("safeNextPath", () => {
  it("keeps same-site paths with their query", () => {
    expect(safeNextPath("/history")).toBe("/history");
    expect(safeNextPath("/workouts/1/summary?from=live")).toBe("/workouts/1/summary?from=live");
  });

  it("falls back for missing or off-site targets", () => {
    for (const raw of [null, undefined, "", "dashboard", "https://evil.com", "//evil.com", "/\\evil.com", "/\\/evil.com", "javascript:alert(1)", "/..//evil.com", "/.//evil.com", "/a/..//evil.com", "/%2e%2e//evil.com", "/..\\/evil.com"]) {
      expect(safeNextPath(raw), String(raw)).toBe("/dashboard");
    }
  });

  it("uses the given fallback", () => {
    expect(safeNextPath("//evil.com", "/login")).toBe("/login");
  });
});
