import { z } from "zod";
import { coordinatesSchema, distanceKm, nominatimResultSchema, searchLocation, type Coordinates, type DeliveryLocation } from "@/lib/delivery-location";

export interface GeocodingStore {
  cached(key: string): Promise<unknown | undefined>;
  save(key: string, value: unknown): Promise<void>;
  claim(): Promise<boolean>;
  finish(): Promise<void>;
  provider(): Promise<string>;
}
export const SERVICE_WARNING = "Address search is temporarily unavailable or busy. Your pin is mapped only; complete the manual address. Deliverability is not verified.";
export async function requestGeocoding(store: GeocodingStore, path: "search" | "reverse", params: URLSearchParams, fetcher: typeof fetch = fetch) {
  const base = await store.provider();
  const url = new URL(`${base.replace(/\/$/, "")}/${path}`);
  if (url.protocol !== "https:") throw new Error("Invalid geocoding configuration");
  url.search = params.toString();
  const key = url.toString();
  const cached = await store.cached(key);
  if (cached !== undefined) return cached;
  if (!await store.claim()) throw new Error(SERVICE_WARNING);
  try {
    const response = await fetcher(url, { headers: { "User-Agent": "MultiMart/1.0 (Nepal delivery location search)", Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) { console.error("Geocoding provider HTTP status", response.status); throw new Error(SERVICE_WARNING); }
    const body: unknown = await response.json();
    await store.save(key, body);
    return body;
  } finally { await store.finish(); }
}
export async function searchNepal(store: GeocodingStore, query: string, fetcher: typeof fetch = fetch) {
  const params = new URLSearchParams({ q: query, countrycodes: "np", format: "jsonv2", addressdetails: "1", limit: "5", "accept-language": "en" });
  const results = z.array(nominatimResultSchema).max(5).parse(await requestGeocoding(store, "search", params, fetcher));
  return results.map(searchLocation).filter((r): r is DeliveryLocation => r !== null);
}
export async function evaluatePin(store: GeocodingStore, input: Coordinates, fetcher: typeof fetch = fetch): Promise<{ location: DeliveryLocation; warning?: string }> {
  const pin = coordinatesSchema.parse(input);
  let body: unknown;
  try {
    body = await requestGeocoding(store, "reverse", new URLSearchParams({ lat: String(pin.lat), lon: String(pin.lng), format: "jsonv2", addressdetails: "1", zoom: "18", "accept-language": "en" }), fetcher);
  } catch { return { location: { ...pin, label: "", status: "mapped" }, warning: SERVICE_WARNING }; }
  const result = nominatimResultSchema.safeParse(body);
  if (!result.success) return { location: { ...pin, label: "", status: "mapped" }, warning: "No mapped address was found. Complete the manual delivery address; this pin does not verify deliverability." };
  if (result.data.address?.country_code && result.data.address.country_code.toLowerCase() !== "np") throw new Error("This location maps outside Nepal. Choose a delivery location in Nepal.");
  const nearby = searchLocation(result.data);
  if (!nearby || distanceKm(pin, nearby) > 2) return { location: { ...pin, label: "", status: "mapped" }, warning: "No nearby Nepal address matched this pin. Complete the manual address; deliverability is not verified." };
  return { location: { ...pin, label: nearby.label, status: "geocoded" } };
}

export async function geocodingStore(): Promise<GeocodingStore> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  return {
    async provider() { const { data, error } = await db.from("geocoding_settings").select("provider_url").eq("id", 1).single(); if (error) throw error; return data.provider_url; },
    async cached(key) { const { data, error } = await db.from("geocoding_cache").select("response").eq("request_key", key).gt("expires_at", new Date().toISOString()).maybeSingle(); if (error) throw error; return data?.response; },
    async save(key, value) {
      const { error } = await db.from("geocoding_cache").upsert({ request_key: key, response: value as NonNullable<import("@/integrations/supabase/types").Json>, expires_at: new Date(Date.now() + 7 * 86400000).toISOString() });
      if (error) throw error;
      await db.from("geocoding_cache").delete().lt("expires_at", new Date().toISOString());
    },
    async claim() { const { data, error } = await db.rpc("claim_geocoding_request"); if (error) throw error; return data === true; },
    async finish() { const { error } = await db.rpc("finish_geocoding_request"); if (error) throw error; },
  };
}
