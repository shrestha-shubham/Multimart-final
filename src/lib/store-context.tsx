import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getAccount, saveProfile, authErrorMessage } from "@/lib/account-auth";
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
  authLoading: boolean;
  authError: string;
  refreshUser: () => Promise<SessionUser | null>;
  updateProfile: (name: string, phone: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");
  const router = useRouter();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const revision = useRef(0);
  const refreshUser = useCallback(async () => {
    const current = ++revision.current;
    try {
      const account = await getAccount();
      if (current === revision.current) { setUser(account); setAuthError(""); }
      return account;
    } catch (error) {
      if (current === revision.current) { setUser(null); setAuthError(authErrorMessage(error)); }
      throw error;
    } finally {
      if (current === revision.current) setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      setCart(JSON.parse(localStorage.getItem("mm_cart") || "[]"));
      localStorage.removeItem("mm_user");
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("mm_cart", JSON.stringify(cart)); }, [cart, ready]);
  useEffect(() => {
    let active = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED" && event !== "PASSWORD_RECOVERY") return;
      if (event === "SIGNED_OUT") { revision.current++; setUser(null); setAuthLoading(false); void router.invalidate(); return; }
      // Never call auth APIs inside the auth lock's callback.
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!active) return;
        void refreshUser().then(() => {
          if (active) { void router.invalidate(); void queryClient.invalidateQueries(); }
        }).catch(() => {});
      }, 0);
      timers.add(timer);
    });
    void refreshUser().catch(() => {});
    return () => { active = false; revision.current++; subscription.unsubscribe(); timers.forEach(clearTimeout); };
  }, [refreshUser, router, queryClient]);

  const stockOf = (id: string) => productById(id)?.stock ?? 0;

  const value: AppState = {
    cart,
    cartCount: cart.reduce((s, i) => s + i.quantity, 0),
    add: (productId, qty = 1) => {
      if (user?.role === "seller" && user.storeId && productById(productId)?.storeId === user.storeId) return { ok: false, message: "You cannot purchase products from your own store." };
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
    authLoading,
    authError,
    refreshUser,
    updateProfile: async (name, phone) => {
      if (!user) throw new Error("Please log in first.");
      await saveProfile(user.id, name, phone);
      await refreshUser();
    },
    signOut: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      revision.current++;
      setUser(null);
      await navigate({ to: "/auth", replace: true });
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside AppProvider");
  return v;
}
