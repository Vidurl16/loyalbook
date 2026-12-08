import type { Prisma, PrismaClient } from "@prisma/client";
import { DEFAULT_SALON_HOURS, parseHoursText } from "../../src/lib/hours";
import { MENU_VERSION, VIVACIOUS_MENU } from "./vivacious-menu";

/** Sample people from `seed-therapists.ts` / `seed-demo-client.ts`: the reserved `.test` domain, and the
 *  made-up Perfect 10 addresses an older version of `seed-therapists.ts` used. */
const SAMPLE_EMAIL = /(@[^@]+\.test|@perfect10lalucia\.co\.za)$/i;

/** Demo content from `scripts/seed-demo-client.ts`, matched exactly so real content is never touched. */
const DEMO_REVIEW_AUTHORS = ["Thandi M.", "Nadia P.", "Lerato K."];
const DEMO_REVIEW_OPENINGS = ["I walked out feeling like myself again.", "Calm, spotless and never rushed.", "Booked online in a minute, picked my therapist"];
const DEMO_GALLERY_TITLES = ["Coral French with gold line", "Glow facial, fresh out", "Defined curls, natural finish", "Classic red gel"];
/** Stock photos inherited from the Perfect 10 build; the site now defaults to the salon's own photos. */
const STOCK_PHOTOS = ["/brand/about-us.jpg", "/brand/hero.jpg", "/brand/treatments.jpg", "/brand/location.jpg", "/brand/header-bg.jpg"];

export type SyncResult =
  | { applied: false; reason: string }
  | { applied: true; created: number; updated: number; retired: number; sampleTeamRemoved: number; demoContentRemoved: number };

/**
 * Brings a salon's treatment menu in line with the Viv-a-cious price list, once per MENU_VERSION.
 *
 * - Treatments on the list are created, or updated in place (matched by name + category) so
 *   bookings and history keep pointing at them.
 * - Treatments not on the list are switched off, never deleted: past bookings still reference them.
 * - Sample therapists (`*.test` emails) are removed; their bookings are kept, unassigned.
 * - Demo reviews, demo gallery posts and the demo client account are removed, and a stock hero
 *   photo is cleared so the salon's own photo shows.
 * - Salon booking hours are filled in if the owner hasn't set any.
 *
 * The version marker lives in Spa.settings.menuVersion, so owner edits made after a sync are
 * never overwritten by later deploys.
 */
