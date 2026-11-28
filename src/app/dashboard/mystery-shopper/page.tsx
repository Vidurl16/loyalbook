"use client";

import { useState } from "react";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { trpc } from "@/lib/trpc";
import { formatRand } from "@/lib/format";
import type { RouterOutputs } from "@/lib/trpc";

const SPA_ID = process.env.NEXT_PUBLIC_SPA_ID ?? "";
const LOCATION_ID = process.env.NEXT_PUBLIC_LOCATION_ID ?? "";

type Visit = RouterOutputs["mysteryShoppers"]["listForAdmin"][number];

const card = "rounded-sm border border-[#efdcd8] bg-white";
const input = "w-full rounded-sm border border-[#efdcd8] bg-[#faf6f5] px-3 py-2 text-[14px] text-[#232122] outline-none focus:border-[#fe329c]";
const label = "mb-1.5 block text-[11px] uppercase tracking-[0.1em] text-[#c98d82]";
const th = "px-4 py-3 text-left text-[11px] font-normal uppercase tracking-[0.1em] text-[#8d8e8f]";

const VISIT_STATUS: Record<string, { label: string; cls: string }> = {
  applied: { label: "Visit planned", cls: "bg-[#f4f1f0] text-[#6b6668]" },
  scheduled: { label: "Visit planned", cls: "bg-[#f4f1f0] text-[#6b6668]" },
  completed: { label: "Review in", cls: "bg-[#fde7f2] text-[#d41d7f]" },
  approved: { label: "To reimburse", cls: "bg-[#fff4e0] text-[#a5650b]" },
  reimbursed: { label: "Reimbursed", cls: "bg-[#e8f5ec] text-[#2f7a48]" },
  rejected: { label: "Rejected", cls: "bg-[#f4f1f0] text-[#8d8e8f]" },
};

const ENTRY_STATUS: Record<string, { label: string; cls: string }> = {
  entered: { label: "Unverified", cls: "bg-[#f4f1f0] text-[#8d8e8f]" },
  verified: { label: "Not chosen", cls: "bg-[#f4f1f0] text-[#6b6668]" },
  selected: { label: "Chosen", cls: "bg-[#fde7f2] text-[#d41d7f]" },
  redeemed: { label: "Done", cls: "bg-[#e8f5ec] text-[#2f7a48]" },
  expired: { label: "Expired", cls: "bg-[#f4f1f0] text-[#8d8e8f]" },
};

const RATINGS: [keyof Visit, string][] = [
  ["overallRating", "Overall"],
  ["firstImpressionRating", "Welcome"],
  ["cleanlinessRating", "Cleanliness"],
  ["treatmentQualityRating", "Treatment"],
  ["staffFriendlinessRating", "Friendliness"],
  ["productKnowledgeRating", "Product knowledge"],
  ["valueRating", "Value"],
];

const day = (d: Date | string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" }) : "—";

function Badge({ s }: { s: { label: string; cls: string } }) {
  return <span className={`inline-block rounded-sm px-2 py-1 text-[11px] uppercase tracking-[0.08em] ${s.cls}`}>{s.label}</span>;
}

function Stars({ n }: { n: number | null | undefined }) {
  if (!n) return <span className="text-[#8d8e8f]">—</span>;
  return (
    <span aria-label={`${n} of 5`} className="tracking-[2px]">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= n ? "text-[#fe329c]" : "text-[#efdcd8]"}>★</span>
      ))}
    </span>
  );
}

