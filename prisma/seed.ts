/**
 * Seed script — run with: node node_modules/.bin/jiti prisma/seed.ts
 * Creates the initial Spa record and default loyalty config.
 * After running, copy the printed SPA_ID into your .env file.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { createDbAdapter } from "../src/lib/dbAdapter";
import { brand } from "../src/lib/brand";
import { syncVivaciousMenu } from "./data/syncMenu";

const ADDRESS = "34 Beachway Place, Durban North, KwaZulu-Natal";

const prisma = new PrismaClient({ adapter: createDbAdapter(), log: [] });

async function main() {
  const existing = await prisma.spa.findFirst({ where: { name: brand.name } });
  if (existing) {
    const locations = await prisma.location.findMany({ where: { spaId: existing.id } });
    console.log(`✅ Spa already exists: ${existing.id} (${existing.name})`);
    locations.forEach((l) => console.log(`   📍 ${l.name}: ${l.id} (slug: ${l.slug})`));
    console.log(`\nSet in .env:\n  NEXT_PUBLIC_SPA_ID="${existing.id}"\n  NEXT_PUBLIC_LOCATION_ID="${locations[0]?.id ?? ""}"\n`);
    return;
  }

  const spa = await prisma.spa.create({
    data: {
      name: brand.name,
      address: ADDRESS,
      timezone: "Africa/Johannesburg",
      currency: "ZAR",
    },
  });

  // Loyalty config — 10 pts per R100 (matches "10 points per R100 spent" brand promise)
  await prisma.loyaltyConfig.create({
    data: {
      spaId: spa.id,
      pointsPerUnit: 10,
      currencyUnitAmount: 100,
      rebookingBonus: 100,
      rebookingWindowDays: 56,
      birthdayBonus: 200,
      // Working example from the proposal (500 pts → R500); the owner sets real numbers in the admin.
      redemptionRate: 100,
      redemptionValue: 100,
      minRedeem: 500,
    },
  });

  const location = await prisma.location.create({
    data: {
      spaId: spa.id,
      slug: "durban-north",
      name: `${brand.name} Durban North`,
      address: ADDRESS,
      timezone: "Africa/Johannesburg",
      currency: "ZAR",
    },
  });

  // Placeholder treatment menu until the salon supplies its own; editable in the admin.
  // Treatment menu, booking hours and version marker: the same code the production build runs.
  const menu = await syncVivaciousMenu(prisma, spa.id, { force: true });

  console.log(`\n${brand.name} seeded successfully.`);
  console.log(`  Spa ID:          ${spa.id}`);
  console.log(`  Location ID:     ${location.id}`);
  console.log(`  Services:        ${menu.applied ? menu.created : 0}`);
  console.log(`\nAdd to .env:`);
  console.log(`  NEXT_PUBLIC_SPA_ID="${spa.id}"`);
  console.log(`  NEXT_PUBLIC_LOCATION_ID="${location.id}"\n`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
