"use client";

import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { formatDuration, formatLongDay, formatTime } from "@/lib/format";
import { WEEKDAY_KEYS, isOpenOn, toMinutes, type WorkingHours } from "@/lib/hours";
import { bookableDaysLabel, bookableOn } from "@/lib/menu";
import { Skeleton } from "@/components/ui/Skeleton";
import { BackButton, StepHeading } from "./StepHeading";

const SLOT_STEP_MINS = 30;
const DAYS_AHEAD = 28;

type Booked = { startAt: Date | string; endAt: Date | string };

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Start times on `day` where the whole treatment fits inside opening hours and clear of bookings. */
export function buildSlots(day: Date, hours: WorkingHours, booked: Booked[], durationMins: number, now = new Date()) {
  const dayHours = hours[WEEKDAY_KEYS[day.getDay()]];
  if (!dayHours?.open || !dayHours?.close) return [];
  const open = toMinutes(dayHours.open);
  const close = toMinutes(dayHours.close);
  const taken = booked.map((b) => ({ start: new Date(b.startAt).getTime(), end: new Date(b.endAt).getTime() }));
  const slots: string[] = [];
  for (let t = open; t + durationMins <= close; t += SLOT_STEP_MINS) {
    const start = new Date(day);
    start.setHours(Math.floor(t / 60), t % 60, 0, 0);
    const end = start.getTime() + durationMins * 60000;
    if (start.getTime() <= now.getTime()) continue;
    if (taken.some((b) => start.getTime() < b.end && end > b.start)) continue;
    slots.push(start.toISOString());
  }
  return slots;
}

type Calendar = { workingHours: WorkingHours; booked: Booked[] };

/** Slots offered by at least one of the therapists (the "any therapist" view). */
export function mergeSlots(day: Date, calendars: Calendar[], durationMins: number, now = new Date()) {
  const all = new Set<string>();
  for (const c of calendars) for (const s of buildSlots(day, c.workingHours, c.booked, durationMins, now)) all.add(s);
  return Array.from(all).sort();
}

export function TimeStep({
  spaId,
  serviceId,
  staffId,
  durationMins,
  bookableDays,
  value,
  onPick,
  onContinue,
  onBack,
  backLabel,
}: {
  spaId: string;
  serviceId: string;
  staffId?: string;
  durationMins: number;
  bookableDays?: number[];
  value?: string;
  onPick: (iso: string) => void;
  onContinue: () => void;
  onBack: () => void;
  backLabel: string;
}) {
  const days = useMemo(() => {
    const today = startOfToday();
    return Array.from({ length: DAYS_AHEAD }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i));
  }, []);
  const firstAllowed = days.find((d) => bookableOn(bookableDays, d)) ?? days[0];
  const [selectedDay, setSelectedDay] = useState<Date>(() => (value ? new Date(new Date(value).setHours(0, 0, 0, 0)) : firstAllowed));
  // Until the client picks a day themselves, skip ahead past days with nothing left (e.g. late today).
  const [chosenByClient, setChosenByClient] = useState(!!value);
  const pickDay = (d: Date) => {
    setChosenByClient(true);
    setSelectedDay(d);
  };

  const range = useMemo(() => {
    const from = new Date(selectedDay);
    const to = new Date(selectedDay.getFullYear(), selectedDay.getMonth(), selectedDay.getDate() + 1);
    return { from: from.toISOString(), to: to.toISOString() };
  }, [selectedDay]);

  const { data, isLoading } = trpc.staff.availability.useQuery({ spaId, serviceId, staffId, ...range });

  const dayAllowed = bookableOn(bookableDays, selectedDay);
  const slots = !data || !dayAllowed
    ? []
    : data.mode === "salon"
      ? buildSlots(selectedDay, data.workingHours, [], durationMins)
      : mergeSlots(selectedDay, data.calendars, durationMins);

  const salonHours = data?.mode === "salon" ? data.workingHours : null;
  const dayRule = bookableDaysLabel(bookableDays);

  const selectedIndex = days.findIndex((d) => dayKey(d) === dayKey(selectedDay));
  const nothingHere = !!data && !isLoading && slots.length === 0;
  // Adjusting state during render (not in an effect) so React re-renders straight away.
  if (!chosenByClient && nothingHere && selectedIndex >= 0 && selectedIndex < 13) {
    const next = days
      .slice(selectedIndex + 1)
      .find((d) => bookableOn(bookableDays, d) && (!salonHours || isOpenOn(salonHours, d)));
    if (next) setSelectedDay(next);
  }

  return (
    <section>
      <StepHeading
        step={3}
        title="When suits you?"
        lede={
          data?.mode === "salon"
            ? "Pick a time within our opening hours. We'll confirm your booking and match you with the right therapist."
            : "Times shown fit your whole treatment, nothing overlaps."
        }
      />

      {dayRule && (
        <p className="mb-4 inline-flex items-center gap-2 rounded-sm bg-blush/40 px-3 py-2 text-[12px] uppercase tracking-[0.14em] text-pink-dark">
          {dayRule}
        </p>
      )}

      <div className="no-scrollbar -mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1">
        {days.map((d) => {
          const active = dayKey(d) === dayKey(selectedDay);
          const closed = !bookableOn(bookableDays, d) || (salonHours ? !isOpenOn(salonHours, d) : false);
          return (
            <button
              key={dayKey(d)}
              type="button"
              disabled={closed}
              onClick={() => pickDay(d)}
              aria-pressed={active}
              className={`flex w-[64px] shrink-0 snap-start flex-col items-center rounded-sm border py-3 transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                active ? "border-ink bg-ink text-paper" : "border-hairline bg-paper text-ink hover:border-blush disabled:hover:border-hairline"
              }`}
            >
              <span className={`text-[9px] uppercase tracking-[0.16em] ${active ? "text-paper/70" : "text-muted"}`}>
                {d.toLocaleDateString("en-ZA", { weekday: "short" })}
              </span>
              <span className="font-display text-[22px] leading-tight">{d.getDate()}</span>
              <span className={`text-[9px] uppercase tracking-[0.16em] ${active ? "text-paper/70" : "text-muted"}`}>
                {d.toLocaleDateString("en-ZA", { month: "short" })}
              </span>
            </button>
          );
        })}
      </div>

      <div className="card mt-5 p-5">
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-[18px] text-ink">{formatLongDay(selectedDay)}</h2>
          <span className="text-[10px] uppercase tracking-[0.2em] text-muted">{formatDuration(durationMins)}</span>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <Skeleton key={i} className="h-11" />
            ))}
          </div>
        ) : slots.length === 0 ? (
          <p className="py-6 text-center text-[14px] text-muted">
            {dayAllowed ? "Nothing open on this day. Try the next one." : `This treatment is available ${dayRule?.toLowerCase()}.`}
          </p>
        ) : (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {slots.map((iso) => {
              const active = value === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => onPick(iso)}
                  aria-pressed={active}
                  className={`rounded-sm border py-3 text-[14px] transition-colors ${
                    active ? "border-pink bg-pink text-paper" : "border-hairline bg-paper text-ink hover:border-pink hover:text-pink-dark"
                  }`}
                >
                  {formatTime(iso)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button type="button" disabled={!value} onClick={onContinue} className="btn-primary mt-5 w-full">
        {value ? `Continue · ${formatTime(value)}` : "Pick a time to continue"}
      </button>
      <BackButton onClick={onBack}>{backLabel}</BackButton>
    </section>
  );
}
