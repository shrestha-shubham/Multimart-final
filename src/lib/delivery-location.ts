import { z } from "zod";
import type { Address } from "@/lib/checkout";

/** Bounding box, not a country polygon or proof of a deliverable address. */
export const coordinatesSchema = z.object({
  lat: z.number().finite().min(26.347, "Select a location within Nepal").max(30.447, "Select a location within Nepal"),
  lng: z.number().finite().min(80.058, "Select a location within Nepal").max(88.202, "Select a location within Nepal"),
});
export type Coordinates = z.infer<typeof coordinatesSchema>;
export const deliveryLocationSchema = coordinatesSchema.extend({
  label: z.string().max(1000), status: z.enum(["mapped", "geocoded"]),
});
export type DeliveryLocation = z.infer<typeof deliveryLocationSchema>;
export type LocationChoice = DeliveryLocation & { proof: string; warning?: string };
export const nominatimResultSchema = z.object({
  lat: z.string(), lon: z.string(), display_name: z.string().max(1000),
  address: z.object({ country_code: z.string().optional() }).passthrough().optional(),
});
export type NominatimResult = z.infer<typeof nominatimResultSchema>;
export function destinationKey(address: Address) {
  return JSON.stringify([address.province, address.district, address.municipality, address.ward, address.street, address.landmark ?? ""]);
}
export function searchLocation(result: NominatimResult): DeliveryLocation | null {
  if (result.address?.country_code?.toLowerCase() !== "np" || !result.lat.trim() || !result.lon.trim()) return null;
  const parsed = coordinatesSchema.safeParse({ lat: Number(result.lat), lng: Number(result.lon) });
  return parsed.success ? { ...parsed.data, label: result.display_name, status: "geocoded" } : null;
}
export function distanceKm(a: Coordinates, b: Coordinates) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
