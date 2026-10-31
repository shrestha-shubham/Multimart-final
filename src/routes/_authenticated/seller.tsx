import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BarChart3, Clock, LayoutDashboard, Package, Settings, ShoppingBag, Store as StoreIcon, Upload, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Card, DashboardShell, RequireRole } from "@/components/site/DashboardShell";
import { AccountSettings } from "@/components/site/AccountSettings";
import { requireRole } from "@/lib/route-guards";
import { useApp } from "@/lib/store-context";
import { formatNPR, productsByStore, storeById } from "@/data/catalog";
import type { Product } from "@/data/types";

export const Route = createFileRoute("/_authenticated/seller")({
  beforeLoad: () => requireRole("seller"),
  head: () => ({
    meta: [
      { title: "Seller Dashboard — MultiMart" },
      { name: "description", content: "Manage your MultiMart store, products, stock and orders." },
      { property: "og:title", content: "Seller Dashboard — MultiMart" },
      { property: "og:description", content: "Your MultiMart seller workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <RequireRole role="seller"><Seller /></RequireRole>,
});

const tabs = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "store", label: "Store profile", icon: StoreIcon },
  { id: "settings", label: "Account settings", icon: Settings },
];
const sales = [42, 58, 35, 71, 64, 88, 76];
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Seller() {
  const { user } = useApp();
  const store = user?.storeId ? storeById(user.storeId) : undefined;
  const [tab, setTab] = useState("overview");
  // Only this seller's products are loaded.
  const [items, setItems] = useState<Product[]>(() => store ? productsByStore(store.id) : []);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const inp = "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm";
  const orders = items.slice(0, 4).map((p, i) => ({ id: `MM-20${410 + i}`, p, q: i + 1, status: i % 2 ? "Pending" : "Shipped" }));

  if (!user) return null;
  if (!store) return <DashboardShell title={`${user.name} · Seller`} tabs={tabs} active={tab} onChange={setTab}>{tab === "settings" ? <AccountSettings /> : <><h2 className="font-semibold">Your seller account is ready</h2><p className="mt-2 text-sm text-muted-foreground">No store is linked to your account yet.</p></>}</DashboardShell>;

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")).trim(), price = Number(f.get("price")), stock = Number(f.get("stock"));
    if (name.length < 3 || !(price > 0) || !(stock >= 0)) { toast.error("Enter a name, a price above 0 and a stock of 0 or more"); return; }
    const template = items[0] ?? productsByStore(store.id)[0];
    if (editing === "new" && !template) { toast.error("Store product setup is not connected yet"); return; }
    if (editing === "new" && template) setItems((l) => [{ ...template, storeId: store.id, id: `new-${Date.now()}`, name, price, stock, comparePrice: undefined, createdAt: new Date().toISOString() }, ...l]);
    else if (editing && editing !== "new") setItems((l) => l.map((p) => (p.id === editing.id ? { ...p, name, price, stock } : p)));
    setEditing(null);
    toast.success("Saved locally — connect the product service to publish changes");
  };

  return (
    <DashboardShell title={`${store.name} · Seller`} tabs={tabs} active={tab} onChange={setTab}>
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[[Package, "Total products", items.length], [ShoppingBag, "Orders", 128], [Wallet, "Sales (30d)", formatNPR(412800)], [Clock, "Pending orders", 6]].map(([I, l, v]) => {
              const Icon = I as typeof Package;
              return <Card key={l as string}><Icon className="h-5 w-5 text-accent" /><p className="mt-3 text-sm text-muted-foreground">{l as string}</p><p className="text-xl font-semibold">{v as string}</p></Card>;
            })}
          </div>
          <Card>
            <h2 className="flex items-center gap-2 font-semibold"><BarChart3 className="h-4 w-4" />Sales this week (Rs. thousands)</h2>
            <div className="mt-6 flex h-40 items-end gap-3">
              {sales.map((v, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs text-muted-foreground">{v}</span>
                  <div className="w-full rounded-t-md bg-primary" style={{ height: `${v}%` }} />
                  <span className="text-xs">{days[i]}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
      {tab === "products" && (
        <Card>
          <div className="flex items-center justify-between"><h2 className="font-semibold">Products</h2><button onClick={() => setEditing("new")} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">Add Product</button></div>
          {editing && (
            <form onSubmit={save} className="mt-4 grid gap-3 rounded-lg border border-border bg-secondary p-4 sm:grid-cols-3">
              <label className="text-sm sm:col-span-3">Name<input name="name" defaultValue={editing === "new" ? "" : editing.name} className={`${inp} mt-1`} /></label>
              <label className="text-sm">Price (Rs.)<input name="price" type="number" defaultValue={editing === "new" ? "" : editing.price} className={`${inp} mt-1`} /></label>
              <label className="text-sm">Stock<input name="stock" type="number" defaultValue={editing === "new" ? "" : editing.stock} className={`${inp} mt-1`} /></label>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-input text-xs text-muted-foreground"><Upload className="h-4 w-4" />Upload images<input type="file" accept="image/*" multiple className="sr-only" /></label>
              <div className="flex gap-2 sm:col-span-3"><button className="h-10 rounded-lg bg-primary px-4 text-sm text-primary-foreground">Save</button><button type="button" onClick={() => setEditing(null)} className="h-10 rounded-lg border border-input px-4 text-sm">Cancel</button></div>
            </form>
          )}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-2">Product</th><th>Price</th><th>Stock</th><th /></tr></thead>
              <tbody className="divide-y divide-border">
                {items.map((p) => (
                  <tr key={p.id}>
                    <td className="flex items-center gap-2 py-2"><img src={p.images[0]} alt="" className="h-10 w-10 rounded object-cover" />{p.name}</td>
                    <td>{formatNPR(p.price)}</td>
                    <td className={p.stock === 0 ? "text-destructive" : ""}>{p.stock}</td>
                    <td className="text-right"><button onClick={() => setEditing(p)} className="text-primary underline">Edit</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {tab === "orders" && (
        <Card>
          <h2 className="font-semibold">Orders for {store.name}</h2>
          <ul className="mt-4 divide-y divide-border text-sm">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="font-medium">{o.id}</span><span className="flex-1">{o.p.name} ×{o.q}</span>
                <span>{formatNPR(o.p.price * o.q)}</span>
                <select defaultValue={o.status} className="h-9 rounded-lg border border-input bg-card px-2"><option>Pending</option><option>Shipped</option><option>Delivered</option></select>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {tab === "settings" && <AccountSettings />}
      {tab === "store" && (
        <Card>
          <h2 className="font-semibold">Store information</h2>
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); toast.success("Store profile saved locally"); }}>
            <label className="text-sm">Store name<input defaultValue={store.name} className={`${inp} mt-1`} /></label>
            <label className="text-sm">City<input defaultValue={store.city} className={`${inp} mt-1`} /></label>
            <label className="text-sm sm:col-span-2">Description<textarea defaultValue={store.description} rows={3} className="mt-1 w-full rounded-lg border border-input bg-card p-3 text-sm" /></label>
            <div><button className="h-10 rounded-lg bg-primary px-4 text-sm text-primary-foreground">Save</button></div>
          </form>
        </Card>
      )}
    </DashboardShell>
  );
}
