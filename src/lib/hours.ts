/** Opening hours, shared by the booking page (browser) and the booking API (server). Pure. */

export const WEEKDAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
export type WeekdayKey = (typeof WEEKDAY_KEYS)[number];
export type DayHours = { open: string; close: string };
export type WorkingHours = Partial<Record<WeekdayKey, DayHours | null | undefined>>;

export const SALON_TIMEZONE = "Africa/Johannesburg";

/** Used until the owner sets the salon's own hours in Settings. */
export const DEFAULT_SALON_HOURS: WorkingHours = {
  mon: { open: "08:00", close: "17:00" },
  tue: { open: "08:00", close: "17:00" },
  wed: { open: "08:00", close: "17:00" },
  thu: { open: "08:00", close: "17:00" },
  fri: { open: "08:00", close: "17:00" },
  sat: { open: "08:00", close: "13:00" },
};

/** The salon's booking hours from Spa.settings, falling back to the defaults. */
export function salonHoursFromSettings(settings: unknown): WorkingHours {
  const raw = (settings as { bookingHours?: unknown } | null)?.bookingHours;
  return raw ? cleanHours(raw) : DEFAULT_SALON_HOURS;
}

export function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

/** Weekday (0 = Sunday) and minutes past midnight of an instant, in the salon's timezone. */
export function salonClock(at: Date, timeZone = SALON_TIMEZONE) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { weekday, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

/** True when [start, end) falls inside that day's opening hours, in the salon's timezone. */
export function withinHours(hours: WorkingHours | null | undefined, start: Date, end: Date, timeZone = SALON_TIMEZONE) {
  const s = salonClock(start, timeZone);
  const day = hours?.[WEEKDAY_KEYS[s.weekday]];
  if (!day?.open || !day?.close) return false;
  const durationMins = Math.round((end.getTime() - start.getTime()) / 60000);
  return s.minutes >= toMinutes(day.open) && s.minutes + durationMins <= toMinutes(day.close);
}

export function isOpenOn(hours: WorkingHours | null | undefined, date: Date) {
  const day = hours?.[WEEKDAY_KEYS[date.getDay()]];
  return !!(day?.open && day?.close);
}

/** Validates and cleans owner-entered hours: drops closed days and malformed times. */
export function cleanHours(raw: unknown): WorkingHours {
  const out: WorkingHours = {};
  if (!raw || typeof raw !== "object") return out;
  for (const key of WEEKDAY_KEYS) {
    const d = (raw as Record<string, unknown>)[key] as Partial<DayHours> | null | undefined;
    if (!d || typeof d.open !== "string" || typeof d.close !== "string") continue;
    if (!/^\d{2}:\d{2}$/.test(d.open) || !/^\d{2}:\d{2}$/.test(d.close)) continue;
    if (toMinutes(d.close) <= toMinutes(d.open)) continue;
    out[key] = { open: d.open, close: d.close };
  }
  return out;
}

const LABEL: Record<WeekdayKey, string> = { sun: "Sun", mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat" };
const DISPLAY_ORDER: WeekdayKey[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

/** "Mon – Fri  08:00 – 17:00\nSat  08:00 – 13:00\nSun  Closed": runs of equal days collapsed. */
export function describeHours(hours: WorkingHours | null | undefined) {
  const lines: string[] = [];
  let i = 0;
  while (i < DISPLAY_ORDER.length) {
    const d = hours?.[DISPLAY_ORDER[i]];
    const sig = d ? `${d.open} – ${d.close}` : "Closed";
    let j = i;
    while (j + 1 < DISPLAY_ORDER.length) {
      const n = hours?.[DISPLAY_ORDER[j + 1]];
      if ((n ? `${n.open} – ${n.close}` : "Closed") !== sig) break;
      j++;
    }
    const days = i === j ? LABEL[DISPLAY_ORDER[i]] : `${LABEL[DISPLAY_ORDER[i]]} – ${LABEL[DISPLAY_ORDER[j]]}`;
    lines.push(`${days}  ${sig}`);
    i = j + 1;
  }
  return lines.join("\n");
}
