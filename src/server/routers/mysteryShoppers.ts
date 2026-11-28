import { z } from "zod";
import { router, protectedProcedure, ownerProcedure } from "@/server/trpc";
import { TRPCError } from "@trpc/server";
import type { PrismaClient } from "@prisma/client";

const RatingSchema = z.number().int().min(1).max(5);

type Ctx = { prisma: PrismaClient; spaId: string | null; session: { user: { id: string; email?: string | null } } };

const OPEN_VISIT = ["applied", "scheduled"] as const;

/**
 * Only someone drawn in the mystery shopper programme may register a visit,
 * and each selection covers one visit. Returns the selection and any visit
 * already made against it.
 */
async function findSelection(ctx: Ctx, locationId: string) {
  const email = ctx.session.user.email?.trim().toLowerCase();
  if (!email) return null;
  const spaId =
    ctx.spaId ?? (await ctx.prisma.location.findUnique({ where: { id: locationId }, select: { spaId: true } }))?.spaId;
  if (!spaId) return null;
  const entry = await ctx.prisma.mysteryShopperEntry.findUnique({ where: { spaId_email: { spaId, email } } });
  // "redeemed" = their visit was reimbursed; still recognised so they see a thank-you, not a dead end.
  if (!entry || !entry.selectedAt || (entry.status !== "selected" && entry.status !== "redeemed")) return null;
  const visit = await ctx.prisma.mysteryShopperVisit.findFirst({
    where: { clientId: ctx.session.user.id, locationId, createdAt: { gte: entry.selectedAt }, status: { not: "rejected" } },
    orderBy: { createdAt: "desc" },
  });
  return { entry, visit };
}

