import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Boxes, HeartHandshake, LayoutGrid, Store as StoreIcon } from "lucide-react";
import hero from "@/assets/hero.jpg";
import { categories, products, stores } from "@/data/catalog";
import { ProductCard } from "@/components/site/ProductCard";
import { StoreCard } from "@/components/site/StoreCard";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MultiMart — Shop Local Stores Across Nepal" },
      { name: "description", content: "Discover electronics, fashion, home, beauty, grocery and sports products from 20+ local Nepali stores in one marketplace." },
      { property: "og:title", content: "MultiMart — Shop Local Stores Across Nepal" },
      { property: "og:description", content: "Everything you need from local businesses, all in one marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function SectionHead({ title, sub, link }: { title: string; sub?: string; link?: { to: "/shop" | "/stores"; label: string } }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
      </div>
      {link && <Link to={link.to} className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary hover:underline">{link.label} <ArrowRight className="h-4 w-4" /></Link>}
    </div>
  );
}

function Home() {
  return (
    <div>
      <section className="mx-auto max-w-7xl px-4 pt-8">
        <div className="grid overflow-hidden rounded-2xl border border-border bg-secondary lg:grid-cols-2">
          <div className="flex flex-col justify-center p-8 sm:p-12">
            <span className="text-xs font-semibold tracking-[0.18em] text-accent">20+ LOCAL STORES · ONE CART</span>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Everything You Need, All in One Marketplace.</h1>
            <p className="mt-4 max-w-md text-muted-foreground">Discover products from independent shops across Kathmandu, Pokhara, Ilam and beyond — compare, add to one cart, and support local businesses.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/shop" className="inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/85">Shop Now</Link>
              <Link to="/stores" className="inline-flex h-11 items-center rounded-lg border border-primary px-6 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground">Explore Stores</Link>
            </div>
          </div>
          <img src={hero} alt="Headphones, handbag, mugs, skincare, plant, sneakers and fruit from MultiMart stores" width={1280} height={1024} className="h-64 w-full object-cover sm:h-80 lg:h-full" />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14">
        <SectionHead title="Shop by Category" sub="Browse what local stores have on offer" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {categories.map((c) => (
            <Link key={c.slug} to="/shop" search={{ category: c.slug }} className="group overflow-hidden rounded-xl border border-border bg-card">
              <div className="aspect-[4/3] overflow-hidden"><img src={c.image} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" /></div>
              <div className="p-3"><div className="text-sm font-semibold">{c.name}</div><div className="text-xs text-muted-foreground">{c.blurb}</div></div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14">
        <SectionHead title="Featured Stores" sub="Independent sellers our customers love" link={{ to: "/stores", label: "View All Stores" }} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 4, 9, 15].map((i) => stores[i]!).map((s) => <StoreCard key={s.id} store={s} />)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14">
        <SectionHead title="Featured Products" sub="Hand-picked from across the marketplace" link={{ to: "/shop", label: "View All Products" }} />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {products.filter((_, i) => i % 3 === 0).slice(0, 10).map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14">
        <SectionHead title="Why Choose MultiMart?" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [StoreIcon, "Many local businesses", "Shop from 20+ independent stores without hopping between sites."],
            [LayoutGrid, "Wide variety", "Electronics to fresh groceries — six categories and growing."],
            [Boxes, "Centralized shopping", "One search, one cart, one checkout for every store."],
            [HeartHandshake, "Support local", "Every order goes directly to a Nepali business."],
          ].map(([Icon, t, d]) => {
            const I = Icon as typeof StoreIcon;
            return (
              <div key={t as string} className="rounded-xl border border-border bg-card p-5">
                <I className="h-6 w-6 text-accent" />
                <h3 className="mt-3 font-semibold">{t as string}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d as string}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl bg-primary p-8 text-primary-foreground sm:p-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold">Become a Seller</h2>
            <p className="mt-2 text-sm text-primary-foreground/75">Own a shop? Open your store on MultiMart, list products, manage stock and prices, and handle orders from your own seller dashboard.</p>
          </div>
          <Link to="/register" search={{ role: "seller" }} className="inline-flex h-11 shrink-0 items-center rounded-lg bg-accent px-6 text-sm font-semibold text-accent-foreground hover:opacity-90">Start Selling</Link>
        </div>
      </section>
    </div>
  );
}
