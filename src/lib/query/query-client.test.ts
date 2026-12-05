import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import { retryDelay, shouldRetry } from "./query-client";

describe("shouldRetry", () => {
  it("retries offline and server errors a few times", () => {
    expect(shouldRetry(0, new ApiError("network_error", "x", 0))).toBe(true);
    expect(shouldRetry(2, new ApiError("internal_error", "x", 500))).toBe(true);
    expect(shouldRetry(3, new ApiError("internal_error", "x", 500))).toBe(false);
  });

  it("never retries a refusal", () => {
    for (const [code, status] of [["invalid_input", 400], ["unauthorized", 401], ["not_found", 404], ["rep_out_of_order", 409], ["time_cap_exceeded", 422]] as const) {
      expect(shouldRetry(0, new ApiError(code, "x", status))).toBe(false);
    }
  });

  it("backs off up to 15 s", () => {
    expect([0, 1, 2, 10].map(retryDelay)).toEqual([1000, 2000, 4000, 15_000]);
  });
});
