import { describe, expect, it } from "vitest";
import { matchDeliveryLocation, type GeocodeResult } from "@/lib/delivery-location";
import { signDeliveryProof, verifyDeliveryProof } from "@/lib/delivery-proof.server";
import type { Address } from "@/lib/checkout";

const address: Address = { fullName: "Test Customer", phone: "9800000000", email: "customer@example.com", province: "Bagmati", district: "Kathmandu", municipality: "Kathmandu Metropolitan City", ward: 10, street: "Baneshwor" };
const result: GeocodeResult = {
  place_id: "test-neighborhood", formatted_address: "Baneshwor, Kathmandu, Nepal", types: ["neighborhood"],
  geometry: { location: { lat: 27.69, lng: 85.33 } },
  address_components: [
    { long_name: "Nepal", short_name: "NP", types: ["country"] },
    { long_name: "Bagmati Province", short_name: "Bagmati", types: ["administrative_area_level_1"] },
    { long_name: "Kathmandu", short_name: "Kathmandu", types: ["administrative_area_level_2"] },
    { long_name: "Kathmandu", short_name: "Kathmandu", types: ["locality"] },
  ],
};
const location = { lat: 27.69, lng: 85.33, placeId: "test-neighborhood", label: "Baneshwor, Kathmandu, Nepal" };
describe("map-based delivery validation", () => {
  it("accepts a specific Nepal location matching the submitted administrative address", () => {
    expect(matchDeliveryLocation(result, address)).toEqual(location);
  });
  it("rejects locations outside Nepal", () => {
    expect(matchDeliveryLocation({ ...result, address_components: result.address_components.map((c) => c.types.includes("country") ? { ...c, short_name: "IN" } : c) }, address)).toBeNull();
  });
  it("rejects a conflicting province", () => {
    expect(matchDeliveryLocation(result, { ...address, province: "Gandaki" })).toBeNull();
  });
  it("rejects a conflicting district", () => {
    expect(matchDeliveryLocation(result, { ...address, district: "Bhaktapur" })).toBeNull();
  });
  it("rejects a conflicting municipality", () => {
    expect(matchDeliveryLocation(result, { ...address, municipality: "Kirtipur" })).toBeNull();
  });
  it("rejects partial matches", () => {
    expect(matchDeliveryLocation({ ...result, partial_match: true }, address)).toBeNull();
  });
  it("rejects city-only results instead of pretending they identify a delivery point", () => {
    expect(matchDeliveryLocation({ ...result, types: ["locality", "political"] }, address)).toBeNull();
  });
});
describe("server-enforced delivery proof", () => {
  const secret = "unit-test-only-secret";
  it("returns only signed coordinates for the same customer and address", async () => {
    const proof = await signDeliveryProof(secret, "customer-a", address, location, 1000);
    expect(await verifyDeliveryProof(secret, proof, "customer-a", address, 2000)).toEqual(location);
  });
  it("rejects missing proof", async () => {
    await expect(verifyDeliveryProof(secret, "", "customer-a", address)).rejects.toThrow(/checked again/);
  });
  it("rejects another customer's proof", async () => {
    const proof = await signDeliveryProof(secret, "customer-a", address, location, 1000);
    await expect(verifyDeliveryProof(secret, proof, "customer-b", address, 2000)).rejects.toThrow(/checked again/);
  });
  it("requires a new check after the destination changes", async () => {
    const proof = await signDeliveryProof(secret, "customer-a", address, location, 1000);
    await expect(verifyDeliveryProof(secret, proof, "customer-a", { ...address, street: "Thamel" }, 2000)).rejects.toThrow(/checked again/);
  });
  it("rejects altered proof", async () => {
    const proof = await signDeliveryProof(secret, "customer-a", address, location, 1000);
    await expect(verifyDeliveryProof(secret, `X${proof}`, "customer-a", address, 2000)).rejects.toThrow(/checked again/);
  });
  it("expires after 30 minutes", async () => {
    const proof = await signDeliveryProof(secret, "customer-a", address, location, 1000);
    await expect(verifyDeliveryProof(secret, proof, "customer-a", address, 1000 + 30 * 60 * 1000)).rejects.toThrow(/checked again/);
  });
});