import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/site/DashboardShell";
import { formatNPR } from "@/data/catalog";
import { PAYMENT_LABEL, type PaymentMethod } from "@/lib/checkout";
import { canMoveTo, FULFILLMENT, FULFILLMENT_LABEL, type Fulfillment } from "@/lib/fulfillment";
import { listStoreOrders, updateFulfillment } from "@/lib/seller-orders.functions";

export function useStoreOrders() {
  const fn = useServerFn(listStoreOrders);
  return useQuery({ queryKey: ["store-orders"], queryFn: () => fn() });
}

const badge: Record<Fulfillment, string> = {
  pending: "bg-accent/15 text-accent", processing: "bg-secondary text-foreground", shipped: "bg-primary/10 text-primary",
  delivered: "bg-success/15 text-success", cancelled: "bg-destructive/10 text-destructive",
};

export function SellerOrders({ storeName }: { storeName: string }) {
  const q = useStoreOrders();
  const qc = useQueryClient();
  const update = useServerFn(updateFulfillment);
  const [filter, setFilter] = useState<Fulfillment | "all">("all");
  const m = useMutation({
    mutationFn: (v: { orderId: string; status: Fulfillment }) => update({ data: v }),
    onSuccess: (r) => { toast.success(`Order marked ${FULFILLMENT_LABEL[r.status].toLowerCase()}`); void qc.invalidateQueries({ queryKey: ["store-orders"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't update the order"),
  });

  if (q.isLoading) return <Card><p role="status" className="text-sm text-muted-foreground">Loading orders…</p></Card>;
  if (q.error) return <Card><p role="alert" className="text-sm text-destructive">{q.error.message}</p></Card>;
  const orders = q.data?.orders ?? [];
  const shown = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Orders for {storeName}</h2>
        <label className="text-sm">Show{" "}
          <select value={filter} onChange={(e) => setFilter(e.target.value as Fulfillment | "all")} className="ml-1 h-9 rounded-lg border border-input bg-card px-2">
            <option value="all">All ({orders.length})</option>
            {FULFILLMENT.map((s) => <option key={s} value={s}>{FULFILLMENT_LABEL[s]} ({orders.filter((o) => o.status === s).length})</option>)}
          </select>
        </label>
      </div>
      {!shown.length ? <p className="mt-6 text-sm text-muted-foreground">{orders.length ? "No orders with this status." : "No orders yet. New orders for your products will appear here."}</p> : (
        <ul className="mt-4 space-y-4">
          {shown.map((o) => {
            const next = FULFILLMENT.filter((s) => canMoveTo(o.status, s));
            return (
              <li key={o.orderId} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · {PAYMENT_LABEL[o.paymentMethod as PaymentMethod] ?? o.paymentMethod} · {o.paymentStatus === "cod" ? "collect on delivery" : o.paymentStatus}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge[o.status]}`}>{FULFILLMENT_LABEL[o.status]}</span>
                </div>
                <ul className="mt-3 space-y-2 text-sm">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex items-center gap-3">
                      {i.image && <img src={i.image} alt="" className="h-10 w-10 rounded object-cover" />}
                      <span className="flex-1">{i.name} × {i.quantity}</span><span>{formatNPR(i.unitPrice * i.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 grid gap-3 border-t border-border pt-3 text-sm sm:grid-cols-[1fr_auto]">
                  <p className="text-muted-foreground"><span className="font-medium text-foreground">{o.customer}</span> · {o.phone}<br />{o.address}</p>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <span className="font-semibold">{formatNPR(o.total)}</span>
                    {next.map((s) => (
                      <button key={s} disabled={m.isPending} onClick={() => { if (s !== "cancelled" || confirm("Cancel this order?")) m.mutate({ orderId: o.orderId, status: s }); }}
                        className={`h-9 rounded-lg px-3 text-xs font-semibold disabled:opacity-50 ${s === "cancelled" ? "border border-input text-destructive" : "bg-primary text-primary-foreground"}`}>
                        {s === "cancelled" ? "Cancel" : `Mark ${FULFILLMENT_LABEL[s].toLowerCase()}`}
                      </button>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
