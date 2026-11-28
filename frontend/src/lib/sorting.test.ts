import { describe, expect, it } from "vitest";
import { compareDates, compareNumbers, compareText, emptyToUndefined, sortWithEmptyLast } from "./sorting";

describe("comparators", () => {
  it("sorts text ignoring case", () => {
    expect(["banana", "Apple", "cherry"].sort(compareText)).toEqual(["Apple", "banana", "cherry"]);
  });

  it("sorts money and numbers as values, not text", () => {
    expect([900_000, 10_000_000, 25_000].sort(compareNumbers)).toEqual([25_000, 900_000, 10_000_000]);
  });

  it("sorts dates as dates", () => {
    expect(["2027-01-02", "2026-12-10", "2026-02-01"].sort(compareDates)).toEqual(["2026-02-01", "2026-12-10", "2027-01-02"]);
  });

  it("treats blank values as empty", () => {
    expect(emptyToUndefined("")).toBeUndefined();
    expect(emptyToUndefined("  ")).toBeUndefined();
    expect(emptyToUndefined(null)).toBeUndefined();
    expect(emptyToUndefined(0)).toBe(0);
    expect(emptyToUndefined("x")).toBe("x");
  });
});

describe("sortWithEmptyLast (TBL-2)", () => {
  const rows = [{ v: "2026-12-10" }, { v: null }, { v: "2026-01-01" }, { v: "" }, { v: "2027-03-01" }];

  it("puts empty values last when ascending", () => {
    expect(sortWithEmptyLast(rows, (r) => r.v, compareDates, false).map((r) => r.v)).toEqual([
      "2026-01-01",
      "2026-12-10",
      "2027-03-01",
      null,
      "",
    ]);
  });

  it("puts empty values last when descending too", () => {
    expect(sortWithEmptyLast(rows, (r) => r.v, compareDates, true).map((r) => r.v)).toEqual([
      "2027-03-01",
      "2026-12-10",
      "2026-01-01",
      null,
      "",
    ]);
  });
});
