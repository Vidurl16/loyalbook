import type { PrismaClient } from "@prisma/client";
import { emailLayout, sendEmail } from "@/lib/email";
import { websiteFromSettings } from "@/lib/websiteSettings";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** "Friday 12 December at 10:30", in the salon's own time zone. */
export function formatBookingTime(at: Date, timeZone = "Africa/Johannesburg") {
  const day = at.toLocaleDateString("en-ZA", { timeZone, weekday: "long", day: "numeric", month: "long" });
  const time = at.toLocaleTimeString("en-ZA", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false });
  return `${day} at ${time}`;
}

/** The email a client gets when the salon confirms (or books) their appointment. */
export function bookingConfirmedEmail(a: {
  clientName: string | null;
  serviceName: string;
  therapistName: string | null;
  startAt: Date;
  timeZone: string;
  salonName: string;
  address: string | null;
  phone: string;
}) {
  const when = formatBookingTime(a.startAt, a.timeZone);
  const rows = [
    ["Treatment", a.serviceName],
    ["When", when],
    ...(a.therapistName ? [["With", a.therapistName]] : []),
    ...(a.address ? [["Where", a.address]] : []),
  ];
  const html = emailLayout(`
    <p style="margin:0 0 16px;font-size:15px;">Hi ${esc(a.clientName?.split(" ")[0] || "there")},</p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">Your booking at ${esc(a.salonName)} is confirmed. We look forward to seeing you.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
      ${rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:8px 0;border-top:1px solid #efdcd8;color:#8d8e8f;width:96px;">${k}</td><td style="padding:8px 0;border-top:1px solid #efdcd8;">${esc(v)}</td></tr>`
        )
        .join("")}
    </table>
    <p style="margin:0;font-size:13px;line-height:1.6;color:#8d8e8f;">Need to change or cancel? Call us on ${esc(a.phone)}, or cancel from your account on our website.</p>`);
  return { subject: `Booking confirmed: ${a.serviceName}, ${when}`, html };
}

/**
 * Emails the client that their booking is confirmed. Never throws: a booking must not fail because
 * an email couldn't be sent. Without RESEND_API_KEY it only logs (see `sendEmail`).
 */
export async function sendBookingConfirmed(prisma: PrismaClient, appointmentId: string) {
  try {
    const a = await prisma.appointment.findUnique({
      where: { id: appointmentId },
      select: {
        startAt: true,
        client: { select: { name: true, email: true } },
        service: { select: { name: true } },
        staff: { select: { user: { select: { name: true } } } },
        spa: { select: { name: true, timezone: true, address: true, settings: true } },
      },
    });
    if (!a?.client.email) return;
    const { subject, html } = bookingConfirmedEmail({
      clientName: a.client.name,
      serviceName: a.service.name,
      therapistName: a.staff?.user.name ?? null,
      startAt: a.startAt,
      timeZone: a.spa.timezone,
      salonName: a.spa.name,
      address: a.spa.address,
      phone: websiteFromSettings(a.spa.settings).phone,
    });
    await sendEmail({ to: a.client.email, subject, html });
  } catch (err) {
    console.error("[email:booking-confirmed]", err instanceof Error ? err.message : err);
  }
}
