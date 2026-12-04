import { describe, expect, it } from "vitest";
import {
  centsToInputString,
  formatCents,
  parseToCents,
  splitCentsByWeights,
} from "../src/core/money.ts";

describe("parseToCents", () => {
  it("parses whole numbers, decimals, and comma decimals cleanly", () => {
    expect(parseToCents("10")).toBe(1000);
    expect(parseToCents("19.99")).toBe(1999);
    expect(parseToCents("12,5")).toBe(1250);
    expect(parseToCents("0.01")).toBe(1);
    expect(parseToCents(".75")).toBe(75);
  });

  it("rejects zero by default, negative values, and >2 decimals", () => {
    expect(() => parseToCents("")).toThrow();
    expect(() => parseToCents("0")).toThrow();
    expect(parseToCents("0.00", { allowZero: true })).toBe(0);
    expect(() => parseToCents("-5.00")).toThrow();
    expect(() => parseToCents("12.345")).toThrow();
    expect(() => parseToCents("1,200.50")).toThrow();
  });
});

describe("formatCents & centsToInputString", () => {
  it("formats signed and unsigned amounts properly", () => {
    expect(formatCents(1250, "$")).toBe("$12.50");
    expect(formatCents(-1250, "€")).toBe("-€12.50");
    expect(formatCents(1250, "£", { signed: true })).toBe("+£12.50");
    expect(formatCents(0, "$", { signed: true })).toBe("$0.00");
    expect(formatCents(123456, "$")).toBe("$1,234.56");
    expect(centsToInputString(5)).toBe("0.05");
  });
});

describe("splitCentsByWeights", () => {
  it("distributes remainders deterministically so sum always matches totalCents", () => {
    expect(splitCentsByWeights(1000, [1, 1, 1])).toEqual([334, 333, 333]);
    expect(splitCentsByWeights(100, [1, 2, 3])).toEqual([17, 33, 50]);

    for (let total = 0; total <= 50; total += 1) {
      const shares = splitCentsByWeights(total, [1, 1, 1, 1, 1, 1, 1]);
      expect(shares.reduce((a, b) => a + b, 0)).toBe(total);
      expect(Math.max(...shares) - Math.min(...shares)).toBeLessThanOrEqual(1);
    }
  });
});
