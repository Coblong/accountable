import { describe, expect, it } from "vitest";
import { formatMoney, formatMoneyShort, parsePoundsToPence, penceToPoundsInput } from "./money";

describe("formatMoney", () => {
  it("shows pounds with commas and no pence when there are none", () => {
    expect(formatMoney(1_250_000)).toBe("£12,500");
    expect(formatMoney(0)).toBe("£0");
  });

  it("shows pence when there are any", () => {
    expect(formatMoney(1_250_050)).toBe("£12,500.50");
    expect(formatMoney(1)).toBe("£0.01");
  });
});

describe("formatMoneyShort", () => {
  it("shortens thousands to one decimal place", () => {
    expect(formatMoneyShort(14_820_000)).toBe("£148.2k");
    expect(formatMoneyShort(7_500_000)).toBe("£75k");
    expect(formatMoneyShort(1_500_000)).toBe("£15k");
    expect(formatMoneyShort(785_000)).toBe("£7.9k");
  });

  it("shortens millions and leaves small values whole", () => {
    expect(formatMoneyShort(123_000_000)).toBe("£1.2m");
    expect(formatMoneyShort(50_000)).toBe("£500");
    expect(formatMoneyShort(0)).toBe("£0");
  });
});

describe("parsePoundsToPence", () => {
  it("parses pounds with commas and up to two decimal places", () => {
    expect(parsePoundsToPence("12,500")).toBe(1_250_000);
    expect(parsePoundsToPence("12500.5")).toBe(1_250_050);
    expect(parsePoundsToPence("12500.55")).toBe(1_250_055);
    expect(parsePoundsToPence("0.01")).toBe(1);
    expect(parsePoundsToPence("£ 3,000")).toBe(300_000);
    expect(parsePoundsToPence(" 0 ")).toBe(0);
  });

  it("refuses values that aren't money", () => {
    expect(parsePoundsToPence("")).toBeNull();
    expect(parsePoundsToPence("abc")).toBeNull();
    expect(parsePoundsToPence("12.345")).toBeNull();
    expect(parsePoundsToPence("-5")).toBeNull();
    expect(parsePoundsToPence("1.2.3")).toBeNull();
    expect(parsePoundsToPence("12,50,0")).toBeNull();
  });

  it("never uses floating point, so large values stay exact", () => {
    expect(parsePoundsToPence("90071992547409.91")).toBe(9_007_199_254_740_991);
  });
});

describe("penceToPoundsInput", () => {
  it("gives the text a form field starts with", () => {
    expect(penceToPoundsInput(1_250_000)).toBe("12500");
    expect(penceToPoundsInput(1_250_050)).toBe("12500.50");
  });
});
