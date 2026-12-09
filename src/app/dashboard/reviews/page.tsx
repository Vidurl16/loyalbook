"use client";

import { useState } from "react";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { ImageUpload } from "@/components/dashboard/ImageUpload";
import { DeleteButton, PageHeader, PublishToggle, Section, inputCls, labelCls, primaryBtn } from "@/components/dashboard/ui";
import { trpc } from "@/lib/trpc";

const LOCATION_ID = process.env.NEXT_PUBLIC_LOCATION_ID!;

const empty = { authorName: "", rating: 5, body: "", serviceName: "", therapist: "", imageUrl: "", consentToPublish: true };

export default function ReviewsAdminPage() {
  const utils = trpc.useUtils();
  const { data: reviews, isLoading } = trpc.reviews.adminList.useQuery({ locationId: LOCATION_ID });
  const [form, setForm] = useState(empty);

  const invalidate = () => utils.reviews.adminList.invalidate();
  const create = trpc.reviews.create.useMutation({ onSuccess: () => { invalidate(); setForm(empty); } });
  const update = trpc.reviews.update.useMutation({ onSuccess: invalidate });
  const del = trpc.reviews.delete.useMutation({ onSuccess: invalidate });
  const set = (k: "authorName" | "body" | "serviceName" | "therapist") => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="flex min-h-screen bg-[#faf6f5]">
      <DashboardSidebar />
      <main className="flex-1 overflow-auto p-8">
        <PageHeader title="Reviews" lede="Add reviews clients have sent you (WhatsApp, Google, in person). Only published reviews show on the website." />

        <div className="flex max-w-3xl flex-col gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.consentToPublish) return;
              create.mutate({ locationId: LOCATION_ID, ...form, imageUrl: form.imageUrl || undefined });
            }}
          >
            <Section title="Add a review" hint="Only add a review with the client's permission. The tick box below records that.">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="r-name">Client&apos;s name</label>
                  <input id="r-name" required value={form.authorName} onChange={set("authorName")} placeholder="e.g. Ayesha M." className={inputCls} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="r-stars">Stars</label>
                  <select id="r-stars" value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: Number(e.target.value) }))} className={inputCls}>
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {"★".repeat(n)} ({n})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className={labelCls} htmlFor="r-body">Review</label>
                <textarea id="r-body" required rows={4} value={form.body} onChange={set("body")} className={inputCls} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="r-svc">Treatment (optional)</label>
                  <input id="r-svc" value={form.serviceName} onChange={set("serviceName")} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="r-ther">Therapist (optional)</label>
                  <input id="r-ther" value={form.therapist} onChange={set("therapist")} className={inputCls} />
                </div>
              </div>
              <ImageUpload folder="reviews" value={form.imageUrl} onUploaded={(url) => setForm((f) => ({ ...f, imageUrl: url }))} label="Photo (optional)" />
              <label className="flex cursor-pointer items-start gap-3 text-[13px] text-[#232122]">
                <input
                  type="checkbox"
                  checked={form.consentToPublish}
                  onChange={(e) => setForm((f) => ({ ...f, consentToPublish: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 accent-[#fe329c]"
                />
                I have this client&apos;s permission to publish their review and photo.
              </label>
              <div>
                <button type="submit" disabled={create.isPending || !form.consentToPublish} className={primaryBtn}>
                  {create.isPending ? "Adding…" : "Add review"}
                </button>
                {create.error && <p className="mt-2 text-[13px] text-[#b45309]">{create.error.message}</p>}
              </div>
            </Section>
          </form>

          <Section title={`Reviews${reviews ? ` (${reviews.length})` : ""}`} hint="Click Published to hide a review without deleting it.">
            {isLoading ? (
              <p className="text-[13px] text-[#8d8e8f]">Loading…</p>
            ) : reviews?.length === 0 ? (
              <p className="text-[13px] text-[#8d8e8f]">No reviews yet. Add your first one above.</p>
            ) : (
              <ul className="divide-y divide-[#efdcd8]">
                {reviews?.map((r) => (
                  <li key={r.id} className={`flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0 ${r.isPublished ? "" : "opacity-60"}`}>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <span className="text-[14px] text-[#232122]">{r.authorName}</span>
                        <span className="text-[12px] text-[#fe329c]" aria-label={`${r.rating} stars`}>
                          {"★".repeat(r.rating)}
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed text-[#8d8e8f]">{r.body}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-3">
                      <PublishToggle published={r.isPublished} onToggle={() => update.mutate({ id: r.id, isPublished: !r.isPublished })} />
                      <DeleteButton what="review" onDelete={() => del.mutate({ id: r.id })} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </main>
    </div>
  );
}
