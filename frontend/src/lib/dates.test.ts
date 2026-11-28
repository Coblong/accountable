import { describe, expect, it } from "vitest";
import { addDays, followUpState, formatDate, inMonthOf, isLate, sidebarDate, timelineDate } from "./dates";

const TODAY = "2026-11-27";

describe("formatDate", () => {
  it("leaves the year out in the current year", () => {
    expect(formatDate("2026-11-27", TODAY)).toBe("27 Nov");
    expect(formatDate("2026-01-05", TODAY)).toBe("5 Jan");
  });

  it("shows the year otherwise", () => {
    expect(formatDate("2025-11-27", TODAY)).toBe("27 Nov 2025");
    expect(formatDate("2027-02-01", TODAY)).toBe("1 Feb 2027");
  });

  it("is empty for no date", () => {
    expect(formatDate(null, TODAY)).toBe("");
  });
});

describe("timelineDate", () => {
  it("says Today and Yesterday", () => {
    expect(timelineDate("2026-11-27", TODAY)).toBe("Today");
    expect(timelineDate("2026-11-26", TODAY)).toBe("Yesterday");
    expect(timelineDate("2026-11-25", TODAY)).toBe("25 Nov");
  });

  it("handles month and year edges", () => {
    expect(timelineDate("2025-12-31", "2026-01-01")).toBe("Yesterday");
    expect(timelineDate("2026-02-28", "2026-03-01")).toBe("Yesterday");
  });
});

describe("isLate", () => {
  const deal = (stage: string, close_date: string | null) => ({ stage, close_date }) as never;

  it("is late when open with a close date before today (STG-7)", () => {
    expect(isLate(deal("proposal", "2026-11-26"), TODAY)).toBe(true);
  });

  it("is never late due today, with no date, or when Won or Lost", () => {
    expect(isLate(deal("proposal", TODAY), TODAY)).toBe(false);
    expect(isLate(deal("new", null), TODAY)).toBe(false);
    expect(isLate(deal("won", "2026-01-01"), TODAY)).toBe(false);
    expect(isLate(deal("lost", "2026-01-01"), TODAY)).toBe(false);
  });
});

describe("followUpState", () => {
  const act = (follow_up_on: string | null, follow_up_done = false) => ({ follow_up_on, follow_up_done });

  it("splits overdue, upcoming and later on the edges (ACT-4)", () => {
    expect(followUpState(act("2026-11-26"), TODAY)).toBe("overdue");
    expect(followUpState(act(TODAY), TODAY)).toBe("upcoming");
    expect(followUpState(act("2026-12-04"), TODAY)).toBe("upcoming"); // 7 days ahead
    expect(followUpState(act("2026-12-05"), TODAY)).toBe("later"); // 8 days ahead
  });

  it("has no state when done or with no date", () => {
    expect(followUpState(act("2026-11-20", true), TODAY)).toBeNull();
    expect(followUpState(act(null), TODAY)).toBeNull();
  });
});

describe("helpers", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
  });

  it("knows whether a date is in today's month", () => {
    expect(inMonthOf("2026-11-01", TODAY)).toBe(true);
    expect(inMonthOf("2026-11-30", TODAY)).toBe(true);
    expect(inMonthOf("2026-12-01", TODAY)).toBe(false);
    expect(inMonthOf("2025-11-15", TODAY)).toBe(false);
    expect(inMonthOf(null, TODAY)).toBe(false);
  });

  it("writes the sidebar's date", () => {
    expect(sidebarDate(TODAY)).toBe("Fri 27 Nov 2026");
    expect(sidebarDate("2027-01-04")).toBe("Mon 4 Jan 2027");
  });
});
