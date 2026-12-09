"use client";

import { useState } from "react";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { PageHeader, Section, inputCls, labelCls, primaryBtn } from "@/components/dashboard/ui";
import { trpc } from "@/lib/trpc";
import { formatRand } from "@/lib/format";

type Lookup = {
  usable: boolean;
  reason: string | null;
  voucher: { id: string; code: string; discountValue: number; status: string; client: { name: string | null } };
};

const STATUS: Record<string, string> = { active: "Ready to use", redeemed: "Already used", expired: "Expired", void: "Cancelled" };

export default function VouchersPage() {
  const utils = trpc.useUtils();
  const [code, setCode] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [error, setError] = useState("");
  const [applied, setApplied] = useState(false);
  const [checking, setChecking] = useState(false);

  const apply = trpc.loyalty.applyVoucherCode.useMutation({
    onSuccess: () => { setApplied(true); setError(""); },
    onError: (e) => setError(e.message),
  });

  async function check(e?: React.FormEvent) {
    e?.preventDefault();
    setError(""); setLookup(null); setApplied(false); setChecking(true);
    try {
      const res = await utils.loyalty.validateVoucherCode.fetch({ code: code.trim() });
      setLookup(res as Lookup);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Voucher not found.");
    } finally {
      setChecking(false);
    }
  }

  const value = lookup ? formatRand(lookup.voucher.discountValue) : "";

  return (
    <div className="flex min-h-screen bg-[#faf6f5]">
      <DashboardSidebar />
      <main className="flex-1 overflow-auto p-8">
        <PageHeader title="Vouchers" lede="When a client pays with a loyalty voucher, check the code here, then take the amount off their bill." />

        <div className="flex max-w-xl flex-col gap-6">
          <Section title="Redeem a voucher" hint="The code is on the voucher in the client's account, e.g. VIV-AB12-CD34.">
            <form onSubmit={check}>
              <label className={labelCls} htmlFor="v-code">Voucher code</label>
              <div className="flex gap-2">
                <input
                  id="v-code"
                  value={code}
                  onChange={(e) => { setCode(e.target.value.toUpperCase()); setLookup(null); setApplied(false); setError(""); }}
                  placeholder="VIV-XXXX-XXXX"
                  autoComplete="off"
                  className={`${inputCls} font-mono tracking-[0.12em]`}
                />
                <button type="submit" disabled={code.trim().length < 3 || checking} className={`${primaryBtn} shrink-0`}>
                  {checking ? "Checking…" : "Check"}
                </button>
              </div>
            </form>

            {error && <p className="text-[13px] text-[#b45309]">{error}</p>}

            {lookup && (
              <div className="border-t border-[#efdcd8] pt-5">
                <div className="mb-1 flex items-baseline justify-between gap-4">
                  <span className="font-display text-[32px] text-[#232122]">{value} off</span>
                  <span
                    className={`rounded-sm px-2 py-1 text-[10px] uppercase tracking-[0.12em] ${
                      lookup.usable ? "bg-[#232122] text-white" : "border border-[#efdcd8] text-[#8d8e8f]"
                    }`}
                  >
                    {STATUS[lookup.voucher.status] ?? lookup.voucher.status}
                  </span>
                </div>
                <p className="mb-5 text-[13px] text-[#8d8e8f]">Client: {lookup.voucher.client?.name ?? "Unknown"}</p>

                {applied ? (
                  <p className="text-[14px] text-[#3f7a4a]">✓ Voucher used. Take {value} off the bill.</p>
                ) : lookup.usable ? (
                  <button type="button" onClick={() => apply.mutate({ code: code.trim() })} disabled={apply.isPending} className={primaryBtn}>
                    {apply.isPending ? "Applying…" : `Use voucher · ${value} off`}
                  </button>
                ) : (
                  <p className="text-[13px] text-[#b45309]">{lookup.reason}</p>
                )}
              </div>
            )}
          </Section>
        </div>
      </main>
    </div>
  );
}
