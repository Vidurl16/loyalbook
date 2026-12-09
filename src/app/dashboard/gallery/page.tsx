"use client";

import { useState } from "react";
import { DashboardSidebar } from "@/components/dashboard/Sidebar";
import { ImageUpload } from "@/components/dashboard/ImageUpload";
import { DeleteButton, PageHeader, PublishToggle, Section, inputCls, labelCls, primaryBtn } from "@/components/dashboard/ui";
import { trpc } from "@/lib/trpc";
import { formatPrice } from "@/lib/format";

const LOCATION_ID = process.env.NEXT_PUBLIC_LOCATION_ID!;

const empty = { category: "", title: "", therapist: "", price: 0, durationMins: 0, description: "", imageUrl: "" };

export default function GalleryAdminPage() {
  const utils = trpc.useUtils();
  const { data: items, isLoading } = trpc.gallery.adminList.useQuery({ locationId: LOCATION_ID });
  const [form, setForm] = useState(empty);

  const invalidate = () => utils.gallery.adminList.invalidate();
  const create = trpc.gallery.create.useMutation({ onSuccess: () => { invalidate(); setForm(empty); } });
  const update = trpc.gallery.update.useMutation({ onSuccess: invalidate });
  const del = trpc.gallery.delete.useMutation({ onSuccess: invalidate });
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: k === "price" ? Number(e.target.value) : e.target.value }));

  return (
    <div className="flex min-h-screen bg-[#faf6f5]">
      <DashboardSidebar />
      <main className="flex-1 overflow-auto p-8">
        <PageHeader title="Gallery" lede="The photos on the website's Gallery page. Only published photos are shown." />

        <div className="flex max-w-4xl flex-col gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              create.mutate({ locationId: LOCATION_ID, ...form, imageUrl: form.imageUrl || undefined });
            }}
          >
            <Section title="Add a photo" hint="Upload the photo, give it a title, and it goes live straight away.">
              <ImageUpload folder="gallery" value={form.imageUrl} onUploaded={(url) => setForm((f) => ({ ...f, imageUrl: url }))} label="Photo" />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="g-title">Title</label>
                  <input id="g-title" required value={form.title} onChange={set("title")} placeholder="e.g. Gel overlay with French tips" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="g-cat">Category</label>
                  <input id="g-cat" value={form.category} onChange={set("category")} placeholder="e.g. Nails" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="g-ther">Therapist (optional)</label>
                  <input id="g-ther" value={form.therapist} onChange={set("therapist")} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="g-price">Price in Rand (optional)</label>
                  <input id="g-price" type="number" min={0} value={form.price || ""} onChange={set("price")} className={inputCls} />
                </div>
              </div>
              <div>
                <button type="submit" disabled={create.isPending || !form.title.trim()} className={primaryBtn}>
                  {create.isPending ? "Adding…" : "Add to gallery"}
                </button>
                {create.error && <p className="mt-2 text-[13px] text-[#b45309]">{create.error.message}</p>}
              </div>
            </Section>
          </form>

          <Section title={`Photos${items ? ` (${items.length})` : ""}`} hint="Click Published to hide a photo without deleting it.">
            {isLoading ? (
              <p className="text-[13px] text-[#8d8e8f]">Loading…</p>
            ) : items?.length === 0 ? (
              <p className="text-[13px] text-[#8d8e8f]">No photos yet. Add your first one above.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {items?.map((it) => (
                  <div key={it.id} className={`overflow-hidden rounded-sm border border-[#efdcd8] ${it.isPublished ? "" : "opacity-60"}`}>
                    <div className="aspect-[4/3] bg-[#faf6f5]">
                      {it.imageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={it.imageUrl} alt={it.title} className="h-full w-full object-cover" />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="truncate text-[14px] text-[#232122]">{it.title}</p>
                      <p className="mb-3 truncate text-[12px] text-[#8d8e8f]">
                        {[it.category, it.therapist, it.price ? formatPrice(it.price) : ""].filter(Boolean).join(" · ") || " "}
                      </p>
                      <div className="flex items-center justify-between">
                        <PublishToggle published={it.isPublished} onToggle={() => update.mutate({ id: it.id, isPublished: !it.isPublished })} />
                        <DeleteButton what="photo" onDelete={() => del.mutate({ id: it.id })} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>
      </main>
    </div>
  );
}
