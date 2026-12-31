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

const khaltiBase = () => (process.env["KHALTI_ENV"] === "live" ? "https://khalti.com/api/v2" : "https://dev.khalti.com/api/v2");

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
    const transactionUuid = data.method === "esewa" ? crypto.randomUUID() : null;
    if (data.method === "esewa") {
      const { getEsewaConfig } = await import("@/lib/esewa.server");
      getEsewaConfig();
    }
    const a = data.address;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("orders").insert({
      order_number: orderNumber, user_id: context.userId, payment_method: data.method,
      payment_status: data.method === "cod" ? "cod" : "pending",
      payment_uuid: transactionUuid,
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

    if (data.method === "esewa") {
      if (!transactionUuid) throw new Error("The eSewa transaction could not be created.");
      const { createEsewaForm, getEsewaConfig } = await import("@/lib/esewa.server");
      const esewaPayment = await createEsewaForm(getEsewaConfig(), {
        amount: priced.total,
        transactionUuid,
        successUrl: `${origin}/orders/${order.id}`,
        failureUrl: `${origin}/orders/${order.id}?payment=failed`,
      });
      return { orderId: order.id, esewa: esewaPayment };
    }
    const returnUrl = `${origin}/orders/${order.id}`;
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
    const { data: order, error: orderError } = await context.supabase.from("orders").select("id, order_number, payment_method, payment_status, payment_ref, payment_uuid, total").eq("id", data.orderId).single();
    if (orderError) throw new Error("Order not found or you don't have access to it.");
    if (!order) throw new Error("Order not found.");
    if (order.payment_status !== "pending" && !(order.payment_method === "esewa" && order.payment_status === "failed")) {
      return { status: order.payment_status };
    }
    let paid = false; let ref: string | null = order.payment_ref;
    if (order.payment_method === "esewa") {
      if (!order.payment_uuid) throw new Error("The eSewa transaction is missing its server-side reference.");
      const { assertEsewaCompletion, checkEsewaStatus, getEsewaConfig } = await import("@/lib/esewa.server");
      const config = getEsewaConfig();
      const body = await checkEsewaStatus(config, { amount: order.total, transactionUuid: order.payment_uuid });
      const verifiedReference = assertEsewaCompletion(body, {
        amount: order.total,
        transactionUuid: order.payment_uuid,
        merchantCode: config.merchantCode,
      });
      if (body.status === "COMPLETE") {
        ref = verifiedReference ?? ref;
        paid = true;
      } else if (body.status === "NOT_FOUND" || body.status === "FAILED" || body.status === "CANCELED" || body.status === "CANCELLED") {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: updated, error: updateError } = await supabaseAdmin.from("orders")
          .update({ payment_status: "failed", payment_updated_at: new Date().toISOString() })
          .eq("id", order.id).eq("payment_status", "pending").select("id");
        if (updateError) throw new Error("eSewa reported a failed payment, but the order could not be updated.");
        if (!updated?.length) {
          const { data: latest, error: readError } = await context.supabase.from("orders")
            .select("payment_status").eq("id", order.id).single();
          if (readError || !latest) throw new Error("We couldn't confirm the latest payment status.");
          return { status: latest.payment_status };
        }
        return { status: "failed" };
      } else {
        return { status: order.payment_status };
      }
    } else if (order.payment_method === "khalti") {
      const key = process.env["KHALTI_SECRET_KEY"]; const pidx = order.payment_ref;
      if (!key || !pidx || (data.pidx && data.pidx !== pidx)) return { status: "pending" };
      const res = await fetch(`${khaltiBase()}/epayment/lookup/`, { method: "POST", headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ pidx }) });
      const body = (await res.json().catch(() => ({}))) as { status?: string; total_amount?: number; transaction_id?: string };
      paid = body.status === "Completed" && body.total_amount === order.total * 100;
    } else return { status: order.payment_status };
    if (!paid) return { status: "pending" };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: updated, error: updateError } = await supabaseAdmin.from("orders")
      .update({ payment_status: "paid", payment_ref: ref, payment_verified_at: new Date().toISOString(), payment_updated_at: new Date().toISOString() })
      .eq("id", order.id).in("payment_status", ["pending", "failed"]).select("id");
    if (updateError) throw new Error("Payment was verified but the order could not be updated. Please check again.");
    if (updated?.length) { const { notifyStoreOwners } = await import("@/lib/notify.server"); await notifyStoreOwners(supabaseAdmin, order.id, "payment_paid"); }
    if (updated?.length) return { status: "paid" };
    const { data: latest, error: readError } = await context.supabase.from("orders")
      .select("payment_status").eq("id", order.id).single();
    if (readError || !latest) throw new Error("We couldn't confirm the latest payment status.");
    return { status: latest.payment_status };
  });

