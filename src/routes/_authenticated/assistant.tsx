import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Check, ShoppingCart, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { RequireRole } from "@/components/site/DashboardShell";
import { requireRole } from "@/lib/route-guards";
import { recommendProducts, type Recommendation } from "@/lib/recommend.functions";
import { formatNPR, productById, storeById, stores } from "@/data/catalog";
import { useApp } from "@/lib/store-context";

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
const refinements = ["Lower my budget", "Show a different category", "Cheaper alternatives", "Only highly rated items"];

type Entry = { need: string; res: Recommendation };

function Assistant() {
  const recommend = useServerFn(recommendProducts);
  const { add, cart } = useApp();
  const [need, setNeed] = useState("");
  const [store, setStore] = useState("");
  const [loading, setLoading] = useState(false);
  const [thread, setThread] = useState<Entry[]>([]);
  const [error, setError] = useState("");

  const ask = async (text: string) => {
    const q = text.trim();
    if (q.length < 3 || loading) return;
    setLoading(true); setError("");
    const history = thread.filter((e) => !e.res.error).map((e) => ({ need: e.need, summary: e.res.summary, ids: e.res.picks.map((p) => p.id) }));
    try {
      const res = await recommend({ data: { need: q, history } });
      if (res.error) setError(res.error); else { setThread((t) => [...t, { need: q, res }]); setNeed(""); setStore(""); }
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setLoading(false); }
  };
  const followUp = thread.length > 0;
  const submit = (e: React.FormEvent) => { e.preventDefault(); const extra = store ? `${need.trim() ? need.trim() + ". " : ""}Only from ${store}.` : need; void ask(extra); };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="inline-flex items-center gap-2 text-sm font-medium text-accent"><Sparkles className="h-4 w-4" />AI-powered</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Tell us what you need.</h1>
      <p className="mt-2 text-muted-foreground">We'll suggest matching products from local MultiMart stores. Refine the picks with follow-ups.</p>

      <div className="mt-8 space-y-10" aria-live="polite">
        {thread.map((e, i) => (
          <section key={i}>
            <p className="ml-auto w-fit max-w-[85%] rounded-xl bg-primary px-4 py-2 text-sm text-primary-foreground">{e.need}</p>
            <p className="mt-4">{e.res.summary}</p>
            {e.res.picks.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No matching products found. Try a different follow-up, or <Link to="/shop" className="underline">browse the shop</Link>.</p> : (
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {e.res.picks.map(({ id, reason }) => {
                  const p = productById(id); if (!p) return null;
                  return (
                    <li key={id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
                      <Link to="/products/$productId" params={{ productId: id }} className="block">
                        <img src={p.images[0]} alt={p.name} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                        <div className="p-4">
                          <p className="font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{storeById(p.storeId)?.name}</p>
                          <p className="mt-1 font-semibold">{formatNPR(p.price)}</p>
                          <p className="mt-2 text-sm text-muted-foreground">{reason}</p>
                        </div>
                      </Link>
                      <div className="mt-auto p-4 pt-0">
                        <AddToCartButton productId={id} name={p.name} inCart={cart.find((c) => c.productId === id)?.quantity ?? 0} onAdd={() => add(id)} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>

      {loading && <p role="status" className="mt-8 text-sm text-muted-foreground">Looking through the catalog…</p>}
      {error && <p role="alert" className="mt-8 text-sm text-destructive">{error}</p>}

      <form onSubmit={submit} className="mt-8 rounded-xl border border-border bg-card p-4">
        <label htmlFor="need" className="mb-2 block text-sm font-medium">{followUp ? "Refine these picks" : "What are you looking for?"}</label>
        <textarea id="need" value={need} onChange={(e) => setNeed(e.target.value)} maxLength={500} rows={followUp ? 2 : 3}
          placeholder={followUp ? "e.g. Under Rs. 2,000 instead, or show fashion items" : "e.g. Comfortable headphones for online classes, under Rs. 4,000"}
          className="w-full resize-none rounded-lg border border-input bg-background p-3 text-sm" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {(followUp ? refinements : examples).map((x) => (
            <button type="button" key={x} disabled={loading} onClick={() => followUp ? void ask(x) : setNeed(x)} className="rounded-full border border-border px-3 py-1.5 text-xs hover:bg-secondary disabled:opacity-60">{x}</button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <label className="text-sm">
            <span className="sr-only">Preferred store</span>
            <select value={store} onChange={(e) => setStore(e.target.value)} className="h-11 rounded-lg border border-input bg-background px-3 text-sm">
              <option value="">Any store</option>
              {stores.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
          </label>
          {followUp && <button type="button" onClick={() => { setThread([]); setError(""); setNeed(""); }} className="h-11 rounded-lg px-4 text-sm hover:bg-secondary">Start over</button>}
          <button disabled={loading || (need.trim().length < 3 && !store)} className="ml-auto h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            {loading ? "Finding products…" : followUp ? "Refine" : "Get recommendations"}
          </button>
        </div>
      </form>
    </div>
  );
}

function AddToCartButton({ productId, name, inCart, onAdd }: { productId: string; name: string; inCart: number; onAdd: () => { ok: boolean; message: string } }) {
  const click = () => {
    const r = onAdd();
    r.ok ? toast.success(r.message, { description: name }) : toast.error(r.message);
  };
  return (
    <button
      type="button"
      onClick={click}
      aria-label={`Add ${name} to cart`}
      className={
        inCart
          ? "inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-primary bg-primary/10 px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary/20"
          : "inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
      }
    >
      {inCart ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
      {inCart ? `In cart (${inCart})` : "Add to Cart"}
    </button>
  );
}
