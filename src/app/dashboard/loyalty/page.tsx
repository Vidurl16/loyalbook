"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import type { LoyaltyConfig } from "@prisma/client";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { trpc } from "@/lib/trpc";
import { pointsEarnedFor, pointsToRand } from "@/lib/points";
import { formatRand } from "@/lib/format";

const SPA_ID = process.env.NEXT_PUBLIC_SPA_ID ?? "";

const input = "w-full rounded-sm border border-[#efdcd8] bg-[#faf6f5] px-3 py-2.5 text-[14px] text-[#232122] outline-none focus:border-[#fe329c]";
const inline = "w-24 rounded-sm border border-[#efdcd8] bg-[#faf6f5] px-3 py-2 text-center text-[14px] text-[#232122] outline-none focus:border-[#fe329c]";
const label = "mb-2 block text-[11px] uppercase tracking-[0.1em] text-[#c98d82]";

type Form = Pick<
  LoyaltyConfig,
  | "pointsPerUnit"
  | "currencyUnitAmount"
  | "redemptionRate"
  | "redemptionValue"
  | "minRedeem"
  | "voucherExpiryDays"
  | "birthdayBonus"
  | "rebookingBonus"
  | "rebookingWindowDays"
  | "expiryDays"
>;

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-sm border border-[#efdcd8] bg-white p-6">
      <h3 className="text-[13px] uppercase tracking-[0.1em] text-[#232122]">{title}</h3>
      {hint && <p className="mt-1 text-[12px] text-[#8d8e8f]">{hint}</p>}
      <div className="mt-5 flex flex-col gap-4">{children}</div>
    </section>
  );
}

export default function LoyaltyConfigPage() {
  useSession({ required: true });
  const { data: config, isLoading } = trpc.loyalty.getConfig.useQuery({ spaId: SPA_ID }, { enabled: !!SPA_ID });

  return (
    <div className="flex min-h-screen bg-[#faf6f5]">
      <DashboardSidebar />
      <main className="flex-1 overflow-auto p-8">
        <div className="mb-8">
          <h2 className="font-display text-[28px] text-[#232122]">Loyalty</h2>
          <p className="mt-1 text-[13px] text-[#8d8e8f]">How clients earn points, and what those points are worth at the till.</p>
        </div>
        {isLoading || !config ? <p className="text-[14px] text-[#8d8e8f]">Loading…</p> : <LoyaltyForm key={config.id} config={config} />}
      </main>
    </div>
  );
}

