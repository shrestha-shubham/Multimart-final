import { Link } from "@tanstack/react-router";
import { MapPin, Star } from "lucide-react";
import type { Store } from "@/data/types";
import { categoryName, productsByStore } from "@/data/catalog";
import { StoreLogo } from "./StoreLogo";

export function StoreCard({ store }: { store: Store }) {
  const count = productsByStore(store.id).length;
  return (
    <article className="flex flex-col rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md">
      <div className="h-1.5 -mx-5 -mt-5 mb-4 rounded-t-xl" style={{ background: `oklch(0.75 0.09 ${store.hue})` }} />
      <div className="flex items-start gap-3">
        <StoreLogo store={store} />
        <div className="min-w-0">
          <h3 className="font-display font-semibold">{store.name}</h3>
          <p className="text-xs text-muted-foreground">{categoryName(store.category)} · {count} products</p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{store.description}</p>
      <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{store.city}</span>
        <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-accent text-accent" />{store.rating}</span>
      </div>
      <Link to="/stores/$storeId" params={{ storeId: store.id }} className="mt-4 inline-flex h-9 items-center justify-center rounded-lg border border-primary text-sm font-medium text-primary transition-colors hover:bg-primary hover:text-primary-foreground">
        Visit Store
      </Link>
    </article>
  );
}
