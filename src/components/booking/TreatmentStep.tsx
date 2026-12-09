"use client";

import { useMemo, useState } from "react";
import { formatDuration, formatFromPrice, formatPrice } from "@/lib/format";
import { bookableDaysLabel, groupByCategory } from "@/lib/menu";
import { CardListSkeleton } from "@/components/ui/Skeleton";
import { StepHeading } from "./StepHeading";

export type ServiceRow = {
  id: string;
  name: string;
  category: string;
  durationMins: number;
  price: number;
  description?: string | null;
  priceFrom?: boolean;
  bookableDays?: number[];
};

function matches(s: ServiceRow, q: string) {
  const hay = `${s.name} ${s.category} ${s.description ?? ""}`.toLowerCase();
  return q.split(/\s+/).every((w) => hay.includes(w));
}

export function TreatmentStep({
  services,
  loading,
  initialCategory,
  onlyServiceIds,
  therapistName,
  notes = {},
  onSelect,
}: {
  services: ServiceRow[];
  loading: boolean;
  initialCategory?: string;
  onlyServiceIds?: string[];
  therapistName?: string;
  notes?: Record<string, string>;
  onSelect: (serviceId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(initialCategory ?? "All");

  const visible = useMemo(() => {
    const allowed = onlyServiceIds ? new Set(onlyServiceIds) : null;
    return services.filter((s) => !allowed || allowed.has(s.id));
  }, [services, onlyServiceIds]);

  const categories = useMemo(() => ["All", ...Array.from(new Set(visible.map((s) => s.category)))], [visible]);
  const q = query.trim().toLowerCase();
  const browsingAll = !q && category === "All" && categories.length > 2;
  const filtered = visible.filter((s) => (q ? matches(s, q) : category === "All" || s.category === category));
  const groups = groupByCategory(filtered);
  const overview = groupByCategory(visible).map(([name, rows]) => ({
    name,
    count: rows.length,
    prices: rows.map((r) => r.price),
  }));

  return (
    <section>
      <StepHeading
        step={1}
        title="Choose a treatment"
        lede={therapistName ? `Showing treatments ${therapistName.split(" ")[0]} offers.` : "Full menu with prices. Tap a treatment to continue."}
      />

      <div className="relative">
        <svg className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search treatments"
          className="field pl-11"
          aria-label="Search treatments"
        />
      </div>

      {!q && categories.length > 2 && (
        <div className="no-scrollbar sticky top-14 z-10 -mx-5 flex gap-2 overflow-x-auto bg-paper/95 px-5 py-3 backdrop-blur-md md:top-16">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`chip ${category === c ? "chip-active" : ""}`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="mt-4">
          <CardListSkeleton rows={6} />
        </div>
      ) : browsingAll ? (
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {overview.map((c, i) => (
            <button
              key={c.name}
              type="button"
              onClick={() => setCategory(c.name)}
              className="card-interactive rise flex flex-col justify-between gap-6 p-5 text-left"
              style={{ "--i": i } as React.CSSProperties}
            >
              <span className="font-display text-[19px] leading-tight text-ink">{c.name}</span>
              <span className="flex flex-col gap-1 text-[10px] uppercase tracking-[0.18em]">
                <span className="text-ink-soft">{formatFromPrice(c.prices)}</span>
                <span className="text-muted">{c.count} treatments</span>
              </span>
            </button>
          ))}
        </div>
      ) : groups.length === 0 ? (
        <p className="py-16 text-center font-display text-[20px] text-muted">No treatments match “{query}”.</p>
      ) : (
        <div className="mt-2 flex flex-col gap-8">
          {groups.map(([name, rows]) => (
            <div key={name}>
              <div className="mb-3">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-display text-[22px] text-ink">{name}</h2>
                  <span className="text-[10px] uppercase tracking-[0.2em] text-muted">{rows.length}</span>
                </div>
                {notes[name] && (
                  <p className="mt-1.5 max-w-2xl border-l-2 border-l-blush pl-3 text-[13px] leading-relaxed text-ink-soft">{notes[name]}</p>
                )}
              </div>
              <ul className="card divide-y divide-hairline">
                {rows.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(s.id)}
                      className="group flex w-full items-start justify-between gap-5 px-5 py-4 text-left transition-colors hover:bg-shell"
                    >
                      <span className="min-w-0">
                        <span className="block font-display text-[17px] leading-snug text-ink group-hover:text-pink-dark">{s.name}</span>
                        {bookableDaysLabel(s.bookableDays) && (
                          <span className="mt-1.5 inline-block rounded-sm bg-blush-tint px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-pink-dark">
                            {bookableDaysLabel(s.bookableDays)}
                          </span>
                        )}
                        {s.description && <span className="mt-1 block text-[13px] leading-relaxed text-muted">{s.description}</span>}
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block whitespace-nowrap text-[15px] text-ink">
                          {s.priceFrom && s.price > 0 && <span className="mr-1 text-[11px] uppercase tracking-[0.12em] text-muted">from</span>}
                          {formatPrice(s.price)}
                        </span>
                        <span className="block whitespace-nowrap text-[10px] uppercase tracking-[0.18em] text-muted">{formatDuration(s.durationMins)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
