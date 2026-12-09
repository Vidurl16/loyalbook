import { describe, expect, it } from "vitest";
import { bookingConfirmedEmail, formatBookingTime } from "@/server/bookingEmails";

describe("booking confirmed email", () => {
  const at = new Date("2026-12-12T08:30:00Z"); // 10:30 in Johannesburg

  it("shows the time in the salon's time zone", () => {
    expect(formatBookingTime(at)).toMatch(/Saturday,? 12 December at 10:30/);
  });

  it("lists the booking and escapes names", () => {
    const { subject, html } = bookingConfirmedEmail({
      clientName: "Ayesha <b>M</b>",
      serviceName: "Upper Lip",
      therapistName: null,
      startAt: at,
      timeZone: "Africa/Johannesburg",
      salonName: "Viv-a-cious",
      address: "Durban North",
      phone: "031 564 9251",
    });
    expect(subject).toContain("Upper Lip");
    expect(html).toContain("Hi Ayesha,");
    expect(html).not.toContain("<b>M</b>");
    expect(html).toContain("Durban North");
    expect(html).not.toContain(">With<");
  });
});
