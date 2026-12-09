import type { PrismaClient } from "@prisma/client";
import { cleanHours, salonClock, salonHoursFromSettings, withinHours } from "@/lib/hours";

type BookSlotInput = {
  spaId: string;
  clientId: string;
  serviceId: string;
  staffId?: string;
  startAt: string;
  notes?: string;
  status?: "pending" | "confirmed";
  /** Booked by the salon on the client's behalf (wording of errors only). */
  bySalon?: boolean;
};

/**
 * Books one treatment for one client, with every check an online booking gets: the treatment is on
 * the menu, the time is in the future and on an allowed day, the client isn't double-booked, and the
 * therapist (or, for "any therapist", someone trained) is working and free. Shared by the client's
 * own booking and the salon booking on a client's behalf.
 */
export async function bookSlot(prisma: PrismaClient, input: BookSlotInput) {
  const { spaId, clientId } = input;

  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, spaId, isActive: true },
    select: { id: true, durationMins: true, bookableDays: true },
  });
  if (!service) throw new Error("That treatment is no longer on the menu. Please choose another.");

  // The length always comes from the menu, not the browser.
  const startAt = new Date(input.startAt);
  const endAt = new Date(startAt.getTime() + service.durationMins * 60000);
  if (Number.isNaN(startAt.getTime()) || startAt.getTime() < Date.now()) {
    throw new Error("Please choose a time in the future.");
  }
  if (service.bookableDays.length > 0 && !service.bookableDays.includes(salonClock(startAt).weekday)) {
    throw new Error("This treatment can't be booked on that day. Please choose another day.");
  }

  // Duplicate booking detection (same client, same time)
  const duplicate = await prisma.appointment.findFirst({
    where: { clientId, startAt, status: { in: ["pending", "confirmed"] } },
  });
  if (duplicate) {
    throw new Error(input.bySalon ? "This client already has a booking at this time." : "You already have a booking at this time.");
  }

  const isFree = async (staffId: string) =>
    !(await prisma.appointment.findFirst({
      where: {
        staffId,
        status: { in: ["pending", "confirmed"] },
        AND: [{ startAt: { lt: endAt } }, { endAt: { gt: startAt } }],
      },
      select: { id: true },
    }));

  let staffId: string | null = null;
  if (input.staffId) {
    const chosen = await prisma.staff.findFirst({
      where: { id: input.staffId, spaId },
      select: { id: true, workingHours: true },
    });
    if (!chosen) throw new Error("That therapist isn't taking bookings. Please choose another.");
    if (!withinHours(cleanHours(chosen.workingHours), startAt, endAt) || !(await isFree(chosen.id))) {
      throw new Error("This therapist is already booked during that time. Please choose a different time or therapist.");
    }
    staffId = chosen.id;
  } else {
    // "Any therapist": the first trained therapist who is working and free.
    const trained = await prisma.staff.findMany({
      where: { spaId, services: { some: { serviceId: service.id } } },
      select: { id: true, workingHours: true },
    });
    if (trained.length > 0) {
      for (const t of trained) {
        if (withinHours(cleanHours(t.workingHours), startAt, endAt) && (await isFree(t.id))) {
          staffId = t.id;
          break;
        }
      }
      if (!staffId) throw new Error("That time has just been taken. Please pick another.");
    } else {
      // No team set up for this treatment yet: a request within opening hours, confirmed by the salon.
      const spa = await prisma.spa.findUnique({ where: { id: spaId }, select: { settings: true } });
      if (!withinHours(salonHoursFromSettings(spa?.settings), startAt, endAt)) {
        throw new Error("The salon is closed at that time. Please choose another time.");
      }
    }
  }

  return prisma.appointment.create({
    data: {
      spaId,
      clientId,
      staffId,
      serviceId: service.id,
      startAt,
      endAt,
      notes: input.notes,
      ...(input.status && { status: input.status }),
    },
    include: { service: true, staff: { include: { user: true } } },
  });
}
