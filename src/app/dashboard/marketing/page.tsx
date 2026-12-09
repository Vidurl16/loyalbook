"use client";

import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { PageHeader, Section, inputCls, labelCls, primaryBtn } from "@/components/dashboard/ui";

const SPA_ID = process.env.NEXT_PUBLIC_SPA_ID!;

export default function MarketingPage() {
  const { data: audience } = trpc.email.audienceCount.useQuery({ spaId: SPA_ID });
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [result, setResult] = useState<{ recipients: number; sent: number } | null>(null);

  const send = trpc.email.sendCampaign.useMutation({
    onSuccess: (r) => { setResult(r); setSubject(""); setBody(""); },
  });

  return (
    <div>
      <main className="flex-1 px-4 py-6 md:p-8">
        <PageHeader
          title="Marketing"
          lede={`Email an offer or news to the ${audience ?? 0} ${audience === 1 ? "client who has" : "clients who have"} agreed to hear from you.`}
        />
        <div className="flex max-w-2xl flex-col gap-6">
          {result && (
            <p className="rounded-sm border border-[#efdcd8] bg-white px-4 py-3 text-[14px] text-[#3f7a4a]">
              ✓ Sent to {result.sent} of {result.recipients} clients.
            </p>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send.mutate({ spaId: SPA_ID, subject, body }); }}>
            <Section title="New email" hint="Sent from the salon's email address. Clients can unsubscribe at any time.">
              <div>
                <label className={labelCls} htmlFor="m-subject">Subject</label>
                <input id="m-subject" value={subject} onChange={(e) => setSubject(e.target.value)} required placeholder="e.g. 20% off gel nails this week" className={inputCls} />
              </div>
              <div>
                <label className={labelCls} htmlFor="m-body">Message</label>
                <textarea id="m-body" value={body} onChange={(e) => setBody(e.target.value)} required rows={8} placeholder="Write your message…" className={inputCls} />
              </div>
              <div>
                <button type="submit" disabled={send.isPending || !subject || !body || !audience} className={primaryBtn}>
                  {send.isPending ? "Sending…" : `Send to ${audience ?? 0} ${audience === 1 ? "client" : "clients"}`}
                </button>
                {send.error && <p className="mt-2 text-[13px] text-[#b45309]">{send.error.message}</p>}
              </div>
            </Section>
          </form>
        </div>
      </main>
    </div>
  );
}
