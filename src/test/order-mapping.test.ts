import { beforeEach, describe, expect, it, vi } from "vitest";
import { products } from "@/data/catalog";
import { signDeliveryProof } from "@/lib/delivery-proof.server";
import type { Address } from "@/lib/checkout";

const mocks = vi.hoisted(() => ({ from: vi.fn(), adminFrom: vi.fn(), notify: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validator: (data: unknown) => unknown = (data) => data;
    const builder = {
      middleware: () => builder,
      inputValidator: (v: typeof validator) => { validator = v; return builder; },
      handler: (h: (args: unknown) => unknown) => async (input: { data: unknown }) => h({ data: validator(input.data), context: { userId: "buyer", supabase: { from: mocks.from } } }),
    };
    return builder;
  },
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => new Request("https://multimart.test/checkout") }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: mocks.adminFrom } }));
vi.mock("@/lib/notify.server", () => ({ notifyStoreOwners: mocks.notify }));
import { placeOrder } from "@/lib/orders.functions";

const address: Address = { fullName: "Sita Sharma", phone: "9800000000", email: "sita@example.com", province: "Bagmati", district: "Kathmandu", municipality: "Kathmandu", ward: 12, street: "Shantinagar Tole", landmark: "Near the school" };
const product = products.find((p) => p.stock > 0)!;
const insert = vi.fn();
const roleAndOwner = (role: string, storeIds: string[] = []) => {
  mocks.from.mockImplementation((table: string) => ({ select: () => ({ eq: () => table === "user_roles" ? { single: async () => ({ data: { role }, error: null }) } : Promise.resolve({ data: storeIds.map((store_id) => ({ store_id })), error: null }) }) }));
};
const input = async () => ({ address, method: "cod" as const, items: [{ productId: product.id, quantity: 1 }], deliveryProof: await signDeliveryProof("test-only", "buyer", address, { lat: 27.69, lng: 85.33, label: "Baneshwor, Nepal", status: "geocoded" }) });
describe("order snapshot and buyer restrictions (offline)", () => {
  beforeEach(() => {
    vi.resetAllMocks(); vi.stubEnv("LOVABLE_API_KEY", "test-only"); roleAndOwner("customer");
    mocks.adminFrom.mockImplementation((table: string) => ({
      insert: (value: unknown) => { insert(table, value); return table === "orders" ? { select: () => ({ single: async () => ({ data: { id: "order-1" }, error: null }) }) } : Promise.resolve({ error: null }); },
    }));
  });
  it("keeps existing cash-on-delivery checkout working and stores manual address and pin snapshot", async () => {
    expect(await placeOrder({ data: await input() })).toEqual({ orderId: "order-1" });
    expect(insert).toHaveBeenCalledWith("orders", expect.objectContaining({ full_name: address.fullName, province: "Bagmati", district: "Kathmandu", municipality: "Kathmandu", ward: 12, street: "Shantinagar Tole", landmark: "Near the school", delivery_latitude: 27.69, delivery_longitude: 85.33, delivery_map_label: "Baneshwor, Nepal", delivery_mapping_status: "geocoded", payment_status: "cod", total: product.price + 150 }));
    expect(insert).toHaveBeenCalledWith("order_items", expect.arrayContaining([expect.objectContaining({ product_id: product.id, unit_price: product.price, store_id: product.storeId })]));
  });
  it("lets sellers purchase another seller's products", async () => {
    roleAndOwner("seller", ["another-store"]);
    expect(await placeOrder({ data: await input() })).toEqual({ orderId: "order-1" });
  });
  it("blocks sellers purchasing their own products before any order write", async () => {
    roleAndOwner("seller", [product.storeId]);
    await expect(placeOrder({ data: await input() })).rejects.toThrow(/own store/);
    expect(insert).not.toHaveBeenCalled();
  });
  it("validates required manual fields on the server before writes", async () => {
    const data = await input();
    await expect(placeOrder({ data: { ...data, address: { ...address, street: "" } } })).rejects.toThrow();
    expect(insert).not.toHaveBeenCalled();
  });
  it("refuses browser-forged mapping attestations", async () => {
    await expect(placeOrder({ data: { ...await input(), deliveryProof: "browser-coordinates" } })).rejects.toThrow(/checked again/);
    expect(insert).not.toHaveBeenCalled();
  });
});
