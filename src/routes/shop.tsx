import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { useEffect, useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { categories, products, stores } from "@/data/catalog";
import { ProductCard } from "@/components/site/ProductCard";

const schema = z.object({
  q: z.string().optional(),
  category: z.string().optional(),
  store: z.string().optional(),
  sort: z.string().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
});

export const Route = createFileRoute("/shop")({
  validateSearch: (s) => { const r = schema.safeParse(s); return r.success ? r.data : {}; },
  head: () => ({
    meta: [
      { title: "Shop All Products — MultiMart" },
      { name: "description", content: "Browse every product on MultiMart. Filter by category, store and price in Nepalese Rupees." },
      { property: "og:title", content: "Shop All Products — MultiMart" },
      { property: "og:description", content: "Filter products from local Nepali stores by category, store and price." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Shop,
});

const PAGE = 12;

function Shop() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/shop" });
  const [limit, setLimit] = useState(PAGE);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [qInput, setQInput] = useState(search.q ?? "");
  const set = (patch: Partial<typeof search>) => navigate({ search: (p) => ({ ...p, ...patch }), replace: true });

  useEffect(() => { setQInput(search.q ?? ""); }, [search.q]);
  useEffect(() => { setLimit(PAGE); setLoading(true); const t = setTimeout(() => setLoading(false), 250); return () => clearTimeout(t); }, [search.q, search.category, search.store, search.sort, search.min, search.max]);

  const list = useMemo(() => {
    const q = (search.q ?? "").toLowerCase();
    let r = products.filter((p) =>
      (!q || p.name.toLowerCase().includes(q)) &&
      (!search.category || p.category === search.category) &&
      (!search.store || p.storeId === search.store) &&
      (search.min == null || p.price >= search.min) &&
      (search.max == null || p.price <= search.max));
    if (search.sort === "price-asc") r = [...r].sort((a, b) => a.price - b.price);
    else if (search.sort === "price-desc") r = [...r].sort((a, b) => b.price - a.price);
    else r = [...r].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return r;
  }, [search]);

  const hasFilters = !!(search.q || search.category || search.store || search.min != null || search.max != null);
  const sel = "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm";
  const catName = categories.find((c) => c.slug === search.category)?.name;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">{catName ?? "All Products"}</h1>
          <p className="text-sm text-muted-foreground">{loading ? "Loading…" : `${list.length} products`}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowFilters((v) => !v)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-input px-3 text-sm lg:hidden"><SlidersHorizontal className="h-4 w-4" />Filters</button>
          <label className="sr-only" htmlFor="sort">Sort</label>
          <select id="sort" value={search.sort ?? "newest"} onChange={(e) => set({ sort: e.target.value === "newest" ? undefined : e.target.value })} className="h-10 rounded-lg border border-input bg-card px-3 text-sm">
            <option value="newest">Newest</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
          </select>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className={`${showFilters ? "block" : "hidden"} space-y-5 rounded-xl border border-border bg-card p-4 lg:block lg:self-start`}>
          <form onSubmit={(e) => { e.preventDefault(); set({ q: qInput.trim() || undefined }); }}>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="q">Search</label>
            <input id="q" value={qInput} onChange={(e) => setQInput(e.target.value)} onBlur={() => set({ q: qInput.trim() || undefined })} placeholder="Product name" className={sel} />
          </form>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Category</legend>
            <div className="space-y-1">
              {[{ slug: undefined, name: "All" }, ...categories].map((c) => (
                <label key={c.name} className="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 text-sm">
                  <input type="radio" name="cat" checked={search.category === c.slug} onChange={() => set({ category: c.slug, store: undefined })} className="accent-[var(--primary)]" />{c.name}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label className="mb-1.5 block text-sm font-medium" htmlFor="store">Store</label>
            <select id="store" value={search.store ?? ""} onChange={(e) => set({ store: e.target.value || undefined })} className={sel}>
              <option value="">All stores</option>
              {stores.filter((s) => !search.category || s.category === search.category).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Price (Rs.)</legend>
            <div className="flex gap-2">
              <input type="number" min={0} aria-label="Minimum price" placeholder="Min" defaultValue={search.min} key={`min${search.min}`} onBlur={(e) => set({ min: e.target.value ? Number(e.target.value) : undefined })} className={sel} />
              <input type="number" min={0} aria-label="Maximum price" placeholder="Max" defaultValue={search.max} key={`max${search.max}`} onBlur={(e) => set({ max: e.target.value ? Number(e.target.value) : undefined })} className={sel} />
            </div>
          </fieldset>
          <button disabled={!hasFilters} onClick={() => navigate({ search: {}, replace: true })} className="h-10 w-full rounded-lg border border-input text-sm font-medium hover:bg-secondary disabled:opacity-40">Clear filters</button>
        </aside>
        <div>
          {loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-muted" />)}
            </div>
          ) : list.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center">
              <p className="font-semibold">No products match your filters</p>
              <p className="mt-1 text-sm text-muted-foreground">Try a different search or clear filters.</p>
              <button onClick={() => navigate({ search: {} })} className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">Clear filters</button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {list.slice(0, limit).map((p) => <ProductCard key={p.id} product={p} />)}
              </div>
              {limit < list.length && (
                <div className="mt-8 text-center">
                  <button onClick={() => setLimit((l) => l + PAGE)} className="h-11 rounded-lg border border-primary px-6 text-sm font-medium text-primary hover:bg-primary hover:text-primary-foreground">Load more ({list.length - limit} left)</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
