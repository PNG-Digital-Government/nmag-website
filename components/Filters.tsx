"use client";

import { useMemo, useState } from "react";
import type { CollectionArea, Exhibition } from "@/lib/types";
import { CollectionCard, Empty, ExhibitionCard } from "./cards";
import { useLang } from "./Lang";

const EX_FILTERS = [
  { id: "All", tp: "Olgeta" },
  { id: "On now", tp: "Nau" },
  { id: "Opening soon", tp: "Klostu" },
  { id: "Past", tp: "Bipo" },
] as const;

export function ExhibitionList({ items }: { items: Exhibition[] }) {
  const { lang } = useLang();
  const [filter, setFilter] = useState<(typeof EX_FILTERS)[number]["id"]>("All");
  const shown = items.filter((e) => filter === "All" || e.status === filter);
  return (
    <>
      <div className="filters" role="group" aria-label="Filter exhibitions">
        {EX_FILTERS.map((f) => (
          <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
            {lang === "tp" ? f.tp : f.id}
          </button>
        ))}
      </div>
      <p className="visually-hidden" aria-live="polite">
        {shown.length} exhibition{shown.length === 1 ? "" : "s"} shown
      </p>
      {shown.length ? (
        <div className="grid">
          {shown.map((e) => (
            <ExhibitionCard key={e.id} e={e} />
          ))}
        </div>
      ) : (
        <Empty>No exhibitions in this group right now.</Empty>
      )}
    </>
  );
}

export function CollectionList({ items }: { items: CollectionArea[] }) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("All types");
  const types = useMemo(() => [...new Set(items.map((c) => c.type).filter(Boolean))], [items]);
  const query = q.trim().toLowerCase();
  const shown = items
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => (type === "All types" || c.type === type) && `${c.name} ${c.text} ${c.note}`.toLowerCase().includes(query));

  return (
    <>
      <div className="filters" role="search">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search collections" aria-label="Search collections" />
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Collection type">
          <option>All types</option>
          {types.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <p className="visually-hidden" aria-live="polite">
        {shown.length} collection area{shown.length === 1 ? "" : "s"} shown
      </p>
      {shown.length ? (
        <div className="grid">
          {shown.map(({ c, i }) => (
            <CollectionCard key={c.id} c={c} i={i} />
          ))}
        </div>
      ) : (
        <Empty>No collection areas match. Try another word or type.</Empty>
      )}
    </>
  );
}
