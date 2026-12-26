import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { addressSchema, PAYMENT_METHODS, priceCart, assertCanPurchase } from "@/lib/checkout";

const placeSchema = z.object({
  address: addressSchema,
  deliveryProof: z.string().min(1).max(5000),
  method: z.enum(PAYMENT_METHODS),
  items: z.array(z.object({ productId: z.string().max(40), quantity: z.number().int() })).max(50),
});

// eSewa publishes these test credentials; set ESEWA_* secrets to go live.
const esewa = () => {
  const live = process.env["ESEWA_ENV"] === "live";
  return {
    productCode: process.env["ESEWA_PRODUCT_CODE"] || "EPAYTEST",
    secret: process.env["ESEWA_SECRET_KEY"] || "8gBm/:&EnhH.1/q",
    formUrl: live ? "https://epay.esewa.com.np/api/epay/main/v2/form" : "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
    statusUrl: live ? "https://epay.esewa.com.np/api/epay/transaction/status/" : "https://rc.esewa.com.np/api/epay/transaction/status/",
  };
};
const khaltiBase = () => (process.env["KHALTI_ENV"] === "live" ? "https://khalti.com/api/v2" : "https://dev.khalti.com/api/v2");

async function hmacBase64(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
  return btoa(String.fromCharCode(...sig));
}

export const placeOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => placeSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: role } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).single();
    if (role?.role !== "customer" && role?.role !== "seller") throw new Error("Sign in with a customer or seller account to place orders.");
    const deliverySecret = process.env["LOVABLE_API_KEY"];
    if (!deliverySecret) throw new Error("Address checking is unavailable. Please try again later.");
    const { verifyDeliveryProof } = await import("@/lib/delivery-proof.server");
    const location = await verifyDeliveryProof(deliverySecret, data.deliveryProof, context.userId, data.address);
    const priced = priceCart(data.items);
    const { data: ownership, error: ownershipError } = await context.supabase.from("store_owners").select("store_id").eq("user_id", context.userId);
    if (ownershipError) throw new Error("We couldn't check store ownership. Please try again.");
    assertCanPurchase(priced.lines, (ownership ?? []).map((row) => row.store_id));
    const khaltiKey = process.env["KHALTI_SECRET_KEY"];
    if (data.method === "khalti" && !khaltiKey) throw new Error("Khalti payments aren't available yet. Please choose another payment option.");

    const origin = new URL(getRequest().url).origin;
    const orderNumber = `MM-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;
    const a = data.address;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("orders").insert({
      order_number: orderNumber, user_id: context.userId, payment_method: data.method,
      payment_status: data.method === "cod" ? "cod" : "pending",
      full_name: a.fullName, phone: a.phone, email: a.email, province: a.province, district: a.district,
      municipality: a.municipality, ward: a.ward, street: a.street, landmark: a.landmark || null,
      subtotal: priced.subtotal, delivery_fee: priced.delivery, total: priced.total,
      delivery_latitude: location.lat, delivery_longitude: location.lng,
      delivery_map_label: location.label || null, delivery_mapping_status: location.status,
    }).select("id").single();
    if (error || !order) { console.error(error); throw new Error("We couldn't place your order. Please try again."); }
    const { error: itemErr } = await supabaseAdmin.from("order_items").insert(priced.lines.map((l) => ({
      order_id: order.id, product_id: l.productId, store_id: l.storeId, name: l.name, image: l.image, unit_price: l.unitPrice, quantity: l.quantity,
    })));
    if (itemErr) { console.error(itemErr); await supabaseAdmin.from("orders").delete().eq("id", order.id); throw new Error("We couldn't place your order. Please try again."); }

    const { notifyStoreOwners } = await import("@/lib/notify.server");
    await notifyStoreOwners(supabaseAdmin, order.id, "new_order");

    const returnUrl = `${origin}/orders/${order.id}`;
    if (data.method === "esewa") {
      const e = esewa();
      const total = String(priced.total);
      const fields: Record<string, string> = {
        amount: total, tax_amount: "0", total_amount: total, transaction_uuid: orderNumber, product_code: e.productCode,
        product_service_charge: "0", product_delivery_charge: "0", success_url: returnUrl, failure_url: `${returnUrl}?payment=failed`,
        signed_field_names: "total_amount,transaction_uuid,product_code",
      };
      fields["signature"] = await hmacBase64(e.secret, `total_amount=${total},transaction_uuid=${orderNumber},product_code=${e.productCode}`);
      return { orderId: order.id, esewa: { url: e.formUrl, fields } };
    }
    if (data.method === "khalti") {
      const res = await fetch(`${khaltiBase()}/epayment/initiate/`, {
        method: "POST",
        headers: { Authorization: `Key ${khaltiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          return_url: returnUrl, website_url: origin, amount: priced.total * 100, purchase_order_id: orderNumber,
          purchase_order_name: `MultiMart order ${orderNumber}`, customer_info: { name: a.fullName, email: a.email, phone: a.phone.replace(/^\+977/, "") },
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { payment_url?: string; pidx?: string };
      if (!res.ok || !body.payment_url) { console.error("Khalti initiate failed", res.status, body); return { orderId: order.id, paymentError: "Khalti couldn't start the payment. You can retry from your order page." }; }
      await supabaseAdmin.from("orders").update({ payment_ref: body.pidx ?? null }).eq("id", order.id);
      return { orderId: order.id, redirectUrl: body.payment_url };
    }
    return { orderId: order.id };
  });

/** Confirms an online payment with eSewa/Khalti directly — browser return params are never trusted alone. */
export const verifyPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid(), pidx: z.string().max(100).optional() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: order } = await context.supabase.from("orders").select("id, order_number, payment_method, payment_status, payment_ref, total").eq("id", data.orderId).single();
    if (!order) throw new Error("Order not found.");
    if (order.payment_status !== "pending") return { status: order.payment_status };
    let paid = false; let ref: string | null = order.payment_ref;
    if (order.payment_method === "esewa") {
      const e = esewa();
      const res = await fetch(`${e.statusUrl}?product_code=${encodeURIComponent(e.productCode)}&total_amount=${order.total}&transaction_uuid=${encodeURIComponent(order.order_number)}`);
      const body = (await res.json().catch(() => ({}))) as { status?: string; ref_id?: string };
      paid = body.status === "COMPLETE"; if (paid) ref = body.ref_id ?? ref;
    } else if (order.payment_method === "khalti") {
      const key = process.env["KHALTI_SECRET_KEY"]; const pidx = order.payment_ref;
      if (!key || !pidx || (data.pidx && data.pidx !== pidx)) return { status: "pending" };
      const res = await fetch(`${khaltiBase()}/epayment/lookup/`, { method: "POST", headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ pidx }) });
      const body = (await res.json().catch(() => ({}))) as { status?: string; total_amount?: number; transaction_id?: string };
      paid = body.status === "Completed" && body.total_amount === order.total * 100;
    } else return { status: order.payment_status };
    if (!paid) return { status: "pending" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated } = await supabaseAdmin.from("orders").update({ payment_status: "paid", payment_ref: ref }).eq("id", order.id).eq("payment_status", "pending").select("id");
    if (updated?.length) { const { notifyStoreOwners } = await import("@/lib/notify.server"); await notifyStoreOwners(supabaseAdmin, order.id, "payment_paid"); }
    return { status: "paid" };
  });
