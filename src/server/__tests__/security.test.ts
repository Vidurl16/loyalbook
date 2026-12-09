/**
 * Money & authorization path tests — the surface where a regression costs real money.
 * Exercises the real routers against the dev database. Requires the seeded DB
 * (spa, loyalty config, services) to be present.
 */
import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "@/server/root";
import { prisma } from "@/lib/prisma";

type Ctx = Parameters<typeof appRouter.createCaller>[0];

let spaId: string;
let serviceId: string;
let seq = 0;
const uid = (p: string) => `sec-test-${p}-${Date.now()}-${seq++}`;

/** A weekday at 10:00 salon time (08:00 UTC), `daysAhead` or more days out: always within opening hours. */
function weekdayAt10(daysAhead = 1) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d.setUTCDate(d.getUTCDate() + 1);
  d.setUTCHours(8, 0, 0, 0);
  return d;
}

function ctxFor(session: unknown): Ctx {
  return { prisma, session, spaId, locationId: null } as unknown as Ctx;
}
const anonCaller = () => appRouter.createCaller(ctxFor(null));
const clientCaller = (id: string) =>
  appRouter.createCaller(ctxFor({ user: { id, role: "client" } }));
const staffCaller = (id: string) =>
  appRouter.createCaller(ctxFor({ user: { id, role: "staff" } }));
const ownerCaller = (id: string) =>
  appRouter.createCaller(ctxFor({ user: { id, role: "owner" } }));

async function makeClient() {
  const email = `${uid("c")}@test.local`;
  const user = await prisma.user.create({
    data: { email, name: "Test Client", role: "client", spaId },
  });
  const account = await prisma.loyaltyAccount.create({
    data: { clientId: user.id, spaId, balance: 0, lifetimeEarned: 0 },
  });
  return { user, account };
}

beforeAll(async () => {
  const spa = await prisma.spa.findFirst();
  if (!spa) throw new Error("No spa — run the seed first.");
  spaId = spa.id;
  const service = await prisma.service.findFirst({ where: { spaId, isActive: true, bookableDays: { isEmpty: true } } });
  if (!service) throw new Error("No service — run the seed first.");
  serviceId = service.id;
});

describe("authorization guards", () => {
  it("blocks unauthenticated + client from admin-only reads", async () => {
    const { user } = await makeClient();
    for (const caller of [anonCaller(), clientCaller(user.id)]) {
      await expect(caller.clients.list({ spaId })).rejects.toThrow();
      await expect(caller.clients.get({ id: user.id })).rejects.toThrow();
      await expect(
        caller.analytics.revenue({ spaId, period: "month" })
      ).rejects.toThrow();
      await expect(caller.appointments.listAll({ spaId })).rejects.toThrow();
    }
  });

  it("lets a client read only their OWN data via clients.me", async () => {
    const { user } = await makeClient();
    const me = await clientCaller(user.id).clients.me();
    expect(me?.id).toBe(user.id);
  });

  it("restricts point adjustments to owner (not staff)", async () => {
    const { user } = await makeClient();
    const input = { clientId: user.id, amount: 1000, reason: "x" };
    await expect(clientCaller(user.id).loyalty.adjustPoints(input)).rejects.toThrow();
    await expect(staffCaller(user.id).loyalty.adjustPoints(input)).rejects.toThrow();
    // owner succeeds
    const ownerId = (await prisma.user.findFirst({ where: { role: "owner" } }))?.id;
    if (ownerId) {
      const res = await ownerCaller(ownerId).loyalty.adjustPoints(input);
      expect(res.balance).toBe(1000);
    }
  });
});

describe("C1 — appointment completion cannot mint points", () => {
  it("a client cannot mark any appointment completed", async () => {
    const { user } = await makeClient();
    const appt = await prisma.appointment.create({
      data: {
        spaId, clientId: user.id, serviceId,
        startAt: new Date(), endAt: new Date(Date.now() + 3.6e6),
      },
    });
    await expect(
      clientCaller(user.id).appointments.updateStatus({ id: appt.id, status: "completed" })
    ).rejects.toThrow();
  });

  it("completing twice credits points only once (idempotent)", async () => {
    const ownerId = (await prisma.user.findFirst({ where: { role: "owner" } }))!.id;
    const { user, account } = await makeClient();
    const appt = await prisma.appointment.create({
      data: {
        spaId, clientId: user.id, serviceId,
        startAt: new Date(), endAt: new Date(Date.now() + 3.6e6),
      },
    });
    const owner = ownerCaller(ownerId);
    await owner.appointments.updateStatus({ id: appt.id, status: "completed" });
    const after1 = await prisma.loyaltyAccount.findUniqueOrThrow({ where: { id: account.id } });
    await owner.appointments.updateStatus({ id: appt.id, status: "completed" });
    const after2 = await prisma.loyaltyAccount.findUniqueOrThrow({ where: { id: account.id } });
    expect(after2.balance).toBe(after1.balance);
    const earned = await prisma.pointsTransaction.count({
      where: { appointmentId: appt.id, type: "earned" },
    });
    expect(earned).toBe(1);
  });
});

