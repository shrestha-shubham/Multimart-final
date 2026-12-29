import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { listSellers, setSellerStore, listLinkHistory, type SellerRow } from "@/lib/admin.functions";
import { categories, categoryName, stores, storeById } from "@/data/catalog";
import type { Store } from "@/data/types";
import { DashboardGraph } from "@/components/site/DashboardGraph";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw redirect({ to: "/auth" });
    const { data } = await supabase.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
    if (!data) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Admin Dashboard — MultiMart" },
      { name: "description", content: "Manage MultiMart sellers and their store assignments." },
      { property: "og:title", content: "Admin Dashboard — MultiMart" },
      { property: "og:description", content: "MultiMart admin tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const list = useServerFn(listSellers);
  const q = useQuery({ queryKey: ["admin-sellers"], queryFn: () => list() });
  const [filter, setFilter] = useState("");
  const [storeFilter, setStoreFilter] = useState("");
  const sellers = q.data ?? [];
  const rows = sellers.filter((r) => `${r.email} ${r.name}`.toLowerCase().includes(filter.toLowerCase()));
  const linked = sellers.filter((r) => r.storeId).length;
  const shownStores = stores.filter(store => {
    const seller = sellers.find(row => row.storeId === store.id);
    return `${store.name} ${store.city} ${categoryName(store.category)} ${seller?.name ?? ""} ${seller?.email ?? ""}`.toLowerCase().includes(storeFilter.toLowerCase());
  });
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-2xl font-semibold">Admin dashboard</h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage seller accounts and their store assignments.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[["Website stores", stores.length], ["Registered sellers", sellers.length], ["Linked sellers", linked]].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{q.isLoading && label !== "Website stores" ? "…" : q.error && label !== "Website stores" ? "—" : value}</p></div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <DashboardGraph title="Stores by category" description="All stores currently shown on the website." bars={categories.map(category => ({ label: category.name, value: stores.filter(store => store.category === category.slug).length }))} />
        {q.isLoading ? <p role="status" className="rounded-xl border border-border p-5">Loading assignment graph…</p> : q.error ? <p role="alert" className="rounded-xl border border-border p-5 text-destructive">Unable to load assignment graph.</p> : <DashboardGraph title="Store and seller assignments" description="Current assignments, not example figures." bars={[
          { label: "Stores with a seller", value: stores.filter(store => sellers.some(seller => seller.storeId === store.id)).length },
          { label: "Stores without a seller", value: stores.filter(store => !sellers.some(seller => seller.storeId === store.id)).length },
          { label: "Sellers without a store", value: sellers.length - linked },
        ]} />}
      </div>
      <section className="mt-8" aria-labelledby="seller-management">
      <h2 id="seller-management" className="font-display text-lg font-semibold">Seller management</h2>
      <p className="mt-1 text-sm text-muted-foreground">Each store can have one seller, and each seller one store.</p>
      <h3 className="mt-6 font-semibold">Website stores</h3>
      <p className="mt-1 text-sm text-muted-foreground">Every public store is listed here. Unassigned stores do not yet have a linked seller account.</p>
      <input value={storeFilter} onChange={e => setStoreFilter(e.target.value)} placeholder="Search stores, cities or sellers" aria-label="Search website stores" className="mt-4 h-10 w-full max-w-sm rounded-lg border border-input bg-card px-3 text-sm" />
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm" aria-label="Website stores and sellers">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-3">Store</th><th className="p-3">Category / City</th><th className="p-3">Seller account</th><th className="p-3">Assignment</th></tr></thead>
          <tbody className="divide-y divide-border">{shownStores.map(store => <StoreRow key={`${store.id}-${sellers.find(seller => seller.storeId === store.id)?.userId ?? "unassigned"}`} store={store} sellers={sellers} disabled={q.isLoading || !!q.error} />)}</tbody>
        </table>
        {!shownStores.length && <p className="p-6 text-sm text-muted-foreground">No stores match your search.</p>}
      </div>
      <h3 className="mt-8 font-semibold">Registered seller accounts</h3>
      <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search by email or name" aria-label="Search sellers" className="mt-4 h-10 w-full max-w-sm rounded-lg border border-input bg-card px-3 text-sm" />
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
        {q.isLoading ? <p className="p-6 text-sm text-muted-foreground">Loading sellers…</p>
          : q.error ? <p className="p-6 text-sm text-destructive">{(q.error as Error).message}</p>
          : rows.length === 0 ? <p className="p-6 text-sm text-muted-foreground">No seller accounts found.</p>
          : <table className="w-full text-sm" aria-label="Registered seller accounts">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-3">Seller</th><th className="p-3">Store</th><th className="p-3" /></tr></thead>
              <tbody className="divide-y divide-border">{rows.map((r) => <Row key={`${r.userId}-${r.storeId ?? "unassigned"}`} row={r} all={q.data ?? []} />)}</tbody>
            </table>}
      </div>
      </section>
      <History />
    </div>
  );
}

