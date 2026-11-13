import { describe, expect, it } from "vitest";
import { canMoveTo } from "@/lib/fulfillment";
describe("fulfillment transitions", () => {
  it("moves forward", () => { expect(canMoveTo("pending", "shipped")).toBe(true); });
  it("never moves backward", () => { expect(canMoveTo("shipped", "processing")).toBe(false); });
  it("delivered is final", () => { expect(canMoveTo("delivered", "cancelled")).toBe(false); });
  it("cancelled is final", () => { expect(canMoveTo("cancelled", "pending")).toBe(false); });
  it("can cancel before delivery", () => { expect(canMoveTo("shipped", "cancelled")).toBe(true); });
});
