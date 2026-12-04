import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { addressSchema } from "@/lib/checkout";
import { destinationKey, geocodeResultSchema, matchDeliveryLocation, type LocationChoice } from "@/lib/delivery-location";

// Bounded, short-lived, per-user deduplication; never shared between customers.
const cache = new Map<string, { expires: number; value: Promise<LocationChoice[]> }>();

export const checkDeliveryLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => addressSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: role } = await context.supabase.from("user_roles").select("role").eq("user_id", context.userId).single();
    if (role?.role !== "customer") throw new Error("Only customers can check a delivery address.");
    const secret = process.env["LOVABLE_API_KEY"];
    const connection = process.env["GOOGLE_MAPS_API_KEY"];
    if (!secret || !connection) throw new Error("Address checking is unavailable. Please try again later.");
    const cacheKey = `${context.userId}:${destinationKey(data)}`;
    const existing = cache.get(cacheKey);
    if (existing && existing.expires > Date.now()) return existing.value;
    if (cache.size >= 100) { const first = cache.keys().next().value; if (first) cache.delete(first); }
    const lookup = async (): Promise<LocationChoice[]> => {
      const query = [data.street, data.municipality, data.district, `${data.province} Province`, "Nepal"].join(", ");
      const params = new URLSearchParams({ address: query, components: "country:NP", region: "np", language: "en" });
      const response = await fetch(`https://connector-gateway.lovable.dev/google_maps/maps/api/geocode/json?${params}`, {
        headers: { Authorization: `Bearer ${secret}`, "X-Connection-Api-Key": connection }, signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        const body = await response.text();
        console.error(`Google Maps address check [${response.status}]: ${body}`);
        if (response.status === 403) {
          let reason: string | undefined;
          try { const parsed = JSON.parse(body) as { error?: { details?: Array<{ reason?: string }> } }; reason = parsed.error?.details?.find((d) => d.reason)?.reason; } catch { /* retain generic denial */ }
          if (reason === "API_KEY_HTTP_REFERRER_BLOCKED") throw new Error("Google Maps server key is referrer-restricted. Set the server key application restrictions to None or IP addresses in Google Cloud Console.");
          if (reason === "API_KEY_SERVICE_BLOCKED") throw new Error("Google Maps server key does not allow Geocoding API. Add it to the server key allowed APIs in Google Cloud Console.");
          throw new Error("Google Maps denied address checking (403). Check the connection's server-key restrictions.");
        }
        throw new Error(`Google Maps address checking failed (${response.status}). Please try again later.`);
      }
      const body = z.object({ status: z.string(), results: z.array(geocodeResultSchema).optional(), error_message: z.string().optional() }).parse(await response.json());
      if (body.status === "ZERO_RESULTS") return [];
      if (body.status !== "OK") {
        console.error("Google Maps geocoding status", body.status, body.error_message);
        throw new Error(`Google Maps could not check this address (${body.status}). Please try again later.`);
      }
      const { signDeliveryProof } = await import("@/lib/delivery-proof.server");
      const locations = (body.results ?? []).map((r) => matchDeliveryLocation(r, data)).filter((v) => v !== null).slice(0, 3);
      return Promise.all(locations.map(async (location) => ({ ...location, proof: await signDeliveryProof(secret, context.userId, data, location) })));
    };
    const value = lookup().catch((error: unknown) => { cache.delete(cacheKey); throw error; });
    cache.set(cacheKey, { expires: Date.now() + 10 * 60 * 1000, value });
    return value;
  });