import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { CartItem, SessionUser } from "@/data/types";
import { productById } from "@/data/catalog";

interface AppState {
  cart: CartItem[];
  cartCount: number;
  add: (productId: string, qty?: number) => { ok: boolean; message: string };
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  user: SessionUser | null;
  signIn: (u: SessionUser) => void;
  signOut: () => void;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem("mm_cart") || "[]"));
      setUser(JSON.parse(localStorage.getItem("mm_user") || "null"));
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("mm_cart", JSON.stringify(cart)); }, [cart, ready]);
  useEffect(() => { if (ready) localStorage.setItem("mm_user", JSON.stringify(user)); }, [user, ready]);

  const stockOf = (id: string) => productById(id)?.stock ?? 0;

  const value: AppState = {
    cart,
    cartCount: cart.reduce((s, i) => s + i.quantity, 0),
    add: (productId, qty = 1) => {
      const stock = stockOf(productId);
      const current = cart.find((i) => i.productId === productId)?.quantity ?? 0;
      if (stock <= 0) return { ok: false, message: "This item is out of stock" };
      if (current + qty > stock) return { ok: false, message: `Only ${stock} in stock (${current} already in cart)` };
      setCart((c) => current ? c.map((i) => i.productId === productId ? { ...i, quantity: i.quantity + qty } : i) : [...c, { productId, quantity: qty }]);
      return { ok: true, message: "Added to cart" };
    },
    setQty: (productId, qty) => {
      const q = Math.max(1, Math.min(qty, stockOf(productId)));
      setCart((c) => c.map((i) => (i.productId === productId ? { ...i, quantity: q } : i)));
    },
    remove: (productId) => setCart((c) => c.filter((i) => i.productId !== productId)),
    clear: () => setCart([]),
    user,
    signIn: setUser,
    signOut: () => setUser(null),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}
