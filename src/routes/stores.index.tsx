import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { categories, stores } from "@/data/catalog";
import { StoreCard } from "@/components/site/StoreCard";

export const Route = createFileRoute("/stores/")({
  head: () => ({
    meta: [
      { title: "Discover Local Stores — MultiMart" },
      { name: "description", content: "Browse 20 independent Nepali stores on MultiMart by name and category." },
      { property: "og:title", content: "Discover Local Stores — MultiMart" },
      { property: "og:description", content: "Independent stores from Kathmandu, Pokhara, Ilam and more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Stores,
});

function Stores() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("");
  const [limit, setLimit] = useState(12);
  const list = useMemo(() => stores.filter((s) => s.name.toLowerCase().includes(q.toLowerCase()) && (!cat || s.category === cat)), [q, cat]);
  const chip = (active: boolean) => `h-9 rounded-full border px-4 text-sm transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary"}`;
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold sm:text-3xl">Discover Local Stores.</h1>
      <p className="mt-1 text-sm text-muted-foreground">{stores.length} independent businesses selling on MultiMart.</p>
      <div className="mt-6 flex flex-col gap-4">
        <input value={q} onChange={(e) => { setQ(e.target.value); setLimit(12); }} placeholder="Search stores by name" aria-label="Search stores" className="h-11 max-w-md rounded-lg border border-input bg-card px-3 text-sm" />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Store category">
          <button className={chip(!cat)} onClick={() => setCat("")} aria-pressed={!cat}>All</button>
          {categories.map((c) => <button key={c.slug} className={chip(cat === c.slug)} aria-pressed={cat === c.slug} onClick={() => { setCat(c.slug); setLimit(12); }}>{c.name}</button>)}
        </div>
      </div>
      {list.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">No stores found. Try another name or category.</div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{list.slice(0, limit).map((s) => <StoreCard key={s.id} store={s} />)}</div>
      )}
      {limit < list.length && (
        <div className="mt-8 text-center"><button onClick={() => setLimit((l) => l + 12)} className="h-11 rounded-lg border border-primary px-6 text-sm font-medium text-primary hover:bg-primary hover:text-primary-foreground">Load more stores</button></div>
      )}
    </div>
  );
}
