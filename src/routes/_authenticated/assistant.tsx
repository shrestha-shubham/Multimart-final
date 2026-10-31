import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { RequireRole } from "@/components/site/DashboardShell";
import { requireRole } from "@/lib/route-guards";
import { recommendProducts, type Recommendation } from "@/lib/recommend.functions";
import { formatNPR, productById, storeById } from "@/data/catalog";

export const Route = createFileRoute("/_authenticated/assistant")({
  beforeLoad: () => requireRole("customer"),
  head: () => ({
    meta: [
      { title: "Shopping Assistant — MultiMart" },
      { name: "description", content: "Describe what you need and get AI-powered product picks from local MultiMart stores." },
      { property: "og:title", content: "Shopping Assistant — MultiMart" },
      { property: "og:description", content: "AI-powered product recommendations from local Nepalese stores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <RequireRole role="customer"><Assistant /></RequireRole>,
});

const examples = ["A birthday gift for my dad under Rs. 5,000", "Gear to start running in the mornings", "Healthy pantry items for the week"];

function Assistant() {
  const recommend = useServerFn(recommendProducts);
  const [need, setNeed] = useState("");
  const [loading, setLoading] = useState(false);
  const [res, setRes] = useState<Recommendation | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (need.trim().length < 3 || loading) return;
    setLoading(true); setRes(null);
    try { setRes(await recommend({ data: { need } })); }
    catch (err) { setRes({ summary: "", picks: [], error: err instanceof Error ? err.message : "Something went wrong." }); }
    finally { setLoading(false); }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="inline-flex items-center gap-2 text-sm font-medium text-accent"><Sparkles className="h-4 w-4" />AI-powered</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Tell us what you need.</h1>
      <p className="mt-2 text-muted-foreground">We'll suggest matching products from local MultiMart stores.</p>
      <form onSubmit={submit} className="mt-6 rounded-xl border border-border bg-card p-4">
        <label htmlFor="need" className="sr-only">What are you looking for?</label>
        <textarea id="need" value={need} onChange={(e) => setNeed(e.target.value)} maxLength={500} rows={3} placeholder="e.g. Comfortable headphones for online classes, under Rs. 4,000" className="w-full resize-none rounded-lg border border-input bg-background p-3 text-sm" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {examples.map((x) => <button type="button" key={x} onClick={() => setNeed(x)} className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-secondary">{x}</button>)}
          <button disabled={loading || need.trim().length < 3} className="ml-auto h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60">{loading ? "Finding products…" : "Get recommendations"}</button>
        </div>
      </form>

      {loading && <p role="status" className="mt-8 text-sm text-muted-foreground">Looking through the catalog…</p>}
      {res?.error && <p role="alert" className="mt-8 text-sm text-destructive">{res.error}</p>}
      {res && !res.error && (
        <section className="mt-8" aria-live="polite">
          <p>{res.summary}</p>
          {res.picks.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No matching products found. Try describing it differently, or <Link to="/shop" className="underline">browse the shop</Link>.</p> : (
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {res.picks.map(({ id, reason }) => {
                const p = productById(id); if (!p) return null;
                return (
                  <li key={id} className="overflow-hidden rounded-xl border border-border bg-card">
                    <Link to="/products/$productId" params={{ productId: id }} className="block">
                      <img src={p.images[0]} alt={p.name} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                      <div className="p-4">
                        <p className="font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{storeById(p.storeId)?.name}</p>
                        <p className="mt-1 font-semibold">{formatNPR(p.price)}</p>
                        <p className="mt-2 text-sm text-muted-foreground">{reason}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
