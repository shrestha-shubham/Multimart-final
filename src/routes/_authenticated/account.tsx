import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, Package, Settings, User } from "lucide-react";
import { toast } from "sonner";
import { Card, DashboardShell, RequireRole } from "@/components/site/DashboardShell";
import { requireRole } from "@/lib/route-guards";
import { useApp } from "@/lib/store-context";
import { formatNPR, products, storeById } from "@/data/catalog";

export const Route = createFileRoute("/_authenticated/account")({
  beforeLoad: () => requireRole("customer"),
  head: () => ({
    meta: [
      { title: "My Account — MultiMart" },
      { name: "description", content: "View your profile, orders and delivery address on MultiMart." },
      { property: "og:title", content: "My Account — MultiMart" },
      { property: "og:description", content: "Your MultiMart customer dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <RequireRole role="customer"><Account /></RequireRole>,
});

// Sample orders — replace with GET /orders
const P = (i: number) => { const p = products[i]; if (!p) throw new Error("Missing sample product"); return p; };
const orders = [
  { id: "MM-10482", date: "2026-10-09", status: "Delivered", items: [{ p: P(0), q: 1 }, { p: P(18), q: 2 }] },
  { id: "MM-10377", date: "2026-09-21", status: "Shipped", items: [{ p: P(27), q: 3 }] },
  { id: "MM-10211", date: "2026-08-30", status: "Processing", items: [{ p: P(11), q: 1 }] },
];

const tabs = [
  { id: "profile", label: "Profile", icon: User },
  { id: "orders", label: "Orders", icon: Package },
  { id: "address", label: "Address", icon: MapPin },
  { id: "settings", label: "Settings", icon: Settings },
];

function Account() {
  const { user, updateProfile } = useApp();
  const [tab, setTab] = useState("profile");
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const inp = "h-11 w-full rounded-lg border border-input bg-card px-3 text-sm";
  if (!user) return null;
  return (
    <DashboardShell title={`Namaste, ${user.name.split(" ")[0]}`} tabs={tabs} active={tab} onChange={setTab}>
      {tab === "profile" && (
        <Card>
          <h2 className="font-semibold">Profile information</h2>
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const name = String(f.get("name")).trim(); if (name.length < 2) { toast.error("Enter a valid name"); return; } try { await updateProfile(name, String(f.get("phone") ?? "").trim()); toast.success("Profile updated"); } catch { toast.error("Unable to save your profile. Please try again."); } }}>
            <div><label className="mb-1 block text-sm font-medium" htmlFor="name">Name</label><input id="name" name="name" defaultValue={user.name} className={inp} /></div>
            <div><label className="mb-1 block text-sm font-medium" htmlFor="em">Email</label><input id="em" value={user.email} disabled className={`${inp} opacity-60`} /></div>
            <div><label className="mb-1 block text-sm font-medium" htmlFor="ph">Phone</label><input id="ph" name="phone" defaultValue={user.phone} placeholder="98XXXXXXXX" className={inp} /></div>
            <div className="flex items-end"><button className="h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground">Save changes</button></div>
          </form>
        </Card>
      )}
      {tab === "orders" && (
        <Card>
          <h2 className="font-semibold">Order history</h2>
          <p className="text-xs text-muted-foreground">Sample orders shown until order history is connected.</p>
          <ul className="mt-4 divide-y divide-border">
            {orders.map((o) => {
              const total = o.items.reduce((s, i) => s + i.p.price * i.q, 0);
              const open = openOrder === o.id;
              return (
                <li key={o.id} className="py-3">
                  <button onClick={() => setOpenOrder(open ? null : o.id)} aria-expanded={open} className="flex w-full flex-wrap items-center justify-between gap-2 text-left text-sm">
                    <span className="font-medium">{o.id}</span>
                    <span className="text-muted-foreground">{o.date}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs ${o.status === "Delivered" ? "bg-success/15 text-success" : "bg-accent/15 text-accent"}`}>{o.status}</span>
                    <span className="font-semibold">{formatNPR(total)}</span>
                  </button>
                  {open && (
                    <div className="mt-3 space-y-2 rounded-lg bg-secondary p-3">
                      {o.items.map(({ p, q }) => (
                        <div key={p.id} className="flex items-center gap-3 text-sm">
                          <img src={p.images[0]} alt="" className="h-10 w-10 rounded object-cover" />
                          <div className="flex-1"><Link to="/products/$productId" params={{ productId: p.id }} className="hover:underline">{p.name}</Link><p className="text-xs text-muted-foreground">{storeById(p.storeId)?.name} · ×{q}</p></div>
                          <span>{formatNPR(p.price * q)}</span>
                        </div>
                      ))}
                      <p className="pt-1 text-xs text-muted-foreground">Delivering to: Baneshwor, Ward 10, Kathmandu Metropolitan City, Bagmati</p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {tab === "address" && (
        <Card>
          <h2 className="font-semibold">Saved delivery address</h2>
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); toast.success("Address saved on this device"); }}>
            {[["Province", "Bagmati"], ["District", "Kathmandu"], ["Municipality", "Kathmandu Metropolitan City"], ["Ward no.", "10"], ["Street / Tole", "Baneshwor"], ["Landmark", "Near Everest Hotel"]].map(([l, v]) => (
              <div key={l}><label className="mb-1 block text-sm font-medium">{l}<input defaultValue={v} className={`${inp} mt-1 font-normal`} /></label></div>
            ))}
            <div><button className="h-11 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground">Save address</button></div>
          </form>
        </Card>
      )}
      {tab === "settings" && (
        <Card>
          <h2 className="font-semibold">Account settings</h2>
          <div className="mt-4 space-y-3 text-sm">
            {["Email me order updates", "SMS delivery notifications", "Promotions from stores I follow"].map((l, i) => (
              <label key={l} className="flex items-center justify-between rounded-lg border border-border p-3">{l}<input type="checkbox" defaultChecked={i < 2} className="h-4 w-4 accent-[var(--primary)]" /></label>
            ))}
          </div>
        </Card>
      )}
    </DashboardShell>
  );
}
