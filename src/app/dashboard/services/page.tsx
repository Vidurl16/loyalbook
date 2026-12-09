"use client";

import { useMemo, useState } from "react";
import { trpc } from "@/lib/trpc";
import { formatDuration, formatPrice } from "@/lib/format";
import { DAY_SHORT, MENU_CATEGORIES, bookableDaysLabel, groupByCategory } from "@/lib/menu";

const SPA_ID = process.env.NEXT_PUBLIC_SPA_ID ?? "";

const input = "w-full rounded-sm border border-[#efdcd8] bg-[#faf6f5] px-3 py-2.5 text-[14px] text-[#232122] outline-none focus:border-[#fe329c]";
const label = "mb-2 block text-[11px] uppercase tracking-[0.1em] text-[#c98d82]";
const primary = "rounded-sm bg-[#232122] px-5 py-2.5 text-[12px] uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#d41d7f] disabled:opacity-40";
const ghost = "rounded-sm px-4 py-2.5 text-[12px] uppercase tracking-[0.14em] text-[#8d8e8f] transition-colors hover:text-[#232122]";

type Draft = {
  name: string;
  category: string;
  durationMins: number;
  price: number;
  priceFrom: boolean;
  description: string;
  bookableDays: number[];
};

const EMPTY: Draft = { name: "", category: MENU_CATEGORIES[0], durationMins: 60, price: 0, priceFrom: false, description: "", bookableDays: [] };