function LoyaltyForm({ config }: { config: LoyaltyConfig }) {
  const utils = trpc.useUtils();
  const update = trpc.loyalty.updateConfig.useMutation({ onSuccess: () => utils.loyalty.getConfig.invalidate() });
  const [form, setForm] = useState<Form>({
    pointsPerUnit: config.pointsPerUnit,
    currencyUnitAmount: config.currencyUnitAmount,
    redemptionRate: config.redemptionRate,
    redemptionValue: config.redemptionValue,
    minRedeem: config.minRedeem,
    voucherExpiryDays: config.voucherExpiryDays,
    birthdayBonus: config.birthdayBonus,
    rebookingBonus: config.rebookingBonus,
    rebookingWindowDays: config.rebookingWindowDays,
    expiryDays: config.expiryDays,
  });
  const [saved, setSaved] = useState(false);

  const num = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value === "" ? (k === "expiryDays" ? null : 0) : Number(e.target.value) }));

  const valid =
    form.currencyUnitAmount > 0 && form.pointsPerUnit >= 0 && form.redemptionRate > 0 && form.redemptionValue > 0 && form.minRedeem > 0 && form.voucherExpiryDays > 0;

  // A worked example so the owner can see what the numbers mean before saving.
  const sample = 500;
  const earned = pointsEarnedFor(sample, form);
  const earnedWorth = pointsToRand(earned, form);
  const minWorth = pointsToRand(form.minRedeem, form);
  const visitsToVoucher = earned > 0 ? Math.ceil(form.minRedeem / earned) : null;
  const pctBack = earnedWorth > 0 ? Math.round((earnedWorth / sample) * 1000) / 10 : 0;

  async function save() {
    await update.mutateAsync({ spaId: SPA_ID, ...form });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Section title="Earning" hint="Points are added automatically when a booking is marked Complete.">
        <p className="flex flex-wrap items-center gap-2 text-[14px] text-[#4a4547]">
          Earn
          <input aria-label="Points earned" className={inline} type="number" min={0} value={form.pointsPerUnit} onChange={num("pointsPerUnit")} />
          points for every R
          <input aria-label="Rand spent" className={inline} type="number" min={1} value={form.currencyUnitAmount} onChange={num("currencyUnitAmount")} />
          spent.
        </p>
      </Section>

      <Section title="Vouchers" hint="Clients turn points into a one-time code and show it at the till.">
        <p className="flex flex-wrap items-center gap-2 text-[14px] text-[#4a4547]">
          <input aria-label="Points" className={inline} type="number" min={1} value={form.redemptionRate} onChange={num("redemptionRate")} />
          points are worth R
          <input aria-label="Rand value" className={inline} type="number" min={1} value={form.redemptionValue} onChange={num("redemptionValue")} />
          off the bill.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={label}>Smallest voucher (points)</label>
            <input className={input} type="number" min={1} value={form.minRedeem} onChange={num("minRedeem")} />
          </div>
          <div>
            <label className={label}>Voucher valid for (days)</label>
            <input className={input} type="number" min={1} value={form.voucherExpiryDays} onChange={num("voucherExpiryDays")} />
          </div>
        </div>
      </Section>

      <Section title="Bonuses">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className={label}>Birthday bonus (points)</label>
            <input className={input} type="number" min={0} value={form.birthdayBonus} onChange={num("birthdayBonus")} />
          </div>
          <div>
            <label className={label}>Rebooking bonus (points)</label>
            <input className={input} type="number" min={0} value={form.rebookingBonus} onChange={num("rebookingBonus")} />
          </div>
          <div>
            <label className={label}>If back within (days)</label>
            <input className={input} type="number" min={1} value={form.rebookingWindowDays} onChange={num("rebookingWindowDays")} />
          </div>
        </div>
        <div>
          <label className={label}>Points expire after (days)</label>
          <input className={input} type="number" min={1} placeholder="Leave blank so points never expire" value={form.expiryDays ?? ""} onChange={num("expiryDays")} />
        </div>
      </Section>

      <section className="rounded-sm border-l-2 border-[#fe329c] bg-[#fbf3f2] p-6">
        <h3 className="text-[11px] uppercase tracking-[0.2em] text-[#d41d7f]">What this means for a client</h3>
        <ul className="mt-3 space-y-1.5 text-[14px] leading-relaxed text-[#4a4547]">
          <li>
            A {formatRand(sample)} treatment earns <b>{earned.toLocaleString("en-ZA")} points</b>, worth {formatRand(earnedWorth)} later
            {pctBack > 0 && <> (about {pctBack}% back)</>}.
          </li>
          <li>
            The smallest voucher is {form.minRedeem.toLocaleString("en-ZA")} points = <b>{formatRand(minWorth)} off</b>
            {visitsToVoucher && <>, roughly {visitsToVoucher} {visitsToVoucher === 1 ? "visit" : "visits"} of that size</>}.
          </li>
          <li>Clients keep the points they already have. Voucher codes already issued keep their Rand value.</li>
        </ul>
      </section>

      <div className="flex items-center gap-4">
        <button onClick={save} disabled={update.isPending || !valid} className="rounded-sm bg-[#232122] px-7 py-3 text-[12px] uppercase tracking-[0.1em] text-white disabled:opacity-60">
          {update.isPending ? "Saving…" : "Save changes"}
        </button>
        {saved && <span className="text-[13px] text-[#d41d7f]">✓ Saved.</span>}
        {!valid && <span className="text-[13px] text-[#8d8e8f]">Every amount except the bonuses needs to be above zero.</span>}
        {update.isError && <span className="text-[13px] text-red-600">Failed to save. Try again.</span>}
      </div>
    </div>
  );
}
