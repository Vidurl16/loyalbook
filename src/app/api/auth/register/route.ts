import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { canClaimSalonAccount } from "@/lib/claim";

export async function POST(req: Request) {
  try {
    const { name, email, password, phone, marketingOptIn } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ error: "Name, email and password are required." }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, phone: true, passwordHash: true, _count: { select: { accounts: true } } },
    });
    if (existing) {
      // A client the salon added when booking them by phone can take over that account (and its
      // bookings and points) by joining with the same email AND the same phone number.
      if (canClaimSalonAccount(existing, phone)) {
        const optedIn = marketingOptIn === true;
        await prisma.user.update({
          where: { id: existing.id },
          data: {
            passwordHash: await bcrypt.hash(password, 12),
            marketingOptIn: optedIn,
            marketingOptInAt: optedIn ? new Date() : null,
          },
        });
        return NextResponse.json({ id: existing.id }, { status: 201 });
      }
      return NextResponse.json({ error: "Email already in use." }, { status: 400 });
    }

    // Resolve spa ID: prefer env var, fall back to first spa in DB
    const spaId = process.env.DEFAULT_SPA_ID || null;
    const resolvedSpaId = spaId || (await prisma.spa.findFirst({ select: { id: true } }))?.id || null;

    const optedIn = marketingOptIn === true;
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        passwordHash,
        role: "client",
        spaId: resolvedSpaId,
        marketingOptIn: optedIn,
        marketingOptInAt: optedIn ? new Date() : null,
      },
    });

    if (resolvedSpaId) {
      await prisma.loyaltyAccount.create({
        data: { clientId: user.id, spaId: resolvedSpaId },
      });
    }

    return NextResponse.json({ id: user.id }, { status: 201 });
  } catch (err) {
    console.error("[register]", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
