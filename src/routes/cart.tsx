import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { formatNPR, productById, storeById } from "@/data/catalog";
import { useApp } from "@/lib/store-context";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart — MultiMart" },
      { name: "description", content: "Review items from multiple local stores before checkout." },
      { property: "og:title", content: "Your Cart — MultiMart" },
      { property: "og:description", content: "Review your MultiMart cart." },
    ],
  }),
  component: Cart,
});

export function useCartLines() {
  const { cart } = useApp();
  const lines = cart.flatMap((i) => { const p = productById(i.productId); return p ? [{ ...i, product: p, store: storeById(p.storeId)! }] : []; });
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.quantity, 0);
  return { lines, subtotal };
}

function Cart() {
  const { setQty, remove } = useApp();
  const { lines, subtotal } = useCartLines();
  if (!lines.length)
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground" />
        <h1 className="mt-4 font-display text-xl font-semibold">Your cart is empty</h1>
        <p className="mt-1 text-sm text-muted-foreground">Browse products from local stores and add them here.</p>
        <Link to="/shop" className="mt-6 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground">Continue Shopping</Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Shopping Cart</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {lines.map(({ product: p, store, quantity }) => (
            <li key={p.id} className="flex gap-4 p-4">
              <Link to="/products/$productId" params={{ productId: p.id }} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-secondary"><img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" /></Link>
              <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <Link to="/products/$productId" params={{ productId: p.id }} className="font-medium hover:underline">{p.name}</Link>
                  <p className="text-xs text-muted-foreground">Sold by <Link to="/stores/$storeId" params={{ storeId: store.id }} className="underline">{store.name}</Link></p>
                  <p className="mt-1 text-sm">{formatNPR(p.price)}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex h-10 items-center rounded-lg border border-input">
                    <button aria-label="Decrease" disabled={quantity <= 1} onClick={() => setQty(p.id, quantity - 1)} className="flex h-full w-10 items-center justify-center disabled:opacity-30"><Minus className="h-4 w-4" /></button>
                    <span className="w-8 text-center text-sm">{quantity}</span>
                    <button aria-label="Increase" disabled={quantity >= p.stock} onClick={() => setQty(p.id, quantity + 1)} className="flex h-full w-10 items-center justify-center disabled:opacity-30"><Plus className="h-4 w-4" /></button>
                  </div>
                  <span className="w-28 text-right font-semibold">{formatNPR(p.price * quantity)}</span>
                  <button aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)} className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="h-fit rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatNPR(subtotal)}</dd></div>
            <div className="flex justify-between text-muted-foreground"><dt>Delivery</dt><dd>Calculated at checkout</dd></div>
            <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>Total</dt><dd>{formatNPR(subtotal)}</dd></div>
          </dl>
          <Link to="/checkout" className="mt-5 flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/85">Proceed to Checkout</Link>
          <Link to="/shop" className="mt-2 flex h-11 items-center justify-center rounded-lg border border-input text-sm font-medium hover:bg-secondary">Continue Shopping</Link>
        </aside>
      </div>
    </div>
  );
}
