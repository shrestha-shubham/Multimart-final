import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, LogOut, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { authErrorMessage } from "@/lib/account-auth";
import { Button } from "@/components/ui/button";
import { categories } from "@/data/catalog";
import { NotificationBell } from "@/components/site/NotificationBell";
import { useApp } from "@/lib/store-context";

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="MultiMart home">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary font-display text-lg font-bold text-primary-foreground">M</span>
      <span className="font-display text-lg font-bold tracking-tight">Multi<span className="text-accent">Mart</span></span>
    </Link>
  );
}

function SearchBox({ onDone }: { onDone?: () => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => { e.preventDefault(); navigate({ to: "/shop", search: { q: q.trim() || undefined } }); onDone?.(); }}
      className="flex h-10 w-full items-center rounded-lg border border-border bg-card pl-3 focus-within:ring-2 focus-within:ring-ring"
    >
      <Search className="h-4 w-4 text-muted-foreground" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, e.g. headphones" aria-label="Search products" className="h-full flex-1 bg-transparent px-2 text-sm outline-none" />
      <button className="h-full rounded-r-lg bg-primary px-4 text-sm font-medium text-primary-foreground">Search</button>
    </form>
  );
}

export function Header() {
  const { cartCount, user, signOut } = useApp();
  const [open, setOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const h = (e: MouseEvent) => { if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false); };
    document.addEventListener("click", h);
    return () => document.removeEventListener("click", h);
  }, []);

  const logout = async () => { try { await signOut(); setMenuOpen(false); setOpen(false); } catch (error) { toast.error(authErrorMessage(error)); } };

  const navCls = "text-sm font-medium text-foreground/80 hover:text-foreground";
  const dash = user?.isAdmin ? "/admin" : user?.role === "seller" ? "/seller" : "/account";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="bg-primary py-1.5 text-center text-xs tracking-[0.18em] text-primary-foreground/90">YOUR LOCAL MULTI-STORE MARKETPLACE</div>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
        <Logo />
        <div className="hidden flex-1 md:block md:max-w-md lg:max-w-lg"><SearchBox /></div>
        <nav className="ml-auto hidden items-center gap-5 lg:flex" aria-label="Main">
          <Link to="/" className={navCls} activeProps={{ className: "text-primary" }} activeOptions={{ exact: true }}>Home</Link>
          <Link to="/shop" className={navCls}>Shop</Link>
          <Link to="/assistant" className={navCls}>Ask AI</Link>
          <div className="relative" ref={catRef}>
            <button className={`${navCls} inline-flex items-center gap-1`} aria-expanded={catOpen} aria-haspopup="menu" onClick={() => setCatOpen((v) => !v)}>
              Categories <ChevronDown className="h-4 w-4" />
            </button>
            {catOpen && (
              <div role="menu" className="absolute right-0 top-8 w-56 rounded-xl border border-border bg-popover p-1.5 shadow-lg">
                {categories.map((c) => (
                  <Link key={c.slug} role="menuitem" to="/shop" search={{ category: c.slug }} onClick={() => setCatOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-secondary">
                    {c.name}<span className="block text-xs text-muted-foreground">{c.blurb}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <Link to="/stores" className={navCls}>Stores</Link>
          {user?.isAdmin && <Link to="/admin" className={navCls} activeProps={{ className: "text-primary" }}>Admin</Link>}
        </nav>
        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          {user?.role === "seller" && <NotificationBell userId={user.id} />}
          <Link to="/cart" className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-secondary" aria-label={`Cart, ${cartCount} items`}>
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-accent-foreground">{cartCount}</span>}
          </Link>
          {user ? (
            <div className="relative hidden sm:block">
              <button onClick={() => setMenuOpen((v) => !v)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm" aria-expanded={menuOpen}>
                <User className="h-4 w-4" /> {user.name.split(" ")[0]}
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-12 w-48 rounded-xl border border-border bg-popover p-1.5 shadow-lg">
                  <Link to={dash} onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-secondary">{user.isAdmin ? "Admin dashboard" : user.role === "seller" ? "Seller dashboard" : "My account"}</Link>
                  <Button variant="ghost" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary"><LogOut className="h-4 w-4" />Sign out</Button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="inline-flex h-10 items-center rounded-lg px-3 text-sm font-medium hover:bg-secondary">Login</Link>
              <Link to="/register" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/85">Register</Link>
            </div>
          )}
          <button className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-secondary lg:hidden" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden"><SearchBox /></div>
      {open && (
        <nav className="border-t border-border bg-background px-4 py-3 lg:hidden" aria-label="Mobile">
          {([["/", "Home"], ["/shop", "Shop"], ["/stores", "Stores"], ["/cart", "Cart"]] as const).map(([to, l]) => (
            <Link key={to} to={to} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-sm font-medium hover:bg-secondary">{l}</Link>
          ))}
          {user?.isAdmin && <Link to="/admin" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-sm font-medium hover:bg-secondary">Admin</Link>}
          <p className="px-3 pb-1 pt-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Categories</p>
          <div className="grid grid-cols-2 gap-1">
            {categories.map((c) => (
              <Link key={c.slug} to="/shop" search={{ category: c.slug }} onClick={() => setOpen(false)} className="rounded-lg px-3 py-3 text-sm hover:bg-secondary">{c.name}</Link>
            ))}
          </div>
          <div className="mt-3 flex gap-2 border-t border-border pt-3">
            {user ? (
              <>
                <Link to={dash} onClick={() => setOpen(false)} className="flex-1 rounded-lg border border-border py-3 text-center text-sm">Dashboard</Link>
                <Button variant="outline" onClick={logout} className="flex-1 rounded-lg border border-border py-3 text-sm">Sign out</Button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 rounded-lg border border-border py-3 text-center text-sm">Login</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="flex-1 rounded-lg bg-primary py-3 text-center text-sm text-primary-foreground">Register</Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
