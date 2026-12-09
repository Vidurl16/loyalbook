import { describe, expect, it } from "vitest";
import { canClaimSalonAccount, phoneKey } from "@/lib/claim";

const salonMade = { role: "client", passwordHash: null, phone: "082 123 4567", _count: { accounts: 0 } };

describe("claiming an account the salon created", () => {
  it("matches local and international forms of a number", () => {
    expect(phoneKey("082 123 4567")).toBe(phoneKey("+27 82 123 4567"));
    expect(phoneKey("123")).toBeNull();
  });

  it("needs the same phone number", () => {
    expect(canClaimSalonAccount(salonMade, "+27821234567")).toBe(true);
    expect(canClaimSalonAccount(salonMade, "0829999999")).toBe(false);
    expect(canClaimSalonAccount(salonMade, "")).toBe(false);
    expect(canClaimSalonAccount(salonMade, undefined)).toBe(false);
  });

  it("never takes over an account someone already uses", () => {
    expect(canClaimSalonAccount({ ...salonMade, passwordHash: "x" }, "0821234567")).toBe(false);
    expect(canClaimSalonAccount({ ...salonMade, _count: { accounts: 1 } }, "0821234567")).toBe(false);
    expect(canClaimSalonAccount({ ...salonMade, role: "staff" }, "0821234567")).toBe(false);
    expect(canClaimSalonAccount({ ...salonMade, phone: null }, "0821234567")).toBe(false);
  });
});
