import { describe, expect, it } from "vitest";
import { cleanHours, describeHours, salonClock, salonHoursFromSettings, withinHours, DEFAULT_SALON_HOURS, parseHoursText } from "../hours";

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

describe("parseHoursText", () => {
  it("reads the hours the owner typed on the live site", () => {
    expect(parseHoursText("Monday-Thursday 8.30am - 4.30pm\nFriday-Saturday 8.30am -5.00pm")).toEqual({
      mon: { open: "08:30", close: "16:30" },
      tue: { open: "08:30", close: "16:30" },
      wed: { open: "08:30", close: "16:30" },
      thu: { open: "08:30", close: "16:30" },
      fri: { open: "08:30", close: "17:00" },
      sat: { open: "08:30", close: "17:00" },
    });
  });

  it("handles short names, 24h times, lists and closed days", () => {
    expect(parseHoursText("Mon – Fri: 08:00 – 17:00; Sat & Sun 9 to 1; Public holidays closed")).toBeNull();
    expect(parseHoursText("Mon – Fri: 08:00 – 17:00\nSat 9 - 1\nSun closed")).toEqual({
      mon: { open: "08:00", close: "17:00" },
      tue: { open: "08:00", close: "17:00" },
      wed: { open: "08:00", close: "17:00" },
      thu: { open: "08:00", close: "17:00" },
      fri: { open: "08:00", close: "17:00" },
      sat: { open: "09:00", close: "13:00" },
    });
    expect(parseHoursText("Tues, Thurs 10am-2pm")).toEqual({ tue: { open: "10:00", close: "14:00" }, thu: { open: "10:00", close: "14:00" } });
  });

  it("gives up rather than guess", () => {
    expect(parseHoursText("")).toBeNull();
    expect(parseHoursText("By appointment")).toBeNull();
    expect(parseHoursText("Mon-Fri 8-5, Sat 8-1")).toBeNull();
  });
});
