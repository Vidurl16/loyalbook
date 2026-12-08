/**
 * Creates the salon owner (admin) account.
 * Run with: node node_modules/.bin/jiti create-admin.ts
 *
 * Usage (ADMIN_PASSWORD is required — there is no default):
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD=yourpassword node node_modules/.bin/jiti create-admin.ts
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { createDbAdapter } from "./src/lib/dbAdapter";
import { brand } from "./src/lib/brand";

const prisma = new PrismaClient({ adapter: createDbAdapter(), log: [] });

async function main() {
  const email    = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name     = process.env.ADMIN_NAME     ?? `${brand.name} Owner`;

  if (!email) throw new Error("ADMIN_EMAIL env var is required.");
  if (!password || password.length < 10) {
    throw new Error("ADMIN_PASSWORD env var is required (min 10 chars) — no default is provided.");
  }

  const spa = await prisma.spa.findFirst();
  if (!spa) throw new Error("No spa found — run seed.ts first.");

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== "owner") {
      await prisma.user.update({ where: { email }, data: { role: "owner" } });
      console.log(`✅ Upgraded existing user ${email} to owner role.`);
    } else {
      console.log(`⏭️  Admin already exists: ${email}`);
    }
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "owner",
      spaId: spa.id,
    },
  });

  console.log(`\n✅ Admin account created!`);
  console.log(`   Email: ${email}`);
  console.log(`\n👉 Log in at /login with the ADMIN_PASSWORD you supplied.\n`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
