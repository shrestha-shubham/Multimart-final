import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { stores } from "@/data/catalog";

export interface SellerRow { userId: string; email: string; name: string; storeId: string | null }

/** Admin status is read through RLS as the caller — never from the admin client or the browser. */
async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase.from("admin_users").select("user_id").eq("user_id", userId).maybeSingle();
  if (!data) throw new Error("Only admins can manage store links.");
}

export const listSellers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [roles, links, users] = await Promise.all([
      supabaseAdmin.from("user_roles").select("user_id").eq("role", "seller"),
      supabaseAdmin.from("store_owners").select("user_id, store_id"),
      supabaseAdmin.auth.admin.listUsers({ perPage: 1000 }),
    ]);
    if (roles.error || links.error || users.error) throw new Error("Couldn't load sellers.");
    const ids = roles.data.map((r) => r.user_id);
    const { data: profiles } = await supabaseAdmin.from("profiles").select("id, name").in("id", ids);
    const rows: SellerRow[] = ids.map((id) => ({
      userId: id,
      email: users.data.users.find((u) => u.id === id)?.email ?? "",
      name: profiles?.find((p) => p.id === id)?.name ?? "",
      storeId: links.data.find((l) => l.user_id === id)?.store_id ?? null,
    }));
    return rows.sort((a, b) => a.email.localeCompare(b.email));
  });

export const setSellerStore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ userId: z.string().uuid(), storeId: z.string().nullable() }).parse(i))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: role } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", data.userId).maybeSingle();
    if (role?.role !== "seller") throw new Error("Only seller accounts can be linked to a store.");
    const { data: prev } = await supabaseAdmin.from("store_owners").select("store_id").eq("user_id", data.userId).maybeSingle();
    const log = (store_id: string, action: "linked" | "unlinked") =>
      supabaseAdmin.from("store_link_history").insert({ store_id, seller_id: data.userId, action, changed_by: context.userId });
    if (data.storeId === null) {
      const { error } = await supabaseAdmin.from("store_owners").delete().eq("user_id", data.userId);
      if (error) throw new Error("Couldn't unlink this seller.");
      if (prev) await log(prev.store_id, "unlinked");
      return { ok: true };
    }
    if (!stores.some((s) => s.id === data.storeId)) throw new Error("That store doesn't exist.");
    const { data: taken } = await supabaseAdmin.from("store_owners").select("user_id").eq("store_id", data.storeId).maybeSingle();
    if (taken && taken.user_id !== data.userId) throw new Error("That store is already linked to another seller. Unlink them first.");
    const { error } = await supabaseAdmin.from("store_owners").upsert({ user_id: data.userId, store_id: data.storeId }, { onConflict: "user_id" });
    if (error) { console.error(error); throw new Error("Couldn't link this seller."); }
    if (prev?.store_id !== data.storeId) {
      if (prev) await log(prev.store_id, "unlinked");
      await log(data.storeId, "linked");
    }
    return { ok: true };
  });

export interface LinkHistoryRow { id: string; storeId: string; action: "linked" | "unlinked"; sellerEmail: string; changedByEmail: string; createdAt: string }

export const listLinkHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [hist, users] = await Promise.all([
      supabaseAdmin.from("store_link_history").select("id, store_id, seller_id, action, changed_by, created_at").order("created_at", { ascending: false }).limit(100),
      supabaseAdmin.auth.admin.listUsers({ perPage: 1000 }),
    ]);
    if (hist.error || users.error) throw new Error("Couldn't load the history.");
    const email = (id: string) => users.data.users.find((u) => u.id === id)?.email ?? "Deleted account";
    return hist.data.map((h): LinkHistoryRow => ({
      id: h.id, storeId: h.store_id, action: h.action as LinkHistoryRow["action"],
      sellerEmail: email(h.seller_id), changedByEmail: email(h.changed_by), createdAt: h.created_at,
    }));
  });
