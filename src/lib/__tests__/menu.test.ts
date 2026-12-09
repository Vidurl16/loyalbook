import { describe, expect, it } from "vitest";
import { MENU_CATEGORIES, categoryNotesFromSettings, bookableDaysLabel, bookableOn, sortMenu } from "../menu";
import { VIVACIOUS_MENU } from "../../../prisma/data/vivacious-menu";
import { mergeSlots } from "../../components/booking/TimeStep";

describe("menu helpers", () => {
  it("orders categories as on the price list, unknown ones last", () => {
    const rows = [
      { category: "Zebra", name: "a" },
      { category: "Massage", name: "b" },
      { category: "Hair Colour", name: "c", sortOrder: 1 },
      { category: "Hair Colour", name: "d", sortOrder: 0 },
    ];
    expect(sortMenu(rows).map((r) => r.name)).toEqual(["d", "c", "b", "a"]);
  });

  it("labels day-restricted treatments", () => {
    expect(bookableDaysLabel([])).toBeNull();
    expect(bookableDaysLabel([3])).toBe("Wednesdays only");
    expect(bookableDaysLabel([2, 3, 4])).toBe("Tue – Thu only");
    expect(bookableDaysLabel([1, 5])).toBe("Mon, Fri only");
    expect(bookableOn([3], new Date(2026, 11, 9))).toBe(true); // a Wednesday
    expect(bookableOn([3], new Date(2026, 11, 10))).toBe(false);
  });
});

describe("the Viv-a-cious price list", () => {
  it("has unique names, real categories and sane numbers", () => {
    const names = VIVACIOUS_MENU.map((i) => `${i.category}/${i.name}`);
    expect(new Set(names).size).toBe(names.length);
    for (const i of VIVACIOUS_MENU) {
      expect(MENU_CATEGORIES).toContain(i.category);
      expect(i.durationMins).toBeGreaterThanOrEqual(10);
      expect(i.price).toBeGreaterThanOrEqual(0);
    }
    expect(new Set(VIVACIOUS_MENU.map((i) => i.category)).size).toBe(MENU_CATEGORIES.length);
  });

  it("uses the Cutera laser list, not the retired Soprano packages", () => {
    const laser = VIVACIOUS_MENU.filter((i) => i.category === "Laser Hair Removal");
    expect(laser).toHaveLength(24);
    expect(laser.find((i) => i.name === "Full Leg")).toMatchObject({ price: 1920 });
    expect(laser.find((i) => i.name === "Full Leg")?.description).toContain("course of 6 R10");
    expect(VIVACIOUS_MENU.some((i) => /soprano/i.test(`${i.name} ${i.description ?? ""}`))).toBe(false);
  });

  it("keeps the specials to their days", () => {
    const pensioners = VIVACIOUS_MENU.filter((i) => i.category === "Pensioners' Wednesday");
    expect(pensioners.every((i) => i.bookableDays?.join() === "3")).toBe(true);
    expect(VIVACIOUS_MENU.find((i) => i.name === "Make-up Trial")?.bookableDays).toEqual([2, 3, 4]);
  });
});

describe("any-therapist slots", () => {
  it("offers a time if at least one therapist is free then", () => {
    const monday = new Date(2026, 10, 2);
    const early = new Date(2026, 10, 1, 8);
    const a = { workingHours: { mon: { open: "09:00", close: "11:00" } }, booked: [{ startAt: new Date(2026, 10, 2, 9), endAt: new Date(2026, 10, 2, 10) }] };
    const b = { workingHours: { mon: { open: "10:00", close: "12:00" } }, booked: [] };
    const hours = mergeSlots(monday, [a, b], 60, early).map((s) => new Date(s).getHours() + new Date(s).getMinutes() / 60);
    expect(hours).toEqual([10, 10.5, 11]);
  });
});

describe("category notes", () => {
  it("uses the owner's edits over the defaults, and an empty edit hides a note", () => {
    const notes = categoryNotesFromSettings({ categoryNotes: { Waxing: "Gents add R120.", Nails: "  ", "New Category": "Hello" } });
    expect(notes.Waxing).toBe("Gents add R120.");
    expect(notes.Nails).toBeUndefined();
    expect(notes["New Category"]).toBe("Hello");
    expect(notes["Laser Hair Removal"]).toMatch(/Cutera/);
    expect(categoryNotesFromSettings(null)["Laser Hair Removal"]).toMatch(/Cutera/);
  });
});
