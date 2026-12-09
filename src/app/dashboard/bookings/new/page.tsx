"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { buildSlots, mergeSlots } from "@/components/booking/TimeStep";
import { formatDayTime, formatDuration, formatPrice, formatTime } from "@/lib/format";
import { bookableDaysLabel, bookableOn, groupByCategory } from "@/lib/menu";
import { isOpenOn } from "@/lib/hours";
import { inputCls, labelCls, primaryBtn, textBtn } from "@/components/dashboard/ui";

const SPA_ID = process.env.NEXT_PUBLIC_SPA_ID ?? "";
const DAYS_AHEAD = 28;
const ANY = "";

const input = inputCls;
const label = labelCls;
const primary = primaryBtn;
const linkBtn = textBtn;

function Section({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-sm border border-[#efdcd8] bg-white p-6">
      <h3 className="text-[13px] uppercase tracking-[0.1em] text-[#232122]">
        <span className="mr-2 text-[#c98d82]">{n}.</span>
        {title}
      </h3>
      {hint && <p className="mt-1 text-[12px] text-[#8d8e8f]">{hint}</p>}
      <div className="mt-5 flex flex-col gap-4">{children}</div>
    </section>
  );
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

type Client = { id: string; name: string | null; email: string | null; phone: string | null };

export default function NewBookingPage() {
  // Client
  const [search, setSearch] = useState("");
  const [client, setClient] = useState<Client | null>(null);
  const [adding, setAdding] = useState(false);
  const [newClient, setNewClient] = useState({ name: "", phone: "", email: "" });
  // Treatment, therapist, time
  const [serviceId, setServiceId] = useState("");
  const [staffId, setStaffId] = useState(ANY);
  const days = useMemo(() => {
    const t = new Date();
    return Array.from({ length: DAYS_AHEAD }, (_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + i));
  }, []);
  const [day, setDay] = useState<Date>(days[0]);
  const [at, setAt] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [done, setDone] = useState<{ name: string; service: string; at: string; therapist: string } | null>(null);

  const term = search.trim();
  const { data: matches, isFetching: searching } = trpc.clients.list.useQuery(
    { spaId: SPA_ID, search: term },
    { enabled: term.length >= 2 && !client }
  );
  const { data: services } = trpc.services.list.useQuery({ spaId: SPA_ID });
  const { data: trained } = trpc.staff.list.useQuery({ spaId: SPA_ID, serviceId }, { enabled: !!serviceId });
  const service = services?.find((s) => s.id === serviceId);

  const range = useMemo(() => {
    const to = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
    return { from: day.toISOString(), to: to.toISOString() };
  }, [day]);
  const { data: availability, isLoading: slotsLoading } = trpc.staff.availability.useQuery(
    { spaId: SPA_ID, serviceId, staffId: staffId || undefined, ...range },
    { enabled: !!service }
  );
  const dayAllowed = bookableOn(service?.bookableDays, day);
  const slots =
    !service || !availability || !dayAllowed
      ? []
      : availability.mode === "salon"
        ? buildSlots(day, availability.workingHours, [], service.durationMins)
        : mergeSlots(day, availability.calendars, service.durationMins);
  const salonHours = availability?.mode === "salon" ? availability.workingHours : null;

  const create = trpc.appointments.adminCreate.useMutation();
  const utils = trpc.useUtils();

  const clientReady = !!client || (adding && newClient.name.trim().length > 0 && (!newClient.email.trim() || !!newClient.phone.trim()));
  const ready = clientReady && !!service && !!at;
  const noTeam = !!service && trained?.length === 0;

  async function book() {
    if (!ready || !service || !at) return;
    const appt = await create.mutateAsync({
      spaId: SPA_ID,
      ...(client
        ? { clientId: client.id }
        : {
            newClient: {
              name: newClient.name.trim(),
              phone: newClient.phone.trim() || undefined,
              email: newClient.email.trim() || undefined,
            },
          }),
      serviceId: service.id,
      ...(staffId ? { staffId } : {}),
      startAt: at,
      notes: notes.trim() || undefined,
    });
    utils.appointments.listAll.invalidate();
    setDone({
      name: client?.name ?? newClient.name.trim(),
      service: service.name,
      at: appt.startAt.toString(),
      therapist: appt.staff?.user.name ?? "Matched by the salon",
    });
  }

  function reset() {
    setSearch("");
    setClient(null);
    setAdding(false);
    setNewClient({ name: "", phone: "", email: "" });
    setServiceId("");
    setStaffId(ANY);
    setDay(days[0]);
    setAt(null);
    setNotes("");
    setDone(null);
    create.reset();
  }

  return (
    <div className="flex min-h-screen bg-[#faf6f5]">
      <DashboardSidebar />
      <main className="flex-1 overflow-auto p-8">
        <div className="mb-8">
          <Link href="/dashboard/bookings" className="text-[12px] uppercase tracking-[0.1em] text-[#8d8e8f] hover:text-[#232122]">
            ← Bookings
          </Link>
          <h2 className="mt-2 font-display text-[28px] text-[#232122]">New booking</h2>
          <p className="mt-1 text-[13px] text-[#8d8e8f]">
            Book a client who phoned or messaged. It&apos;s confirmed straight away and shows in their account.
          </p>
        </div>

        {done ? (
          <div className="max-w-2xl rounded-sm border border-[#efdcd8] bg-white p-8">
            <p className="text-[11px] uppercase tracking-[0.1em] text-[#3f7a4a]">Booked and confirmed</p>
            <h3 className="mt-2 font-display text-[24px] text-[#232122]">{done.name}</h3>
            <p className="mt-2 text-[14px] text-[#232122]">{done.service}</p>
            <p className="mt-1 text-[14px] text-[#8d8e8f]">
              {formatDayTime(done.at)} · {done.therapist}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-5">
              <button type="button" onClick={reset} className={primary}>
                Book another
              </button>
              <Link href="/dashboard/bookings" className={linkBtn}>
                See all bookings
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex max-w-2xl flex-col gap-6">
            <Section n={1} title="Client" hint="Search by name, email or phone number, or add someone new.">
              {client ? (
                <div className="flex items-center justify-between rounded-sm border border-[#efdcd8] bg-[#faf6f5] px-4 py-3">
                  <div>
                    <p className="text-[14px] text-[#232122]">{client.name ?? "No name"}</p>
                    <p className="text-[12px] text-[#8d8e8f]">{[client.phone, client.email].filter(Boolean).join(" · ") || "No contact details"}</p>
                  </div>
                  <button type="button" onClick={() => setClient(null)} className={linkBtn}>
                    Change
                  </button>
                </div>
              ) : adding ? (
                <>
                  <div>
                    <label className={label} htmlFor="nc-name">Name</label>
                    <input id="nc-name" className={input} value={newClient.name} onChange={(e) => setNewClient({ ...newClient, name: e.target.value })} />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className={label} htmlFor="nc-phone">Phone</label>
                      <input id="nc-phone" type="tel" className={input} value={newClient.phone} onChange={(e) => setNewClient({ ...newClient, phone: e.target.value })} />
                    </div>
                    <div>
                      <label className={label} htmlFor="nc-email">Email (optional)</label>
                      <input id="nc-email" type="email" className={input} value={newClient.email} onChange={(e) => setNewClient({ ...newClient, email: e.target.value })} />
                    </div>
                  </div>
                  <p className="text-[12px] text-[#8d8e8f]">
                    If you add their email and phone, they can later join on the website with the same email and number to see this booking and collect their points.
                  </p>
                  <button type="button" onClick={() => setAdding(false)} className={`${linkBtn} self-start`}>
                    ← Search existing clients
                  </button>
                </>
              ) : (
                <>
                  <input
                    className={input}
                    placeholder="Start typing a name, email or number…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search clients"
                  />
                  {term.length >= 2 && (
                    <ul className="divide-y divide-[#efdcd8] rounded-sm border border-[#efdcd8]">
                      {searching && !matches ? (
                        <li className="px-4 py-3 text-[13px] text-[#8d8e8f]">Searching…</li>
                      ) : matches && matches.length > 0 ? (
                        matches.slice(0, 8).map((c) => (
                          <li key={c.id}>
                            <button
                              type="button"
                              onClick={() => setClient({ id: c.id, name: c.name, email: c.email, phone: c.phone })}
                              className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-[#faf6f5]"
                            >
                              <span className="text-[14px] text-[#232122]">{c.name ?? "No name"}</span>
                              <span className="text-[12px] text-[#8d8e8f]">{c.phone ?? c.email}</span>
                            </button>
                          </li>
                        ))
                      ) : (
                        <li className="px-4 py-3 text-[13px] text-[#8d8e8f]">No client found.</li>
                      )}
                    </ul>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(true);
                      setNewClient((n) => ({ ...n, name: n.name || (/\d/.test(term) || term.includes("@") ? "" : term) }));
                    }}
                    className={`${linkBtn} self-start`}
                  >
                    + New client
                  </button>
                </>
              )}
            </Section>

            <Section n={2} title="Treatment">
              <div>
                <label className={label} htmlFor="service">Treatment</label>
                <select
                  id="service"
                  className={input}
                  value={serviceId}
                  onChange={(e) => {
                    setServiceId(e.target.value);
                    setStaffId(ANY);
                    setAt(null);
                  }}
                >
                  <option value="">Choose a treatment…</option>
                  {groupByCategory(services ?? []).map(([cat, rows]) => (
                    <optgroup key={cat} label={cat}>
                      {rows.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} · {formatDuration(s.durationMins)} · {formatPrice(s.price, s.priceFrom)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              {service && (
                <div>
                  <label className={label} htmlFor="staff">Therapist</label>
                  {noTeam ? (
                    <p className="text-[13px] text-[#8d8e8f]">Nobody is set up for this treatment yet, so any time within opening hours can be booked.</p>
                  ) : (
                    <select
                      id="staff"
                      className={input}
                      value={staffId}
                      onChange={(e) => {
                        setStaffId(e.target.value);
                        setAt(null);
                      }}
                    >
                      <option value={ANY}>Any available therapist</option>
                      {(trained ?? []).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.user.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}
            </Section>

            <Section n={3} title="Day and time" hint={service ? bookableDaysLabel(service.bookableDays) ?? undefined : "Choose a treatment first."}>
              {service && (
                <>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {days.map((d) => {
                      const active = dayKey(d) === dayKey(day);
                      const closed = !bookableOn(service.bookableDays, d) || (salonHours ? !isOpenOn(salonHours, d) : false);
                      return (
                        <button
                          key={dayKey(d)}
                          type="button"
                          disabled={closed}
                          aria-pressed={active}
                          onClick={() => {
                            setDay(d);
                            setAt(null);
                          }}
                          className={`flex w-[58px] shrink-0 flex-col items-center rounded-sm border py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                            active ? "border-[#232122] bg-[#232122] text-white" : "border-[#efdcd8] bg-white text-[#232122] hover:border-[#fe329c]"
                          }`}
                        >
                          <span className={`text-[9px] uppercase tracking-[0.14em] ${active ? "text-white/70" : "text-[#8d8e8f]"}`}>
                            {d.toLocaleDateString("en-ZA", { weekday: "short" })}
                          </span>
                          <span className="font-display text-[20px] leading-tight">{d.getDate()}</span>
                          <span className={`text-[9px] uppercase tracking-[0.14em] ${active ? "text-white/70" : "text-[#8d8e8f]"}`}>
                            {d.toLocaleDateString("en-ZA", { month: "short" })}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {slotsLoading ? (
                    <p className="text-[13px] text-[#8d8e8f]">Loading times…</p>
                  ) : slots.length === 0 ? (
                    <p className="text-[13px] text-[#8d8e8f]">No free times on this day. Try another day or therapist.</p>
                  ) : (
                    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                      {slots.map((iso) => (
                        <button
                          key={iso}
                          type="button"
                          aria-pressed={at === iso}
                          onClick={() => setAt(iso)}
                          className={`rounded-sm border py-2.5 text-[14px] tabular-nums transition-colors ${
                            at === iso ? "border-[#fe329c] bg-[#fe329c] text-white" : "border-[#efdcd8] bg-white text-[#232122] hover:border-[#fe329c]"
                          }`}
                        >
                          {formatTime(iso)}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </Section>

            <Section n={4} title="Notes" hint="Optional, e.g. allergies or a special request.">
              <textarea className={`${input} min-h-[80px]`} value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Notes" />
            </Section>

            {create.error && <p className="text-[13px] text-[#b45309]">{create.error.message}</p>}
            <div className="flex items-center gap-4">
              <button type="button" disabled={!ready || create.isPending} onClick={book} className={primary}>
                {create.isPending ? "Booking…" : at ? `Book for ${formatTime(at)}` : "Book appointment"}
              </button>
              {!ready && (
                <span className="text-[12px] text-[#8d8e8f]">
                  {adding && newClient.email.trim() && !newClient.phone.trim() ? "Add their phone number with the email." : "Choose a client, treatment and time."}
                </span>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
