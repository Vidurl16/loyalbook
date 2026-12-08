import { prisma } from "@/lib/prisma";
import { brand } from "@/lib/brand";
import { websiteFromSettings, type WebsiteSettings } from "@/lib/websiteSettings";
import { describeHours, salonHoursFromSettings } from "@/lib/hours";

export type SalonProfile = WebsiteSettings & {
  name: string;
  address: string;
  /** True once at least one therapist is set up; the "Team" section and link show only then. */
  hasTeam: boolean;
};

const SPA_ID = process.env.DEFAULT_SPA_ID ?? "";
const LOCATION_ID = process.env.DEFAULT_LOCATION_ID ?? "";

/** Server-only: what the public site shows about the salon, from the database with sensible defaults. */
export async function getSalonProfile(): Promise<SalonProfile> {
  const [spa, location, teamSize] = await Promise.all([
    SPA_ID ? prisma.spa.findUnique({ where: { id: SPA_ID }, select: { name: true, address: true, settings: true } }) : null,
    LOCATION_ID ? prisma.location.findUnique({ where: { id: LOCATION_ID }, select: { address: true, phone: true } }) : null,
    SPA_ID ? prisma.staff.count({ where: { spaId: SPA_ID } }) : 0,
  ]);
  const website = websiteFromSettings(spa?.settings);
  return {
    ...website,
    phone: website.phone || location?.phone || "",
    // Free-text hours win; otherwise describe the booking hours the owner set.
    hours: website.hours || describeHours(salonHoursFromSettings(spa?.settings)),
    hasTeam: teamSize > 0,
    name: spa?.name ?? brand.name,
    address: spa?.address || location?.address || "34 Beachway Place, Durban North",
  };
}