export const mysteryShoppersRouter = router({

  // Client: may I register a visit, and do I already have one?
  eligibility: protectedProcedure
    .input(z.object({ locationId: z.string() }))
    .query(async ({ ctx, input }) => {
      const sel = await findSelection(ctx, input.locationId);
      if (!sel) return { selected: false as const };
      return {
        selected: true as const,
        prize: sel.entry.prize,
        visitId: sel.visit?.id ?? null,
        visitOpen: !!sel.visit && (OPEN_VISIT as readonly string[]).includes(sel.visit.status),
      };
    }),

  // Client (selected shoppers only): register the visit they're planning
  register: protectedProcedure
    .input(z.object({
      locationId:       z.string(),
      serviceToEvaluate: z.string().optional(),
      plannedVisitDate:  z.string().optional(),
      preVisitNotes:    z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const clientId = ctx.session.user.id;
      const sel = await findSelection(ctx, input.locationId);
      if (!sel) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only chosen mystery shoppers can register a visit. Sign in with the email you entered with.",
        });
      }
      if (sel.entry.status === "redeemed" && !sel.visit) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "You've already completed your mystery shopper visit. Thank you!" });
      }
      if (sel.visit) {
        if ((OPEN_VISIT as readonly string[]).includes(sel.visit.status)) return sel.visit;
        throw new TRPCError({ code: "BAD_REQUEST", message: "You've already completed your mystery shopper visit. Thank you!" });
      }
      return ctx.prisma.mysteryShopperVisit.create({
        data: {
          locationId:        input.locationId,
          clientId,
          serviceToEvaluate: input.serviceToEvaluate,
          plannedVisitDate:  input.plannedVisitDate ? new Date(input.plannedVisitDate) : undefined,
          preVisitNotes:     input.preVisitNotes,
          status:            "applied",
        },
      });
    }),

  // Client: get their own pending visit for a location
  myVisit: protectedProcedure
    .input(z.object({ locationId: z.string() }))
    .query(async ({ ctx, input }) => {
      const clientId = ctx.session.user.id;
      return ctx.prisma.mysteryShopperVisit.findFirst({
        where: { clientId, locationId: input.locationId, status: { notIn: ["rejected"] } },
        orderBy: { createdAt: "desc" },
      });
    }),

  // Client: submit receipt + review after visit
  submit: protectedProcedure
    .input(z.object({
      visitId:                 z.string(),
      receiptUrl:              z.string().url("Please provide a valid URL to your receipt"),
      receiptAmount:           z.number().positive(),
      visitedAt:               z.string(),
      overallRating:           RatingSchema,
      firstImpressionRating:   RatingSchema,
      cleanlinessRating:       RatingSchema,
      treatmentQualityRating:  RatingSchema,
      staffFriendlinessRating: RatingSchema,
      productKnowledgeRating:  RatingSchema,
      valueRating:             RatingSchema,
      highlightsFeedback:      z.string().min(20, "Please provide at least 20 characters"),
      improvementFeedback:     z.string().optional(),
      staffFeedback:           z.string().optional(),
      wouldReturn:             z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => {
      const clientId = ctx.session.user.id;
      const visit = await ctx.prisma.mysteryShopperVisit.findUnique({ where: { id: input.visitId } });
      if (!visit || visit.clientId !== clientId) throw new TRPCError({ code: "FORBIDDEN" });
      if (visit.status === "completed" || visit.status === "approved" || visit.status === "reimbursed") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Visit already submitted." });
      }
      const { visitedAt, ...fields } = input;
      const rest = Object.fromEntries(Object.entries(fields).filter(([k]) => k !== "visitId")) as Omit<typeof fields, "visitId">;
      return ctx.prisma.mysteryShopperVisit.update({
        where: { id: input.visitId },
        data: {
          ...rest,
          visitedAt:   new Date(visitedAt),
          submittedAt: new Date(),
          status:      "completed",
        },
      });
    }),

  // Owner only: list all visits for a location (staff must not see shopper identities)
  listForAdmin: ownerProcedure
    .input(z.object({
      locationId: z.string(),
      status:     z.string().optional(),
    }))
    .query(async ({ ctx, input }) => {
      return ctx.prisma.mysteryShopperVisit.findMany({
        where: {
          locationId: input.locationId,
          ...(input.status ? { status: input.status as never } : {}),
        },
        include: {
          client: { select: { name: true, email: true, phone: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }),

  // Owner only: approve + set reimbursement amount
  approve: ownerProcedure
    .input(z.object({
      visitId:             z.string(),
      reimbursementAmount: z.number().positive(),
      adminNotes:          z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const visit = await ctx.prisma.mysteryShopperVisit.findUnique({ where: { id: input.visitId }, select: { status: true } });
      if (visit?.status !== "completed") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Only a submitted review can be approved." });
      }
      return ctx.prisma.mysteryShopperVisit.update({
        where: { id: input.visitId },
        data: {
          status:              "approved",
          reimbursementAmount: input.reimbursementAmount,
          adminNotes:          input.adminNotes,
        },
      });
    }),

  // Owner only: mark as reimbursed
  markReimbursed: ownerProcedure
    .input(z.object({ visitId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const visit = await ctx.prisma.mysteryShopperVisit.findUnique({
        where: { id: input.visitId },
        select: { status: true, client: { select: { email: true } }, location: { select: { spaId: true } } },
      });
      if (visit?.status !== "approved") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Approve the review before marking it reimbursed." });
      }
      const now = new Date();
      // The selection is used up: close the matching entry so it reads "Done".
      const email = visit.client.email?.trim().toLowerCase();
      if (email) {
        await ctx.prisma.mysteryShopperEntry.updateMany({
          where: { spaId: visit.location.spaId, email, status: "selected" },
          data: { status: "redeemed", redeemedAt: now },
        });
      }
      return ctx.prisma.mysteryShopperVisit.update({
        where: { id: input.visitId },
        data: { status: "reimbursed", reimbursedAt: now },
      });
    }),

  // Owner only: turn down a submission (e.g. not a genuine visit)
  reject: ownerProcedure
    .input(z.object({ visitId: z.string(), adminNotes: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.prisma.mysteryShopperVisit.update({
        where: { id: input.visitId },
        data: { status: "rejected", adminNotes: input.adminNotes },
      });
    }),
});
