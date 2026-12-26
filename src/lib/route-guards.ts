import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { homeFor } from "@/lib/account-auth";
import type { Role } from "@/data/types";

/**
 * beforeLoad guard for role-restricted routes. Runs before the route renders,
 * so a customer never sees the seller dashboard (or vice versa), even briefly.
 * Signed-out visitors go to /auth; the wrong account type goes to its own home.
 */
export async function requireRole(role: Role | "buyer") {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw redirect({ to: "/auth" });
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user.id).single();
  if (error || !data) throw redirect({ to: "/auth" });
  if (role === "buyer" ? !["customer", "seller"].includes(data.role) : data.role !== role) throw redirect({ to: homeFor(data.role) });
}
