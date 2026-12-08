import { describe, it, expect } from "vitest";
import { formatFromPrice, formatPrice } from "../format";

describe("formatPrice", () => {
  it("shows a normal price in rand", () => {
    expect(formatPrice(550)).toBe("R550");
  });
  it("never shows R0 for consultation-priced treatments", () => {
    expect(formatPrice(0)).toBe("Price on request");
    expect(formatPrice(undefined)).toBe("Price on request");
  });
});

describe("formatFromPrice", () => {
  it("ignores price-on-request treatments when finding the cheapest", () => {
    expect(formatFromPrice([0, 600])).toBe("from R600");
  });
  it("says so when a whole category is on request", () => {
    expect(formatFromPrice([0, 0])).toBe("price on request");
  });
});
