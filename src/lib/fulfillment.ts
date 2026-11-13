export const FULFILLMENT = ["pending", "processing", "shipped", "delivered", "cancelled"] as const;
export type Fulfillment = (typeof FULFILLMENT)[number];
export const FULFILLMENT_LABEL: Record<Fulfillment, string> = {
  pending: "New", processing: "Packing", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled",
};

/** Orders move forward only; delivered and cancelled are final. Cancel is allowed until delivered. */
export function canMoveTo(from: Fulfillment, to: Fulfillment) {
  if (from === to || from === "delivered" || from === "cancelled") return false;
  if (to === "cancelled") return true;
  return FULFILLMENT.indexOf(to) > FULFILLMENT.indexOf(from);
}
