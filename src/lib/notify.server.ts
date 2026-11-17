import { formatNPR } from "@/data/catalog";

/** Alerts each store owner whose products are in the order. Never throws: a failed alert must not fail the order. */
export async function notifyStoreOwners(admin: any, orderId: string, kind: "new_order" | "payment_paid") {
  try {
    const { data: order } = await admin.from("orders").select("order_number").eq("id", orderId).single();
    const { data: lines } = await admin.from("order_items").select("store_id, unit_price, quantity").eq("order_id", orderId);
    if (!order || !lines?.length) return;
    const byStore = new Map<string, { qty: number; total: number }>();
    for (const l of lines) { const s = byStore.get(l.store_id) ?? { qty: 0, total: 0 }; s.qty += l.quantity; s.total += l.unit_price * l.quantity; byStore.set(l.store_id, s); }
    const { data: owners } = await admin.from("store_owners").select("user_id, store_id").in("store_id", [...byStore.keys()]);
    if (!owners?.length) return;
    const rows = owners.map((o: { user_id: string; store_id: string }) => {
      const s = byStore.get(o.store_id)!;
      return kind === "new_order"
        ? { user_id: o.user_id, kind, order_id: orderId, title: `New order ${order.order_number}`, body: `${s.qty} item${s.qty > 1 ? "s" : ""} · ${formatNPR(s.total)}` }
        : { user_id: o.user_id, kind, order_id: orderId, title: `Payment received for ${order.order_number}`, body: `${formatNPR(s.total)} paid online — ready to pack.` };
    });
    const { error } = await admin.from("notifications").insert(rows);
    if (error) console.error("notify failed", error);
  } catch (e) { console.error("notify failed", e); }
}
