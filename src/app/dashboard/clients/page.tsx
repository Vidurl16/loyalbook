"use client";

import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { PageHeader, inputCls } from "@/components/dashboard/ui";

const SPA_ID = process.env.NEXT_PUBLIC_SPA_ID!;

type Client = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  _count: { appointments: number };
  loyaltyAccount: { balance: number; lifetimeEarned: number } | null;
};

function AdjustPointsModal({ client, onClose }: { client: Client; onClose: () => void }) {
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<"add" | "remove" | "redeem">("add");
  const utils = trpc.useUtils();

  const adjust = trpc.loyalty.adjustPoints.useMutation({
    onSuccess: () => { utils.clients.list.invalidate(); onClose(); },
  });

  const redeem = trpc.loyalty.adminRedeem.useMutation({
    onSuccess: () => { utils.clients.list.invalidate(); onClose(); },
  });

  const pts = parseInt(amount) || 0;
  const randValue = Math.floor(pts / 100) * 10;
  const balance = client.loyaltyAccount?.balance ?? 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pts || pts <= 0) return;
    if (mode === "redeem") {
      redeem.mutate({ clientId: client.id, points: pts, reason: reason || "Redeemed in salon by admin" });
    } else {
      if (!reason.trim()) return;
      adjust.mutate({ clientId: client.id, amount: mode === "add" ? pts : -pts, reason });
    }
  }

  const isPending = adjust.isPending || redeem.isPending;
  const error = adjust.error || redeem.error;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white shadow-xl w-full max-w-md p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <div>
            <h2 className="text-xl font-bold text-black">Manage Points</h2>
            <p className="text-[#8D8E8F] text-sm mt-0.5">{client.name} · {balance.toLocaleString()} pts balance</p>
          </div>
          <button onClick={onClose} className="text-[#8D8E8F] hover:text-black text-xl">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex border border-[#efdcd8] overflow-hidden">
            {(["add", "remove", "redeem"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className="flex-1 py-2.5 text-sm font-semibold transition-colors"
                style={mode === m
                  ? { background: m === "add" ? "#000" : m === "remove" ? "#d41d7f" : "#6d28d9", color: "#fff" }
                  : { background: "#fff", color: "#4A4A4A" }}
              >
                {m === "add" ? "➕ Add" : m === "remove" ? "➖ Remove" : "🎁 Redeem"}
              </button>
            ))}
          </div>

          {mode === "redeem" && (
            <div className="bg-[#faf6f5] border border-[#efdcd8] p-3 text-sm text-[#4A4A4A]">
              100 pts = R10 value · Available: {balance.toLocaleString()} pts (R{Math.floor(balance / 100) * 10} max)
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#8D8E8F] uppercase tracking-wide mb-1.5">Points Amount</label>
            <input
              type="number"
              min={1}
              max={mode !== "add" ? balance : undefined}
              placeholder="e.g. 200"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full border border-[#efdcd8] px-4 py-3 focus:outline-none focus:border-black bg-[#faf6f5] text-black text-sm"
            />
            {mode === "redeem" && pts > 0 && (
              <p className="text-xs text-[#8D8E8F] mt-1">= R{randValue} discount value</p>
            )}
          </div>

          {mode !== "redeem" && (
            <div>
              <label className="block text-xs font-semibold text-[#8D8E8F] uppercase tracking-wide mb-1.5">Reason</label>
              <input
                type="text"
                placeholder="e.g. Goodwill gesture, data correction…"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
                className="w-full border border-[#efdcd8] px-4 py-3 focus:outline-none focus:border-black bg-[#faf6f5] text-black text-sm"
              />
            </div>
          )}

          {mode === "redeem" && (
            <div>
              <label className="block text-xs font-semibold text-[#8D8E8F] uppercase tracking-wide mb-1.5">Note (optional)</label>
              <input
                type="text"
                placeholder="e.g. Redeemed at checkout for treatment discount"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full border border-[#efdcd8] px-4 py-3 focus:outline-none focus:border-black bg-[#faf6f5] text-black text-sm"
              />
            </div>
          )}

          {error && <p className="text-[#d41d7f] text-sm">{error.message}</p>}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 border border-[#efdcd8] text-[#4A4A4A] py-3 text-sm font-medium hover:bg-[#faf6f5]">Cancel</button>
            <button
              type="submit"
              disabled={isPending || (mode !== "add" && pts > balance)}
              className="flex-1 text-white py-3 text-sm font-semibold disabled:opacity-50 transition-opacity"
              style={{ background: mode === "add" ? "#000" : mode === "remove" ? "#d41d7f" : "#6d28d9" }}
            >
              {isPending ? "Saving…" : mode === "add" ? "Add Points" : mode === "remove" ? "Remove Points" : `Redeem ${pts > 0 ? `${pts} pts (R${randValue})` : "Points"}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ClientsPage() {
  const [search, setSearch] = useState("");
  const [adjustingClient, setAdjustingClient] = useState<Client | null>(null);
  const { data: clients } = trpc.clients.list.useQuery({ spaId: SPA_ID, search: search || undefined });

  return (
    <div>
      {adjustingClient && <AdjustPointsModal client={adjustingClient} onClose={() => setAdjustingClient(null)} />}

      <main className="flex-1 px-4 py-6 md:p-8">
        <PageHeader title="Guests" lede={`${clients?.length ?? 0} members. Search to find someone, or adjust their points.`}>
          <input
            type="search"
            placeholder="Search name, email or phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputCls} bg-white md:w-72`}
            aria-label="Search guests"
          />
        </PageHeader>

        {clients?.length === 0 && <p className="py-12 text-center text-[14px] text-[#8d8e8f]">No guests found.</p>}

        {/* Phones: one card per guest */}
        <ul className="divide-y divide-[#efdcd8] rounded-sm border border-[#efdcd8] bg-white md:hidden">
          {clients?.map((c) => (
            <li key={c.id} className="flex items-center gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] text-[#232122]">{c.name ?? "No name"}</p>
                {c.phone ? (
                  <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="text-[13px] text-[#d41d7f]">
                    {c.phone}
                  </a>
                ) : (
                  <p className="truncate text-[12px] text-[#8d8e8f]">{c.email}</p>
                )}
                <p className="mt-1 text-[12px] text-[#8d8e8f]">
                  {c._count.appointments} visit{c._count.appointments === 1 ? "" : "s"} · {(c.loyaltyAccount?.balance ?? 0).toLocaleString("en-ZA")} pts
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustingClient(c as Client)}
                className="shrink-0 rounded-sm border border-[#efdcd8] px-3 py-2 text-[12px] text-[#232122]"
              >
                Adjust pts
              </button>
            </li>
          ))}
        </ul>

        {/* Laptops: table */}
        <div className="hidden overflow-hidden rounded-sm border border-[#efdcd8] bg-white md:block">
          <table className="w-full">
            <thead className="border-b border-[#efdcd8] bg-[#faf6f5]">
              <tr>
                {["Guest", "Contact", "Visits", "Points", ""].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-[11px] uppercase tracking-[0.12em] text-[#8d8e8f]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients?.map((c) => (
                <tr key={c.id} className="border-b border-[#efdcd8] last:border-0 hover:bg-[#faf6f5]/50">
                  <td className="px-5 py-4 text-[14px] text-[#232122]">{c.name}</td>
                  <td className="px-5 py-4">
                    <div className="text-[13px] text-[#4a4547]">{c.email}</div>
                    {c.phone && <div className="text-[12px] text-[#8d8e8f]">{c.phone}</div>}
                  </td>
                  <td className="px-5 py-4 text-[14px] text-[#4a4547]">{c._count.appointments}</td>
                  <td className="px-5 py-4 text-[14px] tabular-nums text-[#232122]">{(c.loyaltyAccount?.balance ?? 0).toLocaleString("en-ZA")}</td>
                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => setAdjustingClient(c as Client)}
                      className="rounded-sm border border-[#efdcd8] px-3 py-1.5 text-[12px] text-[#4a4547] hover:border-[#232122] hover:text-[#232122]"
                    >
                      Adjust pts
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}

