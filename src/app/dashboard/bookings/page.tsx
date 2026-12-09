"use client";

import { useState } from "react";
import Link from "next/link";
import { trpc, type RouterOutputs } from "@/lib/trpc";
import { formatPrice } from "@/lib/format";

const SPA_ID = process.env.NEXT_PUBLIC_SPA_ID!;

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  pending: { label: "To confirm", color: "#c98d82" },
  confirmed: { label: "Confirmed", color: "#232122" },
  completed: { label: "Completed", color: "#3f7a4a" },
  no_show: { label: "No show", color: "#b45309" },
  cancelled_by_client: { label: "Cancelled by client", color: "#8d8e8f" },
  cancelled_by_spa: { label: "Cancelled by salon", color: "#8d8e8f" },
};

const STATUSES = ["", "pending", "confirmed", "completed", "no_show", "cancelled_by_client", "cancelled_by_spa"];

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export default function BookingsPage() {
  const [from, setFrom] = useState(todayStr());
  const [to, setTo] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [staffFilter, setStaffFilter] = useState("");
  const [confirmAction, setConfirmAction] = useState<{ id: string; status: string; name: string } | null>(null);

  const utils = trpc.useUtils();

  const { data: bookings, isLoading } = trpc.appointments.listAll.useQuery({
    spaId: SPA_ID,
    from: from ? `${from}T00:00:00.000Z` : undefined,
    to: to ? `${to}T23:59:59.999Z` : undefined,
    status: statusFilter || undefined,
    staffId: staffFilter || undefined,
    take: 200,
  });

  const { data: staff } = trpc.staff.list.useQuery({ spaId: SPA_ID });

  const updateStatus = trpc.appointments.updateStatus.useMutation({
    onSuccess: () => {
      utils.appointments.listAll.invalidate();
      setConfirmAction(null);
    },
  });

  const handleAction = (id: string, status: string, clientName: string) => {
    setConfirmAction({ id, status, name: clientName });
  };

  const executeAction = () => {
    if (!confirmAction) return;
    updateStatus.mutate({ id: confirmAction.id, status: confirmAction.status as never });
  };

  const grouped: Record<string, typeof bookings> = {};
  if (bookings) {
    // Looking ahead (a "From" date is set): soonest first. Browsing everything: newest first.
    const ordered = [...bookings].sort((a, b) => {
      const diff = new Date(a.startAt).getTime() - new Date(b.startAt).getTime();
      return from ? diff : -diff;
    });
    for (const b of ordered) {
      const day = new Date(b.startAt).toLocaleDateString("en-ZA", {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
      });
      if (!grouped[day]) grouped[day] = [];
      grouped[day]!.push(b);
    }
  }

  return (
    <div>

      <main className="flex-1 px-4 py-6 md:p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[28px] text-[#232122]">Bookings</h2>
              <p className="mt-1 text-[13px] text-[#8d8e8f]">Confirm, complete or cancel appointments.</p>
            </div>
            <Link
              href="/dashboard/bookings/new"
              className="rounded-sm bg-[#232122] px-5 py-2.5 text-[12px] uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#d41d7f]"
            >
              + New booking
            </Link>
          </div>

          {/* Filters */}
          <div className="bg-white border border-[#efdcd8] p-4 mb-6 flex flex-wrap gap-4 items-end">
            <div>
              <label className="block text-xs text-[#8D8E8F] mb-1 uppercase tracking-wider">From</label>
              <input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="border border-[#efdcd8] px-3 py-1.5 text-sm text-black focus:outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block text-xs text-[#8D8E8F] mb-1 uppercase tracking-wider">To</label>
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="border border-[#efdcd8] px-3 py-1.5 text-sm text-black focus:outline-none focus:border-black"
              />
            </div>
            <div>
              <label className="block text-xs text-[#8D8E8F] mb-1 uppercase tracking-wider">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-[#efdcd8] px-3 py-1.5 text-sm text-black focus:outline-none focus:border-black"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s ? STATUS_LABELS[s]?.label : "All Statuses"}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#8D8E8F] mb-1 uppercase tracking-wider">Therapist</label>
              <select
                value={staffFilter}
                onChange={(e) => setStaffFilter(e.target.value)}
                className="border border-[#efdcd8] px-3 py-1.5 text-sm text-black focus:outline-none focus:border-black"
              >
                <option value="">All Therapists</option>
                {staff?.map((s) => (
                  <option key={s.id} value={s.id}>{s.user?.name ?? s.id}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => { setFrom(""); setTo(""); setStatusFilter(""); setStaffFilter(""); }}
              className="text-xs text-[#8D8E8F] hover:text-black underline self-end pb-2"
            >
              Clear filters
            </button>
            <div className="ml-auto self-end">
              <span className="text-sm text-[#8D8E8F]">{bookings?.length ?? 0} bookings</span>
            </div>
          </div>

          {/* Booking Table */}
          {isLoading ? (
            <div className="text-center py-16 text-[#8D8E8F]">Loading bookings…</div>
          ) : !bookings?.length ? (
            <div className="text-center py-16 text-[#8D8E8F]">No bookings found for the selected filters.</div>
          ) : (
            Object.entries(grouped).map(([day, dayBookings]) => (
              <div key={day} className="mb-6">
                <h3 className="mb-2 text-[11px] uppercase tracking-[0.14em] text-[#8d8e8f]">{day}</h3>
                <ul className="divide-y divide-[#efdcd8] rounded-sm border border-[#efdcd8] bg-white md:hidden">
                  {dayBookings?.map((booking) => (
                    <BookingCard key={booking.id} booking={booking} onAction={handleAction} />
                  ))}
                </ul>
                <div className="hidden overflow-hidden border border-[#efdcd8] bg-white md:block">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#efdcd8] bg-[#faf6f5]">
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-[#8D8E8F] uppercase tracking-wider">Time</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-[#8D8E8F] uppercase tracking-wider">Guest</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-[#8D8E8F] uppercase tracking-wider">Treatment</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-[#8D8E8F] uppercase tracking-wider">Therapist</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-[#8D8E8F] uppercase tracking-wider">Value</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-[#8D8E8F] uppercase tracking-wider">Status</th>
                        <th className="text-left px-4 py-2.5 text-xs font-semibold text-[#8D8E8F] uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dayBookings?.map((booking, i) => {
                        const s = STATUS_LABELS[booking.status] ?? { label: booking.status, color: "#8D8E8F" };
                        const time = new Date(booking.startAt).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });

                        return (
                          <tr key={booking.id} className={`border-b border-[#efdcd8] last:border-0 ${i % 2 === 0 ? "" : "bg-[#faf6f5]/30"}`}>
                            <td className="px-4 py-3 text-[14px] tabular-nums text-black">{time}</td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-black">{booking.client?.name ?? "Unknown"}</div>
                              <div className="text-xs text-[#8D8E8F]">{booking.client?.email}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="text-black">{booking.service?.name}</div>
                              <div className="text-xs text-[#8D8E8F]">{booking.service?.durationMins} min · {booking.service?.category}</div>
                            </td>
                            <td className="px-4 py-3 text-black">
                              {booking.staff?.user?.name ?? <span className="text-[#8D8E8F] italic">Unassigned</span>}
                            </td>
                            <td className="px-4 py-3 text-black font-medium">{formatPrice(booking.service?.price)}</td>
                            <td className="px-4 py-3">
                              <span className="inline-block px-2 py-0.5 text-xs font-medium text-white" style={{ background: s.color }}>
                                {s.label}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <Actions booking={booking} onAction={handleAction} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Confirmation modal */}
      {confirmAction && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-white p-6 max-w-sm w-full mx-4">
            <h3 className="font-semibold text-black mb-2">Confirm Action</h3>
            <p className="text-sm text-[#4A4A4A] mb-4">
              Mark booking for <strong>{confirmAction.name}</strong> as{" "}
              <strong>{STATUS_LABELS[confirmAction.status]?.label ?? confirmAction.status}</strong>?
              {confirmAction.status === "completed" && (
                <span className="block mt-1 text-[#16a34a]">✓ Loyalty points will be credited automatically.</span>
              )}
            </p>
            <div className="flex gap-3">
              <button
                onClick={executeAction}
                disabled={updateStatus.isPending}
                className="flex-1 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                style={{ background: "#d41d7f" }}
              >
                {updateStatus.isPending ? "Updating…" : "Confirm"}
              </button>
              <button
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2 text-sm border border-[#efdcd8] text-black hover:bg-[#faf6f5]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type Booking = RouterOutputs["appointments"]["listAll"][number];
type OnAction = (id: string, status: string, name: string) => void;

function Actions({ booking, onAction, large = false }: { booking: Booking; onAction: OnAction; large?: boolean }) {
  const handleAction = onAction;
  const isActive = ["pending", "confirmed"].includes(booking.status);
  return (
    <div className={`flex flex-wrap items-center ${large ? "gap-2 [&>button]:px-3.5 [&>button]:py-2 [&>button]:text-[13px]" : "gap-1.5"}`}>
                                {booking.status === "pending" && (
                                  <button
                                    onClick={() => handleAction(booking.id, "confirmed", booking.client?.name ?? "")}
                                    className="rounded-sm bg-[#232122] px-2.5 py-1 text-xs text-white transition-colors hover:bg-[#d41d7f]"
                                  >
                                    Confirm
                                  </button>
                                )}
                                {["pending", "confirmed"].includes(booking.status) && (
                                  <button
                                    onClick={() => handleAction(booking.id, "completed", booking.client?.name ?? "")}
                                    className="rounded-sm bg-[#fe329c] px-2.5 py-1 text-xs text-white transition-colors hover:bg-[#d41d7f]"
                                  >
                                    Complete ✓
                                  </button>
                                )}
                                {isActive && (
                                  <button
                                    onClick={() => handleAction(booking.id, "no_show", booking.client?.name ?? "")}
                                    className="rounded-sm border border-[#efdcd8] px-2.5 py-1 text-xs text-[#4a4547] transition-colors hover:border-[#232122]"
                                  >
                                    No show
                                  </button>
                                )}
                                {isActive && (
                                  <button
                                    onClick={() => handleAction(booking.id, "cancelled_by_spa", booking.client?.name ?? "")}
                                    className="rounded-sm px-2 py-1 text-xs text-[#8d8e8f] underline-offset-2 transition-colors hover:text-[#d41d7f] hover:underline"
                                  >
                                    Cancel
                                  </button>
                                )}
    </div>
  );
}

/** Phones: one card per booking, with the client's number to tap and call. */
function BookingCard({ booking, onAction }: { booking: Booking; onAction: OnAction }) {
  const s = STATUS_LABELS[booking.status] ?? { label: booking.status, color: "#8D8E8F" };
  const time = new Date(booking.startAt).toLocaleTimeString("en-ZA", { hour: "2-digit", minute: "2-digit" });
  const phone = booking.client?.phone;
  return (
    <li className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-[22px] leading-none tabular-nums text-[#232122]">{time}</p>
          <p className="mt-2 truncate text-[15px] text-[#232122]">{booking.client?.name ?? "Unknown"}</p>
          {phone && (
            <a href={`tel:${phone.replace(/\s/g, "")}`} className="text-[13px] text-[#d41d7f]">
              {phone}
            </a>
          )}
        </div>
        <span className="shrink-0 rounded-sm px-2 py-0.5 text-[11px] text-white" style={{ background: s.color }}>
          {s.label}
        </span>
      </div>
      <p className="mt-2 text-[13px] text-[#232122]">{booking.service?.name}</p>
      <p className="text-[12px] text-[#8d8e8f]">
        {booking.service?.durationMins} min · {formatPrice(booking.service?.price)} · {booking.staff?.user?.name ?? "Unassigned"}
      </p>
      {["pending", "confirmed"].includes(booking.status) && (
        <div className="mt-3">
          <Actions booking={booking} onAction={onAction} large />
        </div>
      )}
    </li>
  );
}
