import { describe, expect, it } from "vitest";
import { getSafeRedirect } from "./redirect";

describe("getSafeRedirect", () => {
  it("allows same-origin application paths", () => {
    expect(getSafeRedirect("/account/orders")).toBe("/account/orders");
  });

  it("rejects external and malformed redirects", () => {
    expect(getSafeRedirect("https://example.com")).toBe("/account");
    expect(getSafeRedirect("//example.com")).toBe("/account");
    expect(getSafeRedirect("/\\example.com")).toBe("/account");
  });
});
