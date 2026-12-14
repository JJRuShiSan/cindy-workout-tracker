import { describe, expect, it } from "vitest";
import { detectionMovement, isTestOverride } from "./debug-override";

describe("debug override", () => {
  it("uses the workout's movement and logs reps when debug is off, whatever was picked", () => {
    expect(detectionMovement("push_up", false, "squat")).toBe("push_up");
    expect(isTestOverride(false, "squat")).toBe(false);
  });

  it("uses the workout's movement and logs reps in debug mode with nothing picked", () => {
    expect(detectionMovement("push_up", true, null)).toBe("push_up");
    expect(isTestOverride(true, null)).toBe(false);
  });

  it("uses the picked movement and does not log reps when one is picked in debug mode", () => {
    expect(detectionMovement("push_up", true, "squat")).toBe("squat");
    expect(isTestOverride(true, "squat")).toBe(true);
  });
});
