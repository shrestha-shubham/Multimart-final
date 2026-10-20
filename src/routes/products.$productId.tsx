import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, ShieldCheck, Star, Truck } from "lucide-react";
import { toast } from "sonner";
import { categoryName, formatNPR, productById, products, storeById } from "@/data/catalog";
import { useApp } from "@/lib/store-context";
import { ProductCard } from "@/components/site/ProductCard";
import { StoreLogo } from "@/components/site/StoreLogo";

export const Route = createFileRoute("/products/$productId")({
  loader: ({ params }) => {
    const product = productById(params.productId);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Product not found — MultiMart" }, { name: "robots", content: "noindex" }] };
    const p = loaderData.product;
    return {
      meta: [
        { title: `${p.name} — ${formatNPR(p.price)} | MultiMart` },
        { name: "description", content: p.description.slice(0, 155) },
        { property: "og:title", content: p.name },
        { property: "og:description", content: `${formatNPR(p.price)} from ${storeById(p.storeId)?.name}` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
        ...(p.images[0]?.startsWith("https://") ? [{ property: "og:image", content: p.images[0] }, { name: "twitter:image", content: p.images[0] }] : []),
      ],
    };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">Product not found</h1>
      <Link to="/shop" className="mt-4 inline-block text-primary underline">Back to shop</Link>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { product: p } = Route.useLoaderData();
  const store = storeById(p.storeId)!;
  const { add, cart } = useApp();
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const inCart = cart.find((i) => i.productId === p.id)?.quantity ?? 0;
  const maxAdd = Math.max(0, p.stock - inCart);
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 5);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <nav className="mb-4 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/shop" className="hover:underline">Shop</Link> / <Link to="/shop" search={{ category: p.category }} className="hover:underline">{categoryName(p.category)}</Link> / <span className="text-foreground">{p.name}</span>
      </nav>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border border-border bg-secondary">
            <img key={img} src={p.images[img]} alt={p.name} className="h-full w-full object-cover" />
          </div>
          <div className="mt-3 flex gap-3">
            {p.images.map((src, i) => (
              <button key={i} onClick={() => setImg(i)} aria-label={`View image ${i + 1}`} aria-current={img === i} className={`h-20 w-20 overflow-hidden rounded-lg border-2 ${img === i ? "border-primary" : "border-transparent"}`}>
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
        <div>
          <Link to="/stores/$storeId" params={{ storeId: store.id }} className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary">
            <StoreLogo store={store} size={28} /> {store.name}
          </Link>
          <h1 className="mt-3 font-display text-2xl font-semibold sm:text-3xl">{p.name}</h1>
          {p.rating && <div className="mt-2 flex items-center gap-1 text-sm text-muted-foreground"><Star className="h-4 w-4 fill-accent text-accent" />{p.rating} · {p.reviews} reviews</div>}
          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-2xl font-bold">{formatNPR(p.price)}</span>
            {p.comparePrice && <span className="text-muted-foreground line-through">{formatNPR(p.comparePrice)}</span>}
          </div>
          <p className={`mt-3 text-sm font-medium ${p.stock === 0 ? "text-destructive" : p.stock < 8 ? "text-accent" : "text-success"}`}>
            {p.stock === 0 ? "Out of stock" : p.stock < 8 ? `Only ${p.stock} left in stock` : `In stock (${p.stock} available)`}
          </p>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{p.description}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex h-11 items-center rounded-lg border border-input bg-card">
              <button aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQty((q) => q - 1)} className="flex h-full w-11 items-center justify-center disabled:opacity-30"><Minus className="h-4 w-4" /></button>
              <span className="w-10 text-center text-sm font-medium" aria-live="polite">{qty}</span>
              <button aria-label="Increase quantity" disabled={qty >= maxAdd} onClick={() => setQty((q) => q + 1)} className="flex h-full w-11 items-center justify-center disabled:opacity-30"><Plus className="h-4 w-4" /></button>
            </div>
            <button
              disabled={maxAdd === 0}
              onClick={() => { const r = add(p.id, qty); r.ok ? (toast.success(r.message), setQty(1)) : toast.error(r.message); }}
              className="h-11 flex-1 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/85 disabled:opacity-40 sm:flex-none"
            >
              {p.stock === 0 ? "Out of stock" : maxAdd === 0 ? "Max quantity in cart" : "Add to Cart"}
            </button>
          </div>
          {inCart > 0 && <p className="mt-2 text-xs text-muted-foreground">{inCart} already in your cart. <Link to="/cart" className="underline">View cart</Link></p>}
          <div className="mt-6 grid gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
            <div className="flex gap-2"><Truck className="h-5 w-5 text-accent" />Delivery across Nepal</div>
            <div className="flex gap-2"><ShieldCheck className="h-5 w-5 text-accent" />Sold by verified seller</div>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-4 font-display text-xl font-semibold">Related products</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">{related.map((r) => <ProductCard key={r.id} product={r} />)}</div>
        </section>
      )}
    </div>
  );
}
