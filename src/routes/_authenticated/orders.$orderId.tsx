import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { RequireRole } from "@/components/site/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { formatNPR } from "@/data/catalog";
import { PAYMENT_LABEL, type PaymentMethod } from "@/lib/checkout";
import { retryEsewaPayment, verifyPayment } from "@/lib/orders.functions";
import { submitEsewaPayment } from "@/lib/payment-form";
import { requireRole } from "@/lib/route-guards";

export const Route = createFileRoute("/_authenticated/orders/$orderId")({
  beforeLoad: () => requireRole("buyer"),
  validateSearch: (s: Record<string, unknown>) => ({
    payment: typeof s["payment"] === "string" ? s["payment"] : undefined,
    pidx: typeof s["pidx"] === "string" ? s["pidx"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Your Order — MultiMart" },
      { name: "description", content: "Order confirmation, delivery details and payment status for your MultiMart order." },
      { property: "og:title", content: "Your Order — MultiMart" },
      { property: "og:description", content: "Track your MultiMart order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <RequireRole role="buyer"><OrderPage /></RequireRole>,
});

// Placeholder bank details — replace with the marketplace's real account.
const BANK = { bank: "Nabil Bank Ltd.", name: "MultiMart Pvt. Ltd.", account: "0000-0000-0000-0000", branch: "Kathmandu" };

function OrderPage() {
  const { orderId } = Route.useParams();
  const { payment, pidx } = Route.useSearch();
  const verify = useServerFn(verifyPayment);
  const retry = useServerFn(retryEsewaPayment);
  const qc = useQueryClient();
  const tried = useRef(false);
  const [retrying, setRetrying] = useState(false);
  const q = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*, order_items(*)").eq("id", orderId).single();
      if (error) throw error;
      return data;
    },
  });
  const o = q.data;
  const online = o && (o.payment_method === "esewa" || o.payment_method === "khalti");
  const v = useQuery({
    queryKey: ["verify", orderId],
    enabled: !!online && (o?.payment_status === "pending" || o?.payment_status === "failed"),
    queryFn: () => verify({ data: { orderId, pidx } }),
  });
  useEffect(() => {
    if (v.data?.status === "paid" && !tried.current) { tried.current = true; void qc.invalidateQueries({ queryKey: ["order", orderId] }); }
  }, [v.data, qc, orderId]);

  if (q.isLoading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  if (!o) return <div className="mx-auto max-w-md px-4 py-20 text-center"><h1 className="font-display text-xl font-semibold">Order not found</h1><Link to="/account" className="mt-4 inline-block underline">My account</Link></div>;

  const paid = o.payment_status === "paid";
  const failed = !paid && (payment === "failed" || o.payment_status === "failed");
  const status = paid ? { icon: CheckCircle2, cls: "text-success", text: "Payment received" }
    : o.payment_status === "cod" ? { icon: CheckCircle2, cls: "text-success", text: "Order placed — pay on delivery" }
    : o.payment_status === "refunded" ? { icon: CheckCircle2, cls: "text-accent", text: "Payment refunded" }
    : failed ? { icon: XCircle, cls: "text-destructive", text: "Payment not completed" }
    : v.isFetching ? { icon: Loader2, cls: "animate-spin text-muted-foreground", text: "Checking your payment…" }
    : { icon: Clock, cls: "text-accent", text: o.payment_method === "bank" ? "Awaiting your bank transfer" : "Payment pending" };
  const Icon = status.icon;
  const retryPayment = async () => {
    setRetrying(true);
    try {
      const result = await retry({ data: { orderId } });
      if (result.alreadyPaid) {
        await qc.invalidateQueries({ queryKey: ["order", orderId] });
        setRetrying(false);
        return;
      }
      submitEsewaPayment(result.esewa);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't retry the eSewa payment.");
      await qc.invalidateQueries({ queryKey: ["order", orderId] });
      setRetrying(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-3"><Icon className={`h-7 w-7 ${status.cls}`} /><h1 className="font-display text-xl font-semibold">{status.text}</h1></div>
        <p className="mt-1 text-sm text-muted-foreground">Order {o.order_number} · {new Date(o.created_at).toLocaleString("en-NP")}</p>
        {paid && <div className="mt-4 rounded-lg bg-success/10 p-4 text-sm">
          <p className="font-medium">Payment successful</p>
          <p className="mt-1">Amount paid: {formatNPR(o.total)}</p>
          {o.payment_ref && <p>Transaction reference: {o.payment_ref}</p>}
          <a href="#order-details" className="mt-2 inline-block underline">View order details</a>
        </div>}
        {failed && <div className="mt-4 rounded-lg bg-destructive/10 p-4 text-sm">
          <p className="font-medium">The payment was cancelled or could not be completed.</p>
          {o.payment_method === "esewa" && (o.payment_status === "pending" || o.payment_status === "failed") && <button type="button" disabled={retrying} onClick={() => void retryPayment()} className="mt-2 underline disabled:opacity-60">
            {retrying ? "Preparing eSewa…" : "Retry eSewa payment"}
          </button>}
          {o.payment_method === "esewa" && <button type="button" onClick={() => v.refetch()} className="ml-4 mt-2 underline">Recheck payment</button>}
          <Link to="/checkout" className="ml-4 mt-2 inline-block underline">Return to checkout</Link>
        </div>}
        {o.payment_method === "bank" && !paid && (
          <div className="mt-4 rounded-lg bg-secondary p-4 text-sm">
            <p className="font-medium">Transfer {formatNPR(o.total)} to:</p>
            <p className="mt-1">{BANK.bank}, {BANK.branch} · {BANK.name} · A/C {BANK.account}</p>
            <p className="mt-1 text-muted-foreground">Use <strong>{o.order_number}</strong> as the remarks. We'll confirm once the transfer arrives.</p>
          </div>
        )}
        {online && !paid && !failed && (
          <p className="mt-4 text-sm text-muted-foreground">
            {v.error ? "We couldn't confirm your payment right now. If you were charged, try checking again." : "Payment is awaiting secure verification. If you were charged, it can take a moment to confirm."}
            {" "}<button className="underline" onClick={() => v.refetch()}>Check again</button>
          </p>
        )}
      </div>
      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section id="order-details" className="rounded-xl border border-border bg-card p-5 text-sm">
          <h2 className="font-semibold">Delivery</h2>
          <p className="mt-2">{o.full_name} · {o.phone}</p>
          <p className="text-muted-foreground">{o.street}, Ward {o.ward}, {o.municipality}, {o.district}, {o.province}{o.landmark ? ` (${o.landmark})` : ""}</p>
          {o.delivery_latitude != null && o.delivery_longitude != null && <p className="mt-2">Delivery pin: {o.delivery_latitude.toFixed(5)}, {o.delivery_longitude.toFixed(5)}</p>}
          {o.delivery_map_label && <p className="mt-1">Map address: {o.delivery_map_label} · © <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a></p>}
          {o.delivery_mapping_status && <p className="mt-1 text-xs text-muted-foreground">{o.delivery_mapping_status === "geocoded" ? "OpenStreetMap location matched" : "Mapped pin only"} — not verified for deliverability or residence.</p>}
          <h2 className="mt-4 font-semibold">Payment</h2>
          <p className="mt-1">{PAYMENT_LABEL[o.payment_method as PaymentMethod]}</p>
        </section>
        <section className="rounded-xl border border-border bg-card p-5 text-sm">
          <h2 className="font-semibold">Items</h2>
          <ul className="mt-2 space-y-2">
            {o.order_items.map((i) => (
              <li key={i.id} className="flex items-center gap-3">
                <img src={i.image} alt="" className="h-10 w-10 rounded object-cover" />
                <span className="flex-1">{i.name} ×{i.quantity}</span><span>{formatNPR(i.unit_price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-border pt-3">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatNPR(o.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Delivery</dt><dd>{formatNPR(o.delivery_fee)}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{formatNPR(o.total)}</dd></div>
          </dl>
        </section>
      </div>
      <div className="mt-6 flex gap-3"><Link to="/account" className="h-11 rounded-lg border border-input px-5 text-sm font-medium leading-[2.75rem] hover:bg-secondary">My orders</Link><Link to="/shop" className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold leading-[2.75rem] text-primary-foreground">Continue shopping</Link></div>
    </div>
  );
}
