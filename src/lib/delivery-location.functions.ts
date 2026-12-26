import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { addressSchema } from "@/lib/checkout";
import { coordinatesSchema } from "@/lib/delivery-location";

export const searchDeliveryLocations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ query: z.string().trim().min(3).max(200) }).parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data: role } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).single();
    if (role?.role !== "customer" && role?.role !== "seller") throw new Error("Sign in to search delivery locations.");
    const { searchNepal, geocodingStore, SERVICE_WARNING } = await import("@/lib/geocoding.server");
    try { return { locations: await searchNepal(await geocodingStore(), data.query), error: "" }; }
    catch { return { locations: [], error: SERVICE_WARNING }; }
  });

export const checkDeliveryLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ address: addressSchema, coordinates: coordinatesSchema }).parse(input))
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data: role } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).single();
    if (role?.role !== "customer" && role?.role !== "seller") throw new Error("Sign in to check a delivery location.");
    const secret = process.env["LOVABLE_API_KEY"];
    if (!secret) throw new Error("Location confirmation is unavailable. Try again later.");
    const { evaluatePin, geocodingStore } = await import("@/lib/geocoding.server");
    const { signDeliveryProof } = await import("@/lib/delivery-proof.server");
    const result = await evaluatePin(await geocodingStore(), data.coordinates);
    return { ...result.location, ...(result.warning ? { warning: result.warning } : {}), proof: await signDeliveryProof(secret, context.userId, data.address, result.location) };
  });
