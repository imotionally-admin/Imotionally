import { describe, expect, it } from "vitest";
import { formatPrice } from "./formatPrice";

describe("formatPrice", () => {
  it("omits paise for whole-rupee prices", () => {
    expect(formatPrice(120000)).toBe("₹1,200");
  });

  it("preserves paise for fractional-rupee prices", () => {
    expect(formatPrice(99990)).toBe("₹999.90");
  });

  it("rejects non-integer paise values", () => {
    expect(() => formatPrice(1000.5)).toThrow(TypeError);
  });
});
