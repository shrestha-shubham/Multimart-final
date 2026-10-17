import { productById, storeById } from "@/data/catalog";
import { useApp } from "@/lib/store-context";

export function useCartLines() {
  const { cart } = useApp();
  const lines = cart.flatMap((i) => {
    const p = productById(i.productId);
    return p ? [{ ...i, product: p, store: storeById(p.storeId)! }] : [];
  });
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.quantity, 0);
  return { lines, subtotal };
}
