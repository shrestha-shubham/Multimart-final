import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canMoveTo, FULFILLMENT, type Fulfillment } from "@/lib/fulfillment";

export interface StoreOrderItem { id: string; productId: string; name: string; image: string; unitPrice: number; quantity: number; status: Fulfillment }
export interface StoreOrder { orderId: string; orderNumber: string; createdAt: string; paymentMethod: string; paymentStatus: string; customer: string; phone: string; address: string; items: StoreOrderItem[]; total: number; status: Fulfillment }

async function ownedStore(supabase: any, userId: string) {
  const { data: role } = await supabase.from("user_roles").select("role").eq("user_id", userId).single();
  if (role?.role !== "seller") throw new Error("Only seller accounts can manage orders.");
  const { data } = await supabase.from("store_owners").select("store_id").eq("user_id", userId).maybeSingle();
  if (!data) throw new Error("No store is linked to your account yet.");
  return data.store_id as string;
}

/** Only this store's lines of each order, plus the delivery details needed to ship them. */
export const listStoreOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const storeId = await ownedStore(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("order_items")
      .select("id, order_id, product_id, name, image, unit_price, quantity, fulfillment_status, orders!inner(order_number, created_at, payment_method, payment_status, full_name, phone, province, district, municipality, ward, street, landmark)")
      .eq("store_id", storeId).order("created_at", { ascending: false, referencedTable: "orders" }).limit(500);
    if (error) { console.error(error); throw new Error("Couldn't load your orders."); }
    const map = new Map<string, any>();
    for (const r of data as any[]) {
      const o = r.orders;
      if (!map.has(r.order_id)) map.set(r.order_id, {
        orderId: r.order_id, orderNumber: o.order_number, createdAt: o.created_at, paymentMethod: o.payment_method, paymentStatus: o.payment_status,
        customer: o.full_name, phone: o.phone,
        address: [o.street, `Ward ${o.ward}`, o.municipality, o.district, o.province].join(", ") + (o.landmark ? ` (near ${o.landmark})` : ""),
        items: [] as { id: string; productId: string; name: string; image: string; unitPrice: number; quantity: number; status: Fulfillment }[],
      });
      map.get(r.order_id).items.push({ id: r.id, productId: r.product_id, name: r.name, image: r.image, unitPrice: r.unit_price, quantity: r.quantity, status: r.fulfillment_status });
    }
    const orders: StoreOrder[] = [...map.values()].map((o) => ({ ...o, total: o.items.reduce((s: number, i: any) => s + i.unitPrice * i.quantity, 0), status: o.items[0].status as Fulfillment }));
    orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { storeId, orders } as { storeId: string; orders: StoreOrder[] };
  });

/** Updates this store's lines of one order; other stores' lines are untouched. */
export const updateFulfillment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ orderId: z.string().uuid(), status: z.enum(FULFILLMENT) }).parse(i))
  .handler(async ({ data, context }) => {
    const storeId = await ownedStore(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: lines } = await supabaseAdmin.from("order_items").select("id, fulfillment_status").eq("order_id", data.orderId).eq("store_id", storeId);
    if (!lines?.length) throw new Error("Order not found.");
    const from = lines[0]!.fulfillment_status as Fulfillment;
    if (!canMoveTo(from, data.status)) throw new Error(`Can't change an order from ${from} to ${data.status}.`);
    const { error } = await supabaseAdmin.from("order_items").update({ fulfillment_status: data.status, updated_at: new Date().toISOString() })
      .eq("order_id", data.orderId).eq("store_id", storeId).eq("fulfillment_status", from);
    if (error) { console.error(error); throw new Error("Couldn't update the order."); }
    return { status: data.status };
  });