function StoreRow({ store, sellers, disabled }: { store: Store; sellers: SellerRow[]; disabled: boolean }) {
  const owner = sellers.find(seller => seller.storeId === store.id);
  const [sellerId, setSellerId] = useState(owner?.userId ?? "");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(setSellerStore);
  const qc = useQueryClient();
  const run = async (unlink = false) => {
    const userId = unlink ? owner?.userId : sellerId;
    if (!userId) return;
    setBusy(true);
    try {
      await save({ data: { userId, storeId: unlink ? null : store.id } });
      toast.success(unlink ? "Seller unlinked" : "Seller linked");
      await qc.invalidateQueries({ queryKey: ["admin-sellers"] });
    } catch (error) { toast.error(error instanceof Error ? error.message : "Unable to update assignment."); }
    finally { setBusy(false); }
  };
  return <tr>
    <td className="p-3"><Link to="/stores/$storeId" params={{ storeId: store.id }} className="font-medium text-primary underline-offset-4 hover:underline">{store.name}</Link></td>
    <td className="p-3"><div>{categoryName(store.category)}</div><div className="text-xs text-muted-foreground">{store.city}</div></td>
    <td className="p-3"><select aria-label={`Seller for ${store.name}`} value={sellerId} onChange={e => setSellerId(e.target.value)} disabled={disabled || busy || !!owner} className="h-10 w-full min-w-52 rounded-lg border border-input bg-card px-2">
      <option value="">{disabled ? "Loading unavailable" : "No seller assigned"}</option>
      {sellers.map(seller => <option key={seller.userId} value={seller.userId} disabled={!!seller.storeId && seller.storeId !== store.id}>{seller.name ? `${seller.name} · ` : ""}{seller.email}{seller.storeId && seller.storeId !== store.id ? " (already linked)" : ""}</option>)}
    </select></td>
    <td className="whitespace-nowrap p-3">{owner ? <button disabled={busy || disabled} onClick={() => run(true)} className="h-10 rounded-lg border border-input px-4 disabled:opacity-50">Unlink</button> : <button disabled={busy || disabled || !sellerId} onClick={() => run()} className="h-10 rounded-lg bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-50">Assign seller</button>}</td>
  </tr>;
}

function History() {
  const list = useServerFn(listLinkHistory);
  const q = useQuery({ queryKey: ["admin-sellers", "history"], queryFn: () => list() });
  return (
    <section className="mt-10">
      <h2 className="font-display text-lg font-semibold">Assignment history</h2>
      <p className="mt-1 text-sm text-muted-foreground">Latest 100 changes, newest first.</p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
        {q.isLoading ? <p className="p-6 text-sm text-muted-foreground">Loading history…</p>
          : q.error ? <p className="p-6 text-sm text-destructive">{(q.error as Error).message}</p>
          : !q.data?.length ? <p className="p-6 text-sm text-muted-foreground">No changes recorded yet.</p>
          : <table className="w-full text-sm" aria-label="Assignment history">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="p-3">When</th><th className="p-3">Store</th><th className="p-3">Change</th><th className="p-3">Seller</th><th className="p-3">Changed by</th></tr></thead>
              <tbody className="divide-y divide-border">{q.data.map((h) => (
                <tr key={h.id}>
                  <td className="whitespace-nowrap p-3">{new Date(h.createdAt).toLocaleString()}</td>
                  <td className="p-3">{storeById(h.storeId)?.name ?? h.storeId}</td>
                  <td className="p-3">{h.action === "linked" ? "Linked" : "Unlinked"}</td>
                  <td className="p-3">{h.sellerEmail}</td>
                  <td className="p-3">{h.changedByEmail}</td>
                </tr>))}</tbody>
            </table>}
      </div>
    </section>
  );
}

function Row({ row, all }: { row: SellerRow; all: SellerRow[] }) {
  const save = useServerFn(setSellerStore);
  const qc = useQueryClient();
  const [storeId, setStoreId] = useState(row.storeId ?? "");
  const [busy, setBusy] = useState(false);
  const takenBy = (id: string) => all.find((r) => r.storeId === id && r.userId !== row.userId);
  const run = async (next: string | null) => {
    setBusy(true);
    try {
      await save({ data: { userId: row.userId, storeId: next } });
      toast.success(next ? "Seller linked" : "Seller unlinked");
      await qc.invalidateQueries({ queryKey: ["admin-sellers"] });
    } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setBusy(false); }
  };
  return (
    <tr>
      <td className="p-3"><div className="font-medium">{row.email}</div>{row.name && <div className="text-xs text-muted-foreground">{row.name}</div>}</td>
      <td className="p-3">
        <select value={storeId} onChange={(e) => setStoreId(e.target.value)} aria-label={`Store for ${row.email}`} className="h-10 w-full min-w-48 rounded-lg border border-input bg-card px-2 text-sm">
          <option value="">— No store —</option>
          {stores.map((s) => { const t = takenBy(s.id); return <option key={s.id} value={s.id} disabled={!!t}>{s.name}{t ? ` (linked to ${t.email})` : ""}</option>; })}
        </select>
      </td>
      <td className="whitespace-nowrap p-3 text-right">
        <button disabled={busy || !storeId || storeId === row.storeId} onClick={() => run(storeId)} className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">Save</button>
        {row.storeId && <button disabled={busy} onClick={() => { setStoreId(""); run(null); }} className="ml-2 h-10 rounded-lg border border-input px-4 text-sm disabled:opacity-50">Unlink</button>}
      </td>
    </tr>
  );
}
