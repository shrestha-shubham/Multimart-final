import { describe, expect, it, vi } from "vitest";
import { coordinatesSchema, searchLocation, type DeliveryLocation } from "@/lib/delivery-location";
import { evaluatePin, searchNepal, type GeocodingStore } from "@/lib/geocoding.server";
import { signDeliveryProof, verifyDeliveryProof } from "@/lib/delivery-proof.server";
import { addressSchema, type Address } from "@/lib/checkout";

const address: Address = { fullName: "Test Customer", phone: "9800000000", email: "customer@example.com", province: "Bagmati", district: "Kathmandu", municipality: "Kathmandu", ward: 10, street: "Baneshwor" };
const pin = { lat: 27.69, lng: 85.33 };
const result = { lat: "27.69", lon: "85.33", display_name: "Baneshwor, Kathmandu, Nepal", address: { country_code: "np" } };
const location: DeliveryLocation = { ...pin, label: result.display_name, status: "geocoded" };
const repository = () => {
  const cache = new Map<string, unknown>();
  const store: GeocodingStore = {
    cached: vi.fn(async (k) => cache.get(k)), save: vi.fn(async (k, v) => { cache.set(k, v); }),
    claim: vi.fn(async () => true), finish: vi.fn(async () => {}), provider: vi.fn(async () => "https://nominatim.openstreetmap.org"),
  };
  return store;
};
const external = (data: unknown) => vi.fn<typeof fetch>(async () => new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json" } }));
describe("free Nepal delivery mapping", () => {
  it("accepts a valid Nepal location without requiring a place ID", async () => {
    expect((await evaluatePin(repository(), pin, external(result))).location).toEqual(location);
  });
  it("requires all manual address fields and a numeric location", () => {
    expect(addressSchema.safeParse({}).success).toBe(false);
    expect(coordinatesSchema.safeParse({}).success).toBe(false);
    for (const field of ["province", "district", "municipality", "ward", "street"] as const) {
      expect(addressSchema.safeParse({ ...address, [field]: "" }).success).toBe(false);
    }
  });
  it("rejects coordinates outside Nepal before any provider call", async () => {
    const fetcher = external(result);
    await expect(evaluatePin(repository(), { lat: 22, lng: 85 }, fetcher)).rejects.toThrow();
    expect(coordinatesSchema.safeParse({ lat: 28, lng: 90 }).success).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("rejects malformed coordinates including strings, NaN and infinity", () => {
    for (const lat of ["27.69", "abc", "", null, NaN, Infinity]) expect(coordinatesSchema.safeParse({ lat, lng: 85.33 }).success).toBe(false);
  });
  it("keeps a service failure mapped-only, never verified", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => { throw new Error("offline"); });
    const r = await evaluatePin(repository(), pin, fetcher);
    expect(r.location).toEqual({ ...pin, label: "", status: "mapped" });
    expect(r.warning).toMatch(/not verified/);
  });
  it("handles provider HTTP failures without retries", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response("unavailable", { status: 503 }));
    expect((await evaluatePin(repository(), pin, fetcher)).location.status).toBe("mapped");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("allows manual ward/tole completion when provider data has neither", async () => {
    expect((await evaluatePin(repository(), pin, external(result))).location.status).toBe("geocoded");
    expect(addressSchema.parse({ ...address, ward: "12", street: "Shantinagar Tole" })).toMatchObject({ ward: 12, street: "Shantinagar Tole" });
  });
  it("rejects an explicitly foreign reverse result", async () => {
    await expect(evaluatePin(repository(), pin, external({ ...result, address: { country_code: "in" } }))).rejects.toThrow(/outside Nepal/);
  });
  it("does not claim a distant Nepal address matches the selected pin", async () => {
    expect((await evaluatePin(repository(), pin, external({ ...result, lat: "28.2", lon: "83.99" }))).location.status).toBe("mapped");
  });
  it("searches only on invocation, restricts to Nepal, and caches repeated requests", async () => {
    const store = repository(), fetcher = external([result]);
    expect(await searchNepal(store, "Baneshwor", fetcher)).toEqual([location]);
    expect(await searchNepal(store, "Baneshwor", fetcher)).toEqual([location]);
    const url = new URL(String(fetcher.mock.calls[0]?.[0]));
    expect(url.searchParams.get("countrycodes")).toBe("np");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(store.claim).toHaveBeenCalledTimes(1);
    expect(store.finish).toHaveBeenCalledTimes(1);
  });
  it("does not call the service when the application-wide reservation is busy", async () => {
    const store = repository(), fetcher = external(result);
    store.claim = vi.fn(async () => false);
    expect((await evaluatePin(store, pin, fetcher)).location.status).toBe("mapped");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("does not allow foreign or malformed search results", () => {
    expect(searchLocation({ ...result, address: { country_code: "in" } })).toBeNull();
    expect(searchLocation({ ...result, lat: "abc" })).toBeNull();
  });
});
describe("server mapping attestation", () => {
  const secret = "unit-test-only-secret";
  it("returns signed mapping coordinates and status for the same buyer and address", async () => {
    const proof = await signDeliveryProof(secret, "buyer-a", address, location, 1000);
    expect(await verifyDeliveryProof(secret, proof, "buyer-a", address, 2000)).toEqual(location);
  });
  it("retains mapped-only status in a signed outage fallback", async () => {
    const mapped: DeliveryLocation = { ...pin, label: "", status: "mapped" };
    const proof = await signDeliveryProof(secret, "buyer-a", address, mapped, 1000);
    expect((await verifyDeliveryProof(secret, proof, "buyer-a", address, 2000)).status).toBe("mapped");
  });
  it("rejects missing attestation", async () => { await expect(verifyDeliveryProof(secret, "", "buyer-a", address)).rejects.toThrow(/checked again/); });
  it("rejects a different buyer", async () => {
    const proof = await signDeliveryProof(secret, "buyer-a", address, location, 1000);
    await expect(verifyDeliveryProof(secret, proof, "buyer-b", address, 2000)).rejects.toThrow(/checked again/);
  });
  it("requires a new check after manual destination edits", async () => {
    const proof = await signDeliveryProof(secret, "buyer-a", address, location, 1000);
    await expect(verifyDeliveryProof(secret, proof, "buyer-a", { ...address, street: "Thamel" }, 2000)).rejects.toThrow(/checked again/);
  });
  it("rejects tampered coordinates and status", async () => {
    const proof = await signDeliveryProof(secret, "buyer-a", address, location, 1000);
    await expect(verifyDeliveryProof(secret, `X${proof}`, "buyer-a", address, 2000)).rejects.toThrow(/checked again/);
  });
  it("expires after 30 minutes", async () => {
    const proof = await signDeliveryProof(secret, "buyer-a", address, location, 1000);
    await expect(verifyDeliveryProof(secret, proof, "buyer-a", address, 1801000)).rejects.toThrow(/checked again/);
  });
});