export default function MysteryShopperAdminPage() {
  const visits = trpc.mysteryShoppers.listForAdmin.useQuery({ locationId: LOCATION_ID }, { retry: false, enabled: !!LOCATION_ID });
  const entries = trpc.mysteryShopper.listEntries.useQuery({ spaId: SPA_ID }, { retry: false });
  const forbidden = visits.error?.data?.code === "FORBIDDEN" || entries.error?.data?.code === "FORBIDDEN";

  const toAction = (visits.data ?? []).filter((v) => v.status === "completed" || v.status === "approved");
  const rest = (visits.data ?? []).filter((v) => v.status !== "completed" && v.status !== "approved");

  return (
    <div className="flex min-h-screen bg-[#faf6f5]">
      <DashboardSidebar />
      <main className="flex-1 overflow-auto p-8">
        <div className="mb-8 max-w-4xl">
          <h2 className="font-display text-[28px] text-[#232122]">Secret Shopper</h2>
          <p className="mt-1 text-[13px] text-[#8d8e8f]">
            Owner only. Your team never sees who entered or who was chosen, so their reviews stay honest.
          </p>
        </div>

        {forbidden ? (
          <div className={`${card} max-w-4xl px-5 py-4 text-[14px] text-[#6b6668]`}>This page is visible to the salon owner only.</div>
        ) : (
          <div className="flex max-w-4xl flex-col gap-10">
            <section>
              <h3 className="mb-1 text-[13px] uppercase tracking-[0.1em] text-[#232122]">Reviews to action</h3>
              <p className="mb-4 text-[12px] text-[#8d8e8f]">Read the review, approve the amount to reimburse, then mark it paid once settled.</p>
              {visits.isLoading ? (
                <p className="text-[14px] text-[#8d8e8f]">Loading…</p>
              ) : toAction.length === 0 ? (
                <div className={`${card} px-5 py-6 text-center text-[14px] text-[#8d8e8f]`}>Nothing waiting. New reviews appear here as soon as a shopper submits.</div>
              ) : (
                <div className="flex flex-col gap-4">
                  {toAction.map((v) => (
                    <VisitCard key={v.id} visit={v} defaultOpen />
                  ))}
                </div>
              )}
            </section>

            {rest.length > 0 && (
              <section>
                <h3 className="mb-4 text-[13px] uppercase tracking-[0.1em] text-[#232122]">All visits</h3>
                <div className="flex flex-col gap-3">
                  {rest.map((v) => (
                    <VisitCard key={v.id} visit={v} />
                  ))}
                </div>
              </section>
            )}

            <section>
              <h3 className="mb-1 text-[13px] uppercase tracking-[0.1em] text-[#232122]">Entries</h3>
              <p className="mb-4 text-[12px] text-[#8d8e8f]">Everyone who entered from the website. Chosen shoppers can then register a visit.</p>
              <div className={`${card} overflow-x-auto`}>
                <table className="w-full text-[13px]">
                  <thead className="border-b border-[#efdcd8]">
                    <tr>
                      <th className={th}>Name</th>
                      <th className={th}>Contact</th>
                      <th className={th}>Outcome</th>
                      <th className={th}>Status</th>
                      <th className={th}>Entered</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.data?.map((e) => (
                      <tr key={e.id} className="border-b border-[#f4ecea] last:border-0">
                        <td className="px-4 py-3 text-[#232122]">{e.name}</td>
                        <td className="px-4 py-3 text-[#6b6668]">
                          {e.email}
                          {e.phone ? <span className="block text-[12px] text-[#8d8e8f]">{e.phone}</span> : null}
                        </td>
                        <td className="px-4 py-3 text-[#4a4547]">{e.prize ?? "—"}</td>
                        <td className="px-4 py-3">
                          <Badge s={ENTRY_STATUS[e.status] ?? { label: e.status, cls: "bg-[#f4f1f0] text-[#6b6668]" }} />
                        </td>
                        <td className="px-4 py-3 text-[#8d8e8f]">{day(e.createdAt)}</td>
                      </tr>
                    ))}
                    {entries.data?.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-[#8d8e8f]">
                          No entries yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function VisitCard({ visit: v, defaultOpen = false }: { visit: Visit; defaultOpen?: boolean }) {
  const utils = trpc.useUtils();
  const refresh = () => utils.mysteryShoppers.listForAdmin.invalidate();
  const [open, setOpen] = useState(defaultOpen);
  const [amount, setAmount] = useState(v.receiptAmount ? String(v.receiptAmount) : "");
  const [notes, setNotes] = useState(v.adminNotes ?? "");

  const approve = trpc.mysteryShoppers.approve.useMutation({ onSuccess: refresh });
  const reimburse = trpc.mysteryShoppers.markReimbursed.useMutation({ onSuccess: refresh });
  const reject = trpc.mysteryShoppers.reject.useMutation({ onSuccess: refresh });
  const error = approve.error ?? reimburse.error ?? reject.error;
  const submitted = !!v.submittedAt;

  return (
    <article className={card}>
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4 text-left">
        <div className="min-w-[180px] flex-1">
          <p className="text-[15px] text-[#232122]">{v.client.name ?? v.client.email}</p>
          <p className="text-[12px] text-[#8d8e8f]">
            {v.serviceToEvaluate ?? "Any treatment"} · {submitted ? `visited ${day(v.visitedAt)}` : `registered ${day(v.createdAt)}`}
          </p>
        </div>
        <Stars n={v.overallRating} />
        <span className="w-20 text-right text-[14px] text-[#232122]">{v.receiptAmount != null ? formatRand(v.receiptAmount) : "—"}</span>
        <Badge s={VISIT_STATUS[v.status] ?? { label: v.status, cls: "bg-[#f4f1f0] text-[#6b6668]" }} />
        <span className="text-[#8d8e8f]" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>

      {open && (
        <div className="border-t border-[#f4ecea] px-5 py-5">
          <p className="mb-4 text-[12px] text-[#8d8e8f]">
            {v.client.email}
            {v.client.phone ? ` · ${v.client.phone}` : ""}
            {v.plannedVisitDate ? ` · planned for ${day(v.plannedVisitDate)}` : ""}
          </p>

          {submitted ? (
            <>
              <div className="mb-5 grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-4">
                {RATINGS.map(([k, l]) => (
                  <div key={k}>
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[#c98d82]">{l}</p>
                    <Stars n={v[k] as number | null} />
                  </div>
                ))}
                <div>
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[#c98d82]">Would return</p>
                  <p className="text-[14px] text-[#232122]">{v.wouldReturn == null ? "—" : v.wouldReturn ? "Yes" : "No"}</p>
                </div>
              </div>
              {(
                [
                  ["What stood out", v.highlightsFeedback],
                  ["What could be better", v.improvementFeedback],
                  ["About the team", v.staffFeedback],
                ] as const
              )
                .filter(([, t]) => t)
                .map(([l, t]) => (
                  <div key={l} className="mb-4">
                    <p className={label}>{l}</p>
                    <p className="whitespace-pre-line text-[14px] leading-relaxed text-[#4a4547]">{t}</p>
                  </div>
                ))}
              {v.receiptUrl && (
                <a href={v.receiptUrl} target="_blank" rel="noopener noreferrer" className="text-[13px] text-[#d41d7f] hover:underline">
                  View receipt ↗
                </a>
              )}
            </>
          ) : (
            <p className="text-[14px] text-[#6b6668]">{v.preVisitNotes || "Visit registered. The review appears here once it's submitted."}</p>
          )}

          {v.status === "completed" && (
            <div className="mt-6 grid gap-4 border-t border-[#f4ecea] pt-5 sm:grid-cols-[160px_1fr]">
              <div>
                <label className={label} htmlFor={`amt-${v.id}`}>
                  Reimburse (R)
                </label>
                <input id={`amt-${v.id}`} className={input} type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor={`notes-${v.id}`}>
                  Notes (only you see these)
                </label>
                <input id={`notes-${v.id}`} className={input} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <div className="flex gap-3 sm:col-span-2">
                <button
                  onClick={() => approve.mutate({ visitId: v.id, reimbursementAmount: Number(amount), adminNotes: notes || undefined })}
                  disabled={!(Number(amount) > 0) || approve.isPending}
                  className="rounded-sm bg-[#232122] px-6 py-2.5 text-[12px] uppercase tracking-[0.1em] text-white disabled:opacity-50"
                >
                  {approve.isPending ? "Approving…" : "Approve"}
                </button>
                <button
                  onClick={() => {
                    if (confirm("Reject this review? The shopper won't be reimbursed.")) reject.mutate({ visitId: v.id, adminNotes: notes || undefined });
                  }}
                  disabled={reject.isPending}
                  className="rounded-sm border border-[#efdcd8] px-6 py-2.5 text-[12px] uppercase tracking-[0.1em] text-[#6b6668] hover:border-[#d41d7f] hover:text-[#d41d7f]"
                >
                  Reject
                </button>
              </div>
            </div>
          )}

          {v.status === "approved" && (
            <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[#f4ecea] pt-5">
              <p className="text-[14px] text-[#232122]">
                Approved: reimburse <b>{formatRand(v.reimbursementAmount ?? 0)}</b>
                {v.adminNotes ? <span className="text-[#8d8e8f]"> · {v.adminNotes}</span> : null}
              </p>
              <button
                onClick={() => reimburse.mutate({ visitId: v.id })}
                disabled={reimburse.isPending}
                className="rounded-sm bg-[#d41d7f] px-6 py-2.5 text-[12px] uppercase tracking-[0.1em] text-white disabled:opacity-50"
              >
                {reimburse.isPending ? "Saving…" : "Mark reimbursed"}
              </button>
            </div>
          )}

          {v.status === "reimbursed" && (
            <p className="mt-5 text-[13px] text-[#2f7a48]">
              Reimbursed {formatRand(v.reimbursementAmount ?? 0)} on {day(v.reimbursedAt)}.
            </p>
          )}

          {error && <p className="mt-3 text-[13px] text-red-600">{error.message}</p>}
        </div>
      )}
    </article>
  );
}
