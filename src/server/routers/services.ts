import { z } from "zod";
import { router, adminProcedure, publicProcedure } from "@/server/trpc";
import { categoryNotesFromSettings, sortMenu } from "@/lib/menu";
import type { Prisma } from "@prisma/client";

const fields = {
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(60),
  durationMins: z.number().int().min(5).max(600),
  price: z.number().min(0).max(100000),
  priceFrom: z.boolean(),
  description: z.string().max(600),
  bookableDays: z.array(z.number().int().min(0).max(6)).max(7),
};

export const servicesRouter = router({
  /** The public menu: active treatments in menu order. */
  list: publicProcedure
    .input(z.object({ spaId: z.string() }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.prisma.service.findMany({ where: { spaId: input.spaId, isActive: true } });
      return sortMenu(rows);
    }),

  /** The short note under each menu category (e.g. the gents' add-on for laser). */
  notes: publicProcedure
    .input(z.object({ spaId: z.string() }))
    .query(async ({ ctx, input }) => {
      const spa = await ctx.prisma.spa.findUnique({ where: { id: input.spaId }, select: { settings: true } });
      return categoryNotesFromSettings(spa?.settings);
    }),

  /** Admin: change a category's note. An empty note hides it. */
  setNote: adminProcedure
    .input(z.object({ spaId: z.string(), category: fields.category, note: z.string().max(600) }))
    .mutation(async ({ ctx, input }) => {
      const spaId = ctx.spaId ?? input.spaId;
      const spa = await ctx.prisma.spa.findUniqueOrThrow({ where: { id: spaId }, select: { settings: true } });
      const settings = { ...((spa.settings as Record<string, unknown> | null) ?? {}) };
      const notes = { ...((settings.categoryNotes as Record<string, string> | undefined) ?? {}), [input.category]: input.note.trim() };
      await ctx.prisma.spa.update({ where: { id: spaId }, data: { settings: { ...settings, categoryNotes: notes } as Prisma.InputJsonValue } });
      return categoryNotesFromSettings({ categoryNotes: notes });
    }),

  /** Admin: every treatment, including ones switched off, so they can be switched back on. */
  adminList: adminProcedure
    .input(z.object({ spaId: z.string() }))
    .query(async ({ ctx, input }) => {
      const spaId = ctx.spaId ?? input.spaId;
      const rows = await ctx.prisma.service.findMany({
        where: { spaId },
        include: { _count: { select: { staffServices: true } } },
      });
      return sortMenu(rows);
    }),

  create: adminProcedure
    .input(
      z.object({
        spaId: z.string(),
        ...fields,
        priceFrom: fields.priceFrom.optional(),
        description: fields.description.optional(),
        bookableDays: fields.bookableDays.optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const spaId = ctx.spaId ?? input.spaId;
      const last = await ctx.prisma.service.findFirst({
        where: { spaId, category: input.category },
        orderBy: { sortOrder: "desc" },
        select: { sortOrder: true },
      });
      return ctx.prisma.service.create({ data: { ...input, spaId, sortOrder: (last?.sortOrder ?? -1) + 1 } });
    }),

  update: adminProcedure
    .input(
      z.object({
        id: z.string(),
        name: fields.name.optional(),
        category: fields.category.optional(),
        durationMins: fields.durationMins.optional(),
        price: fields.price.optional(),
        priceFrom: fields.priceFrom.optional(),
        description: fields.description.optional(),
        bookableDays: fields.bookableDays.optional(),
        isActive: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      if (ctx.spaId) {
        await ctx.prisma.service.findFirstOrThrow({ where: { id, spaId: ctx.spaId }, select: { id: true } });
      }
      return ctx.prisma.service.update({ where: { id }, data });
    }),
});