export async function syncVivaciousMenu(prisma: PrismaClient, spaId: string, opts: { force?: boolean } = {}): Promise<SyncResult> {
  const spa = await prisma.spa.findUnique({ where: { id: spaId }, select: { settings: true } });
  if (!spa) return { applied: false, reason: `no salon with id ${spaId}` };

  const settings = { ...((spa.settings as Record<string, unknown> | null) ?? {}) };
  if (settings.menuVersion === MENU_VERSION && !opts.force) {
    return { applied: false, reason: `menu ${MENU_VERSION} already applied` };
  }

  return prisma.$transaction(
    async (tx) => {
      const existing = await tx.service.findMany({ where: { spaId }, select: { id: true, name: true, category: true } });
      const byKey = new Map(existing.map((s) => [`${s.category}\u0000${s.name}`.toLowerCase(), s.id]));
      const keep = new Set<string>();
      const sortInCategory = new Map<string, number>();
      let created = 0;
      let updated = 0;

      for (const item of VIVACIOUS_MENU) {
        const sortOrder = sortInCategory.get(item.category) ?? 0;
        sortInCategory.set(item.category, sortOrder + 1);
        const data = {
          name: item.name,
          category: item.category,
          price: item.price,
          durationMins: item.durationMins,
          priceFrom: item.priceFrom ?? false,
          description: item.description ?? null,
          bookableDays: item.bookableDays ?? [],
          sortOrder,
          isActive: true,
        };
        const id = byKey.get(`${item.category}\u0000${item.name}`.toLowerCase());
        if (id) {
          await tx.service.update({ where: { id }, data });
          keep.add(id);
          updated++;
        } else {
          const row = await tx.service.create({ data: { ...data, spaId }, select: { id: true } });
          keep.add(row.id);
          created++;
        }
      }

      const retired = await tx.service.updateMany({
        where: { spaId, id: { notIn: Array.from(keep) }, isActive: true },
        data: { isActive: false },
      });

      const sampleTeamRemoved = await removeSampleTeam(tx, spaId);

      let demoContentRemoved = 0;
      const locations = await tx.location.findMany({ where: { spaId }, select: { id: true } });
      const locationIds = locations.map((l) => l.id);
      const reviews = await tx.review.findMany({
        where: { locationId: { in: locationIds }, authorName: { in: DEMO_REVIEW_AUTHORS } },
        select: { id: true, body: true },
      });
      const demoReviewIds = reviews.filter((r) => DEMO_REVIEW_OPENINGS.some((o) => r.body.startsWith(o))).map((r) => r.id);
      demoContentRemoved += (await tx.review.deleteMany({ where: { id: { in: demoReviewIds } } })).count;
      demoContentRemoved += (
        await tx.galleryItem.deleteMany({
          where: { locationId: { in: locationIds }, title: { in: DEMO_GALLERY_TITLES }, imageUrl: { in: STOCK_PHOTOS } },
        })
      ).count;

      const demoClients = await tx.user.findMany({
        where: { spaId, role: "client", email: { endsWith: ".test" } },
        select: { id: true, email: true, loyaltyAccount: { select: { id: true } } },
      });
      for (const c of demoClients) {
        if (!c.email || !SAMPLE_EMAIL.test(c.email)) continue;
        const appts = await tx.appointment.findMany({ where: { clientId: c.id }, select: { id: true } });
        await tx.pointsTransaction.deleteMany({
          where: { OR: [{ appointmentId: { in: appts.map((a) => a.id) } }, ...(c.loyaltyAccount ? [{ accountId: c.loyaltyAccount.id }] : [])] },
        });
        await tx.appointment.deleteMany({ where: { clientId: c.id } });
        if (c.loyaltyAccount) await tx.loyaltyAccount.delete({ where: { id: c.loyaltyAccount.id } });
        await tx.voucher.deleteMany({ where: { clientId: c.id } });
        await tx.mysteryShopperVisit.deleteMany({ where: { clientId: c.id } });
        await tx.notification.deleteMany({ where: { userId: c.id } });
        await tx.user.delete({ where: { id: c.id } });
        demoContentRemoved++;
      }

      const website = { ...((settings.website as Record<string, unknown> | undefined) ?? {}) };
      if (typeof website.heroImageUrl === "string" && STOCK_PHOTOS.includes(website.heroImageUrl)) {
        delete website.heroImageUrl;
        settings.website = website;
      }

      if (!settings.bookingHours) settings.bookingHours = DEFAULT_SALON_HOURS;
      settings.menuVersion = MENU_VERSION;
      await tx.spa.update({ where: { id: spaId }, data: { settings: settings as Prisma.InputJsonValue } });

      return { applied: true as const, created, updated, retired: retired.count, sampleTeamRemoved, demoContentRemoved };
    },
    { timeout: 60_000 }
  );
}

type Tx = Prisma.TransactionClient;

/** Removes sample therapists; their bookings are kept, unassigned. Returns how many. */
async function removeSampleTeam(tx: Tx, spaId: string) {
  const staff = await tx.staff.findMany({ where: { spaId }, select: { id: true, userId: true, user: { select: { email: true } } } });
  let removed = 0;
  for (const s of staff) {
    if (!s.user.email || !SAMPLE_EMAIL.test(s.user.email)) continue;
    await tx.staffService.deleteMany({ where: { staffId: s.id } });
    await tx.appointment.updateMany({ where: { staffId: s.id }, data: { staffId: null } });
    await tx.staff.delete({ where: { id: s.id } });
    await tx.notification.deleteMany({ where: { userId: s.userId } });
    await tx.user.delete({ where: { id: s.userId } });
    removed++;
  }
  return removed;
}

/**
 * Runs on every production build, after the menu sync; safe to repeat, and a no-op once tidy.
 * - Removes sample therapists (see SAMPLE_EMAIL).
 * - Opening hours the owner typed as text in the old Settings page (shown in the footer) become
 *   the hours bookings are taken in, when the text is unambiguous. The text is then cleared, as
 *   the Settings page does, so the website and the booking page always show the same hours.
 */
export async function tidyVivaciousSalon(prisma: PrismaClient, spaId: string) {
  return prisma.$transaction(async (tx) => {
    const spa = await tx.spa.findUnique({ where: { id: spaId }, select: { settings: true } });
    if (!spa) return { sampleTeamRemoved: 0, hoursFromText: null };
    const sampleTeamRemoved = await removeSampleTeam(tx, spaId);

    const settings = { ...((spa.settings as Record<string, unknown> | null) ?? {}) };
    const website = { ...((settings.website as Record<string, unknown> | undefined) ?? {}) };
    const typed = typeof website.hours === "string" ? website.hours.trim() : "";
    const parsed = typed ? parseHoursText(typed) : null;
    if (parsed) {
      settings.bookingHours = parsed;
      settings.website = { ...website, hours: "" };
      await tx.spa.update({ where: { id: spaId }, data: { settings: settings as Prisma.InputJsonValue } });
    }
    return { sampleTeamRemoved, hoursFromText: parsed ? typed : null };
  });
}
