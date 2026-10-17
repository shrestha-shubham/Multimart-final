import { Link } from "@tanstack/react-router";
import { ShoppingCart, Star } from "lucide-react";
import { toast } from "sonner";
import type { Product } from "@/data/types";
import { formatNPR, storeById } from "@/data/catalog";
import { useApp } from "@/lib/store-context";

export function ProductCard({ product }: { product: Product }) {
  const { add } = useApp();
  const store = storeById(product.storeId);
  const out = product.stock === 0;
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-md">
      <Link to="/products/$productId" params={{ productId: product.id }} className="relative block aspect-square overflow-hidden bg-secondary">
        <img src={product.images[0]} alt={product.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        {out && <span className="absolute left-2 top-2 rounded-md bg-foreground px-2 py-0.5 text-xs font-medium text-background">Out of stock</span>}
        {!out && product.comparePrice && <span className="absolute left-2 top-2 rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">Sale</span>}
      </Link>
      <div className="flex flex-1 flex-col gap-1 p-3">
        {store && (
          <Link to="/stores/$storeId" params={{ storeId: store.id }} className="text-xs font-medium text-muted-foreground hover:text-primary">
            {store.name}
          </Link>
        )}
        <Link to="/products/$productId" params={{ productId: product.id }} className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 hover:underline">
          {product.name}
        </Link>
        {product.rating && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="h-3.5 w-3.5 fill-accent text-accent" /> {product.rating} <span>({product.reviews})</span>
          </div>
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div>
            <div className="font-semibold">{formatNPR(product.price)}</div>
            {product.comparePrice && <div className="text-xs text-muted-foreground line-through">{formatNPR(product.comparePrice)}</div>}
          </div>
          <button
            type="button"
            disabled={out}
            onClick={() => { const r = add(product.id); r.ok ? toast.success(r.message, { description: product.name }) : toast.error(r.message); }}
            aria-label={`Add ${product.name} to cart`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShoppingCart className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