describe("C2 — booking cannot smuggle a points refund", () => {
  it("create ignores pointsRedeemed and cancel refunds nothing", async () => {
    const { user, account } = await makeClient();
    const caller = clientCaller(user.id);
    const at = weekdayAt10(1 + (seq % 20));
    const appt = await caller.appointments.create({
      spaId, serviceId,
      startAt: at.toISOString(),
      endAt: new Date(at.getTime() + 3.6e6).toISOString(),
      // @ts-expect-error — field removed from the input schema; must be ignored if sent
      pointsRedeemed: 999999,
    });
    expect(appt.pointsRedeemed).toBe(0);
    await caller.appointments.cancelMine({ id: appt.id });
    const acct = await prisma.loyaltyAccount.findUniqueOrThrow({ where: { id: account.id } });
    expect(acct.balance).toBe(0);
  });

  it("cancelMine cannot cancel someone else's appointment", async () => {
    const a = await makeClient();
    const b = await makeClient();
    const appt = await prisma.appointment.create({
      data: {
        spaId, clientId: a.user.id, serviceId, status: "confirmed",
        startAt: new Date(Date.now() + 8.64e7), endAt: new Date(Date.now() + 8.64e7 + 3.6e6),
      },
    });
    await expect(clientCaller(b.user.id).appointments.cancelMine({ id: appt.id })).rejects.toThrow();
  });
});

describe("M1 — voucher redemption is atomic", () => {
  it("concurrent redeems never drive the balance negative", async () => {
    const { user, account } = await makeClient();
    await prisma.loyaltyAccount.update({
      where: { id: account.id },
      data: { balance: 600, lifetimeEarned: 600 },
    });
    const caller = clientCaller(user.id);
    // Two concurrent redemptions of 500 against a 600 balance: only one may win.
    const results = await Promise.allSettled([
      caller.loyalty.redeemVoucher({ points: 500 }),
      caller.loyalty.redeemVoucher({ points: 500 }),
    ]);
    const ok = results.filter((r) => r.status === "fulfilled").length;
    expect(ok).toBe(1);
    const acct = await prisma.loyaltyAccount.findUniqueOrThrow({ where: { id: account.id } });
    expect(acct.balance).toBeGreaterThanOrEqual(0);
    expect(acct.balance).toBe(100);
  });
});

