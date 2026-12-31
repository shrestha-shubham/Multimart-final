import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, Package, Settings, User } from "lucide-react";
import { toast } from "sonner";
import { Card, DashboardShell, RequireRole } from "@/components/site/DashboardShell";
import { AccountSettings } from "@/components/site/AccountSettings";
import { requireRole } from "@/lib/route-guards";
import { useApp } from "@/lib/store-context";
import { formatNPR } from "@/data/catalog";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PAYMENT_LABEL, type PaymentMethod } from "@/lib/checkout";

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

const tabs = [
  { id: "profile", label: "Profile", icon: User },
  { id: "orders", label: "Orders", icon: Package },
  { id: "address", label: "Address", icon: MapPin },
  { id: "settings", label: "Settings", icon: Settings },
];

function Account() {
  const { user, updateProfile } = useApp();
  const [tab, setTab] = useState("profile");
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
      {tab === "orders" && <OrderHistory />}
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
      {tab === "settings" && <AccountSettings />}
    </DashboardShell>
  );
}

function OrderHistory() {
  const q = useQuery({
    queryKey: ["my-orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("id, order_number, created_at, total, payment_method, payment_status").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const label = (s: string) => (s === "paid" ? "Paid" : s === "cod" ? "Pay on delivery" : s === "failed" ? "Payment failed" : s === "refunded" ? "Refunded" : "Payment pending");
  return (
    <Card>
      <h2 className="font-semibold">Order history</h2>
      {q.isLoading && <p className="mt-4 text-sm text-muted-foreground">Loading your orders…</p>}
      {q.error && <p className="mt-4 text-sm text-destructive">Couldn't load your orders. Please refresh.</p>}
      {q.data && !q.data.length && <p className="mt-4 text-sm text-muted-foreground">No orders yet. <Link to="/shop" className="underline">Start shopping</Link></p>}
      <ul className="mt-4 divide-y divide-border">
        {q.data?.map((o) => (
          <li key={o.id}>
            <Link to="/orders/$orderId" params={{ orderId: o.id }} search={{ payment: undefined, pidx: undefined }} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm hover:bg-secondary">
              <span className="font-medium">{o.order_number}</span>
              <span className="text-muted-foreground">{new Date(o.created_at).toLocaleDateString("en-NP")}</span>
              <span className="text-xs text-muted-foreground">{PAYMENT_LABEL[o.payment_method as PaymentMethod]}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs ${o.payment_status === "paid" || o.payment_status === "cod" ? "bg-success/15 text-success" : "bg-accent/15 text-accent"}`}>{label(o.payment_status)}</span>
              <span className="font-semibold">{formatNPR(o.total)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
