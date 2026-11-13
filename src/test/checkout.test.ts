import { describe, expect, it } from "vitest";
import { products } from "@/data/catalog";
import { DELIVERY_FEE, priceCart } from "@/lib/checkout";

const p = products.find((x) => x.stock >= 2)!;
describe("priceCart", () => {
  it("uses catalog prices plus Rs. 150 delivery", () => {
    const r = priceCart([{ productId: p.id, quantity: 2 }]);
    expect(DELIVERY_FEE).toBe(150);
    expect(r.total).toBe(p.price * 2 + 150);
  });
  it("rejects more than available stock", () => {
    expect(() => priceCart([{ productId: p.id, quantity: p.stock + 1 }])).toThrow(/in stock/);
  });
  it("rejects an empty cart", () => {
    expect(() => priceCart([])).toThrow();
  });
});
