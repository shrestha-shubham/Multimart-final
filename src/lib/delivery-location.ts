import { z } from "zod";
import type { Address } from "@/lib/checkout";

export const deliveryLocationSchema = z.object({
  lat: z.number().finite().min(26).max(31),
  lng: z.number().finite().min(80).max(89),
  placeId: z.string().min(1).max(300),
  label: z.string().min(1).max(600),
});
export type DeliveryLocation = z.infer<typeof deliveryLocationSchema>;
export type LocationChoice = DeliveryLocation & { proof: string };

export const geocodeResultSchema = z.object({
  place_id: z.string(), formatted_address: z.string(),
  partial_match: z.boolean().optional(), types: z.array(z.string()),
  geometry: z.object({ location: z.object({ lat: z.number(), lng: z.number() }) }),
  address_components: z.array(z.object({ long_name: z.string(), short_name: z.string(), types: z.array(z.string()) })),
});
export type GeocodeResult = z.infer<typeof geocodeResultSchema>;

const normalize = (value: string) => value.toLowerCase()
  .replace(/\b(metropolitan|submetropolitan|sub|city|rural|municipality|district|province|no|number)\b/g, "")
  .replace(/[^a-z0-9\u0900-\u097f]/g, "");
const provinceAliases: Record<string, string[]> = {
  Koshi: ["koshi", "1"], Madhesh: ["madhesh", "madhes", "2"], Bagmati: ["bagmati", "3"],
  Gandaki: ["gandaki", "4"], Lumbini: ["lumbini", "5"], Karnali: ["karnali", "6"],
  Sudurpashchim: ["sudurpashchim", "sudurpashchimpradesh", "7"],
};

/** Geographic fields only: contact edits do not change the delivery destination. */
export function destinationKey(address: Address) {
  return JSON.stringify([address.province, address.district, address.municipality, address.ward, address.street, address.landmark ?? ""]);
}

export function matchDeliveryLocation(result: GeocodeResult, address: Address): DeliveryLocation | null {
  const components = result.address_components;
  const country = components.find((c) => c.types.includes("country"));
  const province = components.find((c) => c.types.includes("administrative_area_level_1"));
  if (country?.short_name !== "NP" || result.partial_match || !province) return null;
  if (!provinceAliases[address.province]?.includes(normalize(province.long_name))) return null;
  const local = components.filter((c) => c.types.some((t) => ["locality", "sublocality", "administrative_area_level_2", "administrative_area_level_3"].includes(t)));
  if (!local.some((c) => normalize(c.long_name) === normalize(address.district))) return null;
  if (!local.some((c) => normalize(c.long_name) === normalize(address.municipality))) return null;
  const specific = ["street_address", "route", "premise", "subpremise", "neighborhood", "sublocality", "sublocality_level_1", "intersection", "establishment", "point_of_interest"];
  if (!result.types.some((t) => specific.includes(t))) return null;
  const parsed = deliveryLocationSchema.safeParse({ ...result.geometry.location, placeId: result.place_id, label: result.formatted_address });
  return parsed.success ? parsed.data : null;
}