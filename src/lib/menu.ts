/** Menu helpers shared by the public site and the admin. Pure, safe for the browser. */

/** The order categories appear on the menu. Anything not listed (a category the owner
 *  adds later) follows, alphabetically. */
export const MENU_CATEGORIES = [
  "Hair Colour",
  "Hair Styling",
  "Hair Treatments",
  "Cuts",
  "Bridal & Make-up",
  "Nails",
  "Hands & Feet",
  "Brows & Lashes",
  "Waxing",
  "Permanent Make-up & Tattoo",
  "Facials & Peels",
  "DermaClear Facials",
  "Harmony XL Pro",
  "Laser Hair Removal",
  "Body Contouring",
  "Massage",
  "Spa Hydrobar",
  "Pensioners' Wednesday",
] as const;

/** One line under a category heading for terms that apply to every treatment in it. */
export const CATEGORY_NOTES: Record<string, string> = {
  "Hair Colour":
    "Colour and bleaching prices are starting prices: the final price depends on length, and extra product is charged accordingly. Blow-wave not included unless stated.",
  "Hair Treatments": "Blow-wave not included in Wella treatments.",
  "Bridal & Make-up": "Make-up trials are Tuesday to Thursday only.",
  Nails: "Gelish dip, acrylic, soft gel and Lola Lee gel.",
  Waxing: "Ladies’ prices. Gents add R100.",
  "Facials & Peels": "Lamelle professional facials and peels, plus microneedling and dermaplaning.",
  "DermaClear Facials":
    "A 3-in-1 deep-cleanse facial. Powerful suction clears and extracts impurities while serums penetrate deep into the skin.",
  "Harmony XL Pro":
    "ClearLift lifts, tightens and rejuvenates with no downtime. ClearSkin treats acne-prone and congested skin.",
  "Laser Hair Removal":
    "Cutera Xeo Nd:YAG laser. Prices are per session, or save with a course of 4 or 6. Gents add R125 per session, R500 on a course of 4, R1,000 on a course of 6.",
  "Spa Hydrobar": "Each package for one, or for two as a couple. Extras are per person, added to a package.",
  "Pensioners' Wednesday": "Every Wednesday, for pensioners.",
};

/** The notes clients see: the defaults above, with the owner's edits (Spa.settings.categoryNotes)
 *  on top. An empty edit hides that category's note. */
export function categoryNotesFromSettings(settings: unknown): Record<string, string> {
  const raw = (settings as { categoryNotes?: unknown } | null)?.categoryNotes;
  const edits = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out: Record<string, string> = { ...CATEGORY_NOTES };
  for (const [k, v] of Object.entries(edits)) if (typeof v === "string") out[k] = v.trim();
  for (const k of Object.keys(out)) if (!out[k]) delete out[k];
  return out;
}

const CATEGORY_RANK = new Map<string, number>(MENU_CATEGORIES.map((c, i) => [c, i]));

export function compareCategories(a: string, b: string) {
  const ra = CATEGORY_RANK.get(a) ?? Number.MAX_SAFE_INTEGER;
  const rb = CATEGORY_RANK.get(b) ?? Number.MAX_SAFE_INTEGER;
  return ra !== rb ? ra - rb : a.localeCompare(b);
}

type Sortable = { category: string; sortOrder?: number | null; name: string };

/** Menu order: category order above, then the salon's own order, then name. */
export function sortMenu<T extends Sortable>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) =>
      compareCategories(a.category, b.category) ||
      (a.sortOrder ?? 0) - (b.sortOrder ?? 0) ||
      a.name.localeCompare(b.name)
  );
}

/** Groups already-sorted rows by category, keeping order. */
export function groupByCategory<T extends { category: string }>(rows: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const r of rows) groups.set(r.category, [...(groups.get(r.category) ?? []), r]);
  return Array.from(groups.entries());
}

const DAY_NAMES = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** True when the treatment can be booked on that date. */
export function bookableOn(days: number[] | null | undefined, date: Date) {
  return !days || days.length === 0 || days.includes(date.getDay());
}

/** "Wednesdays only", "Tue – Thu only", or null when bookable any day. */
export function bookableDaysLabel(days: number[] | null | undefined) {
  if (!days || days.length === 0 || days.length === 7) return null;
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 1) return `${DAY_NAMES[sorted[0]]} only`;
  const consecutive = sorted.every((d, i) => i === 0 || d === sorted[i - 1] + 1);
  if (consecutive && sorted.length > 2) return `${DAY_SHORT[sorted[0]]} – ${DAY_SHORT[sorted.at(-1)!]} only`;
  return `${sorted.map((d) => DAY_SHORT[d]).join(", ")} only`;
}

export { DAY_SHORT };
