import { z } from "zod";
import { router, adminProcedure, publicProcedure } from "@/server/trpc";
import { cleanHours, salonHoursFromSettings } from "@/lib/hours";

export const staffRouter = router({
  list: publicProcedure
    .input(z.object({ spaId: z.string(), serviceId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      // Public (the booking page uses it): therapists' email addresses only go to the salon's own admins.
      const role = ctx.session?.user?.role;
      const isAdmin = role === "owner" || role === "staff";
      const rows = await ctx.prisma.staff.findMany({
        where: {
          spaId: input.spaId,
          ...(input.serviceId && {
            services: { some: { serviceId: input.serviceId } },
          }),
        },
        include: {
          user: { select: { id: true, name: true, email: true, image: true } },
          services: { include: { service: true } },
        },
      });
      return isAdmin ? rows : rows.map((r) => ({ ...r, user: { ...r.user, email: null } }));
    }),

  /**
   * What the booking page needs to offer times for one treatment on one day:
   * - a specific therapist → their hours and bookings;
   * - "any therapist" → every therapist trained for the treatment;
   * - nobody trained for it (or no team yet) → the salon's opening hours, booked as a request.
   */
  availability: publicProcedure
    .input(z.object({ spaId: z.string(), serviceId: z.string(), staffId: z.string().optional(), from: z.string(), to: z.string() }))
    .query(async ({ ctx, input }) => {
      const staff = await ctx.prisma.staff.findMany({
        where: input.staffId
          ? { id: input.staffId, spaId: input.spaId }
          : { spaId: input.spaId, services: { some: { serviceId: input.serviceId } } },
        select: { id: true, workingHours: true },
      });

      if (staff.length === 0) {
        const spa = await ctx.prisma.spa.findUnique({ where: { id: input.spaId }, select: { settings: true } });
        return { mode: "salon" as const, workingHours: salonHoursFromSettings(spa?.settings), calendars: [] };
      }

      const booked = await ctx.prisma.appointment.findMany({
        where: {
          staffId: { in: staff.map((s) => s.id) },
          startAt: { lt: new Date(input.to) },
          endAt: { gt: new Date(input.from) },
          status: { in: ["pending", "confirmed"] },
        },
        select: { staffId: true, startAt: true, endAt: true },
      });

      return {
        mode: "staff" as const,
        workingHours: null,
        calendars: staff.map((s) => ({
          staffId: s.id,
          workingHours: cleanHours(s.workingHours),
          booked: booked.filter((b) => b.staffId === s.id).map(({ startAt, endAt }) => ({ startAt, endAt })),
        })),
      };
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.string(),
        bio: z.string().optional(),
        color: z.string().optional(),
        workingHours: z.record(z.string(), z.object({ open: z.string(), close: z.string() }).nullable()).optional(),
        imageUrl: z.string().url().nullable().optional(),
        serviceIds: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, imageUrl, serviceIds, workingHours, ...data } = input;
      const hours = workingHours
        ? Object.fromEntries(Object.entries(workingHours).filter(([, v]) => v !== null))
        : undefined;
      const staff = await ctx.prisma.staff.update({
        where: { id },
        data: { ...data, ...(hours ? { workingHours: hours } : {}) },
      });
      if (imageUrl !== undefined) {
        await ctx.prisma.user.update({ where: { id: staff.userId }, data: { image: imageUrl } });
      }
      if (serviceIds) {
        await ctx.prisma.staffService.deleteMany({ where: { staffId: id } });
        if (serviceIds.length) {
          await ctx.prisma.staffService.createMany({ data: serviceIds.map((serviceId) => ({ staffId: id, serviceId })), skipDuplicates: true });
        }
      }
      return staff;
    }),

  remove: adminProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const staff = await ctx.prisma.staff.findUniqueOrThrow({ where: { id: input.id } });
      await ctx.prisma.staffService.deleteMany({ where: { staffId: input.id } });
      await ctx.prisma.appointment.updateMany({ where: { staffId: input.id }, data: { staffId: null } });
      await ctx.prisma.staff.delete({ where: { id: input.id } });
      await ctx.prisma.user.delete({ where: { id: staff.userId } });
      return { removed: true };
    }),

  create: adminProcedure
    .input(
      z.object({
        spaId: z.string(),
        name: z.string().min(1),
        email: z.string().email(),
        bio: z.string().optional(),
        color: z.string().optional(),
        imageUrl: z.string().url().optional(),
        serviceIds: z.array(z.string()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { spaId, name, email, bio, color, imageUrl, serviceIds } = input;

      const user = await ctx.prisma.user.create({
        data: { spaId, name, email, role: "staff", image: imageUrl },
      });

      const staff = await ctx.prisma.staff.create({
        data: {
          userId: user.id,
          spaId,
          bio: bio ?? "",
          color: color ?? "#c4a882",
          workingHours: {
            mon: { open: "09:00", close: "17:00" },
            tue: { open: "09:00", close: "17:00" },
            wed: { open: "09:00", close: "17:00" },
            thu: { open: "09:00", close: "17:00" },
            fri: { open: "09:00", close: "17:00" },
            sat: { open: "09:00", close: "14:00" },
          },
        },
      });

      if (serviceIds?.length) {
        await ctx.prisma.staffService.createMany({
          data: serviceIds.map((serviceId) => ({ staffId: staff.id, serviceId })),
          skipDuplicates: true,
        });
      }

      return staff;
    }),
});
