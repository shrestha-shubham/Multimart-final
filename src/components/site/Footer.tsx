import { Link } from "@tanstack/react-router";
import { categories } from "@/data/catalog";

export function Footer() {
  const h = "mb-3 text-sm font-semibold text-primary-foreground";
  const a = "block py-1 text-sm text-primary-foreground/70 hover:text-primary-foreground";
  return (
    <footer className="mt-16 bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="font-display text-xl font-bold">MultiMart</div>
          <p className="mt-1 text-xs tracking-[0.18em] text-primary-foreground/60">YOUR LOCAL MULTI-STORE MARKETPLACE</p>
          <p className="mt-4 max-w-sm text-sm text-primary-foreground/70">One marketplace for independent shops across Nepal — from New Road electronics to Ilam coffee growers.</p>
          <address className="mt-4 text-sm not-italic text-primary-foreground/70">
            Kathmandu, Nepal (address placeholder)<br />+977 01-XXXXXXX · support@multimart.example
          </address>
        </div>
        <div>
          <h3 className={h}>Shop</h3>
          <Link to="/shop" className={a}>All products</Link>
          {categories.slice(0, 5).map((c) => <Link key={c.slug} to="/shop" search={{ category: c.slug }} className={a}>{c.name}</Link>)}
        </div>
        <div>
          <h3 className={h}>Customer support</h3>
          <Link to="/account" className={a}>My orders</Link>
          <Link to="/cart" className={a}>Cart</Link>
          <a href="#" className={a}>Delivery info</a>
          <a href="#" className={a}>Returns & refunds</a>
          <a href="#" className={a}>Help center</a>
        </div>
        <div>
          <h3 className={h}>Sellers</h3>
          <Link to="/register" search={{ role: "seller" }} className={a}>Start selling</Link>
          <Link to="/stores" className={a}>Browse stores</Link>
          <Link to="/seller" className={a}>Seller dashboard</Link>
        </div>
      </div>
      <div className="border-t border-primary-foreground/10">
        <div className="mx-auto flex max-w-7xl flex-wrap justify-between gap-2 px-4 py-4 text-xs text-primary-foreground/60">
          <span>© 2026 MultiMart. All rights reserved.</span>
          <span className="flex gap-4"><a href="#" className="hover:text-primary-foreground">Privacy policy</a><a href="#" className="hover:text-primary-foreground">Terms of service</a></span>
        </div>
      </div>
    </footer>
  );
}
