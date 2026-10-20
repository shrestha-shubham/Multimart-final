import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Calendar, MapPin, Package, Star } from "lucide-react";
import { categoryName, productsByStore, storeById } from "@/data/catalog";
import { StoreLogo } from "@/components/site/StoreLogo";
import { ProductCard } from "@/components/site/ProductCard";

export const Route = createFileRoute("/stores/$storeId")({
  loader: ({ params }) => {
    const store = storeById(params.storeId);
    if (!store) throw notFound();
    return { store };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.store.name} — MultiMart` },
          { name: "description", content: loaderData.store.description },
          { property: "og:title", content: `${loaderData.store.name} on MultiMart` },
          { property: "og:description", content: loaderData.store.description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Store not found — MultiMart" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">Store not found</h1>
      <Link to="/stores" className="mt-4 inline-block text-primary underline">Browse all stores</Link>
    </div>
  ),
  component: StorePage,
});

function StorePage() {
  const { store } = Route.useLoaderData();
  const items = productsByStore(store.id);
  return (
    <div>
      <div className="h-28 sm:h-36" style={{ background: `linear-gradient(120deg, oklch(0.88 0.06 ${store.hue}), oklch(0.95 0.03 ${store.hue}))` }} />
      <div className="mx-auto max-w-7xl px-4">
        <div className="-mt-10 flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center">
          <StoreLogo store={store} size={80} />
          <div className="flex-1">
            <h1 className="font-display text-2xl font-semibold">{store.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{store.description}</p>
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{store.city}, Nepal</span>
              <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-accent text-accent" />{store.rating} rating</span>
              <span className="inline-flex items-center gap-1"><Package className="h-3.5 w-3.5" />{items.length} products</span>
              <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />Since {store.since}</span>
              <span className="rounded-full bg-secondary px-2 py-0.5">{categoryName(store.category)}</span>
            </div>
          </div>
        </div>
        <h2 className="mb-4 mt-10 font-display text-xl font-semibold">Products from {store.name}</h2>
        {items.length ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        ) : (
          <p className="text-sm text-muted-foreground">This store hasn't listed any products yet.</p>
        )}
      </div>
    </div>
  );
}
