/** Shared look for admin pages (see `src/app/dashboard/settings/page.tsx`). */

export const inputCls =
  "w-full rounded-sm border border-[#efdcd8] bg-[#faf6f5] px-3 py-2.5 text-[14px] text-[#232122] outline-none focus:border-[#fe329c]";
export const labelCls = "mb-2 block text-[11px] uppercase tracking-[0.1em] text-[#c98d82]";
export const primaryBtn =
  "rounded-sm bg-[#232122] px-5 py-2.5 text-[12px] uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#d41d7f] disabled:cursor-not-allowed disabled:opacity-40";
export const textBtn = "text-[12px] uppercase tracking-[0.1em] text-[#d41d7f] hover:underline";

export function PageHeader({ title, lede, children }: { title: string; lede?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-[28px] text-[#232122]">{title}</h2>
        {lede && <p className="mt-1 text-[13px] text-[#8d8e8f]">{lede}</p>}
      </div>
      {children}
    </div>
  );
}

export function Section({ title, hint, children }: { title: React.ReactNode; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-sm border border-[#efdcd8] bg-white p-4 md:p-6">
      <h3 className="text-[13px] uppercase tracking-[0.1em] text-[#232122]">{title}</h3>
      {hint && <p className="mt-1 text-[12px] text-[#8d8e8f]">{hint}</p>}
      <div className="mt-5 flex flex-col gap-4">{children}</div>
    </section>
  );
}

/** "Published" / "Hidden" toggle used on gallery photos and reviews. */
export function PublishToggle({ published, onToggle }: { published: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={published ? "Click to hide from the website" : "Click to show on the website"}
      className={`rounded-sm px-2 py-1 text-[10px] uppercase tracking-[0.12em] transition-colors ${
        published ? "bg-[#232122] text-white hover:bg-[#d41d7f]" : "border border-[#efdcd8] text-[#8d8e8f] hover:border-[#232122] hover:text-[#232122]"
      }`}
    >
      {published ? "Published" : "Hidden"}
    </button>
  );
}

export function DeleteButton({ onDelete, what }: { onDelete: () => void; what: string }) {
  return (
    <button
      type="button"
      onClick={() => window.confirm(`Delete this ${what}? This can't be undone.`) && onDelete()}
      className="text-[11px] uppercase tracking-[0.1em] text-[#8d8e8f] hover:text-[#b45309]"
    >
      Delete
    </button>
  );
}
