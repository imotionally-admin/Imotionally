import { describe, expect, it } from "vitest";
import {
  calculateCartPricing,
  calculateLinePricing,
} from "./pricing";

describe("calculateLinePricing", () => {
  it.each([
    [1, 0],
    [9, 0],
    [10, 99900],
    [11, 99900],
    [20, 199800],
    [30, 299700],
  ])("applies 10% only to full bundles at quantity %i", (quantity, discount) => {
    expect(calculateLinePricing(99900, quantity).discountPaise).toBe(discount);
  });

  it("rejects quantities outside the configured limit", () => {
    expect(() => calculateLinePricing(99900, 0)).toThrow(RangeError);
    expect(() => calculateLinePricing(99900, 101)).toThrow(RangeError);
  });

  it("rejects non-integer paise amounts", () => {
    expect(() => calculateLinePricing(999.5, 1)).toThrow(RangeError);
  });
});

describe("calculateCartPricing", () => {
  it("totals multiple formats without applying partial-bundle discounts", () => {
    const result = calculateCartPricing(
      [
        { lineId: "a", quantity: 10 },
        { lineId: "b", quantity: 9 },
      ],
      (line) => (line.lineId === "a" ? 99900 : 120000),
    );

    expect(result.subtotalPaise).toBe(2079000);
    expect(result.discountPaise).toBe(99900);
    expect(result.totalPaise).toBe(1979100);
  });
});
