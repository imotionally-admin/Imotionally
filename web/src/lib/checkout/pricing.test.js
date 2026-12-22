import { describe, expect, it } from "vitest";
import { calculateCheckoutTotals } from "./pricing";

const config = {
  shippingFlatPaise: 5000,
  freeShippingThresholdPaise: 200000,
  gstRateBasisPoints: 1800,
  gstMode: "exclusive",
  gstTaxShipping: false,
};

describe("calculateCheckoutTotals", () => {
  it("calculates exclusive GST and configured shipping", () => {
    expect(calculateCheckoutTotals(100000, config)).toEqual({
      bookTotalPaise: 100000,
      shippingPaise: 5000,
      taxPaise: 18000,
      totalPaise: 123000,
    });
  });

  it("applies free shipping at the configured threshold", () => {
    expect(calculateCheckoutTotals(200000, config)).toEqual({
      bookTotalPaise: 200000,
      shippingPaise: 0,
      taxPaise: 36000,
      totalPaise: 236000,
    });
  });

  it("extracts inclusive tax without adding it to the payable total", () => {
    expect(
      calculateCheckoutTotals(118000, {
        ...config,
        gstMode: "inclusive",
        gstTaxShipping: true,
        freeShippingThresholdPaise: 200000,
      }),
    ).toEqual({
      bookTotalPaise: 118000,
      shippingPaise: 5000,
      taxPaise: 18762,
      totalPaise: 123000,
    });
  });

  it("rejects fractional paise input", () => {
    expect(() => calculateCheckoutTotals(1000.5, config)).toThrow(RangeError);
  });
});
