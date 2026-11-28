import { describe, it, expect } from "vitest";
import { pointsEarnedFor, pointsToRand } from "../points";

const cfg = { pointsPerUnit: 10, currencyUnitAmount: 100, redemptionRate: 100, redemptionValue: 10 };

describe("pointsEarnedFor", () => {
  it("earns per whole unit spent", () => {
    expect(pointsEarnedFor(510, cfg)).toBe(51);
    expect(pointsEarnedFor(99, { pointsPerUnit: 1, currencyUnitAmount: 100 })).toBe(0);
  });
  it("earns nothing for free or price-on-request treatments", () => {
    expect(pointsEarnedFor(0, cfg)).toBe(0);
  });
  it("guards against a zero unit", () => {
    expect(pointsEarnedFor(500, { pointsPerUnit: 10, currencyUnitAmount: 0 })).toBe(0);
  });
});

describe("pointsToRand", () => {
  it("values points by the redemption settings only", () => {
    expect(pointsToRand(500, cfg)).toBe(50);
  });
  it("is unaffected by the earning unit", () => {
    // Regression: redemption used to borrow currencyUnitAmount, so changing the
    // earning rate silently changed every voucher's value.
    const changedEarning = { ...cfg, currencyUnitAmount: 10, pointsPerUnit: 1 };
    expect(pointsToRand(500, changedEarning)).toBe(pointsToRand(500, cfg));
  });
  it("returns 0 for empty or invalid input", () => {
    expect(pointsToRand(0, cfg)).toBe(0);
    expect(pointsToRand(500, { redemptionRate: 0, redemptionValue: 10 })).toBe(0);
  });
});