function TreatmentForm({
  initial,
  categories,
  saving,
  submitLabel,
  onSave,
  onCancel,
}: {
  initial: Draft;
  categories: string[];
  saving: boolean;
  submitLabel: string;
  onSave: (d: Draft) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState<Draft>(initial);
  const toggleDay = (day: number) =>
    setD((x) => ({ ...x, bookableDays: x.bookableDays.includes(day) ? x.bookableDays.filter((v) => v !== day) : [...x.bookableDays, day].sort() }));

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <label className={label}>Treatment name</label>
        <input className={input} value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="e.g. Full Colour" autoFocus />
      </div>
      <div>
        <label className={label}>Category</label>
        <input className={input} list="treatment-categories" value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} />
        <datalist id="treatment-categories">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label}>Price (R)</label>
          <input type="number" min={0} className={input} value={d.price} onChange={(e) => setD({ ...d, price: Number(e.target.value) })} />
        </div>
        <div>
          <label className={label}>Minutes</label>
          <input type="number" min={5} step={5} className={input} value={d.durationMins} onChange={(e) => setD({ ...d, durationMins: Number(e.target.value) })} />
        </div>
      </div>
      <label className="flex items-center gap-2 text-[13px] text-[#4a4547]">
        <input type="checkbox" checked={d.priceFrom} onChange={(e) => setD({ ...d, priceFrom: e.target.checked })} className="accent-[#fe329c]" />
        Starting price (shows as “from R…”)
      </label>
      <p className="self-center text-[12px] text-[#8d8e8f]">Price 0 shows as “Price on request”.</p>
      <div className="md:col-span-2">
        <label className={label}>Description (optional)</label>
        <textarea className={input} rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
      </div>
      <div className="md:col-span-2">
        <label className={label}>Bookable on</label>
        <div className="flex flex-wrap gap-2">
          {DAY_SHORT.map((name, day) => {
            const on = d.bookableDays.includes(day);
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggleDay(day)}
                className={`rounded-sm border px-3 py-1.5 text-[12px] transition-colors ${
                  on ? "border-[#fe329c] bg-[#fff0f8] text-[#d41d7f]" : "border-[#efdcd8] text-[#8d8e8f] hover:border-[#e8bab3]"
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] text-[#8d8e8f]">
          {d.bookableDays.length ? bookableDaysLabel(d.bookableDays) : "Any day the salon is open. Pick days only for specials like Pensioners’ Wednesday."}
        </p>
      </div>
      <div className="flex gap-2 md:col-span-2">
        <button type="button" className={primary} disabled={saving || !d.name.trim() || !d.category.trim() || d.durationMins < 5} onClick={() => onSave(d)}>
          {saving ? "Saving…" : submitLabel}
        </button>
        <button type="button" className={ghost} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

/** The line clients read under a category heading, editable in place. */
function CategoryNote({ category, note, saving, onSave }: { category: string; note: string; saving: boolean; onSave: (note: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note);
  if (editing)
    return (
      <div className="border-b border-[#efdcd8] bg-[#fffafa] px-4 py-4 md:px-6">
        <label className={label}>Note under “{category}” on the menu</label>
        <textarea className={input} rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Gents add R100. Leave empty for no note." autoFocus />
        <div className="mt-3 flex gap-2">
          <button type="button" className={primary} disabled={saving} onClick={() => { onSave(text); setEditing(false); }}>
            {saving ? "Saving…" : "Save note"}
          </button>
          <button type="button" className={ghost} onClick={() => { setText(note); setEditing(false); }}>
            Cancel
          </button>
        </div>
      </div>
    );
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#efdcd8] bg-[#fdf9f8] px-4 py-3 md:gap-6 md:px-6">
      <p className={`text-[12px] leading-relaxed ${note ? "text-[#4a4547]" : "italic text-[#b9aeab]"}`}>{note || "No note under this category."}</p>
      <button type="button" onClick={() => { setText(note); setEditing(true); }} className="shrink-0 text-[11px] uppercase tracking-[0.1em] text-[#d41d7f] hover:text-[#232122]">
        {note ? "Edit note" : "Add note"}
      </button>
    </div>
  );
}

export default function ServicesPage() {
  const utils = trpc.useUtils();
  const { data: services, isLoading } = trpc.services.adminList.useQuery({ spaId: SPA_ID }, { enabled: !!SPA_ID });
  const refresh = () => {
    utils.services.adminList.invalidate();
    utils.services.list.invalidate();
  };
  const update = trpc.services.update.useMutation({ onSuccess: refresh });
  const { data: notes } = trpc.services.notes.useQuery({ spaId: SPA_ID }, { enabled: !!SPA_ID });
  const setNote = trpc.services.setNote.useMutation({ onSuccess: (n) => utils.services.notes.setData({ spaId: SPA_ID }, n) });
  const create = trpc.services.create.useMutation({ onSuccess: refresh });

  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [showOff, setShowOff] = useState(false);

  const categories = useMemo(
    () => Array.from(new Set([...MENU_CATEGORIES, ...(services ?? []).map((s) => s.category)])),
    [services]
  );
  const q = query.trim().toLowerCase();
  const visible = (services ?? []).filter(
    (s) => (showOff || s.isActive) && (!q || `${s.name} ${s.category}`.toLowerCase().includes(q))
  );
  const groups = groupByCategory(visible);
  const activeCount = (services ?? []).filter((s) => s.isActive).length;
  const offCount = (services ?? []).length - activeCount;

  return (
    <div>
      <main className="flex-1 px-4 py-6 md:p-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-[28px] text-[#232122]">Treatment menu</h2>
            <p className="mt-1 text-[13px] text-[#8d8e8f]">
              {activeCount} treatments on the website. Prices, times and descriptions here are exactly what clients see.
            </p>
          </div>
          <button type="button" className={primary} onClick={() => { setAdding(true); setEditingId(null); }}>
            + Add treatment
          </button>
        </div>

        {adding && (
          <section className="mb-6 rounded-sm border border-[#efdcd8] bg-white p-6">
            <h3 className="mb-5 text-[13px] uppercase tracking-[0.1em] text-[#232122]">New treatment</h3>
            <TreatmentForm
              initial={EMPTY}
              categories={categories}
              saving={create.isPending}
              submitLabel="Add to menu"
              onCancel={() => setAdding(false)}
              onSave={(d) => create.mutate({ spaId: SPA_ID, ...d }, { onSuccess: () => setAdding(false) })}
            />
            {create.error && <p className="mt-3 text-[13px] text-[#d41d7f]">{create.error.message}</p>}
          </section>
        )}

        <div className="mb-6 flex flex-wrap items-center gap-4">
          <input className={`${input} max-w-sm bg-white`} placeholder="Search treatments" value={query} onChange={(e) => setQuery(e.target.value)} />
          {offCount > 0 && (
            <label className="flex items-center gap-2 text-[13px] text-[#4a4547]">
              <input type="checkbox" checked={showOff} onChange={(e) => setShowOff(e.target.checked)} className="accent-[#fe329c]" />
              Show {offCount} switched-off treatments
            </label>
          )}
        </div>

        {isLoading ? (
          <p className="text-[14px] text-[#8d8e8f]">Loading…</p>
        ) : groups.length === 0 ? (
          <p className="text-[14px] text-[#8d8e8f]">No treatments match.</p>
        ) : (
          <div className="flex max-w-5xl flex-col gap-6">
            {groups.map(([category, rows]) => (
              <section key={category} className="rounded-sm border border-[#efdcd8] bg-white">
                <header className="flex items-baseline justify-between border-b border-[#efdcd8] px-4 py-4 md:px-6">
                  <h3 className="text-[13px] uppercase tracking-[0.1em] text-[#232122]">{category}</h3>
                  <span className="text-[12px] text-[#8d8e8f]">{rows.length}</span>
                </header>
                <CategoryNote
                  category={category}
                  note={notes?.[category] ?? ""}
                  saving={setNote.isPending}
                  onSave={(note) => setNote.mutate({ spaId: SPA_ID, category, note })}
                />
                <ul className="divide-y divide-[#f3e6e3]">
                  {rows.map((s) =>
                    editingId === s.id ? (
                      <li key={s.id} className="bg-[#fffafa] px-4 py-5 md:px-6">
                        <TreatmentForm
                          initial={{
                            name: s.name,
                            category: s.category,
                            durationMins: s.durationMins,
                            price: s.price,
                            priceFrom: s.priceFrom,
                            description: s.description ?? "",
                            bookableDays: s.bookableDays,
                          }}
                          categories={categories}
                          saving={update.isPending}
                          submitLabel="Save changes"
                          onCancel={() => setEditingId(null)}
                          onSave={(d) => update.mutate({ id: s.id, ...d }, { onSuccess: () => setEditingId(null) })}
                        />
                      </li>
                    ) : (
                      <li key={s.id} className={`flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-4 md:flex-nowrap md:items-start md:gap-6 md:px-6 ${s.isActive ? "" : "opacity-50"}`}>
                        <div className="min-w-0 basis-full md:flex-1 md:basis-auto">
                          <p className="text-[15px] text-[#232122]">
                            {s.name}
                            {bookableDaysLabel(s.bookableDays) && (
                              <span className="ml-2 rounded-sm bg-[#fff0f8] px-1.5 py-0.5 text-[10px] uppercase tracking-[0.1em] text-[#d41d7f]">
                                {bookableDaysLabel(s.bookableDays)}
                              </span>
                            )}
                          </p>
                          {s.description && <p className="mt-1 text-[12px] leading-relaxed text-[#8d8e8f]">{s.description}</p>}
                        </div>
                        <div className="shrink-0 text-[13px] text-[#4a4547] md:w-24 md:text-right">{formatDuration(s.durationMins)}</div>
                        <div className="shrink-0 text-[14px] text-[#232122] md:w-28 md:text-right">{formatPrice(s.price, s.priceFrom)}</div>
                        <div className="ml-auto flex shrink-0 items-center justify-end gap-4 md:ml-0 md:w-40 md:gap-3">
                          <button
                            type="button"
                            onClick={() => update.mutate({ id: s.id, isActive: !s.isActive })}
                            className={`rounded-sm px-2 py-1 text-[11px] uppercase tracking-[0.1em] ${
                              s.isActive ? "bg-[#f3f7f3] text-[#3f7a4a] hover:bg-[#fff0f8] hover:text-[#d41d7f]" : "bg-[#f1efee] text-[#8d8e8f] hover:text-[#232122]"
                            }`}
                            title={s.isActive ? "Click to take off the website" : "Click to put back on the website"}
                          >
                            {s.isActive ? "On menu" : "Off"}
                          </button>
                          <button type="button" onClick={() => { setEditingId(s.id); setAdding(false); }} className="text-[12px] uppercase tracking-[0.1em] text-[#d41d7f] hover:text-[#232122]">
                            Edit
                          </button>
                        </div>
                      </li>
                    )
                  )}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
