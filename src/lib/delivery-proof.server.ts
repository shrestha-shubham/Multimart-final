import { z } from "zod";
import { deliveryLocationSchema, destinationKey, type DeliveryLocation } from "@/lib/delivery-location";
import type { Address } from "@/lib/checkout";

const proofSchema = z.object({
  userId: z.string(), destination: z.string(), expires: z.number(), location: deliveryLocationSchema,
});
const keyFor = (secret: string) => crypto.subtle.importKey("raw", new TextEncoder().encode(`multimart-delivery-mapping-v2:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const decode = (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

/** Attests only the server mapping result and input binding, never residence or deliverability. */
export async function signDeliveryProof(secret: string, userId: string, address: Address, location: DeliveryLocation, now = Date.now()) {
  const payload = encode(new TextEncoder().encode(JSON.stringify({ userId, destination: destinationKey(address), location, expires: now + 30 * 60 * 1000 })));
  const signature = await crypto.subtle.sign("HMAC", await keyFor(secret), new TextEncoder().encode(payload));
  return `${payload}.${encode(new Uint8Array(signature))}`;
}

export async function verifyDeliveryProof(secret: string, proof: string, userId: string, address: Address, now = Date.now()): Promise<DeliveryLocation> {
  try {
    const [payload, signature, extra] = proof.split(".");
    if (!payload || !signature || extra) throw new Error();
    const valid = await crypto.subtle.verify("HMAC", await keyFor(secret), decode(signature), new TextEncoder().encode(payload));
    if (!valid) throw new Error();
    const data = proofSchema.parse(JSON.parse(new TextDecoder().decode(decode(payload))));
    if (data.userId !== userId || data.destination !== destinationKey(address) || data.expires <= now) throw new Error();
    return data.location;
  } catch {
    throw new Error("Your delivery location needs to be checked again. Return to Delivery and confirm it on the map.");
  }
}