/**
 * Applies the Viv-a-cious price list (prisma/data/vivacious-menu.ts) to the live database.
 * Runs in the Vercel build after migrations, and does nothing unless all of these hold:
 *
 *   - this deployment is Viv-a-cious (NEXT_PUBLIC_BRAND_NAME unset or "Viv-a-cious"), so the
 *     Perfect 10 deployment of the same code is never touched;
 *   - it is a production build (VERCEL_ENV=production), or `--force` / `--local` is passed;
 *   - DEFAULT_SPA_ID names an existing salon, and not one called Perfect 10;
 *   - this MENU_VERSION hasn't been applied yet (so owner edits after a sync are kept).
 *
 * After that, every production build also runs tidyVivaciousSalon (sample therapists, typed hours).
 *
 * Run by hand:  node node_modules/.bin/jiti scripts/sync-vivacious-menu.ts --local
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { createDbAdapter } from "../src/lib/dbAdapter";
import { syncVivaciousMenu, tidyVivaciousSalon } from "../prisma/data/syncMenu";

async function main() {
  const args = new Set(process.argv.slice(2));
  const brandName = process.env.NEXT_PUBLIC_BRAND_NAME ?? "Viv-a-cious";
  const spaId = process.env.DEFAULT_SPA_ID;

  if (brandName !== "Viv-a-cious") return console.log(`[menu-sync] skipped: brand is ${brandName}`);
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production" && !args.has("--force")) {
    return console.log(`[menu-sync] skipped: ${process.env.VERCEL_ENV} build`);
  }
  if (!process.env.VERCEL_ENV && !args.has("--local") && !args.has("--force")) {
    return console.log("[menu-sync] skipped: not on Vercel (pass --local to run here)");
  }
  if (!process.env.DATABASE_URL || !spaId) return console.log("[menu-sync] skipped: DATABASE_URL or DEFAULT_SPA_ID not set");

  const prisma = new PrismaClient({ adapter: createDbAdapter(), log: [] });
  try {
    const spa = await prisma.spa.findUnique({ where: { id: spaId }, select: { name: true } });
    if (spa && /perfect\s*10/i.test(spa.name)) return console.log(`[menu-sync] skipped: salon is ${spa.name}`);
    const result = await syncVivaciousMenu(prisma, spaId, { force: args.has("--force") });
    if (!result.applied) console.log(`[menu-sync] nothing to do: ${result.reason}`);
    else
      console.log(
        `[menu-sync] applied: ${result.created} created, ${result.updated} updated, ${result.retired} retired, ` +
          `${result.sampleTeamRemoved} sample therapists and ${result.demoContentRemoved} demo items removed`
      );
    const tidy = await tidyVivaciousSalon(prisma, spaId);
    if (tidy.sampleTeamRemoved) console.log(`[menu-sync] removed ${tidy.sampleTeamRemoved} sample therapists`);
    if (tidy.hoursFromText) console.log(`[menu-sync] booking hours set from the website text: ${JSON.stringify(tidy.hoursFromText)}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("[menu-sync] failed:", e);
  process.exit(1);
});