describe("booking rules are enforced on the server", () => {
  /** Next date (UTC midnight-based) with the given weekday, at `hourUtc`. */
  function nextWeekday(weekday: number, hourUtc: number) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 1);
    while (d.getUTCDay() !== weekday) d.setUTCDate(d.getUTCDate() + 1);
    d.setUTCHours(hourUtc, 0, 0, 0);
    return d;
  }

  it("rejects times outside opening hours and takes the length from the menu", async () => {
    const { user } = await makeClient();
    const caller = clientCaller(user.id);
    const sunday = nextWeekday(0, 8);
    await expect(
      caller.appointments.create({ spaId, serviceId, startAt: sunday.toISOString(), endAt: sunday.toISOString() })
    ).rejects.toThrow(/closed/);

    const at = weekdayAt10(30);
    const appt = await caller.appointments.create({ spaId, serviceId, startAt: at.toISOString(), endAt: at.toISOString() });
    const service = await prisma.service.findUniqueOrThrow({ where: { id: serviceId } });
    expect(appt.endAt.getTime() - appt.startAt.getTime()).toBe(service.durationMins * 60000);
  });

  it("only books day-restricted specials on their day", async () => {
    const special = await prisma.service.create({
      data: { spaId, name: uid("wed-special"), category: "Test", durationMins: 30, price: 80, bookableDays: [3] },
    });
    try {
      const { user } = await makeClient();
      const caller = clientCaller(user.id);
      const tuesday = nextWeekday(2, 8);
      await expect(
        caller.appointments.create({ spaId, serviceId: special.id, startAt: tuesday.toISOString(), endAt: tuesday.toISOString() })
      ).rejects.toThrow(/can't be booked on that day/);
      const wednesday = nextWeekday(3, 8);
      const ok = await caller.appointments.create({ spaId, serviceId: special.id, startAt: wednesday.toISOString(), endAt: wednesday.toISOString() });
      expect(ok.serviceId).toBe(special.id);
    } finally {
      await prisma.appointment.deleteMany({ where: { serviceId: special.id } });
      await prisma.service.delete({ where: { id: special.id } });
    }
  });

  it("'any therapist' assigns a free trained therapist, and refuses once they're all taken", async () => {
    const user = await prisma.user.create({ data: { email: `${uid("t")}@test.local`, name: "Test Therapist", role: "staff", spaId } });
    const allWeek = Object.fromEntries(["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => [d, { open: "07:00", close: "20:00" }]));
    const staff = await prisma.staff.create({ data: { userId: user.id, spaId, workingHours: allWeek } });
    await prisma.staffService.create({ data: { staffId: staff.id, serviceId } });
    try {
      const at = weekdayAt10(40);
      const first = await clientCaller((await makeClient()).user.id).appointments.create({ spaId, serviceId, startAt: at.toISOString(), endAt: at.toISOString() });
      expect(first.staffId).toBe(staff.id);
      await expect(
        clientCaller((await makeClient()).user.id).appointments.create({ spaId, serviceId, startAt: at.toISOString(), endAt: at.toISOString() })
      ).rejects.toThrow(/just been taken/);
    } finally {
      await prisma.appointment.deleteMany({ where: { staffId: staff.id } });
      await prisma.staffService.deleteMany({ where: { staffId: staff.id } });
      await prisma.staff.delete({ where: { id: staff.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });
});

describe("salon books on a client's behalf", () => {
  it("only the salon can book for someone else", async () => {
    const { user } = await makeClient();
    const other = await makeClient();
    const at = weekdayAt10(50);
    const input = { spaId, clientId: other.user.id, serviceId, startAt: at.toISOString() };
    await expect(anonCaller().appointments.adminCreate(input)).rejects.toThrow();
    await expect(clientCaller(user.id).appointments.adminCreate(input)).rejects.toThrow();
    const appt = await staffCaller(user.id).appointments.adminCreate(input);
    expect(appt.clientId).toBe(other.user.id);
    expect(appt.status).toBe("confirmed");
    await expect(staffCaller(user.id).appointments.adminCreate(input)).rejects.toThrow(/already has a booking/);
  });

  it("adds a new client with a points account, and won't duplicate an email", async () => {
    const ownerId = (await prisma.user.findFirst({ where: { role: "owner" } }))!.id;
    const email = `${uid("walkin")}@test.local`;
    const at = weekdayAt10(51);
    const appt = await ownerCaller(ownerId).appointments.adminCreate({
      spaId, serviceId, startAt: at.toISOString(),
      newClient: { name: "Phone Client", phone: "082 123 4567", email },
    });
    const client = await prisma.user.findUniqueOrThrow({ where: { id: appt.clientId }, include: { loyaltyAccount: true } });
    expect(client).toMatchObject({ name: "Phone Client", email, role: "client", passwordHash: null, spaId });
    expect(client.loyaltyAccount).not.toBeNull();
    await expect(
      ownerCaller(ownerId).appointments.adminCreate({
        spaId, serviceId, startAt: weekdayAt10(52).toISOString(), newClient: { name: "Again", phone: "0820000000", email },
      })
    ).rejects.toThrow(/already exists/);
  });

  it("can't book a staff member or owner as the client", async () => {
    const ownerId = (await prisma.user.findFirst({ where: { role: "owner" } }))!.id;
    await expect(
      ownerCaller(ownerId).appointments.adminCreate({ spaId, clientId: ownerId, serviceId, startAt: weekdayAt10(53).toISOString() })
    ).rejects.toThrow(/couldn't be found/);
  });
});

describe("therapist privacy", () => {
  it("the public therapist list hides email addresses; the salon's admins still see them", async () => {
    const email = `${uid("t")}@test.local`;
    const user = await prisma.user.create({ data: { email, name: "Private Therapist", role: "staff", spaId } });
    const staff = await prisma.staff.create({ data: { userId: user.id, spaId } });
    try {
      const find = (rows: { id: string; user: { email: string | null } }[]) => rows.find((r) => r.id === staff.id)!;
      expect(find(await anonCaller().staff.list({ spaId })).user.email).toBeNull();
      expect(find(await clientCaller((await makeClient()).user.id).staff.list({ spaId })).user.email).toBeNull();
      expect(find(await ownerCaller(user.id).staff.list({ spaId })).user.email).toBe(email);
    } finally {
      await prisma.staff.delete({ where: { id: staff.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }
  });
});

describe("menu notes", () => {
  it("only the salon's admins can change a category note", async () => {
    await expect(anonCaller().services.setNote({ spaId, category: "Waxing", note: "x" })).rejects.toThrow();
    await expect(clientCaller((await makeClient()).user.id).services.setNote({ spaId, category: "Waxing", note: "x" })).rejects.toThrow();
  });
});
