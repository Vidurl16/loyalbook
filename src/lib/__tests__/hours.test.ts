import { describe, expect, it } from "vitest";
import { cleanHours, describeHours, salonClock, salonHoursFromSettings, withinHours, DEFAULT_SALON_HOURS } from "../hours";

describe("salon hours", () => {
  it("reads the clock in Johannesburg time regardless of the server's zone", () => {
    // 08:00 UTC on a Wednesday is 10:00 in Durban.
    expect(salonClock(new Date("2026-12-09T08:00:00Z"))).toEqual({ weekday: 3, minutes: 600 });
  });

  it("checks a whole treatment fits inside the day's hours", () => {
    const hours = { wed: { open: "08:00", close: "17:00" } };
    const at = (iso: string) => new Date(iso);
    expect(withinHours(hours, at("2026-12-09T13:00:00Z"), at("2026-12-09T15:00:00Z"))).toBe(true); // 15:00–17:00
    expect(withinHours(hours, at("2026-12-09T13:30:00Z"), at("2026-12-09T15:30:00Z"))).toBe(false); // runs past close
    expect(withinHours(hours, at("2026-12-10T08:00:00Z"), at("2026-12-10T09:00:00Z"))).toBe(false); // Thursday: closed
  });

  it("cleans owner input and falls back to defaults when nothing is set", () => {
    expect(cleanHours({ mon: { open: "09:00", close: "08:00" }, tue: { open: "9", close: "17:00" }, wed: { open: "09:00", close: "17:00" }, thu: null })).toEqual({
      wed: { open: "09:00", close: "17:00" },
    });
    expect(salonHoursFromSettings({})).toBe(DEFAULT_SALON_HOURS);
    expect(salonHoursFromSettings({ bookingHours: {} })).toEqual({});
  });

  it("describes hours with runs of equal days collapsed", () => {
    expect(describeHours(DEFAULT_SALON_HOURS)).toBe("Mon – Fri  08:00 – 17:00\nSat  08:00 – 13:00\nSun  Closed");
  });
});