export const retryEsewaPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: order, error } = await context.supabase.from("orders")
      .select("id, payment_method, payment_status, payment_uuid, total")
      .eq("id", data.orderId)
      .single();
    if (error || !order) throw new Error("Order not found or you don't have access to it.");
    if (order.payment_method !== "esewa" || (order.payment_status !== "pending" && order.payment_status !== "failed") || !order.payment_uuid) {
      throw new Error("This order is not eligible for an eSewa payment retry.");
    }

    const { assertEsewaCompletion, checkEsewaStatus, createEsewaForm, getEsewaConfig } = await import("@/lib/esewa.server");
    const config = getEsewaConfig();
    const status = await checkEsewaStatus(config, { amount: order.total, transactionUuid: order.payment_uuid });
    const verifiedReference = assertEsewaCompletion(status, {
      amount: order.total,
      transactionUuid: order.payment_uuid,
      merchantCode: config.merchantCode,
    });
    const retryableStatus = ["PENDING", "NOT_FOUND", "FAILED", "CANCELED", "CANCELLED"].includes(String(status.status));
    if (status.status !== "COMPLETE" && !retryableStatus) {
      throw new Error("eSewa has not confirmed a retryable payment status for this order.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (status.status === "COMPLETE") {
      const { data: updated, error: settleError } = await supabaseAdmin.from("orders")
        .update({
          payment_status: "paid",
          payment_ref: verifiedReference,
          payment_verified_at: new Date().toISOString(),
          payment_updated_at: new Date().toISOString(),
        })
        .eq("id", order.id)
        .in("payment_status", ["pending", "failed"])
        .select("id");
      if (settleError) throw new Error("Payment was verified but the order could not be updated.");
      if (updated?.length) {
        const { notifyStoreOwners } = await import("@/lib/notify.server");
        await notifyStoreOwners(supabaseAdmin, order.id, "payment_paid");
      } else {
        const { data: latest, error: readError } = await context.supabase.from("orders")
          .select("payment_status").eq("id", order.id).single();
        if (readError || latest?.payment_status !== "paid") {
          throw new Error("The order payment status changed. Refresh the order before retrying.");
        }
      }
      return { orderId: order.id, alreadyPaid: true as const };
    }

    const origin = new URL(getRequest().url).origin;
    const form = await createEsewaForm(config, {
      amount: order.total,
      transactionUuid: order.payment_uuid,
      successUrl: `${origin}/orders/${data.orderId}`,
      failureUrl: `${origin}/orders/${data.orderId}?payment=failed`,
    });
    const { data: updated, error: updateError } = await supabaseAdmin.from("orders")
      .update({ payment_status: "pending", payment_updated_at: new Date().toISOString() })
      .eq("id", order.id)
      .in("payment_status", ["pending", "failed"])
      .select("id");
    if (updateError) throw new Error("We couldn't prepare the payment retry. Please try again.");
    if (!updated?.length) throw new Error("The order payment status changed. Refresh the order before retrying.");
    return { orderId: order.id, esewa: form };
  });
