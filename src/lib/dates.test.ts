import { describe, expect, it } from "vitest";
import { formatDay, formatShortDate } from "./dates";

// Local times, so the tests pass in any time zone.
const now = new Date(2026, 11, 5, 9, 30);

describe("formatDay", () => {
  it("says Today for any time earlier today", () => {
    expect(formatDay(new Date(2026, 11, 5, 0, 5), now)).toBe("Today");
  });

  it("says Yesterday for any time on the day before", () => {
    expect(formatDay(new Date(2026, 11, 4, 23, 59), now)).toBe("Yesterday");
  });

  it("gives a short date for older days, without the year this year", () => {
    expect(formatDay(new Date(2026, 11, 3, 18, 0), now, "en-GB")).toBe("Thu 3 Dec");
  });

  it("adds the year for other years", () => {
    expect(formatDay(new Date(2025, 10, 22, 18, 0), now, "en-GB")).toContain("2025");
  });
});

describe("formatShortDate", () => {
  const now = new Date(2026, 11, 10, 12);
  it("shows the weekday this year", () => expect(formatShortDate(new Date(2026, 11, 6, 0, 50), now, "en-US")).toBe("Sun, Dec 6"));
  it("shows the year instead of the weekday for other years", () =>
    expect(formatShortDate(new Date(2025, 11, 6, 0, 50), now, "en-US")).toBe("Dec 6, 2025"));
});
